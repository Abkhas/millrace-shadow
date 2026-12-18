// shots.js — deterministic mid-game states for the maker's screenshots.
// Each shot places the real game at 30-50% progress (pearls carried, alarm
// warm, a warden mid-belief) and lets render.js draw it — no compositing,
// no borrowed art, the same code a player runs.

import { tileToPx } from "./guards.js";

function place(state, guardIndex, gx, gy, facing, belief) {
  const g = state.guards[guardIndex % state.guards.length];
  g.x = gx; g.y = gy; g.facing = facing; g.belief = belief;
  g.beliefX = state.player.x + 90; g.beliefY = state.player.y;
  g.state = belief > 0.65 ? "chase" : belief > 0.35 ? "search" : "patrol";
  return g;
}

export function applyShot(state, shot) {
  if (!shot) return;
  state.frozen = true; // hold the exact mid-game moment for the camera
  state.time = 38;
  state.carried = 3;
  state.peakAlarm = 0.31;
  if (shot === "cover") {
    // Near miss: you in the sail-shade lane, VERA's cone raking past,
    // belief at 62% and burning down. Alarm 22% recovering.
    state.player.x = 470; state.player.y = 372; state.player.facing = 0.15;
    state.sailAngle = Math.atan2(372 - state.hub.y, 470 - state.hub.x);
    place(state, 0, 668, 300, Math.PI * 0.94, 0.62);
    place(state, 1, 300, 210, 0.5, 0.08);
    place(state, 2, 790, 500, Math.PI, 0.18);
    state.alarm = 0.22;
    state.headline = "NEAR MISS — 0.4s IN HER CONE";
    state.subline = "the sail-shade saved you · belief burns down in 2.6s if you hold still";
    state.noiseRing = { x: 470, y: 372, radius: 34, age: 0.18 };
    state.log.push("VERA's lantern raked the shade lane and moved on");
  } else if (shot === "crank") {
    const crank = tileToPx(state.level.crankTile[0], state.level.crankTile[1]);
    state.player.x = crank.x - 34; state.player.y = crank.y + 8; state.player.facing = 0;
    state.cranking = 0.68; state.crankSpin = 2.4;
    state.sailAngle = 2.2;
    place(state, 0, crank.x - 230, crank.y - 120, 0.45, 0.78);
    place(state, 1, 260, 480, -0.4, 0.3);
    state.alarm = 0.58; state.peakAlarm = 0.58;
    state.headline = "CRANKING — BOTH HANDS, NO HIDING";
    state.subline = "2.2s of wheel left · the ratchet is loud · belief is coming east";
    state.pebble = { x: 350, y: 300, sx: 430, sy: 360, tx: 300, ty: 250, t: 0.55 };
  } else if (shot === "codex") {
    state.player.x = 420; state.player.y = 400; state.player.facing = 0;
    state.sailAngle = 1.1;
    place(state, 0, 640, 260, Math.PI, 0.24);
    state.alarm = 0.14;
    state.codexOpen = true;
    state.headline = "KNOW THE YARD BEFORE IT KNOWS YOU";
    state.subline = "every warden, price and sound, written down";
    state.log.push("gravel court: sneak the pale tiles, walk the dark ones");
  } else if (shot === "exit") {
    const exit = tileToPx(state.level.exit[0], state.level.exit[1]);
    state.gateOpen = true;
    state.player.x = exit.x - 120; state.player.y = exit.y + 26; state.player.facing = 0;
    state.sailAngle = Math.atan2(state.player.y - state.hub.y, state.player.x - state.hub.x);
    place(state, 0, 560, 240, 2.6, 0.41);
    place(state, 1, 330, 500, -0.9, 0.12);
    state.alarm = 0.17;
    state.headline = "GATE OPEN — SLIP OUT EAST";
    state.subline = "carry $360 through the arch, or bank $180 and walk away clean";
    state.log.push("sluice open; the canal is silent and the arch is lit");
  }
}
