// main.js — Millrace Shadow game loop and rules.
// You are the miller's apprentice, stealing back the tide-pearls the
// wardens taxed away. Cross each yard inside the turning sail-shade,
// crank the sluice gate open (3.2 loud seconds), and slip out the exit.
// Bank safe, wait for the alarm to cool, or carry double and lose it all
// if a hand lands on your shoulder. WASD/arrows move, Shift sneaks,
// Q throws a pebble, E cranks, 1/2/3 price the next move, Tab = codex.

import { CRANK, GUARD, PLAYER, PRICES, SAIL, TILE, VIEW, YARD } from "./config.js";
import { campaignTotals, levelByIndex } from "./levels.js";
import { hearNoise, spawnGuards, tileToPx, updateGuard } from "./guards.js";
import { render } from "./render.js";
import { sound } from "./audio.js";
import { applyShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const totals = campaignTotals();

function newState(levelIndex) {
  const level = levelByIndex(levelIndex);
  const start = tileToPx(level.start[0], level.start[1]);
  return {
    level, levelIndex, totals,
    time: 0, sailAngle: 0.7,
    hub: { x: 856, y: 196 },
    player: { x: start.x + 30, y: start.y, facing: 0, sneaking: false, moving: false },
    guards: spawnGuards(level),
    pearlsLeft: level.pearls.map((p) => ({ ...p })),
    carried: 0, banked: 0, alarm: 0, peakAlarm: 0,
    gateOpen: false, cranking: 0, crankSpin: 0,
    phase: "play", codexOpen: false, medals: 0, caughtBy: "",
    headline: "STAY IN THE SAIL-SHADE",
    subline: "crank the sluice · slip out unseen · WASD move · Shift sneak · Q pebble",
    log: [`night ${level.night + 1} in ${level.district.name} — ${level.guards.length} wardens on patrol`],
    noiseRing: null, pebble: null, pebblesThrown: 0, seenEver: false,
    waitUntil: 0, stepTimer: 0,
  };
}

let state = newState(Number(params.get("level") || 0));
const keys = new Set();
let mouse = { x: 0, y: 0, down: false };

addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "Space"].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (e.code === "Tab" || e.code === "KeyC") state.codexOpen = !state.codexOpen;
  if (e.code === "Digit1") bankNow();
  if (e.code === "Digit2") waitOut();
  if (e.code === "Digit3") carryOn();
  if (e.code === "KeyQ") throwPebble();
  if (e.code === "KeyR") state = newState(state.levelIndex);
  if (e.code === "Enter" && state.phase === "win") state = newState(state.levelIndex + 1);
});
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.addEventListener("pointermove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * VIEW.w;
  mouse.y = ((e.clientY - r.top) / r.height) * VIEW.h;
});
canvas.addEventListener("pointerdown", (e) => { mouse.down = true; canvas.setPointerCapture(e.pointerId); });
addEventListener("pointerup", () => { mouse.down = false; });

function say(msg) {
  state.log.push(msg);
  if (status) status.textContent = msg;
}

function bankNow() {
  if (state.phase !== "play" || state.carried === 0) return;
  state.banked += PRICES.bankPearls;
  say(`banked $${PRICES.bankPearls} — safe, whatever happens next`);
  state.carried = 0;
  sound.pearl();
}
function waitOut() {
  if (state.phase !== "play") return;
  state.waitUntil = state.time + PRICES.waitSeconds;
  say(`holding still ${PRICES.waitSeconds}s while the sail turns and belief burns`);
}
function carryOn() {
  if (state.phase !== "play") return;
  say(`carrying for $${PRICES.carryPearls} — caught now means losing every pearl`);
}

function throwPebble() {
  if (state.phase !== "play" || state.pebble) return;
  const p = state.player;
  const tx = mouse.x || p.x + Math.cos(p.facing) * 190;
  const ty = mouse.y || p.y + Math.sin(p.facing) * 190;
  state.pebble = { x: p.x, y: p.y, sx: p.x, sy: p.y, tx, ty, t: 0 };
  state.pebblesThrown += 1;
}

function tileAt(x, y) {
  return [Math.floor((x - YARD.x) / TILE), Math.floor((y - YARD.y) / TILE)];
}
function blocked(x, y) {
  const [tx, ty] = tileAt(x, y);
  return !state.level.open.has(tx + "," + ty);
}
function onGravel(x, y) {
  const [tx, ty] = tileAt(x, y);
  return state.level.gravel.some((g) => g.x === tx && g.y === ty);
}

