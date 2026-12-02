// VERDANT — Seasons of the Hollow
// The HUD: calendar, purse and upgrades, seed satchel, tool belt, harvest
// basket, the Ledger's order and the contextual hints. Painted with canvas
// paths so the interface reads as part of the game's world rather than as
// default browser widgets. Every panel is also a real control.

import { FIELD, SEASONS, CROPS, CROP_NAMES, UPGRADES, STAGE_LABEL } from './config.js';
import { drawSeedPacket, drawProduce, drawCoin, drawWateringCan, drawHoe, drawBasket, ellipse, roundRect, hash } from './art.js';
import { TOOLS } from './world.js';

const SERIF = 'Georgia, "Iowan Old Style", "Palatino Linotype", serif';
const SANS = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

const regions = [];

function region(x, y, w, h, action, payload = null) {
  regions.push({ x, y, w, h, action, payload });
}

/** Hit-test the HUD. Returns the action under a logical point, or null. */
export function hitUI(x, y) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

/** The dark, gold-framed panel the game draws its panels on. */
function panel(ctx, x, y, w, h, title, accent = '#d9b46a') {
  ctx.save();
  // drop shadow
  ctx.beginPath();
  roundRect(ctx, x + 3, y + 6, w, h, 12);
  ctx.fillStyle = 'rgba(18,14,10,0.35)';
  ctx.fill();
  // frame
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(48,40,30,0.93)');
  g.addColorStop(1, 'rgba(28,24,18,0.93)');
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // inner line
  ctx.beginPath();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 9);
  ctx.strokeStyle = 'rgba(217,180,106,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // corner rivets
  ctx.fillStyle = accent;
  for (const [rx, ry] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
    ellipse(ctx, rx, ry, 2.4, 2.4, accent);
  }
  if (title) {
    ctx.font = `600 13px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.letterSpacing = '1.5px';
    ctx.fillText(title.toUpperCase(), x + 16, y + 21);
    ctx.letterSpacing = '0px';
  }
  ctx.restore();
}

/** A clickable button inside a panel. */
function button(ctx, x, y, w, h, label, hover, enabled = true, sub = null) {
  const bg = enabled ? (hover ? 'rgba(217,180,106,0.34)' : 'rgba(217,180,106,0.15)') : 'rgba(120,110,90,0.12)';
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, 7);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = enabled ? (hover ? '#f0d79b' : 'rgba(217,180,106,0.7)') : 'rgba(150,140,120,0.3)';
  ctx.lineWidth = hover && enabled ? 2 : 1.2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = enabled ? (hover ? '#fff4d6' : '#efe3c8') : 'rgba(210,200,180,0.4)';
  ctx.font = `600 ${sub ? 13 : 14}px ${SANS}`;
  ctx.fillText(label, x + w / 2, y + (sub ? h / 2 - 1 : h / 2 + 5));
  if (sub) {
    ctx.font = `11px ${SANS}`;
    ctx.fillStyle = enabled ? 'rgba(240,225,190,0.75)' : 'rgba(200,190,170,0.35)';
    ctx.fillText(sub, x + w / 2, y + h / 2 + 12);
  }
  ctx.textAlign = 'left';
}

const SEASON_COLOR = {
  Spring: '#a7d97c', Summer: '#ffd166', Autumn: '#e5893c', Winter: '#a8cfe8',
};

/** The seasonal calendar, top left. */
function drawCalendar(ctx, world, time) {
  const st = world.state;
  const x = 22, y = 18, w = 306, h = 146;
  panel(ctx, x, y, w, h, 'Hollow Calendar');

  // season name
  ctx.font = `700 30px ${SERIF}`;
  ctx.fillStyle = SEASON_COLOR[st.season] ?? '#fff';
  ctx.fillText(st.season, x + 16, y + 58);

  // day line
  ctx.font = `13px ${SANS}`;
  ctx.fillStyle = 'rgba(240,232,212,0.78)';
  ctx.fillText(`Day ${st.day} of 10  ·  Year ${Math.floor((st.totalDays - 1) / 40) + 1}`, x + 16, y + 76);

  // day pips
  const pipX = x + 16;
  for (let i = 0; i < 10; i++) {
    const px = pipX + i * 14;
    ellipse(ctx, px + 5, y + 90, 4.6, 4.6, i < st.day ? SEASON_COLOR[st.season] : 'rgba(220,210,190,0.22)');
    if (i === st.day - 1) {
      ctx.beginPath();
      ctx.arc(px + 5, y + 90, 7.4, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffe9a0';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // season wheel
  const wx = x + 246, wy = y + 104;
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i / 4) * Math.PI * 2;
    const px = wx + Math.cos(a) * 33;
    const py = wy + Math.sin(a) * 33;
    const on = i === st.seasonIndex;
    ellipse(ctx, px, py, on ? 15 : 11, on ? 15 : 11, on ? SEASON_COLOR[SEASONS[i]] : 'rgba(210,200,180,0.16)');
    ctx.font = `600 ${on ? 11 : 9}px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#2c2416' : 'rgba(235,225,205,0.6)';
    ctx.fillText(SEASONS[i].slice(0, 2), px, py + 4);
    ctx.textAlign = 'left';
  }
  ellipse(ctx, wx, wy, 8, 8, 'rgba(230,215,185,0.35)');

  // weather chip
  const wx2 = x + 16;
  ctx.font = `13px ${SANS}`;
  ctx.fillStyle = 'rgba(240,232,212,0.85)';
  ctx.fillText(WEATHER_ICON[st.weather] ?? '☀', wx2, y + 122);
  ctx.fillText(st.weather, wx2 + 20, y + 122);
  ctx.font = `11px ${SANS}`;
  ctx.fillStyle = 'rgba(217,180,106,0.75)';
  ctx.fillText(WEATHER_NOTE[st.weather] ?? 'A fair day in the Hollow', wx2 + 78, y + 122);
}

