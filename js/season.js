// Keep Defense: season.js
// Seasons across the siege: the 30 nights run from late summer through autumn and the first frosts into
// deep winter (in Endless the year turns on, six nights a season, starting with spring). The season colours
// the grass and the leaves on the field's trees, sends leaves drifting down in autumn, keeps the fireflies to
// the warm months, lays frost and then snow along every top edge of the hills, the trees and the keep, and
// makes snow likelier and rain rarer as winter comes.

// grass: tuft colours; leaf: leaf colours on the field's trees (null: bare); leafN: how full the trees are;
// flies: how many fireflies; cap: [depth in px, strength] of the frost or snow lying on the far range, the
// near hills and field, and the keep; ground: snow over the field; wx: weather odds as [clear up to, rain up
// to, fog up to] of a roll from 0 to 1 (the rest is snow)
const SEASON = {
  spring: {
    name: 'Spring',
    sub: 'The thaw comes, and the fields green again',
    grass: ['#1e2c2b', '#26362f'],
    leaf: ['#18251d', '#1d2b1c', '#233221'],
    leafN: 0.8,
    flies: 0.6,
    cap: null,
    ground: 0,
    wx: [0.5, 0.8, 1],
  },
  summer: {
    name: 'Late summer',
    sub: 'Warm nights, and fireflies over the grass',
    grass: ['#1f2b2c', '#28352e'],
    leaf: ['#16211b', '#1a281b', '#1f2d1f'],
    leafN: 1,
    flies: 1,
    cap: null,
    ground: 0,
    wx: [0.55, 0.8, 1],
  },
  autumn: {
    name: 'Autumn',
    sub: 'The leaves turn and fall',
    grass: ['#2c2a28', '#383128'],
    leaf: ['#4e2e1e', '#5a4024', '#44261d', '#603c24'],
    leafN: 0.65,
    flies: 0.25,
    cap: null,
    ground: 0,
    wx: [0.45, 0.75, 1],
  },
  frost: {
    name: 'First frost',
    sub: 'Frost on the walls. Winter is coming',
    grass: ['#2b3240', '#363e4e'],
    leaf: ['#4a3426', '#3e2c22'],
    leafN: 0.15,
    flies: 0,
    cap: { range: [4, 0.35], near: [1.6, 0.4], keep: [1.6, 0.45] },
    ground: 0.05,
    wx: [0.45, 0.55, 0.75],
  },
  winter: {
    name: 'Deep winter',
    sub: 'Snow lies deep on the walls',
    grass: ['#3a4253', '#465064'],
    leaf: null,
    leafN: 0,
    flies: 0,
    cap: { range: [7, 0.45], near: [3.6, 0.75], keep: [4, 0.9] },
    ground: 0.17,
    wx: [0.4, 0.4, 0.5],
  },
};

// The season of night n
function seasonFor(n) {
  if (n <= 30) return n < 8 ? 'summer' : n < 16 ? 'autumn' : n < 23 ? 'frost' : 'winter';
  return ['spring', 'summer', 'autumn', 'frost', 'winter'][Math.floor((n - 31) / 6) % 5];
}
// The season on screen: the night being fought, or the one just survived at camp (summer on the menu)
const seasonNow = () => seasonFor(typeof S !== 'undefined' && S && S.night ? S.night : 1);
const SEA = () => SEASON[seasonNow()];

// Frost or snow lying along every upward-facing edge of a layer: wherever a solid pixel has open air within
// a few pixels above it, it is whitened, fading with depth. Drifts: how deep and how bright it lies wanders
// along the edge (per column, from noise), so a long ridge doesn't get an even band.
// The layer must be transparent around its shapes (the sky is not in it).
function snowCap(c, depth, strength) {
  const g = c.getContext('2d'),
    w = c.width,
    h = c.height,
    im = g.getImageData(0, 0, w, h),
    p = im.data,
    run = new Uint16Array(w),
    dep = new Float32Array(w),
    amt = new Float32Array(w),
    col = [206, 214, 228];
  for (let x = 0; x < w; x++) {
    const n = clamp(fbm(x / (34 * K), 7.7, 3) * 1.8 - 0.35, 0.1, 1);
    dep[x] = Math.max(1, depth * K * (0.45 + 0.75 * n));
    amt[x] = strength * (0.55 + 0.45 * n);
  }
  for (let y = 0; y < h; y++)
    for (let x = 0, i = y * w * 4; x < w; x++, i += 4) {
      if (p[i + 3] < 200) {
        run[x] = 0;
        continue;
      }
      const r = ++run[x];
      if (r > dep[x]) continue;
      const a = amt[x] * (1 - 0.6 * ((r - 1) / dep[x]) ** 2);
      p[i] += (col[0] - p[i]) * a;
      p[i + 1] += (col[1] - p[i + 1]) * a;
      p[i + 2] += (col[2] - p[i + 2]) * a;
    }
  g.putImageData(im, 0, 0);
}

// Snow over the field in deep winter: a pale wash, brighter drifts, darker trodden ground on the road
function snowField(g, amt) {
  if (!amt) return;
  const gr = g.createLinearGradient(0, GY, 0, H);
  gr.addColorStop(0, `rgba(196,206,224,${(amt * 1.3).toFixed(3)})`);
  gr.addColorStop(1, `rgba(150,162,186,${(amt * 0.7).toFixed(3)})`);
  g.fillStyle = gr;
  g.fillRect(0, GY, W, H - GY);
  mottle(g, 0, GY, W, H - GY, [210, 218, 232], amt * 0.9, 40, 0.5, 'source-over', 260);
  g.fillStyle = `rgba(20,24,32,${(amt * 0.6).toFixed(3)})`;
  g.fillRect(150, GY + 9, W - 150, 15);
}

// Leaves on the field's trees: a cluster at the tips of the outer twigs (scenery.js gathers them)
function treeLeaves(g, tips) {
  const s = SEA();
  if (!s.leaf) return;
  for (const [x, y] of tips) {
    if (sr() > s.leafN) continue;
    for (let k = 0; k < 3; k++) {
      g.fillStyle = s.leaf[Math.floor(sr() * s.leaf.length)];
      g.beginPath();
      g.ellipse(x + (sr() - 0.5) * 7, y + (sr() - 0.5) * 6, 2.6 + sr() * 2.4, 2 + sr() * 1.8, sr() * 3, 0, 7);
      g.fill();
    }
  }
}

// Autumn leaves drifting down across the field, swaying, with the clock T (fixed seeds, like the snow)
const LEAVES = [...Array(34)].map(() => ({
  x: rand(W + 200),
  y: rand(H),
  v: rand(16, 30),
  sw: rand(14, 34),
  p: rand(7),
  c: Math.floor(rand(4)),
}));
function drawSeasonFront(g) {
  if (seasonNow() !== 'autumn' || S.mode === 'menu') return;
  const cols = SEASON.autumn.leaf;
  for (const l of LEAVES) {
    const y = ((l.y + T * l.v) % (H + 40)) - 20,
      x = ((l.x + T * 14 + Math.sin(T * 0.9 + l.p) * l.sw) % (W + 200)) - 100,
      spin = Math.sin(T * 2.2 + l.p);
    g.fillStyle = cols[l.c];
    g.globalAlpha = 0.75;
    g.beginPath();
    g.ellipse(x, y, 2.6, Math.max(0.5, Math.abs(spin) * 1.7), T * 1.3 + l.p, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}
