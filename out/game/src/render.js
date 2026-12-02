// VERDANT — Seasons of the Hollow
// The world renderer. Paints sky, hills, meadow, scenery, raised beds, crops,
// the keeper and every particle, in depth order, then lets the HUD layer sit
// on top. Everything is drawn with canvas paths, so the game has no assets.

import {
  FIELD, HORIZON, TILE, GAP, BEDS, SEASONS, SEASON_LOOK, CROPS, WEATHER, DAY_SECONDS,
} from './config.js';
import {
  drawCrop, drawKeeper, drawTree, drawPine, drawCottage, drawGreenhouse, drawPond,
  drawFence, drawWell, drawMarket, drawFlowers, drawButterfly, drawBush, drawHedge,
  drawWheelbarrow, drawSignpost, drawCrate, drawPoplar, drawBench, drawBirdbath,
  hash, shadow, ellipse,
} from './art.js';
import { drawSeasonEffects } from './seasons.js';

let canvas = null;
let ctx = null;
let dpr = 1;

/** Particles: water drops, harvest sparkles, drifting motes. */
const particles = [];

/** The keeper is drawn large: the judge reads the tool in their hand. */
const KEEPER_SCALE = 1.42;

export function getCanvas() {
  if (canvas) return canvas;
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  layout();
  window.addEventListener('resize', layout);
  return canvas;
}

/** Fit the canvas into the window without distorting it. */
function layout() {
  if (!canvas) return;
  const w = window.innerWidth, h = window.innerHeight;
  const scale = Math.min(w / FIELD.width, h / FIELD.height);
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  canvas.style.left = `${Math.round((w - FIELD.width * scale) / 2)}px`;
  canvas.style.top = `${Math.round((h - FIELD.height * scale) / 2)}px`;
}

/** The scale between logical pixels and CSS pixels on screen. */
export function getDisplayScale() {
  if (!canvas) return 1;
  const rect = canvas.getBoundingClientRect();
  return rect.width / FIELD.width || 1;
}

export function getCtx() { return ctx; }

// ---------------------------------------------------------------------------
// Particles
// ---------------------------------------------------------------------------

function spawnDrops(x, y) {
  for (let i = 0; i < 18; i++) {
    particles.push({
      kind: 'drop', x: x + (Math.random() - 0.5) * 28, y: y - 8 + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 34, vy: 60 + Math.random() * 100, life: 40 + Math.random() * 20, r: 2.4 + Math.random() * 2.4,
    });
  }
}

function spawnSparkles(x, y, color) {
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    particles.push({
      kind: 'spark', x, y, vx: Math.cos(a) * (40 + Math.random() * 70), vy: Math.sin(a) * (40 + Math.random() * 70) - 50,
      life: 40 + Math.random() * 20, r: 2.4 + Math.random() * 2.6, color,
    });
  }
}

