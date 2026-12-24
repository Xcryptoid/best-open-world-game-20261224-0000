// npcs.js — the villagers of Saltmere: they stroll the lanes between places,
// pause to chat in pairs, wave when Wren passes, and make the vale feel lived
// in rather than staged.

import { ROADS, VILLAGER_NAMES, VILLAGER_COATS, makeSeededRandom } from './world-data.js';

const GREETINGS = ['Morning, Wren!', 'Fine day for it!', 'Mind the marsh!', 'Lovely cart!', 'Parcel for me?', 'Heron Bridge is quickest!', 'Watch the ford, dear.'];

function randomRoadPoint(rand) {
  const road = ROADS[Math.floor(rand() * ROADS.length)];
  const seg = Math.floor(rand() * (road.length - 1));
  const t = rand();
  return {
    x: road[seg][0] + (road[seg + 1][0] - road[seg][0]) * t,
    y: road[seg][1] + (road[seg + 1][1] - road[seg][1]) * t,
  };
}

export function createVillagers(seed) {
  const rand = makeSeededRandom(seed ^ 0xbeef);
  return VILLAGER_NAMES.map((name, i) => {
    const spot = randomRoadPoint(rand);
    return {
      name,
      x: spot.x, y: spot.y,
      targetX: spot.x, targetY: spot.y,
      coat: VILLAGER_COATS[i % VILLAGER_COATS.length],
      skin: ['#f2c49b', '#c98a5e', '#8a5a3d', '#f6d7b8'][i % 4],
      hat: i % 3,
      speed: 62 + rand() * 42,
      pauseFor: rand() * 3,
      walkPhase: rand() * 6,
      facing: 1, moving: false,
      greeting: '', greetingFor: 0, greetedCooldown: rand() * 8,
      rand,
    };
  });
}

export function updateVillagers(state, dt) {
  for (const v of state.villagers) {
    v.greetingFor = Math.max(0, v.greetingFor - dt);
    v.greetedCooldown = Math.max(0, v.greetedCooldown - dt);
    const nearWren = Math.hypot(state.player.x - v.x, state.player.y - v.y) < 150;
    if (nearWren && v.greetedCooldown === 0) {
      v.greeting = GREETINGS[Math.floor(v.rand() * GREETINGS.length)];
      v.greetingFor = 2.6;
      v.greetedCooldown = 14 + v.rand() * 10;
      v.facing = state.player.x >= v.x ? 1 : -1;
    }
    if (v.pauseFor > 0) {
      v.pauseFor -= dt;
      v.moving = false;
      continue;
    }
    const dx = v.targetX - v.x, dy = v.targetY - v.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 26) {
      const next = randomRoadPoint(v.rand);
      v.targetX = next.x; v.targetY = next.y;
      v.pauseFor = 1 + v.rand() * 4;
      v.moving = false;
      continue;
    }
    v.x += (dx / dist) * v.speed * dt;
    v.y += (dy / dist) * v.speed * dt;
    v.facing = dx >= 0 ? 1 : -1;
    v.moving = true;
    v.walkPhase += dt * v.speed * 0.055;
  }
}

export function drawVillager(g, v, time) {
  const bob = v.moving ? Math.abs(Math.sin(v.walkPhase)) * 4 : Math.sin(time * 1.8 + v.x) * 1.2;
  g.fillStyle = 'rgba(40,60,35,0.28)';
  g.beginPath(); g.ellipse(v.x, v.y + 7, 20, 7, 0, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(v.x, v.y - bob); g.scale(v.facing, 1);
  const legSwing = v.moving ? Math.sin(v.walkPhase) * 10 : 0;
  g.strokeStyle = '#55483e'; g.lineWidth = 8.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -24); g.lineTo(legSwing, -2); g.stroke();
  g.beginPath(); g.moveTo(0, -24); g.lineTo(-legSwing, -2); g.stroke();
  g.fillStyle = v.coat;
  g.beginPath();
  g.moveTo(-13, -58); g.lineTo(13, -58); g.lineTo(16, -20); g.lineTo(-16, -20);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.13)';
  g.beginPath(); g.moveTo(3, -58); g.lineTo(13, -58); g.lineTo(16, -20); g.lineTo(4, -20); g.closePath(); g.fill();
  const armSwing = v.moving ? Math.sin(v.walkPhase) * 8 : 0;
  g.strokeStyle = v.coat; g.lineWidth = 8;
  g.beginPath(); g.moveTo(9, -52); g.lineTo(14 + armSwing * 0.5, -30); g.stroke();
  g.beginPath(); g.moveTo(-9, -52); g.lineTo(-14 - armSwing * 0.5, -30); g.stroke();
  g.fillStyle = v.skin;
  g.beginPath(); g.arc(0, -70, 12.4, 0, Math.PI * 2); g.fill();
  if (v.hat === 0) { // straw boater
    g.fillStyle = '#e3c46a';
    g.beginPath(); g.ellipse(0, -79, 19, 6, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(-10, -90, 20, 11);
    g.fillStyle = '#c94f6d'; g.fillRect(-10, -82, 20, 4.4);
  } else if (v.hat === 1) { // headscarf
    g.fillStyle = '#fdf6e9';
    g.beginPath(); g.arc(0, -73, 13.4, Math.PI * 0.9, Math.PI * 2.05); g.fill();
    g.beginPath(); g.moveTo(-12, -70); g.lineTo(-16, -48); g.lineTo(-6, -52); g.closePath(); g.fill();
  } else { // flat cap
    g.fillStyle = '#6e5233';
    g.beginPath(); g.ellipse(1, -81, 14, 7, -0.06, Math.PI, Math.PI * 2); g.fill();
    g.fillRect(7, -83, 15, 4.6);
  }
  g.fillStyle = '#3a2a20';
  g.beginPath(); g.arc(7, -70, 2.1, 0, Math.PI * 2); g.fill();
  g.restore();
  if (v.greetingFor > 0) {
    // Speech bubble with the greeting.
    g.font = '600 19px Georgia, serif';
    const w = g.measureText(v.greeting).width + 26;
    const bx = v.x - w / 2, by = v.y - 138;
    g.fillStyle = 'rgba(253,248,236,0.95)';
    g.strokeStyle = 'rgba(110,82,51,0.6)'; g.lineWidth = 2.4;
    g.beginPath(); g.roundRect(bx, by, w, 34, 12); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(v.x - 7, by + 33); g.lineTo(v.x + 7, by + 33); g.lineTo(v.x, by + 46); g.closePath();
    g.fillStyle = 'rgba(253,248,236,0.95)'; g.fill();
    g.fillStyle = '#4a3a28'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(v.greeting, v.x, by + 18);
  }
}
