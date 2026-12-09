// Keep Defense: yard.js
// Life in the keep, drawn live on top of the keep art:
//  - At camp (between nights) the garrison gathers round a fire in the yard. One archer stays on watch at
//    the first post (and the ranger on the wall); the others sit or warm their hands, the knight sharpens
//    a sword on the log seat, the cleric blesses the fire, and villagers stroll the yard. More villagers
//    live in the keep as it grows.
//  - Upgrades you can see: archer training kits the archers out (quiver, iron hat, tabard, plume) and
//    flies a pennant on the walls for every two levels; boiling oil gets a brazier under the cauldron and
//    steams at level 3; the catapult gets a pile of boulders; the mage tower glows brighter with every level.
//  - Raising the keep: scaffolding goes up round the old keep, the new one appears behind it in a cloud of
//    dust while workers hammer away, then the scaffolding comes down. S.build holds the animation (not saved).

// Per keep stage: the yard fire (x), spots round it for the archers [x, face, pose] in the order they fill,
// the cleric's spot [x, face], where villagers walk (stretches [from, to], shared out among them) and how many
const YARD = [
  { fire: 16, seats: [], cleric: null, walk: [[56, 146]], folk: 1 },
  { fire: 30, seats: [[12, 1, 'warm']], cleric: null, walk: [[66, 166]], folk: 2 },
  {
    fire: 128,
    seats: [
      [108, 1, 'sitwarm'],
      [184, -1, 'warm'],
      [90, 1, 'warm'],
      [202, -1, 'warm'],
    ],
    cleric: null,
    walk: [
      [6, 66],
      [214, 252],
    ],
    folk: 2,
  },
  {
    fire: 128,
    seats: [
      [108, 1, 'sitwarm'],
      [184, -1, 'warm'],
      [90, 1, 'warm'],
      [202, -1, 'warm'],
    ],
    cleric: [66, 1],
    walk: [
      [6, 44],
      [216, 282],
    ],
    folk: 3,
  },
  {
    fire: 150,
    seats: [
      [128, 1, 'sitwarm'],
      [206, -1, 'warm'],
      [110, 1, 'warm'],
      [226, -1, 'warm'],
      [92, 1, 'warm'],
    ],
    cleric: [70, 1],
    walk: [
      [6, 50],
      [244, 334],
    ],
    folk: 4,
  },
  {
    fire: 150,
    seats: [
      [128, 1, 'sitwarm'],
      [206, -1, 'warm'],
      [110, 1, 'warm'],
      [226, -1, 'warm'],
      [92, 1, 'warm'],
    ],
    cleric: [70, 1],
    walk: [
      [6, 50],
      [244, 334],
      [350, 418],
    ],
    folk: 5,
  },
]; // Pennants on the walls, one for every two levels of archer training [x, y of the pole's foot]
const PENN = [
  [
    [190, 547],
    [160, 549],
  ],
  [
    [244, 520],
    [200, 520],
  ],
  [
    [262, 520],
    [208, 520],
    [188, 409],
  ],
  [
    [290, 489],
    [226, 489],
    [192, 519],
    [72, 389],
  ],
  [
    [338, 419],
    [290, 419],
    [202, 469],
    [96, 349],
  ],
  [
    [338, 419],
    [377, 399],
    [290, 419],
    [202, 469],
  ],
];
// How high the scaffolding climbs for each keep stage (the top of its tallest building, less a little)
const SCAF_TOP = [480, 430, 400, 380, 340, 340];

const atCamp = () => S.mode === 'shop';
let FOLK = [],
  folkLvl = -1;

// Villagers: a mix of looks, each strolling the yard and stopping now and then
function folkReset() {
  const W2 = YARD[S.lvl].walk;
  folkLvl = S.lvl;
  FOLK = [...Array(YARD[S.lvl].folk)].map((_, i) => ({
    w: W2[i % W2.length],
    x: rand(...W2[i % W2.length]),
    face: rand() < 0.5 ? 1 : -1,
    spd: rand(12, 20),
    ph: rand(7),
    rest: rand(0, 3),
    col: ['#8f887a', '#857d70', '#958c7c'][i % 3],
    robe: i % 2 ? ['#4a4238', '#3f4148', '#4b3a36'][i % 3] : null,
    cap: i % 2 === 0,
    s: rand(0.8, 0.88),
  }));
}