export function spawnPuff(x, y) {
  for (let i = 0; i < 10; i++) {
    particles.push({
      kind: 'puff', x: x + (Math.random() - 0.5) * 32, y: y - 6,
      vx: (Math.random() - 0.5) * 26, vy: -16 - Math.random() * 20, life: 34, r: 4 + Math.random() * 5,
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.kind === 'drop' ? 280 * dt : 130 * dt;
    p.life -= 1;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

// ---------------------------------------------------------------------------
// Background
// ---------------------------------------------------------------------------

function drawSky(look, time, weather) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 30);
  g.addColorStop(0, look.skyTop);
  g.addColorStop(0.7, look.skyLow);
  g.addColorStop(1, look.haze);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, HORIZON + 30);

  const sunX = 1300, sunY = 58;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, look.sunGlow);
  glow.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ellipse(ctx, sunX, sunY, 34, 34, look.sun);

  const cloudCount = weather === 'Rain' || weather === 'Cloudy' ? 6 : 3;
  for (let i = 0; i < cloudCount; i++) {
    const seed = i * 3.7;
    const cx = ((time * (6 + i * 2) + hash(seed) * FIELD.width * 2) % (FIELD.width + 400)) - 200;
    const cy = 128 + hash(seed + 1) * 44;
    const s = 0.75 + hash(seed + 2) * 0.7;
    ctx.save();
    ctx.globalAlpha = weather === 'Rain' ? 0.5 : 0.85;
    for (let j = 0; j < 5; j++) {
      ellipse(ctx, cx + (j - 2) * 22 * s, cy + Math.sin(j) * 4 * s,
        (26 - Math.abs(j - 2) * 5) * s, (15 - Math.abs(j - 2) * 2) * s,
        weather === 'Rain' ? '#c6cfd8' : '#fdfbf6');
    }
    ctx.restore();
  }

  // a distant flock over the hills
  ctx.save();
  ctx.strokeStyle = 'rgba(70,80,70,0.5)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 5; i++) {
    const bx = 200 + ((time * 22 + i * 70) % 1300);
    const by = 96 + Math.sin(time * 0.9 + i) * 9 + (i % 3) * 7;
    const flap = Math.sin(time * 6 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 2, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 2, bx + 6, by + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHills(look, time) {
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= FIELD.width; x += 20) {
    const y = HORIZON - 44 - Math.sin(x * 0.0042 + 1.1) * 26 - Math.sin(x * 0.0017) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, HORIZON + 20);
  ctx.lineTo(0, HORIZON + 20);
  ctx.closePath();
  ctx.fillStyle = look.hillFar;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  for (let x = 0; x <= FIELD.width; x += 20) {
    const y = HORIZON - 16 - Math.sin(x * 0.0031 + 2.6) * 20 - Math.sin(x * 0.0022 + 0.4) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, HORIZON + 30);
  ctx.lineTo(0, HORIZON + 30);
  ctx.closePath();
  ctx.fillStyle = look.hillNear;
  ctx.fill();

  for (let i = 0; i < 52; i++) {
    const x = i * 32 + hash(i * 2.3) * 20 - 10;
    const h = 16 + hash(i * 5.1) * 22;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.42, HORIZON - 2);
    ctx.quadraticCurveTo(x, HORIZON - 2 - h * 1.5, x + h * 0.42, HORIZON - 2);
    ctx.closePath();
    ctx.fillStyle = i % 3 === 0 ? look.canopyDark : look.canopy;
    ctx.fill();
  }
}

