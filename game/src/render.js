// render.js — painting the vale each frame: sky and far hills beyond the
// north edge, the pre-painted ground, gold route dots along the lanes, every
// tree/house/landmark/villager sorted by depth, drifting cloud shadows,
// birds, the objective beacon, and the warm light of the day cycle.

import { WORLD, LANDMARKS, BRIDGES, clampValue, lerpValue, makeSeededRandom, riverCentreX } from './world-data.js';
import { LANDMARK_DRAWERS, MARKET_STALLS, drawMarketStall } from './landmarks.js';
import { drawValeTree, drawVillageHouse, drawValeRock, drawLaneLamp, drawFishingBoat, drawCompassToken } from './props.js';
import { drawCourierWren } from './player.js';
import { drawPedalCart } from './cart.js';
import { drawVillager } from './npcs.js';
import { currentObjective } from './quests.js';
import { visibleWorldRect } from './camera.js';

// Day cycle: dayT 0..1 across a four-minute day. Returns light colours.
export function daylightAt(dayT) {
  // Keyframes: dawn, morning, noon, golden, dusk, (wrap to dawn).
  const stops = [
    { t: 0.0, sky: [255, 190, 150], tint: 'rgba(255,170,110,', alpha: 0.16, dusk: 0.55 },
    { t: 0.18, sky: [168, 216, 240], tint: 'rgba(255,240,200,', alpha: 0.05, dusk: 0.08 },
    { t: 0.45, sky: [140, 205, 242], tint: 'rgba(255,252,230,', alpha: 0.0, dusk: 0 },
    { t: 0.72, sky: [250, 205, 150], tint: 'rgba(255,180,100,', alpha: 0.13, dusk: 0.35 },
    { t: 0.88, sky: [120, 130, 180], tint: 'rgba(70,80,140,', alpha: 0.20, dusk: 0.85 },
    { t: 1.0, sky: [255, 190, 150], tint: 'rgba(255,170,110,', alpha: 0.16, dusk: 0.55 },
  ];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i + 1 < stops.length; i++) {
    if (dayT >= stops[i].t && dayT <= stops[i + 1].t) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const f = (dayT - a.t) / Math.max(0.0001, b.t - a.t);
  const sky = a.sky.map((v, i) => Math.round(lerpValue(v, b.sky[i], f)));
  return {
    skyTop: `rgb(${sky[0] - 34},${sky[1] - 26},${sky[2] - 6})`,
    skyBottom: `rgb(${sky[0]},${sky[1]},${sky[2]})`,
    tint: `${f < 0.5 ? a.tint : b.tint}${lerpValue(a.alpha, b.alpha, f).toFixed(3)})`,
    dusk: lerpValue(a.dusk, b.dusk, f),
  };
}

export function spawnParticles(state, x, y, kind, count) {
  const rand = Math.random;
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const speed = kind === 'confetti' ? 60 + rand() * 190 : 24 + rand() * 80;
    state.particles.push({
      x, y, kind,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - (kind === 'confetti' ? 190 : 60),
      life: 0, maxLife: kind === 'dust' ? 0.7 : 1.15 + rand() * 0.5,
      size: kind === 'confetti' ? 5 + rand() * 6 : 3 + rand() * 5,
      colour: ['#e4572e', '#e8b84b', '#5d9e52', '#5b7fb8', '#c94f6d'][Math.floor(rand() * 5)],
      spin: rand() * 9,
    });
  }
}

export function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.life += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += (pt.kind === 'confetti' ? 330 : pt.kind === 'sparkle' ? -40 : 26) * dt;
    pt.vx *= Math.exp(-1.6 * dt);
  }
  state.particles = state.particles.filter((pt) => pt.life < pt.maxLife);
}

