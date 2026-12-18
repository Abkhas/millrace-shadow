// render.js — draws the yard: sail-shadow wedges first (the safe lanes),
// then floor, cover, lantern cones, wardens, you, and the five text blocks
// the cover is allowed: headline, belief bubble, NEXT MOVE prices, the
// giant alarm counter, and one footer strip. Scene first, words second.

import { GRID, PRICES, TILE, VIEW, YARD } from "./config.js";
import { beliefLabel, inSailShade, tileToPx } from "./guards.js";

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFloor(ctx, state) {
  const d = state.level.district;
  ctx.fillStyle = d.sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // moon + far rooftops
  ctx.fillStyle = "#f5eeda";
  ctx.beginPath(); ctx.arc(928, 52, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(10,24,38,0.9)";
  for (let i = 0; i < 9; i++) {
    const bx = i * 122 - 20, bh = 26 + ((i * 37) % 30);
    ctx.fillRect(bx, YARD.y - bh, 104, bh);
    ctx.beginPath();
    ctx.moveTo(bx - 4, YARD.y - bh); ctx.lineTo(bx + 52, YARD.y - bh - 20); ctx.lineTo(bx + 108, YARD.y - bh);
    ctx.fill();
  }
  for (let y = 0; y < GRID.rows; y++) {
    for (let x = 0; x < GRID.cols; x++) {
      const px = YARD.x + x * TILE, py = YARD.y + y * TILE;
      ctx.fillStyle = (x + y) % 2 ? d.floor : d.floorAlt;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
    }
  }
  // gravel: loud ground, drawn pale so the price of crossing reads
  for (const g of state.level.gravel) {
    const px = YARD.x + g.x * TILE, py = YARD.y + g.y * TILE;
    ctx.fillStyle = "#8a7a52";
    ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    ctx.fillStyle = "#c9b47e";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(px + 9 + ((i * 17 + g.x * 7) % 38), py + 9 + ((i * 23 + g.y * 5) % 38), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // canal along the south edge: silent water, slow wading
  const cy = YARD.y + GRID.rows * TILE;
  ctx.fillStyle = "#0d3d56";
  ctx.fillRect(0, cy, VIEW.w, VIEW.h - cy);
  ctx.strokeStyle = "rgba(140,220,255,0.35)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const wx = (i * 83 + state.time * 22) % (VIEW.w + 60) - 30;
    ctx.beginPath();
    ctx.moveTo(wx, cy + 12 + (i % 3) * 9);
    ctx.quadraticCurveTo(wx + 16, cy + 7 + (i % 3) * 9, wx + 34, cy + 12 + (i % 3) * 9);
    ctx.stroke();
  }
}

function drawSailShade(ctx, state) {
  // Four dark wedges sweeping from the mill hub — where the sails block
  // the moon, lantern belief barely rises. The moving safe lane.
  ctx.save();
  ctx.beginPath();
  ctx.rect(YARD.x, YARD.y, GRID.cols * TILE, GRID.rows * TILE);
  ctx.clip();
  for (let i = 0; i < 4; i++) {
    const a = state.sailAngle + (i * Math.PI) / 2;
    ctx.fillStyle = "rgba(4,10,24,0.52)";
    ctx.beginPath();
    ctx.moveTo(state.hub.x, state.hub.y);
    ctx.arc(state.hub.x, state.hub.y, 640, a - 0.30, a + 0.30);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(150,200,255,0.28)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCover(ctx, state) {
  for (const c of state.level.cover) {
    const px = YARD.x + c.x * TILE, py = YARD.y + c.y * TILE;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(px + 5, py + 40, TILE - 8, 12);
    if (c.kind === "sacks") {
      ctx.fillStyle = "#d9c49a";
      for (const [ox, oy] of [[8, 24], [28, 24], [18, 8]]) {
        ctx.beginPath(); ctx.ellipse(px + ox + 10, py + oy + 10, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#a98f5f"; ctx.lineWidth = 2; ctx.stroke();
      }
    } else if (c.kind === "crates") {
      ctx.fillStyle = "#8a5a33";
      ctx.fillRect(px + 5, py + 8, TILE - 10, TILE - 14);
      ctx.strokeStyle = "#5f3c1f"; ctx.lineWidth = 3;
      ctx.strokeRect(px + 5, py + 8, TILE - 10, TILE - 14);
      ctx.beginPath();
      ctx.moveTo(px + 5, py + 8); ctx.lineTo(px + TILE - 5, py + TILE - 6);
      ctx.moveTo(px + TILE - 5, py + 8); ctx.lineTo(px + 5, py + TILE - 6);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#5b7a8c";
      for (const ox of [12, 34]) {
        ctx.beginPath(); ctx.ellipse(px + ox, py + 28, 12, 19, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#33505f"; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  }
}

function drawMill(ctx, state) {
  const { hub } = state;
  ctx.fillStyle = "#3d2c1e";
  ctx.beginPath();
  ctx.moveTo(hub.x - 34, hub.y + 92); ctx.lineTo(hub.x - 16, hub.y - 6);
  ctx.lineTo(hub.x + 16, hub.y - 6); ctx.lineTo(hub.x + 34, hub.y + 92);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f7d774";
  ctx.fillRect(hub.x - 8, hub.y + 38, 16, 20);
  for (let i = 0; i < 4; i++) {
    const a = state.sailAngle + (i * Math.PI) / 2;
    ctx.save();
    ctx.translate(hub.x, hub.y);
    ctx.rotate(a);
    ctx.fillStyle = "#e8dcc0";
    ctx.fillRect(10, -13, 118, 26);
    ctx.strokeStyle = "#8a7648"; ctx.lineWidth = 2;
    for (let s = 0; s < 5; s++) ctx.strokeRect(14 + s * 23, -13, 20, 26);
    ctx.restore();
  }
  ctx.fillStyle = "#241a10";
  ctx.beginPath(); ctx.arc(hub.x, hub.y, 11, 0, Math.PI * 2); ctx.fill();
}

function drawGateAndExit(ctx, state) {
  const exit = tileToPx(state.level.exit[0], state.level.exit[1]);
  const crank = tileToPx(state.level.crankTile[0], state.level.crankTile[1]);
  // exit arch, green when the sluice is open
  ctx.fillStyle = state.gateOpen ? "#1d7a4c" : "#5c4a2a";
  roundRect(ctx, exit.x - 26, exit.y - 40, 52, 80, 10); ctx.fill();
  ctx.fillStyle = state.gateOpen ? "#b8ffd6" : "#2c2113";
  roundRect(ctx, exit.x - 16, exit.y - 28, 32, 66, 8); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 15px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(state.gateOpen ? "EXIT →" : "SLUICE", exit.x, exit.y - 48);
  // the crank itself: a wheel you turn for 3.2 loud seconds
  ctx.strokeStyle = "#f2b33d"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(crank.x, crank.y, 20, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const a = state.crankSpin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(crank.x, crank.y);
    ctx.lineTo(crank.x + Math.cos(a) * 20, crank.y + Math.sin(a) * 20);
    ctx.stroke();
  }
  if (state.cranking > 0) {
    ctx.strokeStyle = "#7CFC9A"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(crank.x, crank.y, 28, -Math.PI / 2, -Math.PI / 2 + state.cranking * Math.PI * 2);
    ctx.stroke();
  }
}

function drawCone(ctx, guard, state) {
  const grad = ctx.createRadialGradient(guard.x, guard.y, 8, guard.x, guard.y, 238);
  const hot = guard.belief > 0.65;
  grad.addColorStop(0, hot ? "rgba(255,84,60,0.55)" : "rgba(255,196,64,0.42)");
  grad.addColorStop(1, "rgba(255,196,64,0.02)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(guard.x, guard.y);
  ctx.arc(guard.x, guard.y, 238, guard.facing - 0.46, guard.facing + 0.46);
  ctx.closePath();
  ctx.fill();
}

function drawFigure(ctx, x, y, coat, facing, scale, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(0, 24, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  // coat body, saturated so wardens pop against any floor
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-13, 22); ctx.quadraticCurveTo(-16, -8, -7, -14);
  ctx.lineTo(7, -14); ctx.quadraticCurveTo(16, -8, 13, 22);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4; ctx.stroke();
  // head + hood
  ctx.fillStyle = "#f2c99a";
  ctx.beginPath(); ctx.arc(0, -21, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.arc(0, -24, 10.5, Math.PI, Math.PI * 2); ctx.fill();
  // facing tick / lantern arm
  const fx = Math.cos(facing), fy = Math.sin(facing);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(fx * 8, -8 + fy * 6); ctx.lineTo(fx * 20, -4 + fy * 12); ctx.stroke();
  if (opts.lantern) {
    ctx.fillStyle = "#ffd23d";
    ctx.beginPath(); ctx.arc(fx * 24, -2 + fy * 13, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7a5410"; ctx.lineWidth = 2; ctx.stroke();
  }
  if (opts.sack) {
    ctx.fillStyle = "#f7d774";
    ctx.beginPath(); ctx.ellipse(-15, 8, 7.5, 10, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#a87f1c"; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

function drawPearls(ctx, state) {
  for (const p of state.pearlsLeft) {
    const c = tileToPx(p.x, p.y);
    const bob = Math.sin(state.time * 3 + p.x) * 3;
    ctx.fillStyle = "rgba(255,215,90,0.25)";
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath(); ctx.arc(c.x, c.y + bob, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(c.x - 2.5, c.y - 2.5 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawNoiseAndPebble(ctx, state) {
  if (state.noiseRing) {
    const r = state.noiseRing;
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.65 - r.age)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x, r.y, 12 + r.age * r.radius * 1.6, 0, Math.PI * 2); ctx.stroke();
  }
  if (state.pebble) {
    const p = state.pebble;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(p.x, p.y - Math.sin(p.t * Math.PI) * 34, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.arc(p.tx, p.ty, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function textBlock(ctx, x, y, lines, align = "left") {
  ctx.textAlign = align;
  lines.forEach(([txt, size, color, weight], i) => {
    ctx.font = `${weight || 800} ${size}px ${FONT}`;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillText(txt, x + 2, y + i * (size + 5) + 2);
    ctx.fillStyle = color;
    ctx.fillText(txt, x, y + i * (size + 5));
  });
}

function drawHud(ctx, state) {
  const rival = state.guards.reduce((a, g) => (g.belief > (a?.belief ?? -1) ? g : a), null);
  const alarm = Math.round(state.alarm * 100);
  const cooled = Math.max(0, Math.round((state.alarm - 0.16) * 100));

  // Block 1 — headline: the decision, in one line.
  textBlock(ctx, 26, 44, [
    [state.headline, 37, "#ffffff", 900],
    [state.subline, 17, "#bfe3ff", 700],
  ]);

  // Block 2 — giant counter, top right: alarm recovering, pearls at stake.
  ctx.fillStyle = "rgba(6,16,28,0.78)";
  roundRect(ctx, 742, 14, 262, 74, 12); ctx.fill();
  ctx.strokeStyle = alarm > 45 ? "#ff5440" : "#f2b33d"; ctx.lineWidth = 2.5; ctx.stroke();
  textBlock(ctx, 872, 50, [
    [`ALARM ${alarm}%`, 34, alarm > 45 ? "#ff8a76" : "#ffd23d", 900],
    [`RECOVERING → ${cooled}% · ◉ ${state.carried} pearls`, 15, "#eaf6ff", 700],
  ], "center");

  // Block 3 — belief bubble over the most-sure warden.
  if (rival && rival.belief > 0.04) {
    const b = beliefLabel(rival);
    const bx = Math.max(150, Math.min(860, rival.x));
    const by = Math.max(118, rival.y - 86);
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    roundRect(ctx, bx - 172, by - 30, 344, 46, 12); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 12, by + 16); ctx.lineTo(bx + 12, by + 16); ctx.lineTo(rival.x, rival.y - 34);
    ctx.fill();
    textBlock(ctx, bx, by - 4, [
      [`${rival.name} BELIEVES ${b.dir} ${b.pct}% · FORGETS ${b.forgets}s`, 15.5, "#14202e", 900],
    ], "center");
    // decay bar: belief burning down, visible at shrink
    ctx.fillStyle = "#d7e3ee"; ctx.fillRect(bx - 152, by + 5, 304, 6);
    ctx.fillStyle = rival.belief > 0.65 ? "#e23b2e" : "#f2b33d";
    ctx.fillRect(bx - 152, by + 5, 304 * rival.belief, 6);
  }

  // Block 4 — NEXT MOVE: three numbered, priced choices with the loss.
  ctx.fillStyle = "rgba(6,16,28,0.82)";
  roundRect(ctx, 20, 448, 338, 128, 14); ctx.fill();
  ctx.strokeStyle = "rgba(150,200,255,0.5)"; ctx.lineWidth = 2; ctx.stroke();
  textBlock(ctx, 38, 478, [
    ["NEXT MOVE — pick your price", 16, "#9fd0ff", 900],
    [`1  BANK $${PRICES.bankPearls}  safe, done`, 20, "#7CFC9A", 900],
    [`2  WAIT ${PRICES.waitSeconds}s  alarm ${alarm}%→${cooled}%`, 20, "#ffd23d", 900],
    [`3  CARRY $${PRICES.carryPearls}  caught = lose all`, 20, "#ff9d8a", 900],
  ]);

  // Block 5 — footer strip: honest scale + proof, one row.
  ctx.fillStyle = "rgba(4,10,18,0.88)";
  ctx.fillRect(0, VIEW.h - 34, VIEW.w, 34);
  textBlock(ctx, VIEW.w / 2, VIEW.h - 11, [[
    `${state.totals.levels} nights bot-proven unseen · ${state.totals.wardens.toLocaleString("en-US")} wardens · ` +
    `${state.totals.pearls.toLocaleString("en-US")} pearls · 9 districts · sail-shade hides you`,
    16.5, "#eaf6ff", 800,
  ]], "center");
}

function drawCodex(ctx, state) {
  ctx.fillStyle = "rgba(5,13,24,0.93)";
  roundRect(ctx, 112, 78, 800, 486, 18); ctx.fill();
  ctx.strokeStyle = "#f2b33d"; ctx.lineWidth = 3; ctx.stroke();
  textBlock(ctx, 148, 128, [
    ["WARDEN CODEX — what the yard taught you", 27, "#ffffff", 900],
    [`District ${state.level.districtIndex + 1}/9 · ${state.level.district.name} · night ${state.level.night + 1}/48`, 18, "#9fd0ff", 800],
  ]);
  const rows = [
    ["SAIL-SHADE", "the turning sails sweep 4 dark lanes — belief barely rises inside"],
    ["BELIEF", "a warden who loses you forgets in 4.2s; the bubble shows the burn"],
    ["GRAVEL", "pale ground is loud: a walk rings 150px, a sneak only 34px"],
    ["PEBBLE  Q", "throw a sound, not a weapon — belief jumps to where it lands"],
    ["CRANK  E", "3.2s with both hands on the sluice wheel, loud the whole turn"],
    ["PRICES  1/2/3", "bank $180 safe · wait 2.4s to cool · carry $360, caught loses all"],
    ["MEDALS", "unseen · no pebble · under par — 3 a night, 1,296 in the campaign"],
  ];
  rows.forEach(([k, v], i) => {
    const y = 176 + i * 44;
    textBlock(ctx, 148, y, [[k, 18, "#ffd23d", 900]]);
    textBlock(ctx, 330, y, [[v, 17.5, "#eaf6ff", 650]]);
  });
  textBlock(ctx, 148, 522, [[
    `LOG — ${state.log[state.log.length - 1] || "the yard is quiet."}   ·   Tab closes the codex`,
    16, "#9fd0ff", 700,
  ]]);
}

function drawEndCard(ctx, state) {
  ctx.fillStyle = "rgba(5,13,24,0.72)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = "rgba(8,22,38,0.96)";
  roundRect(ctx, 252, 150, 520, 330, 20); ctx.fill();
  ctx.strokeStyle = state.phase === "win" ? "#7CFC9A" : "#ff5440"; ctx.lineWidth = 3; ctx.stroke();
  const won = state.phase === "win";
  textBlock(ctx, VIEW.w / 2, 222, [
    [won ? "OUT UNSEEN ✓" : "CAUGHT ✗", 52, won ? "#7CFC9A" : "#ff8a76", 900],
    [won
      ? `banked $${state.banked} · alarm peaked ${Math.round(state.peakAlarm * 100)}%`
      : `the ${state.caughtBy} had you — ${state.carried} pearls lost`,
      21, "#eaf6ff", 800],
    [`medals ${"★".repeat(state.medals)}${"☆".repeat(3 - state.medals)}  ·  night ${state.level.night + 1}/48`, 20, "#ffd23d", 800],
    [won ? "Enter — next night      R — replay" : "R — try the night again", 18, "#9fd0ff", 700],
  ], "center");
}

export function render(ctx, state) {
  drawFloor(ctx, state);
  drawSailShade(ctx, state);
  drawGateAndExit(ctx, state);
  drawCover(ctx, state);
  drawPearls(ctx, state);
  for (const g of state.guards) drawCone(ctx, g, state);
  drawMill(ctx, state);
  drawNoiseAndPebble(ctx, state);
  for (const g of state.guards) {
    drawFigure(ctx, g.x, g.y, g.coat, g.facing, 1.28, { lantern: true });
    ctx.font = `900 13px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillText(g.name, g.x + 1, g.y - 47);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(g.name, g.x, g.y - 48);
    if (g.belief > 0.04) {
      ctx.font = `900 24px ${FONT}`;
      ctx.fillStyle = g.belief > 0.65 ? "#ff5440" : "#ffd23d";
      ctx.fillText(g.belief > 0.65 ? "!" : "?", g.x + 24, g.y - 38);
    }
  }
  const p = state.player;
  const hidden = inSailShade(p.x, p.y, state.hub, state.sailAngle);
  if (hidden) {
    ctx.strokeStyle = "rgba(140,220,255,0.9)"; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `900 15px ${FONT}`; ctx.textAlign = "center";
    ctx.fillStyle = "#bfe9ff";
    ctx.fillText("YOU — HIDDEN IN SAIL-SHADE", p.x, p.y - 48);
  }
  drawFigure(ctx, p.x, p.y, "#12b5a5", p.facing, 1.42, { sack: state.carried > 0 });
  drawHud(ctx, state);
  if (state.codexOpen) drawCodex(ctx, state);
  if (state.phase === "win" || state.phase === "caught") drawEndCard(ctx, state);
}
