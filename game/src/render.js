// All canvas drawing for SUNPATCH: the garden, the crops at four growth stages,
// the gardener holding the selected tool, the calendar, the inventory, the
// market stall panel and the summary screens. Pure drawing: no game rules.

import {
  VIEW, GARDEN, PLOT, GRID, SIDEBAR, TOPBAR, SEASONS, TOOLS,
  CROPS, cropById, seasonForDay, dayInSeason, daysLeftInSeason, rankForCoins,
} from './config.js';
import { stageOf, stageName, daysLeftToMature } from './crops.js';
import { basketValue, basketCount, seedCount } from './market.js';

export const BUTTONS = {
  market: { x: 640, y: 8, w: 86, h: 32, label: 'Market (M)' },
  sleep: { x: 732, y: 8, w: 78, h: 32, label: 'Sleep (N)' },
  sound: { x: 816, y: 8, w: 62, h: 32, label: 'Sound' },
  help: { x: 884, y: 8, w: 62, h: 32, label: 'Help' },
};

export function plotRect(col, row) {
  return {
    x: GARDEN.x + col * (PLOT.w + PLOT.gap),
    y: GARDEN.y + row * (PLOT.h + PLOT.gap),
    w: PLOT.w,
    h: PLOT.h,
  };
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { col, row };
    }
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- sky, grass, clouds, rain -------------------------------------------

function drawSky(ctx, state, t) {
  const season = seasonForDay(state.day);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, season.sky);
  g.addColorStop(0.55, '#cfe8b8');
  g.addColorStop(1, '#a8c98a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((t * 6 + i * 260) % 1100) - 80;
    const cy = 30 + i * 26;
    ellipse(ctx, cx, cy, 42, 14, 'rgba(255,255,255,0.85)');
    ellipse(ctx, cx + 26, cy + 4, 30, 11, 'rgba(255,255,255,0.85)');
    ellipse(ctx, cx - 28, cy + 5, 26, 10, 'rgba(255,255,255,0.85)');
  }
  // Sun in the corner on sunny days.
  if (state.weatherToday.weather === 'sunny') {
    circle(ctx, 905, 34, 22, '#ffd94d');
    circle(ctx, 905, 34, 28, 'rgba(255,217,77,0.35)');
  }
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(120,160,220,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 67 + t * 260) % 980 - 10;
    const y = (i * 97 + t * 520) % 620 - 10;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 14);
  }
  ctx.stroke();
}

// ---- crops ---------------------------------------------------------------

function drawSprout(ctx, cx, cy, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - 12 * s);
  ctx.stroke();
  ellipse(ctx, cx - 6 * s, cy - 12 * s, 6 * s, 3.5 * s, color);
  ellipse(ctx, cx + 6 * s, cy - 12 * s, 6 * s, 3.5 * s, color);
}

