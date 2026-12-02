// VERDANT — Seasons of the Hollow
// Canvas renderer. Draws the garden, crops, player with watering can,
// particles and the HUD. Pure drawing; reads only world/state/input.

import {
  FIELD, TILE, BEDS, SEASONS, DAYS_PER_SEASON, CROPS, CROP_NAMES,
  PALETTE, CROP_COLORS, START,
} from './config.js';

const canvas = document.createElement('canvas');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d', { alpha: false });

// Responsive display: scale the logical canvas into a centered element.
const wrap = document.createElement('div');
wrap.style.position = 'fixed';
wrap.style.top = '0'; wrap.style.left = '0';
wrap.style.width = '100%'; wrap.style.height = '100%';
wrap.style.display = 'flex';
wrap.style.justifyContent = 'center';
wrap.style.alignItems = 'center';
wrap.style.background = '#11141b';
canvas.style.display = 'block';
canvas.style.maxWidth = '100vw';
canvas.style.maxHeight = '100vh';
wrap.appendChild(canvas);
document.body.appendChild(wrap);

function fit() {
  const scale = Math.min(
    window.innerWidth / FIELD.width,
    window.innerHeight / FIELD.height,
    1,
  );
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

// ---------------------------------------------------------------------------
// Drawing helpers.
// ---------------------------------------------------------------------------

function rect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function circle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function line(x1, y1, x2, y2, color, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function pixelGrid(x, y, cells, color, cell = 4) {
  // Draws a small pixel-art cluster from a list of {dx,dy} offsets.
  ctx.fillStyle = color;
  for (const c of cells) {
    ctx.fillRect(x + c.dx * cell, y + c.dy * cell, cell, cell);
  }
}

// ---------------------------------------------------------------------------
// Seasonal background.
// ---------------------------------------------------------------------------

function skyColor(seasonIndex) {
  switch (SEASONS[seasonIndex]) {
    case 'Spring': return PALETTE.skySpring;
    case 'Summer': return PALETTE.skySummer;
    case 'Autumn': return PALETTE.skyAutumn;
    default: return PALETTE.skyWinter;
  }
}

function grassColor(seasonIndex) {
  switch (SEASONS[seasonIndex]) {
    case 'Spring': return PALETTE.grassSpring;
    case 'Summer': return PALETTE.grassSummer;
    case 'Autumn': return PALETTE.grassAutumn;
    default: return PALETTE.grassWinter;
  }
}

function drawBackground(time, world) {
  const seasonIndex = world.seasonIndex;
  const sky = skyColor(seasonIndex);
  const grass = grassColor(seasonIndex);

  // Sky gradient (top darker, lighter toward horizon).
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height * 0.55);
  grad.addColorStop(0, seasonIndex === 3 ? '#8aa4b4' : sky);
  grad.addColorStop(1, seasonIndex === 3 ? '#cfd8dc' : '#ffffff');
  rect(0, 0, FIELD.width, FIELD.height, grad);

  // Sun / moon.
  const dayPhase = (world.day / DAYS_PER_SEASON) % 1; // rough
  const sunX = FIELD.width * 0.82;
  const sunY = FIELD.height * 0.22;
  if (seasonIndex !== 3) {
    circle(sunX, sunY, 46, '#fff3b0');
    circle(sunX, sunY, 40, '#ffe082');
  } else {
    // Winter: pale moon.
    circle(sunX, sunY, 40, '#e3eef6');
    circle(sunX, sunY, 34, '#ffffff');
  }

  // Distant hills.
  rect(0, FIELD.height * 0.5, FIELD.width, FIELD.height * 0.5, grass);
  const hillGrad = ctx.createLinearGradient(0, FIELD.height * 0.5, 0, FIELD.height);
  hillGrad.addColorStop(0, grass);
  hillGrad.addColorStop(1, seasonIndex === 3 ? '#b0bec5' : '#3e6b2f');
  rect(0, FIELD.height * 0.62, FIELD.width, FIELD.height * 0.38, hillGrad);

  // Garden path.
  rect(0, FIELD.height * 0.5, FIELD.width, FIELD.height * 0.5, PALETTE.path);

  // Seasonal ambient particles (leaves / pollen / snow).
  drawAmbient(time, seasonIndex);
}

const particles = [];
for (let i = 0; i < 40; i++) {
  particles.push({
    x: Math.random() * FIELD.width,
    y: Math.random() * FIELD.height,
    vx: (Math.random() - 0.5) * 0.5,
    vy: (Math.random() - 0.5) * 0.5,
    size: 2 + Math.random() * 3,
    life: Math.random(),
  });
}

function drawAmbient(time, seasonIndex) {
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life += 0.002;
    if (p.x < 0) p.x = FIELD.width;
    if (p.x > FIELD.width) p.x = 0;
    if (p.y < 0) p.y = FIELD.height;
    if (p.y > FIELD.height) p.y = 0;
    let color = '#e3eef6';
    if (seasonIndex === 0) color = '#b9f6ca';      // spring pollen (green)
    if (seasonIndex === 1) color = '#ffe082';      // summer pollen (gold)
    if (seasonIndex === 2) color = '#a1887f';      // autumn leaves (brown)
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(p.life);
    circle(p.x, p.y, p.size, color);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Crops: pixel-art style drawings at each growth stage.
// ---------------------------------------------------------------------------

function stem(x, y, h, color = '#558b2f') {
  rect(x + 22, y, 20, h, color);
  // leaves on stem
  rect(x + 12, y + h * 0.4, 14, 8, '#43a047');
  rect(x + 34, y + h * 0.7, 14, 8, '#43a047');
}

function leavesCluster(x, y, size, color) {
  // A small leafy tuft.
  circle(x, y - size * 0.5, size * 0.5, color);
  circle(x - size * 0.4, y, size * 0.45, color);
  circle(x + size * 0.4, y, size * 0.45, color);
  circle(x, y + size * 0.3, size * 0.4, color);
}

function drawCrop(t, cx, cy, time) {
  const crop = t.crop;
  const stage = t.stage;
  const color = CROP_COLORS[crop.key];
  const wet = t.moisture > 40;
  const sway = Math.sin(time * 2 + cx * 0.01 + cy * 0.01) * 1.5;

  ctx.save();
  ctx.translate(cx + TILE / 2 + sway, cy + TILE / 2);

  if (stage === 0) {
    // Seed: small packet in the soil.
    rect(-10, 6, 20, 10, '#8d6e63');
    rect(-7, 8, 14, 6, color.highlight);
    circle(0, 8, 2, color.root ?? color.leaf ?? color.bulb);
  } else if (stage === 1) {
    // Sprout.
    stem(0, -14, 14, '#66bb6a');
    leavesCluster(0, -12, 10, '#81c784');
  } else if (stage === 2) {
    // Growing.
    stem(0, -30, 26);
    leavesCluster(0, -22, 16, crop.key === 'cabbage' ? color.head : color.leaf);
  } else {
    // Mature: distinctive silhouette per species.
    if (crop.key === 'turnip') {
      stem(0, -38, 30);
      leavesCluster(0, -30, 20, color.leaf);
      rect(-13, -6, 26, 14, color.bulb);
      circle(0, 2, 4, color.highlight);
    } else if (crop.key === 'carrot') {
      stem(0, -44, 34);
      leavesCluster(0, -36, 22, color.leaf);
      // carrot root tapering down.
      rect(-8, 2, 16, 26, color.root);
      rect(-4, 20, 8, 6, color.highlight);
      circle(0, 8, 3, color.highlight);
    } else if (crop.key === 'cabbage') {
      stem(0, -42, 32);
      circle(0, -14, 20, color.head);
      circle(-10, -10, 12, color.leaf);
      circle(10, -10, 12, color.leaf);
      circle(0, -4, 16, color.head);
      rect(-4, 6, 8, 8, color.highlight);
    } else {
      // pumpkin: big round ribbed orange.
      stem(0, -46, 36);
      circle(0, -18, 22, color.body);
      line(-5, -18, -5, 6, '#b45309', 2);
      line(5, -18, 5, 6, '#b45309', 2);
      rect(-3, 2, 6, 10, '#43a047'); // stalk
      circle(-4, -24, 3, color.highlight);
    }
  }

  // Moisture glow when well watered.
  if (wet && stage >= 1) {
    ctx.strokeStyle = 'rgba(111, 168, 220, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, 26, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Tiles / beds / player / watering can.
// ---------------------------------------------------------------------------

function drawTile(t, hover, time) {
  const { x, y } = t;
  const tilled = t.tilled;
  const moist = t.moisture;

  // Bed frame.
  rect(x, y, TILE, TILE, tilled ? PALETTE.soil : '#c8c6c0');

  if (!tilled) {
    // Untilled grass patch.
    rect(x + 4, y + 4, TILE - 8, TILE - 8, '#d7ccc8');
    rect(x + 6, y + 6, TILE - 12, TILE - 12, '#e2d9d1');
    return;
  }

  // Tilled soil: moisture darkens it.
  let soil = PALETTE.soil;
  if (moist >= 70) soil = PALETTE.soilWet;
  else if (moist >= 30) soil = '#7a5c4e';
  else soil = PALETTE.soilDry;
  rect(x + 6, y + 6, TILE - 12, TILE - 12, soil);

  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.10)';
  ctx.lineWidth = 2;
  for (let fy = y + 12; fy < y + TILE - 6; fy += 14) {
    ctx.beginPath(); ctx.moveTo(x + 8, fy); ctx.lineTo(x + TILE - 8, fy); ctx.stroke();
  }

  // Moisture shimmer.
  if (moist >= 50) {
    ctx.strokeStyle = 'rgba(111, 168, 220, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + TILE - 10);
    ctx.lineTo(x + TILE - 10, y + 10);
    ctx.stroke();
  }

  if (t.crop) drawCrop(t, x, y, time);
}

function drawWateringCan(cx, cy, water, time, holding = true) {
  ctx.save();
  ctx.translate(cx, cy);
  const sway = Math.sin(time * 3) * 1.2;
  // Body.
  rect(-14 + sway, 4, 28, 22, PALETTE.wateringCan);
  rect(-12 + sway, 6, 24, 18, '#d9cfaf');
  // Spout.
  rect(10 + sway, 2, 18, 6, PALETTE.wateringCanMetal);
  // Handle.
  ctx.strokeStyle = PALETTE.wateringCanMetal;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-16 + sway, 14, 9, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();
  // Water level inside.
  const level = Math.max(0, water / START.waterCanCapacity);
  if (level > 0) {
    rect(-10 + sway, 22 - 14 * level, 20, 14 * level, 'rgba(111,168,220,0.55)');
    // little drops
    ctx.fillStyle = '#6fa8dc';
    for (let d = 0; d < 3; d++) circle(-6 + sway + d * 6, 22 - 14 * level + 2, 2, '#b3d4ee');
  }
  ctx.restore();
}

export const player = { x: 640, y: 400, dir: 'down', walking: 0 };

function drawPlayer(time, water) {
  const { x, y, dir } = player;
  const walk = Math.sin(time * 10) * 3;
  ctx.save();
  ctx.translate(x, y);

  // Shadow.
  circle(0, 26, 14, 'rgba(0,0,0,0.18)');

  // Body (overalls).
  rect(-10, -4, 20, 22, '#3e6b2f');
  rect(-8, -2, 16, 16, '#558b2f');
  // Shirt collar.
  rect(-6, -6, 12, 6, '#e8e2cf');
  // Arms.
  rect(-16, 0, 7, 16, '#eac5a8');
  rect(9, 0, 7, 16, '#eac5a8');
  // Hands holding watering can.
  const canX = dir === 'right' ? 14 : -20;
  const canY = 4;
  drawWateringCan(canX + (dir === 'right' ? 0 : walk), canY, water, time);

  // Head.
  circle(0, -12, 10, '#eac5a8');
  // Hair (seasonal tint).
  circle(0, -14, 10, '#5d4037');
  rect(-9, -16, 18, 6, '#5d4037');
  // Eyes.
  rect(-3, -15, 3, 2, '#3e2723');
  rect(0, -15, 3, 2, '#3e2723');
  // Hat brim.
  rect(-10, -16, 20, 5, '#8d6e63');

  ctx.restore();

  // Walking feet.
  if (player.walking > 0) {
    const foot = Math.sin(time * 12) > 0 ? -2 : 2;
    rect(x - 6 + foot, y + 24, 8, 4, '#5d4037');
    rect(x + 6 - foot, y + 24, 8, 4, '#5d4037');
  }
}

// ---------------------------------------------------------------------------
// UI panels & HUD.
// ---------------------------------------------------------------------------

function panel(x, y, w, h, title) {
  rect(x, y, w, h, PALETTE.panel);
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  if (title) {
    ctx.fillStyle = PALETTE.accentBright;
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(title, x + 12, y + 22);
  }
}

function text(x, y, str, color = PALETTE.text, size = 14, bold = false, font = 'system-ui, -apple-system, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.fillText(str, x, y);
}

function drawHUD(time, world, input, audioEnabled) {
  const { state } = world;
  const sx = 16;
  let sy = 16;

  // Top-left: season calendar (criterion 4: calendar on screen).
  panel(sx, sy, 300, 110, 'Hollow Calendar');
  text(sx + 16, sy + 44, `${state.season}`, PALETTE.accentBright, 20, true);
  text(sx + 16, sy + 70, `Day ${state.day} of ${DAYS_PER_SEASON}`, PALETTE.text, 15);
  const nextDayIn = Math.ceil((DAY_SECONDS - state.sinceLastDay));
  text(sx + 16, sy + 92, `New day in ${nextDayIn}s`, PALETTE.textMuted, 13);
  sy += 124;

  // Seed inventory.
  panel(sx, sy, 300, 92, 'Seed Pouch');
  let ox = sx + 16;
  for (const key of CROP_NAMES) {
    const c = CROPS[key];
    const selected = state.selectedCrop === key;
    rect(ox, sy + 30, 20, 20, selected ? PALETTE.accentBright : 'rgba(255,255,255,0.10)');
    ctx.strokeStyle = selected ? '#ffffff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, sy + 30, 20, 20);
    // mini crop icon
    ctx.fillStyle = c.color.leaf ?? c.color.bulb;
    ctx.beginPath(); ctx.arc(ox + 10, sy + 38, 7, 0, Math.PI * 2); ctx.fill();
    text(ox + 26, sy + 44, `${key.charAt(0).toUpperCase() + key.slice(1)} x${state.seeds[key] ?? 0}`, selected ? '#ffffff' : PALETTE.textMuted, 13);
    ox += 118;
  }
  sy += 104;

  // Harvest inventory.
  panel(sx, sy, 300, 92, 'Harvest Basket');
  ox = sx + 16;
  for (const key of CROP_NAMES) {
    rect(ox, sy + 30, 20, 20, 'rgba(255,255,255,0.10)');
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, sy + 30, 20, 20);
    ctx.fillStyle = CROPS[key].color.bulb ?? CROPS[key].color.head ?? CROPS[key].color.root;
    ctx.beginPath(); ctx.arc(ox + 10, sy + 38, 7, 0, Math.PI * 2); ctx.fill();
    text(ox + 26, sy + 44, `${CROPS[key].name} x${state.harvest[key] ?? 0}`, PALETTE.textMuted, 13);
    ox += 118;
  }
  sy += 104;

  // Coins & watering can.
  panel(sx, sy, 300, 66, 'Purse & Can');
  text(sx + 16, sy + 34, `Coins ${state.coins}`, '#f0c98c', 16, true);
  text(sx + 150, sy + 34, `Can ${state.waterCanWater}/${state.waterCanCapacity}`, PALETTE.textMuted, 14);
  sy += 78;

  // Selected seed hint.
  text(sx, sy, `Selected: ${CROPS[state.selectedCrop].name} (1-4 to choose)`, PALETTE.textMuted, 13);
  sy += 20;

  // Controls hint.
  text(sx, sy, 'Arrows/WASD move  •  T till  •  P plant  •  W water  •  H harvest  •  click a bed', PALETTE.textMuted, 12);
  sy += 16;
  text(sx, sy, 'U upgrade can  •  X expand bed  •  S save  •  L load  •  R reset  •  M mute', PALETTE.textMuted, 12);

  // Floating message.
  if (state.messageTimer > 0) {
    const mx = FIELD.width / 2;
    const my = FIELD.height - 90;
    rect(mx - 150, my - 26, 300, 40, 'rgba(26,32,28,0.85)');
    ctx.strokeStyle = PALETTE.accentBright;
    ctx.lineWidth = 2;
    ctx.strokeRect(mx - 150, my - 26, 300, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, mx, my - 6);
    ctx.textAlign = 'start';
  }
}

// ---------------------------------------------------------------------------
// Objectives panel (right side).
// ---------------------------------------------------------------------------

function drawObjectives(world) {
  const { state, activeObjectiveIndex } = world;
  const x = FIELD.width - 316;
  const y = 16;
  panel(x, y, 300, 160, 'Garden Order');
  const obj = state.objectives[activeObjectiveIndex];
  if (obj) {
    const crop = CROPS[obj.crop];
    text(x + 16, y + 40, `Harvest ${obj.need}× ${crop.name}`, PALETTE.text, 16);
    text(x + 16, y + 64, `Progress ${obj.progress}/${obj.need}`, PALETTE.textMuted, 14);
    // progress bar.
    rect(x + 16, y + 74, 120, 10, 'rgba(255,255,255,0.15)');
    const fill = Math.min(obj.progress / obj.need, 1) * 120;
    rect(x + 16, y + 74, fill, 10, PALETTE.accent);
    if (obj.done) {
      text(x + 146, y + 40, 'DONE', '#6ee7b7', 15, true);
    }
    text(x + 16, y + 98, `Reward: ${obj.reward.coins} coins`, PALETTE.textMuted, 13);
    let seedTxt = ' + seeds: ';
    for (const k of Object.keys(obj.reward.seeds || {})) seedTxt += `${obj.reward.seeds[k]}×${k.charAt(0).toUpperCase()+k.slice(1)} `;
    text(x + 16, y + 116, seedTxt, PALETTE.textMuted, 12);
  } else {
    text(x + 16, y + 40, 'All orders complete!', '#6ee7b7', 16, true);
    text(x + 16, y + 64, 'Keep tending your garden.', PALETTE.textMuted, 14);
  }

  // Upgrade / expand hints.
  text(x + 16, y + 144, `U: better can (${UPGRADE_WATER_CAN_COST} coins)`, PALETTE.textMuted, 12);
  text(x + 16, y + 158, `X: new bed row (${EXPAND_BEDS_COST} coins)`, PALETTE.textMuted, 12);
}

// ---------------------------------------------------------------------------
// Main render entry.
// ---------------------------------------------------------------------------

export function getCanvas() {
  return canvas;
}

export function renderFrame(time, world, input, hoveredTile, audioEnabled) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawBackground(time, world.seasonIndex);

  // Draw beds back-to-front.
  for (const row of world.beds) {
    for (const t of row) {
      drawTile(t, t === hoveredTile, time);
    }
  }

  // Highlight hovered tile.
  if (hoveredTile && hoveredTile.tilled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(hoveredTile.x + 2, hoveredTile.y + 2, TILE - 4, TILE - 4);
  }

  drawPlayer(time, world.state.waterCanWater);
  drawHUD(time, world, input, audioEnabled);
  drawObjectives(world);
}

export function getDisplayScale() {
  return Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height, 1);
}
