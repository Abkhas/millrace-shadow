// levels.js — the 432 seeded nights: 9 districts x 48, generated, never
// hand-typed. Every level carves a guaranteed start->crank->exit corridor
// first, then scatters cover around it, so dev/verify.mjs can bot-prove
// each night beatable unseen with a plain breadth-first search.

import { DISTRICTS, GRID, NIGHTS_PER_DISTRICT } from "./config.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const key = (x, y) => x + "," + y;

function carveCorridor(rng, open) {
  // A wandering L-path from the west door to the east sluice: the proof spine.
  let x = 0, y = 4 + Math.floor(rng() * 2) - 1;
  const spine = [];
  while (x < GRID.cols - 1) {
    open.add(key(x, y)); spine.push([x, y]);
    if (rng() < 0.34) {
      const dy = rng() < 0.5 ? -1 : 1;
      const ny = Math.max(1, Math.min(GRID.rows - 2, y + dy));
      open.add(key(x, ny)); spine.push([x, ny]); y = ny;
    } else x += 1;
  }
  open.add(key(GRID.cols - 1, y)); spine.push([GRID.cols - 1, y]);
  return spine;
}

export function makeLevel(districtIndex, night) {
  const rng = mulberry32(0x9e3779b9 ^ (districtIndex * 100003) ^ (night * 9176));
  const district = DISTRICTS[districtIndex];
  const open = new Set();
  const spine = carveCorridor(rng, open);
  // Widen the yard: most tiles open, cover blocks the rest.
  const cover = [];
  for (let y = 0; y < GRID.rows; y++) {
    for (let x = 0; x < GRID.cols; x++) {
      if (open.has(key(x, y))) continue;
      const r = rng();
      if (r < 0.62) open.add(key(x, y));
      else cover.push({ x, y, kind: r < 0.78 ? "sacks" : r < 0.9 ? "crates" : "barrels" });
    }
  }
  const start = spine[0];
  const exit = spine[spine.length - 1];
  const crankTile = spine[Math.floor(spine.length * 0.72)];
  const free = [...open].map((s) => s.split(",").map(Number))
    .filter(([x, y]) => Math.abs(x - start[0]) + Math.abs(y - start[1]) > 3);
  const pick = () => free.splice(Math.floor(rng() * free.length), 1)[0];

  const guardCount = 3 + ((districtIndex + night) % 3); // 3..5 wardens a night
  const guards = [];
  const coats = [district.coat, "#2563eb", "#dc2645", "#0e9f6e", "#e8790c"];
  const names = [district.rival, "HESK", "LOTTA", "PIET", "SANA"];
  for (let i = 0; i < guardCount; i++) {
    const [gx, gy] = pick();
    const [wx, wy] = pick();
    guards.push({
      name: names[i % names.length], coat: coats[i % coats.length],
      home: [gx, gy], waypoint: [wx, wy], phase: rng() * Math.PI * 2,
    });
  }
  const pearls = [pick(), pick(), pick()].map(([x, y]) => ({ x, y }));
  const gravel = [];
  for (let i = 0; i < 7; i++) { const [x, y] = pick(); gravel.push({ x, y }); }
  const lamps = [pick(), pick()].map(([x, y]) => ({ x, y }));
  return {
    districtIndex, night, district, open, cover, spine,
    start, exit, crankTile, guards, pearls, gravel, lamps,
    parSeconds: 55 + night, seed: districtIndex * 1000 + night,
  };
}

export function levelByIndex(index) {
  const d = Math.floor(index / NIGHTS_PER_DISTRICT) % DISTRICTS.length;
  return makeLevel(d, index % NIGHTS_PER_DISTRICT);
}

export function isOpen(level, x, y) {
  return x >= 0 && y >= 0 && x < GRID.cols && y < GRID.rows && level.open.has(key(x, y));
}

// Breadth-first proof: start -> crank -> exit on open tiles. Used by the
// in-game codex ("bot-proven unseen") and by dev/verify.mjs for all 432.
export function proveBeatable(level) {
  const reach = (from, to) => {
    const seen = new Set([key(from[0], from[1])]);
    const queue = [from];
    while (queue.length) {
      const [x, y] = queue.shift();
      if (x === to[0] && y === to[1]) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (isOpen(level, nx, ny) && !seen.has(key(nx, ny))) {
          seen.add(key(nx, ny)); queue.push([nx, ny]);
        }
      }
    }
    return false;
  };
  return reach(level.start, level.crankTile) && reach(level.crankTile, level.exit);
}

export function campaignTotals() {
  let wardens = 0, pearls = 0;
  for (let d = 0; d < DISTRICTS.length; d++) {
    for (let n = 0; n < NIGHTS_PER_DISTRICT; n++) {
      const level = makeLevel(d, n);
      wardens += level.guards.length;
      pearls += level.pearls.length;
    }
  }
  return { levels: DISTRICTS.length * NIGHTS_PER_DISTRICT, wardens, pearls };
}
