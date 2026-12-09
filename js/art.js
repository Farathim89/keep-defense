// Keep Defense: art.js
// Prerendered art: the vignette and every stage of the keep, with textured stone and wood.
// (The landscape behind the keep is in scenery.js.)

function mk() {
  const c = document.createElement('canvas');
  c.width = Math.round(W * K);
  c.height = Math.round(H * K);
  const g = c.getContext('2d');
  g.setTransform(K, 0, 0, K, 0, 0);
  return [c, g];
}
function drawVig() {
  const [c, g] = mk();
  const gr = g.createRadialGradient(640, 380, 360, 640, 380, 860);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(0,0,0,.36)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  return c;
}

function tint() {
  return sr() < 0.5
    ? `rgba(0,0,0,${(0.05 + sr() * 0.12).toFixed(3)})`
    : `rgba(150,160,185,${(0.02 + sr() * 0.06).toFixed(3)})`;
}
function edges(g, x, y, w, h) {
  g.fillStyle = 'rgba(155,170,200,.1)';
  g.fillRect(x + w - 2.5, y, 2.5, h);
  g.fillStyle = 'rgba(0,0,0,.28)';
  g.fillRect(x, y, 3, h);
  g.fillStyle = 'rgba(155,170,200,.08)';
  g.fillRect(x, y, w, 1.5);
}
// One block's texture: a lit top edge, a shadowed bottom, speckles, the odd crack and moss low down.
function stoneDetail(g, x, y, w, h) {
  g.fillStyle = 'rgba(160,172,200,.07)';
  g.fillRect(x + 1, y + 1, w - 2, 1);
  g.fillStyle = 'rgba(0,0,0,.16)';
  g.fillRect(x + 1, y + h - 2, w - 2, 1);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = sr() < 0.5 ? 'rgba(0,0,0,.22)' : 'rgba(170,180,205,.08)';
    g.fillRect(x + 1 + sr() * (w - 3), y + 1 + sr() * (h - 3), 1.2, 1.2);
  }
  if (sr() < 0.05) {
    g.strokeStyle = 'rgba(0,0,0,.45)';
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(x + sr() * w, y);
    g.lineTo(x + sr() * w, y + h * 0.5);
    g.lineTo(x + sr() * w, y + h);
    g.stroke();
  }
  if (y + h > GY - 34 && sr() < 0.4 - (GY - y - h) / 100) {
    g.fillStyle = 'rgba(52,72,50,.24)';
    g.beginPath();
    g.ellipse(x + sr() * w, y + h - 1, 3 + sr() * 6, 1.5 + sr() * 2.2, 0, 0, 7);
    g.fill();
  }
}
// Wood grain along a plank (vertical or horizontal), with the occasional knot.
function grainLines(g, x, y, w, h, vert) {
  g.strokeStyle = 'rgba(0,0,0,.2)';
  g.lineWidth = 0.6;
  g.beginPath();
  const n = 1 + Math.floor(sr() * 2),
    L = vert ? h : w;
  for (let k = 0; k < n; k++) {
    const o = 1.5 + sr() * ((vert ? w : h) - 3),
      ph = sr() * 7;
    for (let t = 0; t <= L; t += 4) {
      const wob = Math.sin(t * 0.09 + ph) * 0.8;
      const px = vert ? x + o + wob : x + t,
        py = vert ? y + t : y + o + wob;
      t ? g.lineTo(px, py) : g.moveTo(px, py);
    }
  }
  g.stroke();
  if (sr() < 0.18) {
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath();
    g.ellipse(
      x + (vert ? w / 2 : sr() * w),
      y + (vert ? sr() * h : h / 2),
      vert ? 1.2 : 2,
      vert ? 2 : 1.2,
      0,
      0,
      7,
    );
    g.fill();
  }
}
function stone(g, x, y, w, h, col = '#353b47') {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
  for (let r = 0, yy = y; yy < y + h; yy += 9, r++) {
    const bh = Math.min(9, y + h - yy);
    for (let xx = x - (r % 2) * 10; xx < x + w; xx += 20) {
      const x0 = Math.max(x, xx),
        x1 = Math.min(x + w, xx + 20);
      if (x1 <= x0) continue;
      g.fillStyle = tint();
      g.fillRect(x0, yy, x1 - x0, bh);
      stoneDetail(g, x0, yy, x1 - x0, bh);
      if (xx > x) {
        g.fillStyle = 'rgba(0,0,0,.4)';
        g.fillRect(xx, yy, 1, bh);
      }
    }
    if (r) {
      g.fillStyle = 'rgba(0,0,0,.4)';
      g.fillRect(x, yy, w, 1);
    }
  }
  edges(g, x, y, w, h);
}
function planks(g, x, y, w, h, col, vert) {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
  if (vert)
    for (let xx = x; xx < x + w; xx += 7) {
      g.fillStyle = tint();
      g.fillRect(xx, y, Math.min(7, x + w - xx), h);
      grainLines(g, xx, y, Math.min(7, x + w - xx), h, true);
      g.fillStyle = 'rgba(0,0,0,.42)';
      g.fillRect(xx, y, 1, h);
    }
  else
    for (let yy = y; yy < y + h; yy += 7) {
      g.fillStyle = tint();
      g.fillRect(x, yy, w, Math.min(7, y + h - yy));
      grainLines(g, x, yy, w, Math.min(7, y + h - yy), false);
      g.fillStyle = 'rgba(0,0,0,.42)';
      g.fillRect(x, yy, w, 1);
    }
  edges(g, x, y, w, h);
}
function shp(g, x, y, w, h, arch) {
  g.beginPath();
  if (arch) {
    g.moveTo(x, y + h);
    g.lineTo(x, y + w / 2);
    g.arc(x + w / 2, y + w / 2, w / 2, PI, 0);
    g.lineTo(x + w, y + h);
  } else g.rect(x, y, w, h);
  g.closePath();
}
function win(g, x, y, w, h, arch, col = '#9b7442', glow = '196,146,78') {
  const cx = x + w / 2,
    cy = y + h / 2,
    R = w * 2.4;
  const gr = g.createRadialGradient(cx, cy, 1, cx, cy, R);
  gr.addColorStop(0, `rgba(${glow},.2)`);
  gr.addColorStop(1, `rgba(${glow},0)`);
  g.fillStyle = gr;
  g.fillRect(cx - R, cy - R, R * 2, R * 2);
  g.fillStyle = '#120e0a';
  shp(g, x - 1.5, y - 1.5, w + 3, h + 3, arch);
  g.fill();
  g.fillStyle = col;
  shp(g, x, y, w, h, arch);
  g.fill();
  g.fillStyle = 'rgba(40,26,14,.85)';
  g.fillRect(cx - 0.75, y, 1.5, h);
  g.fillRect(x, cy, w, 1.5);
}
function slit(g, x, y) {
  g.fillStyle = '#07080c';
  g.fillRect(x - 1.5, y, 3, 13);
}
function door(g, x, y, w, h, arch) {
  g.fillStyle = '#0f0c09';
  shp(g, x - 2, y - 2, w + 4, h + 2, arch);
  g.fill();
  g.fillStyle = '#211a13';
  shp(g, x, y, w, h, arch);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,.45)';
  for (let xx = x + 5; xx < x + w; xx += 5)
    g.fillRect(xx, y + (arch ? w * 0.2 : 0), 1, h - (arch ? w * 0.2 : 0));
  g.fillStyle = '#38332e';
  g.fillRect(x, y + h * 0.4, w, 2);
  g.fillRect(x, y + h * 0.75, w, 2);
}
function gate(g, x, y, w, h) {
  g.fillStyle = '#07080b';
  shp(g, x, y, w, h, 1);
  g.fill();
  g.save();
  shp(g, x, y, w, h, 1);
  g.clip();
  g.fillStyle = '#2a2e36';
  for (let xx = x + 4; xx < x + w; xx += 6) g.fillRect(xx, y, 1.6, h - 14);
  for (let yy = y + 6; yy < y + h - 14; yy += 7) g.fillRect(x, yy, w, 1.6);
  g.restore();
  g.strokeStyle = '#4a505c';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(x + w / 2, y + w / 2, w / 2 + 1.5, PI, 0);
  g.stroke();
}
function roof(g, x1, x2, yb, ay, col, kind) {
  const mx = (x1 + x2) / 2;
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(x1, yb);
  g.lineTo(mx, ay);
  g.lineTo(x2, yb);
  g.closePath();
  g.fill();
  g.save();
  g.clip();
  if (kind === 'thatch') {
    g.strokeStyle = 'rgba(0,0,0,.32)';
    g.lineWidth = 1;
    for (let i = 0; i < 46; i++) {
      const x = x1 + sr() * (x2 - x1);
      g.beginPath();
      g.moveTo(mx + (x - mx) * 0.25, ay + (yb - ay) * 0.25 * sr());
      g.lineTo(x, yb);
      g.stroke();
    }
  } else {
    g.fillStyle = 'rgba(0,0,0,.3)';
    for (let y = ay + 6, r = 0; y < yb; y += 6, r++) {
      g.fillRect(x1, y, x2 - x1, 1);
      for (let x = x1 + (r % 2) * 5; x < x2; x += 10) g.fillRect(x, y - 6, 1, 6);
    }
  }
  g.fillStyle = 'rgba(150,165,195,.07)';
  g.beginPath();
  g.moveTo(mx, ay);
  g.lineTo(x2, yb);
  g.lineTo(mx, yb);
  g.closePath();
  g.fill();
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,.5)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x1, yb);
  g.lineTo(x2, yb);
  g.stroke();
}
// While a keep stage is being drawn, FQ collects the pieces that stand in front of the defenders
// (battlements, fences). drawCastle paints them onto their own layer, castleF, which render() lays over
// the archers, the mage, the ranger and the cleric, so they stand behind them instead of on top.
let FQ = null;
const front = f => FQ.push(f);
function merlons(g, x, y, w, col) {
  if (FQ) return front(fg => merlons(fg, x, y, w, col));
  const mw = 9,
    n = Math.max(2, Math.round((w + 7) / 16)),
    sp = (w - mw) / (n - 1);
  for (let i = 0; i < n; i++) stone(g, x + i * sp, y - 11, mw, 11, col);
}
function walkway(g, x1, x2, y) {
  g.fillStyle = '#211a14';
  for (let x = x1 + 3; x < x2; x += 16) {
    g.fillRect(x, y, 3, GY - y);
  }
  g.strokeStyle = '#1c1611';
  g.lineWidth = 2;
  g.beginPath();
  for (let x = x1 + 3; x + 16 < x2; x += 16) {
    g.moveTo(x + 2, GY - 4);
    g.lineTo(x + 17, y + 6);
  }
  g.stroke();
  planks(g, x1, y, x2 - x1, 5, '#3a2e24', 1);
}
// A palisade of n sharpened logs from x, their points near `top`
function palisade(g, x, n, top = 518) {
  for (let i = 0; i < n; i++) {
    const xx = x + i * 7,
      t = top + sr() * 8;
    g.fillStyle = i % 2 ? '#2b231c' : '#31281f';
    g.beginPath();
    g.moveTo(xx, GY);
    g.lineTo(xx, t);
    g.lineTo(xx + 3.5, t - 9);
    g.lineTo(xx + 7, t);
    g.lineTo(xx + 7, GY);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,.4)';
    g.fillRect(xx, t, 1, GY - t);
  }
  g.fillStyle = '#1c1610';
  g.fillRect(x - 1, top + 22, n * 7 + 2, 3);
  g.fillRect(x - 1, top + 64, n * 7 + 2, 3);
  g.fillStyle = 'rgba(150,165,195,.1)';
  g.fillRect(x + n * 7 - 2, top + 4, 2, GY - top - 4);
}
// The camp's fence: thin sharpened stakes lashed to two rails
function stakeFence(g, x1, x2, top) {
  for (let x = x1; x + 5 <= x2; x += 6) {
    const t = top + sr() * 6;
    g.fillStyle = sr() < 0.5 ? '#2e251d' : '#352b21';
    g.beginPath();
    g.moveTo(x, GY);
    g.lineTo(x, t);
    g.lineTo(x + 2.5, t - 6);
    g.lineTo(x + 5, t);
    g.lineTo(x + 5, GY);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(x, t, 1, GY - t);
  }
  g.fillStyle = '#1d1712';
  g.fillRect(x1 - 2, top + 14, x2 - x1 + 3, 3);
  g.fillRect(x1 - 2, top + 34, x2 - x1 + 3, 3);
  g.fillStyle = 'rgba(150,165,195,.1)';
  g.fillRect(x2 - 2, top + 2, 2, GY - top - 2);
}
// A low rail fence along the back of the yard
function railFence(g, x1, x2, top) {
  g.fillStyle = '#241d16';
  for (let x = x1; x <= x2; x += 22) g.fillRect(x, top, 3, GY - top);
  g.fillRect(x1, top + 5, x2 - x1 + 3, 2.5);
  g.fillRect(x1, top + 16, x2 - x1 + 3, 2.5);
}
// A lookout step behind the fence: planks on two braced legs
function lookout(g, x1, x2, y) {
  g.fillStyle = '#211a14';
  g.fillRect(x1 + 2, y, 3, GY - y);
  g.fillRect(x2 - 5, y, 3, GY - y);
  g.strokeStyle = '#1c1611';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x1 + 4, GY - 2);
  g.lineTo(x2 - 4, y + 4);
  g.stroke();
  planks(g, x1, y, x2 - x1, 5, '#3a2e24', 0);
}
// Firewood stacked against a wall: rows of log ends
function woodpile(g, x, w, rows) {
  for (let r = 0; r < rows; r++)
    for (let xx = x + (r % 2) * 3; xx + 6 <= x + w; xx += 6.5) {
      const cy = GY - 3 - r * 5.5;
      g.fillStyle = sr() < 0.5 ? '#3a2d21' : '#33281d';
      g.beginPath();
      g.arc(xx + 3, cy, 3, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(150,120,80,.3)';
      g.beginPath();
      g.arc(xx + 3, cy, 1.4, 0, 7);
      g.fill();
    }
}
function barrel(g, x, y) {
  planks(g, x, y, 12, GY - y, '#33281e', 1);
  g.fillStyle = '#1a1612';
  g.fillRect(x, y + 3, 12, 1.5);
  g.fillRect(x, GY - 5, 12, 1.5);
}
// The ring of stones, the crossed logs and a log seat of the camp fire (the flames are live: drawCampfire)
function firePit(g, x) {
  g.fillStyle = '#1e1813';
  g.fillRect(x + 12, GY - 6, 16, 6);
  g.fillStyle = 'rgba(150,120,80,.25)';
  g.beginPath();
  g.ellipse(x + 28, GY - 3, 1.5, 3, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#2b2119';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x - 8, GY - 2);
  g.lineTo(x + 6, GY - 8);
  g.moveTo(x + 8, GY - 2);
  g.lineTo(x - 6, GY - 8);
  g.stroke();
  for (let i = -3; i <= 3; i++) {
    g.fillStyle = i % 2 ? '#2a2d33' : '#30333a';
    g.beginPath();
    g.ellipse(x + i * 3.6, GY - 1.2, 2.4, 1.9, 0, 0, 7);
    g.fill();
  }
}
function hut(g, o, crate) {
  planks(g, o + 50, 546, 100, 54, '#30271f', 1);
  win(g, o + 62, 560, 13, 11);
  door(g, o + 92, 567, 18, 33);
  roof(g, o + 38, o + 162, 550, 492, '#3a3326', 'thatch');
  g.fillStyle = '#14100c';
  g.fillRect(o + 97, 492, 6, 5);
  if (crate) {
    planks(g, 152, 576, 30, 24, '#3a2e23', 1);
    g.strokeStyle = 'rgba(0,0,0,.45)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(152, 576);
    g.lineTo(182, 600);
    g.moveTo(182, 576);
    g.lineTo(152, 600);
    g.stroke();
  }
}
function cottage(g, x, w, top, chim) {
  planks(g, x, top, w, GY - top, '#2c241d', 1);
  win(g, x + w * 0.35 - 5, top + 16, 10, 10);
  if (chim) stone(g, chim, top - 34, 7, 24, '#353a45');
  roof(g, x - 5, x + w + 5, top + 4, top - 30, '#2b2224', 'shingle');
  if (chim) stone(g, chim, top - 34, 7, 16, '#353a45');
}
function keepTower(g, x, y, w) {
  stone(g, x, y, w, GY - y, '#383e4a');
  merlons(g, x, y, w, '#383e4a');
}
const BUILD = [
  // the camp: a hut in a fenced yard with a camp fire, the archer on a lookout step behind the stakes
  g => {
    railFence(g, 0, 176, 566);
    firePit(g, CAMPFIRE[0]);
    hut(g, 0, 0);
    woodpile(g, 150, 10, 2);
    lookout(g, 148, 184, 568);
    front(fg => stakeFence(fg, 158, 192, 548));
  },
  // a cabin inside a stockade: archers on a walkway behind the palisade
  g => {
    palisade(g, 0, 6, 532);
    firePit(g, CAMPFIRE[1]);
    planks(g, 40, 500, 130, 100, '#33291f', 0);
    win(g, 55, 522, 15, 15);
    win(g, 140, 522, 15, 15);
    door(g, 96, 556, 22, 44);
    roof(g, 28, 182, 505, 440, '#2e2526', 'shingle');
    stone(g, 135, 448, 15, 32, '#3a3f4a');
    barrel(g, 172, 584);
    woodpile(g, 188, 24, 3);
    walkway(g, 168, 242, 532);
    front(fg => palisade(fg, 199, 6, 528));
  },
  g => {
    hut(g, -40, 0);
    keepTower(g, 80, 420, 110);
    slit(g, 100, 456);
    slit(g, 170, 456);
    win(g, 126, 468, 18, 26, 1);
    door(g, 120, 550, 30, 50, 1);
    walkway(g, 190, 262, 532);
    front(fg => palisade(fg, 206, 8, 528));
  },
  g => {
    cottage(g, 4, 58, 540, 0);
    roof(g, -2, 68, 544, 508, '#2b2224', 'shingle');
    stone(g, 44, 506, 8, 22, '#353a45');
    keepTower(g, 70, 400, 120);
    slit(g, 92, 446);
    slit(g, 168, 446);
    win(g, 100, 478, 16, 24, 1);
    win(g, 144, 478, 16, 24, 1);
    door(g, 115, 545, 30, 55, 1);
    stone(g, 190, 530, 35, 70);
    merlons(g, 190, 530, 35);
    stone(g, 225, 500, 63, 100);
    merlons(g, 225, 500, 63);
    slit(g, 256, 540);
  },
  g => L4(g),
  g => {
    stone(g, 262, 418, 22, 90, '#30353f');
    g.fillStyle = '#2b2224';
    g.beginPath();
    g.moveTo(258, 420);
    g.lineTo(273, 372);
    g.lineTo(288, 420);
    g.fill();
    win(g, 268, 436, 10, 14, 1);
    planks(g, 204, 446, 38, 60, '#2a221c', 1);
    roof(g, 198, 248, 450, 420, '#2b2224', 'shingle');
    win(g, 211, 458, 8, 10);
    win(g, 228, 458, 8, 10);
    planks(g, 342, 458, 32, 50, '#2a221c', 1);
    roof(g, 337, 379, 462, 434, '#2b2224', 'shingle');
    win(g, 354, 470, 8, 10);
    L4(g, 1);
    stone(g, 338, 500, 40, 100);
    merlons(g, 338, 500, 40);
    keepTower(g, 375, 410, 50);
    slit(g, 392, 446);
    slit(g, 392, 500);
    win(g, 394, 540, 12, 18, 1);
  },
];
function L4(g, town) {
  if (town) {
    cottage(g, 0, 44, 505, 30);
    cottage(g, 46, 42, 515, 76);
  } else {
    cottage(g, 0, 44, 530, 30);
    cottage(g, 46, 42, 540, 76);
  }
  keepTower(g, 90, 360, 110);
  slit(g, 108, 400);
  slit(g, 182, 400);
  win(g, 120, 420, 14, 20, 1);
  win(g, 156, 420, 14, 20, 1);
  win(g, 138, 470, 16, 24, 1);
  door(g, 128, 540, 32, 60, 1);
  stone(g, 200, 480, 90, 120);
  merlons(g, 200, 480, 90);
  gate(g, 228, 528, 34, 72);
  keepTower(g, 288, 430, 52);
  slit(g, 313, 466);
  slit(g, 313, 520);
}
function drawCastle() {
  const [c, g] = mk(),
    [fc, fg] = mk();
  seed = 11 + S.lvl * 7;
  FQ = [];
  if (S.mage) {
    stone(g, 20, 350, 36, 250, '#30354a');
    merlons(g, 20, 350, 36, '#30354a');
    win(g, 31, 382, 12, 18, 1, '#6c6496', '140,130,200');
    slit(g, 38, 430);
  }
  BUILD[S.lvl](g);
  const q = FQ;
  FQ = null;
  for (const f of q) f(fg);
  const wl = LV[S.lvl].wall;
  if (S.moat) {
    g.fillStyle = '#05070b';
    g.fillRect(wl + 5, GY - 1, 68, 20);
    g.fillStyle = '#141925';
    g.fillRect(wl + 3, GY - 2, 4, 3);
    g.fillRect(wl + 71, GY - 2, 4, 3);
  }
  if (S.spikes) {
    const n = 5 + S.spikes * 3;
    for (let i = 0; i < n; i++) {
      const x = wl + 82 + i * (66 / (n - 1)),
        h = 11 + sr() * 6;
      g.fillStyle = i % 2 ? '#2b231b' : '#32291f';
      g.beginPath();
      g.moveTo(x - 2.5, GY + 1);
      g.lineTo(x + 6, GY - h);
      g.lineTo(x + 2.5, GY + 1);
      g.fill();
      g.fillStyle = 'rgba(150,160,185,.12)';
      g.fillRect(x + 4.5, GY - h + 1, 1, 3);
    }
    g.fillStyle = 'rgba(60,20,24,.35)';
    for (let i = 0; i < 6; i++) g.fillRect(wl + 82 + sr() * 64, GY, 3 + sr() * 5, 2);
  }
  ageKeep(g);
  ageKeep(fg);
  const cap = SEA().cap; // frost or snow on the walls (season.js)
  if (cap) {
    snowCap(c, ...cap.keep);
    snowCap(fc, ...cap.keep);
  }
  c.season = seasonNow();
  castleF = fc;
  return c;
}
// Weathering for a keep layer: soot and damp patches all over, green damp creeping up from the ground,
// the chosen stone look's colour wash, and film grain
function ageKeep(g) {
  mottle(g, 0, 100, 600, 520, [8, 10, 14], 0.38, 46, 0.42, 'source-atop', S.lvl * 3.1);
  mottle(g, 0, GY - 70, 600, 80, [34, 52, 34], 0.3, 16, 0.5, 'source-atop', 9);
  const tn = TINT[look('stone')[0]];
  if (tn) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = tn;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }
  grainOver(g, 0.35, true);
}