function drawCrop(ctx, crop, stage, cx, cy, s) {
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  if (stage === 0) {
    circle(ctx, cx - 8, cy + 4, 2.5, '#e8dcc0');
    circle(ctx, cx + 6, cy - 2, 2.5, '#e8dcc0');
    circle(ctx, cx + 1, cy + 8, 2.5, '#e8dcc0');
    return;
  }
  if (stage === 1) {
    drawSprout(ctx, cx, cy + 8, s, leaf);
    return;
  }
  if (stage === 2) {
    // A growing plant: stem, leaves and one small fruit bud.
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.lineTo(cx, cy - 16 * s);
    ctx.stroke();
    ellipse(ctx, cx - 11 * s, cy - 4, 9 * s, 4.5 * s, leaf);
    ellipse(ctx, cx + 11 * s, cy - 8, 9 * s, 4.5 * s, leaf);
    circle(ctx, cx, cy - 18 * s, 5 * s, fruit);
    return;
  }
  // Stage 3, mature: each crop shows its own harvest shape.
  if (crop.id === 'sunflower') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 30);
    ctx.stroke();
    ellipse(ctx, cx - 12, cy + 2, 10, 5, leaf);
    ellipse(ctx, cx + 12, cy - 6, 10, 5, leaf);
    circle(ctx, cx, cy - 34, 15, fruit);
    circle(ctx, cx, cy - 34, 8, '#8a5a2b');
    return;
  }
  if (crop.id === 'pumpkin') {
    ellipse(ctx, cx - 14, cy + 2, 11, 9, leaf);
    ellipse(ctx, cx + 14, cy + 2, 11, 9, leaf);
    circle(ctx, cx, cy + 4, 16, fruit);
    ctx.strokeStyle = crop.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 10);
    ctx.quadraticCurveTo(cx, cy + 16, cx - 6, cy + 18);
    ctx.moveTo(cx + 6, cy - 10);
    ctx.quadraticCurveTo(cx, cy + 16, cx + 6, cy + 18);
    ctx.stroke();
    return;
  }
  if (crop.id === 'melon') {
    ellipse(ctx, cx - 13, cy + 4, 12, 8, leaf);
    ellipse(ctx, cx + 13, cy + 4, 12, 8, leaf);
    ellipse(ctx, cx, cy + 4, 17, 13, fruit);
    ctx.strokeStyle = crop.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 6);
    ctx.quadraticCurveTo(cx - 12, cy + 4, cx - 8, cy + 14);
    ctx.moveTo(cx + 8, cy - 6);
    ctx.quadraticCurveTo(cx + 12, cy + 4, cx + 8, cy + 14);
    ctx.stroke();
    return;
  }
  if (crop.id === 'tomato') {
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 22);
    ctx.stroke();
    ellipse(ctx, cx - 12, cy - 2, 10, 5, leaf);
    ellipse(ctx, cx + 12, cy - 10, 10, 5, leaf);
    circle(ctx, cx - 8, cy - 16, 7, fruit);
    circle(ctx, cx + 9, cy - 8, 7, fruit);
    circle(ctx, cx + 1, cy - 24, 6, fruit);
    return;
  }
  if (crop.id === 'carrot') {
    drawSprout(ctx, cx, cy + 10, 1.4, leaf);
    ellipse(ctx, cx, cy + 8, 9, 6, fruit);
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 12);
    ctx.lineTo(cx + 5, cy + 12);
    ctx.lineTo(cx, cy + 4);
    ctx.closePath();
    ctx.fill();
    return;
  }
  // Turnip: leafy top, pale bulb.
  drawSprout(ctx, cx, cy + 8, 1.3, leaf);
  circle(ctx, cx, cy + 8, 10, fruit);
  ctx.strokeStyle = crop.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + 8, 10, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
}

function drawPest(ctx, x, y, t) {
  const wob = Math.sin(t * 6 + x) * 1.5;
  ellipse(ctx, x + wob, y, 9, 6, '#3a2a1e');
  circle(ctx, x - 8 + wob, y - 2, 4, '#3a2a1e');
  ctx.strokeStyle = '#3a2a1e';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + wob, y + i * 3);
    ctx.lineTo(x + 10 + wob, y + i * 5);
    ctx.stroke();
  }
  text(ctx, '!', x + 12, y - 12, 14, '#c0392b', 'center', 'bold');
}

// ---- plots and buildings -------------------------------------------------

function drawPlot(ctx, state, plot, col, row, t) {
  const r = plotRect(col, row);
  const wet = plot.water >= 0.5;
  ctx.fillStyle = wet ? '#6b4a2f' : '#8a6742';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#5d3f27';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    const y = r.y + (r.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(r.x + 8, y);
    ctx.lineTo(r.x + r.w - 8, y);
    ctx.stroke();
  }
  // Water level: a blue strip along the bottom.
  if (plot.water > 0.05) {
    ctx.fillStyle = 'rgba(90,160,230,0.55)';
    rr(ctx, r.x + 6, r.y + r.h - 10, (r.w - 12) * plot.water, 5, 2);
    ctx.fill();
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 6;
  if (plot.crop) {
    const crop = cropById(plot.crop);
    const stage = stageOf(plot.progress);
    drawCrop(ctx, crop, stage, cx, cy, 1);
    // A dark pill behind the stage label keeps it readable over tall crops
    // (a sunflower head reaches up to the label line).
    const label = stage === 3
      ? 'READY'
      : `${stageName(plot.progress)} · ${daysLeftToMature(plot)}d`;
    ctx.font = `${stage === 3 ? 'bold' : 'normal'} 10px "Trebuchet MS", Verdana, sans-serif`;
    const lw = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(60,35,15,0.55)';
    rr(ctx, cx - lw / 2, r.y + 6, lw, 16, 8);
    ctx.fill();
    text(ctx, label, cx, r.y + 14, 10, stage === 3 ? '#fff8d6' : 'rgba(255,255,255,0.9)', 'center', stage === 3 ? 'bold' : 'normal');
    if (plot.fertilized) {
      text(ctx, '✦', r.x + r.w - 12, r.y + 14, 12, '#ffd94d', 'center');
    }
  } else {
    text(ctx, 'empty', cx, r.y + 14, 10, 'rgba(255,255,255,0.55)', 'center');
  }
  if (plot.pest) drawPest(ctx, r.x + r.w - 18, r.y + r.h - 22, t);
  // Hover ring.
  if (state.hover && state.hover.col === col && state.hover.row === row) {
    ctx.strokeStyle = '#fff8d6';
    ctx.lineWidth = 2.5;
    rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
  }
}

