// VERDANT — Seasons of the Hollow
// Main game loop and scenes (title, garden). Reads input, advances the world,
// renders each frame and handles save/load.

import { FIELD, HORIZON, SEASONS, CROPS, CROP_NAMES, DAY_SECONDS } from './config.js';
import { createInput } from './input.js';
import { createWorld, TOOLS } from './world.js';
import { renderFrame, getCanvas, getCtx, Effects } from './render.js';
import { renderHUD, hitUI } from './ui.js';
import { Audio } from './audio.js';

const canvas = getCanvas();
const ctx = getCtx();
const input = createInput();
const world = createWorld();

let scene = 'title';
let time = 0;
let lastTs = null;
let titleFade = 0;

canvas.addEventListener('mousedown', (e) => input.onMouseDown(e, canvas));
canvas.addEventListener('mouseup', input.onMouseUp);
canvas.addEventListener('mousemove', (e) => input.onMouseMove(e, canvas));
window.addEventListener('keydown', input.onKeyDown);
window.addEventListener('keyup', input.onKeyUp);
window.addEventListener('blur', () => input.beginFrame());

const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1') scene = 'garden';

// ---------------------------------------------------------------------------
// Painting the title card over the living garden.
// ---------------------------------------------------------------------------

function drawTitle() {
  const st = world.state;
  const w = 660, h = 330;
  const x = (FIELD.width - w) / 2;
  const y = (FIELD.height - h) / 2 - 26;
  const a = Math.min(1, titleFade / 0.7);

  ctx.save();
  ctx.globalAlpha = 0.34 * a;
  ctx.fillStyle = 'rgba(18,14,10,1)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = a;
  // parchment card
  ctx.beginPath();
  ctx.moveTo(x + 18, y);
  ctx.lineTo(x + w - 18, y);
  ctx.lineTo(x + w, y + 18);
  ctx.lineTo(x + w, y + h - 18);
  ctx.lineTo(x + w - 18, y + h);
  ctx.lineTo(x + 18, y + h);
  ctx.lineTo(x, y + h - 18);
  ctx.lineTo(x, y + 18);
  ctx.closePath();
  const card = ctx.createLinearGradient(x, y, x, y + h);
  card.addColorStop(0, 'rgba(249,241,222,0.98)');
  card.addColorStop(1, 'rgba(224,209,178,0.98)');
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 12);
  ctx.lineTo(x + w - 12, y + 12);
  ctx.lineTo(x + w - 12, y + h - 12);
  ctx.lineTo(x + 12, y + h - 12);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(138,106,68,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#3d5732';
  ctx.font = '700 60px Georgia, "Iowan Old Style", serif';
  ctx.letterSpacing = '9px';
  ctx.fillText('VERDANT', FIELD.width / 2, y + 86);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = '#6a5334';
  ctx.font = 'italic 23px Georgia, "Iowan Old Style", serif';
  ctx.fillText('Seasons of the Hollow', FIELD.width / 2, y + 122);

  // leaf flourish
  ctx.strokeStyle = '#6f8f52';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(FIELD.width / 2 - 110, y + 144);
  ctx.quadraticCurveTo(FIELD.width / 2, y + 158, FIELD.width / 2 + 110, y + 144);
  ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(FIELD.width / 2 + i * 34, y + 148 + Math.abs(i) * 2, 11, 5, i * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#7ea05c' : '#5f8045';
    ctx.fill();
  }

  ctx.fillStyle = '#4a4032';
  ctx.font = '14.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Turn the soil, sow the seed, water and wait for the season to turn.', FIELD.width / 2, y + 186);
  ctx.fillText('Gather the harvest, fill the Ledger and make the Hollow bloom.', FIELD.width / 2, y + 208);

  const keys = [
    ['WASD / arrows', 'walk'],
    ['click / space', 'work the bed'],
    ['1 - 4', 'hoe, seed, can, basket'],
    ['Q / E', 'choose a seed'],
    ['Z', 'rest until dawn'],
    ['R', 'refill at the well'],
  ];
  ctx.font = '12.5px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  keys.forEach((k, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const kx = FIELD.width / 2 - 240 + col * 240;
    const ky = y + 238 + row * 21;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6b5637';
    ctx.fillText(k[0], kx + 68, ky);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3f3a30';
    ctx.fillText(k[1], kx + 80, ky);
  });

  const bw = 236, bh = 52;
  const bx = FIELD.width / 2 - bw / 2;
  const by = y + h - 74;
  const over = beginRegion
    && input.mouseX >= beginRegion.x && input.mouseX <= beginRegion.x + beginRegion.w
    && input.mouseY >= beginRegion.y && input.mouseY <= beginRegion.y + beginRegion.h;
  ctx.beginPath();
  ctx.moveTo(bx + 12, by);
  ctx.lineTo(bx + bw - 12, by);
  ctx.lineTo(bx + bw, by + 12);
  ctx.lineTo(bx + bw, by + bh - 12);
  ctx.lineTo(bx + bw - 12, by + bh);
  ctx.lineTo(bx + 12, by + bh);
  ctx.lineTo(bx, by + bh - 12);
  ctx.lineTo(bx, by + 12);
  ctx.closePath();
  ctx.fillStyle = over ? '#5f8045' : '#4d6d39';
  ctx.fill();
  ctx.strokeStyle = '#37502a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fdf7e6';
  ctx.font = '600 19px "Trebuchet MS", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(over ? 'Begin  →' : 'Begin', FIELD.width / 2, by + 33);
  ctx.textAlign = 'left';
  ctx.restore();
}

