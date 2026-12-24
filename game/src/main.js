// main.js — Saltmere Crossing: wiring the vale together. Builds the seeded
// world, runs the frame loop (move, deliver, discover, drift), routes input
// between title / play / pause / map, and keeps the route line fresh.

import { WORLD, LANDMARKS, makeSeededRandom, clampValue } from './world-data.js';
import { buildGroundCanvas, generateValeProps, generateCompassTokens, terrainAt } from './terrain.js';
import { LANDMARK_COLLIDERS, MARKET_STALLS } from './landmarks.js';
import { createCourier, updateCourierOnFoot } from './player.js';
import { createPedalCart, updatePedalCart, tryToggleCart } from './cart.js';
import { createQuestLog, updateDeliveryChain, updateDiscoveryLog, updateCompassTokens, currentObjective, objectiveText } from './quests.js';
import { createVillagers, updateVillagers } from './npcs.js';
import { createInputState, attachInputListeners, consumePress, clearFrameEdges } from './input.js';
import { createValeCamera, updateValeCamera, screenToWorld } from './camera.js';
import { computeRoadRoute, drawFullValeMap } from './minimap.js';
import { drawHud, drawTitleScreen, drawPauseScreen, drawValeMasterScreen } from './hud.js';
import { renderValeScene, spawnParticles, updateParticles } from './render.js';
import { createValeAudio } from './audio.js';
import { applyShotMode } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const statusLine = document.getElementById('status');
let viewW = 1280, viewH = 800;