const WEATHER_ICON = { Clear: '☀', Cloudy: '☁', Rain: '☂', Breeze: '≈', Frost: '❄', Snow: '❅' };
const WEATHER_NOTE = {
  Clear: 'Fine weather in the Hollow',
  Cloudy: 'Cloud shadows drift over',
  Rain: 'Rain waters the beds',
  Breeze: 'A breeze stirs the leaves',
  Frost: 'Frost slows the tender crops',
  Snow: 'Snow rests the sleeping soil',
};

/** The purse, the water gauge and the upgrade shelf, top right. */
function drawPurse(ctx, world, input, hover) {
  const st = world.state;
  const x = 992, y = 18, w = 586, h = 146;
  panel(ctx, x, y, w, h, 'Purse & Workshop');

  // coins
  drawCoin(ctx, x + 34, y + 52, 17);
  ctx.font = `700 30px ${SERIF}`;
  ctx.fillStyle = '#ffe08a';
  const coinText = String(st.coins);
  ctx.fillText(coinText, x + 60, y + 62);
  ctx.font = `12px ${SANS}`;
  ctx.fillStyle = 'rgba(240,232,212,0.6)';
  ctx.fillText('coins', x + 66 + ctx.measureText(coinText).width * 2.1, y + 62);

  // watering can gauge
  drawWateringCan(ctx, x + 258, y + 48, 0.62, 1);
  ctx.font = `600 14px ${SANS}`;
  ctx.fillStyle = '#e8ddc4';
  ctx.fillText(`Water ${st.waterCanWater}/${st.waterCanCapacity}`, x + 292, y + 46);
  const barX = x + 292, barY = y + 54, barW = 118, barH = 9;
  ctx.beginPath();
  roundRect(ctx, barX, barY, barW, barH, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  ctx.beginPath();
  roundRect(ctx, barX, barY, barW * (st.waterCanWater / st.waterCanCapacity), barH, 4);
  ctx.fillStyle = '#6fb6dd';
  ctx.fill();

  // upgrade shelf
  const ups = ['can', 'soil', 'beds', 'frame'];
  const bw = 134, bh = 56;
  ups.forEach((id, i) => {
    const up = UPGRADES[id];
    const bx = x + 16 + i * (bw + 8);
    const by = y + 78;
    const owned = st.owned[id];
    const canBuy = !owned && st.coins >= up.cost;
    const isHover = hover && hover.action === 'upgrade' && hover.payload === id;
    button(ctx, bx, by, bw, bh, owned ? `✓ ${up.name}` : up.name, isHover, !owned,
      owned ? 'owned' : `${up.cost} coins · ${up.short}`);
    region(bx, by, bw, bh, 'upgrade', id);
  });
}

/** The Ledger's standing order, top centre. */
function drawLedger(ctx, world, input, hover) {
  const st = world.state;
  const order = world.currentOrder();
  const x = 340, y = 18, w = 640, h = 78;
  panel(ctx, x, y, w, h, 'Hollow Ledger');

  if (!order) {
    ctx.font = `600 17px ${SERIF}`;
    ctx.fillStyle = '#efe3c8';
    ctx.fillText('Every order is filled — the Hollow is grateful.', x + 20, y + 54);
    return;
  }
  const crop = CROPS[order.crop];
  drawProduce(ctx, x + 42, y + 44, 0.74, order.crop);
  ctx.font = `600 17px ${SERIF}`;
  ctx.fillStyle = '#f2e7cd';
  ctx.fillText(`Deliver ${order.need} ${crop.name}`, x + 78, y + 40);
  ctx.font = `11px ${SANS}`;
  ctx.fillStyle = 'rgba(235,225,205,0.7)';
  ctx.fillText(`in your basket  ·  reward ${order.reward.coins} coins and seed`, x + 78, y + 60);

  // progress
  const px = x + 366, py = y + 48, pw = 128;
  ctx.beginPath();
  roundRect(ctx, px, py, pw, 13, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  const frac = Math.min(1, order.progress / order.need);
  ctx.beginPath();
  roundRect(ctx, px, py, Math.max(8, pw * frac), 13, 6);
  ctx.fillStyle = order.done ? '#9ed36a' : '#d9b46a';
  ctx.fill();
  ctx.font = `600 13px ${SANS}`;
  ctx.fillStyle = '#efe3c8';
  ctx.fillText(`${order.progress}/${order.need}`, px + pw + 10, py + 12);

  const bx = x + w - 142, by = y + 20, bw = 126, bh = 38;
  const isHover = hover && hover.action === 'deliver';
  button(ctx, bx, by, bw, bh, order.done ? 'Deliver order' : 'Not ready yet', isHover, order.done);
  region(bx, by, bw, bh, 'deliver', order.id);
}

/** The seed satchel, bottom left. */
function drawSeeds(ctx, world, input, hover, time) {
  const st = world.state;
  const x = 22, y = FIELD.height - 154, w = 584, h = 138;
  panel(ctx, x, y, w, h, 'Seed Satchel');

  const slotW = 70;
  CROP_NAMES.forEach((key, i) => {
    const crop = CROPS[key];
    const sx = x + 12 + i * slotW;
    const sy = y + 30;
    const selected = st.selectedCrop === key;
    const isHover = hover && hover.action === 'selectCrop' && hover.payload === key;
    const buyHover = hover && hover.action === 'buySeed' && hover.payload === key;
    const inSeason = world.inSeason(key, st.seasonIndex);
    ctx.save();
    if (selected) {
      ctx.beginPath();
      roundRect(ctx, sx, sy - 2, 64, 92, 8);
      ctx.fillStyle = 'rgba(217,180,106,0.22)';
      ctx.fill();
      ctx.strokeStyle = '#f0d79b';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (isHover) {
      ctx.beginPath();
      roundRect(ctx, sx, sy - 2, 64, 92, 8);
      ctx.strokeStyle = 'rgba(240,215,155,0.6)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    drawSeedPacket(ctx, sx + 32, sy + 36, 1.0, key);
    // count badge
    const count = st.seeds[key] ?? 0;
    ctx.beginPath();
    roundRect(ctx, sx + 40, sy + 60, 21, 16, 5);
    ctx.fillStyle = count > 0 ? 'rgba(40,32,20,0.92)' : 'rgba(90,50,50,0.9)';
    ctx.fill();
    ctx.strokeStyle = count > 0 ? '#d9b46a' : '#b06a5a';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = `700 11px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = count > 0 ? '#ffe08a' : '#f0b0a0';
    ctx.fillText(`×${count}`, sx + 50, sy + 72);
    ctx.textAlign = 'left';
    // name and price: the price is a button that buys one seed
    ctx.font = `600 10.5px ${SANS}`;
    ctx.fillStyle = selected ? '#ffe9a0' : 'rgba(238,228,206,0.85)';
    ctx.textAlign = 'center';
    ctx.fillText(crop.name, sx + 32, sy + 86);
    const canBuy = st.coins >= world.seedPrice(key);
    const price = world.seedPrice(key);
    ctx.beginPath();
    roundRect(ctx, sx + 12, sy + 89, 40, 15, 5);
    ctx.fillStyle = buyHover && canBuy ? 'rgba(217,180,106,0.4)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = canBuy ? 'rgba(217,180,106,0.8)' : 'rgba(180,170,150,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = `10px ${SANS}`;
    ctx.fillStyle = canBuy ? '#ffe08a' : 'rgba(200,190,165,0.45)';
    ctx.fillText(`${price}c`, sx + 32, sy + 100);
    if (!inSeason) {
      ctx.font = `8px ${SANS}`;
      ctx.fillStyle = 'rgba(200,190,165,0.55)';
      ctx.fillText('slow', sx + 32, sy + 112);
    }
    ctx.textAlign = 'left';
    ctx.restore();
    region(sx, sy - 2, 64, 88, 'selectCrop', key);
    region(sx + 10, sy + 88, 44, 17, 'buySeed', key);
  });
}

/** The harvest basket, bottom right. */
function drawBasketPanel(ctx, world, input, hover) {
  const st = world.state;
  const x = 1020, y = FIELD.height - 154, w = 558, h = 138;
  panel(ctx, x, y, w, h, 'Harvest Basket');

  let total = 0;
  let any = false;
  const slotW = 54;
  CROP_NAMES.forEach((key, i) => {
    const n = st.harvest[key] ?? 0;
    if (n > 0) { total += n * CROPS[key].sell; any = true; }
    const sx = x + 12 + i * slotW;
    const sy = y + 32;
    if (n > 0) {
      drawProduce(ctx, sx + 22, sy + 24, 0.72, key);
      ctx.beginPath();
      roundRect(ctx, sx + 32, sy + 36, 20, 15, 5);
      ctx.fillStyle = 'rgba(40,32,20,0.92)';
      ctx.fill();
      ctx.strokeStyle = '#d9b46a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = `700 10px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe08a';
      ctx.fillText(`×${n}`, sx + 42, sy + 47);
      ctx.textAlign = 'left';
    } else {
      ctx.save();
      ctx.globalAlpha = 0.18;
      drawProduce(ctx, sx + 22, sy + 24, 0.72, key);
      ctx.restore();
    }
  });

  if (!any) {
    ctx.font = `12px ${SANS}`;
    ctx.fillStyle = 'rgba(230,220,198,0.5)';
    ctx.fillText('Nothing gathered yet — pick a ripe crop with the basket.', x + 14, y + 118);
  }
  const bx = x + w - 150, by = y + 90, bw = 136, bh = 36;
  const isHover = hover && hover.action === 'sell';
  button(ctx, bx, by, bw, bh, any ? `Sell all · ${total}c` : 'Sell all', isHover, any);
  region(bx, by, bw, bh, 'sell', null);
}

/** The tool belt, bottom centre. */
function drawTools(ctx, world, input, hover) {
  const st = world.state;
  const items = [...TOOLS, { id: 'rest', name: 'Rest', key: 'Z', hint: 'Sleep until dawn' }];
  const w = items.length * 66 + 20;
  const x = (FIELD.width - w) / 2;
  const y = FIELD.height - 92;
  const h = 76;
  panel(ctx, x, y, w, h, null);

  items.forEach((tool, i) => {
    const bx = x + 10 + i * 66;
    const by = y + 12;
    const selected = st.selectedTool === tool.id;
    const isHover = hover && hover.action === 'selectTool' && hover.payload === tool.id;
    ctx.beginPath();
    roundRect(ctx, bx, by, 60, 52, 8);
    ctx.fillStyle = selected ? 'rgba(217,180,106,0.26)' : isHover ? 'rgba(217,180,106,0.14)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#f0d79b' : 'rgba(217,180,106,0.35)';
    ctx.lineWidth = selected ? 2 : 1.1;
    ctx.stroke();
    const cx = bx + 30, cy = by + 23;
    if (tool.id === 'hoe') drawHoe(ctx, cx, cy, 0.78, 1);
    else if (tool.id === 'can') drawWateringCan(ctx, cx - 5, cy, 0.7, 1);
    else if (tool.id === 'basket') drawBasket(ctx, cx, cy - 3, 0.9);
    else if (tool.id === 'seed') drawSeedPacket(ctx, cx, cy, 0.82, st.selectedCrop);
    else {
      // rest: a little bed and moon
      ctx.beginPath();
      roundRect(ctx, cx - 16, cy - 3, 32, 15, 4);
      ctx.fillStyle = '#c9a06a'; ctx.fill();
      ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 1.2; ctx.stroke();
      ellipse(ctx, cx - 2, cy - 9, 8, 5.5, '#f4efe2');
      ellipse(ctx, cx + 1, cy - 11, 7.5, 5.5, '#fdf8ec');
    }
    ctx.font = `600 10.5px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = selected ? '#ffe9a0' : 'rgba(238,228,206,0.8)';
    ctx.fillText(tool.name, bx + 30, by + 44);
    ctx.font = `9px ${SANS}`;
    ctx.fillStyle = 'rgba(200,190,165,0.6)';
    ctx.fillText(tool.key, bx + 30, by + 53);
    ctx.textAlign = 'left';
    region(bx, by, 60, 56, 'selectTool', tool.id);
  });
}

/** The contextual hint ribbon and the message toast. */
function drawHints(ctx, world, hoveredTile, time) {
  const st = world.state;
  const hint = describeAction(world, hoveredTile);
  const x = 340, w = 640;

  // the contextual hint, in the open column below the Ledger
  const y = 140;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(24,20,14,0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,180,106,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = `12.5px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0e6cd';
  ctx.fillText(hint, FIELD.width / 2, y + 18);
  ctx.textAlign = 'left';
  ctx.restore();

  if (st.messageTimer > 0 && st.message) {
    const alpha = Math.min(1, st.messageTimer / 40);
    const my = 104;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    roundRect(ctx, x, my, w, 28, 9);
    ctx.fillStyle = 'rgba(40,32,22,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,180,106,0.6)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = `600 13px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a0';
    ctx.fillText(st.message, FIELD.width / 2, my + 19);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // floating reward text near the keeper
  if (st.flash) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, st.flash.life / 30);
    ctx.font = `700 20px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = st.flash.color;
    ctx.fillText(st.flash.text, st.player.x, st.player.y - 104 - (70 - st.flash.life) * 0.6);
    ctx.textAlign = 'left';
    ctx.restore();
  }
}

function describeAction(world, tile) {
  const st = world.state;
  if (!tile) {
    return `Arrows or WASD to walk  ·  click a bed to work it  ·  1-4 tools  ·  Z rest until dawn`;
  }
  if (!tile.tilled) return `Click to turn the soil  ·  the hoe is ready (1)`;
  if (!tile.crop) {
    const crop = CROPS[st.selectedCrop];
    const n = st.seeds[st.selectedCrop] ?? 0;
    if (n <= 0) return `No ${crop.name} seed left — buy one from the market (${world.seedPrice(st.selectedCrop)}c) or choose another (Q/E)`;
    return `Sow ${crop.name} (${n} seed${n === 1 ? '' : 's'} left)  ·  click or press 2`;
  }
  const crop = CROPS[tile.crop.key];
  if (tile.stage === tile.crop.stages - 1) return `${crop.name} is ripe — gather it with the basket (4)`;
  const wet = tile.moisture;
  if (wet < 30) return `${crop.name} is thirsty — water it (3)  ·  moisture ${Math.round(wet)}%`;
  return `${crop.name} is growing — ${STAGE_LABEL[tile.stage]}, ${tile.daysInStage} day${tile.daysInStage === 1 ? '' : 's'} into the next stage`;
}

/** The whole HUD. */
export function renderHUD(ctx, world, input, time) {
  regions.length = 0;
  const mx = input.mouseX, my = input.mouseY;
  const hover = hitUI(mx, my);

  drawCalendar(ctx, world, time);
  drawLedger(ctx, world, input, hover);
  drawPurse(ctx, world, input, hover);
  drawSeeds(ctx, world, input, hover, time);
  drawBasketPanel(ctx, world, input, hover);
  drawTools(ctx, world, input, hover);
  drawHints(ctx, world, world.hoveredTile, time);
}
