// VERDANT — Seasons of the Hollow
// Main game loop and scenes (title, garden, pause/overlay).
// Reads input, advances the world, renders each frame, and handles save/load.

import { STEP, DAY_SECONDS, DAYS_PER_SEASON, SEASONS, CROPS, CROP_NAMES } from './config.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { renderFrame, getCanvas, getDisplayScale, player } from './render.js';
import { Audio } from './audio.js';

const canvas = getCanvas();
const input = createInput();
const world = createWorld();

// ---------------------------------------------------------------------------
// URL query parameters (demo / screenshot states).
// The game reads these on load to set up a specific state.
// Supported:
//   ?autostart=1        skip the title screen and start in the garden
//   ?demo=cultivation   tilled beds with planted + watered crops
//   ?demo=growth        crops at multiple growth stages
//   ?demo=harvest       mature crops ready to harvest
//   ?demo=season-summer / ?demo=season-winter  different season
//   ?day=N              start on a specific calendar day
// ---------------------------------------------------------------------------

function applyQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const demo = params.get('demo');
  const day = params.get('day');
  const season = params.get('season');
  const autostart = params.get('autostart') === '1';

  if (autostart) scene = 'garden';

  if (demo) {
    const { state, beds } = world;
    const tile = (c, r) => beds[r][c];

    if (demo === 'cultivation') {
      // Till + plant + water several beds.
      const plants = [[0, 0, 'turnip'], [1, 0, 'carrot'], [2, 0, 'cabbage'], [3, 0, 'pumpkin'],
                      [0, 1, 'turnip'], [1, 1, 'carrot']];
      for (const [c, r, key] of plants) {
        const t = tile(c, r);
        if (!t) continue;
        t.tilled = true;
        state.seeds[key] = (state.seeds[key] ?? 0) + 0; // no-op, we plant directly
        const crop = { ...CROPS[key], key };
        t.crop = crop;
        t.stage = 0;
        t.daysInStage = 0;
        t.moisture = 100;
        t.plantedDay = state.day;
      }
      state.waterCanWater = state.waterCanCapacity;
      setMessage('Demo: cultivated beds ready for growth.', 100);
    } else if (demo === 'growth') {
      // Crops at stages 1 and 2 (sprout and growing).
      const plants = [[0, 0, 'turnip', 1], [1, 0, 'carrot', 1], [2, 0, 'cabbage', 2], [3, 0, 'pumpkin', 2],
                      [0, 1, 'turnip', 2], [1, 1, 'carrot', 2], [2, 1, 'cabbage', 1], [3, 1, 'pumpkin', 1]];
      for (const [c, r, key, st] of plants) {
        const t = tile(c, r);
        if (!t) continue;
        t.tilled = true;
        const crop = { ...CROPS[key], key };
        t.crop = crop;
        t.stage = st;
        t.daysInStage = st > 0 ? 0 : 0;
        t.moisture = 90;
        t.plantedDay = state.day;
      }
      state.waterCanWater = state.waterCanCapacity;
      setMessage('Demo: crops growing through the stages.', 100);
    } else if (demo === 'harvest') {
      // Mature crops (final stage) ready to harvest.
      const plants = [[0, 0, 'turnip', 3], [1, 0, 'carrot', 3], [2, 0, 'cabbage', 3], [3, 0, 'pumpkin', 3],
                      [0, 1, 'turnip', 3], [1, 1, 'carrot', 3], [2, 1, 'cabbage', 3], [3, 1, 'pumpkin', 3]];
      for (const [c, r, key, st] of plants) {
        const t = tile(c, r);
        if (!t) continue;
        t.tilled = true;
        const crop = { ...CROPS[key], key };
        t.crop = crop;
        t.stage = st;
        t.daysInStage = 0;
        t.moisture = 60;
        t.plantedDay = state.day;
      }
      state.waterCanWater = state.waterCanCapacity;
      setMessage('Demo: mature crops ready to harvest.', 100);
    } else if (demo === 'season-summer') {
      state.seasonIndex = 1;
      state.season = SEASONS[1];
      state.totalDays = 13; // day 1 of summer
      state.day = 1;
      setMessage('Demo: summer in the Hollow.', 100);
    } else if (demo === 'season-winter') {
      state.seasonIndex = 3;
      state.season = SEASONS[3];
      state.totalDays = 37; // day 1 of winter
      state.day = 1;
      setMessage('Demo: winter in the Hollow.', 100);
    }
  }

  if (day) {
    const d = parseInt(day, 10);
    if (!isNaN(d) && d >= 1) {
      world.state.day = d;
      world.state.totalDays = d;
      world.state.seasonIndex = Math.floor((d - 1) / DAYS_PER_SEASON) % SEASONS.length;
      world.state.season = SEASONS[world.state.seasonIndex];
    }
  }

  if (season) {
    const s = SEASONS.indexOf(season);
    if (s >= 0) {
      world.state.seasonIndex = s;
      world.state.season = SEASONS[s];
    }
  }
}

// ---------------------------------------------------------------------------
// Scene state.
// ---------------------------------------------------------------------------

let scene = 'title'; // 'title' | 'garden' | 'paused'
let time = 0;
let lastTs = null;
let started = false;
let hoveredTile = null;
let showControls = true;
let controlsTimer = 300;

applyQueryParams();

// Bind input once.
canvas.addEventListener('mousedown', input.onMouseDown);
canvas.addEventListener('mouseup', input.onMouseUp);
canvas.addEventListener('mousemove', (e) => input.onMouseMove(e, canvas));
window.addEventListener('keydown', input.onKeyDown);
window.addEventListener('keyup', input.onKeyUp);