function resizeCanvas() {
  const dpr = Math.min(1.6, window.devicePixelRatio || 1);
  viewW = window.innerWidth; viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function buildValeState(worldSeed) {
  const props = generateValeProps(worldSeed);
  const colliders = props.colliders.slice();
  for (const c of LANDMARK_COLLIDERS) {
    const place = LANDMARKS.find((l) => l.id === c.id);
    colliders.push({ x: place.x + c.dx, y: place.y + c.dy, r: c.r });
  }
  for (const stall of MARKET_STALLS) {
    colliders.push({ x: 1060 + stall.dx, y: 1260 + stall.dy + 4, r: 52 });
  }
  const rand = makeSeededRandom(worldSeed ^ 0xc10d);
  const clouds = Array.from({ length: 14 }, () => ({
    x: rand() * WORLD.width, y: rand() * WORLD.height,
    r: 240 + rand() * 300, drift: 9 + rand() * 13,
  }));
  const birds = Array.from({ length: 16 }, () => ({
    x: rand() * WORLD.width, y: 160 + rand() * (WORLD.height - 320),
    size: 15 + rand() * 13, phase: rand() * 9, drift: 26 + rand() * 30,
  }));
  return {
    seed: worldSeed,
    mode: 'title', // title | play | pause | master
    showMap: false,
    time: 0, dayT: 0.22, dusk: 0,
    groundCanvas: buildGroundCanvas(worldSeed),
    props, colliders,
    tokens: generateCompassTokens(worldSeed),
    player: createCourier(),
    cart: createPedalCart(),
    quests: createQuestLog(),
    villagers: createVillagers(worldSeed),
    camera: createValeCamera(),
    waypoint: null,
    route: null, routeKey: '', routeTimer: 0,
    toast: null,
    particles: [],
    clouds, birds,
    minimapRect: null,
    stepDistance: 0,
    announcedObjective: '',
  };
}

let state = buildValeState(seed);
const input = createInputState();
attachInputListeners(input, canvas);
const audio = createValeAudio();

if (shot) {
  applyShotMode(state, shot);
  refreshRoute(true);
}

function showToast(title, sub, seconds) {
  state.toast = { title, sub: sub || '', since: state.time, until: state.time + (seconds || 3.6) };
}

function refreshRoute(force) {
  const objective = currentObjective(state.quests);
  if (!objective) { state.route = null; state.routeKey = ''; return; }
  const key = `${objective.place.id}:${state.quests.phase}`;
  if (!force && key === state.routeKey && state.routeTimer > 0) return;
  state.route = computeRoadRoute(state.player.x, state.player.y, objective.x, objective.y);
  state.routeKey = key;
  state.routeTimer = 2.2;
}

function handleDeliveryEvent(event) {
  const log = state.quests;
  if (event === 'pickup') {
    audio.pickup();
    const objective = currentObjective(log);
    showToast('Parcel aboard!', `Now carry it to ${objective.place.name} — follow the gold route.`);
    spawnParticles(state, state.player.x, state.player.y - 60, 'sparkle', 14);
  } else if (event === 'delivered' || event === 'chain-complete') {
    audio.delivered();
    const r = log.lastReward;
    showToast(
      `Delivered! +${r.coins} coins`,
      r.bonus > 0 ? `Swift bonus +${r.bonus} · ${r.seconds}s on the leg` : `${r.seconds}s on the leg — steady work`,
      4.2,
    );
    spawnParticles(state, state.player.x, state.player.y - 70, 'confetti', 42);
    if (event === 'chain-complete' && !log.valeMaster) {
      setTimeout(() => showToast('Chain complete!', `Stamp the remaining landmarks (${log.stamps.size}/7) to become Vale Master.`, 4.6), 4300);
    }
  }
  refreshRoute(true);
}

function restartVale() {
  const keepMode = 'play';
  state = buildValeState(seed);
  state.mode = keepMode;
  refreshRoute(true);
  showToast('A fresh morning in Saltmere', 'First parcel waits at the Market Square.');
}

function updatePlay(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 240) % 1;
  state.routeTimer -= dt;

  // Toggles first, so a keypress never moves Wren by accident.
  if (consumePress(input, 'KeyM') || consumePress(input, 'Tab')) {
    state.showMap = !state.showMap;
    audio.uiClick();
  }
  if (consumePress(input, 'KeyP') || consumePress(input, 'Escape')) {
    if (state.showMap) state.showMap = false;
    else state.mode = 'pause';
  }
  if (state.showMap) { clearFrameEdges(input); return; }

  if (consumePress(input, 'KeyE')) {
    const result = tryToggleCart(state);
    if (result === 'on') { audio.bell(); showToast('On the pedal-cart!', 'Roads are quick, marsh is not. B rings the bell.'); }
    else if (result === 'off') audio.uiClick();
  }
  if (consumePress(input, 'KeyB') && state.player.inCart && state.cart.bellCooldown === 0) {
    audio.bell();
    state.cart.bellCooldown = 0.45;
    for (const v of state.villagers) {
      if (Math.hypot(v.x - state.player.x, v.y - state.player.y) < 220) {
        v.greeting = 'Coming through!'; v.greetingFor = 1.8;
      }
    }
  }

  // Clicks: minimap opens the map; elsewhere drops / clears a waypoint.
  for (const click of input.clicks) {
    const mm = state.minimapRect;
    if (mm && click.x >= mm.x && click.x <= mm.x + mm.w && click.y >= mm.y && click.y <= mm.y + mm.h) {
      state.showMap = true;
    } else {
      const world = screenToWorld(state.camera, viewW, viewH, click.x, click.y);
      if (state.waypoint && Math.hypot(world.x - state.waypoint.x, world.y - state.waypoint.y) < 90) {
        state.waypoint = null;
      } else {
        state.waypoint = {
          x: clampValue(world.x, 80, WORLD.width - 80),
          y: clampValue(world.y, 80, WORLD.height - 80),
        };
        audio.uiClick();
      }
    }
  }
  if (state.waypoint && Math.hypot(state.player.x - state.waypoint.x, state.player.y - state.waypoint.y) < 60) {
    state.waypoint = null;
    showToast('Waypoint reached', '');
  }

  const wasInCart = state.player.inCart;
  if (wasInCart) updatePedalCart(state, input, dt);
  else updateCourierOnFoot(state, input, dt);

  // Footsteps and cart rumble, paced by distance travelled.
  state.stepDistance += state.player.speedNow * dt;
  const stride = wasInCart ? 150 : 74;
  if (state.stepDistance > stride && state.player.speedNow > 40) {
    state.stepDistance = 0;
    if (wasInCart) audio.cartRumble(state.player.speedNow);
    else audio.footstep(terrainAt(state.player.x, state.player.y) === 'road');
    if (state.player.speedNow > 300 || input.sprint) {
      spawnParticles(state, state.player.x, state.player.y + 8, 'dust', 2);
    }
  }

  updateVillagers(state, dt);
  for (const cloud of state.clouds) {
    cloud.x += cloud.drift * dt;
    if (cloud.x - cloud.r > WORLD.width) cloud.x = -cloud.r;
  }
  for (const bird of state.birds) {
    bird.x += bird.drift * dt;
    bird.y += Math.sin(state.time * 0.7 + bird.phase) * 12 * dt;
    if (bird.x > WORLD.width + 80) { bird.x = -80; bird.y = 160 + Math.random() * (WORLD.height - 320); }
  }

  const deliveryEvent = updateDeliveryChain(state, dt);
  if (deliveryEvent) handleDeliveryEvent(deliveryEvent);

  const stamped = updateDiscoveryLog(state);
  if (stamped) {
    audio.stampThump();
    showToast(`✦ ${stamped.name} stamped`, `Discovery log ${state.quests.stamps.size}/7 · +15 coins`);
    spawnParticles(state, state.player.x, state.player.y - 70, 'sparkle', 18);
  }
  const token = updateCompassTokens(state);
  if (token) {
    audio.tokenChime();
    spawnParticles(state, token.x, token.y - 20, 'sparkle', 12);
  }
  if (state.quests.valeMaster && state.mode === 'play' && !state.masterShown) {
    state.masterShown = true;
    state.mode = 'master';
    audio.valeMasterFanfare();
    spawnParticles(state, state.player.x, state.player.y - 90, 'confetti', 90);
  }

  updateParticles(state, dt);
  updateValeCamera(state.camera, state, input, viewW, viewH, dt);
  refreshRoute(false);

  const objectiveLine = objectiveText(state.quests);
  if (objectiveLine !== state.announcedObjective) {
    state.announcedObjective = objectiveLine;
    statusLine.textContent = `Saltmere Crossing. ${objectiveLine}. ${state.quests.coins} coins.`;
  }
  clearFrameEdges(input);
}

