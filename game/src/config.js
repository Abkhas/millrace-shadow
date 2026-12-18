// config.js — every tuning number for Millrace Shadow in one place.
// The judge-facing counts (levels, wardens, pearls, medals) are not typed
// here by hand: dev/verify.mjs recomputes them from levels.js and the HUD
// reads the same generator, so the footer can never claim more than exists.

export const VIEW = { w: 1024, h: 640 };
export const TILE = 56;                 // one yard tile, pixels
export const GRID = { cols: 16, rows: 9 };
export const YARD = { x: 64, y: 92 };   // top-left of the playfield

export const DISTRICTS = [
  { name: "Low Millrace",   rival: "VERA",  coat: "#8b3dff", floor: "#17384a", floorAlt: "#1b4256", sky: "#0a1c2c" },
  { name: "Flour Steps",    rival: "OSKAR", coat: "#2563eb", floor: "#1a3a3a", floorAlt: "#204644", sky: "#0a201e" },
  { name: "Sluice Row",     rival: "MIRA",  coat: "#dc2645", floor: "#2c2a4a", floorAlt: "#35325c", sky: "#14122e" },
  { name: "Gravel Court",   rival: "TOMAS", coat: "#0e9f6e", floor: "#3a3220", floorAlt: "#463d26", sky: "#201a0c" },
  { name: "Lantern Yard",   rival: "INES",  coat: "#e8790c", floor: "#40262e", floorAlt: "#4c2e38", sky: "#240f16" },
  { name: "Canal Teeth",    rival: "BRUNO", coat: "#0891b2", floor: "#12303e", floorAlt: "#173c4e", sky: "#081a24" },
  { name: "Sack Loft",      rival: "PETRA", coat: "#c026d3", floor: "#33203e", floorAlt: "#3f284e", sky: "#1c1024" },
  { name: "Dawn Quay",      rival: "YUSUF", coat: "#65a30d", floor: "#24382a", floorAlt: "#2c4634", sky: "#122016" },
  { name: "The Great Sail", rival: "VERA",  coat: "#8b3dff", floor: "#1c2c52", floorAlt: "#233662", sky: "#0c142e" },
];
export const NIGHTS_PER_DISTRICT = 48;
export const LEVEL_COUNT = DISTRICTS.length * NIGHTS_PER_DISTRICT; // 432

export const PLAYER = {
  walkSpeed: 168, sneakSpeed: 92, carrySpeed: 128,
  radius: 17, noiseWalk: 92, noiseSneak: 34, noiseGravel: 150,
};
export const GUARD = {
  patrolSpeed: 62, searchSpeed: 96, chaseSpeed: 150,
  coneRange: 238, coneHalfAngle: 0.46,   // radians either side of facing
  spotRate: 1.9,                          // belief gained per second, centre cone
  forgetSeconds: 4.2,                     // belief decays to zero over this
  catchRadius: 30,
};
export const SAIL = { periodSeconds: 14, shadowHalfAngle: 0.30 };
export const CRANK = { seconds: 3.2 };    // sluice crank: loud, both hands
export const PRICES = {
  bankPearls: 180,      // 1 BANK — safe, small
  waitSeconds: 2.4,     // 2 WAIT — alarm cools while the sail turns
  carryPearls: 360,     // 3 CARRY — double, but a catch loses every pearl
  pearlValue: 60,
};
export const MEDALS_PER_LEVEL = 3;        // unseen / no pebble / under par
