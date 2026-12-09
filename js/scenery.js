// Keep Defense: scenery.js
// The night landscape behind the keep: sky, milky way, moon, three mountain ranges with mist,
// a ruined watchtower, pine forests, the horde's war camp and the textured field.
// drawBG() paints it once into a layer; drawLiveBack()/drawLiveFront() add the moving bits each frame.

const hill = x => 548 + Math.sin(x * 0.006) * 16 + Math.sin(x * 0.017 + 1) * 7;
const MOON = [1010, 125];
const CAMP = [1132, 1198, 1252].map(x => [x, hill(x) - 2]); // the horde's campfires on the far right
const TOWER_X = 760; // ruined watchtower on the middle ridge

// A jagged ridgeline by midpoint displacement: n + 1 heights, n a power of two.
function ridge(n, base, amp, rough) {
  const h = new Array(n + 1);
  h[0] = base + (sr() - 0.5) * amp;
  h[n] = base + (sr() - 0.5) * amp;
  let step = n,
    a = amp;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < n; i += step) h[i] = (h[i - half] + h[i + half]) / 2 + (sr() - 0.5) * a;
    step = half;
    a *= rough;
  }
  return h;
}
function ridgePath(g, h) {
  const dx = W / (h.length - 1);
  g.beginPath();
  g.moveTo(0, GY);
  h.forEach((y, i) => g.lineTo(i * dx, y));
  g.lineTo(W, GY);
  g.closePath();
}
// Moonlight catches the slopes that face the moon (they fall away to the right).
function rimLight(g, h, alpha, width) {
  const dx = W / (h.length - 1);
  g.strokeStyle = `rgba(150,165,195,${alpha})`;
  g.lineWidth = width;
  g.beginPath();
  for (let i = 0; i < h.length - 1; i++)
    if (h[i + 1] > h[i] + 0.4) {
      g.moveTo(i * dx, h[i] + 0.6);
      g.lineTo((i + 1) * dx, h[i + 1] + 0.6);
    }
  g.stroke();
}
function mistBand(g, y0, y1, a) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, 'rgba(70,82,105,0)');
  gr.addColorStop(0.55, `rgba(70,82,105,${a})`);
  gr.addColorStop(1, 'rgba(70,82,105,0)');
  g.fillStyle = gr;
  g.fillRect(0, y0, W, y1 - y0);
}
function pine(g, x, base, h, col, rim) {
  const w = h * 0.42;
  g.fillStyle = col;
  g.fillRect(x - h * 0.03, base - h * 0.2, h * 0.06, h * 0.2);
  for (let t = 0; t < 3; t++) {
    const tb = base - h * (0.12 + t * 0.26),
      th = h * 0.42,
      tw = w * (1 - t * 0.24);
    g.beginPath();
    g.moveTo(x - tw, tb);
    g.lineTo(x, tb - th);
    g.lineTo(x + tw, tb);
    g.closePath();
    g.fill();
    if (rim) {
      g.strokeStyle = `rgba(150,165,195,${rim})`;
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(x + 0.5, tb - th + 1);
      g.lineTo(x + tw, tb);
      g.stroke();
    }
  }
}
// A bare tree, branching; the tips of its outer twigs are gathered in TIPS (for the season's leaves)
let TIPS = [];
function deadTree(g, x, y, len, ang, d) {
  if (!d) return;
  const ex = x + Math.sin(ang) * len,
    ey = y - Math.cos(ang) * len;
  g.lineWidth = d * 1.3;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(ex, ey);
  g.stroke();
  if (d <= 2) TIPS.push([ex, ey]);
  deadTree(g, ex, ey, len * 0.72, ang - 0.5 + sr() * 0.3, d - 1);
  deadTree(g, ex, ey, len * 0.7, ang + 0.35 + sr() * 0.3, d - 1);
}

