// VERDANT — Seasons of the Hollow
// The seasonal and weather effects layer, painted over the finished garden.
// Everything here is plain Canvas 2D — gradients, paths and a deterministic
// hash — so the same second always paints the same picture and nothing
// flickers between frames.

/** The logical size of the playfield, matching config.FIELD. */
const W = 1600;
const H = 900;

/** A deterministic hash-based noise, so texture never flickers between frames. */
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Smooth noise in [0,1], blending two hashed values together. */
function noise(n) {
  const i = Math.floor(n);
  const f = n - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
}

/** Keep a number inside a range. */
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Linear blend between two numbers. */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Parse a #rrggbb colour into its red, green and blue channels. */
function hexToRgb(hex) {
  if (typeof hex !== 'string' || hex.length < 7) return null;
  const n = parseInt(hex.slice(1, 7), 16);
  if (Number.isNaN(n)) return null;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** True when a colour is warm — the tell-tale sign of the autumn palette. */
function isWarmColour(hex) {
  const c = hexToRgb(hex);
  if (!c) return false;
  return c.r > c.g && c.g >= c.b && (c.r - c.g) > 25;
}

/** A soft filled ellipse. */
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

/** A rounded rectangle, drawn without relying on ctx.roundRect being present. */
function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** A pointed leaf with a darker vein, drawn from its stem outward. */
function leafShape(ctx, x, y, len, width, angle, fill, vein) {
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

/** Keyframes of the day's light: dawn, morning, noon, afternoon, dusk. */
const DAY_KEYS = [
  { at: 0.00, rgb: [255, 156, 94], alpha: 0.10 },
  { at: 0.16, rgb: [255, 212, 156], alpha: 0.07 },
  { at: 0.50, rgb: [255, 250, 224], alpha: 0.05 },
  { at: 0.74, rgb: [255, 204, 144], alpha: 0.06 },
  { at: 1.00, rgb: [102, 116, 204], alpha: 0.10 },
];

/** The wash colour and strength for a point in the day cycle. */
function dayWash(dayProgress) {
  const p = clamp(dayProgress, 0, 1);
  let i = 0;
  while (i < DAY_KEYS.length - 2 && p > DAY_KEYS[i + 1].at) i++;
  const a = DAY_KEYS[i];
  const b = DAY_KEYS[i + 1];
  const span = Math.max(0.0001, b.at - a.at);
  const s = clamp((p - a.at) / span, 0, 1);
  const e = s * s * (3 - 2 * s);
  return {
    rgb: [
      Math.round(lerp(a.rgb[0], b.rgb[0], e)),
      Math.round(lerp(a.rgb[1], b.rgb[1], e)),
      Math.round(lerp(a.rgb[2], b.rgb[2], e)),
    ],
    alpha: lerp(a.alpha, b.alpha, e),
  };
}

/**
 * The day/night wash: a warm dawn, a bright noon and a cool dusk, laid over
 * the whole picture, plus a soft gradient coming from the sun's side.
 */
export function drawDayWash(ctx, look, time, dayProgress) {
  const c = dayWash(dayProgress);
  const p = clamp(dayProgress, 0, 1);
  const rgb = c.rgb.join(',');
  ctx.save();
  ctx.globalAlpha = 1;

  // the season's own ambient colour, held well back so the greens stay green
  if (look.ambient) {
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = look.ambient;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  // the broad, translucent wash
  ctx.fillStyle = `rgba(${rgb},${c.alpha.toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);

  // a directional gradient: dawn light from the left, dusk light from the right
  const fromLeft = p < 0.5;
  const gx = fromLeft ? -180 : W + 180;
  const dirPeak = Math.min(0.08, c.alpha * 0.6);
  const dir = ctx.createLinearGradient(gx, -40, fromLeft ? W + 180 : -180, H * 0.82);
  dir.addColorStop(0, `rgba(${rgb},${dirPeak.toFixed(3)})`);
  dir.addColorStop(0.5, `rgba(${rgb},${(dirPeak * 0.5).toFixed(3)})`);
  dir.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = dir;
  ctx.fillRect(0, 0, W, H);

  // the sun's own pool of light, warmer at the edges of the day
  const sunX = 1300;
  const sunY = 58;
  const dayness = 0.4 + Math.sin(p * Math.PI) * 0.6;
  const warm = p < 0.3 || p > 0.78;
  const pool = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 780);
  pool.addColorStop(0, warm ? 'rgba(255,212,146,0.05)' : 'rgba(255,248,214,0.035)');
  pool.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.globalAlpha = dayness;
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, W, H);

  ctx.restore();
}

/**
 * Rain: slanted streaks of varied length and opacity, a faint blue-grey haze,
 * and small expanding rings where drops strike puddles low in the garden.
 */
export function drawRain(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  // the grey veil of a wet afternoon
  const haze = ctx.createLinearGradient(0, 0, 0, H);
  haze.addColorStop(0, 'rgba(120,142,164,0.10)');
  haze.addColorStop(0.55, 'rgba(120,142,164,0.04)');
  haze.addColorStop(1, 'rgba(92,112,138,0.07)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H);

  // the streaks
  ctx.lineCap = 'round';
  for (let i = 0; i < 180; i++) {
    const speed = 520 + hash(i * 3.7) * 430;
    const len = 11 + hash(i * 5.1) * 27;
    const x = ((hash(i * 2.3) * (W + 240) + time * 92 * (0.7 + hash(i * 1.9) * 0.7)) % (W + 240)) - 120;
    const y = ((hash(i * 7.3) * (H + 140) + time * speed) % (H + 140)) - 70;
    ctx.globalAlpha = 0.16 + hash(i * 11.3) * 0.42;
    ctx.strokeStyle = 'rgba(202,226,248,0.95)';
    ctx.lineWidth = 0.8 + hash(i * 13.7) * 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.26, y + len);
    ctx.stroke();
  }

  // puddle splashes, low in the frame
  for (let i = 0; i < 18; i++) {
    const px = 40 + hash(i * 17.3) * (W - 80);
    const py = 620 + hash(i * 19.1) * 250;
    const phase = (time * (0.7 + hash(i * 23.7) * 0.8) + hash(i * 29.3)) % 1;
    const r = 3 + phase * 24;
    ctx.globalAlpha = (1 - phase) * 0.5;
    ctx.strokeStyle = 'rgba(214,236,252,0.95)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    // the little crown of water thrown up as the ring opens
    if (phase < 0.45) {
      ctx.globalAlpha = (0.45 - phase) * 0.9;
      ctx.lineWidth = 1;
      for (let k = 0; k < 5; k++) {
        const a = -Math.PI / 2 + (k - 2) * 0.42;
        const d = r * 1.35;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(a) * d * 0.35, py + Math.sin(a) * d * 0.18);
        ctx.lineTo(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.42);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

/**
 * Snow: flakes of different sizes drifting sideways, with soft white drifts
 * gathering along the bottom edge of the frame.
 */
export function drawSnow(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  // a cold, pale veil over the whole garden
  ctx.fillStyle = 'rgba(226,238,250,0.07)';
  ctx.fillRect(0, 0, W, H);

  // the flakes
  for (let i = 0; i < 140; i++) {
    const size = 1.3 + hash(i * 3.1) * 4.4;
    const speed = 22 + hash(i * 5.3) * 48;
    const drift = Math.sin(time * (0.5 + hash(i * 9.7) * 0.9) + i * 1.7) * (10 + hash(i * 4.3) * 26);
    const x = ((hash(i * 7.7) * (W + 140) + time * (12 + hash(i * 2.9) * 22)) % (W + 140)) - 70 + drift;
    const y = ((hash(i * 11.3) * (H + 120) + time * speed) % (H + 120)) - 60;
    ctx.globalAlpha = 0.32 + hash(i * 13.9) * 0.55;
    ellipse(ctx, x, y, size, size, 'rgba(255,255,255,0.92)');
  }

  // drifts along the bottom edge
  const driftY = H - 46;
  const g = ctx.createLinearGradient(0, driftY - 34, 0, H);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,255,255,0.5)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = g;
  ctx.fillRect(0, driftY - 34, W, H - driftY + 34);

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, driftY - 6 + noise(x * 0.006 + 3.2) * 18);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // soft mounds catching the light
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 172 + hash(i * 3.3) * 60;
    ellipse(ctx, x, H - 22 + hash(i * 5.7) * 12,
      60 + hash(i * 7.1) * 50, 15 + hash(i * 9.3) * 10, 'rgba(255,255,255,0.8)');
  }

  ctx.restore();
}

/** A pale crystalline fern: a stem with feathered branches of ice. */
function crystalFern(ctx, x, y, len, angle, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(230,246,255,0.95)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';

  // the main stem
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.1, -len * 0.5, len * 0.06, -len);
  ctx.stroke();

  const branches = 7;
  for (let b = 0; b < branches; b++) {
    const t = (b + 1) / (branches + 1);
    const bx = len * 0.08 * t;
    const by = -len * t;
    const bl = len * 0.34 * (1 - t * 0.55);
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + dir * bl * 0.45, by - bl * 0.2, bx + dir * bl * 0.9, by - bl * 0.5);
      ctx.stroke();
      // barbs along each branch
      for (let k = 1; k <= 2; k++) {
        const kt = k / 3;
        const kx = bx + dir * bl * 0.9 * kt;
        const ky = by - bl * 0.5 * kt;
        ctx.beginPath();
        ctx.moveTo(kx, ky);
        ctx.lineTo(kx + dir * bl * 0.12, ky - bl * 0.16);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

/**
 * Frost: a cold blue-white veil over the garden, with pale crystalline ferns
 * growing across the ground and a scatter of tiny ice crystals.
 */
export function drawFrost(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  // the veil
  const veil = ctx.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0, 'rgba(216,238,255,0.08)');
  veil.addColorStop(0.6, 'rgba(222,240,255,0.05)');
  veil.addColorStop(1, 'rgba(232,246,255,0.08)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);

  // crystalline ferns across the ground
  for (let i = 0; i < 22; i++) {
    const x = 30 + hash(i * 5.7) * (W - 60);
    const y = 430 + hash(i * 7.9) * 440;
    const len = 44 + hash(i * 11.3) * 74;
    const angle = (hash(i * 13.1) - 0.5) * 1.5;
    crystalFern(ctx, x, y, len, angle, 0.35 + hash(i * 17.3) * 0.4);
  }

  // tiny crystals catching the light
  for (let i = 0; i < 60; i++) {
    const x = hash(i * 2.7) * W;
    const y = 300 + hash(i * 3.9) * 580;
    const r = 1.6 + hash(i * 5.1) * 3.4;
    ctx.globalAlpha = 0.22 + hash(i * 7.3) * 0.4;
    ctx.strokeStyle = 'rgba(238,250,255,0.95)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Breeze: long, fast, thin wind lines tearing across the garden, with a few
 * leaves tumbling through the gust.
 */
export function drawBreeze(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  // the wind lines
  ctx.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const speed = 320 + hash(i * 4.1) * 260;
    const len = 90 + hash(i * 6.3) * 210;
    const x = ((hash(i * 8.7) * (W + 400) + time * speed) % (W + 400)) - 200;
    const y = 150 + hash(i * 10.9) * 620 + Math.sin(time * 1.4 + i) * 22;
    const bend = 12 + hash(i * 12.5) * 26;
    const alpha = 0.10 + hash(i * 14.7) * 0.22;

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = look.leaf ?? '#7fa85c';
    ctx.lineWidth = 2.4 + hash(i * 16.9) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.35, y - bend, x + len * 0.65, y + bend, x + len, y - bend * 0.4);
    ctx.stroke();

    // a brighter thread down the middle of the gust
    ctx.globalAlpha = alpha * 0.8;
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  // leaves caught in the gust
  const colours = [look.blossom, look.leaf, look.canopyLight].filter(Boolean);
  for (let i = 0; i < 14; i++) {
    const speed = 240 + hash(i * 3.7) * 260;
    const x = ((hash(i * 5.9) * (W + 200) + time * speed) % (W + 200)) - 100;
    const y = 120 + ((hash(i * 7.1) * (H - 120) + time * (30 + hash(i * 9.3) * 60)) % (H - 120));
    const spin = time * (1.6 + hash(i * 11.5) * 2.4) + i;
    const size = 7 + hash(i * 13.7) * 8;
    const fill = colours[Math.floor(hash(i * 15.9) * colours.length) % colours.length];
    ctx.globalAlpha = 0.5 + hash(i * 17.3) * 0.35;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    ctx.scale(1, 0.4 + Math.abs(Math.sin(spin * 1.4)) * 0.6);
    leafShape(ctx, -size * 0.5, 0, size, size * 0.42, 0, fill, look.canopyDark ?? '#8a5a2a');
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Cloudy: a flat grey light and slow cloud shadows drifting over the meadow.
 */
export function drawCloudy(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  ctx.fillStyle = 'rgba(150,160,172,0.06)';
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 5; i++) {
    const speed = 12 + hash(i * 5.1) * 18;
    const x = ((hash(i * 7.3) * (W + 500) + time * speed) % (W + 500)) - 250;
    const y = 260 + hash(i * 9.7) * 560;
    const rx = 180 + hash(i * 11.9) * 220;
    const ry = 40 + hash(i * 13.3) * 60;
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#5f6b78';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Autumn: leaves tumbling down through the garden, coloured by the season's
 * own blossom and leaf palette.
 */
export function drawAutumnLeaves(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  const colours = [look.leaf, look.blossom, look.canopyLight, look.canopy].filter(Boolean);
  const vein = look.canopyDark ?? '#7a4a1e';
  for (let i = 0; i < 30; i++) {
    const speed = 34 + hash(i * 3.7) * 54;
    const sway = Math.sin(time * (0.7 + hash(i * 9.3) * 0.6) + i) * 34;
    const x = ((hash(i * 5.9) * (W + 160) + time * (18 + hash(i * 7.1) * 26)) % (W + 160)) - 80 + sway;
    const y = ((hash(i * 11.5) * (H + 140) + time * speed) % (H + 140)) - 70;
    const spin = time * (1.1 + hash(i * 13.7) * 2.1) + i * 1.3;
    const size = 8 + hash(i * 15.9) * 10;
    const fill = colours[Math.floor(hash(i * 17.1) * colours.length) % colours.length];

    ctx.globalAlpha = 0.5 + hash(i * 19.3) * 0.4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);
    // the leaf turns as it falls, flattening and turning edge-on
    ctx.scale(1, 0.35 + Math.abs(Math.sin(spin * 1.3)) * 0.65);
    leafShape(ctx, -size * 0.5, 0, size, size * 0.4, 0, fill, vein);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Fireflies and drifting motes: soft lights wandering through the garden
 * when the season's palette says they are out.
 */
export function drawMotes(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  const glow = look.firefly ? '255,236,150' : '255,255,230';
  for (let i = 0; i < 34; i++) {
    const px = hash(i * 3.3) * W;
    const py = 220 + hash(i * 5.7) * 600;
    const wander = 26 + hash(i * 7.9) * 60;
    const x = px + Math.sin(time * (0.3 + hash(i * 9.1) * 0.5) + i) * wander;
    const y = py + Math.cos(time * (0.24 + hash(i * 11.3) * 0.4) + i * 1.7) * wander * 0.6;
    const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * (1.1 + hash(i * 13.5) * 1.2) + i));
    const r = 1.6 + hash(i * 15.7) * 2.4;

    ctx.globalAlpha = pulse * 0.85;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
    g.addColorStop(0, `rgba(${glow},0.95)`);
    g.addColorStop(0.4, `rgba(${glow},0.35)`);
    g.addColorStop(1, `rgba(${glow},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = pulse;
    ctx.fillStyle = `rgba(${glow},0.95)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * A very soft vignette, so the picture settles at its edges like a painting.
 */
export function drawVignette(ctx, look, time) {
  ctx.save();
  ctx.globalAlpha = 1;

  const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.34, W / 2, H * 0.48, H * 1.02);
  g.addColorStop(0, 'rgba(24,18,12,0)');
  g.addColorStop(0.72, 'rgba(24,18,12,0.04)');
  g.addColorStop(1, 'rgba(20,15,10,0.15)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // a whisper of warmth at the heart of the picture
  ctx.globalAlpha = 0.03;
  ctx.fillStyle = look.ambient ?? 'rgba(255,240,200,0.07)';
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.46, W * 0.34, H * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * The whole seasonal and weather effects layer, painted over the garden.
 * `dayProgress` runs from 0 at dawn through 0.5 at noon to 1 at dusk.
 */
export function drawSeasonEffects(ctx, look, weather, time, dayProgress) {
  if (!ctx || !look) return;

  const p = clamp(dayProgress ?? 0.5, 0, 1);
  const w = weather ?? 'Clear';

  drawDayWash(ctx, look, time, p);

  if (w === 'Rain') drawRain(ctx, look, time);
  else if (w === 'Snow') drawSnow(ctx, look, time);
  else if (w === 'Frost') drawFrost(ctx, look, time);
  else if (w === 'Breeze') drawBreeze(ctx, look, time);
  else if (w === 'Cloudy') drawCloudy(ctx, look, time);

  // autumn leaves drift whenever the palette has turned
  if (isWarmColour(look.leaf) || isWarmColour(look.canopy)) {
    drawAutumnLeaves(ctx, look, time);
  }

  if (look.firefly) drawMotes(ctx, look, time);

  drawVignette(ctx, look, time);
}
