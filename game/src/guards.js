// guards.js — warden brains. Each guard holds a BELIEF: where they think
// you are and how sure they are. Belief rises inside the lantern cone,
// decays over GUARD.forgetSeconds once you break line of sight, and the
// HUD prints it ("VERA BELIEVES EAST 62% · FORGETS 3.8s") so patience is a
// readable, priced decision — never a hidden dice roll.

import { GUARD, SAIL, TILE, YARD } from "./config.js";

export const tileToPx = (tx, ty) => ({
  x: YARD.x + tx * TILE + TILE / 2,
  y: YARD.y + ty * TILE + TILE / 2,
});

export function spawnGuards(level) {
  return level.guards.map((g) => {
    const home = tileToPx(g.home[0], g.home[1]);
    const way = tileToPx(g.waypoint[0], g.waypoint[1]);
    return {
      name: g.name, coat: g.coat, x: home.x, y: home.y,
      home, way, target: way, facing: Math.atan2(way.y - home.y, way.x - home.x),
      belief: 0, beliefX: home.x, beliefY: home.y, state: "patrol",
      pause: g.phase, heardAt: 0,
    };
  });
}

const angleDiff = (a, b) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

// The mill sails sweep four shadow wedges around the hub. Inside a wedge
// you are in sail-shade: cones still touch you, but belief barely rises —
// the yard's moving safe lane, readable at a glance.
export function inSailShade(x, y, hub, sailAngle) {
  const dx = x - hub.x, dy = y - hub.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 40 || dist > 620) return false;
  const a = Math.atan2(dy, dx);
  for (let i = 0; i < 4; i++) {
    if (Math.abs(angleDiff(a, sailAngle + (i * Math.PI) / 2)) < SAIL.shadowHalfAngle) return true;
  }
  return false;
}

export function lineBlocked(level, x0, y0, x1, y1) {
  const steps = 24;
  for (let i = 1; i < steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = y0 + ((y1 - y0) * i) / steps;
    const tx = Math.floor((x - YARD.x) / TILE);
    const ty = Math.floor((y - YARD.y) / TILE);
    if (!level.open.has(tx + "," + ty)) return true;
  }
  return false;
}

export function seesPlayer(guard, player, level, hub, sailAngle) {
  const dx = player.x - guard.x, dy = player.y - guard.y;
  const dist = Math.hypot(dx, dy);
  if (dist > GUARD.coneRange) return 0;
  const off = Math.abs(angleDiff(Math.atan2(dy, dx), guard.facing));
  if (off > GUARD.coneHalfAngle) return 0;
  if (lineBlocked(level, guard.x, guard.y, player.x, player.y)) return 0;
  let strength = 1 - dist / GUARD.coneRange;
  if (inSailShade(player.x, player.y, hub, sailAngle)) strength *= 0.12;
  if (player.sneaking) strength *= 0.55;
  return strength;
}

export function hearNoise(guard, x, y, radius, now) {
  if (Math.hypot(x - guard.x, y - guard.y) > radius) return false;
  guard.belief = Math.max(guard.belief, 0.45);
  guard.beliefX = x; guard.beliefY = y; guard.heardAt = now;
  if (guard.state === "patrol") guard.state = "search";
  return true;
}

function moveToward(guard, tx, ty, speed, dt) {
  const dx = tx - guard.x, dy = ty - guard.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return true;
  guard.facing = Math.atan2(dy, dx);
  const step = Math.min(dist, speed * dt);
  guard.x += (dx / dist) * step;
  guard.y += (dy / dist) * step;
  return dist - step < 6;
}

export function updateGuard(guard, player, level, hub, sailAngle, dt, now) {
  const seen = seesPlayer(guard, player, level, hub, sailAngle);
  if (seen > 0) {
    guard.belief = Math.min(1, guard.belief + seen * GUARD.spotRate * dt);
    guard.beliefX = player.x; guard.beliefY = player.y;
  } else {
    guard.belief = Math.max(0, guard.belief - dt / GUARD.forgetSeconds);
  }
  if (guard.belief >= 0.99) guard.state = "chase";
  else if (guard.belief > 0.35) guard.state = "search";
  else if (guard.state !== "patrol" && guard.belief <= 0.02) guard.state = "patrol";

  if (guard.state === "chase") {
    moveToward(guard, player.x, player.y, GUARD.chaseSpeed, dt);
  } else if (guard.state === "search") {
    if (moveToward(guard, guard.beliefX, guard.beliefY, GUARD.searchSpeed, dt)) {
      guard.facing += dt * 1.7; // look around the last believed spot
    }
  } else {
    guard.pause -= dt;
    if (guard.pause <= 0 && moveToward(guard, guard.target.x, guard.target.y, GUARD.patrolSpeed, dt)) {
      guard.target = guard.target === guard.way ? guard.home : guard.way;
      guard.pause = 1.1; // a learnable breath at each end of the patrol
    }
  }
  return seen;
}

export function beliefLabel(guard) {
  const dx = guard.beliefX - guard.x, dy = guard.beliefY - guard.y;
  const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "EAST" : "WEST") : (dy > 0 ? "SOUTH" : "NORTH");
  const pct = Math.round(guard.belief * 100);
  const forgets = (guard.belief * GUARD.forgetSeconds).toFixed(1);
  return { dir, pct, forgets };
}