function drawSky(g, sk) {
  let gr = g.createLinearGradient(0, 0, 0, GY);
  gr.addColorStop(0, sk.c[0]);
  gr.addColorStop(0.6, sk.c[1]);
  gr.addColorStop(1, sk.c[2]);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, GY);
  // the milky way: a faint diagonal band of dust and tiny stars
  const ax = 60,
    ay = -20,
    bx = 820,
    by = 360,
    len = Math.hypot(bx - ax, by - ay),
    nx = -(by - ay) / len,
    ny = (bx - ax) / len;
  g.save();
  g.translate((ax + bx) / 2, (ay + by) / 2);
  g.rotate(Math.atan2(by - ay, bx - ax));
  gr = g.createRadialGradient(0, 0, 10, 0, 0, len / 2);
  gr.addColorStop(0, 'rgba(150,160,190,.075)');
  gr.addColorStop(1, 'rgba(150,160,190,0)');
  g.fillStyle = gr;
  g.scale(1, 0.16);
  g.beginPath();
  g.arc(0, 0, len / 2, 0, 7);
  g.fill();
  g.restore();
  for (let i = 0; i < 1300; i++) {
    const t = sr(),
      off = (sr() + sr() + sr() - 1.5) * 46,
      x = ax + (bx - ax) * t + nx * off,
      y = ay + (by - ay) * t + ny * off;
    g.fillStyle = `rgba(200,205,222,${(0.05 + sr() * 0.22).toFixed(3)})`;
    const s = sr() < 0.9 ? 0.7 : 1.3;
    g.fillRect(x, y, s, s);
  }
  // dark dust lanes along the band
  for (let i = 0; i < 26; i++) {
    const t = sr(),
      x = ax + (bx - ax) * t + nx * (sr() - 0.5) * 18,
      y = ay + (by - ay) * t + ny * (sr() - 0.5) * 18;
    g.fillStyle = 'rgba(14,18,30,.08)';
    g.beginPath();
    g.ellipse(x, y, 14 + sr() * 26, 4 + sr() * 6, Math.atan2(by - ay, bx - ax), 0, 7);
    g.fill();
  }
  if (sk.aur)
    for (let b = 0; b < 3; b++)
      for (let x = 0; x < W; x += 5) {
        const y = 70 + b * 48 + Math.sin(x * 0.004 + b * 2) * 34 + Math.sin(x * 0.011 + b) * 10,
          h = 70 + Math.sin(x * 0.006 + b * 3) * 30,
          a = (0.045 + 0.03 * Math.sin(x * 0.009 + b * 1.7)) * (1 - Math.abs(x - 640) / 1100),
          gl = g.createLinearGradient(0, y, 0, y + h);
        gl.addColorStop(0, 'rgba(110,170,150,0)');
        gl.addColorStop(0.35, `rgba(110,170,150,${a.toFixed(3)})`);
        gl.addColorStop(1, 'rgba(110,170,150,0)');
        g.fillStyle = gl;
        g.fillRect(x, y, 5, h);
      }
  // painted cloud banks: moonlit tops, darker bellies
  mottle(g, 0, 30, W, 340, [118, 128, 152], 0.075, 170, 0.56);
  mottle(g, 0, 60, W, 330, [12, 15, 26], 0.2, 130, 0.6, 'source-over', 40);
}

