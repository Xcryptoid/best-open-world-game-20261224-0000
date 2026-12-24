// landmarks.js — the seven named places, each drawn as a tall readable
// silhouette so it pulls the eye across the vale and reads at map scale:
// striped lighthouse, turning windmill, domed observatory, market fountain,
// tidemill wheel, standing stones and the harbour crane.

function softShadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(40,60,35,0.28)';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}

export function drawGullspireLighthouse(g, x, y, time, dusk) {
  softShadow(g, x, y + 16, 86, 22);
  // Rocks and the keeper's cottage.
  g.fillStyle = '#8d9490';
  for (const [dx, dy, r] of [[-72, 8, 34], [66, 12, 40], [-30, 20, 30], [34, 22, 26]]) {
    g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.55, 0.2, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#f2e4c8'; g.fillRect(x + 52, y - 44, 76, 52);
  g.fillStyle = '#b5524a';
  g.beginPath(); g.moveTo(x + 44, y - 44); g.lineTo(x + 90, y - 78); g.lineTo(x + 136, y - 44); g.closePath(); g.fill();
  g.fillStyle = '#ffe9a8'; g.fillRect(x + 78, y - 32, 18, 20);
  // Rotating beam, stronger as light fades.
  const beamA = time * 0.35;
  const beamAlpha = 0.10 + dusk * 0.30;
  for (const dir of [0, Math.PI]) {
    const a = beamA + dir;
    const grad = g.createLinearGradient(x, y - 238, x + Math.cos(a) * 430, y - 238 + Math.sin(a) * 120);
    grad.addColorStop(0, `rgba(255,240,180,${beamAlpha})`);
    grad.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x, y - 238);
    g.lineTo(x + Math.cos(a) * 430 - Math.sin(a) * 46, y - 238 + Math.sin(a) * 120 - Math.cos(a) * 12);
    g.lineTo(x + Math.cos(a) * 430 + Math.sin(a) * 46, y - 238 + Math.sin(a) * 120 + Math.cos(a) * 12);
    g.closePath(); g.fill();
  }
  // Striped tapered tower.
  const towerH = 232, baseW = 74, topW = 46;
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5, t1 = (i + 1) / 5;
    const w0 = baseW + (topW - baseW) * t0, w1 = baseW + (topW - baseW) * t1;
    g.fillStyle = i % 2 === 0 ? '#e4572e' : '#fdf6e9';
    g.beginPath();
    g.moveTo(x - w0 / 2, y - towerH * t0);
    g.lineTo(x + w0 / 2, y - towerH * t0);
    g.lineTo(x + w1 / 2, y - towerH * t1);
    g.lineTo(x - w1 / 2, y - towerH * t1);
    g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,0.10)';
  g.beginPath(); g.moveTo(x + 6, y); g.lineTo(x + baseW / 2, y); g.lineTo(x + topW / 2, y - towerH); g.lineTo(x + 4, y - towerH); g.closePath(); g.fill();
  g.fillStyle = '#5a3d2b'; g.fillRect(x - 11, y - 42, 22, 42); // door
  g.fillStyle = '#ffe9a8'; g.fillRect(x - 8, y - 150, 16, 20); g.fillRect(x - 8, y - 96, 16, 20);
  // Gallery, lamp room, cap.
  g.fillStyle = '#3d4a55'; g.fillRect(x - 40, y - towerH - 12, 80, 14);
  g.fillStyle = '#ffe9a8'; g.fillRect(x - 24, y - towerH - 48, 48, 38);
  g.strokeStyle = '#3d4a55'; g.lineWidth = 5; g.strokeRect(x - 24, y - towerH - 48, 48, 38);
  g.fillStyle = '#e4572e';
  g.beginPath(); g.moveTo(x - 34, y - towerH - 48); g.lineTo(x, y - towerH - 86); g.lineTo(x + 34, y - towerH - 48); g.closePath(); g.fill();
  const glow = g.createRadialGradient(x, y - towerH - 29, 2, x, y - towerH - 29, 66);
  glow.addColorStop(0, `rgba(255,244,190,${0.55 + dusk * 0.4})`);
  glow.addColorStop(1, 'rgba(255,244,190,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(x, y - towerH - 29, 66, 0, Math.PI * 2); g.fill();
}