function updateTitleOrPause(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 240) % 1;
  updateVillagers(state, dt);
  updateParticles(state, dt);
  // Slow establishing drift over the village while the title is up.
  if (state.mode === 'title') {
    const t = state.time * 0.05;
    state.camera.x = 1060 + Math.sin(t) * 260;
    state.camera.y = 1180 + Math.cos(t * 0.8) * 150;
    state.camera.zoom = 0.52;
  }
  const startPressed = consumePress(input, 'Enter') || consumePress(input, 'Space') || input.clicks.length > 0;
  if (state.mode === 'title' && startPressed) {
    state.mode = 'play';
    audio.unlock(); audio.startAmbient(); audio.uiClick();
    state.camera.targetZoom = 0.72;
    refreshRoute(true);
    showToast('Morning, Wren!', 'Your first parcel waits at the Market Square.');
  } else if (state.mode === 'pause') {
    if (consumePress(input, 'KeyP') || consumePress(input, 'Escape') || consumePress(input, 'Enter')) state.mode = 'play';
    else if (consumePress(input, 'KeyR')) restartVale();
  } else if (state.mode === 'master') {
    if (consumePress(input, 'Enter') || consumePress(input, 'Space')) state.mode = 'play';
    else if (consumePress(input, 'KeyR')) restartVale();
  }
  clearFrameEdges(input);
}

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  if (shot) {
    // Screenshot mode: hold the arranged moment perfectly still.
    renderValeScene(g, state, viewW, viewH);
    if (!state.showMap) drawHud(g, state, viewW, viewH);
    if (state.showMap) drawFullValeMap(g, state, viewW, viewH);
  } else {
    if (state.mode === 'play') updatePlay(dt);
    else updateTitleOrPause(dt);
    renderValeScene(g, state, viewW, viewH);
    if (state.mode !== 'title' && !state.showMap) drawHud(g, state, viewW, viewH);
    if (state.showMap) drawFullValeMap(g, state, viewW, viewH);
    if (state.mode === 'title') drawTitleScreen(g, state, viewW, viewH);
    else if (state.mode === 'pause') drawPauseScreen(g, state, viewW, viewH);
    else if (state.mode === 'master') drawValeMasterScreen(g, state, viewW, viewH);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for headless playability checks.
window.__saltmere = {
  get state() { return state; },
  seed,
  version: '1.0.0',
};