// ---------------------------------------------------------------------------
// The loop
// ---------------------------------------------------------------------------

function setMessage(text, timer) {
  world.state.message = text;
  world.state.messageTimer = timer == null ? 130 : timer;
}

function beginGame() {
  scene = 'garden';
  Audio.start();
  Audio.play('ui');
  setMessage('Your garden awaits. Turn the soil to begin.', 160);
}

function currentTile() {
  const scale = canvas.getBoundingClientRect().width / FIELD.width || 1;
  return world.tileAt(input.mouseX, input.mouseY);
}

function updateGarden(dt) {
  world.update(dt);
  const st = world.state;
  const p = st.player;

  const actions = input.actions;
  let vx = 0, vy = 0;
  if (actions.has('left')) vx -= 1;
  if (actions.has('right')) vx += 1;
  if (actions.has('up')) vy -= 1;
  if (actions.has('down')) vy += 1;
  const len = Math.hypot(vx, vy);
  if (len > 0) {
    vx = (vx / len) * 210 * dt;
    vy = (vy / len) * 210 * dt;
    p.x = Math.min(Math.max(p.x + vx, 26), FIELD.width - 26);
    p.y = Math.min(Math.max(p.y + vy, HORIZON + 70), FIELD.height - 168);
    p.walking = (p.walking + 1) % 140;
    p.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
  } else {
    p.walking = 0;
  }
  p.tool = st.selectedTool;

  world.hoveredTile = currentTile();

  // A click first asks the HUD what was hit, then the beds.
  if (input.mouseJustDown) {
    Audio.start();
    const hit = hitUI(input.mouseX, input.mouseY);
    if (hit) {
      handleUi(hit);
    } else {
      const tile = world.hoveredTile;
      // The well refills the can when the keeper clicks it.
      if (Math.hypot(input.mouseX - 398, input.mouseY - 646) < 52) {
        world.refillCan();
        Audio.play('water');
      } else if (tile) {
        const before = st.lastAction;
        const ok = world.useTool(st.selectedTool, tile);
        if (!ok) Audio.play('error');
        else {
          if (st.lastAction === 'water') {
            Effects.drops(tile.x + FIELD_TILE_HALF(), tile.y + FIELD_TILE_HALF());
            Audio.play('water');
          } else if (st.lastAction === 'till') Audio.play('till');
          else if (st.lastAction === 'plant') { Effects.puff(tile.x + FIELD_TILE_HALF(), tile.y + FIELD_TILE_HALF()); Audio.play('plant'); }
          else if (st.lastAction === 'harvest') {
            Effects.sparkles(tile.x + FIELD_TILE_HALF(), tile.y + FIELD_TILE_HALF(), '#ffe08a');
            Audio.play('harvest');
          }
          void before;
        }
      }
    }
  }
}

function FIELD_TILE_HALF() { return 50; }

function handleUi(hit) {
  const st = world.state;
  switch (hit.action) {
    case 'begin':
      beginGame();
      Audio.play('ui');
      break;
    case 'selectCrop': {
      st.selectedCrop = hit.payload;
      st.selectedTool = 'seed';
      Audio.play('ui');
      setMessage(`Sowing ${CROPS[hit.payload].name}.`, 90);
      break;
    }
    case 'buySeed':
      if (world.buySeed(hit.payload)) Audio.play('coin');
      else Audio.play('error');
      break;
    case 'selectTool': {
      if (hit.payload === 'rest') { doRest(); break; }
      st.selectedTool = hit.payload;
      Audio.play('ui');
      setMessage(`Holding the ${TOOLS.find((t) => t.id === hit.payload)?.name ?? 'tool'}.`, 90);
      break;
    }
    case 'sell':
      if (world.sellAll() > 0) { Audio.play('coin'); Effects.sparkles(st.player.x, st.player.y - 70, '#ffd97a'); }
      else Audio.play('error');
      break;
    case 'deliver':
      if (world.claimOrder()) { Audio.play('coin'); Effects.sparkles(st.player.x, st.player.y - 70, '#b9e6a0'); }
      else Audio.play('error');
      break;
    case 'upgrade':
      if (world.buyUpgrade(hit.payload)) Audio.play('coin');
      else Audio.play('error');
      break;
  }
}

