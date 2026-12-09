// Keep Defense: cleric.js
// The hero cleric: hired at camp from the Walled Keep on, stands behind the walls and prays.
// Each prayer helps where it is needed most: gets a fallen knight back up sooner, heals a hurt knight,
// or mends the walls a little. Safe behind the walls. Levels up from prayers that helped.
// Saved per run in S: cleric (0/1), cName, cLvl, cXp, cBless, cHymn, cPerks. S.cl is the figure.
// At levels 3, 6 and 9 the cleric earns a perk: one of two, picked at camp in the Cleric tab.

const CLERIC = {
  hire: 300, // gold; needs a Walled Keep
  req: 3,
  bless: [220, 340, 460], // Blessed oils: prayers heal 30% more per level (needs a Castle)
  hymn: [200, 320, 440], // Hymnal: prays 12% sooner per level (needs a Castle Town)
  maxLvl: 10,
  names: ['Brother Anselm', 'Sister Maud', 'Father Cuthbert', 'Mother Agnes', 'Brother Tobin', 'Sister Hild'],
};
// Perks, in pairs: [level, [id, name, description], [id, name, description]]
const CPERKS = [
  [
    3,
    ['ward', 'Warding Prayer', 'Every prayer also puts out a fire on the walls.'],
    ['zeal', 'Zeal', 'Prays 20% sooner.'],
  ],
  [
    6,
    ['smite', 'Smite', 'Every prayer also strikes the raider nearest the wall with holy light.'],
    ['grace', 'Grace', 'Prayers heal 30% more.'],
  ],
  [
    9,
    ['sanct', 'Sanctuary', 'Your knight takes 20% less damage.'],
    ['rise', 'Rise Again', 'A fallen knight gets back up after 6 s instead of 18.'],
  ],
];
const cHas = id => !!(S.cl && (S.cPerks || []).includes(id));
const cPerkDue = () =>
  S.cleric ? CPERKS.find(([L], i) => S.cLvl >= L && (S.cPerks || []).length <= i) : null;

// Heal strength (share of the knight's health, share of the walls' health), seconds between prayers,
// and holy damage for Smite
function cStats() {
  const L = S.cLvl,
    pow = (1 + 0.1 * (L - 1)) * (1 + 0.3 * S.cBless) * (S.cPerks.includes('grace') ? 1.3 : 1);
  return {
    knight: 0.12 * pow,
    walls: 0.0105 * pow,
    rate: 5.5 * (1 - 0.03 * (L - 1)) * (1 - 0.12 * S.cHymn) * (S.cPerks.includes('zeal') ? 0.8 : 1),
    smite: 45 * (1 + 0.12 * (L - 1)),
  };
}
// Where the cleric stands on each keep stage [x, y] (feet): on the low wall of the Walled Keep, then in the
// street inside the castle walls
const CPOST = [null, null, null, [207, 530], [59, 600], [59, 600]];

function clericReset() {
  const p = CPOST[S.lvl];
  S.cl = S.cleric && p ? { x: p[0], y: p[1], cd: 2, k: 0, glow: 0 } : null;
}

function clericXp(n) {
  S.cXp += n;
  while (S.cLvl < CLERIC.maxLvl && S.cXp >= kNeed(S.cLvl)) {
    S.cXp -= kNeed(S.cLvl);
    S.cLvl++;
    if (S.cl) {
      text(S.cl.x, S.cl.y - 70, 'Level ' + S.cLvl + '!', '#d6c79a');
      if (CPERKS.some(p => p[0] === S.cLvl))
        text(S.cl.x, S.cl.y - 88, 'Perk ready: choose at camp', '#a89a6a');
    }
    AU.play('ach');
  }
  if (S.cLvl >= CLERIC.maxLvl) S.cXp = 0;
  checkAch();
}

// A column of golden light where a prayer lands
function holyLight(x, y) {
  for (let i = 0; i < 12; i++)
    part(
      x + rand(-7, 7),
      y - rand(0, 50),
      rand(-8, 8),
      rand(-60, -25),
      rand(0.6, 1.1),
      2,
      '#d6c79a',
      'spark',
    );
}

function clericUpdate(dt) {
  const c = S.cl;
  if (!c) return;
  c.glow = Math.max(0, c.glow - dt * 1.5);
  if (S.mode !== 'play') {
    c.k = 0;
    return;
  }
  const st = cStats();
  c.cd -= dt;
  c.k = clamp(1 - c.cd / st.rate, 0, 1);
  if (c.cd > 0) return;
  const k = S.kn,
    kmax = S.knight ? kStats().max : 0;
  let helped = 0;
  if (k && k.down > 0) {
    // a fallen knight: back on their feet sooner
    k.down = Math.max(0.05, k.down - 4);
    holyLight(k.x, GY);
    helped = 1;
  } else if (k && k.hp < kmax * 0.75) {
    const h = Math.min(kmax - k.hp, kmax * st.knight);
    k.hp += h;
    ST.cHeal += h;
    holyLight(k.x, GY);
    text(k.x, GY - 74, '+' + Math.round(h), '#d6c79a');
    helped = 1;
  } else if (S.hp < S.maxHp) {
    const h = Math.min(S.maxHp - S.hp, S.maxHp * st.walls);
    S.hp += h;
    ST.cHeal += h;
    holyLight(LV[S.lvl].wall - 6, GY - 30);
    text(LV[S.lvl].wall - 20, GY - 120, '+' + Math.round(h) + ' HP', '#d6c79a');
    helped = 1;
  }
  if (cHas('ward') && S.fires.length) {
    const f = S.fires[0];
    douse(f);
    holyLight(f.x, f.y + 10);
    helped = 1;
  }
  if (cHas('smite')) {
    const wl = LV[S.lvl].wall,
      tg = S.enemies
        .filter(e => !e.dead && e.type !== 'bat' && e.state !== 'held' && e.x >= wl && e.x < W)
        .sort((a, b) => a.x - b.x)[0];
    if (tg) {
      damage(tg, st.smite);
      holyLight(tg.x, GY);
      S.flash = Math.max(S.flash, 0.12);
      if (tg.dead) clericXp(2);
      helped = 1;
    }
  }
  if (helped) {
    c.cd = st.rate * rand(0.92, 1.08);
    c.glow = 1;
    AU.play('mend');
    clericXp(2);
  } else c.cd = 0.5; // nothing to do yet
}

// The cleric's look, with the bought gear: Blessed oils make the orb bigger and add gold trim to the robe
// (level 2); the Hymnal puts a book in the other hand, glowing at level 3
const cGear = () => ({
  robe: '#5a523f',
  hat: 'hood',
  orbRGB: '214,196,140',
  orbCore: '#e6d9a8',
  orbR: 1 + 0.18 * S.cBless,
  trim: S.cBless >= 2,
  book: S.cHymn >= 1,
  bookGlow: S.cHymn >= 3,
});

function drawCleric(g) {
  const c = S.cl;
  if (!c || (atCamp() && YARD[S.lvl].cleric)) return; // at camp the cleric blesses the fire (drawYard)
  fig(g, c.x, c.y, 0.92, 0, 1, '#c8c0aa', 'cast', {
    ...cGear(),
    t: T,
    k: c.k,
    orb: (0.4 + c.k * 0.5 + c.glow * 0.8) * (1 + 0.18 * S.cBless),
  });
  g.font = '700 10px Cinzel, Georgia, serif';
  g.textAlign = 'center';
  g.fillStyle = '#d6c79a';
  g.fillText('Lv ' + S.cLvl, c.x, c.y - 58);
}