function drawHut(ctx, x, y) {
  // The sleep hut, bottom left.
  ctx.fillStyle = '#a9805a';
  rr(ctx, x, y + 18, 74, 46, 6);
  ctx.fill();
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 22);
  ctx.lineTo(x + 37, y - 6);
  ctx.lineTo(x + 80, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3f27';
  rr(ctx, x + 28, y + 38, 18, 26, 3);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  rr(ctx, x + 8, y + 28, 12, 12, 2);
  ctx.fill();
  text(ctx, 'HUT · sleep (N)', x + 37, y + 72, 11, '#4a3520', 'center', 'bold');
}

function drawStall(ctx, x, y) {
  // The market stall, bottom right of the garden.
  ctx.fillStyle = '#8a5a2b';
  rr(ctx, x, y + 26, 120, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 30);
  ctx.lineTo(x + 126, y + 30);
  ctx.lineTo(x + 114, y + 6);
  ctx.lineTo(x + 6, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 30, y + 6);
  ctx.lineTo(x + 30, y + 30);
  ctx.moveTo(x + 60, y + 6);
  ctx.lineTo(x + 60, y + 30);
  ctx.moveTo(x + 90, y + 6);
  ctx.lineTo(x + 90, y + 30);
  ctx.stroke();
  circle(ctx, x + 22, y + 18, 7, '#e23b2e');
  circle(ctx, x + 48, y + 16, 7, '#f08a2e');
  circle(ctx, x + 74, y + 18, 7, '#f7c948');
  circle(ctx, x + 98, y + 16, 7, '#7dc383');
  text(ctx, 'MARKET STALL · (M)', x + 60, y + 72, 11, '#4a3520', 'center', 'bold');
}

// ---- the gardener ---------------------------------------------------------

function drawGardener(ctx, state, t) {
  const p = state.player;
  const x = p.x;
  const y = p.y;
  const bob = p.moving ? Math.sin(t * 14) * 1.5 : Math.sin(t * 2) * 0.8;
  const flip = p.facing === 'left' ? -1 : 1;
  // Shadow.
  ellipse(ctx, x, y + 26, 16, 5, 'rgba(0,0,0,0.25)');
  // Legs.
  ctx.strokeStyle = '#5d4a8a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const step = p.moving ? Math.sin(t * 14) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 8);
  ctx.lineTo(x - 6 + step, y + 26);
  ctx.moveTo(x + 4, y + 8);
  ctx.lineTo(x + 6 - step, y + 26);
  ctx.stroke();
  // Body: teal shirt.
  ctx.fillStyle = '#3f8a7a';
  rr(ctx, x - 11, y - 8 + bob, 22, 18, 7);
  ctx.fill();
  // Head and straw hat.
  circle(ctx, x, y - 14 + bob, 9, '#f2c89b');
  ellipse(ctx, x, y - 18 + bob, 15, 5, '#e8c25a');
  ctx.fillStyle = '#d9a83c';
  ctx.beginPath();
  ctx.arc(x, y - 19 + bob, 8, Math.PI, 0);
  ctx.fill();
  // The tool, held in the facing hand: the bounty wants the watering can seen.
  const hx = x + flip * 14;
  const hy = y + 2 + bob;
  if (p.tool === 'can') {
    ctx.fillStyle = '#4a90d9';
    rr(ctx, hx - 7, hy - 8, 15, 12, 3);
    ctx.fill();
    ctx.strokeStyle = '#4a90d9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx + flip * 7, hy - 2);
    ctx.lineTo(hx + flip * 20, hy + 4);
    ctx.stroke();
    ctx.fillStyle = '#2f6db0';
    rr(ctx, hx - 11, hy - 10, 4, 14, 2);
    ctx.fill();
    if (p.watering > 0) {
      ctx.fillStyle = 'rgba(120,190,255,0.9)';
      for (let i = 0; i < 3; i += 1) {
        const dx = hx + flip * (22 + i * 5);
        const dy = hy + 8 + ((t * 90 + i * 9) % 14);
        circle(ctx, dx, dy, 2.2, 'rgba(120,190,255,0.9)');
      }
    }
  } else if (p.tool === 'seeds') {
    ctx.fillStyle = '#a9805a';
    rr(ctx, hx - 7, hy - 6, 14, 13, 3);
    ctx.fill();
    ctx.strokeStyle = '#7a5a38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx - 7, hy - 6);
    ctx.lineTo(hx + 7, hy - 6);
    ctx.stroke();
    circle(ctx, hx - 2, hy - 9, 2, '#f2e8f5');
    circle(ctx, hx + 3, hy - 10, 2, '#f08a2e');
  } else {
    // Harvest hands: work gloves.
    circle(ctx, hx, hy, 5, '#f2c89b');
    circle(ctx, hx + flip * 2, hy + 6, 4, '#f2c89b');
  }
}

