// player.js — Wren the courier: on-foot movement with weight (acceleration,
// stamina sprint, terrain drag), soft collision sliding, and her drawing:
// teal coat, rust scarf, flat cap and the parcel satchel that fills when a
// delivery is aboard.

import { WORLD, clampValue } from './world-data.js';
import { groundSpeedFactor, isDeepWater } from './terrain.js';

export function createCourier() {
  return {
    x: 1060, y: 1400, vx: 0, vy: 0, facing: 1, walkPhase: 0,
    moving: false, speedNow: 0, stamina: 1, inCart: false, carrying: false,
  };
}

// Push a circle out of every collider and out of deep water, axis by axis so
// Wren slides along walls and shorelines instead of sticking.
export function slideAgainstWorld(state, body, radius) {
  body.x = clampValue(body.x, 60, WORLD.width - 60);
  body.y = clampValue(body.y, 70, WORLD.height - 50);
  for (const c of state.colliders) {
    const dx = body.x - c.x, dy = body.y - c.y;
    const d2 = dx * dx + dy * dy, min = radius + c.r;
    if (d2 > 0.01 && d2 < min * min) {
      const d = Math.sqrt(d2);
      body.x = c.x + (dx / d) * min;
      body.y = c.y + (dy / d) * min;
    }
  }
  if (isDeepWater(body.x, body.y)) {
    // Step back toward the last dry spot the caller recorded.
    if (body.dryX !== undefined) { body.x = body.dryX; body.y = body.dryY; }
  } else {
    body.dryX = body.x; body.dryY = body.y;
  }
}

export function updateCourierOnFoot(state, input, dt) {
  const p = state.player;
  const axisX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const axisY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(axisX, axisY) || 1;
  const wantSprint = input.sprint && (axisX || axisY) && p.stamina > 0.02;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - dt * 0.30);
  else p.stamina = Math.min(1, p.stamina + dt * (axisX || axisY ? 0.10 : 0.22));

  const ground = groundSpeedFactor(p.x, p.y, false);
  const topSpeed = 252 * ground * (wantSprint ? 1.55 : 1);
  const accel = 1500 * ground;
  if (axisX || axisY) {
    p.vx += (axisX / len) * accel * dt;
    p.vy += (axisY / len) * accel * dt;
    if (axisX) p.facing = Math.sign(axisX);
  }
  // Friction gives the stop its weight; cap keeps diagonals honest.
  const friction = Math.exp(-6.5 * dt);
  p.vx *= friction; p.vy *= friction;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > topSpeed) { p.vx *= topSpeed / speed; p.vy *= topSpeed / speed; }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  slideAgainstWorld(state, p, 20);
  p.speedNow = Math.hypot(p.vx, p.vy);
  p.moving = p.speedNow > 24;
  if (p.moving) p.walkPhase += dt * p.speedNow * 0.052;
  return wantSprint;
}

export function drawCourierWren(g, p, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 5 : Math.sin(time * 2) * 1.6;
  const x = p.x, y = p.y - bob;
  g.fillStyle = 'rgba(40,60,35,0.32)';
  g.beginPath(); g.ellipse(p.x, p.y + 8, 24, 8, 0, 0, Math.PI * 2); g.fill();
  // Golden ring so Wren reads instantly in a wide shot.
  g.strokeStyle = 'rgba(255,214,110,0.9)'; g.lineWidth = 4;
  g.beginPath(); g.ellipse(p.x, p.y + 8, 30 + Math.sin(time * 3) * 2.4, 11, 0, 0, Math.PI * 2); g.stroke();
  g.save(); g.translate(x, y); g.scale(p.facing, 1);
  const legSwing = p.moving ? Math.sin(p.walkPhase) * 13 : 0;
  // Legs and boots.
  g.strokeStyle = '#4a3b5c'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -26); g.lineTo(legSwing, -2); g.stroke();
  g.beginPath(); g.moveTo(0, -26); g.lineTo(-legSwing, -2); g.stroke();
  g.fillStyle = '#5a3d2b';
  g.fillRect(legSwing - 4, -7, 15, 7); g.fillRect(-legSwing - 4, -7, 15, 7);
  // Teal coat with a swinging hem.
  const hem = p.moving ? Math.sin(p.walkPhase * 2) * 3 : 0;
  g.fillStyle = '#1f7a7d';
  g.beginPath();
  g.moveTo(-15, -64); g.lineTo(15, -64); g.lineTo(19 + hem, -22); g.lineTo(-19 + hem, -22);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath(); g.moveTo(4, -64); g.lineTo(15, -64); g.lineTo(19 + hem, -22); g.lineTo(5, -22); g.closePath(); g.fill();
  g.fillStyle = '#d9a441'; g.fillRect(-16, -40, 32, 6); // belt
  // Satchel, and the parcel riding on her back when carrying.
  g.fillStyle = '#8a5a34'; g.fillRect(-24, -52, 17, 22);
  g.fillStyle = '#a9713f'; g.fillRect(-24, -52, 17, 8);
  if (p.carrying) {
    g.fillStyle = '#c9a86a'; g.fillRect(-21, -88, 30, 26);
    g.strokeStyle = '#8a6a42'; g.lineWidth = 3.4; g.strokeRect(-21, -88, 30, 26);
    g.beginPath(); g.moveTo(-6, -88); g.lineTo(-6, -62); g.moveTo(-21, -75); g.lineTo(9, -75); g.stroke();
  }
  // Arms.
  const armSwing = p.moving ? Math.sin(p.walkPhase) * 10 : 2;
  g.strokeStyle = '#1a686b'; g.lineWidth = 9;
  g.beginPath(); g.moveTo(10, -58); g.lineTo(16 + armSwing * 0.6, -34); g.stroke();
  g.beginPath(); g.moveTo(-10, -58); g.lineTo(-16 - armSwing * 0.6, -34); g.stroke();
  g.fillStyle = '#f2c49b';
  g.beginPath(); g.arc(16 + armSwing * 0.6, -32, 5.6, 0, Math.PI * 2); g.fill();
  // Head, hair bun, flat cap, rust scarf trailing.
  g.fillStyle = '#f2c49b';
  g.beginPath(); g.arc(1, -78, 14, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a3a26';
  g.beginPath(); g.arc(-11, -86, 8, 0, Math.PI * 2); g.fill(); // bun
  g.beginPath(); g.arc(0, -84, 14.5, Math.PI * 0.95, Math.PI * 2.02); g.fill(); // hair
  g.fillStyle = '#c94f6d';
  g.beginPath(); g.ellipse(2, -90, 16, 8, -0.08, Math.PI, Math.PI * 2); g.fill(); // cap
  g.fillRect(8, -92, 17, 5); // brim
  const scarfWave = Math.sin(time * 5 + p.walkPhase) * 4;
  g.fillStyle = '#e4572e';
  g.beginPath();
  g.moveTo(-4, -66); g.lineTo(12, -66); g.lineTo(10, -56); g.lineTo(-6, -56);
  g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(-6, -62);
  g.quadraticCurveTo(-26, -58 + scarfWave, -34, -44 + scarfWave);
  g.lineTo(-24, -40 + scarfWave);
  g.quadraticCurveTo(-16, -50, -4, -52);
  g.closePath(); g.fill();
  g.fillStyle = '#3a2a20';
  g.beginPath(); g.arc(9, -78, 2.4, 0, Math.PI * 2); g.fill(); // eye
  g.restore();
}
