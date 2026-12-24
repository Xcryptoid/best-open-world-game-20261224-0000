// quests.js — the delivery chain and the discovery log: pure game logic with
// no DOM, so a headless script can play the whole chain end to end. Pick a
// parcel up at one landmark, carry it to another, beat par for a coin bonus;
// visit all seven places to stamp the log. Both together make a Vale Master.

import { DELIVERY_CHAIN, LANDMARKS, REACH_RADIUS, STAMP_RADIUS, landmarkById } from './world-data.js';

export function createQuestLog() {
  return {
    stage: 0,               // index into DELIVERY_CHAIN
    phase: 'pickup',        // 'pickup' -> 'deliver' -> next stage ... -> 'done'
    legSeconds: 0,          // time on the current delivery leg
    coins: 0,
    deliveriesDone: 0,
    tokensFound: 0,
    stamps: new Set(),      // landmark ids visited
    valeMaster: false,
    lastReward: null,       // { coins, bonus, parcel } for the toast
  };
}

export function currentDelivery(log) {
  return log.phase === 'done' ? null : DELIVERY_CHAIN[log.stage];
}

// Where the route arrow and map marker should point right now.
export function currentObjective(log) {
  const job = currentDelivery(log);
  if (!job) return null;
  const place = landmarkById(log.phase === 'pickup' ? job.from : job.to);
  return { x: place.x, y: place.y, place, job, phase: log.phase };
}

export function objectiveText(log) {
  const job = currentDelivery(log);
  if (!job) return 'Free roam — the vale is yours, courier.';
  if (log.phase === 'pickup') {
    return `Collect ${job.parcel} at ${landmarkById(job.from).name}`;
  }
  return `Deliver ${job.parcel} to ${landmarkById(job.to).name}`;
}

// Advance the chain by proximity. Returns an event string for sound/toast:
// 'pickup', 'delivered', 'chain-complete', or null.
export function updateDeliveryChain(state, dt) {
  const log = state.quests;
  const job = currentDelivery(log);
  if (!job) return null;
  if (log.phase === 'deliver') log.legSeconds += dt;
  const target = landmarkById(log.phase === 'pickup' ? job.from : job.to);
  const near = Math.hypot(state.player.x - target.x, state.player.y - target.y) < REACH_RADIUS + 40;
  if (!near) return null;
  if (log.phase === 'pickup') {
    log.phase = 'deliver';
    log.legSeconds = 0;
    state.player.carrying = true;
    return 'pickup';
  }
  // Delivered: base coins plus a par-time bonus that rewards route choice.
  const beat = Math.max(0, job.parSeconds - log.legSeconds);
  const bonus = Math.round(beat * 0.8);
  const reward = job.coins + bonus;
  log.coins += reward;
  log.deliveriesDone += 1;
  log.lastReward = { coins: reward, bonus, parcel: job.parcel, seconds: Math.round(log.legSeconds) };
  state.player.carrying = false;
  log.stage += 1;
  if (log.stage >= DELIVERY_CHAIN.length) {
    log.phase = 'done';
    checkValeMaster(state);
    return 'chain-complete';
  }
  log.phase = 'pickup';
  return 'delivered';
}

// Stamp the discovery log when Wren comes within sight-and-sound of a place.
// Returns the landmark freshly stamped, or null.
export function updateDiscoveryLog(state) {
  const log = state.quests;
  for (const place of LANDMARKS) {
    if (log.stamps.has(place.id)) continue;
    if (Math.hypot(state.player.x - place.x, state.player.y - place.y) < STAMP_RADIUS) {
      log.stamps.add(place.id);
      log.coins += 15;
      checkValeMaster(state);
      return place;
    }
  }
  return null;
}

// Compass-rose tokens: walk or ride over one to pocket it.
export function updateCompassTokens(state) {
  for (const token of state.tokens) {
    if (token.taken) continue;
    if (Math.hypot(state.player.x - token.x, state.player.y - token.y) < 52) {
      token.taken = true;
      state.quests.tokensFound += 1;
      state.quests.coins += 5;
      return token;
    }
  }
  return null;
}

export function checkValeMaster(state) {
  const log = state.quests;
  if (!log.valeMaster && log.phase === 'done' && log.stamps.size >= LANDMARKS.length) {
    log.valeMaster = true;
    log.coins += 150;
    return true;
  }
  return false;
}

export function questProgressLine(log) {
  const total = DELIVERY_CHAIN.length;
  return `Deliveries ${log.deliveriesDone}/${total} · Stamps ${log.stamps.size}/${LANDMARKS.length} · Roses ${log.tokensFound}`;
}