// ---- top bar and sidebar ---------------------------------------------------

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(255,251,240,0.94)';
  rr(ctx, 8, 6, VIEW.width - 16, TOPBAR.h - 8, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, '☀ SUNPATCH', 24, 24, 18, '#3a6b2f', 'left', 'bold');
  text(ctx, 'a season in the garden', 168, 26, 11, '#7a6a4a', 'left');
  const season = seasonForDay(state.day);
  text(ctx, `Day ${state.day} · ${season.name} ${dayInSeason(state.day)}/7 · ${daysLeftInSeason(state.day)} left`, 300, 24, 13, '#3a2a1e', 'left', 'bold');
  const w = state.weatherToday;
  text(ctx, `${w.icon} ${w.name}`, 500, 24, 12, '#3a2a1e', 'left');
  text(ctx, `🪙 ${state.coins}`, 632, 24, 15, '#8a6a1e', 'right', 'bold');
  for (const [key, b] of Object.entries(BUTTONS)) {
    const hover = state.mouse.x >= b.x && state.mouse.x <= b.x + b.w && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
    ctx.fillStyle = hover ? '#ffe9a8' : '#fff8d6';
    rr(ctx, b.x, b.y, b.w, b.h, 7);
    ctx.fill();
    ctx.strokeStyle = '#d8c9a8';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5, 11, '#4a3520', 'center', 'bold');
  }
}

function drawCalendar(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y;
  const w = SIDEBAR.w;
  ctx.fillStyle = 'rgba(255,251,240,0.95)';
  rr(ctx, x, y, w, 158, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const season = seasonForDay(state.day);
  text(ctx, `📅 ${season.name} · Day ${state.day} of 28`, x + 14, y + 20, 14, '#3a2a1e', 'left', 'bold');
  text(ctx, `${daysLeftInSeason(state.day)} days left in ${season.name}`, x + 14, y + 40, 11, '#7a6a4a', 'left');
  // 28-day strip: 4 rows of 7, one per season.
  const cell = 42;
  const gap = 3;
  const ox = x + 14;
  const oy = y + 50;
  for (let d = 1; d <= 28; d += 1) {
    const row = Math.floor((d - 1) / 7);
    const col = (d - 1) % 7;
    const cx = ox + col * (cell + gap);
    const cy = oy + row * 22;
    const entry = state.forecast[d - 1];
    const sColor = SEASONS[row].color;
    ctx.fillStyle = d === state.day ? '#ffd94d' : sColor;
    ctx.globalAlpha = d < state.day ? 0.45 : 0.95;
    rr(ctx, cx, cy, cell, 19, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#8a6a1e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, `${d}`, cx + 6, cy + 10, 10, '#3a2a1e', 'left', 'bold');
    text(ctx, entry.icon, cx + cell - 6, cy + 10, 11, '#3a2a1e', 'right');
  }
  text(ctx, 'Tomorrow: ' + state.forecast[Math.min(27, state.day)].icon + ' ' + state.forecast[Math.min(27, state.day)].name, x + 14, y + 148, 11, '#7a6a4a', 'left');
}

function drawInventory(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y + 166;
  const w = SIDEBAR.w;
  ctx.fillStyle = 'rgba(255,251,240,0.95)';
  rr(ctx, x, y, w, 196, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, `🎒 Seed Pouch · ${seedCount(state)} seeds`, x + 14, y + 18, 13, '#3a2a1e', 'left', 'bold');
  let yy = y + 40;
  for (const crop of CROPS) {
    const n = state.seeds[crop.id] ?? 0;
    const selected = state.selectedSeed === crop.id;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, x + 8, yy - 10, w - 16, 18, 4);
      ctx.fill();
    }
    circle(ctx, x + 22, yy, 5, crop.fruit);
    text(ctx, crop.name, x + 34, yy, 12, '#3a2a1e', 'left', selected ? 'bold' : 'normal');
    text(ctx, `× ${n}`, x + w - 16, yy, 12, '#3a2a1e', 'right', 'bold');
    yy += 20;
  }
  text(ctx, `🧺 Harvest Basket · ${basketCount(state)} crops · worth ${basketValue(state)}c`, x + 14, yy + 6, 13, '#3a2a1e', 'left', 'bold');
  yy += 28;
  const parts = [];
  for (const crop of CROPS) {
    const n = state.basket[crop.id] ?? 0;
    if (n > 0) parts.push(`${crop.name} ×${n}`);
  }
  text(ctx, parts.length ? parts.join('  ') : 'Nothing harvested yet — sell at the stall.', x + 14, yy, 11, '#7a6a4a', 'left');
}

