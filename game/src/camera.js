// camera.js — a following camera with lookahead: it leans toward where Wren
// is heading (and a little toward the mouse), eases its zoom out in the cart
// so speed reads as distance, and never shows past the vale's edge.

import { WORLD, clampValue, lerpValue } from './world-data.js';

export function createValeCamera() {
  return { x: 1060, y: 1300, zoom: 0.72, targetZoom: 0.72 };
}

export function updateValeCamera(camera, state, input, viewW, viewH, dt) {
  const p = state.player;
  // Wheel adjusts the resting zoom; the cart pulls back on its own.
  if (input.wheelDelta) {
    camera.targetZoom = clampValue(camera.targetZoom - input.wheelDelta * 0.09, 0.44, 1.15);
  }
  const speedPull = p.inCart ? clampValue(p.speedNow / 2600, 0, 0.16) : 0;
  const wantZoom = clampValue(camera.targetZoom - speedPull, 0.42, 1.15);
  camera.zoom = lerpValue(camera.zoom, wantZoom, 1 - Math.exp(-2.4 * dt));

  // Lookahead along velocity, plus a gentle lean toward the mouse.
  let focusX = p.x + p.vx * 0.32;
  let focusY = p.y + p.vy * 0.32 - 30;
  if (p.inCart) {
    focusX = p.x + state.cart.vx * 0.42;
    focusY = p.y + state.cart.vy * 0.42 - 30;
  }
  if (input.mouseSeen && state.mode === 'play') {
    focusX += (input.mouseX - viewW / 2) * 0.10 / camera.zoom * 0.35;
    focusY += (input.mouseY - viewH / 2) * 0.10 / camera.zoom * 0.35;
  }
  const ease = 1 - Math.exp(-3.4 * dt);
  camera.x = lerpValue(camera.x, focusX, ease);
  camera.y = lerpValue(camera.y, focusY, ease);

  // Clamp so the view stays over the vale (with a margin for the sea sky).
  const halfW = viewW / 2 / camera.zoom, halfH = viewH / 2 / camera.zoom;
  camera.x = halfW * 2 >= WORLD.width + 500
    ? WORLD.width / 2
    : clampValue(camera.x, halfW - 260, WORLD.width - halfW + 160);
  camera.y = halfH * 2 >= WORLD.height + 420
    ? WORLD.height / 2
    : clampValue(camera.y, halfH - 300, WORLD.height - halfH + 120);
}

export function screenToWorld(camera, viewW, viewH, sx, sy) {
  return {
    x: camera.x + (sx - viewW / 2) / camera.zoom,
    y: camera.y + (sy - viewH / 2) / camera.zoom,
  };
}

export function worldToScreen(camera, viewW, viewH, wx, wy) {
  return {
    x: viewW / 2 + (wx - camera.x) * camera.zoom,
    y: viewH / 2 + (wy - camera.y) * camera.zoom,
  };
}

// The visible world rectangle, for culling props and trees.
export function visibleWorldRect(camera, viewW, viewH, pad) {
  const halfW = viewW / 2 / camera.zoom + (pad || 0);
  const halfH = viewH / 2 / camera.zoom + (pad || 0);
  return {
    left: camera.x - halfW, right: camera.x + halfW,
    top: camera.y - halfH, bottom: camera.y + halfH,
  };
}
