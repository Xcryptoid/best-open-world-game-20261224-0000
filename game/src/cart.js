// cart.js — Wren's pedal-cart: the vale's vehicle. It has real weight —
// steering that tightens with speed, drift when you throw it around, a bell,
// and a strong opinion about marsh. Roads are where it sings.

import { clampValue } from './world-data.js';
import { groundSpeedFactor } from './terrain.js';
import { slideAgainstWorld } from './player.js';

export function createPedalCart() {
  return { x: 1140, y: 1400, vx: 0, vy: 0, angle: -0.5, speed: 0, wheelSpin: 0, bellCooldown: 0 };
}

// E near the cart climbs aboard; E again hops off beside it.
export function tryToggleCart(state) {
  const p = state.player, cart = state.cart;
  if (p.inCart) {
    p.inCart = false;
    p.x = cart.x + Math.cos(cart.angle + Math.PI / 2) * 52;
    p.y = cart.y + Math.sin(cart.angle + Math.PI / 2) * 52;
    p.vx = 0; p.vy = 0;
    slideAgainstWorld(state, p, 20);
    return 'off';
  }
  if (Math.hypot(p.x - cart.x, p.y - cart.y) < 105) {
    p.inCart = true;
    return 'on';
  }
  return null;
}

export function updatePedalCart(state, input, dt) {
  const cart = state.cart, p = state.player;
  const axisX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const axisY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const ground = groundSpeedFactor(cart.x, cart.y, true);
  const topSpeed = 470 * ground * (input.sprint ? 1.22 : 1);

  if (axisX || axisY) {
    const wantAngle = Math.atan2(axisY, axisX);
    let turn = wantAngle - cart.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    // Steering authority grows with speed, then the cart drifts wide.
    const authority = 2.6 + Math.min(2.2, Math.abs(cart.speed) / 160);
    cart.angle += clampValue(turn, -authority * dt, authority * dt);
    const drive = 520 * ground;
    cart.vx += Math.cos(cart.angle) * drive * dt;
    cart.vy += Math.sin(cart.angle) * drive * dt;
  }
  // Rolling drag plus lateral grip: velocity is pulled toward the heading,
  // which is what makes corners feel like drifting rather than sliding.
  const drag = Math.exp(-1.15 * dt);
  cart.vx *= drag; cart.vy *= drag;
  const hx = Math.cos(cart.angle), hy = Math.sin(cart.angle);
  const forward = cart.vx * hx + cart.vy * hy;
  const lateralX = cart.vx - hx * forward, lateralY = cart.vy - hy * forward;
  const grip = Math.exp(-5.2 * dt);
  cart.vx = hx * forward + lateralX * grip;
  cart.vy = hy * forward + lateralY * grip;
  const speed = Math.hypot(cart.vx, cart.vy);
  if (speed > topSpeed) { cart.vx *= topSpeed / speed; cart.vy *= topSpeed / speed; }

  cart.x += cart.vx * dt;
  cart.y += cart.vy * dt;
  slideAgainstWorld(state, cart, 30);
  cart.speed = Math.hypot(cart.vx, cart.vy);
  cart.wheelSpin += (cart.speed * dt) / 17;
  cart.bellCooldown = Math.max(0, cart.bellCooldown - dt);

  p.x = cart.x; p.y = cart.y;
  p.facing = Math.cos(cart.angle) >= 0 ? 1 : -1;
  p.moving = cart.speed > 30;
  p.speedNow = cart.speed;
  p.stamina = Math.min(1, p.stamina + dt * 0.16); // pedalling rests the legs a little
  return cart.speed;
}