function updatePlayer(dt) {
  const p = state.player;
  p.sneaking = keys.has("ShiftLeft") || keys.has("ShiftRight");
  let dx = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
  let dy = (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0);
  if (mouse.down && Math.hypot(mouse.x - p.x, mouse.y - p.y) > 14) {
    dx = mouse.x - p.x; dy = mouse.y - p.y;
  }
  const len = Math.hypot(dx, dy);
  p.moving = len > 0 && state.time >= state.waitUntil && state.cranking === 0;
  if (!p.moving) return;
  dx /= len; dy /= len;
  p.facing = Math.atan2(dy, dx);
  const speed = p.sneaking ? PLAYER.sneakSpeed : state.carried > 2 ? PLAYER.carrySpeed : PLAYER.walkSpeed;
  const nx = p.x + dx * speed * dt;
  const ny = p.y + dy * speed * dt;
  if (!blocked(nx, p.y)) p.x = nx;
  if (!blocked(p.x, ny)) p.y = ny;

  // Footsteps: gravel shouts, a sneak whispers. Wardens hear the ring.
  state.stepTimer -= dt;
  if (state.stepTimer <= 0) {
    state.stepTimer = p.sneaking ? 0.55 : 0.34;
    const gravel = onGravel(p.x, p.y);
    const radius = p.sneaking ? PLAYER.noiseSneak : gravel ? PLAYER.noiseGravel : PLAYER.noiseWalk;
    state.noiseRing = { x: p.x, y: p.y, radius, age: 0 };
    sound.step(gravel && !p.sneaking);
    for (const g of state.guards) {
      if (hearNoise(g, p.x, p.y, radius, state.time)) {
        say(`${g.name} heard ${gravel ? "gravel" : "a step"} and turned to look`);
      }
    }
  }
  // Pearls: each one makes the sack heavier and the choice sharper.
  state.pearlsLeft = state.pearlsLeft.filter((pearl) => {
    const c = tileToPx(pearl.x, pearl.y);
    if (Math.hypot(c.x - p.x, c.y - p.y) < 30) {
      state.carried += 1;
      sound.pearl();
      say(`pearl ${state.carried} in the sack — bank $${PRICES.bankPearls} or carry $${PRICES.carryPearls}?`);
      return false;
    }
    return true;
  });
}

function updateCrank(dt) {
  const crank = tileToPx(state.level.crankTile[0], state.level.crankTile[1]);
  const near = Math.hypot(crank.x - state.player.x, crank.y - state.player.y) < 52;
  if (!state.gateOpen && near && keys.has("KeyE")) {
    state.cranking = Math.min(1, state.cranking + dt / CRANK.seconds);
    state.crankSpin += dt * 5;
    if (Math.random() < dt * 6) sound.crank();
    for (const g of state.guards) hearNoise(g, crank.x, crank.y, 210, state.time);
    state.headline = "CRANKING — BOTH HANDS, NO HIDING";
    state.subline = `the sluice wheel turns for ${CRANK.seconds}s and every warden can hear it`;
    if (state.cranking >= 1) {
      state.gateOpen = true;
      sound.gate();
      say("the sluice gate groans open — the exit is live, go");
      state.headline = "GATE OPEN — SLIP OUT EAST";
      state.subline = "belief is burning down behind you; do not stop in a cone";
    }
  } else if (!state.gateOpen) {
    state.cranking = Math.max(0, state.cranking - dt * 0.4);
  }
}

function updatePebble(dt) {
  const peb = state.pebble;
  if (!peb) return;
  peb.t += dt * 2.1;
  peb.x = peb.sx + (peb.tx - peb.sx) * peb.t;
  peb.y = peb.sy + (peb.ty - peb.sy) * peb.t;
  if (peb.t >= 1) {
    sound.pebble();
    for (const g of state.guards) hearNoise(g, peb.tx, peb.ty, 260, state.time);
    say("the pebble ticks on stone — belief swings to the sound");
    state.pebble = null;
  }
}

function checkEnd() {
  const p = state.player;
  for (const g of state.guards) {
    if (Math.hypot(g.x - p.x, g.y - p.y) < GUARD.catchRadius && g.belief > 0.5) {
      state.phase = "caught";
      state.caughtBy = g.name;
      sound.caught();
      say(`${g.name} caught you — the sack and its pearls are gone`);
      return;
    }
  }
  const exit = tileToPx(state.level.exit[0], state.level.exit[1]);
  if (state.gateOpen && Math.hypot(exit.x - p.x, exit.y - p.y) < 40) {
    state.phase = "win";
    state.banked += state.carried > 0 ? PRICES.carryPearls : PRICES.bankPearls;
    state.medals = (state.seenEver ? 0 : 1) + (state.pebblesThrown === 0 ? 1 : 0) +
      (state.time < state.level.parSeconds ? 1 : 0);
    sound.win();
    say(`out unseen with $${state.banked} — next night, same sail`);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.phase === "play" && !state.codexOpen && !state.frozen) {
    state.time += dt;
    state.sailAngle += (dt * Math.PI * 2) / SAIL.periodSeconds;
    updatePlayer(dt);
    updateCrank(dt);
    updatePebble(dt);
    let hottest = 0;
    for (const g of state.guards) {
      const seen = updateGuard(g, state.player, state.level, state.hub, state.sailAngle, dt, state.time);
      if (seen > 0.25) state.seenEver = true;
      hottest = Math.max(hottest, g.belief);
    }
    state.alarm += (hottest - state.alarm) * Math.min(1, dt * 3);
    state.peakAlarm = Math.max(state.peakAlarm, state.alarm);
    if (state.noiseRing) {
      state.noiseRing.age += dt;
      if (state.noiseRing.age > 0.7) state.noiseRing = null;
    }
    checkEnd();
  }
  render(ctx, state);
  requestAnimationFrame(frame);
}

applyShot(state, params.get("shot"));
render(ctx, state);
requestAnimationFrame(frame);
