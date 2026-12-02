// VERDANT — Seasons of the Hollow
// Keyboard and mouse input. Normalises keys into named actions and tracks
// the cursor in logical game pixels so the HUD and the beds share one space.

import { FIELD } from './config.js';

export const KEY_ACTIONS = {
  // movement
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
  // actions
  Space: 'interact',
  Enter: 'interact',
  KeyT: 'till',
  KeyP: 'plant',
  KeyW: 'water',
  KeyH: 'harvest',
  KeyZ: 'rest',
  KeyR: 'refill',
  KeyS: 'save',
  KeyL: 'load',
  KeyM: 'mute',
  KeyQ: 'prevSeed',
  KeyE: 'nextSeed',
  // tools 1-4
  Digit1: 'tool1', Digit2: 'tool2', Digit3: 'tool3', Digit4: 'tool4',
  Numpad1: 'tool1', Numpad2: 'tool2', Numpad3: 'tool3', Numpad4: 'tool4',
};

export function createInput() {
  const pressed = new Set();
  const justPressed = new Set();
  let mouseX = FIELD.width / 2;
  let mouseY = FIELD.height / 2;
  let mouseDown = false;
  let mouseJustDown = false;
  let mouseJustUp = false;
  let clickX = 0;
  let clickY = 0;

  function onKeyDown(event) {
    if (pressed.has(event.code)) return;
    pressed.add(event.code);
    justPressed.add(event.code);
    if (KEY_ACTIONS[event.code]) event.preventDefault();
  }

  function onKeyUp(event) {
    pressed.delete(event.code);
  }

  function onMouseMove(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    mouseX = (event.clientX - rect.left) * (FIELD.width / rect.width);
    mouseY = (event.clientY - rect.top) * (FIELD.height / rect.height);
  }

  function onMouseDown(event, canvas) {
    if (canvas) onMouseMove(event, canvas);
    mouseDown = true;
    mouseJustDown = true;
    clickX = mouseX;
    clickY = mouseY;
  }

  function onMouseUp() {
    mouseDown = false;
    mouseJustUp = true;
  }

  function beginFrame() {
    justPressed.clear();
    mouseJustDown = false;
    mouseJustUp = false;
  }

  return {
    onKeyDown, onKeyUp, onMouseMove, onMouseDown, onMouseUp,
    beginFrame,
    isPressed: (code) => pressed.has(code),
    wasPressed: (code) => justPressed.has(code),
    get mouseX() { return mouseX; },
    get mouseY() { return mouseY; },
    get mouseDown() { return mouseDown; },
    get mouseJustDown() { return mouseJustDown; },
    get mouseJustUp() { return mouseJustUp; },
    get clickX() { return clickX; },
    get clickY() { return clickY; },
    get actions() {
      const out = new Set();
      for (const code of pressed) {
        const action = KEY_ACTIONS[code];
        if (action) out.add(action);
      }
      return out;
    },
    get justActions() {
      const out = new Set();
      for (const code of justPressed) {
        const action = KEY_ACTIONS[code];
        if (action) out.add(action);
      }
      return out;
    },
  };
}
// end of input.js
