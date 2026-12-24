// world-data.js — the fixed geography of the Saltmere vale: bounds, landmarks,
// the road network, the delivery chain and the seeded random generator.
// Everything here is data plus tiny pure helpers; no drawing, no DOM.

export const WORLD = { width: 3600, height: 2400 };

// A small deterministic generator (mulberry32) so a seed always grows the
// same vale: same trees, same tokens, same villagers.
export function makeSeededRandom(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampValue(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerpValue(a, b, t) { return a + (b - a) * t; }
export function distanceBetween(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }

// The seven named places of the vale. `stamp` is the discovery-log entry;
// `tint` colours its map pin and label.
export const LANDMARKS = [
  { id: 'lighthouse', name: 'Gullspire Lighthouse', short: 'Lighthouse', x: 470, y: 440, tint: '#e4572e', stamp: 'Gullspire' },
  { id: 'windmill', name: 'Barleycorn Windmill', short: 'Windmill', x: 1460, y: 500, tint: '#d9a441', stamp: 'Windmill' },
  { id: 'observatory', name: 'Vesper Observatory', short: 'Observatory', x: 3060, y: 430, tint: '#5b7fb8', stamp: 'Observatory' },
  { id: 'market', name: 'Saltmere Market Square', short: 'Market', x: 1060, y: 1260, tint: '#c94f6d', stamp: 'Market' },
  { id: 'mill', name: 'Old Tidemill Wheel', short: 'Tidemill', x: 2230, y: 1090, tint: '#7a9e43', stamp: 'Tidemill' },
  { id: 'stones', name: 'The Nine Sisters Stones', short: 'Stones', x: 2780, y: 1780, tint: '#8a6fb8', stamp: 'Stones' },
  { id: 'harbour', name: 'Lowwater Harbour Crane', short: 'Harbour', x: 560, y: 1970, tint: '#2e8b8b', stamp: 'Harbour' },
];

export function landmarkById(id) { return LANDMARKS.find((l) => l.id === id); }

// The river runs north to south down the middle of the vale. Its centre line
// wanders; two stone bridges and one marshy ford are the ways across, and
// choosing between them is the vale's main route decision.
export function riverCentreX(y) { return 1920 + 250 * Math.sin(y / 680 + 1.1); }
export const RIVER_HALF_WIDTH = 62;
export const BRIDGES = [
  { id: 'north-bridge', name: 'Heron Bridge', y: 620 },
  { id: 'south-bridge', name: 'Ferryfoot Bridge', y: 1690 },
];
export const FORD = { id: 'reed-ford', name: 'Reed Ford', y: 1160 };

// The west coast: sea, then beach, then grass.
export function coastLineX(y) { return 300 + 95 * Math.sin(y / 520 + 0.6) + 40 * Math.sin(y / 210); }

// Roads are polylines between places. Riding them is faster than cutting
// across country, so the network is a real choice, not decoration.
export const ROADS = [
  // Harbour up the coast road to the market, then on to the lighthouse.
  [[560, 1970], [720, 1720], [880, 1480], [1060, 1260], [920, 1020], [720, 760], [560, 560], [470, 470]],
  // Market north-east to the windmill, east to Heron Bridge, on to the observatory.
  [[1060, 1260], [1180, 980], [1320, 720], [1460, 520], [1700, 560], [1935, 620], [2250, 600], [2620, 520], [3060, 450]],
  // Market east to Reed Ford and the tidemill.
  [[1060, 1260], [1400, 1210], [1720, 1170], [1955, 1160], [2230, 1090]],
  // Tidemill south-east to the stones; stones west to Ferryfoot Bridge and the market.
  [[2230, 1090], [2480, 1380], [2780, 1760]],
  [[2780, 1780], [2400, 1720], [2050, 1690], [1680, 1580], [1320, 1400], [1060, 1280]],
  // Harbour east along the south lane to Ferryfoot Bridge.
  [[560, 1970], [980, 1880], [1420, 1780], [1800, 1700], [2050, 1690]],
  // Windmill south lane down to the ford road (a cross-country shortcut link).
  [[1460, 520], [1480, 860], [1520, 1180]],
  // Observatory south through the pines to the stones.
  [[3060, 450], [2980, 900], [2900, 1350], [2780, 1760]],
];

export function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clampValue(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// How far a point is from the nearest road centre line. Answered from a
// precomputed 25px grid (built once) so terrain painting and prop scatter
// stay fast; the approximation is well inside the road's own width.
let roadDistanceGrid = null;
const ROAD_GRID_CELL = 25;
function buildRoadDistanceGrid() {
  const cols = Math.ceil(WORLD.width / ROAD_GRID_CELL) + 1;
  const rows = Math.ceil(WORLD.height / ROAD_GRID_CELL) + 1;
  const grid = new Float32Array(cols * rows);
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const x = gx * ROAD_GRID_CELL, y = gy * ROAD_GRID_CELL;
      let best = Infinity;
      for (const road of ROADS) {
        for (let i = 0; i + 1 < road.length; i++) {
          const d = distanceToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]);
          if (d < best) best = d;
        }
      }
      grid[gy * cols + gx] = best;
    }
  }
  return { grid, cols, rows };
}
export function distanceToNearestRoad(x, y) {
  if (!roadDistanceGrid) roadDistanceGrid = buildRoadDistanceGrid();
  const { grid, cols, rows } = roadDistanceGrid;
  const gx = clampValue(Math.round(x / ROAD_GRID_CELL), 0, cols - 1);
  const gy = clampValue(Math.round(y / ROAD_GRID_CELL), 0, rows - 1);
  return grid[gy * cols + gx];
}