export function drawPedalCart(g, cart, riderAboard, carrying, time) {
  const { x, y } = cart;
  g.fillStyle = 'rgba(40,60,35,0.32)';
  g.beginPath(); g.ellipse(x, y + 14, 58, 15, 0, 0, Math.PI * 2); g.fill();
  if (!riderAboard) {
    // A soft prompt ring when parked, so the vehicle reads as usable.
    g.strokeStyle = `rgba(255,214,110,${0.55 + Math.sin(time * 3) * 0.25})`;
    g.lineWidth = 3.6;
    g.beginPath(); g.ellipse(x, y + 14, 66, 18, 0, 0, Math.PI * 2); g.stroke();
  }
  g.save(); g.translate(x, y);
  const flip = Math.cos(cart.angle) >= 0 ? 1 : -1;
  g.scale(flip, 1);
  const lean = clampValue((cart.vx * Math.sin(cart.angle) - cart.vy * Math.cos(cart.angle)) * 0.0006, -0.09, 0.09) * flip;
  g.rotate(lean);
  // Wheels: big rear, smaller front, spokes turning with travel.
  const drawWheel = (wx, wy, r) => {
    g.strokeStyle = '#3d3230'; g.lineWidth = 7;
    g.beginPath(); g.arc(wx, wy, r, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#c9b18c'; g.lineWidth = 3.4;
    for (let i = 0; i < 4; i++) {
      const a = cart.wheelSpin + (i * Math.PI) / 2;
      g.beginPath();
      g.moveTo(wx - Math.cos(a) * r, wy - Math.sin(a) * r);
      g.lineTo(wx + Math.cos(a) * r, wy + Math.sin(a) * r);
      g.stroke();
    }
    g.fillStyle = '#d9a441';
    g.beginPath(); g.arc(wx, wy, 5, 0, Math.PI * 2); g.fill();
  };
  drawWheel(-36, -2, 24);
  drawWheel(42, 2, 18);
  // Frame and cargo bed.
  g.strokeStyle = '#b5524a'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-36, -4); g.lineTo(-6, -34); g.lineTo(38, -30); g.lineTo(42, 0); g.stroke();
  g.beginPath(); g.moveTo(-6, -34); g.lineTo(-2, -4); g.stroke();
  g.fillStyle = '#8a6a42'; g.fillRect(-64, -52, 52, 34); // cargo crate
  g.strokeStyle = '#6e5233'; g.lineWidth = 4; g.strokeRect(-64, -52, 52, 34);
  g.beginPath(); g.moveTo(-64, -52); g.lineTo(-12, -18); g.moveTo(-12, -52); g.lineTo(-64, -18); g.stroke();
  if (carrying) {
    g.fillStyle = '#c9a86a'; g.fillRect(-58, -80, 40, 30);
    g.strokeStyle = '#8a6a42'; g.lineWidth = 3.4; g.strokeRect(-58, -80, 40, 30);
    g.beginPath(); g.moveTo(-38, -80); g.lineTo(-38, -50); g.stroke();
  }
  // Striped canopy over the saddle.
  g.strokeStyle = '#6e5233'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(-26, -36); g.lineTo(-26, -122); g.moveTo(30, -34); g.lineTo(30, -122); g.stroke();
  for (let i = 0; i < 5; i++) {
    g.fillStyle = i % 2 === 0 ? '#c94f6d' : '#fdf6e9';
    g.beginPath();
    g.moveTo(-40 + i * 17, -120);
    g.quadraticCurveTo(-31 + i * 17, -142, -23 + i * 17, -120);
    g.lineTo(-23 + i * 17, -114); g.lineTo(-40 + i * 17, -114);
    g.closePath(); g.fill();
  }
  // Saddle, handlebar, brass bell and a front lantern.
  g.fillStyle = '#5a3d2b'; g.fillRect(-18, -46, 26, 8);
  g.strokeStyle = '#3d4a55'; g.lineWidth = 5.4;
  g.beginPath(); g.moveTo(38, -30); g.lineTo(44, -58); g.stroke();
  g.beginPath(); g.moveTo(32, -60); g.quadraticCurveTo(46, -68, 56, -58); g.stroke();
  g.fillStyle = '#e8b84b';
  g.beginPath(); g.arc(40, -63, 7, Math.PI, 0); g.fill();
  g.fillStyle = '#ffe9a8'; g.fillRect(50, -48, 13, 16);
  g.strokeStyle = '#3d4a55'; g.lineWidth = 3; g.strokeRect(50, -48, 13, 16);
  if (riderAboard) {
    // Wren pedalling: legs circling, scarf streaming.
    const pedal = cart.wheelSpin * 1.6;
    g.strokeStyle = '#4a3b5c'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(-4, -52); g.lineTo(-2 + Math.cos(pedal) * 15, -22 + Math.sin(pedal) * 11); g.stroke();
    g.beginPath(); g.moveTo(-4, -52); g.lineTo(-2 - Math.cos(pedal) * 15, -22 - Math.sin(pedal) * 11); g.stroke();
    g.fillStyle = '#1f7a7d';
    g.beginPath(); g.moveTo(-18, -92); g.lineTo(12, -92); g.lineTo(14, -48); g.lineTo(-16, -48); g.closePath(); g.fill();
    g.strokeStyle = '#1a686b'; g.lineWidth = 8.4;
    g.beginPath(); g.moveTo(8, -86); g.lineTo(40, -60); g.stroke();
    g.fillStyle = '#f2c49b';
    g.beginPath(); g.arc(2, -106, 13.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a3a26';
    g.beginPath(); g.arc(-10, -113, 7.4, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(1, -112, 13.8, Math.PI * 0.95, Math.PI * 2.02); g.fill();
    g.fillStyle = '#c94f6d';
    g.beginPath(); g.ellipse(3, -117, 15, 7.4, -0.08, Math.PI, Math.PI * 2); g.fill();
    g.fillRect(9, -119, 16, 5);
    const stream = Math.min(38, cart.speed * 0.09) + Math.sin(time * 6) * 3;
    g.fillStyle = '#e4572e';
    g.beginPath();
    g.moveTo(-6, -96); g.lineTo(12, -96); g.lineTo(10, -87); g.lineTo(-8, -87); g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(-8, -92);
    g.quadraticCurveTo(-8 - stream, -90, -12 - stream, -78);
    g.lineTo(-4 - stream * 0.7, -76);
    g.quadraticCurveTo(-6, -84, -2, -85);
    g.closePath(); g.fill();
  }
  g.restore();
}