function yardUpdate(dt) {
  if (S.build) {
    const b = S.build,
      t0 = b.t;
    b.t += dt;
    // hammering while the scaffolding goes up and comes down, a crash when the new keep stands
    if (Math.floor(t0 / 0.28) !== Math.floor(b.t / 0.28) && (b.t < 1 || b.t > 1.7)) AU.play('hit');
    if (t0 < 1.05 && b.t >= 1.05) {
      AU.play('build');
      S.shake = 6;
      for (let i = 0; i < 46; i++) dust(rand(10, LV[S.lvl].wall), GY - rand(0, 200), 1);
    }
    if (b.t > 1 && b.t < 1.8 && rand() < dt * 30) dust(rand(10, LV[S.lvl].wall), GY - rand(0, 220), 1);
    if (b.t >= b.dur) S.build = null;
  }
  // the oil cauldron steams at level 3
  if (S.oil >= 3 && OILP[S.lvl] && rand() < dt * 3) {
    const [x, y] = OILP[S.lvl];
    part(x + rand(-4, 4), y - 10, rand(-4, 4), rand(-22, -12), 1.6, 3, '150,156,168', 'smoke');
  }
  if (!atCamp()) return;
  if (folkLvl !== S.lvl || FOLK.length !== YARD[S.lvl].folk) folkReset();
  for (const f of FOLK) {
    const [a, b] = f.w;
    if (f.rest > 0) {
      f.rest -= dt;
      continue;
    }
    f.x += f.face * f.spd * dt;
    f.ph += dt * f.spd * 0.42;
    if (f.x < a || f.x > b) {
      f.x = clamp(f.x, a, b);
      f.face *= -1;
    }
    if (rand() < dt * 0.25) f.rest = rand(1.5, 4.5);
  }
  // sparks off the knight's whetstone
  if (S.knight && rand() < dt * 1.6) {
    const x = YARD[S.lvl].fire + 20 - 14;
    part(x + rand(-3, 3), GY - 17, rand(-40, 10), rand(-60, -20), rand(0.2, 0.4), 1.2, '#d8c49a', 'spark');
  }
}

// A seated figure: fig with its feet on the ground and the hips on a seat
const sitY = s => GY + 8.8 * s;
// The archer's kit for the training level: quiver, iron hat, tabard, plume
function archerKit() {
  const L = S.archLvl;
  return {
    wpn: 'bow',
    quiver: L >= 1,
    hat: L >= 3 ? 'kettle' : null,
    tabard: L >= 5 ? look('ban')[2] : null,
    plume: L >= 7,
  };
}

// The garrison and villagers in the yard at camp (drawn before the front layer of the keep)
function drawYard(g) {
  if (!atCamp() || S.build) return;
  const Y = YARD[S.lvl];
  if (CAMPFIRE[S.lvl] == null) {
    firePit(g, Y.fire);
    drawCampfire(g, Y.fire);
  }
  for (const f of FOLK)
    fig(g, f.x, GY, f.s, 0, f.face, f.col, f.rest > 0 ? 'stand' : 'walk', {
      ph: f.ph,
      robe: f.robe,
      hat: f.cap ? 'cap' : null,
    });
  // archers off duty: everyone but the first post's sentry
  S.def.slice(1).forEach((d, i) => {
    const seat = Y.seats[i];
    if (!seat) return;
    const [x, face, kind] = seat,
      sit = kind.startsWith('sit');
    fig(g, x, sit ? sitY(0.82) : GY, 0.82, 0, face, '#a89d86', kind, {
      ...archerKit(),
      wpn: null, // bows set down for the night
      t: T,
    });
  });
  if (S.knight) {
    const x = Y.fire + 20;
    // the shield leans on the log beside the knight
    g.fillStyle = '#363a44';
    g.strokeStyle = '#5c6270';
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(x + 9, GY - 22, 7, 22, 2);
    g.fill();
    g.stroke();
    fig(g, x, sitY(1.08), 1.08, 0, -1, '#cfc8b6', 'sharpen', {
      wpn: 'sword',
      hat: 'greathelm',
      cape: look('ban')[2],
      t: T,
    });
  }
  if (S.cleric && Y.cleric) {
    const [x, face] = Y.cleric;
    fig(g, x, GY, 0.92, 0, face, '#c8c0aa', 'cast', {
      t: T,
      k: 0.3 + Math.sin(T * 1.3) * 0.2,
      robe: '#5a523f',
      hat: 'hood',
      orb: 0.5 + Math.sin(T * 2) * 0.15,
      orbRGB: '214,196,140',
      orbCore: '#e6d9a8',
    });
  }
}

