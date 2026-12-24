// minimap.js — the parchment minimap, the full vale map, and the road-route
// finder that draws the gold route along real lanes (bridge or ford, the
// route knows the difference) on both maps and dotted on the ground itself.

import { WORLD, LANDMARKS, ROADS, BRIDGES, FORD, riverCentreX } from './world-data.js';
import { GROUND_SCALE } from './terrain.js';
import { currentObjective } from './quests.js';

// --- Route finding over the road network (Dijkstra on polyline nodes) ---

function buildRoadGraph() {
  const nodes = [];
  const edges = [];
  const addNode = (x, y) => { nodes.push({ x, y }); edges.push([]); return nodes.length - 1; };
  const link = (a, b) => {
    const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
    edges[a].push({ to: b, w }); edges[b].push({ to: a, w });
  };
  for (const road of ROADS) {
    let prev = -1;
    for (const [x, y] of road) {
      const id = addNode(x, y);
      if (prev >= 0) link(prev, id);
      prev = id;
    }
  }
  // Junctions: nodes from different lanes that pass near each other connect.
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d < 150) link(i, j);
    }
  }
  return { nodes, edges };
}
const ROAD_GRAPH = buildRoadGraph();

export function computeRoadRoute(fromX, fromY, toX, toY) {
  const { nodes, edges } = ROAD_GRAPH;
  const start = nodes.length, goal = nodes.length + 1;
  const allNodes = nodes.concat([{ x: fromX, y: fromY }, { x: toX, y: toY }]);
  const nearest = (x, y, count) => nodes
    .map((n, i) => ({ i, d: Math.hypot(n.x - x, n.y - y) }))
    .sort((a, b) => a.d - b.d).slice(0, count);
  const extra = new Map();
  const addExtra = (a, b, w) => {
    if (!extra.has(a)) extra.set(a, []);
    extra.get(a).push({ to: b, w });
  };
  for (const { i, d } of nearest(fromX, fromY, 3)) { addExtra(start, i, d); addExtra(i, start, d); }
  for (const { i, d } of nearest(toX, toY, 3)) { addExtra(goal, i, d); addExtra(i, goal, d); }
  addExtra(start, goal, Math.hypot(toX - fromX, toY - fromY) * 1.6); // cross-country fallback

  const dist = new Array(allNodes.length).fill(Infinity);
  const prev = new Array(allNodes.length).fill(-1);
  const done = new Array(allNodes.length).fill(false);
  dist[start] = 0;
  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < dist.length; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0 || u === goal) break;
    done[u] = true;
    const neighbours = (edges[u] || []).concat(extra.get(u) || []);
    for (const { to, w } of neighbours) {
      if (dist[u] + w < dist[to]) { dist[to] = dist[u] + w; prev[to] = u; }
    }
  }
  const path = [];
  for (let at = goal; at >= 0; at = prev[at]) path.push(allNodes[at]);
  return path.reverse();
}

// --- Shared map painting ---

