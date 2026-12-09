// Keep Defense: ranger.js
// The hero ranger: hired at camp from the Stone Keep on, stands on the wall and shoots the raiders who
// matter most first: sappers with kegs, then climbers on their ladders, then enemy archers, then the rest.
// Safe up on the wall, so the ranger never falls. Levels up from kills; arrows pierce from level 5 and
// every third shot is a volley of three from level 8.
// Saved per run in S: ranger (0/1), rName, rLvl, rXp, rBow, rQuiver, rPerks. S.rg is the figure on the wall.
// At levels 3, 6 and 9 the ranger earns a perk: one of two, picked at camp in the Ranger tab.

const RANGER = {
  hire: 260, // gold; needs a Stone Keep
  req: 2,
  bow: [200, 320, 440], // Ranger's bow: +30% damage per level
  quiver: [180, 300, 420], // Ranger's quiver: 12% quicker draw per level
  maxLvl: 10,
  names: ['Wren', 'Rowan', 'Sorrel', 'Linden', 'Fenna', 'Hale', 'Ash'],
};
// Where the ranger stands on each keep stage [x, y] (feet); stages before the Stone Keep have no spot
const RPOST = [null, null, [244, 532], [130, 400], [306, 430], [306, 430]];
// Perks, in pairs: [level, [id, name, description], [id, name, description]]
const RPERKS = [
  [
    3,
    ['fire', 'Fire Arrows', 'Arrows set raiders burning for a further third of their damage.'],
    ['eagle', 'Eagle Eye', 'Arrows hit 15% harder, and bosses and giants 80% harder.'],
  ],
  [
    6,
    ['swift', 'Swift Hands', 'Draws 20% faster.'],
    ['keen', 'Keen Sight', 'One arrow in five strikes a weak spot for triple damage.'],
  ],
  [
    9,
    ['storm', 'Arrow Storm', 'Volleys loose five arrows instead of three.'],
    ['pin', 'Pinning Shot', 'Arrows pin walking raiders in place for a second and a half.'],
  ],
];
const rHas = id => (S.rPerks || []).includes(id);
// The perk pair waiting to be picked, if any
const rPerkDue = () =>
  S.ranger ? RPERKS.find(([L], i) => S.rLvl >= L && (S.rPerks || []).length <= i) : null;

// Damage per arrow, seconds between shots, how many raiders an arrow passes through, volley every 3rd shot
function rStats() {
  const L = S.rLvl;
  return {
    dmg: 20 * (1 + 0.12 * (L - 1)) * (1 + 0.3 * S.rBow),
    rate: 1.7 * (1 - 0.03 * (L - 1)) * (1 - 0.12 * S.rQuiver) * (rHas('swift') ? 0.8 : 1),
    pierce: L >= 5 ? 2 : 1,
    volley: L >= 8 ? (rHas('storm') ? 5 : 3) : 0,
  };
}
// What a ranger arrow does to the raider it hits (called from the arrow code in update.js)
function rangerHit(a, e) {
  let d = a.dmg * (e.type === 'warlord' ? 0.5 : 1);
  if (rHas('eagle')) d *= e.t.boss || e.type === 'giant' ? 1.8 : 1.15;
  if (rHas('keen') && rand() < 0.2) {
    d *= 3;
    text(e.x, e.y - 50 * e.s, 'Weak spot!', '#c2ad7a');
  }
  damage(e, d);
  if (!e.dead && rHas('fire') && e.type !== 'bat') {
    e.burn = 3; // seconds
    e.burnD = (a.dmg * 0.33) / 3; // damage per second
  }
  if (!e.dead && rHas('pin') && e.state === 'walk' && e.t.mass < 50) e.pin = 1.5;
  if (e.dead) rangerKill(e);
}

function rangerReset() {
  const p = RPOST[S.lvl];
  S.rg = S.ranger && p ? { x: p[0], y: p[1], cd: 1, k: 0, shots: 0 } : null;
}