export function drawBarleycornWindmill(g, x, y, time) {
  softShadow(g, x, y + 14, 92, 22);
  // Hay bales and a fence line.
  g.fillStyle = '#e3c46a';
  for (const [dx, dy] of [[-118, 22], [112, 30], [86, 52]]) {
    g.beginPath(); g.ellipse(x + dx, y + dy, 30, 20, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(150,115,40,0.6)'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(x + dx, y + dy, 18, 11, 0, 0, Math.PI * 2); g.stroke();
  }
  // Tapered stone tower with a thatched cap.
  g.fillStyle = '#e8dcc0';
  g.beginPath(); g.moveTo(x - 58, y); g.lineTo(x - 38, y - 178); g.lineTo(x + 38, y - 178); g.lineTo(x + 58, y); g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.09)';
  g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 58, y); g.lineTo(x + 38, y - 178); g.lineTo(x + 6, y - 178); g.closePath(); g.fill();
  g.fillStyle = '#8a6a42';
  g.beginPath(); g.moveTo(x - 52, y - 172); g.lineTo(x, y - 238); g.lineTo(x + 52, y - 172); g.closePath(); g.fill();
  g.fillStyle = '#5a3d2b'; g.fillRect(x - 13, y - 52, 26, 52);
  g.fillStyle = '#ffe9a8'; g.fillRect(x - 9, y - 128, 18, 22);
  // Four lattice sails turning slowly in the vale wind.
  const hubY = y - 196, a0 = time * 0.22;
  g.strokeStyle = '#6e5233'; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i * Math.PI) / 2 + 0.4;
    const tipX = x + Math.cos(a) * 128, tipY = hubY + Math.sin(a) * 128;
    g.lineWidth = 9;
    g.beginPath(); g.moveTo(x, hubY); g.lineTo(tipX, tipY); g.stroke();
    // Sail cloth panel offset from the spar.
    const px = -Math.sin(a), py = Math.cos(a);
    g.fillStyle = 'rgba(253,246,233,0.92)';
    g.beginPath();
    g.moveTo(x + Math.cos(a) * 34, hubY + Math.sin(a) * 34);
    g.lineTo(tipX, tipY);
    g.lineTo(tipX + px * 40, tipY + py * 40);
    g.lineTo(x + Math.cos(a) * 34 + px * 40, hubY + Math.sin(a) * 34 + py * 40);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(110,82,51,0.7)'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = '#6e5233';
  }
  g.fillStyle = '#5a3d2b'; g.beginPath(); g.arc(x, hubY, 13, 0, Math.PI * 2); g.fill();
}

export function drawVesperObservatory(g, x, y, time, dusk) {
  softShadow(g, x, y + 16, 118, 26);
  // Stone drum building.
  g.fillStyle = '#cfd4d8'; g.fillRect(x - 92, y - 96, 184, 96);
  g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x + 30, y - 96, 62, 96);
  g.strokeStyle = 'rgba(90,100,110,0.35)'; g.lineWidth = 3;
  for (let ly = y - 72; ly < y; ly += 24) { g.beginPath(); g.moveTo(x - 92, ly); g.lineTo(x + 92, ly); g.stroke(); }
  g.fillStyle = '#46586a'; g.fillRect(x - 13, y - 56, 26, 56);
  g.fillStyle = '#ffe9a8';
  g.fillRect(x - 70, y - 66, 20, 26); g.fillRect(x + 50, y - 66, 20, 26);
  // Copper dome with its slit open to the sky.
  const domeGrad = g.createLinearGradient(x - 96, y - 96, x + 96, y - 210);
  domeGrad.addColorStop(0, '#7fb3a8'); domeGrad.addColorStop(0.55, '#5b968c'); domeGrad.addColorStop(1, '#477a72');
  g.fillStyle = domeGrad;
  g.beginPath(); g.arc(x, y - 96, 96, Math.PI, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(40,80,74,0.5)'; g.lineWidth = 4;
  for (const t of [-0.6, -0.3, 0.3, 0.6]) {
    g.beginPath(); g.ellipse(x, y - 96, Math.abs(t) * 150 + 8, 96, 0, Math.PI, Math.PI * 2); g.stroke();
  }
  g.fillStyle = '#2c3e4a';
  g.beginPath(); g.moveTo(x + 6, y - 192); g.lineTo(x + 40, y - 186); g.lineTo(x + 34, y - 96); g.lineTo(x + 4, y - 96); g.closePath(); g.fill();
  // Telescope tube poking from the slit, tracking slowly.
  const sway = Math.sin(time * 0.12) * 6;
  g.save(); g.translate(x + 22, y - 150); g.rotate(-0.62 + sway * 0.004);
  g.fillStyle = '#d9a441'; g.fillRect(0, -11, 104, 22);
  g.fillStyle = '#8a6420'; g.fillRect(88, -14, 18, 28);
  g.fillStyle = '#bfe3f2'; g.fillRect(102, -10, 6, 20);
  g.restore();
  if (dusk > 0.25) { // early stars over the dome
    g.fillStyle = `rgba(255,255,240,${(dusk - 0.25) * 0.9})`;
    for (let i = 0; i < 14; i++) {
      const sx = x - 190 + ((i * 67) % 380), sy = y - 300 + ((i * 41) % 110);
      g.beginPath(); g.arc(sx, sy, 2.6, 0, Math.PI * 2); g.fill();
    }
  }
}