// Upgrades on the keep that are drawn live: pennants, the oil brazier, the boulder pile, the mage's glow
function drawUpgrades(g) {
  const n = Math.min(PENN[S.lvl].length, Math.floor(S.archLvl / 2));
  for (let i = 0; i < n; i++) {
    const [x, y] = PENN[S.lvl][i];
    g.strokeStyle = '#22252c';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - 20);
    g.stroke();
    g.fillStyle = look('ban')[2];
    g.beginPath();
    g.moveTo(x + 1, y - 20);
    for (let k = 1; k <= 4; k++)
      g.lineTo(x + 1 + k * 3, y - 20 + k * 1.1 + Math.sin(T * 5 - k + i) * k * 0.4);
    g.lineTo(x + 1, y - 12);
    g.fill();
  }
  if (S.oil >= 2 && OILP[S.lvl]) {
    // a brazier keeps the oil on the boil
    const [x, y] = OILP[S.lvl],
      f = 0.8 + Math.sin(T * 14 + x) * 0.15,
      gr = g.createRadialGradient(x, y, 1, x, y, 26 * f);
    gr.addColorStop(0, 'rgba(210,120,55,.35)');
    gr.addColorStop(1, 'rgba(210,120,55,0)');
    g.fillStyle = gr;
    g.fillRect(x - 28, y - 28, 56, 56);
    g.fillStyle = `rgba(215,130,60,${(0.7 * f).toFixed(3)})`;
    g.beginPath();
    g.ellipse(x, y - 1, 5, 2.2 * f, 0, 0, 7);
    g.fill();
  }
  if (S.cata && S.lvl >= 4) {
    // boulders stacked by the catapult, more with every level
    const [x, y] = CATA;
    for (let i = 0; i < S.cata * 2; i++) {
      const bx = x + 22 + (i % 3) * 5 + (i >= 3 ? 2.5 : 0),
        by = y - 3 - Math.floor(i / 3) * 4.5;
      g.fillStyle = i % 2 ? '#43464d' : '#4a4c52';
      g.beginPath();
      g.arc(bx, by, 2.6, 0, 7);
      g.fill();
    }
  }
  if (S.mage) {
    // the tower window glows brighter with every level; from level 3 motes of light circle the top
    const gl = 0.06 + 0.05 * S.mage,
      gr = g.createRadialGradient(37, 391, 2, 37, 391, 34);
    gr.addColorStop(0, `rgba(150,140,215,${gl.toFixed(3)})`);
    gr.addColorStop(1, 'rgba(150,140,215,0)');
    g.fillStyle = gr;
    g.fillRect(3, 357, 68, 68);
    if (S.mage >= 3)
      for (let i = 0; i < S.mage - 1; i++) {
        const a = T * 1.1 + (i * PI * 2) / (S.mage - 1);
        g.fillStyle = `rgba(185,175,235,${(0.5 + Math.sin(T * 3 + i) * 0.25).toFixed(3)})`;
        g.beginPath();
        g.arc(38 + Math.cos(a) * 24, 330 + Math.sin(a) * 7, 1.6, 0, 7);
        g.fill();
      }
  }
}

// Starts the building of a new keep stage (castleC and castleF already hold the new keep)
function startBuild(oldC, oldF) {
  S.build = { t: 0, dur: 2.8, oldC, oldF };
}
// The keep while it is being raised: the old keep, then the new one fading in behind the scaffolding
function drawBuild(g) {
  const b = S.build,
    k = clamp((b.t - 1) / 0.6, 0, 1);
  if (k < 1) {
    g.globalAlpha = 1 - k;
    g.drawImage(b.oldC, 0, 0, W, H);
    if (b.oldF) g.drawImage(b.oldF, 0, 0, W, H);
  }
  g.globalAlpha = k;
  g.drawImage(castleC, 0, 0, W, H);
  if (castleF) g.drawImage(castleF, 0, 0, W, H);
  g.globalAlpha = 1;
}
// The scaffolding and its workers, drawn over the keep while it is being raised
function drawScaffold(g) {
  const b = S.build;
  if (!b) return;
  const up = clamp(b.t / 0.9, 0, 1),
    down = clamp((b.t - 1.9) / 0.8, 0, 1),
    grow = up * (1 - down),
    wl = LV[S.lvl].wall,
    top = GY - (GY - SCAF_TOP[S.lvl]) * (1 - Math.pow(1 - grow, 2));
  if (grow <= 0) return;
  g.globalAlpha = Math.min(1, grow * 3);
  g.strokeStyle = '#3a2e24';
  g.lineWidth = 2.4;
  g.beginPath();
  for (let x = 8; x <= wl; x += 30) {
    g.moveTo(x, GY);
    g.lineTo(x, top);
  }
  g.stroke();
  g.lineWidth = 1.4;
  g.beginPath();
  for (let y = GY - 40; y > top; y -= 40)
    for (let x = 8; x + 30 <= wl; x += 30) {
      g.moveTo(x, y);
      g.lineTo(x + 30, y);
      if ((x / 30 + y / 40) % 2 < 1) {
        g.moveTo(x, y + 40);
        g.lineTo(x + 30, y);
      }
    }
  g.stroke();
  // planks to stand on, and two workers hammering on them
  g.fillStyle = '#4a3b2c';
  const levels = [];
  for (let y = GY - 80; y > top + 8; y -= 80) levels.push(y);
  for (const y of levels) g.fillRect(4, y - 3, wl - 4, 3);
  levels.slice(0, 2).forEach((y, i) => {
    const x = wl * (0.3 + i * 0.4);
    fig(g, x, y - 3, 0.72, 0, i ? -1 : 1, '#8f887a', 'strike', {
      k: (b.t * 3.6 + i * 0.5) % 1,
      wpn: 'club',
      hat: 'cap',
    });
  });
  g.globalAlpha = 1;
}