function paintMapBase(g, state, x, y, w, h) {
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.clip();
  g.drawImage(state.groundCanvas, x, y, w, h);
  const sx = w / WORLD.width, sy = h / WORLD.height;
  // Gold route along the lanes to the objective.
  if (state.route && state.route.length > 1) {
    g.strokeStyle = 'rgba(255,196,64,0.95)';
    g.lineWidth = Math.max(2.4, w * 0.006);
    g.setLineDash([w * 0.016, w * 0.011]);
    g.lineCap = 'round';
    g.beginPath();
    state.route.forEach((pt, i) => {
      const px = x + pt.x * sx, py = y + pt.y * sy;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    });
    g.stroke();
    g.setLineDash([]);
  }
  // Waypoint pin.
  if (state.waypoint) {
    const px = x + state.waypoint.x * sx, py = y + state.waypoint.y * sy;
    g.fillStyle = '#5b7fb8';
    g.beginPath(); g.arc(px, py - 7, 6, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(px - 5, py - 3); g.lineTo(px + 5, py - 3); g.lineTo(px, py + 7); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py - 7, 2.6, 0, Math.PI * 2); g.fill();
  }
  // Landmark pins; stamped places get a gold ring.
  for (const place of LANDMARKS) {
    const px = x + place.x * sx, py = y + place.y * sy;
    const stamped = state.quests.stamps.has(place.id);
    g.fillStyle = place.tint;
    g.strokeStyle = stamped ? '#ffd66e' : 'rgba(255,255,255,0.9)';
    g.lineWidth = stamped ? 3 : 2;
    g.beginPath(); g.arc(px, py, Math.max(4.4, w * 0.011), 0, Math.PI * 2); g.fill(); g.stroke();
  }
  // Objective beacon.
  const objective = currentObjective(state.quests);
  if (objective) {
    const px = x + objective.x * sx, py = y + objective.y * sy;
    const pulse = 1 + Math.sin(state.time * 4) * 0.25;
    g.strokeStyle = '#ffcf4d'; g.lineWidth = 3;
    g.beginPath(); g.arc(px, py, 11 * pulse * (w / 760 + 0.4), 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffcf4d';
    g.beginPath(); g.arc(px, py, 4.4, 0, Math.PI * 2); g.fill();
  }
  // The cart, when Wren is not in it.
  if (!state.player.inCart) {
    g.fillStyle = '#8a5a34';
    g.fillRect(x + state.cart.x * sx - 4, y + state.cart.y * sy - 4, 8, 8);
  }
  // Wren: a white-ringed arrow in her coat teal.
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  g.fillStyle = '#1f7a7d';
  g.strokeStyle = '#fff'; g.lineWidth = 2.6;
  g.beginPath(); g.arc(px, py, Math.max(5.4, w * 0.013), 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#e4572e';
  g.beginPath(); g.arc(px, py, 2.6, 0, Math.PI * 2); g.fill();
  g.restore();
  // Parchment frame.
  g.strokeStyle = 'rgba(110,82,51,0.85)'; g.lineWidth = 3.4;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.stroke();
  g.strokeStyle = 'rgba(253,246,233,0.75)'; g.lineWidth = 1.6;
  g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 11); g.stroke();
}

export function drawMinimap(g, state, viewW, viewH) {
  const w = 252, h = 168;
  const x = viewW - w - 18, y = viewH - h - 18;
  g.fillStyle = 'rgba(253,246,233,0.92)';
  g.beginPath(); g.roundRect(x - 6, y - 6, w + 12, h + 12, 18); g.fill();
  paintMapBase(g, state, x, y, w, h);
  // North arrow and vale name.
  g.font = '700 12.5px Georgia, serif'; g.textBaseline = 'top';
  g.fillStyle = 'rgba(253,246,233,0.88)';
  g.beginPath(); g.roundRect(x + 7, y + 6, 118, 21, 10); g.fill();
  g.beginPath(); g.roundRect(x + w - 44, y + 6, 37, 21, 10); g.fill();
  g.fillStyle = 'rgba(74,58,40,0.95)'; g.textAlign = 'left';
  g.fillText('SALTMERE VALE', x + 15, y + 10);
  g.textAlign = 'center';
  g.fillText('N ↑', x + w - 25, y + 10);
  return { x: x - 6, y: y - 6, w: w + 12, h: h + 12 };
}

export function drawFullValeMap(g, state, viewW, viewH) {
  g.fillStyle = 'rgba(28,38,44,0.62)';
  g.fillRect(0, 0, viewW, viewH);
  const w = Math.min(viewW - 90, 1020);
  const h = w * (WORLD.height / WORLD.width);
  const x = (viewW - w) / 2, y = (viewH - h) / 2 + 16;
  // Parchment sheet.
  g.fillStyle = '#f3e6c8';
  g.beginPath(); g.roundRect(x - 26, y - 64, w + 52, h + 104, 20); g.fill();
  g.strokeStyle = 'rgba(110,82,51,0.8)'; g.lineWidth = 3.4;
  g.beginPath(); g.roundRect(x - 26, y - 64, w + 52, h + 104, 20); g.stroke();
  g.fillStyle = '#4a3a28'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 34px Georgia, serif';
  g.fillText('✦  The Saltmere Vale  ✦', viewW / 2, y - 36);
  paintMapBase(g, state, x, y, w, h);
  const sx = w / WORLD.width, sy = h / WORLD.height;
  // Landmark labels with stamp ticks.
  g.font = '700 16.5px Georgia, serif';
  for (const place of LANDMARKS) {
    const px = x + place.x * sx, py = y + place.y * sy;
    const label = place.name + (state.quests.stamps.has(place.id) ? '  ✓' : '');
    const tw = g.measureText(label).width;
    const lx = Math.min(Math.max(px, x + tw / 2 + 8), x + w - tw / 2 - 8);
    const ly = py - 22 < y + 14 ? py + 26 : py - 22;
    g.fillStyle = 'rgba(253,248,236,0.88)';
    g.beginPath(); g.roundRect(lx - tw / 2 - 8, ly - 12, tw + 16, 24, 9); g.fill();
    g.fillStyle = '#4a3a28'; g.textAlign = 'center';
    g.fillText(label, lx, ly + 1);
  }
  // Crossings labelled, because the route choice is the point.
  g.font = 'italic 600 14.5px Georgia, serif';
  for (const b of BRIDGES) {
    const px = x + riverCentreX(b.y) * sx, py = y + b.y * sy;
    g.fillStyle = 'rgba(253,248,236,0.85)';
    const tw = g.measureText(b.name).width;
    g.beginPath(); g.roundRect(px - tw / 2 - 7, py + 9, tw + 14, 21, 8); g.fill();
    g.fillStyle = '#5a4a34'; g.fillText(b.name, px, py + 20);
  }
  const fordX = x + riverCentreX(FORD.y) * sx, fordY = y + FORD.y * sy;
  g.fillStyle = 'rgba(253,248,236,0.85)';
  const fordW = g.measureText('Reed Ford (slow)').width;
  g.beginPath(); g.roundRect(fordX - fordW / 2 - 7, fordY + 9, fordW + 14, 21, 8); g.fill();
  g.fillStyle = '#5a4a34'; g.fillText('Reed Ford (slow)', fordX, fordY + 20);
  // Compass rose, bottom-left of the sheet.
  const cx = x + w - 54, cy = y + h - 54;
  g.save(); g.translate(cx, cy);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? '#b5524a' : '#8a6a42';
    g.beginPath(); g.moveTo(0, i % 2 === 0 ? -34 : -21); g.lineTo(6, 0); g.lineTo(-6, 0); g.closePath(); g.fill();
    g.rotate(Math.PI / 4);
  }
  g.fillStyle = '#4a3a28'; g.font = '700 17px Georgia, serif';
  g.fillText('N', 0, -46);
  g.restore();
  g.fillStyle = '#6e5a40'; g.font = '600 15.5px Georgia, serif';
  const objective = currentObjective(state.quests);
  const foot = objective
    ? `Gold route → ${objective.place.name}   ·   M / Tab to close`
    : 'Free roam — every lane is yours   ·   M / Tab to close';
  g.fillText(foot, viewW / 2, y + h + 24);
}
