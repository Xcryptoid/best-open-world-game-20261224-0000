// input.js — keyboard and mouse: WASD/arrows to move, Shift to sprint or
// pedal hard, E for the cart, B for its bell, M/Tab for the vale map, P to
// pause, click to drop a waypoint pin, wheel to lean the camera in and out.

export function createInputState() {
  return {
    up: false, down: false, left: false, right: false, sprint: false,
    mouseX: 0, mouseY: 0, mouseSeen: false,
    pressed: new Set(), // edge-triggered keys, consumed each frame
    clicks: [],          // {x, y} in screen pixels
    wheelDelta: 0,
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

export function attachInputListeners(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab' || e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = true;
    if (!e.repeat) input.pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.sprint = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    input.mouseX = e.clientX; input.mouseY = e.clientY; input.mouseSeen = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.clicks.push({ x: e.clientX, y: e.clientY, button: e.button });
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.wheelDelta += Math.sign(e.deltaY);
  }, { passive: false });
}

// True once per physical press.
export function consumePress(input, code) {
  if (input.pressed.has(code)) { input.pressed.delete(code); return true; }
  return false;
}

export function clearFrameEdges(input) {
  input.pressed.clear();
  input.clicks.length = 0;
  input.wheelDelta = 0;
}