function drawMoon(g, sk) {
  const [mx, my] = MOON,
    mr = sk.r;
  let gr = g.createRadialGradient(mx, my, 20, mx, my, 300);
  gr.addColorStop(0, `rgba(${sk.gl},.18)`);
  gr.addColorStop(1, `rgba(${sk.gl},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, GY);
  // a faint icy halo ring
  g.strokeStyle = `rgba(${sk.gl},.045)`;
  g.lineWidth = 7;
  g.beginPath();
  g.arc(mx, my, mr * 3.3, 0, 7);
  g.stroke();
  g.save();
  g.beginPath();
  g.arc(mx, my, mr, 0, 7);
  g.clip();
  g.fillStyle = sk.m;
  g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  mottle(g, mx - mr, my - mr, mr * 2, mr * 2, [62, 68, 86], 0.42, 15, 0.46);
  mottle(g, mx - mr, my - mr, mr * 2, mr * 2, [230, 232, 240], 0.12, 6, 0.6, 'source-over', 9);
  for (let i = 0; i < 9; i++) {
    const a = sr() * 7,
      d = sr() * mr * 0.85,
      x = mx + Math.cos(a) * d,
      y = my + Math.sin(a) * d,
      r = 1 + sr() * 2.6;
    g.fillStyle = 'rgba(60,66,84,.3)';
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(235,236,242,.18)';
    g.lineWidth = 0.7;
    g.beginPath();
    g.arc(x, y, r, 2.2, 5.2);
    g.stroke();
  }
  // limb darkening and the shadowed side
  gr = g.createRadialGradient(mx + mr * 0.25, my - mr * 0.2, mr * 0.2, mx, my, mr * 1.05);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(8,10,18,.35)');
  g.fillStyle = gr;
  g.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  g.fillStyle = 'rgba(10,14,22,.22)';
  g.beginPath();
  g.arc(mx - mr * 0.32, my - mr * 0.12, mr, 0, 7);
  g.fill();
  g.restore();
}

function drawRanges(g) {
  // far range: tall, pale with distance, snow-lit ridges
  const far = ridge(256, 440, 120, 0.56).map(y => clamp(y, 394, 490));
  ridgePath(g, far);
  g.fillStyle = '#222b40';
  g.fill();
  g.save();
  ridgePath(g, far);
  g.clip();
  mottle(g, 0, 390, W, 110, [150, 162, 190], 0.07, 26, 0.55, 'source-over', 70);
  mottle(g, 0, 390, W, 120, [4, 6, 10], 0.2, 40, 0.5, 'source-over', 90);
  g.restore();
  rimLight(g, far, 0.2, 1.3);
  mistBand(g, 440, 520, 0.16);

  // middle range with pines and the ruined watchtower
  const mid = ridge(256, 488, 64, 0.5).map(y => clamp(y, 450, 520));
  const dx = W / 256,
    midAt = x => mid[Math.min(256, Math.round(x / dx))];
  const ti = Math.round(TOWER_X / dx);
  for (let i = ti - 6; i <= ti + 6; i++) mid[i] = Math.min(mid[i], 462 + Math.abs(i - ti) * 1.6); // a crag for the tower
  ridgePath(g, mid);
  g.fillStyle = '#19212f';
  g.fill();
  g.save();
  ridgePath(g, mid);
  g.clip();
  mottle(g, 0, 440, W, 100, [3, 5, 9], 0.24, 34, 0.48, 'source-over', 120);
  g.restore();
  rimLight(g, mid, 0.13, 1.1);
  for (let x = 4; x < W; x += 3 + sr() * 6) {
    if (Math.abs(x - TOWER_X) < 26 || fbm(x / 90, 3.3, 3) < 0.45) continue;
    pine(g, x, midAt(x) + 3, 7 + sr() * 9, '#151c2a', sr() < 0.3 ? 0.06 : 0);
  }
  watchtower(g, TOWER_X, midAt(TOWER_X) + 2);
  mistBand(g, 485, 560, 0.15);
}

function watchtower(g, x, base) {
  const w = 20,
    h = 60,
    top = base - h;
  g.fillStyle = '#151b27';
  g.beginPath();
  g.moveTo(x - w / 2 - 3, base);
  g.lineTo(x - w / 2, top + 10);
  g.lineTo(x - w / 2 + 3, top + 4);
  g.lineTo(x - 2, top + 9);
  g.lineTo(x + 2, top);
  g.lineTo(x + 5, top + 14);
  g.lineTo(x + w / 2, top + 22); // the broken crown
  g.lineTo(x + w / 2 + 3, base);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(150,165,195,.1)';
  g.fillRect(x + w / 2 - 1.2, top + 22, 1.2, h - 22);
  g.fillStyle = '#05070c';
  g.fillRect(x - 1.5, top + 24, 3, 8);
  g.fillRect(x - 4, top + 42, 2.5, 6);
  // fallen stones at the foot
  g.fillStyle = '#0b1019';
  for (let i = 0; i < 5; i++) g.fillRect(x + w / 2 + 2 + i * 4, base - 2 - sr() * 3, 3 + sr() * 2, 3);
}

function drawNearHills(g) {
  g.fillStyle = '#131a27';
  g.beginPath();
  g.moveTo(0, GY);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, hill(x));
  g.lineTo(W, GY);
  g.fill();
  g.save();
  g.beginPath();
  g.moveTo(0, GY);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, hill(x));
  g.lineTo(W, GY);
  g.clip();
  mottle(g, 0, 520, W, 80, [2, 3, 6], 0.28, 30, 0.45, 'source-over', 150);
  g.restore();
  g.strokeStyle = 'rgba(150,165,195,.07)';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x <= W; x += 8) (x ? g.lineTo : g.moveTo).call(g, x, hill(x) + 0.5);
  g.stroke();
  // forest: two depths of pines in patches, cleared around the war camp
  for (const [col, hmin, hvar, rim, gap] of [
    ['#131a27', 14, 22, 0.06, 5],
    ['#0e131e', 20, 30, 0.05, 9],
  ])
    for (let x = 2; x < W; x += gap + sr() * gap) {
      if (x > 1090 || fbm(x / 120, col.length, 3) < 0.42) continue;
      pine(g, x, hill(x) + 6 + sr() * 4, hmin + sr() * hvar, col, sr() < 0.4 ? rim : 0);
    }
}

function drawCamp(g) {
  // the horde's war camp: tents, banners and the base glow of the fires (the flicker is live)
  const tents = [1104, 1160, 1226, 1271];
  for (const x of tents) {
    const b = hill(x) + 2,
      w = 15 + sr() * 5,
      h = 17 + sr() * 5;
    g.fillStyle = '#141824';
    g.beginPath();
    g.moveTo(x - w, b);
    g.lineTo(x, b - h);
    g.lineTo(x + w, b);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(120,70,40,.28)'; // a lit doorway
    g.beginPath();
    g.moveTo(x - 4, b);
    g.lineTo(x, b - h * 0.5);
    g.lineTo(x + 4, b);
    g.fill();
    g.strokeStyle = '#0b0e15';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, b - h);
    g.lineTo(x, b - h - 6);
    g.stroke();
  }
  for (const x of [1120, 1240]) {
    const b = hill(x);
    g.strokeStyle = '#0c0f16';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(x, b);
    g.lineTo(x, b - 42);
    g.stroke();
    g.fillStyle = '#2a1c1e';
    g.beginPath();
    g.moveTo(x, b - 42);
    g.lineTo(x - 13, b - 39);
    g.lineTo(x - 10, b - 35);
    g.lineTo(x - 14, b - 31);
    g.lineTo(x, b - 30);
    g.fill();
  }
  for (const [x, y] of CAMP) {
    const gr = g.createRadialGradient(x, y - 4, 2, x, y - 4, 70);
    gr.addColorStop(0, 'rgba(170,90,45,.2)');
    gr.addColorStop(1, 'rgba(170,90,45,0)');
    g.fillStyle = gr;
    g.fillRect(x - 72, y - 76, 144, 144);
  }
}

function drawField(g) {
  let gr = g.createLinearGradient(0, GY, 0, H);
  gr.addColorStop(0, '#1e2534');
  gr.addColorStop(1, '#0e1219');
  g.fillStyle = gr;
  g.fillRect(0, GY, W, H - GY);
  // soil: lighter worn patches and dark damp ones
  mottle(g, 0, GY, W, H - GY, [42, 46, 56], 0.35, 46, 0.5, 'source-over', 200);
  mottle(g, 0, GY, W, H - GY, [2, 3, 5], 0.32, 30, 0.52, 'source-over', 230);
  // the old road to the gate, with ruts
  gr = g.createLinearGradient(0, GY + 2, 0, GY + 30);
  gr.addColorStop(0, 'rgba(70,74,86,0)');
  gr.addColorStop(0.4, 'rgba(70,74,86,.16)');
  gr.addColorStop(1, 'rgba(70,74,86,0)');
  g.fillStyle = gr;
  g.fillRect(150, GY + 2, W - 150, 28);
  g.strokeStyle = 'rgba(4,5,8,.45)';
  g.lineWidth = 1.3;
  for (const ry of [GY + 12, GY + 21]) {
    g.beginPath();
    for (let x = 160; x <= W; x += 10)
      (x > 160 ? g.lineTo : g.moveTo).call(g, x, ry + Math.sin(x * 0.03 + ry) * 1.2);
    g.stroke();
  }
  g.fillStyle = 'rgba(120,135,165,.08)';
  g.fillRect(0, GY, W, 2);
  // stones
  for (let i = 0; i < 70; i++) {
    const x = sr() * W,
      y = GY + 8 + Math.pow(sr(), 0.8) * 105,
      r = 1.5 + sr() * 4 * (0.6 + (y - GY) / 120);
    g.fillStyle = '#171c27';
    g.beginPath();
    g.ellipse(x, y, r * 1.5, r, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(150,162,190,.07)';
    g.beginPath();
    g.ellipse(x + r * 0.3, y - r * 0.35, r * 0.9, r * 0.45, 0, 0, 7);
    g.fill();
  }
  // grass tufts along the ground line, thicker near the trees
  for (let i = 0; i < 150; i++) {
    const x = sr() * W,
      n = 3 + Math.floor(sr() * 6);
    g.strokeStyle = SEA().grass[sr() < 0.5 ? 0 : 1]; // the season's grass (season.js)
    g.lineWidth = 1;
    g.beginPath();
    for (let k = 0; k < n; k++) {
      const bx = x + (sr() - 0.5) * 6,
        h = 3 + sr() * 9;
      g.moveTo(bx, GY + 1);
      g.quadraticCurveTo(bx + (sr() - 0.5) * 3, GY - h * 0.6, bx + (sr() - 0.5) * 6, GY - h);
    }
    g.stroke();
  }
  // a broken fence, a cart wheel, dead trees and graves
  g.strokeStyle = '#0b0e15';
  g.lineWidth = 2.4;
  g.beginPath();
  for (const [x, h, lean] of [
    [560, 20, 0.05],
    [592, 17, -0.12],
    [626, 21, 0.02],
    [662, 12, 0.3],
  ]) {
    g.moveTo(x, GY + 1);
    g.lineTo(x + Math.sin(lean) * h, GY - h);
  }
  g.stroke();
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(560, GY - 14);
  g.quadraticCurveTo(576, GY - 9, 590, GY - 11);
  g.moveTo(592, GY - 7);
  g.quadraticCurveTo(610, GY - 11, 626, GY - 15);
  g.stroke();
  g.save();
  g.translate(1022, GY - 3);
  g.rotate(-0.2);
  g.strokeStyle = '#0c0f16';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(0, 0, 13, 4.5, 0, 0, 7);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 4;
    g.moveTo(-Math.cos(a) * 13, -Math.sin(a) * 4.5);
    g.lineTo(Math.cos(a) * 13, Math.sin(a) * 4.5);
  }
  g.stroke();
  g.restore();
  g.strokeStyle = '#10141d';
  g.lineCap = 'round';
  TIPS = [];
  deadTree(g, 880, GY, 48, -0.05, 6);
  deadTree(g, 1175, GY, 40, 0.08, 6);
  deadTree(g, 700, GY, 26, 0.1, 5);
  const s0 = seed; // the leaves draw on their own random numbers, so the rest of the field stays put
  treeLeaves(g, TIPS);
  seed = s0;
  g.fillStyle = '#0f131c';
  for (const [x, h, cross] of [
    [960, 14, 0],
    [985, 11, 1],
    [1060, 13, 0],
    [1078, 10, 1],
  ]) {
    if (cross) {
      g.fillRect(x + 2.5, GY - h - 4, 3, h + 4);
      g.fillRect(x - 1, GY - h + 1, 10, 3);
    } else {
      g.fillRect(x, GY - h, 8, h);
      g.beginPath();
      g.arc(x + 4, GY - h, 4, PI, 0);
      g.fill();
      g.fillStyle = 'rgba(150,165,195,.07)';
      g.fillRect(x + 6.5, GY - h, 1.5, h);
      g.fillStyle = '#0f131c';
    }
  }
  // dark foreground grass along the bottom edge
  g.fillStyle = '#080b11';
  for (let i = 0; i < 230; i++) {
    const x = sr() * W,
      h = 6 + Math.pow(sr(), 2) * 22,
      w = 1.2 + sr() * 1.6,
      bend = (sr() - 0.5) * 8;
    g.beginPath();
    g.moveTo(x - w, H);
    g.quadraticCurveTo(x + bend * 0.4, H - h * 0.6, x + bend, H - h);
    g.quadraticCurveTo(x + bend * 0.4 + w * 0.3, H - h * 0.5, x + w, H);
    g.fill();
  }
  gr = g.createLinearGradient(0, H - 26, 0, H);
  gr.addColorStop(0, 'rgba(2,3,5,0)');
  gr.addColorStop(1, 'rgba(2,3,5,.38)');
  g.fillStyle = gr;
  g.fillRect(0, H - 26, W, 26);
}

function drawBG() {
  const [c, g] = mk();
  seed = 7;
  const blood = !!(S && S.blood), // a blood moon night paints the sky red until dawn
    sk = SKIES[blood ? 'bloodmoon' : look('sky')[0]];
  c.blood = blood;
  drawSky(g, sk);
  drawMoon(g, sk);
  // the ranges and the near ground go on their own layers, so frost and snow can settle on their tops
  const cap = SEA().cap,
    [rc, rg] = mk(),
    [nc, ng] = mk();
  drawRanges(rg);
  if (cap) snowCap(rc, ...cap.range);
  g.drawImage(rc, 0, 0, W, H);
  drawNearHills(ng);
  drawCamp(ng);
  drawField(ng);
  if (cap) snowCap(nc, ...cap.near);
  g.drawImage(nc, 0, 0, W, H);
  snowField(g, SEA().ground);
  grainOver(g, 0.16);
  c.season = seasonNow();
  return c;
}

/* ---------- live scenery, drawn every frame ---------- */
const FLIES = [...Array(16)].map(() => ({
  x: rand(470, 1250),
  y: rand(500, 655),
  p: rand(7),
  s: rand(0.6, 1.4),
}));
let shoot = null,
  nextShoot = 6;

// One flickering torch with its warm glow. pole: the height of a ground post under it (0 = on a wall).
// size scales the whole torch down for ones far away.
function drawTorch(g, x, y, pole = 0, size = 1) {
  g.fillStyle = '#1d1712';
  if (pole) {
    g.fillRect(x - 1.2 * size, y, 2.4 * size, pole);
    g.fillRect(x - 3 * size, y + 10 * size, 6 * size, 1.5 * size); // a cross-tie
  } else g.fillRect(x - 1.5, y, 3, 12);
  const f = 0.85 + Math.sin(T * 17 + x) * 0.1 + Math.sin(T * 7.3 + x) * 0.07,
    r = 48 * f * size,
    gr = g.createRadialGradient(x, y - 3 * size, 1, x, y - 3 * size, r);
  gr.addColorStop(0, 'rgba(200,120,60,.22)');
  gr.addColorStop(1, 'rgba(200,120,60,0)');
  g.fillStyle = gr;
  g.fillRect(x - r, y - 3 * size - r, r * 2, r * 2);
  const s = size;
  g.fillStyle = 'rgba(200,128,66,.85)';
  g.beginPath();
  g.moveTo(x - 3 * s, y);
  g.quadraticCurveTo(x - 3.5 * s, y - 6 * f * s, x + Math.sin(T * 9 + x) * s, y - 11 * f * s);
  g.quadraticCurveTo(x + 3.5 * s, y - 6 * f * s, x + 3 * s, y);
  g.fill();
  g.fillStyle = 'rgba(220,180,110,.8)';
  g.beginPath();
  g.ellipse(x, y - 2.5 * s, 1.3 * s, 2.5 * f * s, 0, 0, 7);
  g.fill();
}

// The camp fire in the yard of the first stages: a wide warm glow, three licking flames and embers
// drifting up (the stones and logs under it are part of the keep art: firePit in art.js)
function drawCampfire(g, x) {
  const y = GY - 6,
    f = 0.85 + Math.sin(T * 11 + 1.3) * 0.09 + Math.sin(T * 4.7) * 0.07,
    r = 95 * f,
    gr = g.createRadialGradient(x, y - 4, 2, x, y - 4, r);
  gr.addColorStop(0, 'rgba(210,125,58,.3)');
  gr.addColorStop(0.4, 'rgba(200,115,55,.1)');
  gr.addColorStop(1, 'rgba(200,115,55,0)');
  g.fillStyle = gr;
  g.fillRect(x - r, y - 4 - r, r * 2, r * 2);
  for (const [dx, h, ph, col] of [
    [-3.5, 11, 0, 'rgba(190,100,50,.85)'],
    [3.5, 12, 2.1, 'rgba(190,100,50,.85)'],
    [0, 18, 4.2, 'rgba(210,135,66,.9)'],
  ]) {
    const hh = h * f * (1 + 0.16 * Math.sin(T * 13 + ph)),
      sway = Math.sin(T * 8 + ph) * 1.6;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x + dx - 4, y + 2);
    g.quadraticCurveTo(x + dx - 4.5, y - hh * 0.5, x + dx + sway, y - hh);
    g.quadraticCurveTo(x + dx + 4.5, y - hh * 0.5, x + dx + 4, y + 2);
    g.fill();
  }
  g.fillStyle = 'rgba(232,196,120,.85)';
  g.beginPath();
  g.ellipse(x, y - 2, 2.4, 5 * f, 0, 0, 7);
  g.fill();
  for (let i = 0; i < 4; i++) {
    const p = (T * 0.55 + i * 0.27) % 1,
      ex = x + Math.sin(T * 2.3 + i * 1.7) * 3 + Math.sin(i * 5.1) * 4 * p,
      ey = y - 8 - p * 46;
    g.fillStyle = `rgba(235,160,80,${(0.85 * (1 - p)).toFixed(3)})`;
    g.fillRect(ex - 0.8, ey - 0.8, 1.6, 1.6);
  }
}

// Behind the keep: a rare shooting star, the flickering campfires and torches of the horde.
function drawLiveBack(g) {
  if (!shoot && T > nextShoot) {
    const x = rand(180, 860),
      y = rand(30, 170),
      dir = rand() < 0.5 ? -1 : 1;
    shoot = { x, y, vx: dir * rand(420, 560), vy: rand(150, 230), t0: T, life: rand(0.6, 0.9) };
  }
  if (shoot) {
    const s = shoot,
      t = T - s.t0;
    const k = t / s.life,
      hx = s.x + s.vx * t,
      hy = s.y + s.vy * t,
      tail = 0.16,
      a = Math.sin(Math.min(1, k) * PI) * 0.55;
    const gr = g.createLinearGradient(hx, hy, hx - s.vx * tail, hy - s.vy * tail);
    gr.addColorStop(0, `rgba(215,220,235,${a.toFixed(3)})`);
    gr.addColorStop(1, 'rgba(215,220,235,0)');
    g.strokeStyle = gr;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(hx, hy);
    g.lineTo(hx - s.vx * tail, hy - s.vy * tail);
    g.stroke();
    if (k >= 1) {
      shoot = null;
      nextShoot = T + rand(12, 32);
    }
  }
  for (const [x, y] of CAMP) {
    const f = 0.8 + Math.sin(T * 13 + x) * 0.12 + Math.sin(T * 5.3 + x * 2) * 0.08;
    const gr = g.createRadialGradient(x, y - 4, 1, x, y - 4, 26 * f);
    gr.addColorStop(0, 'rgba(205,125,60,.32)');
    gr.addColorStop(1, 'rgba(205,125,60,0)');
    g.fillStyle = gr;
    g.fillRect(x - 28, y - 32, 56, 56);
    g.fillStyle = 'rgba(205,135,70,.8)';
    g.beginPath();
    g.moveTo(x - 2.4, y);
    g.quadraticCurveTo(x - 2.6, y - 4 * f, x, y - 7.5 * f);
    g.quadraticCurveTo(x + 2.6, y - 4 * f, x + 2.4, y);
    g.fill();
  }
  for (const x of CAMPT) drawTorch(g, x, hill(x) - 20, 22, 0.6);
}

// In front of the field: fireflies drifting and blinking low over the grass.
function drawLiveFront(g) {
  const nf = FLIES.length * SEA().flies; // only in the warm months (season.js)
  for (const [i, f] of FLIES.entries()) {
    if (i >= nf) break;
    const x = f.x + Math.sin(T * 0.31 * f.s + f.p) * 34,
      y = f.y + Math.sin(T * 0.47 * f.s + f.p * 2) * 14,
      b = Math.pow(Math.max(0, Math.sin(T * 1.2 * f.s + f.p)), 6);
    if (b < 0.02) continue;
    const gr = g.createRadialGradient(x, y, 0, x, y, 8);
    gr.addColorStop(0, `rgba(185,195,130,${(0.3 * b).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(185,195,130,0)');
    g.fillStyle = gr;
    g.fillRect(x - 8, y - 8, 16, 16);
    g.fillStyle = `rgba(215,222,160,${(0.85 * b).toFixed(3)})`;
    g.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
  }
}
