// hud.js — everything Wren reads at a glance: the objective card with its
// distance and par timer, coins/stamps/roses, stamina, the off-screen route
// arrow, toasts, and the title / pause / Vale Master screens.

import { LANDMARKS, DELIVERY_CHAIN, clampValue } from './world-data.js';
import { currentObjective, currentDelivery, objectiveText, questProgressLine } from './quests.js';
import { drawMinimap } from './minimap.js';

function parchmentCard(g, x, y, w, h) {
  g.fillStyle = 'rgba(253,246,233,0.93)';
  g.strokeStyle = 'rgba(110,82,51,0.75)'; g.lineWidth = 2.6;
  g.beginPath(); g.roundRect(x, y, w, h, 15); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(160,130,80,0.4)'; g.lineWidth = 1.4;
  g.beginPath(); g.roundRect(x + 4.5, y + 4.5, w - 9, h - 9, 12); g.stroke();
}

function wrapTextLines(g, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (g.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawObjectiveCard(g, state, viewW) {
  const log = state.quests;
  const job = currentDelivery(log);
  const x = 18, y = 18, w = 368;
  g.font = '600 19px Georgia, serif';
  const lines = wrapTextLines(g, objectiveText(log), w - 92);
  const h = 74 + lines.length * 24 + (job && log.phase === 'deliver' ? 26 : 0);
  parchmentCard(g, x, y, w, h);
  // Parcel icon in a tinted disc.
  const objective = currentObjective(log);
  g.fillStyle = objective ? objective.place.tint : '#7a9e43';
  g.beginPath(); g.arc(x + 40, y + 42, 25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8cf9e';
  g.fillRect(x + 26, y + 30, 28, 24);
  g.strokeStyle = 'rgba(90,64,34,0.85)'; g.lineWidth = 2.6;
  g.strokeRect(x + 26, y + 30, 28, 24);
  g.beginPath();
  g.moveTo(x + 40, y + 30); g.lineTo(x + 40, y + 54);
  g.moveTo(x + 26, y + 42); g.lineTo(x + 54, y + 42);
  g.stroke();
  g.fillStyle = '#c94f6d';
  g.beginPath(); g.arc(x + 40, y + 30, 4.6, 0, Math.PI * 2); g.fill();
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#8a6a42'; g.font = '700 13.5px Georgia, serif';
  const kicker = job
    ? `DELIVERY ${log.stage + 1} OF ${DELIVERY_CHAIN.length} · ${log.phase === 'pickup' ? 'COLLECT' : 'CARRYING'}`
    : 'THE VALE IS YOURS';
  g.fillText(kicker, x + 78, y + 30);
  g.fillStyle = '#3f3122'; g.font = '600 19px Georgia, serif';
  lines.forEach((line, i) => g.fillText(line, x + 78, y + 56 + i * 24));
  if (objective) {
    const distM = Math.round(Math.hypot(state.player.x - objective.x, state.player.y - objective.y) / 10);
    const arrow = routeArrowGlyph(state, objective);
    g.fillStyle = '#1f7a7d'; g.font = '700 17px Georgia, serif';
    g.fillText(`${arrow} ${distM} m to ${objective.place.short}`, x + 78, y + 56 + lines.length * 24 + 4);
  }
  if (job && log.phase === 'deliver') {
    // Par bar: full gold while the bonus is alive, draining as it fades.
    const frac = clampValue(1 - log.legSeconds / job.parSeconds, 0, 1);
    const barY = y + h - 22;
    g.fillStyle = 'rgba(160,130,80,0.3)';
    g.beginPath(); g.roundRect(x + 78, barY, w - 104, 9, 4.5); g.fill();
    g.fillStyle = frac > 0 ? '#e8b84b' : '#b5524a';
    if (frac > 0) { g.beginPath(); g.roundRect(x + 78, barY, (w - 104) * frac, 9, 4.5); g.fill(); }
    g.fillStyle = '#8a6a42'; g.font = '600 12.5px Georgia, serif';
    g.fillText(frac > 0 ? 'swift bonus' : 'bonus gone — steady on', x + 78, barY - 5);
  }
  return { x, y, w, h };
}

function routeArrowGlyph(state, objective) {
  const a = Math.atan2(objective.y - state.player.y, objective.x - state.player.x);
  const glyphs = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
  return glyphs[Math.round(((a * 180) / Math.PI + 360) / 45) % 8];
}

export function drawPurseAndStamps(g, state, viewW) {
  const log = state.quests;
  const items = [
    { icon: '◉', tint: '#e8b84b', text: `${log.coins} coins` },
    { icon: '✦', tint: '#c94f6d', text: `stamps ${log.stamps.size}/${LANDMARKS.length}` },
    { icon: '✧', tint: '#b57e2e', text: `roses ${log.tokensFound}/24` },
  ];
  g.font = '700 16.5px Georgia, serif';
  let x = viewW - 18;
  for (let i = items.length - 1; i >= 0; i--) {
    const w = g.measureText(items[i].text).width + 52;
    x -= w;
    parchmentCard(g, x, 18, w, 40);
    g.fillStyle = items[i].tint; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = '700 19px Georgia, serif';
    g.fillText(items[i].icon, x + 13, 39);
    g.fillStyle = '#3f3122'; g.font = '700 16.5px Georgia, serif';
    g.fillText(items[i].text, x + 36, 39);
    x -= 10;
  }
  // Discovery log strip: seven stamp dots, filled as places are visited.
  const stripW = LANDMARKS.length * 30 + 24;
  const sx = viewW - 18 - stripW, sy = 68;
  parchmentCard(g, sx, sy, stripW, 42);
  LANDMARKS.forEach((place, i) => {
    const cx = sx + 27 + i * 30, cy = sy + 21;
    const got = log.stamps.has(place.id);
    g.fillStyle = got ? place.tint : 'rgba(160,140,110,0.35)';
    g.beginPath(); g.arc(cx, cy, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = got ? '#fff' : 'rgba(110,90,60,0.7)';
    g.font = '700 12px Georgia, serif'; g.textAlign = 'center';
    g.fillText(got ? '✓' : place.short[0], cx, cy + 1);
  });
}

export function drawStaminaAndMode(g, state, viewW, viewH) {
  const p = state.player;
  const x = 18, y = viewH - 74, w = 264;
  parchmentCard(g, x, y, w, 56);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#3f3122'; g.font = '700 15.5px Georgia, serif';
  const mode = p.inCart
    ? `🛒 Pedal-cart · ${Math.round(p.speedNow / 28)} m/s`
    : p.carrying ? '🎒 On foot · parcel aboard' : '👣 On foot';
  g.fillText(mode, x + 16, y + 24);
  // Stamina bar (legs) — in the cart it refills while you pedal.
  g.fillStyle = 'rgba(160,130,80,0.3)';
  g.beginPath(); g.roundRect(x + 16, y + 34, w - 32, 10, 5); g.fill();
  g.fillStyle = p.stamina > 0.3 ? '#5d9e52' : '#e4572e';
  g.beginPath(); g.roundRect(x + 16, y + 34, (w - 32) * clampValue(p.stamina, 0, 1), 10, 5); g.fill();
}

export function drawControlsHint(g, state, viewW, viewH) {
  const hint = state.player.inCart
    ? 'WASD steer · Shift pedal hard · B bell · E hop off · M map · click waypoint'
    : 'WASD move · Shift sprint · E cart · M map · P pause · click waypoint · wheel zoom';
  g.font = '600 14.5px Georgia, serif';
  const w = g.measureText(hint).width + 36;
  const x = (viewW - w) / 2, y = viewH - 46;
  g.fillStyle = 'rgba(40,48,44,0.55)';
  g.beginPath(); g.roundRect(x, y, w, 32, 16); g.fill();
  g.fillStyle = 'rgba(253,246,233,0.95)';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(hint, viewW / 2, y + 17);
}

// A gold arrow at the screen edge when the objective is off-view.
export function drawOffscreenObjectiveArrow(g, state, viewW, viewH) {
  const objective = currentObjective(state.quests);
  if (!objective) return;
  const cam = state.camera;
  const sx = viewW / 2 + (objective.x - cam.x) * cam.zoom;
  const sy = viewH / 2 + (objective.y - cam.y) * cam.zoom;
  const margin = 64;
  if (sx > margin && sx < viewW - margin && sy > margin && sy < viewH - margin) return;
  const cx = clampValue(sx, margin, viewW - margin);
  const cy = clampValue(sy, margin + 40, viewH - margin);
  const a = Math.atan2(sy - cy, sx - cx);
  const bob = Math.sin(state.time * 4) * 5;
  g.save(); g.translate(cx + Math.cos(a) * bob, cy + Math.sin(a) * bob); g.rotate(a);
  g.fillStyle = '#ffcf4d'; g.strokeStyle = 'rgba(110,82,51,0.9)'; g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(26, 0); g.lineTo(-12, -15); g.lineTo(-4, 0); g.lineTo(-12, 15);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  const distM = Math.round(Math.hypot(state.player.x - objective.x, state.player.y - objective.y) / 10);
  g.font = '700 15px Georgia, serif'; g.textAlign = 'center';
  g.fillStyle = 'rgba(40,48,44,0.6)';
  const label = `${objective.place.short} · ${distM} m`;
  const tw = g.measureText(label).width + 22;
  g.beginPath(); g.roundRect(cx - tw / 2, cy + 22, tw, 26, 13); g.fill();
  g.fillStyle = '#fdf6e9'; g.textBaseline = 'middle';
  g.fillText(label, cx, cy + 36);
}

export function drawToast(g, state, viewW, viewH) {
  const toast = state.toast;
  if (!toast || state.time > toast.until) return;
  const age = state.time - toast.since;
  const slide = clampValue(age / 0.32, 0, 1);
  const fade = clampValue((toast.until - state.time) / 0.4, 0, 1);
  const w = Math.max(430, g.measureText(toast.title).width + 160);
  const x = (viewW - w) / 2;
  const y = viewH - 176 + (1 - slide) * 34;
  g.save(); g.globalAlpha = Math.min(slide, fade);
  parchmentCard(g, x, y, w, toast.sub ? 84 : 62);
  g.fillStyle = '#b5524a'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = '700 26px Georgia, serif';
  g.fillText(toast.title, viewW / 2, y + 38);
  if (toast.sub) {
    g.fillStyle = '#5a4a34'; g.font = '600 16.5px Georgia, serif';
    g.fillText(toast.sub, viewW / 2, y + 64);
  }
  g.restore();
}

export function drawHud(g, state, viewW, viewH) {
  drawObjectiveCard(g, state, viewW);
  drawPurseAndStamps(g, state, viewW);
  drawStaminaAndMode(g, state, viewW, viewH);
  drawControlsHint(g, state, viewW, viewH);
  state.minimapRect = drawMinimap(g, state, viewW, viewH);
  drawOffscreenObjectiveArrow(g, state, viewW, viewH);
  drawToast(g, state, viewW, viewH);
}

function centrePanel(g, viewW, viewH, w, h) {
  const x = (viewW - w) / 2, y = (viewH - h) / 2;
  g.fillStyle = 'rgba(28,38,44,0.5)';
  g.fillRect(0, 0, viewW, viewH);
  parchmentCard(g, x, y, w, h);
  return { x, y };
}

export function drawTitleScreen(g, state, viewW, viewH) {
  const { x, y } = centrePanel(g, viewW, viewH, 660, 470);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#8a6a42'; g.font = '700 16px Georgia, serif';
  g.fillText('✦  A COURIER’S OPEN VALE  ✦', viewW / 2, y + 56);
  g.fillStyle = '#1f5f61'; g.font = '700 64px Georgia, serif';
  g.fillText('Saltmere Crossing', viewW / 2, y + 124);
  g.fillStyle = '#5a4a34'; g.font = 'italic 600 19px Georgia, serif';
  g.fillText('Cross the vale on foot or by pedal-cart — lighthouse to harbour,', viewW / 2, y + 162);
  g.fillText('windmill to standing stones — and deliver every parcel home.', viewW / 2, y + 188);
  g.font = '600 17.5px Georgia, serif'; g.fillStyle = '#3f3122';
  const lines = [
    'WASD / arrows — move        Shift — sprint / pedal hard',
    'E — climb on the cart        B — ring the bell',
    'M / Tab — vale map           Click — drop a waypoint',
    'Roads are quick, the marsh is slow, the ford slower still.',
    'Stamp all 7 landmarks and finish the chain: Vale Master.',
  ];
  lines.forEach((line, i) => g.fillText(line, viewW / 2, y + 238 + i * 32));
  const pulse = 0.75 + Math.sin(state.time * 3.2) * 0.25;
  g.fillStyle = `rgba(181,82,74,${pulse})`;
  g.font = '700 24px Georgia, serif';
  g.fillText('Press Enter or click to set out', viewW / 2, y + 428);
}

export function drawPauseScreen(g, state, viewW, viewH) {
  const { y } = centrePanel(g, viewW, viewH, 520, 320);
  g.textAlign = 'center';
  g.fillStyle = '#1f5f61'; g.font = '700 44px Georgia, serif';
  g.fillText('Resting a moment', viewW / 2, y + 84);
  g.fillStyle = '#3f3122'; g.font = '600 18px Georgia, serif';
  g.fillText(questProgressLine(state.quests), viewW / 2, y + 136);
  g.fillText(`${state.quests.coins} coins in the purse`, viewW / 2, y + 168);
  g.fillText('P / Esc — ride on        R — start the vale over', viewW / 2, y + 228);
  g.fillStyle = '#8a6a42'; g.font = 'italic 600 16px Georgia, serif';
  g.fillText('The windmill turns whether you watch or not.', viewW / 2, y + 272);
}

export function drawValeMasterScreen(g, state, viewW, viewH) {
  const { y } = centrePanel(g, viewW, viewH, 640, 400);
  g.textAlign = 'center';
  g.fillStyle = '#b57e2e'; g.font = '700 20px Georgia, serif';
  g.fillText('✦ ✦ ✦', viewW / 2, y + 62);
  g.fillStyle = '#1f5f61'; g.font = '700 56px Georgia, serif';
  g.fillText('Vale Master!', viewW / 2, y + 128);
  g.fillStyle = '#3f3122'; g.font = '600 19px Georgia, serif';
  g.fillText('Every parcel delivered, every landmark stamped.', viewW / 2, y + 172);
  g.fillText('The vale knows your name now, Wren.', viewW / 2, y + 202);
  g.font = '700 22px Georgia, serif'; g.fillStyle = '#b5524a';
  g.fillText(`${state.quests.coins} coins · ${state.quests.tokensFound} compass roses found`, viewW / 2, y + 256);
  g.fillStyle = '#5a4a34'; g.font = '600 17.5px Georgia, serif';
  g.fillText('Enter — keep roaming free        R — a fresh vale', viewW / 2, y + 322);
}
