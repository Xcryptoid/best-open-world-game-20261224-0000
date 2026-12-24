// props.js — the vale's everyday furniture: pines and round trees, village
// houses with smoking chimneys, rocks, lane lamps, fishing boats and the
// brass compass-rose tokens that reward leaving the road.

export function drawValeTree(g, tree, time) {
  const { x, y, s } = tree;
  g.fillStyle = 'rgba(40,60,35,0.26)';
  g.beginPath(); g.ellipse(x + 8 * s, y + 8 * s, 34 * s, 11 * s, 0, 0, Math.PI * 2); g.fill();
  const sway = Math.sin(time * 0.9 + x * 0.01 + y * 0.013) * 2.4 * s;
  g.fillStyle = '#6e4a2f';
  g.fillRect(x - 6 * s, y - 34 * s, 12 * s, 36 * s);
  if (tree.pine) {
    const greens = ['#3d6e42', '#477a4a', '#548a52'];
    for (let i = 0; i < 3; i++) {
      const w = (56 - i * 13) * s, topY = y - (58 + i * 40) * s, botY = y - (24 + i * 40) * s;
      g.fillStyle = greens[i];
      g.beginPath();
      g.moveTo(x - w + sway * (i + 1) * 0.4, botY);
      g.lineTo(x + sway * (i + 1) * 0.6, topY);
      g.lineTo(x + w + sway * (i + 1) * 0.4, botY);
      g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(255,240,190,0.20)';
    g.beginPath();
    g.moveTo(x + sway * 1.8, y - 138 * s);
    g.lineTo(x + 26 * s, y - 60 * s);
    g.lineTo(x + 4 * s, y - 60 * s);
    g.closePath(); g.fill();
  } else {
    const blobs = [[0, -86, 46], [-36, -62, 34], [36, -62, 34], [-16, -104, 32], [18, -102, 30]];
    const greens = ['#5d9e52', '#6cae5c', '#7dbc68'];
    blobs.forEach(([dx, dy, r], i) => {
      g.fillStyle = greens[(i + Math.floor(tree.hue * 3)) % 3];
      g.beginPath(); g.arc(x + dx * s + sway, y + dy * s, r * s, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = 'rgba(255,246,200,0.28)';
    g.beginPath(); g.arc(x - 14 * s + sway, y - 102 * s, 20 * s, 0, Math.PI * 2); g.fill();
    if (tree.hue > 0.86) { // orchard fruit
      g.fillStyle = '#e4572e';
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + tree.hue * 9;
        g.beginPath();
        g.arc(x + Math.cos(a) * 36 * s + sway, y - 78 * s + Math.sin(a) * 26 * s, 5.4 * s, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
}

export function drawVillageHouse(g, house, time) {
  const { x, y, w, h } = house;
  g.fillStyle = 'rgba(40,60,35,0.26)';
  g.beginPath(); g.ellipse(x + 10, y + h * 0.32, w * 0.58, 15, 0, 0, Math.PI * 2); g.fill();
  // Walls with timber framing.
  g.fillStyle = house.wall;
  g.fillRect(x - w / 2, y - h * 0.62, w, h * 0.94);
  g.fillStyle = 'rgba(0,0,0,0.08)';
  g.fillRect(x + w * 0.18, y - h * 0.62, w * 0.32, h * 0.94);
  g.strokeStyle = 'rgba(110,82,51,0.55)'; g.lineWidth = 4;
  g.strokeRect(x - w / 2, y - h * 0.62, w, h * 0.94);
  g.beginPath();
  g.moveTo(x - w / 2, y - h * 0.18); g.lineTo(x + w / 2, y - h * 0.18);
  g.moveTo(x, y - h * 0.62); g.lineTo(x, y + h * 0.32);
  g.stroke();
  // Roof with a lit dormer.
  g.fillStyle = house.roof;
  g.beginPath();
  g.moveTo(x - w * 0.62, y - h * 0.58);
  g.lineTo(x, y - h * 1.28);
  g.lineTo(x + w * 0.62, y - h * 0.58);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.14)';
  g.beginPath();
  g.moveTo(x, y - h * 1.28); g.lineTo(x + w * 0.62, y - h * 0.58); g.lineTo(x, y - h * 0.58);
  g.closePath(); g.fill();
  g.fillStyle = '#ffe9a8';
  g.fillRect(x - w * 0.34, y - h * 0.44, w * 0.17, h * 0.24);
  g.fillRect(x + w * 0.17, y - h * 0.44, w * 0.17, h * 0.24);
  g.fillStyle = '#5a3d2b';
  g.fillRect(x - w * 0.09, y - h * 0.14, w * 0.18, h * 0.46);
  g.fillStyle = '#d9a441';
  g.beginPath(); g.arc(x + w * 0.05, y + h * 0.08, 3.6, 0, Math.PI * 2); g.fill();
  if (house.chimney) {
    g.fillStyle = '#9a6a58';
    g.fillRect(x + w * 0.26, y - h * 1.22, w * 0.15, h * 0.4);
    // Drifting woodsmoke puffs.
    for (let i = 0; i < 3; i++) {
      const t = ((time * 0.16 + i / 3 + x * 0.001) % 1);
      g.fillStyle = `rgba(245,245,248,${0.5 * (1 - t)})`;
      g.beginPath();
      g.arc(x + w * 0.33 + t * 34, y - h * 1.26 - t * 52, 7 + t * 15, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Flower box under the windows.
  g.fillStyle = '#c94f6d';
  for (let i = 0; i < 5; i++) {
    g.beginPath(); g.arc(x - w * 0.32 + i * w * 0.045, y - h * 0.16, 4.4, 0, Math.PI * 2); g.fill();
  }
}

export function drawValeRock(g, rock) {
  const { x, y, s, a } = rock;
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = 'rgba(40,60,35,0.24)';
  g.beginPath(); g.ellipse(5 * s, 7 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#969f99';
  g.beginPath();
  g.moveTo(-30 * s, 6 * s); g.lineTo(-18 * s, -20 * s); g.lineTo(6 * s, -30 * s);
  g.lineTo(28 * s, -12 * s); g.lineTo(30 * s, 7 * s); g.closePath(); g.fill();
  g.fillStyle = '#aeb6b0';
  g.beginPath();
  g.moveTo(-18 * s, -20 * s); g.lineTo(6 * s, -30 * s); g.lineTo(12 * s, -8 * s); g.lineTo(-8 * s, -4 * s);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(110,150,90,0.8)';
  g.beginPath(); g.ellipse(-6 * s, -24 * s, 13 * s, 6 * s, -0.3, 0, Math.PI * 2); g.fill();
  g.restore();
}

export function drawLaneLamp(g, lamp, dusk) {
  const { x, y } = lamp;
  g.strokeStyle = '#3d4a55'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 74); g.stroke();
  g.fillStyle = '#3d4a55';
  g.beginPath(); g.moveTo(x - 15, y - 86); g.lineTo(x, y - 104); g.lineTo(x + 15, y - 86); g.closePath(); g.fill();
  const glowR = 30 + dusk * 64;
  const glow = g.createRadialGradient(x, y - 76, 2, x, y - 76, glowR);
  glow.addColorStop(0, `rgba(255,226,150,${0.35 + dusk * 0.5})`);
  glow.addColorStop(1, 'rgba(255,226,150,0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(x, y - 76, glowR, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffe9a8'; g.fillRect(x - 9, y - 86, 18, 20);
  g.strokeStyle = '#3d4a55'; g.lineWidth = 3.4; g.strokeRect(x - 9, y - 86, 18, 20);
}

export function drawFishingBoat(g, boat, time) {
  const bob = Math.sin(time * 1.1 + boat.x * 0.02) * 4;
  g.save(); g.translate(boat.x, boat.y + bob); g.rotate(boat.a + Math.sin(time * 0.8 + boat.y) * 0.03);
  g.fillStyle = 'rgba(20,70,100,0.35)';
  g.beginPath(); g.ellipse(0, 16, 62, 15, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = boat.hull;
  g.beginPath();
  g.moveTo(-58, -8); g.lineTo(58, -8); g.lineTo(40, 18); g.lineTo(-40, 18);
  g.closePath(); g.fill();
  g.fillStyle = '#fdf6e9'; g.fillRect(-58, -15, 116, 9);
  g.strokeStyle = '#6e5233'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -12); g.lineTo(0, -96); g.stroke();
  g.fillStyle = 'rgba(253,246,233,0.95)';
  g.beginPath(); g.moveTo(3, -94); g.lineTo(3, -20); g.lineTo(46, -20); g.closePath(); g.fill();
  g.fillStyle = '#c94f6d';
  g.beginPath(); g.moveTo(0, -96); g.lineTo(24, -88); g.lineTo(0, -80); g.closePath(); g.fill();
  g.restore();
}

// A brass compass rose: eight points, slow spin, warm glint. Worth 5 coins
// and a reason to leave the road.
export function drawCompassToken(g, token, time) {
  const bob = Math.sin(time * 2.2 + token.spin) * 5;
  const x = token.x, y = token.y + bob;
  g.fillStyle = 'rgba(40,60,35,0.3)';
  g.beginPath(); g.ellipse(token.x, token.y + 18, 20, 7, 0, 0, Math.PI * 2); g.fill();
  const glow = g.createRadialGradient(x, y, 2, x, y, 44);
  glow.addColorStop(0, 'rgba(255,220,130,0.55)');
  glow.addColorStop(1, 'rgba(255,220,130,0)');
  g.fillStyle = glow; g.beginPath(); g.arc(x, y, 44, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(x, y); g.rotate(time * 0.9 + token.spin);
  for (let i = 0; i < 8; i++) {
    const long = i % 2 === 0;
    const len = long ? 27 : 17;
    g.fillStyle = long ? '#e8b84b' : '#c9962e';
    g.beginPath();
    g.moveTo(0, -len); g.lineTo(6, 0); g.lineTo(0, len); g.lineTo(-6, 0);
    g.closePath(); g.fill();
    g.rotate(Math.PI / 4);
  }
  g.fillStyle = '#fdf0c0';
  g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#b5524a';
  g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
  g.restore();
}
