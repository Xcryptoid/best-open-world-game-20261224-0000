// shots.js — deterministic screenshot setups (?shot=cover|map|quest|cart).
// Each arranges a real, playable moment of the game — same world, same code,
// just Wren placed mid-delivery with the light at a chosen hour — so the
// entry's screenshots are honest renders of the game itself.

import { landmarkById } from './world-data.js';
import { spawnParticles } from './render.js';

function placeCourier(state, x, y, facing) {
  state.player.x = x; state.player.y = y;
  state.player.dryX = x; state.player.dryY = y;
  state.player.vx = 0; state.player.vy = 0;
  state.player.facing = facing || 1;
  state.player.walkPhase = 2.1;
  state.player.moving = true;
}

function frameCamera(state, x, y, zoom) {
  state.camera.x = x; state.camera.y = y;
  state.camera.zoom = zoom; state.camera.targetZoom = zoom;
}

function setDelivery(state, stage, phase, coins, stamps) {
  state.quests.stage = stage;
  state.quests.phase = phase;
  state.quests.coins = coins;
  state.quests.deliveriesDone = stage;
  state.quests.legSeconds = 24;
  state.quests.stamps = new Set(stamps);
  state.player.carrying = phase === 'deliver';
}

export function applyShotMode(state, shot) {
  state.mode = 'play';
  state.showMap = false;
  state.toast = null;
  if (shot === 'cover') {
    // Morning on the coast road: village below, windmill right, lighthouse
    // ahead, parcel aboard, cart waiting beside Wren.
    state.time = 14.0; state.dayT = 0.20;
    setDelivery(state, 0, 'deliver', 85, ['market']);
    state.quests.tokensFound = 3;
    placeCourier(state, 980, 1020, -1);
    state.cart.x = 1252; state.cart.y = 1218; state.cart.angle = 0.18;
    state.cart.dryX = state.cart.x; state.cart.dryY = state.cart.y;
    frameCamera(state, 960, 700, 0.52);
    // Villagers on the lane greet the courier.
    const spots = [[818, 1172, 'Morning, Wren!'], [1152, 946, 'Fine day for it!'], [1010, 1210, '']];
    spots.forEach(([x, y, greeting], i) => {
      const v = state.villagers[i];
      v.x = x; v.y = y; v.targetX = x; v.targetY = y; v.pauseFor = 99;
      v.greeting = greeting; v.greetingFor = greeting ? 99 : 0;
      v.facing = x < state.player.x ? 1 : -1;
    });
  } else if (shot === 'map') {
    // The full vale map mid-route: Reed Ford ahead, tidemill beyond.
    state.time = 30.0; state.dayT = 0.34;
    setDelivery(state, 2, 'deliver', 210, ['market', 'lighthouse', 'harbour', 'windmill']);
    state.quests.tokensFound = 7;
    placeCourier(state, 1510, 1196, 1);
    state.cart.x = 1420; state.cart.y = 1236; state.cart.angle = 0.15;
    frameCamera(state, 1700, 1120, 0.6);
    state.showMap = true;
  } else if (shot === 'quest') {
    // The lamp-oil delivery lands at Gullspire: toast, confetti, next job.
    state.time = 8.0; state.dayT = 0.16;
    setDelivery(state, 1, 'pickup', 157, ['market', 'lighthouse']);
    state.quests.tokensFound = 4;
    const light = landmarkById('lighthouse');
    placeCourier(state, light.x + 118, light.y + 66, -1);
    state.player.moving = false;
    state.cart.x = light.x + 196; state.cart.y = light.y + 104; state.cart.angle = 2.6;
    frameCamera(state, light.x + 220, light.y - 50, 0.74);
    state.toast = {
      title: 'Delivered! +72 coins',
      sub: 'Lamp oil at Gullspire Lighthouse · swift bonus +32',
      since: state.time - 0.6, until: state.time + 99,
    };
    spawnParticles(state, light.x + 90, light.y - 30, 'confetti', 70);
    spawnParticles(state, light.x + 90, light.y - 30, 'sparkle', 18);
    for (const pt of state.particles) {
      pt.life = 0.3;
      pt.x += (Math.random() - 0.5) * 190;
      pt.y += (Math.random() - 0.5) * 130;
    }
  } else if (shot === 'cart') {
    // Golden hour on Ferryfoot Bridge, pedalling west toward the harbour
    // with the tide charts aboard.
    state.time = 52.0; state.dayT = 0.735;
    setDelivery(state, 1, 'deliver', 190, ['market', 'lighthouse', 'windmill']);
    state.quests.tokensFound = 6;
    state.player.inCart = true;
    state.cart.x = 1846; state.cart.y = 1690; state.cart.angle = Math.PI;
    state.cart.vx = -330; state.cart.vy = 0; state.cart.speed = 330;
    state.cart.wheelSpin = 4.2;
    state.cart.dryX = state.cart.x; state.cart.dryY = state.cart.y;
    placeCourier(state, state.cart.x, state.cart.y, -1);
    state.player.speedNow = 330;
    frameCamera(state, 1850, 1660, 0.80);
    spawnParticles(state, state.cart.x + 70, state.cart.y + 16, 'dust', 12);
    for (const pt of state.particles) pt.life = 0.25;
  }
  return shot;
}