function drawParticles(g, state) {
  for (const pt of state.particles) {
    const fade = 1 - pt.life / pt.maxLife;
    if (pt.kind === 'dust') {
      g.fillStyle = `rgba(216,192,150,${0.34 * fade})`;
      g.beginPath(); g.arc(pt.x, pt.y, pt.size * (1.6 - fade * 0.6), 0, Math.PI * 2); g.fill();
    } else if (pt.kind === 'sparkle') {
      g.fillStyle = `rgba(255,220,130,${fade})`;
      g.save(); g.translate(pt.x, pt.y); g.rotate(pt.spin + state.time * 3);
      g.fillRect(-pt.size, -1.8, pt.size * 2, 3.6);
      g.fillRect(-1.8, -pt.size, 3.6, pt.size * 2);
      g.restore();
    } else {
      g.save(); g.translate(pt.x, pt.y); g.rotate(pt.spin + state.time * 5);
      g.globalAlpha = fade;
      g.fillStyle = pt.colour;
      g.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
      g.restore(); g.globalAlpha = 1;
    }
  }
}

// Far hills and landmark silhouettes beyond the north edge of the vale, so
// looking north always ends in a horizon, never a void.
function drawNorthernHorizon(g, state, rect) {
  if (rect.top > 60) return;
  const rand = makeSeededRandom(4242);
  g.fillStyle = 'rgba(96,130,140,0.55)';
  g.beginPath();
  g.moveTo(rect.left - 80, 30);
  for (let x = rect.left - 80; x <= rect.right + 80; x += 160) {
    const peak = -150 - Math.abs(Math.sin(x * 0.0016 + 2)) * 190 - rand() * 40;
    g.lineTo(x + 80, peak);
    g.lineTo(x + 160, -60 - rand() * 50);
  }
  g.lineTo(rect.right + 80, 30);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(70,105,95,0.75)';
  g.beginPath();
  g.moveTo(rect.left - 80, 46);
  for (let x = rect.left - 80; x <= rect.right + 80; x += 220) {
    g.quadraticCurveTo(x + 110, -120 - rand() * 70, x + 220, -26 - rand() * 36);
  }
  g.lineTo(rect.right + 80, 46);
  g.closePath(); g.fill();
  // Pine silhouettes along the ridge.
  g.fillStyle = 'rgba(46,80,66,0.9)';
  for (let x = rect.left; x < rect.right; x += 54) {
    const baseY = -18 - Math.abs(Math.sin(x * 0.004)) * 44;
    const h = 44 + ((x * 37) % 30);
    g.beginPath();
    g.moveTo(x - 15, baseY); g.lineTo(x, baseY - h); g.lineTo(x + 15, baseY);
    g.closePath(); g.fill();
  }
}