// The delivery chain. Each job: collect a parcel at one landmark, carry it
// to another. `parSeconds` is the gentle target for the coin bonus; the
// route choice (bridge, ford, road, cross-country) is how you beat it.
export const DELIVERY_CHAIN = [
  { id: 'lamp-oil', parcel: 'a cask of lamp oil', from: 'market', to: 'lighthouse', parSeconds: 75, coins: 40,
    ask: 'The Gullspire lamp is thirsty. Carry this oil up the coast road.' },
  { id: 'tide-charts', parcel: 'the keeper’s tide charts', from: 'lighthouse', to: 'harbour', parSeconds: 85, coins: 45,
    ask: 'Charts for the harbourmaster, before the evening tide turns.' },
  { id: 'sailcloth', parcel: 'a roll of sailcloth', from: 'harbour', to: 'mill', parSeconds: 110, coins: 60,
    ask: 'Sailcloth for the tidemill. Bridge or ford — your call, courier.' },
  { id: 'lens-crate', parcel: 'a crated telescope lens', from: 'mill', to: 'observatory', parSeconds: 95, coins: 65,
    ask: 'Mind the lens. The observatory dome is waiting on it.' },
  { id: 'star-tablets', parcel: 'the star tablets', from: 'observatory', to: 'stones', parSeconds: 85, coins: 60,
    ask: 'Tablets for the Nine Sisters, to be read under open sky.' },
  { id: 'bunting', parcel: 'festival bunting', from: 'stones', to: 'market', parSeconds: 105, coins: 80,
    ask: 'Bunting for market day. Bring it home, Wren.' },
];

// Villager names and the lanes they stroll.
export const VILLAGER_NAMES = ['Mabel', 'Tommas', 'Priya', 'Old Fen', 'Suki', 'Bram', 'Ines', 'Cato', 'Lotte', 'Rune', 'Ada', 'Silas', 'Noor', 'Pell'];
export const VILLAGER_COATS = ['#b5524a', '#4a7ab5', '#5d9e6e', '#c98a3d', '#7d5ba6', '#3d8b8b', '#a65d7d', '#6e7f3d'];

export const TOKEN_COUNT = 24;       // brass compass-rose tokens scattered off-road
export const STAMP_RADIUS = 170;     // how close counts as "visited" for the log
export const REACH_RADIUS = 95;      // how close counts for pickup / delivery