// Market stalls are placed around the plaza and drawn as sorted props.
export const MARKET_STALLS = [
  { dx: -150, dy: -88, awning: '#c94f6d' }, { dx: 150, dy: -88, awning: '#3d8b8b' },
  { dx: -178, dy: 36, awning: '#d9a441' }, { dx: 178, dy: 36, awning: '#7a9e43' },
  { dx: -96, dy: 118, awning: '#5b7fb8' }, { dx: 96, dy: 118, awning: '#c96a4a' },
  { dx: 0, dy: -148, awning: '#8a6fb8' },
];

export function drawMarketStall(g, x, y, awning) {
  softShadow(g, x, y + 12, 62, 15);
  g.fillStyle = '#8a6a42'; g.fillRect(x - 52, y - 30, 104, 34); // counter
  g.fillStyle = '#6e5233'; g.fillRect(x - 52, y - 30, 104, 9);
  // Goods: fruit piles and jars.
  const goods = ['#e4572e', '#f2c14e', '#7a9e43', '#c94f6d', '#f2e4c8'];
  for (let i = 0; i < 5; i++) {
    g.fillStyle = goods[i];
    g.beginPath(); g.arc(x - 38 + i * 19, y - 36, 10, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x - 33 + i * 19, y - 44, 8, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = '#6e5233'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 56, y + 4); g.lineTo(x - 56, y - 82); g.moveTo(x + 56, y + 4); g.lineTo(x + 56, y - 82); g.stroke();
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 === 0 ? awning : '#fdf6e9';
    const ax = x - 66 + i * 22;
    g.beginPath();
    g.moveTo(ax, y - 78); g.lineTo(ax + 22, y - 78); g.lineTo(ax + 16, y - 108); g.lineTo(ax + 6, y - 108);
    g.closePath(); g.fill();
  }
  g.fillStyle = awning; g.fillRect(x - 66, y - 80, 132, 8);
}

