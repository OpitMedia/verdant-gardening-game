// VERDANT — Seasons of the Hollow
// Hand-drawn artwork. Every sprite in the game is painted here with canvas
// paths: crops at four stages, the keeper who carries the watering can, the
// cottage and greenhouse, the pond, the trees, and every inventory icon.
// Nothing is loaded from a file, so the game runs offline from its own files.

import { CROPS } from './config.js';

// --- small drawing helpers -------------------------------------------------

/** A deterministic hash-based noise, so texture never flickers between frames. */
export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

/** A pointed leaf with a darker vein, drawn from its stem outward. */
export function leaf(ctx, x, y, len, width, angle, fill, vein) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.35, -width, len, -width * 0.1);
  ctx.quadraticCurveTo(len * 0.5, width * 0.72, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  if (vein) {
    ctx.beginPath();
    ctx.moveTo(len * 0.06, -width * 0.06);
    ctx.lineTo(len * 0.88, -width * 0.16);
    ctx.strokeStyle = vein;
    ctx.lineWidth = Math.max(0.6, width * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}

/** A soft shadow under an object. */
export function shadow(ctx, x, y, rx, ry, alpha = 0.18) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(28,22,16,${alpha})`);
  g.addColorStop(1, 'rgba(28,22,16,0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

// --- crops -----------------------------------------------------------------

/** Leaves fanning out of a stem tip. */
function tuft(ctx, x, y, count, len, width, spread, fill, vein, sway = 0) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const a = -Math.PI / 2 + (t - 0.5) * spread + sway;
    leaf(ctx, x, y, len * (0.82 + hash(i * 7.3) * 0.3), width, a, fill, vein);
  }
}

/** A just-sown seed: a mound of turned earth with two cotyledons opening. */
function seedling(ctx, c, sway) {
  ellipse(ctx, 0, -1, 9, 3.4, 'rgba(72,48,28,0.55)');
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.quadraticCurveTo(sway * 18, -8, sway * 26, -15);
  ctx.strokeStyle = c.leafDark;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  leaf(ctx, sway * 26, -15, 11, 6, -0.5 + sway, c.leaf, c.leafDark);
  leaf(ctx, sway * 26, -15, 11, 6, Math.PI + 0.5 + sway, c.leaf, c.leafDark);
}

/**
 * Paint a crop at one of its four stages.
 * x, y is the plant's root on the soil; `s` scales it; `t` is the clock.
 */
export function drawCrop(ctx, key, stage, x, y, s, t, look) {
  const crop = CROPS[key];
  if (!crop) return;
  const c = crop.tint;
  const sway = Math.sin(t * 1.6 + x * 0.05) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  if (key === 'turnip' || key === 'radish') {
    const isRadish = key === 'radish';
    const bulbR = isRadish ? 11 : 14;
    if (stage >= 1) {
      const n = stage >= 3 ? 6 : stage === 2 ? 5 : 4;
      tuft(ctx, 0, -6, n, 30 + stage * 7, 11 + stage * 2, 2.3, c.leaf, c.leafDark, sway);
      tuft(ctx, 0, -4, n - 1, 22 + stage * 5, 9, 1.5, c.leafDark, null, -sway);
    }
    if (stage >= 2) {
      ctx.save();
      ctx.scale(1, 0.92);
      ellipse(ctx, 0, -3, bulbR, bulbR, c.main);
      ctx.restore();
      ellipse(ctx, -bulbR * 0.3, -7, bulbR * 0.4, bulbR * 0.28, 'rgba(255,255,255,0.55)');
      if (isRadish) {
        ctx.beginPath();
        ctx.moveTo(0, -3);
        ctx.quadraticCurveTo(0, 8, -2, 13);
        ctx.strokeStyle = '#f2ede4';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(0, -8, bulbR * 0.92, bulbR * 0.34, 0, Math.PI, 0);
        ctx.fillStyle = c.accent;
        ctx.fill();
      }
    }
    if (stage === 0) seedling(ctx, c, sway);
  } else if (key === 'pea') {
    if (stage >= 1) {
      ctx.beginPath();
      ctx.moveTo(-11, 0); ctx.lineTo(-7, -46 - stage * 9); ctx.lineTo(7, -46 - stage * 9); ctx.lineTo(11, 0);
      ctx.strokeStyle = '#c9b083'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(4 + sway * 30, -30, 1 + sway * 40, -52 - stage * 8);
      ctx.strokeStyle = c.leafDark; ctx.lineWidth = 2.6; ctx.stroke();
      const pods = stage >= 3 ? 4 : stage === 2 ? 2 : 0;
      for (let i = 0; i < pods; i++) {
        const py = -18 - i * 12;
        ellipse(ctx, 8 + sway * 12, py, 4.6, 10, c.main, -0.35 + sway);
        ellipse(ctx, 6 + sway * 12, py - 2, 1.6, 4, c.accent, -0.35 + sway);
      }
      for (let i = 0; i < 3 + stage; i++) {
        const a = -Math.PI / 2 + (i / (2 + stage) - 0.5) * 2.4 + sway;
        leaf(ctx, 1 + sway * 16, -12 - i * 11, 15 + stage * 2, 7, a, i % 2 ? c.leaf : c.leafDark, null);
      }
    }
    if (stage === 0) seedling(ctx, c, sway);
  } else if (key === 'tomato') {
    if (stage >= 1) {
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(-5, -54 - stage * 7);
      ctx.strokeStyle = '#b79a6b'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(3 + sway * 24, -30, 0, -56 - stage * 7);
      ctx.strokeStyle = c.leafDark; ctx.lineWidth = 3.2; ctx.stroke();
      const n = stage >= 3 ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const a = i % 2 ? 0.95 : -0.95;
        leaf(ctx, 1 + sway * 14, -16 - i * 11, 17 + stage * 2, 8, a + sway, i % 2 ? c.leaf : c.leafDark, null);
      }
      const fruits = stage >= 3 ? 3 : stage === 2 ? 2 : 0;
      for (let i = 0; i < fruits; i++) {
        const fx = (i % 2 ? 11 : -11), fy = -22 - i * 16;
        ellipse(ctx, fx, fy, 9, 8.5, stage >= 3 ? c.main : '#8fb35a');
        ellipse(ctx, fx - 2.4, fy - 2.6, 3, 2.4, 'rgba(255,255,255,0.45)');
        ctx.beginPath();
        ctx.moveTo(fx - 4, fy - 7); ctx.lineTo(fx, fy - 10); ctx.lineTo(fx + 4, fy - 7);
        ctx.strokeStyle = c.leafDark; ctx.lineWidth = 1.8; ctx.stroke();
      }
    }
    if (stage === 0) seedling(ctx, c, sway);
  } else if (key === 'sunflower') {
    const h = stage === 0 ? 0 : 26 + stage * 24;
    if (stage >= 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(2 + sway * 20, -h * 0.6, 0, -h);
      ctx.strokeStyle = c.leafDark; ctx.lineWidth = 4; ctx.stroke();
      for (let i = 0; i < 2 + stage; i++) {
        const a = i % 2 ? 1.0 : -1.0;
        leaf(ctx, 0, -h * (0.28 + i * 0.2), 20 + stage * 3, 10, a + sway, c.leaf, c.leafDark);
      }
    }
    if (stage >= 2) {
      const r = stage >= 3 ? 20 : 12;
      const hy = -h;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.sin(t * 0.7) * 0.04;
        ellipse(ctx, Math.cos(a) * r * 0.92, hy + Math.sin(a) * r * 0.92, r * 0.46, r * 0.3, c.main, a);
      }
      ellipse(ctx, 0, hy, r * 0.6, r * 0.6, stage >= 3 ? c.accent : '#8fae55');
      if (stage >= 3) {
        ctx.save(); ctx.beginPath(); ctx.arc(0, hy, r * 0.56, 0, Math.PI * 2); ctx.clip();
        for (let i = 0; i < 14; i++) {
          const a = hash(i * 3.1) * Math.PI * 2, rr = hash(i * 5.7) * r * 0.45;
          ellipse(ctx, Math.cos(a) * rr, hy + Math.sin(a) * rr, 2.2, 1.5, '#5f3d16');
        }
        ctx.restore();
      }
    }
    if (stage === 0) seedling(ctx, c, sway);
  } else if (key === 'pumpkin') {
    if (stage >= 1) {
      ctx.beginPath();
      ctx.moveTo(-30, 2); ctx.quadraticCurveTo(-8, -8, 30, 2);
      ctx.strokeStyle = c.leafDark; ctx.lineWidth = 3; ctx.stroke();
      for (let i = 0; i < 3 + stage; i++) {
        const px = -26 + i * 17;
        const a = i % 2 ? -0.55 : 0.55;
        leaf(ctx, px, 1, 20 + stage * 2, 14, a + sway * 0.6, i % 2 ? c.leaf : c.leafDark, null);
      }
    }
    if (stage >= 2) {
      const r = stage >= 3 ? 22 : 12;
      const gx = 4, gy = -r * 0.7;
      ellipse(ctx, gx, gy, r, r * 0.85, stage >= 3 ? c.main : '#7fa355');
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(gx + i * r * 0.42, gy, r * 0.3, r * 0.82, 0, 0, Math.PI * 2);
        ctx.strokeStyle = stage >= 3 ? c.accent : '#5f8340';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(gx - 2, gy - r * 0.8); ctx.lineTo(gx, gy - r * 1.15); ctx.lineTo(gx + 3, gy - r * 0.78);
      ctx.fillStyle = '#5f7f37'; ctx.fill();
    }
    if (stage === 0) seedling(ctx, c, sway);
  } else if (key === 'beetroot') {
    if (stage >= 1) {
      const n = stage >= 3 ? 7 : 5;
      tuft(ctx, 0, -6, n, 28 + stage * 6, 12, 2.1, c.leaf, c.leafDark, sway);
      tuft(ctx, 0, -3, n - 2, 20 + stage * 4, 9, 1.2, c.leafDark, null, -sway);
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.quadraticCurveTo(2, 4, 0, 9);
      ctx.strokeStyle = '#b8546a'; ctx.lineWidth = 2.4; ctx.stroke();
    }
    if (stage >= 2) {
      ellipse(ctx, 0, 0, stage >= 3 ? 13 : 8, stage >= 3 ? 10 : 6, c.main);
      ellipse(ctx, -3, -3, 3.4, 2.4, 'rgba(255,255,255,0.35)');
    }
    if (stage === 0) seedling(ctx, c, sway);
  } else if (key === 'kale') {
    if (stage >= 1) {
      const n = stage >= 3 ? 8 : 6;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0.5 : i / (n - 1);
        const a = -Math.PI / 2 + (t - 0.5) * 2.6 + sway;
        const len = 26 + stage * 8 + hash(i * 4.4) * 8;
        ctx.save();
        ctx.translate(0, -4);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.35, -16, len, -6);
        ctx.quadraticCurveTo(len * 1.02, 2, len * 0.72, 9);
        ctx.quadraticCurveTo(len * 0.36, 4, 0, 0);
        ctx.fillStyle = i % 2 ? c.leaf : c.leafDark;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(len * 0.1, 0); ctx.lineTo(len * 0.82, 1);
        ctx.strokeStyle = c.accent; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
      }
      if (stage >= 3) {
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -44);
        ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
      }
    }
    if (stage === 0) seedling(ctx, c, sway);
  }
  ctx.restore();
}

// --- the keeper and their tools --------------------------------------------

/** A copper watering can, drawn with its spout and rose. */
export function drawWateringCan(ctx, x, y, s, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * flip, s);
  shadow(ctx, 0, 20, 17, 5, 0.16);
  // body
  const g = ctx.createLinearGradient(-14, -16, 14, 18);
  g.addColorStop(0, '#e7b06a');
  g.addColorStop(0.55, '#c8894a');
  g.addColorStop(1, '#9c6431');
  ctx.beginPath();
  ctx.moveTo(-15, -12); ctx.lineTo(15, -12);
  ctx.quadraticCurveTo(17, 12, 10, 18);
  ctx.lineTo(-11, 18);
  ctx.quadraticCurveTo(-17, 12, -15, -12);
  ctx.closePath();
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#7d4d26'; ctx.lineWidth = 1.6; ctx.stroke();
  // rim
  ellipse(ctx, 0, -12, 15, 4.4, '#f0c184');
  ellipse(ctx, 0, -12, 11, 2.6, '#7a5a34');
  // handle
  ctx.beginPath();
  ctx.moveTo(-13, -13); ctx.quadraticCurveTo(0, -32, 13, -13);
  ctx.strokeStyle = '#8f5c2c'; ctx.lineWidth = 4.2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -13); ctx.quadraticCurveTo(0, -32, 13, -13);
  ctx.strokeStyle = '#d79a58'; ctx.lineWidth = 2; ctx.stroke();
  // spout
  ctx.beginPath();
  ctx.moveTo(11, -4); ctx.lineTo(31, -13); ctx.lineTo(33, -7); ctx.lineTo(12, 4);
  ctx.closePath();
  ctx.fillStyle = '#c8894a'; ctx.fill();
  ctx.strokeStyle = '#7d4d26'; ctx.lineWidth = 1.4; ctx.stroke();
  ellipse(ctx, 32, -10, 4.6, 5.2, '#e7b06a', -0.5);
  ellipse(ctx, 32, -10, 2.4, 2.8, '#8f5c2c', -0.5);
  // highlight
  ctx.beginPath();
  ctx.moveTo(-10, -6); ctx.lineTo(-9, 12);
  ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

/** A wooden hoe, for the tool belt and the keeper's free hand. */
export function drawHoe(ctx, x, y, s, flip = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s * flip, s);
  ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -26);
  ctx.strokeStyle = '#a87a46'; ctx.lineWidth = 4.4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -26); ctx.lineTo(2, -26);
  ctx.strokeStyle = '#7d5a30'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -26); ctx.lineTo(13, -26); ctx.lineTo(9, -32); ctx.lineTo(-9, -32);
  ctx.closePath();
  ctx.fillStyle = '#8b9aa3'; ctx.fill();
  ctx.strokeStyle = '#5f6d75'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
}

/** A wicker harvest basket, with a handle. */
export function drawBasket(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-14, -8); ctx.quadraticCurveTo(0, -34, 14, -8);
  ctx.strokeStyle = '#a5793f'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -8); ctx.lineTo(16, -8); ctx.lineTo(12, 12); ctx.lineTo(-12, 12);
  ctx.closePath();
  const g = ctx.createLinearGradient(-16, -8, 16, 12);
  g.addColorStop(0, '#d6ad6d'); g.addColorStop(1, '#9a6f38');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#77522a'; ctx.lineWidth = 1.6; ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(-15, i * 6); ctx.lineTo(15, i * 6);
    ctx.strokeStyle = 'rgba(100,70,35,0.45)'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  ctx.restore();
}

/**
 * The Hollow-keeper: a broad-shouldered gardener in a straw hat, seen from
 * above and behind. They always carry the watering can in one hand.
 */
export function drawKeeper(ctx, p, t, look) {
  const bob = p.walking ? Math.sin(p.walking * 0.22) * 2.2 : Math.sin(t * 1.6) * 0.8;
  const dir = p.dir || 'down';
  const cx = p.x, cy = p.y;

  ctx.save();
  shadow(ctx, cx, cy + 4, 26, 8, 0.26);

  // legs and boots
  const step = p.walking ? Math.sin(p.walking * 0.22) * 5 : 0;
  for (const side of [-1, 1]) {
    const off = side === 1 ? step : -step;
    ellipse(ctx, cx + side * 8 + off * 0.5, cy - 4 + Math.abs(off) * 0.2, 6.5, 7.5, '#4b3b2c');
    ellipse(ctx, cx + side * 8 + off * 0.5, cy - 8 + Math.abs(off) * 0.2, 5.6, 5, '#6a5136');
  }

  // skirt / apron body
  ctx.beginPath();
  ctx.moveTo(cx - 17, cy - 14);
  ctx.quadraticCurveTo(cx - 21, cy - 40 + bob, cx - 13, cy - 52 + bob);
  ctx.lineTo(cx + 13, cy - 52 + bob);
  ctx.quadraticCurveTo(cx + 21, cy - 40 + bob, cx + 17, cy - 14);
  ctx.closePath();
  const dress = ctx.createLinearGradient(cx - 18, cy - 52, cx + 18, cy - 12);
  dress.addColorStop(0, '#8d6bb0');
  dress.addColorStop(0.6, '#6f4f92');
  dress.addColorStop(1, '#4e376a');
  ctx.fillStyle = dress; ctx.fill();
  ctx.strokeStyle = '#3b2950'; ctx.lineWidth = 1.5; ctx.stroke();

  // apron
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 46 + bob);
  ctx.quadraticCurveTo(cx - 13, cy - 28 + bob, cx - 8, cy - 15);
  ctx.lineTo(cx + 8, cy - 15);
  ctx.quadraticCurveTo(cx + 13, cy - 28 + bob, cx + 10, cy - 46 + bob);
  ctx.closePath();
  ctx.fillStyle = '#e8ddc4'; ctx.fill();
  ctx.strokeStyle = '#b9a883'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy - 26 + bob); ctx.lineTo(cx + 6, cy - 26 + bob);
  ctx.strokeStyle = '#c3b18a'; ctx.lineWidth = 1.2; ctx.stroke();

  // collar + head
  ellipse(ctx, cx, cy - 58 + bob, 12.5, 12, '#f0c8a4');
  ctx.beginPath();
  ctx.ellipse(cx, cy - 63 + bob, 11, 10, 0, Math.PI, 0);
  ctx.fillStyle = '#7a4a2a'; ctx.fill();

  // face
  if (dir !== 'up') {
    const ex = dir === 'left' ? -4 : dir === 'right' ? 4 : 0;
    ellipse(ctx, cx - 4 + ex, cy - 58 + bob, 1.7, 2.1, '#2f2317');
    ellipse(ctx, cx + 4 + ex, cy - 58 + bob, 1.7, 2.1, '#2f2317');
    ctx.beginPath();
    ctx.arc(cx + ex, cy - 52 + bob, 3, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = '#9b5b4a'; ctx.lineWidth = 1.3; ctx.stroke();
  }

  // straw hat
  ellipse(ctx, cx, cy - 66 + bob, 25, 9, '#d8b874');
  ellipse(ctx, cx, cy - 66 + bob, 25, 9, null);
  ctx.beginPath();
  ctx.ellipse(cx, cy - 67 + bob, 25, 9, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#a9863f'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy - 72 + bob, 13, 9, 0, Math.PI, 0);
  ctx.fillStyle = '#e3c887'; ctx.fill();
  ctx.strokeStyle = '#a9863f'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy - 68 + bob, 13.6, 3.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#c05a6a'; ctx.fill();

  // arms: the right one always holds the watering can
  const armSwing = p.walking ? Math.sin(p.walking * 0.22) * 0.22 : 0;
  ctx.save();
  ctx.translate(cx + 16, cy - 42 + bob);
  ctx.rotate(0.5 + armSwing);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 17);
  ctx.strokeStyle = '#f0c8a4'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(cx - 16, cy - 42 + bob);
  ctx.rotate(-0.5 - armSwing);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 17);
  ctx.strokeStyle = '#f0c8a4'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // watering can in the right hand
  const canX = cx + 30, canY = cy - 22 + bob;
  ctx.save();
  ctx.translate(canX, canY);
  ctx.rotate(-0.18 + (p.watering ? Math.sin(t * 18) * 0.08 : 0));
  ctx.scale(0.92, 0.92);
  ctx.translate(-canX, -canY);
  drawWateringCan(ctx, canX, canY, 0.92, 1);
  ctx.restore();

  // the selected tool in the left hand
  const tool = p.tool || 'hoe';
  if (tool === 'hoe') drawHoe(ctx, cx - 26, cy - 16 + bob, 0.8, -1);
  else if (tool === 'basket') drawBasket(ctx, cx - 26, cy - 20 + bob, 0.85);
  else if (tool === 'seed') {
    ctx.save();
    ctx.translate(cx - 27, cy - 22 + bob); ctx.rotate(-0.25);
    drawSeedPacket(ctx, 0, 0, 0.62, 'turnip');
    ctx.restore();
  }
  ctx.restore();
}

// --- inventory icons --------------------------------------------------------

/** A seed packet: a paper envelope with a crop portrait on it. */
export function drawSeedPacket(ctx, x, y, s, key) {
  const crop = CROPS[key];
  const c = crop ? crop.tint : { main: '#8fb35a', accent: '#d8c9a8', leaf: '#4f9137', leafDark: '#3a6b28' };
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  // packet body
  ctx.beginPath();
  ctx.moveTo(-16, -18); ctx.lineTo(16, -18); ctx.lineTo(14, 20); ctx.lineTo(-14, 20);
  ctx.closePath();
  const g = ctx.createLinearGradient(-16, -18, 16, 20);
  g.addColorStop(0, '#f6ecd6'); g.addColorStop(1, '#d9c9a4');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#9b8259'; ctx.lineWidth = 1.4; ctx.stroke();
  // top seam
  ctx.beginPath();
  ctx.moveTo(-16, -11); ctx.lineTo(16, -11);
  ctx.strokeStyle = '#b9a173'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, -18); ctx.lineTo(-6, -11); ctx.moveTo(6, -18); ctx.lineTo(6, -11);
  ctx.strokeStyle = '#b9a173'; ctx.lineWidth = 1.1; ctx.stroke();
  // window
  ctx.beginPath();
  ctx.rect(-12, -7, 24, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.strokeStyle = '#a08a62'; ctx.lineWidth = 1; ctx.stroke();
  // crop portrait
  ctx.save();
  ctx.beginPath(); ctx.rect(-11, -6, 22, 16); ctx.clip();
  drawCrop(ctx, key, 3, 0, 8, 0.42, 0, null);
  ctx.restore();
  // band
  ctx.beginPath(); ctx.rect(-15, 10, 30, 7);
  ctx.fillStyle = c.leafDark; ctx.fill();
  ctx.restore();
}

/** A harvested piece of produce, drawn in its own colours. */
export function drawProduce(ctx, x, y, s, key) {
  const crop = CROPS[key];
  const c = crop ? crop.tint : { main: '#c8b08a', accent: '#8a6a44', leaf: '#4f9137', leafDark: '#3a6b28' };
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 13, 13, 4, 0.2);
  if (key === 'turnip') {
    ellipse(ctx, 0, 2, 13, 11, c.main);
    ctx.beginPath(); ctx.ellipse(0, -6, 12, 5, 0, Math.PI, 0);
    ctx.fillStyle = c.accent; ctx.fill();
    tuft(ctx, 0, -8, 4, 18, 7, 1.9, c.leaf, c.leafDark);
  } else if (key === 'radish') {
    ellipse(ctx, 0, 3, 10, 9, c.main);
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(1, 17, -2, 21);
    ctx.strokeStyle = '#f4efe6'; ctx.lineWidth = 3; ctx.stroke();
    tuft(ctx, 0, -6, 4, 16, 6, 1.8, c.leaf, c.leafDark);
  } else if (key === 'pea') {
    ellipse(ctx, 0, 3, 6, 12, c.main, -0.25);
    ellipse(ctx, -1.5, 1, 2, 5, c.accent, -0.25);
    tuft(ctx, 0, -8, 3, 14, 6, 1.6, c.leaf, c.leafDark);
  } else if (key === 'tomato') {
    ellipse(ctx, 0, 3, 12, 11, c.main);
    ellipse(ctx, -3, -1, 3.4, 2.6, 'rgba(255,255,255,0.5)');
    ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(0, -12); ctx.lineTo(6, -7);
    ctx.strokeStyle = c.leafDark; ctx.lineWidth = 2.4; ctx.stroke();
  } else if (key === 'sunflower') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 10, 2 + Math.sin(a) * 10, 6.5, 4.2, c.main, a);
    }
    ellipse(ctx, 0, 2, 6.6, 6.6, c.accent);
  } else if (key === 'pumpkin') {
    ellipse(ctx, 0, 3, 15, 12.5, c.main);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.ellipse(i * 6, 3, 4.5, 12, 0, 0, Math.PI * 2);
      ctx.strokeStyle = c.accent; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-2, -9); ctx.lineTo(0, -15); ctx.lineTo(3, -9);
    ctx.fillStyle = '#5f7f37'; ctx.fill();
  } else if (key === 'beetroot') {
    ellipse(ctx, 0, 4, 11, 10, c.main);
    ellipse(ctx, -3, 1, 3, 2.4, 'rgba(255,255,255,0.28)');
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(2, -14, 0, -20);
    ctx.strokeStyle = c.leafDark; ctx.lineWidth = 2.6; ctx.stroke();
    tuft(ctx, 0, -8, 3, 14, 6, 1.8, c.leaf, c.leafDark);
  } else {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 4 - 0.5) * 2.4;
      ctx.save(); ctx.rotate(a); ctx.translate(0, -2);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(9, -11, 19, -4);
      ctx.quadraticCurveTo(10, 2, 0, 0);
      ctx.fillStyle = i % 2 ? c.leaf : c.leafDark; ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

/** A coin, for the purse. */
export function drawCoin(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffe9a0'); g.addColorStop(0.6, '#e8b93f'); g.addColorStop(1, '#b8862a');
  ellipse(ctx, x, y, r, r, g);
  ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(120,80,20,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - r * 0.34, y - r * 0.3); ctx.lineTo(x - r * 0.34, y + r * 0.34);
  ctx.strokeStyle = 'rgba(255,248,215,0.75)'; ctx.lineWidth = 2; ctx.stroke();
}

// --- scenery ----------------------------------------------------------------

export function drawTree(ctx, x, y, s, look, seed, t) {
  const sway = Math.sin(t * 0.8 + seed) * 0.03;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 4, 38, 11, 0.22);
  ctx.beginPath();
  ctx.moveTo(-7, 0); ctx.lineTo(-4, -46); ctx.lineTo(5, -46); ctx.lineTo(8, 0);
  ctx.closePath();
  ctx.fillStyle = '#6b4d2f'; ctx.fill();
  ctx.strokeStyle = '#4e371f'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.save();
  ctx.translate(0, -50); ctx.rotate(sway);
  const blobs = [
    [0, -26, 34, 25], [-26, -12, 24, 18], [26, -12, 24, 18],
    [-14, -38, 21, 16], [16, -36, 21, 16], [0, -6, 28, 18],
  ];
  for (const [bx, by, r1, r2] of blobs) {
    ellipse(ctx, bx, by, r1, r2, look.canopy);
  }
  for (const [bx, by, r1, r2] of blobs) {
    ellipse(ctx, bx - r1 * 0.18, by - r2 * 0.3, r1 * 0.62, r2 * 0.55, look.canopyLight);
  }
  for (const [bx, by, r1, r2] of blobs) {
    ellipse(ctx, bx + r1 * 0.25, by + r2 * 0.35, r1 * 0.42, r2 * 0.34, look.canopyDark);
  }
  ctx.restore();
  ctx.restore();
}

/** A bushy evergreen, for winter. */
export function drawPine(ctx, x, y, s, look, seed, t) {
  const sway = Math.sin(t * 0.7 + seed) * 0.02;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 4, 26, 8, 0.2);
  ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.lineTo(3, -18); ctx.lineTo(-3, -18);
  ctx.closePath(); ctx.fillStyle = '#5b4326'; ctx.fill();
  ctx.save(); ctx.translate(0, -14); ctx.rotate(sway);
  for (let i = 0; i < 4; i++) {
    const w = 30 - i * 6, y0 = -i * 21;
    ctx.beginPath();
    ctx.moveTo(0, y0 - 30); ctx.lineTo(w, y0 + 12); ctx.lineTo(-w, y0 + 12);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? look.canopy : look.canopyLight;
    ctx.fill();
    ctx.strokeStyle = look.canopyDark; ctx.lineWidth = 1.2; ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/** The cottage: walls, roof, chimney, windows, door, flower box. */
export function drawCottage(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 10, 6, 110, 18, 0.22);
  // walls
  ctx.beginPath();
  ctx.moveTo(-92, 0); ctx.lineTo(-92, -66); ctx.lineTo(92, -66); ctx.lineTo(92, 0);
  ctx.closePath();
  const wall = ctx.createLinearGradient(-92, -66, 92, 0);
  wall.addColorStop(0, '#f2e3c6'); wall.addColorStop(1, '#d9c39d');
  ctx.fillStyle = wall; ctx.fill();
  ctx.strokeStyle = '#a98c62'; ctx.lineWidth = 2; ctx.stroke();
  // stone base
  ctx.beginPath(); ctx.rect(-92, -16, 184, 16);
  ctx.fillStyle = '#b9a488'; ctx.fill();
  ctx.strokeStyle = '#8f7a5e'; ctx.lineWidth = 1.4; ctx.stroke();
  // roof
  ctx.beginPath();
  ctx.moveTo(-108, -62); ctx.lineTo(0, -132); ctx.lineTo(108, -62);
  ctx.closePath();
  const roof = ctx.createLinearGradient(-108, -132, 108, -62);
  roof.addColorStop(0, look.snow ? '#7b8a95' : '#a2543f');
  roof.addColorStop(1, look.snow ? '#61707c' : '#80392b');
  ctx.fillStyle = roof; ctx.fill();
  ctx.strokeStyle = look.snow ? '#4e5b66' : '#5f2b20'; ctx.lineWidth = 2.2; ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 26, -128 + Math.abs(i) * 8); ctx.lineTo(i * 34 + 10, -64);
    ctx.strokeStyle = 'rgba(0,0,0,0.14)'; ctx.lineWidth = 2; ctx.stroke();
  }
  if (look.snow) {
    ctx.beginPath();
    ctx.moveTo(-108, -62); ctx.quadraticCurveTo(0, -150, 108, -62);
    ctx.quadraticCurveTo(0, -134, -108, -62);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
  }
  // chimney
  ctx.beginPath(); ctx.rect(44, -128, 22, 40);
  ctx.fillStyle = '#9c6a52'; ctx.fill(); ctx.strokeStyle = '#75493a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.rect(40, -134, 30, 9);
  ctx.fillStyle = '#b07c62'; ctx.fill(); ctx.strokeStyle = '#75493a'; ctx.lineWidth = 1.4; ctx.stroke();
  // door
  ctx.beginPath();
  ctx.moveTo(-22, 0); ctx.lineTo(-22, -40); ctx.quadraticCurveTo(0, -54, 22, -40); ctx.lineTo(22, 0);
  ctx.closePath();
  ctx.fillStyle = '#7d4d2c'; ctx.fill(); ctx.strokeStyle = '#57331b'; ctx.lineWidth = 2; ctx.stroke();
  ellipse(ctx, 12, -20, 3, 3, '#e8c46a');
  // windows
  for (const wx of [-58, 58]) {
    ctx.beginPath(); ctx.rect(wx - 17, -50, 34, 30);
    ctx.fillStyle = '#8fc3d8'; ctx.fill(); ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 17, -35); ctx.lineTo(wx + 17, -35);
    ctx.moveTo(wx, -50); ctx.lineTo(wx, -20);
    ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.rect(wx - 21, -21, 42, 7);
    ctx.fillStyle = '#7a5a3c'; ctx.fill();
    for (let i = 0; i < 4; i++) {
      ellipse(ctx, wx - 14 + i * 9, -24, 4.2, 3.4, look.blossom);
    }
  }
  ctx.restore();
}

/** A glass greenhouse, with panes catching the light. */
export function drawGreenhouse(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 6, 92, 16, 0.2);
  // frame
  ctx.beginPath();
  ctx.moveTo(-78, 0); ctx.lineTo(-78, -62); ctx.lineTo(0, -112); ctx.lineTo(78, -62); ctx.lineTo(78, 0);
  ctx.closePath();
  const glass = ctx.createLinearGradient(-78, -112, 78, 0);
  glass.addColorStop(0, 'rgba(214,238,246,0.86)');
  glass.addColorStop(0.55, 'rgba(178,218,232,0.74)');
  glass.addColorStop(1, 'rgba(150,196,214,0.8)');
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = '#5f7a72'; ctx.lineWidth = 2.6; ctx.stroke();
  // mullions
  ctx.strokeStyle = 'rgba(84,110,104,0.85)'; ctx.lineWidth = 1.6;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 31, -12 - Math.abs(i) * 5); ctx.lineTo(i * 31, -78 + Math.abs(i) * 5);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-78, -34); ctx.lineTo(78, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-78, -62); ctx.lineTo(78, -62); ctx.stroke();
  // highlight sheen
  ctx.beginPath();
  ctx.moveTo(-40, -6); ctx.lineTo(6, -108); ctx.lineTo(24, -108); ctx.lineTo(-22, -6);
  ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fill();
  // base
  ctx.beginPath(); ctx.rect(-84, -12, 168, 12);
  ctx.fillStyle = '#9a8a70'; ctx.fill(); ctx.strokeStyle = '#77694f'; ctx.lineWidth = 1.4; ctx.stroke();
  // door
  ctx.beginPath(); ctx.rect(-16, -42, 32, 42);
  ctx.fillStyle = 'rgba(222,240,244,0.72)'; ctx.fill();
  ctx.strokeStyle = '#5f7a72'; ctx.lineWidth = 2; ctx.stroke();
  // plants inside
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    drawCrop(ctx, 'kale', 2, i * 26, -4, 0.5, t, look);
  }
  ctx.restore();
}

/** The pond, with lily pads and a heron. */
export function drawPond(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.ellipse(0, 0, 96, 46, 0, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(-20, -14, 8, 0, 0, 100);
  g.addColorStop(0, look.snow ? '#b9d2de' : '#9fd4e6');
  g.addColorStop(1, look.snow ? '#8fb0c0' : '#6ea9c8');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(60,92,70,0.55)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const r = 26 + i * 22;
    ctx.beginPath();
    ctx.ellipse(-6, -4 + i * 2, r * 0.5, r * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // lily pads
  for (const [lx, ly, lr] of [[-46, 12, 15], [40, -12, 13], [12, 26, 11]]) {
    ctx.beginPath();
    ctx.moveTo(lx + lr, ly);
    ctx.arc(lx, ly, lr, 0.42, Math.PI * 2 + 0.42);
    ctx.closePath();
    ctx.fillStyle = look.snow ? '#7d9a84' : '#5f9448'; ctx.fill();
    ctx.strokeStyle = '#43703a'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  ellipse(ctx, 44, -20, 7, 6, look.snow ? '#e8dcea' : '#f2b6cf');
  ellipse(ctx, 44, -20, 3, 2.6, '#f7d86a');
  // reeds
  for (const rx of [-80, -66, 72, 84]) {
    ctx.beginPath();
    ctx.moveTo(rx, 6); ctx.quadraticCurveTo(rx + Math.sin(t + rx) * 4, -18, rx + 3, -34);
    ctx.strokeStyle = look.canopyDark; ctx.lineWidth = 2.4; ctx.stroke();
  }
  ctx.restore();
}

/** A white picket fence run. */
export function drawFence(ctx, x, y, s, look, len) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < len; i++) {
    const px = i * 26;
    ctx.beginPath();
    ctx.moveTo(px, 0); ctx.lineTo(px, -34); ctx.lineTo(px + 5, -41); ctx.lineTo(px + 10, -34); ctx.lineTo(px + 10, 0);
    ctx.closePath();
    ctx.fillStyle = look.snow ? '#e4ebef' : '#efe6d2';
    ctx.fill(); ctx.strokeStyle = look.snow ? '#a9b8c0' : '#b5a281'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 2, -30); ctx.lineTo(px + 8, -30);
    ctx.strokeStyle = 'rgba(0,0,0,0.08)'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.beginPath(); ctx.rect(0, -26, (len - 1) * 26 + 10, 5);
  ctx.fillStyle = look.snow ? '#d5dfe5' : '#ddcfb2'; ctx.fill();
  ctx.strokeStyle = look.snow ? '#a9b8c0' : '#a8916f'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
}

/** The well the keeper refills the can from. */
export function drawWell(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 4, 34, 10, 0.22);
  ctx.beginPath(); ctx.ellipse(0, -12, 28, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#9a9184'; ctx.fill(); ctx.strokeStyle = '#6f675c'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -13, 20, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#35586e'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-26, -12); ctx.lineTo(-24, -50); ctx.lineTo(24, -50); ctx.lineTo(26, -12);
  ctx.closePath();
  const stone = ctx.createLinearGradient(-26, -50, 26, -12);
  stone.addColorStop(0, '#c3b6a0'); stone.addColorStop(1, '#968a78');
  ctx.fillStyle = stone; ctx.fill(); ctx.strokeStyle = '#6f6455'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(70,62,52,0.45)'; ctx.lineWidth = 1.1;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath(); ctx.moveTo(-25 + r, -22 - r * 11); ctx.lineTo(25 - r, -22 - r * 11); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-26, -46); ctx.lineTo(26, -46); ctx.lineTo(0, -72); ctx.closePath();
  ctx.fillStyle = '#8a5a3c'; ctx.fill(); ctx.strokeStyle = '#5f3b26'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(0, -34);
  ctx.strokeStyle = '#6b4a30'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(7, -34); ctx.lineTo(5, -26); ctx.lineTo(-5, -26); ctx.closePath();
  ctx.fillStyle = '#8a5a3c'; ctx.fill();
  ctx.restore();
}

/** The market stall where produce is sold. */
export function drawMarket(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 4, 60, 12, 0.2);
  ctx.beginPath(); ctx.rect(-48, -56, 96, 56);
  ctx.fillStyle = '#a5793f'; ctx.fill(); ctx.strokeStyle = '#75522a'; ctx.lineWidth = 1.8; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(-48 + i * 20, -56); ctx.lineTo(-48 + i * 20, 0);
    ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // striped awning
  ctx.beginPath();
  ctx.moveTo(-58, -58); ctx.lineTo(58, -58); ctx.lineTo(50, -86); ctx.lineTo(-50, -86);
  ctx.closePath();
  ctx.fillStyle = '#e8dcc2'; ctx.fill(); ctx.strokeStyle = '#9c8a68'; ctx.lineWidth = 1.6; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    if (i % 2) continue;
    ctx.beginPath();
    ctx.moveTo(-58 + i * 23, -58); ctx.lineTo(-50 + i * 20, -86);
    ctx.lineTo(-50 + i * 20 + 11.6, -86); ctx.lineTo(-58 + i * 23 + 11.6, -58);
    ctx.closePath(); ctx.fillStyle = '#c4644e'; ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-58, -58); ctx.lineTo(58, -58); ctx.lineTo(58, -50); ctx.lineTo(-58, -50); ctx.closePath();
  ctx.fillStyle = '#efe4cb'; ctx.fill();
  // produce on the counter
  ctx.beginPath(); ctx.rect(-44, -50, 88, 9);
  ctx.fillStyle = '#c99f63'; ctx.fill(); ctx.strokeStyle = '#8a6a3f'; ctx.lineWidth = 1.3; ctx.stroke();
  drawProduce(ctx, -24, -58, 0.62, 'turnip');
  drawProduce(ctx, 0, -58, 0.62, 'tomato');
  drawProduce(ctx, 24, -58, 0.62, 'pumpkin');
  ctx.restore();
}

/** A flower clump used along the borders. */
export function drawFlowers(ctx, x, y, s, look, seed, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const fx = (hash(seed * 3 + i) - 0.5) * 34;
    const fh = 16 + hash(seed * 5 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(fx, 0); ctx.quadraticCurveTo(fx + Math.sin(t * 1.2 + i) * 3, -fh * 0.6, fx, -fh);
    ctx.strokeStyle = look.leaf; ctx.lineWidth = 1.8; ctx.stroke();
    const col = look.blossom;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ellipse(ctx, fx + Math.cos(a) * 4.4, -fh + Math.sin(a) * 4.4, 3.4, 3, col, a);
    }
    ellipse(ctx, fx, -fh, 2.6, 2.6, '#f7e07a');
  }
  ctx.restore();
}

/** A butterfly on a wandering path. */
export function drawButterfly(ctx, x, y, t, phase, color) {
  const flap = Math.abs(Math.sin(t * 9 + phase));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2 + phase) * 0.3);
  ellipse(ctx, -6.5 - flap * 3, -1.5, 7, 5.2 * (0.4 + flap * 0.6), color, -0.5);
  ellipse(ctx, 6.5 + flap * 3, -1.5, 7, 5.2 * (0.4 + flap * 0.6), color, 0.5);
  ellipse(ctx, -6.5 - flap * 3, -3, 3.4, 2.4, 'rgba(255,255,255,0.35)', -0.5);
  ellipse(ctx, 0, 0, 2, 4.4, '#4a3a2a');
  ctx.restore();
}

/** A rounded shrub. */
export function drawBush(ctx, x, y, s, look, seed, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 3, 30, 9, 0.2);
  const sway = Math.sin(t * 0.9 + seed) * 0.02;
  ctx.save(); ctx.rotate(sway);
  for (const [bx, by, r] of [[-14, -12, 16], [14, -12, 16], [0, -22, 20], [-6, -8, 16], [8, -8, 15]]) {
    ellipse(ctx, bx, by, r, r * 0.86, look.canopy);
  }
  for (const [bx, by, r] of [[-18, -16, 9], [-8, -28, 10], [6, -26, 9], [16, -15, 8]]) {
    ellipse(ctx, bx, by, r, r * 0.8, look.canopyLight);
  }
  for (const [bx, by, r] of [[-4, -8, 8], [12, -10, 7], [-16, -6, 6]]) {
    ellipse(ctx, bx, by, r, r * 0.8, look.canopyDark);
  }
  ctx.restore();
  ctx.restore();
}

/** A clipped hedge run, used to frame the garden. */
export function drawHedge(ctx, x, y, w, h, look) {
  const g = ctx.createLinearGradient(0, y - h, 0, y);
  g.addColorStop(0, look.canopyLight);
  g.addColorStop(0.55, look.canopy);
  g.addColorStop(1, look.canopyDark);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h + 8);
  ctx.quadraticCurveTo(x + w / 2, y - h - 10, x + w, y - h + 8);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,50,25,0.4)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  for (let i = 0; i < w / 26; i++) {
    ellipse(ctx, x + 12 + i * 26, y - h + 4 + hash(i * 2.7) * 8, 11, 8, look.canopyLight);
  }
}

/** A wheelbarrow by the beds. */
export function drawWheelbarrow(ctx, x, y, s, look) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 3, 26, 7, 0.2);
  ctx.beginPath();
  ctx.moveTo(-22, -14); ctx.lineTo(20, -14); ctx.lineTo(14, 4); ctx.lineTo(-16, 4);
  ctx.closePath();
  ctx.fillStyle = '#9b6a3c'; ctx.fill();
  ctx.strokeStyle = '#6f4823'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-16, -18); ctx.lineTo(20, -18); ctx.lineTo(20, -14); ctx.lineTo(-16, -14);
  ctx.closePath(); ctx.fillStyle = '#b37c47'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(16, -12); ctx.lineTo(34, -2); ctx.lineTo(31, 2); ctx.lineTo(13, -8);
  ctx.closePath(); ctx.fillStyle = '#8a5c30'; ctx.fill();
  ellipse(ctx, -12, 8, 9, 9, '#4a3c2c');
  ellipse(ctx, -12, 8, 3.4, 3.4, '#8a7256');
  ctx.beginPath(); ctx.moveTo(-20, 2); ctx.lineTo(-8, 2);
  ctx.strokeStyle = '#6f4823'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
}

/** A painted signpost for the garden. */
export function drawSignpost(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 2, 12, 4, 0.2);
  ctx.beginPath(); ctx.rect(-3, -44, 6, 46);
  ctx.fillStyle = '#8a5f34'; ctx.fill();
  ctx.strokeStyle = '#63421f'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.save();
  ctx.rotate(Math.sin(t * 0.7) * 0.02);
  ctx.beginPath();
  ctx.moveTo(-32, -50); ctx.lineTo(32, -50); ctx.lineTo(38, -40); ctx.lineTo(32, -30); ctx.lineTo(-32, -30);
  ctx.closePath();
  ctx.fillStyle = '#e3d3ad'; ctx.fill();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.font = '600 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5a4429';
  ctx.fillText('HOLLOW GARDEN', 3, -37);
  ctx.textAlign = 'left';
  ctx.restore();
  ctx.restore();
}

/** A crate of picked produce. */
export function drawCrate(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 2, 20, 6, 0.2);
  ctx.beginPath(); ctx.rect(-18, -20, 36, 20);
  ctx.fillStyle = '#b98c55'; ctx.fill();
  ctx.strokeStyle = '#7d5a30'; ctx.lineWidth = 1.5; ctx.stroke();
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(i * 12, -20); ctx.lineTo(i * 12, 0);
    ctx.strokeStyle = 'rgba(100,70,35,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  drawProduce(ctx, -7, -22, 0.5, 'turnip');
  drawProduce(ctx, 7, -22, 0.5, 'radish');
  ctx.restore();
}

/** A garden bench under the cottage. */
export function drawBench(ctx, x, y, s, look) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 3, 34, 9, 0.2);
  // legs
  ctx.strokeStyle = '#5f4a30'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-22, -14); ctx.moveTo(22, 0); ctx.lineTo(22, -14); ctx.stroke();
  // seat
  ctx.beginPath(); ctx.rect(-28, -20, 56, 8);
  ctx.fillStyle = '#a8763f'; ctx.fill(); ctx.strokeStyle = '#6f4823'; ctx.lineWidth = 1.5; ctx.stroke();
  // back
  ctx.beginPath(); ctx.rect(-28, -40, 56, 7);
  ctx.fillStyle = '#b3824a'; ctx.fill(); ctx.strokeStyle = '#6f4823'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.rect(-26, -30, 52, 6);
  ctx.fillStyle = '#a8763f'; ctx.fill(); ctx.strokeStyle = '#6f4823'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = '#6f4823'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-24, -20); ctx.lineTo(-24, -40); ctx.moveTo(24, -20); ctx.lineTo(24, -40); ctx.stroke();
  ctx.restore();
}

/** A stone birdbath with a little bird. */
export function drawBirdbath(ctx, x, y, s, look, t) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 2, 16, 5, 0.2);
  ctx.beginPath();
  ctx.moveTo(-9, 0); ctx.lineTo(-6, -26); ctx.lineTo(6, -26); ctx.lineTo(9, 0);
  ctx.closePath();
  ctx.fillStyle = '#b7b0a0'; ctx.fill(); ctx.strokeStyle = '#8a8375'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -28, 16, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#c8c1b0'; ctx.fill(); ctx.strokeStyle = '#8a8375'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -29, 12, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = look.snow ? '#b9d2de' : '#6ea9c8'; ctx.fill();
  // a bird on the rim
  const hop = Math.sin(t * 1.6) * 0.6;
  ellipse(ctx, 4, -34 + hop, 5.5, 4.4, '#6a7f9a');
  ellipse(ctx, 8, -38 + hop, 3.4, 3.2, '#6a7f9a');
  ellipse(ctx, 10.4, -38.6 + hop, 1.4, 1.2, '#e8c46a');
  ctx.beginPath(); ctx.moveTo(9.5, -36 + hop); ctx.lineTo(12.5, -35.4 + hop);
  ctx.strokeStyle = '#d8a74a'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.restore();
}

/** A tall poplar, for the far corners. */
export function drawPoplar(ctx, x, y, s, look, seed, t) {
  const sway = Math.sin(t * 0.6 + seed) * 0.025;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 3, 17, 6, 0.2);
  ctx.beginPath(); ctx.rect(-4, -22, 8, 24);
  ctx.fillStyle = '#6b4d2f'; ctx.fill();
  ctx.save(); ctx.translate(0, -20); ctx.rotate(sway);
  for (let i = 0; i < 5; i++) {
    const w = 24 - i * 3.6, y0 = -i * 24;
    ellipse(ctx, 0, y0, w, 20, i % 2 ? look.canopy : look.canopyLight);
  }
  ellipse(ctx, -5, -96, 8, 14, look.canopyLight);
  ctx.restore();
  ctx.restore();
}