function drawTools(ctx, state) {
  const x = SIDEBAR.x;
  const y = SIDEBAR.y + 370;
  const w = SIDEBAR.w;
  ctx.fillStyle = 'rgba(255,251,240,0.95)';
  rr(ctx, x, y, w, 96, 10);
  ctx.fill();
  ctx.strokeStyle = '#d8c9a8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'Tools — 1 seeds · 2 can · 3 hands · Q/E pick seed', x + 14, y + 18, 12, '#3a2a1e', 'left', 'bold');
  TOOLS.forEach((tool, i) => {
    const bx = x + 14 + i * 108;
    const by = y + 32;
    const selected = state.player.tool === tool.id;
    ctx.fillStyle = selected ? '#cfe8b8' : '#f2ead8';
    rr(ctx, bx, by, 100, 50, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#3a6b2f' : '#d8c9a8';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, `${tool.icon} ${tool.name}`, bx + 50, by + 18, 12, '#3a2a1e', 'center', 'bold');
    text(ctx, `key ${tool.key}`, bx + 50, by + 36, 10, '#7a6a4a', 'center');
  });
  const selected = cropById(state.selectedSeed);
  text(ctx, `Planting: ${selected ? selected.name : '—'} · click a bed, or walk up and press Space`, x + 14, y + 86, 11, '#7a6a4a', 'left');
}

function drawBottomBar(ctx, state) {
  text(ctx, 'WASD / arrows walk · Space use tool · click a bed to act · M market · N sleep · H help', 24, 590, 12, '#3a2a1e', 'left');
  if (state.message) {
    ctx.globalAlpha = Math.min(1, state.messageT * 2);
    text(ctx, state.message, 300, 546, 13, '#3a2a1e', 'center', 'bold');
    ctx.globalAlpha = 1;
  }
}

// ---- overlays --------------------------------------------------------------

function drawMarketPanel(ctx, state) {
  ctx.fillStyle = 'rgba(40,30,15,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 470;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9b183';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🏪 Market Stall', x + 24, y + 28, 20, '#3a2a1e', 'left', 'bold');
  text(ctx, `🪙 ${state.coins} coins`, x + w - 24, y + 28, 16, '#8a6a1e', 'right', 'bold');
  text(ctx, 'Seeds — buy, then plant them with tool 1', x + 24, y + 56, 12, '#7a6a4a', 'left');
  let yy = y + 82;
  const rows = state.marketRows;
  state.marketHit = [];
  for (const row of rows) {
    const inSeason = row.inSeason;
    ctx.fillStyle = inSeason ? '#ffffff' : '#f2ead8';
    rr(ctx, x + 16, yy - 14, w - 32, 30, 6);
    ctx.fill();
    const label = row.kind === 'seed' ? `🌱 ${row.name} seed` : `⭐ ${row.name}`;
    text(ctx, label, x + 28, yy, 13, inSeason ? '#3a2a1e' : '#9a8a6a', 'left', 'bold');
    text(ctx, row.blurb, x + 210, yy, 11, '#7a6a4a', 'left');
    text(ctx, `owned ${row.owned}`, x + 430, yy, 11, '#7a6a4a', 'left');
    const btn = { x: x + w - 96, y: yy - 13, w: 72, h: 26 };
    const disabled = !inSeason || state.coins < row.cost || (row.kind === 'upgrade' && row.id !== 'fertilizer' && row.owned > 0);
    ctx.fillStyle = disabled ? '#d8d0c0' : '#8fce6e';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 6);
    ctx.fill();
    text(ctx, `${row.cost}c`, btn.x + btn.w / 2, btn.y + 13, 12, '#fff', 'center', 'bold');
    state.marketHit.push({ ...btn, row });
    yy += 36;
  }
  const sellBtn = { x: x + 16, y: y + h - 84, w: 220, h: 36 };
  ctx.fillStyle = basketCount(state) > 0 ? '#f2c14e' : '#d8d0c0';
  rr(ctx, sellBtn.x, sellBtn.y, sellBtn.w, sellBtn.h, 8);
  ctx.fill();
  text(ctx, `Sell harvest · +${basketValue(state)}c`, sellBtn.x + sellBtn.w / 2, sellBtn.y + 18, 13, '#3a2a1e', 'center', 'bold');
  state.sellHit = sellBtn;
  const closeBtn = { x: x + w - 116, y: y + h - 84, w: 100, h: 36 };
  ctx.fillStyle = '#e8b64c';
  rr(ctx, closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h, 8);
  ctx.fill();
  text(ctx, 'Close (M)', closeBtn.x + closeBtn.w / 2, closeBtn.y + 18, 13, '#3a2a1e', 'center', 'bold');
  state.closeHit = closeBtn;
  text(ctx, 'Out-of-season seeds cannot be bought. The scarecrow and big can are one-time buys.', x + 24, y + h - 26, 11, '#7a6a4a', 'left');
}

