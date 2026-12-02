// VERDANT — Seasons of the Hollow
// Keyboard and mouse input. Normalises keys into named actions and tracks
// the tile under the mouse cursor for click/tooltip interaction.

export const KEY_ACTIONS = {
  // movement
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down',
  // actions
  Space: 'interact',
  KeyT: 'till',
  KeyP: 'plant',
  KeyW: 'water',
  KeyH: 'harvest',
  // seed selection 1-4
  Digit1: 'selectTurnip', Digit2: 'selectCarrot', Digit3: 'selectCabbage', Digit4: 'selectPumpkin',
  Numpad1: 'selectTurnip', Numpad2: 'selectCarrot', Numpad3: 'selectCabbage', Numpad4: 'selectPumpkin',
  // season advance (debug / quick test)
  KeyN: 'nextDay',
};

export const CROP_BY_SELECT = {
  selectTurnip: 'turnip',
  selectCarrot: 'carrot',
  selectCabbage: 'cabbage',
  selectPumpkin: 'pumpkin',
};

export function createInput() {
  const pressed = new Set();
  const justPressed = new Set();
  const justReleased = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let mouseJustDown = false;
  let mouseJustUp = false;

  function onKeyDown(event) {
    if (pressed.has(event.code)) return;
    pressed.add(event.code);
    justPressed.add(event.code);
    // Only prevent default for game actions so the page still scrolls elsewhere.
    if (KEY_ACTIONS[event.code] || event.code === 'KeyR') event.preventDefault();
  }

  function onKeyUp(event) {
    pressed.delete(event.code);
    justReleased.add(event.code);
    event.preventDefault();
  }

  function onMouseMove(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouseX = (event.clientX - rect.left) * scaleX;
    mouseY = (event.clientY - rect.top) * scaleY;
  }

  function onMouseDown() {
    mouseDown = true;
    mouseJustDown = true;
  }

  function onMouseUp() {
    mouseDown = false;
    mouseJustUp = true;
  }

  function beginFrame() {
    justPressed.clear();
    justReleased.clear();
    mouseJustDown = false;
    mouseJustUp = false;
  }

  function isPressed(code) {
    return pressed.has(code);
  }

  function wasPressed(code) {
    return justPressed.has(code);
  }

  function wasReleased(code) {
    return justReleased.has(code);
  }

  return {
    onKeyDown, onKeyUp, onMouseMove, onMouseDown, onMouseUp,
    beginFrame,
    isPressed, wasPressed, wasReleased,
    get mouseX() { return mouseX; },
    get mouseY() { return mouseY; },
    get mouseDown() { return mouseDown; },
    get mouseJustDown() { return mouseJustDown; },
    get mouseJustUp() { return mouseJustUp; },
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