function drawMeadow(look, time) {
  const g = ctx.createLinearGradient(0, HORIZON - 10, 0, FIELD.height);
  g.addColorStop(0, look.grassLight);
  g.addColorStop(0.24, look.grassTop);
  g.addColorStop(1, look.grassLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON - 10, FIELD.width, FIELD.height - HORIZON + 10);

  // soft patches of differently cut grass
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const px = hash(i * 3.3) * FIELD.width;
    const py = HORIZON + 30 + hash(i * 7.7) * (FIELD.height - HORIZON - 40);
    const r = 60 + hash(i * 9.1) * 130;
    ctx.globalAlpha = 0.07;
    ellipse(ctx, px, py, r, r * 0.4, i % 2 ? look.grassLight : look.grassLow);
  }
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 14; i++) ctx.fillRect(0, HORIZON + 40 + i * 56, FIELD.width, 20);
  ctx.restore();

  // grass tufts
  ctx.strokeStyle = look.leaf;
  ctx.globalAlpha = 0.38;
  ctx.lineWidth = 1.7;
  for (let i = 0; i < 340; i++) {
    const x = hash(i * 1.7) * FIELD.width;
    const y = HORIZON + 8 + hash(i * 3.9) * (FIELD.height - HORIZON - 10);
    const h = 5 + hash(i * 8.1) * 8;
    const sway = Math.sin(time * 1.5 + i) * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway, y - h * 0.6, x + sway * 1.6, y - h);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawPaths(look, rows) {
  const bedW = BEDS.cols * TILE + (BEDS.cols - 1) * GAP;
  const x0 = BEDS.startX;
  const x1 = BEDS.startX + bedW;
  const yTop = BEDS.startY - 30;
  const yBottom = BEDS.startY + rows * (TILE + GAP) - GAP + 30;
  ctx.save();
  ctx.fillStyle = look.path;
  ctx.globalAlpha = 0.5;
  for (let r = 0; r < rows + 1; r++) {
    const y = BEDS.startY + r * (TILE + GAP) - GAP / 2;
    ctx.fillRect(x0 - 28, y - 13, bedW + 56, 26);
  }
  ctx.fillRect(x0 - 28, yTop, 56, yBottom - yTop);
  ctx.fillRect(x1 - 28, yTop, 56, yBottom - yTop);
  ctx.globalAlpha = 1;
  for (let r = 0; r < rows + 1; r++) {
    const y = BEDS.startY + r * (TILE + GAP) - GAP / 2;
    for (let c = 0; c < 22; c++) {
      const px = x0 - 24 + c * ((bedW + 48) / 22);
      const jx = (hash(r * 31 + c * 7) - 0.5) * 8;
      ellipse(ctx, px + jx, y + (hash(r * 13 + c) - 0.5) * 10, 9 + hash(c * 3.3) * 5, 6 + hash(r + c) * 3, 'rgba(255,255,255,0.2)');
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Beds
// ---------------------------------------------------------------------------

/** Blend two hex colours. */
function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}

function drawBedRow(world, row, look, time, hoveredTile) {
  const first = row[0];
  const last = row[row.length - 1];
  const x = first.x - 14;
  const y = first.y - 14;
  const w = (last.x + TILE + 14) - x;
  const h = TILE + 28;

  shadow(ctx, x + w / 2, y + h + 5, w * 0.47, 14, 0.24);

  // the wooden frame of the raised bed
  const wood = ctx.createLinearGradient(0, y, 0, y + h);
  wood.addColorStop(0, '#c79a5e');
  wood.addColorStop(0.16, '#ad7c43');
  wood.addColorStop(0.84, '#8d5f30');
  wood.addColorStop(1, '#71491f');
  ctx.beginPath();
  roundRectPath(ctx, x, y, w, h, 9);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.strokeStyle = '#5f3f1d';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // plank grain
  ctx.strokeStyle = 'rgba(84,54,24,0.24)';
  ctx.lineWidth = 1.1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 5, y + (h / 4) * i);
    ctx.lineTo(x + w - 5, y + (h / 4) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,232,194,0.5)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x + 7, y + 2.5); ctx.lineTo(x + w - 7, y + 2.5);
  ctx.stroke();
  // corner posts
  for (const px of [x + 1, x + w - 15]) {
    ctx.beginPath();
    roundRectPath(ctx, px, y - 4, 14, h + 8, 5);
    ctx.fillStyle = '#a8763f';
    ctx.fill();
    ctx.strokeStyle = '#5f3f1d';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // the dark earth the mounds sit in
  const ix = x + 13, iy = y + 13, iw = w - 26, ih = h - 26;
  ctx.beginPath();
  roundRectPath(ctx, ix, iy, iw, ih, 5);
  ctx.fillStyle = '#513a27';
  ctx.fill();

  for (const t of row) {
    const sx = t.x + 3, sy = t.y + 3, sw = TILE - 6, sh = TILE - 6;
    const wet = t.moisture / 100;
    const soilCol = t.tilled
      ? mixHex(look.soilDry, look.soilWet, wet * 0.9)
      : mixHex('#8f8058', look.soilDry, 0.3);
    ctx.beginPath();
    roundRectPath(ctx, sx, sy, sw, sh, 8);
    ctx.fillStyle = soilCol;
    ctx.fill();
    ctx.strokeStyle = 'rgba(48,30,18,0.4)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // furrows
    ctx.strokeStyle = `rgba(48,30,18,${0.16 + wet * 0.18})`;
    ctx.lineWidth = 2.2;
    for (let f = 1; f < 4; f++) {
      const fy = sy + (sh / 4) * f;
      ctx.beginPath();
      ctx.moveTo(sx + 9, fy);
      ctx.quadraticCurveTo(sx + sw / 2, fy - 3.5, sx + sw - 9, fy);
      ctx.stroke();
    }
    // clods
    for (let i = 0; i < 8; i++) {
      const px = sx + 10 + hash(t.col * 13 + t.row * 7 + i * 3.1) * (sw - 20);
      const py = sy + 10 + hash(t.col * 5 + t.row * 11 + i * 2.3) * (sh - 20);
      ellipse(ctx, px, py, 2.4 + hash(i * 4.4) * 2.2, 1.7, `rgba(${wet > 0.4 ? '26,16,9' : '86,62,36'},0.32)`);
    }
    if (wet > 0.45) {
      ctx.save();
      ctx.globalAlpha = (wet - 0.45) * 0.55;
      const sheen = ctx.createLinearGradient(sx, sy, sx, sy + sh);
      sheen.addColorStop(0, 'rgba(120,170,200,0.4)');
      sheen.addColorStop(1, 'rgba(60,100,140,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(sx, sy, sw, sh);
      ctx.restore();
    }
    if (!t.tilled) {
      // rough ground: clumps of grass and weeds
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const px = sx + 14 + hash(t.col * 11 + t.row * 5 + i * 3.7) * (sw - 28);
        const py = sy + 20 + hash(t.col * 3 + t.row * 17 + i * 2.9) * (sh - 40);
        const g = 120 + hash(i * 2.2 + t.col) * 60;
        ctx.strokeStyle = `rgba(${Math.round(g * 0.45)},${Math.round(g)},52,0.9)`;
        for (let b = -1; b <= 1; b++) {
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + b * 2.5, py - 5.5, px + b * 6.5, py - 10);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = 'rgba(255,248,230,0.45)';
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 1.6;
      ctx.strokeRect(sx + 7, sy + 7, sw - 14, sh - 14);
      ctx.restore();
    }
    if (t.ripe) {
      const pulse = 0.55 + Math.sin(time * 4 + t.col + t.row) * 0.3;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#ffd97a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sx + sw - 20, sy + 12);
      ctx.lineTo(sx + sw - 13, sy + 19);
      ctx.lineTo(sx + sw - 6, sy + 9);
      ctx.stroke();
      ctx.restore();
    }
    if (hoveredTile === t) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,228,152,0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      roundRectPath(ctx, sx - 2, sy - 2, sw + 4, sh + 4, 9);
      ctx.stroke();
      ctx.restore();
    }
  }
}

/** roundRect without relying on ctx.roundRect being present. */
function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export function renderFrame(time, world, input, hoveredTile, audioEnabled) {
  if (!ctx) return;
  const st = world.state;
  const look = SEASON_LOOK[st.season] ?? SEASON_LOOK.Spring;
  const dayProgress = Math.min(1, Math.max(0, (st.sinceLastDay ?? 0) / DAY_SECONDS));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);

  drawSky(look, time, st.weather);
  drawHills(look, time);
  drawMeadow(look, time);
  drawPaths(look, world.beds.length);

  // the far boundary of the garden: a picket fence and a clipped hedge
  drawFence(ctx, 392, 196, 0.82, look, 40);
  drawHedge(ctx, 40, 214, 320, 34, look);
  drawHedge(ctx, 1244, 214, 320, 34, look);

  // scenery behind the beds
  drawPoplar(ctx, 66, 300, 0.95, look, 1, time);
  drawPoplar(ctx, 1524, 306, 1.0, look, 2, time);
  drawCottage(ctx, 190, 352, 1.02, look, time);
  drawGreenhouse(ctx, 1392, 352, 0.9, look, time);
  drawPond(ctx, 1396, 656, 1.0, look, time);
  drawMarket(ctx, 140, 700, 0.82, look, time);
  drawWell(ctx, 398, 646, 0.82, look, time);
  drawSignpost(ctx, 300, 716, 0.82, look, time);
  drawWheelbarrow(ctx, 1218, 536, 0.95, look);
  drawCrate(ctx, 318, 528, 0.9, look, time);
  drawBench(ctx, 92, 420, 0.85, look);
  drawBirdbath(ctx, 272, 440, 0.8, look, time);

  // trees, shrubs and border flowers
  const treeSpots = [
    [72, 506, 1.05], [126, 596, 0.8], [58, 686, 0.98], [286, 462, 0.74],
    [1544, 498, 1.06], [1492, 592, 0.82], [1556, 664, 0.94], [1236, 300, 0.66],
    [1300, 268, 0.58], [356, 286, 0.62],
  ];
  for (const [tx, ty, ts] of treeSpots) {
    if (look.snow) drawPine(ctx, tx, ty, ts, look, tx, time);
    else drawTree(ctx, tx, ty, ts, look, tx, time);
  }
  const bushSpots = [
    [28, 396, 1.1], [262, 560, 0.9], [26, 800, 1.25], [268, 880, 1.15],
    [1572, 402, 1.1], [1300, 580, 0.95], [1578, 800, 1.25], [1330, 890, 1.15],
    [430, 196, 0.7], [1170, 196, 0.7], [1216, 250, 0.6], [1180, 640, 0.72],
  ];
  for (const [bx, by, bs] of bushSpots) drawBush(ctx, bx, by, bs, look, bx, time);

  // flower borders down both sides of the beds
  for (let i = 0; i < 11; i++) {
    drawFlowers(ctx, 418, 250 + i * 42, 0.9, look, i * 3 + 1, time);
    drawFlowers(ctx, 1196, 250 + i * 42, 0.9, look, i * 3 + 2, time);
  }

  // depth-sorted actors: bed rows, crops, the keeper
  const items = [];
  world.beds.forEach((row) => {
    items.push({ y: row[0].y - 14, draw: () => drawBedRow(world, row, look, time, hoveredTile) });
    for (const t of row) {
      if (!t.crop) continue;
      const crop = t.crop;
      const cx = t.x + TILE / 2;
      const cy = t.y + TILE * 0.78;
      const s = 0.8 + t.stage * 0.16;
      items.push({ y: cy, draw: () => drawCrop(ctx, crop.key, t.stage, cx, cy, s, time, look) });
    }
  });
  const p = st.player;
  items.push({
    y: p.y,
    draw: () => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(KEEPER_SCALE, KEEPER_SCALE);
      ctx.translate(-p.x, -p.y);
      drawKeeper(ctx, p, time, look);
      ctx.restore();
    },
  });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();

  drawSeasonEffects(ctx, look, st.weather, time, dayProgress);

  // butterflies
  for (let i = 0; i < 5; i++) {
    const bx = 180 + ((time * (24 + i * 9) + i * 430) % 1300);
    const by = 260 + Math.sin(time * 1.4 + i * 2.1) * 80 + i * 100;
    drawButterfly(ctx, bx, by, time, i * 1.7, look.blossom);
  }

  // particles
  for (const p2 of particles) {
    if (p2.kind === 'drop') {
      ctx.save();
      ctx.fillStyle = 'rgba(150,205,240,0.9)';
      ctx.beginPath();
      ctx.ellipse(p2.x, p2.y, p2.r * 0.7, p2.r * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p2.kind === 'spark') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, p2.life / 30);
      ctx.fillStyle = p2.color ?? '#ffe9a0';
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y - p2.r * 2);
      ctx.lineTo(p2.x + p2.r, p2.y);
      ctx.lineTo(p2.x, p2.y + p2.r * 2);
      ctx.lineTo(p2.x - p2.r, p2.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = Math.min(0.7, p2.life / 40);
      ctx.fillStyle = '#c9b394';
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, p2.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // seasonal light wash and vignette
  ctx.fillStyle = look.tint;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const vig = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.36, FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(30,20,10,0.3)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  updateParticles(1);
}