// Draw the first frame immediately so headless screenshot capture
// (which fires right after load) sees actual canvas content.
draw();

function findTileUnderMouse() {
  const scale = getDisplayScale();
  const mx = input.mouseX / scale;
  const my = input.mouseY / scale;
  return world.tileAt(mx, my);
}

function setMessage(text, timer) {
  world.state.message = text;
  world.state.messageTimer = timer == null ? 100 : timer;
}

// ---------------------------------------------------------------------------
// Title scene.
// ---------------------------------------------------------------------------

function drawTitle() {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const w = canvas.width, h = canvas.height;

  // Sky.
  const grad = ctx.createLinearGradient(0, 0, 0, h * 0.6);
  grad.addColorStop(0, '#6fa8dc');
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#e0d0b0';
  ctx.fillRect(0, h * 0.5, w, h * 0.5);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5d4037';
  ctx.font = 'bold 48px system-ui, -apple-system, serif';
  ctx.fillText('VERDANT', w / 2, h / 2 - 24);
  ctx.font = '20px system-ui, -apple-system, serif';
  ctx.fillStyle = '#3e6b2f';
  ctx.fillText('Seasons of the Hollow', w / 2, h / 2 + 6);
  ctx.fillStyle = '#558b2f';
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  ctx.fillText('A garden that grows with the seasons.', w / 2, h / 2 + 34);
  ctx.fillStyle = '#a7ad9a';
  ctx.fillText('Beds  •  Crops  •  Watering can  •  Calendar  •  Harvest', w / 2, h / 2 + 60);

  if (showControls || controlsTimer > 0) {
    ctx.fillStyle = '#5d4037';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.fillText('Arrows/WASD move   T till   P plant   W water   H harvest', w / 2, h - 90);
    ctx.fillText('1-4 choose a seed   S save   L load   M mute audio', w / 2, h - 70);
    ctx.fillText('Click a bed to tend it.  Press SPACE or click to begin.', w / 2, h - 46);
  }

  ctx.textAlign = 'start';
}

// ---------------------------------------------------------------------------
// Game loop.
// ---------------------------------------------------------------------------

function updateGarden(dt) {
  world.update(dt);

  // Seasonal fanfare when a new season begins.
  if (world.state.seasonJustChanged) {
    Audio.start();
    Audio.play('season');
  }

  // Continuous movement.
  const actions = input.actions;
  const speed = 260;
  let vx = 0, vy = 0;
  if (actions.has('left')) vx -= 1;
  if (actions.has('right')) vx += 1;
  if (actions.has('up')) vy -= 1;
  if (actions.has('down')) vy += 1;
  const len = Math.hypot(vx, vy);
  if (len > 0) {
    vx = (vx / len) * speed * dt;
    vy = (vy / len) * speed * dt;
    player.x = Math.min(Math.max(player.x + vx, 30), canvas.width - 30);
    player.y = Math.min(Math.max(player.y + vy, 130), canvas.height - 60);
    player.walking = (player.walking + 1) % 120;
    player.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : player.dir;
  }

  hoveredTile = findTileUnderMouse();

  // Click interaction.
  if (input.mouseJustDown && hoveredTile) {
    Audio.start();
    world.interact(hoveredTile);
  }
}

function draw() {
  renderFrame(time, world, input, hoveredTile, Audio.enabled);
  if (scene === 'title') drawTitle();
}

function loop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min((ts - lastTs) / 1000, 0.1);
  lastTs = ts;
  time += dt;

  // Dispatch one-shot actions from keys pressed during the previous frame.
  const movement = new Set(['left', 'right', 'up', 'down']);
  for (const action of input.justActions) {
    if (movement.has(action)) continue;
    handleKey(action);
  }

  if (controlsTimer > 0) controlsTimer -= 1;
  if (controlsTimer <= 0) showControls = false;

  if (scene === 'garden') {
    updateGarden(dt);
  }
  draw();

  // Clear just-pressed state for the next frame.
  input.beginFrame();

  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------------------
// Public API: start / action handling from title & overlay.
// ---------------------------------------------------------------------------

export function beginGame() {
  scene = 'garden';
  Audio.start();
  Audio.play('ui');
  setMessage('Your garden awaits.', 100);
}

export function handleKey(action) {
  if (scene === 'title') {
    if (action === 'interact') beginGame();
    return;
  }
  if (scene !== 'garden') return;

  switch (action) {
    case 'till': case 'plant': case 'water': case 'harvest': {
      Audio.start();
      const t = hoveredTile;
      if (t) {
        const ok = action === 'till' ? world.till(t)
          : action === 'plant' ? world.plant(t)
          : action === 'water' ? world.water(t)
          : world.harvest(t);
        if (!ok) Audio.play('error');
      } else {
        Audio.play('error');
      }
      break;
    }
    case 'selectTurnip': case 'selectCarrot': case 'selectCabbage': case 'selectPumpkin': {
      world.state.selectedCrop = {
        selectTurnip: 'turnip', selectCarrot: 'carrot',
        selectCabbage: 'cabbage', selectPumpkin: 'pumpkin',
      }[action];
      Audio.play('ui');
      setMessage(`Selected ${CROPS[world.state.selectedCrop].name}.`, 60);
      break;
    }
    case 'nextDay': {
      Audio.start();
      world.advanceDay();
      Audio.play('day');
      break;
    }
    case 'interact': {
      if (hoveredTile) {
        Audio.start();
        world.interact(hoveredTile);
      }
      break;
    }
  }
}

// Expose for tests / external drive.
export { world, input, scene, Audio };
export { getCanvas };

// Kick off the render loop immediately.
requestAnimationFrame(loop);