function drawMorning(ctx, state) {
  ctx.fillStyle = 'rgba(40,30,15,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 520;
  const h = 300;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9b183';
  ctx.lineWidth = 2;
  ctx.stroke();
  const m = state.morning;
  text(ctx, `🌅 Morning of Day ${state.day} — ${seasonForDay(state.day).name}`, x + 24, y + 32, 18, '#3a2a1e', 'left', 'bold');
  text(ctx, `${state.weatherToday.icon} Today: ${state.weatherToday.name}`, x + 24, y + 62, 14, '#3a2a1e', 'left');
  const lines = [
    `${m.grew} beds grew overnight`,
    `${m.matured} crops ripened and are ready`,
    m.pests ? `${m.pests} pest${m.pests > 1 ? 's' : ''} moved in — click them off!` : 'No pests overnight',
    m.eaten ? `${m.eaten} crop${m.eaten > 1 ? 's' : ''} eaten by pests` : 'Nothing was eaten',
  ];
  let yy = y + 100;
  for (const line of lines) {
    text(ctx, '• ' + line, x + 24, yy, 13, '#3a2a1e', 'left');
    yy += 26;
  }
  const btn = { x: x + w / 2 - 90, y: y + h - 64, w: 180, h: 40 };
  ctx.fillStyle = '#8fce6e';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  text(ctx, 'Start the day', btn.x + btn.w / 2, btn.y + 20, 14, '#fff', 'center', 'bold');
  state.morningHit = btn;
}