// How much the ranger wants to shoot a raider: lower is sooner
function rPrio(e, wl) {
  if (e.type === 'bat') return e.state === 'bite' ? 0 : 6;
  if (e.keg && e.fuse == null) return 1; // a sapper still carrying the keg
  if (e.state === 'climb') return 2;
  if (e.type === 'archer' || e.type === 'firearch') return 3;
  if (e.t.boss) return 4;
  return 5 + (e.x - wl) / 1000; // otherwise, the closest to the wall
}

function rangerKill(e) {
  ST.rKills++;
  S.rXp += e.t.boss ? 18 : e.type === 'giant' ? 8 : e.t.mass >= 2 ? 3 : 1.5;
  while (S.rLvl < RANGER.maxLvl && S.rXp >= kNeed(S.rLvl)) {
    S.rXp -= kNeed(S.rLvl);
    S.rLvl++;
    if (S.rg) {
      text(S.rg.x, S.rg.y - 70, 'Level ' + S.rLvl + '!', '#9fb08a');
      if (RPERKS.some(p => p[0] === S.rLvl))
        text(S.rg.x, S.rg.y - 88, 'Perk ready: choose at camp', '#a89a6a');
    }
    AU.play('ach');
  }
  if (S.rLvl >= RANGER.maxLvl) S.rXp = 0;
  checkAch();
}

function rangerShoot(r, e, dmg, pierce) {
  const ox = r.x + 6,
    oy = r.y - 30,
    T = clamp(Math.abs(e.x - ox) / 900, 0.25, 1),
    vx0 = e.state === 'walk' ? -e.t.spd : e.state === 'air' ? e.vx * 0.5 : 0,
    tx = e.x + vx0 * T,
    ty = e.state === 'climb' ? e.y - 20 : e.y - 24 * e.s;
  S.arrows.push({
    x: ox,
    y: oy,
    vx: (tx - ox) / T,
    vy: (ty - oy - 0.5 * AG * T * T) / T,
    dmg,
    f: 1,
    life: 3,
    rg: 1, // a ranger arrow: pierces, gives the ranger the kill, and finds the gap in a shield
    pierce,
    hit: new Set(),
  });
}

function rangerUpdate(dt) {
  const r = S.rg;
  if (!r) return;
  if (S.mode !== 'play') {
    r.k = 0;
    return;
  }
  r.cd -= dt;
  const st = rStats();
  r.k = clamp(1 - r.cd / st.rate, 0, 1);
  if (r.cd > 0) return;
  const wl = LV[S.lvl].wall,
    tg = S.enemies
      .filter(
        e =>
          !e.dead &&
          e.state !== 'held' &&
          (e.type === 'bat' ? e.x < r.x + 700 : e.x >= wl && e.x < W - 5) &&
          e.state !== 'corpse',
      )
      .sort((a, b) => rPrio(a, wl) - rPrio(b, wl));
  if (!tg.length) {
    r.cd = 0.2;
    return;
  }
  r.shots++;
  const n = st.volley && r.shots % 3 === 0 ? st.volley : 1;
  for (let i = 0; i < n; i++) rangerShoot(r, tg[Math.min(i, tg.length - 1)], st.dmg, st.pierce);
  r.cd = st.rate * rand(0.92, 1.08);
  r.k = 0;
  AU.play('tw');
}

// The ranger's look, with the bought gear: a bigger, darker bow with each Ranger's bow level (gilded tips at 3),
// and a fuller quiver with each Ranger's quiver level
const rGear = () => ({
  wpn: 'bow',
  hat: 'hood',
  cape: '#2f4030',
  bowR: 12 + S.rBow,
  bowCol: S.rBow >= 2 ? '#3d3026' : '#5c5146',
  bowTips: S.rBow >= 3,
  quiver: S.rQuiver >= 1,
  arrows: 1 + S.rQuiver,
});

function drawRanger(g) {
  const r = S.rg;
  if (!r) return;
  fig(g, r.x, r.y, 0.9, 0, 1, '#b4b09a', S.dawn ? 'cheer' : 'shoot', { ...rGear(), k: r.k, t: T });
  g.font = '700 10px Cinzel, Georgia, serif';
  g.textAlign = 'center';
  g.fillStyle = '#9fb08a';
  g.fillText('Lv ' + S.rLvl, r.x, r.y - 46);
}