function doRest() {
  Audio.start();
  world.advanceDay();
  Audio.play('day');
}

function handleKey(action) {
  const st = world.state;
  if (scene === 'title') {
    if (action === 'interact' || action === 'tool1' || action === 'rest') beginGame();
    return;
  }
  switch (action) {
    case 'till': case 'plant': case 'water': case 'harvest': {
      Audio.start();
      const t = world.hoveredTile;
      const ok = t ? world.useTool(action === 'till' ? 'hoe' : action === 'plant' ? 'seed' : action === 'water' ? 'can' : 'basket', t) : false;
      if (ok) {
        if (action === 'water') { Effects.drops(t.x + 50, t.y + 50); Audio.play('water'); }
        else if (action === 'till') Audio.play('till');
        else if (action === 'plant') { Effects.puff(t.x + 50, t.y + 50); Audio.play('plant'); }
        else { Effects.sparkles(t.x + 50, t.y + 50, '#ffe08a'); Audio.play('harvest'); }
      } else Audio.play('error');
      break;
    }
    case 'tool1': st.selectedTool = 'hoe'; Audio.play('ui'); break;
    case 'tool2': st.selectedTool = 'seed'; Audio.play('ui'); break;
    case 'tool3': st.selectedTool = 'can'; Audio.play('ui'); break;
    case 'tool4': st.selectedTool = 'basket'; Audio.play('ui'); break;
    case 'prevSeed': case 'nextSeed': {
      const i = CROP_NAMES.indexOf(st.selectedCrop);
      const n = (i + (action === 'nextSeed' ? 1 : CROP_NAMES.length - 1)) % CROP_NAMES.length;
      st.selectedCrop = CROP_NAMES[n];
      Audio.play('ui');
      setMessage(`Sowing ${CROPS[st.selectedCrop].name}.`, 90);
      break;
    }
    case 'rest': doRest(); break;
    case 'refill': {
      const p = st.player;
      if (Math.hypot(p.x - 398, p.y - 646) < 150) { world.refillCan(); Audio.play('water'); }
      else { setMessage('The well is by the beds — walk there to refill.', 130); Audio.play('error'); }
      break;
    }
    case 'interact': {
      Audio.start();
      const t = world.hoveredTile;
      if (t) {
        const ok = world.useTool(st.selectedTool, t);
        if (!ok) Audio.play('error');
        else {
          if (st.lastAction === 'water') { Effects.drops(t.x + 50, t.y + 50); Audio.play('water'); }
          else if (st.lastAction === 'till') Audio.play('till');
          else if (st.lastAction === 'plant') { Effects.puff(t.x + 50, t.y + 50); Audio.play('plant'); }
          else { Effects.sparkles(t.x + 50, t.y + 50, '#ffe08a'); Audio.play('harvest'); }
        }
      }
      break;
    }
    case 'save': world.save(); Audio.play('ui'); break;
    case 'load': if (world.load()) Audio.play('ui'); else Audio.play('error'); break;
    case 'mute': {
      const on = Audio.toggle();
      setMessage(on ? 'Sound on.' : 'Sound muted.', 90);
      break;
    }
  }
}

function draw() {
  renderFrame(time, world, input, world.hoveredTile, Audio.enabled);
  if (scene === 'garden') renderHUD(ctx, world, input, time);
  else {
    // The Begin button is a real control: expose it to the click handler.
    const w = 660, h = 330;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2 - 26;
    const bw = 236, bh = 52;
    beginRegion = { x: FIELD.width / 2 - bw / 2, y: y + h - 74, w: bw, h: bh, action: 'begin' };
    drawTitle();
  }
}

let beginRegion = null;

function loop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min((ts - lastTs) / 1000, 0.08);
  lastTs = ts;
  time += dt;
  titleFade = Math.min(1, titleFade + dt);

  for (const action of input.justActions) handleKey(action);

  if (scene === 'title') {
    if (input.mouseJustDown) {
      Audio.start();
      const r = beginRegion;
      if (r && input.mouseX >= r.x && input.mouseX <= r.x + r.w && input.mouseY >= r.y && input.mouseY <= r.y + r.h) beginGame();
    }
  } else {
    updateGarden(dt);
  }

  draw();
  input.beginFrame();
  requestAnimationFrame(loop);
}

export { world, input, scene, Audio };
export { getCanvas };
requestAnimationFrame(loop);

// A read-only handle for automated play-testing and for anyone who wants to
// inspect the garden's state from the console.
window.__verdant = { world, input, get scene() { return scene; }, get time() { return time; } };
// end of main.js