export function drawMarketFountain(g, x, y, time) {
  softShadow(g, x, y + 12, 66, 16);
  g.fillStyle = '#aeb8bc';
  g.beginPath(); g.ellipse(x, y, 60, 30, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#57b6cf';
  g.beginPath(); g.ellipse(x, y - 5, 50, 23, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 3.4;
  for (let i = 0; i < 3; i++) {
    const r = 14 + ((time * 22 + i * 15) % 34);
    g.globalAlpha = 1 - r / 52;
    g.beginPath(); g.ellipse(x, y - 5, r, r * 0.45, 0, 0, Math.PI * 2); g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#98a4a8'; g.fillRect(x - 8, y - 58, 16, 54);
  g.beginPath(); g.ellipse(x, y - 58, 26, 12, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(190,235,250,0.9)'; g.lineWidth = 4; g.lineCap = 'round';
  for (const dir of [-1, 1]) {
    g.beginPath();
    g.moveTo(x, y - 66);
    g.quadraticCurveTo(x + dir * 30, y - 88, x + dir * 42, y - 18);
    g.stroke();
  }
  g.fillStyle = '#d9a441'; g.beginPath(); g.arc(x, y - 74, 8, 0, Math.PI * 2); g.fill();
}

export function drawOldTidemill(g, x, y, time) {
  softShadow(g, x, y + 16, 110, 24);
  // Mill house.
  g.fillStyle = '#e8d9bc'; g.fillRect(x - 86, y - 118, 150, 118);
  g.fillStyle = 'rgba(0,0,0,0.09)'; g.fillRect(x + 22, y - 118, 42, 118);
  g.fillStyle = '#7a9e43';
  g.beginPath(); g.moveTo(x - 100, y - 116); g.lineTo(x - 11, y - 186); g.lineTo(x + 78, y - 116); g.closePath(); g.fill();
  g.fillStyle = '#5a3d2b'; g.fillRect(x - 46, y - 56, 28, 56);
  g.fillStyle = '#ffe9a8'; g.fillRect(x - 74, y - 92, 22, 26); g.fillRect(x + 14, y - 92, 22, 26);
  g.fillStyle = '#b5524a'; g.fillRect(x + 34, y - 168, 20, 44); // chimney
  // The great wheel, turning in the mill race west of the house.
  const wx = x - 128, wy = y - 66, wr = 72, a0 = time * 0.5;
  g.fillStyle = 'rgba(70,150,175,0.5)';
  g.beginPath(); g.ellipse(wx, y + 8, 84, 20, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#6e5233'; g.lineWidth = 11;
  g.beginPath(); g.arc(wx, wy, wr, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 6;
  g.beginPath(); g.arc(wx, wy, wr - 26, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = a0 + (i * Math.PI) / 4;
    g.lineWidth = 7;
    g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr); g.stroke();
    // Paddle board at the rim.
    g.save();
    g.translate(wx + Math.cos(a) * wr, wy + Math.sin(a) * wr);
    g.rotate(a + Math.PI / 2);
    g.fillStyle = '#8a6a42'; g.fillRect(-19, -7, 38, 14);
    g.restore();
  }
  g.fillStyle = '#5a3d2b'; g.beginPath(); g.arc(wx, wy, 14, 0, Math.PI * 2); g.fill();
  // Sacks and barrels by the door.
  g.fillStyle = '#cbb27f';
  for (const [dx, dy] of [[86, -8], [112, 4], [98, -30]]) {
    g.beginPath(); g.ellipse(x + dx, y + dy, 20, 16, 0, 0, Math.PI * 2); g.fill();
  }
}

export function drawNineSistersStones(g, x, y, time, dusk) {
  softShadow(g, x, y + 22, 150, 30);
  // Worn ring path.
  g.strokeStyle = 'rgba(190,175,140,0.75)'; g.lineWidth = 20;
  g.beginPath(); g.ellipse(x, y + 6, 128, 62, 0, 0, Math.PI * 2); g.stroke();
  const stones = [
    [-128, -6, 118, -0.06], [-92, -52, 142, 0.05], [-34, -72, 104, -0.03],
    [34, -72, 150, 0.04], [94, -48, 112, -0.05], [128, 2, 132, 0.06],
    [78, 44, 88, -0.04], [-78, 46, 96, 0.03],
  ];
  // Back stones first, then the altar, then the front pair.
  const drawStone = ([dx, dy, h, lean]) => {
    g.save(); g.translate(x + dx, y + dy); g.rotate(lean);
    const grad = g.createLinearGradient(-24, 0, 24, 0);
    grad.addColorStop(0, '#9aa39e'); grad.addColorStop(0.6, '#7e8a84'); grad.addColorStop(1, '#66736c');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-25, 0); g.lineTo(-20, -h + 16); g.quadraticCurveTo(0, -h - 12, 20, -h + 14);
    g.lineTo(25, 0); g.closePath(); g.fill();
    g.fillStyle = 'rgba(110,150,90,0.75)'; // moss cap
    g.beginPath(); g.ellipse(0, -h + 12, 19, 9, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(190,220,255,${0.25 + dusk * 0.55})`; g.lineWidth = 3.4;
    g.beginPath(); g.arc(0, -h * 0.55, 9, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(0, -h * 0.55 - 14); g.lineTo(0, -h * 0.55 + 14); g.stroke();
    g.restore();
  };
  stones.slice(0, 6).forEach(drawStone);
  // Altar slab with a softly glowing bowl.
  g.fillStyle = '#8d9791'; g.fillRect(x - 44, y - 26, 88, 26);
  g.fillStyle = '#79857e'; g.fillRect(x - 54, y - 38, 108, 14);
  const flicker = 0.75 + Math.sin(time * 7) * 0.12 + Math.sin(time * 13.7) * 0.08;
  const glow = g.createRadialGradient(x, y - 48, 2, x, y - 48, 58);
  glow.addColorStop(0, `rgba(255,190,110,${0.65 * flicker})`);
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(x, y - 48, 58, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffb35c';
  g.beginPath(); g.ellipse(x, y - 48, 9, 14 * flicker, 0, 0, Math.PI * 2); g.fill();
  stones.slice(6).forEach(drawStone);
}

export function drawHarbourCrane(g, x, y, time) {
  // Pier reaching into the sea, warehouse behind.
  g.fillStyle = '#9a7a52'; g.fillRect(x - 300, y - 26, 320, 54);
  g.fillStyle = 'rgba(90,64,34,0.65)';
  for (let px = x - 292; px < x + 12; px += 34) g.fillRect(px, y - 26, 5, 54);
  g.fillStyle = '#6e5233';
  for (const dx of [-288, -210, -132, -54]) g.fillRect(x + dx, y + 20, 16, 40);
  g.fillStyle = '#d8c8a8'; g.fillRect(x + 66, y - 108, 168, 108);
  g.fillStyle = '#2e8b8b';
  g.beginPath(); g.moveTo(x + 52, y - 106); g.lineTo(x + 150, y - 168); g.lineTo(x + 248, y - 106); g.closePath(); g.fill();
  g.fillStyle = '#5a3d2b'; g.fillRect(x + 124, y - 66, 52, 66);
  g.fillStyle = '#ffe9a8'; g.fillRect(x + 84, y - 88, 24, 28); g.fillRect(x + 196, y - 88, 24, 28);
  softShadow(g, x - 40, y + 18, 70, 18);
  // Timber crane: mast, jib over the water, rope and a swinging crate.
  g.strokeStyle = '#6e5233'; g.lineCap = 'round';
  g.lineWidth = 17;
  g.beginPath(); g.moveTo(x - 58, y + 6); g.lineTo(x - 30, y - 218); g.stroke();
  g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x - 30, y - 218); g.stroke();
  g.lineWidth = 13;
  g.beginPath(); g.moveTo(x - 30, y - 218); g.lineTo(x - 238, y - 262); g.stroke();
  g.lineWidth = 6; g.strokeStyle = 'rgba(90,64,34,0.8)';
  g.beginPath(); g.moveTo(x - 30, y - 218); g.lineTo(x - 238, y - 262); g.stroke();
  g.beginPath(); g.moveTo(x - 30, y - 218); g.lineTo(x + 44, y - 30); g.stroke();
  const swing = Math.sin(time * 0.7) * 12;
  const hookX = x - 222 + swing, hookY = y - 128 + Math.abs(Math.sin(time * 0.7)) * 6;
  g.strokeStyle = '#4a3a28'; g.lineWidth = 4.4;
  g.beginPath(); g.moveTo(x - 230, y - 260); g.lineTo(hookX, hookY - 34); g.stroke();
  g.fillStyle = '#b08c5a'; g.fillRect(hookX - 30, hookY - 34, 60, 52);
  g.strokeStyle = '#7d5f38'; g.lineWidth = 5; g.strokeRect(hookX - 30, hookY - 34, 60, 52);
  g.beginPath(); g.moveTo(hookX - 30, hookY - 34); g.lineTo(hookX + 30, hookY + 18);
  g.moveTo(hookX + 30, hookY - 34); g.lineTo(hookX - 30, hookY + 18); g.stroke();
  // Crates and barrels stacked on the quay.
  for (const [dx, dy, s] of [[-96, 30, 44], [-46, 38, 38], [-74, -6, 36]]) {
    g.fillStyle = '#bb9763'; g.fillRect(x + dx, y + dy - s, s, s);
    g.strokeStyle = '#7d5f38'; g.lineWidth = 4; g.strokeRect(x + dx, y + dy - s, s, s);
  }
  g.fillStyle = '#8a5a44';
  for (const dx of [36, 70]) {
    g.beginPath(); g.ellipse(x + dx, y + 26, 17, 22, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(60,40,25,0.7)'; g.lineWidth = 3.4;
    g.beginPath(); g.ellipse(x + dx, y + 26, 17, 8, 0, 0, Math.PI); g.stroke();
  }
}

// Dispatch table so render.js stays a simple sorted-entity walk.
export const LANDMARK_DRAWERS = {
  lighthouse: drawGullspireLighthouse,
  windmill: drawBarleycornWindmill,
  observatory: drawVesperObservatory,
  market: drawMarketFountain,
  mill: drawOldTidemill,
  stones: drawNineSistersStones,
  harbour: drawHarbourCrane,
};

// Collider circles for the big structures (movement slides around them).
export const LANDMARK_COLLIDERS = [
  { id: 'lighthouse', dx: 0, dy: -6, r: 46 },
  { id: 'windmill', dx: 0, dy: -4, r: 56 },
  { id: 'observatory', dx: 0, dy: -20, r: 96 },
  { id: 'market', dx: 0, dy: 0, r: 62 },
  { id: 'mill', dx: -10, dy: -16, r: 92 },
  { id: 'stones', dx: 0, dy: -8, r: 58 },
  { id: 'harbour', dx: 150, dy: -24, r: 92 },
];