function drawRouteDotsOnGround(g, state) {
  if (!state.route || state.route.length < 2) return;
  // Gold chevrons marching along the route toward the objective.
  let travelled = 0;
  const spacing = 150;
  const phase = (state.time * 90) % spacing;
  for (let i = 0; i + 1 < state.route.length; i++) {
    const a = state.route[i], b = state.route[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.y - a.y);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    for (let d = spacing - ((travelled + phase) % spacing); d < segLen; d += spacing) {
      const t = d / segLen;
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      if (Math.hypot(x - state.player.x, y - state.player.y) < 86) continue;
      g.save(); g.translate(x, y); g.rotate(angle);
      g.fillStyle = 'rgba(255,196,64,0.88)';
      g.strokeStyle = 'rgba(120,85,25,0.65)'; g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(17, 0); g.lineTo(-9, -13); g.lineTo(-2, 0); g.lineTo(-9, 13);
      g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    travelled += segLen;
  }
}

function drawObjectiveBeacon(g, state) {
  const objective = currentObjective(state.quests);
  if (!objective) return;
  const { x, y } = objective;
  const pulse = 1 + Math.sin(state.time * 3.4) * 0.12;
  // Light pillar so the goal pulls the eye from across the vale.
  const grad = g.createLinearGradient(x, y - 330, x, y);
  grad.addColorStop(0, 'rgba(255,214,110,0)');
  grad.addColorStop(1, 'rgba(255,214,110,0.34)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x - 15, y); g.lineTo(x - 44, y - 330); g.lineTo(x + 44, y - 330); g.lineTo(x + 15, y);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,196,64,0.95)'; g.lineWidth = 5;
  g.beginPath(); g.ellipse(x, y + 10, 74 * pulse, 25 * pulse, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,240,200,0.8)'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(x, y + 10, 52 * pulse, 17 * pulse, 0, 0, Math.PI * 2); g.stroke();
  // Bouncing parcel marker.
  const bobY = y - 168 + Math.sin(state.time * 3.4) * 11;
  g.fillStyle = '#c9a86a'; g.fillRect(x - 27, bobY - 22, 54, 44);
  g.strokeStyle = '#8a6a42'; g.lineWidth = 4; g.strokeRect(x - 27, bobY - 22, 54, 44);
  g.beginPath(); g.moveTo(x, bobY - 22); g.lineTo(x, bobY + 22);
  g.moveTo(x - 27, bobY); g.lineTo(x + 27, bobY); g.stroke();
  g.fillStyle = '#c94f6d';
  g.beginPath(); g.arc(x, bobY - 22, 8, 0, Math.PI * 2); g.fill();
}

const LANDMARK_LABEL_LIFT = {
  lighthouse: 356, windmill: 352, observatory: 262, market: 196,
  mill: 238, stones: 238, harbour: 332,
};

function drawLandmarkLabels(g, state, rect) {
  g.font = '700 21px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const place of LANDMARKS) {
    if (place.x < rect.left + 530 || place.x > rect.right - 530) continue;
    if (place.y < rect.top - 420 || place.y > rect.bottom + 80) continue;
    const label = place.name + (state.quests.stamps.has(place.id) ? ' ✓' : '');
    const tw = g.measureText(label).width;
    const x = place.x, y = place.y - LANDMARK_LABEL_LIFT[place.id];
    g.fillStyle = 'rgba(253,248,236,0.88)';
    g.strokeStyle = 'rgba(110,82,51,0.55)'; g.lineWidth = 2.2;
    g.beginPath(); g.roundRect(x - tw / 2 - 13, y - 16, tw + 26, 32, 15); g.fill(); g.stroke();
    g.fillStyle = place.tint;
    g.beginPath(); g.arc(x - tw / 2 - 1, y, 5.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#43331f';
    g.fillText(label, x + 7, y + 1);
  }
}

function drawCloudShadowsAndBirds(g, state, rect) {
  // Drifting cloud shadows soften the light as they cross.
  for (const cloud of state.clouds) {
    if (cloud.x < rect.left - 420 || cloud.x > rect.right + 420) continue;
    if (cloud.y < rect.top - 260 || cloud.y > rect.bottom + 260) continue;
    const grad = g.createRadialGradient(cloud.x, cloud.y, 20, cloud.x, cloud.y, cloud.r);
    grad.addColorStop(0, 'rgba(50,70,60,0.17)');
    grad.addColorStop(1, 'rgba(50,70,60,0)');
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(cloud.x, cloud.y, cloud.r, cloud.r * 0.52, 0, 0, Math.PI * 2); g.fill();
  }
  // Gulls wheeling over the vale.
  g.strokeStyle = 'rgba(60,75,85,0.85)'; g.lineWidth = 3.6; g.lineCap = 'round';
  for (const bird of state.birds) {
    if (bird.x < rect.left - 120 || bird.x > rect.right + 120) continue;
    const flap = Math.sin(state.time * 7 + bird.phase) * 8;
    const s = bird.size;
    g.beginPath();
    g.moveTo(bird.x - s, bird.y + flap);
    g.quadraticCurveTo(bird.x - s * 0.4, bird.y - 5, bird.x, bird.y);
    g.quadraticCurveTo(bird.x + s * 0.4, bird.y - 5, bird.x + s, bird.y + flap);
    g.stroke();
  }
}

export function renderValeScene(g, state, viewW, viewH) {
  const cam = state.camera;
  const light = daylightAt(state.dayT);
  state.dusk = light.dusk;
  // Sky behind everything (visible past the vale's north and west edges).
  const skyGrad = g.createLinearGradient(0, 0, 0, viewH);
  skyGrad.addColorStop(0, light.skyTop);
  skyGrad.addColorStop(0.55, light.skyBottom);
  skyGrad.addColorStop(1, '#7fb8a4');
  g.fillStyle = skyGrad;
  g.fillRect(0, 0, viewW, viewH);
  // Low sun disc in the north-west sky.
  const sunX = viewW * 0.16 - (cam.x - WORLD.width / 2) * 0.02;
  const sunY = 92 + light.dusk * 60;
  const sunGlow = g.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  sunGlow.addColorStop(0, 'rgba(255,246,205,0.95)');
  sunGlow.addColorStop(0.24, 'rgba(255,230,160,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,230,160,0)');
  g.fillStyle = sunGlow;
  g.beginPath(); g.arc(sunX, sunY, 130, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff3c8';
  g.beginPath(); g.arc(sunX, sunY, 27, 0, Math.PI * 2); g.fill();

  g.save();
  g.translate(viewW / 2, viewH / 2);
  g.scale(cam.zoom, cam.zoom);
  g.translate(-cam.x, -cam.y);
  const rect = visibleWorldRect(cam, viewW, viewH, 340);

  drawNorthernHorizon(g, state, rect);
  // Beyond the vale's edges: meadow runs on east and south, sea to the west.
  g.fillStyle = '#87b765';
  g.fillRect(rect.left, 24, rect.right - rect.left, rect.bottom - 24);
  if (rect.left < 0) {
    const seaGrad = g.createLinearGradient(rect.left, 0, 60, 0);
    seaGrad.addColorStop(0, '#22749e');
    seaGrad.addColorStop(1, '#2b84b0');
    g.fillStyle = seaGrad;
    g.fillRect(rect.left, 24, -rect.left + 8, rect.bottom - 24);
  }
  // The painted ground, sliced from the pre-render.
  g.drawImage(state.groundCanvas, 0, 0, WORLD.width, WORLD.height);
  drawRouteDotsOnGround(g, state);
  if (state.waypoint) {
    const { x, y } = state.waypoint;
    const bob = Math.sin(state.time * 3.6) * 6;
    g.strokeStyle = 'rgba(91,127,184,0.9)'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(x, y + 6, 34, 12, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#5b7fb8';
    g.beginPath(); g.arc(x, y - 34 + bob, 17, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(x - 12, y - 24 + bob); g.lineTo(x + 12, y - 24 + bob); g.lineTo(x, y + 2 + bob); g.closePath(); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(x, y - 34 + bob, 7, 0, Math.PI * 2); g.fill();
  }
  drawObjectiveBeacon(g, state);
  for (const token of state.tokens) {
    if (token.taken) continue;
    if (token.x < rect.left || token.x > rect.right || token.y < rect.top || token.y > rect.bottom) continue;
    drawCompassToken(g, token, state.time);
  }

  // Depth-sorted entities: whatever stands lower on screen draws last.
  const entities = [];
  const inView = (x, y, pad) => x > rect.left - pad && x < rect.right + pad && y > rect.top - pad && y < rect.bottom + pad;
  for (const tree of state.props.trees) if (inView(tree.x, tree.y, 90)) entities.push({ y: tree.y, draw: () => drawValeTree(g, tree, state.time) });
  for (const house of state.props.houses) if (inView(house.x, house.y, 130)) entities.push({ y: house.y + 26, draw: () => drawVillageHouse(g, house, state.time) });
  for (const rock of state.props.rocks) if (inView(rock.x, rock.y, 70)) entities.push({ y: rock.y, draw: () => drawValeRock(g, rock) });
  for (const lamp of state.props.lamps) if (inView(lamp.x, lamp.y, 90)) entities.push({ y: lamp.y, draw: () => drawLaneLamp(g, lamp, light.dusk) });
  for (const boat of state.props.boats) if (inView(boat.x, boat.y, 130)) entities.push({ y: boat.y, draw: () => drawFishingBoat(g, boat, state.time) });
  for (const stall of MARKET_STALLS) {
    const sx = 1060 + stall.dx, sy = 1260 + stall.dy;
    if (inView(sx, sy, 130)) entities.push({ y: sy + 8, draw: () => drawMarketStall(g, sx, sy, stall.awning) });
  }
  for (const place of LANDMARKS) {
    if (inView(place.x, place.y, 430)) {
      entities.push({ y: place.y + 14, draw: () => LANDMARK_DRAWERS[place.id](g, place.x, place.y, state.time, light.dusk) });
    }
  }
  for (const v of state.villagers) if (inView(v.x, v.y, 90)) entities.push({ y: v.y, draw: () => drawVillager(g, v, state.time) });
  entities.push({
    y: state.cart.y + 6,
    draw: () => drawPedalCart(g, state.cart, state.player.inCart, state.player.carrying, state.time),
  });
  if (!state.player.inCart) {
    entities.push({ y: state.player.y, draw: () => drawCourierWren(g, state.player, state.time) });
  }
  entities.sort((a, b) => a.y - b.y);
  for (const entity of entities) entity.draw();

  // Bridge front rails pass in front of travellers crossing.
  for (const bridge of BRIDGES) {
    if (!inView(riverCentreX(bridge.y), bridge.y, 340)) continue;
    const cx = riverCentreX(bridge.y);
    g.strokeStyle = '#7d5f38'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx - 168, bridge.y + 34); g.lineTo(cx + 168, bridge.y + 34); g.stroke();
    g.lineWidth = 6;
    for (let px = cx - 160; px <= cx + 160; px += 46) {
      g.beginPath(); g.moveTo(px, bridge.y + 34); g.lineTo(px, bridge.y + 58); g.stroke();
    }
  }

  drawCloudShadowsAndBirds(g, state, rect);
  drawDuskFireflies(g, state, rect);
  drawParticles(g, state);
  drawLandmarkLabels(g, state, rect);
  g.restore();

  // Day-cycle light wash and a soft vignette to seat the scene.
  if (light.tint) { g.fillStyle = light.tint; g.fillRect(0, 0, viewW, viewH); }
  const vignette = g.createRadialGradient(viewW / 2, viewH / 2, viewH * 0.42, viewW / 2, viewH / 2, viewH * 0.98);
  vignette.addColorStop(0, 'rgba(30,40,35,0)');
  vignette.addColorStop(1, 'rgba(30,40,35,0.20)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, viewW, viewH);
}

// Fireflies rise over the marsh and meadow as the light fades — a small
// reward for crossing the vale at dusk instead of waiting for morning.
export function drawDuskFireflies(g, state, rect) {
  if (state.dusk < 0.18) return;
  const alpha = Math.min(1, (state.dusk - 0.18) * 2.2);
  const rand = makeSeededRandom(90210);
  for (let i = 0; i < 90; i++) {
    const baseX = 500 + rand() * 2900;
    const baseY = 700 + rand() * 1600;
    if (baseX < rect.left || baseX > rect.right || baseY < rect.top || baseY > rect.bottom) continue;
    const phase = rand() * Math.PI * 2;
    const x = baseX + Math.sin(state.time * 0.7 + phase) * 34;
    const y = baseY + Math.cos(state.time * 0.9 + phase * 1.7) * 20 - 26;
    const blink = 0.35 + 0.65 * Math.max(0, Math.sin(state.time * 2.1 + phase * 3));
    const glow = g.createRadialGradient(x, y, 0.5, x, y, 15);
    glow.addColorStop(0, `rgba(255,240,170,${0.85 * alpha * blink})`);
    glow.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = glow;
    g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill();
    g.fillStyle = `rgba(255,250,210,${alpha * blink})`;
    g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill();
  }
}