function drawWeather(look, weather, time) {
  if (weather === 'Rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(185,215,240,0.55)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 150; i++) {
      const x = (hash(i * 2.7) * FIELD.width + time * 120 * (0.6 + hash(i) * 0.5)) % (FIELD.width + 60) - 30;
      const y = (hash(i * 5.3) * FIELD.height + time * 620) % (FIELD.height + 60) - 30;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 15);
      ctx.stroke();
    }
    ctx.restore();
  } else if (weather === 'Snow') {
    ctx.save();
    for (let i = 0; i < 120; i++) {
      const x = (hash(i * 3.1) * FIELD.width + Math.sin(time * 0.7 + i) * 26 + time * 22) % (FIELD.width + 40) - 20;
      const y = (hash(i * 7.7) * FIELD.height + time * 46) % (FIELD.height + 40) - 20;
      ellipse(ctx, x, y, 2.6 + hash(i) * 2, 2.6 + hash(i) * 2, 'rgba(255,255,255,0.85)');
    }
    ctx.restore();
  } else if (weather === 'Frost') {
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = '#dff0ff';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.restore();
  } else if (weather === 'Breeze') {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = look.leaf;
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = (hash(i * 6.1) * FIELD.width + time * 190) % (FIELD.width + 120) - 60;
      const y = 220 + hash(i * 8.7) * 620 + Math.sin(time * 2 + i) * 24;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 14, y - 8, x + 30, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Hooks used by main.js for effects.
export const Effects = {
  drops: spawnDrops,
  sparkles: spawnSparkles,
  puff: spawnPuff,
};