function drawYearEnd(ctx, state) {
  ctx.fillStyle = 'rgba(40,30,15,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560;
  const h = 420;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9b183';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🎉 The year is done!', x + 28, y + 36, 22, '#3a2a1e', 'left', 'bold');
  text(ctx, '28 days, 4 seasons, one little patch of earth.', x + 28, y + 64, 13, '#7a6a4a', 'left');
  const rank = rankForCoins(state.stats.earned);
  text(ctx, `Gardener rank: ${rank.name}`, x + 28, y + 96, 16, '#3a6b2f', 'left', 'bold');
  text(ctx, `Coins earned: ${state.stats.earned}  ·  Coins spent: ${state.stats.spent}`, x + 28, y + 124, 13, '#3a2a1e', 'left');
  text(ctx, `Crops sold: ${state.stats.sold}  ·  Harvested per crop:`, x + 28, y + 150, 13, '#3a2a1e', 'left');
  let yy = y + 178;
  for (const crop of CROPS) {
    const n = state.stats.perCrop[crop.id] ?? 0;
    circle(ctx, x + 36, yy, 5, crop.fruit);
    text(ctx, `${crop.name}: ${n}`, x + 48, yy, 13, '#3a2a1e', 'left');
    yy += 24;
  }
  const btn = { x: x + w / 2 - 110, y: y + h - 62, w: 220, h: 40 };
  ctx.fillStyle = '#8fce6e';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  text(ctx, 'Play another year', btn.x + btn.w / 2, btn.y + 20, 14, '#fff', 'center', 'bold');
  state.yearHit = btn;
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(40,30,15,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560;
  const h = 380;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#c9b183';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'How to play SUNPATCH', x + 28, y + 34, 20, '#3a2a1e', 'left', 'bold');
  const lines = [
    'Walk with WASD or the arrow keys. Click a bed to use your tool on it,',
    'or stand beside a bed and press Space.',
    '',
    '1 Seeds — plant the selected seed (Q/E picks which seed).',
    '2 Watering Can — water a bed so it can grow. The big can waters a row.',
    '3 Harvest Hands — pick a ripe crop into your basket.',
    '',
    'Crops grow only on watered beds. Rain waters everything for free.',
    'Drought dries beds fast. Pests nibble crops — click them off quickly.',
    'Sell your harvest at the market stall (M) and buy seeds and upgrades.',
    'Sleep at the hut or press N to end the day. The year is 28 days:',
    'Spring, Summer, Autumn, Winter — some crops only grow in one season.',
    '',
    'Goal: earn as many coins as you can before winter ends.',
  ];
  let yy = y + 66;
  for (const line of lines) {
    text(ctx, line, x + 28, yy, 13, '#3a2a1e', 'left');
    yy += 21;
  }
  const btn = { x: x + w / 2 - 70, y: y + h - 58, w: 140, h: 36 };
  ctx.fillStyle = '#8fce6e';
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 8);
  ctx.fill();
  text(ctx, 'Close (H)', btn.x + btn.w / 2, btn.y + 18, 13, '#fff', 'center', 'bold');
  state.helpHit = btn;
}

function drawTitle(ctx, state, t) {
  drawSky(ctx, state, t);
  ctx.fillStyle = 'rgba(255,251,240,0.92)';
  rr(ctx, 180, 90, 600, 380, 16);
  ctx.fill();
  ctx.strokeStyle = '#c9b183';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '☀ SUNPATCH', 480, 160, 52, '#3a6b2f', 'center', 'bold');
  text(ctx, 'a season in the garden', 480, 205, 20, '#7a6a4a', 'center');
  text(ctx, '6 crops · 4 growth stages · 4 seasons · 28 days', 480, 245, 15, '#3a2a1e', 'center');
  text(ctx, '4 weathers · 3 upgrades · pests, rain and ripe tomatoes', 480, 270, 15, '#3a2a1e', 'center');
  const pulse = 0.7 + Math.sin(t * 3) * 0.3;
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter to start', 480, 330, 18, '#3a6b2f', 'center', 'bold');
  ctx.globalAlpha = 1;
  text(ctx, 'WASD walk · 1/2/3 tools · Space use tool · M market · N sleep · H help', 480, 380, 13, '#7a6a4a', 'center');
  text(ctx, 'Plant in season, keep beds watered, shoo the pests, sell the harvest.', 480, 410, 13, '#7a6a4a', 'center');
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.label, f.x, f.y - f.age * 30, 14, f.color, 'center', 'bold');
  }
  ctx.globalAlpha = 1;
}

/** Draw the whole game for the current screen. `t` is seconds since load. */
export function draw(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === 'title') {
    drawTitle(ctx, state, t);
    return;
  }
  drawSky(ctx, state, t);
  // Garden plots.
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      drawPlot(ctx, state, state.plots[row * GRID.cols + col], col, row, t);
    }
  }
  drawHut(ctx, 40, 492);
  drawStall(ctx, 420, 490);
  drawGardener(ctx, state, t);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawInventory(ctx, state);
  drawTools(ctx, state);
  drawBottomBar(ctx, state);
  if (state.weatherToday.weather === 'rain') drawRain(ctx, t);
  drawFloaters(ctx, state);
  if (state.screen === 'market') drawMarketPanel(ctx, state);
  else if (state.screen === 'morning') drawMorning(ctx, state);
  else if (state.screen === 'yearend') drawYearEnd(ctx, state);
  else if (state.screen === 'help') drawHelp(ctx, state);
}
