// terrain.js — what the ground is, how fast it lets you cross it, and the
// painted ground itself, pre-rendered once onto an offscreen canvas that the
// camera, the minimap and the full map all slice from (so the map always
// matches the world).

import {
  WORLD, LANDMARKS, ROADS, BRIDGES, FORD, RIVER_HALF_WIDTH, TOKEN_COUNT,
  riverCentreX, coastLineX, distanceToNearestRoad, makeSeededRandom, clampValue,
} from './world-data.js';

export const GROUND_SCALE = 0.5; // offscreen pixels per world pixel

// Smooth value noise from a seeded lattice, for painterly zone edges.
function makeNoiseField(seed) {
  const rand = makeSeededRandom(seed ^ 0x9e3779b9);
  const grid = new Float32Array(64 * 64);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  return function noiseAt(x, y) {
    const gx = clampValue(x / 260, 0, 62.99), gy = clampValue(y / 260, 0, 62.99);
    const ix = Math.floor(gx), iy = Math.floor(gy);
    const fx = gx - ix, fy = gy - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = grid[iy * 64 + ix], b = grid[iy * 64 + ix + 1];
    const c = grid[(iy + 1) * 64 + ix], d = grid[(iy + 1) * 64 + ix + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
let noiseField = makeNoiseField(7);
export function reseedTerrainNoise(seed) { noiseField = makeNoiseField(seed); }

export function isOnBridge(x, y) {
  for (const b of BRIDGES) {
    const cx = riverCentreX(b.y);
    if (Math.abs(y - b.y) < 46 && Math.abs(x - cx) < RIVER_HALF_WIDTH + 95) return true;
  }
  return false;
}
export function isInFord(x, y) {
  const cx = riverCentreX(FORD.y);
  return Math.abs(y - FORD.y) < 85 && Math.abs(x - cx) < RIVER_HALF_WIDTH + 55;
}

// The zone under a point. Order matters: bridges and the ford cut through
// the river; the road cuts through everything dry.
export function terrainAt(x, y) {
  if (isOnBridge(x, y)) return 'bridge';
  const coast = coastLineX(y);
  if (x < coast) return 'sea';
  const riverD = Math.abs(x - riverCentreX(y));
  if (riverD < RIVER_HALF_WIDTH) return isInFord(x, y) ? 'ford' : 'river';
  if (distanceToNearestRoad(x, y) < 30) return 'road';
  if (x < coast + 135) return 'beach';
  const marketD = Math.hypot(x - 1060, y - 1260);
  if (marketD < 340) return 'village';
  if ((riverD < 300 && y > 880) || (Math.abs(y - FORD.y) < 240 && riverD < 420)) return 'marsh';
  const n = noiseField(x, y);
  if ((x > 2320 && y < 1120 && n > 0.32) || (x < 1250 && y < 620 && n > 0.55) || n > 0.78) return 'pinewood';
  return 'meadow';
}

// Water you cannot enter (the ford and bridges are the exceptions).
export function isDeepWater(x, y) {
  const t = terrainAt(x, y);
  return t === 'sea' || t === 'river';
}

// Route choice made mechanical: roads are quick, marsh and ford are slow,
// the cart loves roads and hates wet ground.
export function groundSpeedFactor(x, y, inCart) {
  switch (terrainAt(x, y)) {
    case 'road': case 'bridge': return inCart ? 1.3 : 1.18;
    case 'village': return 1.05;
    case 'meadow': return inCart ? 0.82 : 1.0;
    case 'pinewood': return inCart ? 0.68 : 0.9;
    case 'beach': return inCart ? 0.6 : 0.82;
    case 'marsh': return inCart ? 0.34 : 0.5;
    case 'ford': return inCart ? 0.3 : 0.45;
    default: return 0.4;
  }
}

const ZONE_COLOURS = {
  sea: ['#3186ae', '#3489b1', '#2f83ab'],
  beach: ['#ecd9a8', '#f2e2b4', '#e4cf97'],
  river: ['#3d9db8', '#46a9c4', '#358fa9'],
  ford: ['#7fb8a4', '#8ac2ab', '#74ac97'],
  marsh: ['#80a165', '#85a669', '#7b9b60'],
  pinewood: ['#608c54', '#659259', '#5b8650'],
  meadow: ['#92c16c', '#97c571', '#8dbd67'],
  village: ['#a8c47a', '#b0cb84', '#9fba70'],
  road: ['#cdb37f', '#d6be8a', '#c3a873'],
  bridge: ['#b08c5a', '#bb9763', '#a37f4f'],
};

// Paint the whole vale once. Cells of 24 world px with noise-picked shades
// give a hand-painted patchwork; roads, river and plaza are stroked over.
export function buildGroundCanvas(seed) {
  reseedTerrainNoise(seed);
  const rand = makeSeededRandom(seed ^ 0x51ab);
  const cv = document.createElement('canvas');
  cv.width = WORLD.width * GROUND_SCALE;
  cv.height = WORLD.height * GROUND_SCALE;
  const g = cv.getContext('2d');
  g.scale(GROUND_SCALE, GROUND_SCALE);

  // Base patchwork.
  const cell = 24;
  for (let y = 0; y < WORLD.height; y += cell) {
    for (let x = 0; x < WORLD.width; x += cell) {
      const zone = terrainAt(x + cell / 2, y + cell / 2);
      const shades = ZONE_COLOURS[zone];
      const pick = Math.floor(noiseField(x * 1.7, y * 1.7) * 3) % 3;
      g.fillStyle = shades[pick];
      g.fillRect(x - 1, y - 1, cell + 2, cell + 2);
    }
  }

  // Ploughed fields south and east of the village, striped.
  const fields = [
    [1250, 1520, 420, 260, '#d9bc72'], [1750, 1980, 520, 300, '#b7c46a'],
    [2450, 1250, 380, 240, '#d9bc72'], [760, 2050, 360, 220, '#a9bf62'],
    [2650, 620, 340, 220, '#cfb96e'],
  ];
  for (const [fx, fy, fw, fh, col] of fields) {
    g.fillStyle = col; g.fillRect(fx, fy, fw, fh);
    g.strokeStyle = 'rgba(90,70,30,0.09)'; g.lineWidth = 7;
    for (let lx = fx + 18; lx < fx + fw; lx += 34) {
      g.beginPath(); g.moveTo(lx, fy + 6); g.lineTo(lx, fy + fh - 6); g.stroke();
    }
    g.strokeStyle = 'rgba(70,90,40,0.5)'; g.lineWidth = 7; g.strokeRect(fx, fy, fw, fh);
  }

  // Hill shading under the observatory and the north-west rise.
  for (const [hx, hy, hr] of [[3060, 430, 520], [820, 380, 560], [2780, 1780, 430]]) {
    const grad = g.createRadialGradient(hx, hy, 40, hx, hy, hr);
    grad.addColorStop(0, 'rgba(255,246,200,0.20)');
    grad.addColorStop(0.75, 'rgba(60,90,50,0.05)');
    grad.addColorStop(1, 'rgba(40,70,40,0.16)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
  }

  // The sea: depth gradient plus drifting wave arcs near the shore.
  const seaGrad = g.createLinearGradient(0, 0, 520, 0);
  seaGrad.addColorStop(0, 'rgba(18,80,120,0.20)');
  seaGrad.addColorStop(1, 'rgba(90,190,215,0.03)');
  g.fillStyle = seaGrad; g.fillRect(0, 0, 560, WORLD.height);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 4; g.lineCap = 'round';
  for (let i = 0; i < 130; i++) {
    const wy = rand() * WORLD.height;
    const wx = coastLineX(wy) - 24 - rand() * 230;
    if (wx < 14) continue;
    g.beginPath(); g.arc(wx, wy, 16 + rand() * 22, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  }
  // Foam line along the coast.
  g.strokeStyle = 'rgba(255,252,240,0.85)'; g.lineWidth = 9;
  g.beginPath();
  for (let y = 0; y <= WORLD.height; y += 30) {
    const x = coastLineX(y) + 4;
    if (y === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();

  // The river, stroked as one smooth ribbon with pale banks.
  const riverPath = () => {
    g.beginPath();
    for (let y = -40; y <= WORLD.height + 40; y += 36) {
      const x = riverCentreX(y);
      if (y === -40) g.moveTo(x, y); else g.lineTo(x, y);
    }
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#d9c48f'; g.lineWidth = RIVER_HALF_WIDTH * 2 + 34; riverPath(); g.stroke();
  g.strokeStyle = '#3d9db8'; g.lineWidth = RIVER_HALF_WIDTH * 2; riverPath(); g.stroke();
  g.strokeStyle = 'rgba(160,225,240,0.55)'; g.lineWidth = 26; riverPath(); g.stroke();
  // Reed strokes in the marsh.
  g.strokeStyle = 'rgba(70,105,55,0.65)'; g.lineWidth = 4;
  for (let i = 0; i < 420; i++) {
    const y = 900 + rand() * 1450;
    const x = riverCentreX(y) + (rand() < 0.5 ? -1 : 1) * (RIVER_HALF_WIDTH + 16 + rand() * 210);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 8, y - 16 - rand() * 14); g.stroke();
  }
  // Ford stepping stones.
  g.fillStyle = '#9aa39b';
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = riverCentreX(FORD.y) - RIVER_HALF_WIDTH - 30 + t * (RIVER_HALF_WIDTH * 2 + 60);
    const y = FORD.y + Math.sin(t * 9) * 26;
    g.beginPath(); g.ellipse(x, y, 26, 15, 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b4bcb2';
    g.beginPath(); g.ellipse(x - 4, y - 4, 17, 9, 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9aa39b';
  }

  // Roads: dark casing, pale dirt, worn wheel ruts.
  for (const road of ROADS) {
    const trace = () => {
      g.beginPath();
      road.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    };
    g.strokeStyle = 'rgba(110,88,50,0.55)'; g.lineWidth = 58; trace(); g.stroke();
    g.strokeStyle = '#d8c08a'; g.lineWidth = 46; trace(); g.stroke();
    g.strokeStyle = 'rgba(160,130,80,0.5)'; g.lineWidth = 5;
    g.setLineDash([26, 30]); trace(); g.stroke(); g.setLineDash([]);
  }

  // Market plaza: cobbled disc with a ring pattern.
  g.fillStyle = '#c9b18c';
  g.beginPath(); g.arc(1060, 1260, 150, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(120,95,60,0.45)';
  for (const r of [52, 96, 140]) {
    g.lineWidth = 5; g.beginPath(); g.arc(1060, 1260, r, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = 'rgba(120,95,60,0.35)';
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 142;
    g.beginPath(); g.arc(1060 + Math.cos(a) * r, 1260 + Math.sin(a) * r, 6 + rand() * 6, 0, Math.PI * 2); g.fill();
  }

  // Bridge decks over the river (rails are drawn live, above travellers).
  for (const b of BRIDGES) {
    const cx = riverCentreX(b.y);
    g.fillStyle = '#a37f4f';
    g.fillRect(cx - RIVER_HALF_WIDTH - 100, b.y - 44, RIVER_HALF_WIDTH * 2 + 200, 88);
    g.fillStyle = '#bb9763';
    for (let px = cx - RIVER_HALF_WIDTH - 96; px < cx + RIVER_HALF_WIDTH + 96; px += 30) {
      g.fillRect(px, b.y - 40, 24, 80);
    }
    g.fillStyle = 'rgba(90,64,34,0.8)';
    g.fillRect(cx - RIVER_HALF_WIDTH - 100, b.y - 48, RIVER_HALF_WIDTH * 2 + 200, 9);
    g.fillRect(cx - RIVER_HALF_WIDTH - 100, b.y + 39, RIVER_HALF_WIDTH * 2 + 200, 9);
  }

  // Speckle: grass tufts, meadow flowers, pebbles — the painterly grain.
  for (let i = 0; i < 2600; i++) {
    const x = rand() * WORLD.width, y = rand() * WORLD.height;
    const t = terrainAt(x, y);
    if (t === 'sea' || t === 'river' || t === 'road' || t === 'bridge') continue;
    if (t === 'meadow' && rand() < 0.34) {
      g.fillStyle = ['#f6e27a', '#f2a7c3', '#ffffff', '#c3a6e8'][Math.floor(rand() * 4)];
      g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fill();
    } else {
      g.strokeStyle = 'rgba(60,100,45,0.5)'; g.lineWidth = 3.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y - 11); g.moveTo(x + 4, y); g.lineTo(x + 8, y - 10); g.stroke();
    }
  }
  return cv;
}

// Scatter the vale's furniture: trees, houses, rocks, lamps, boats. Returns
// drawables plus the collider circles movement tests against.
export function generateValeProps(seed) {
  const rand = makeSeededRandom(seed ^ 0x77c1);
  const trees = [], houses = [], rocks = [], lamps = [], boats = [], colliders = [];
  const clearOfPlaces = (x, y, pad) =>
    LANDMARKS.every((l) => Math.hypot(x - l.x, y - l.y) > pad) &&
    distanceToNearestRoad(x, y) > 84;

  for (let i = 0; i < 7000 && trees.length < 560; i++) {
    const x = 120 + rand() * (WORLD.width - 240);
    const y = 90 + rand() * (WORLD.height - 180);
    const t = terrainAt(x, y);
    const density = t === 'pinewood' ? 0.95 : t === 'meadow' ? 0.13 : t === 'marsh' ? 0.08 : 0;
    if (rand() > density || !clearOfPlaces(x, y, 215)) continue;
    if (trees.some((tr) => Math.hypot(tr.x - x, tr.y - y) < 74)) continue;
    const pine = t === 'pinewood' || rand() < 0.3;
    trees.push({ x, y, s: 0.52 + rand() * 0.42, pine, hue: rand() });
    colliders.push({ x, y: y + 6, r: 17 });
  }

  // Village houses ring the market; a few farms sit out in the fields.
  const roofColours = ['#b5524a', '#c97b4a', '#8a5a44', '#a65d7d', '#5d7d9e'];
  const wallColours = ['#f2e4c8', '#eed9b8', '#f6ecd8', '#e8d2ac'];
  const addHouse = (x, y, s) => {
    houses.push({
      x, y, w: 104 * s, h: 84 * s,
      roof: roofColours[Math.floor(rand() * roofColours.length)],
      wall: wallColours[Math.floor(rand() * wallColours.length)],
      chimney: rand() < 0.7,
    });
    colliders.push({ x, y: y + 14 * s, r: 58 * s });
  };
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + rand() * 0.14;
    const r = 235 + rand() * 150;
    const x = 1060 + Math.cos(a) * r * 1.18, y = 1260 + Math.sin(a) * r * 0.86;
    if (distanceToNearestRoad(x, y) < 96) continue;
    if (houses.some((h) => Math.hypot(h.x - x, h.y - y) < 134)) continue;
    addHouse(x, y, 0.85 + rand() * 0.4);
  }
  for (const [fx, fy] of [[1500, 1420], [2620, 980], [900, 620], [2380, 2050], [3220, 1500], [640, 1620]]) {
    addHouse(fx + (rand() - 0.5) * 90, fy + (rand() - 0.5) * 90, 1.05);
  }
  // Harbour cottages and a second, looser village ring.
  for (const [hx, hy] of [[760, 1860], [860, 2050], [700, 2140], [980, 1960]]) {
    addHouse(hx, hy, 0.9);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.12 + rand() * 0.1;
    const r = 430 + rand() * 130;
    const x = 1060 + Math.cos(a) * r * 1.22, y = 1260 + Math.sin(a) * r * 0.88;
    if (distanceToNearestRoad(x, y) < 100) continue;
    if (houses.some((h) => Math.hypot(h.x - x, h.y - y) < 150)) continue;
    addHouse(x, y, 0.8 + rand() * 0.35);
  }

  for (let i = 0; i < 130; i++) {
    const x = 100 + rand() * (WORLD.width - 200), y = 80 + rand() * (WORLD.height - 160);
    const t = terrainAt(x, y);
    if (t === 'sea' || t === 'river' || t === 'road' || !clearOfPlaces(x, y, 120)) continue;
    rocks.push({ x, y, s: 0.42 + rand() * 0.62, a: rand() * Math.PI });
    if (rocks[rocks.length - 1].s > 0.92) colliders.push({ x, y, r: 20 });
  }

  // Lamps along the main lanes (walked by distance, so spacing is even)
  // and at each bridge end.
  for (const road of ROADS) {
    let sinceLamp = 140 + rand() * 160;
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const segLen = Math.hypot(bx - ax, by - ay);
      for (let d = sinceLamp; d < segLen; d += 360) {
        const t = d / segLen;
        const side = lamps.length % 2 === 0 ? 1 : -1;
        const nx = (-(by - ay) / segLen) * 46 * side;
        const ny = ((bx - ax) / segLen) * 46 * side;
        lamps.push({ x: ax + (bx - ax) * t + nx, y: ay + (by - ay) * t + ny });
        sinceLamp = d + 360 - segLen;
      }
      sinceLamp -= segLen;
      if (sinceLamp < 0) sinceLamp = 360 + sinceLamp % 360;
    }
  }
  for (const b of BRIDGES) {
    const cx = riverCentreX(b.y);
    lamps.push({ x: cx - RIVER_HALF_WIDTH - 92, y: b.y - 58 }, { x: cx + RIVER_HALF_WIDTH + 92, y: b.y - 58 });
  }

  // Fishing boats moored off the harbour and the lighthouse rocks.
  for (const [bx, by, a] of [[330, 1880, 0.4], [290, 2030, -0.3], [380, 2140, 0.9], [250, 520, 0.2], [300, 700, -0.6]]) {
    boats.push({ x: bx, y: by, a, hull: ['#b5524a', '#3d7d9e', '#c98a3d'][Math.floor(rand() * 3)] });
  }

  return { trees, houses, rocks, lamps, boats, colliders };
}

// Brass compass-rose tokens hide off the roads, rewarding detours.
export function generateCompassTokens(seed) {
  const rand = makeSeededRandom(seed ^ 0x3d9f);
  const tokens = [];
  for (let i = 0; i < 900 && tokens.length < TOKEN_COUNT; i++) {
    const x = 200 + rand() * (WORLD.width - 400);
    const y = 140 + rand() * (WORLD.height - 280);
    const t = terrainAt(x, y);
    if (t === 'sea' || t === 'river' || t === 'road' || t === 'bridge') continue;
    if (distanceToNearestRoad(x, y) < 95) continue;
    if (tokens.some((tk) => Math.hypot(tk.x - x, tk.y - y) < 330)) continue;
    tokens.push({ x, y, taken: false, spin: rand() * Math.PI * 2 });
  }
  return tokens;
}
