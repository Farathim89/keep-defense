// Keep Defense: knight.js
// The hero knight: hired at camp, guards the ground in front of the gate. Raiders who reach the knight
// stop and fight instead of hitting the wall. The knight steps out to strike raiders within reach of the
// gate (or rides out after enemy archers when the gate is quiet), levels up from fighting, heals between fights, and gets back up some time after falling.
// Saved per run in S: knight (0/1), kName, kLvl, kXp, kArms, kArmor, kPerks. S.kn is the figure on the field.
// At levels 3, 6 and 9 the knight earns a perk: one of two, picked at camp in the Knight tab.

const KNIGHT = {
  hire: 200, // gold; needs a Cabin & Palisade
  req: 1,
  arms: [180, 300, 420], // Knight's arms: +30% damage per level
  armor: [160, 280, 400], // Knight's armour: +30% health per level
  maxLvl: 10,
  downTime: 18, // seconds on the ground after falling
  sally: 340, // how far past the post the knight rides out after enemy archers
  names: [
    'Sir Aldric',
    'Dame Elowen',
    'Sir Bertram',
    'Dame Isolde',
    'Sir Godric',
    'Dame Rowena',
    'Sir Osric',
  ],
};
// Perks, in pairs: [level, [id, name, description], [id, name, description]]
const KPERKS = [
  [
    3,
    ['wall', 'Shield Wall', 'Takes 25% less damage and holds one more raider at once.'],
    ['cry', 'Battle Cry', 'Your archers draw 25% faster while the knight fights.'],
  ],
  [
    6,
    ['sweep', 'Wide Sweep', 'Cleaving swings hit everyone for full damage and knock raiders back.'],
    ['wind', 'Second Wind', 'Heals 6% health with every kill.'],
  ],
  [
    9,
    ['stand', 'Unbreakable', 'Once a night, stands back up at full health instead of falling.'],
    ['champ', 'Champion', 'Holds two more raiders at once, and strikes bosses and giants twice as hard.'],
  ],
];
const kHas = id => (S.kPerks || []).includes(id);
// The perk pair waiting to be picked, if any (the knight reached its level and has not chosen yet)
const kPerkDue = () =>
  S.knight ? KPERKS.find(([L], i) => S.kLvl >= L && (S.kPerks || []).length <= i) : null;
// The name of any hero's perk (knight, ranger or cleric: see RPERKS in ranger.js, CPERKS in cleric.js)
function perkName(id) {
  for (const [, a, b] of [...KPERKS, ...RPERKS, ...CPERKS])
    for (const p of [a, b]) if (p[0] === id) return p[1];
  return id;
}
// Picks a perk for whichever hero has it waiting
function choosePerk(id) {
  for (const [due, key] of [
    [kPerkDue(), 'kPerks'],
    [rPerkDue(), 'rPerks'],
    [cPerkDue(), 'cPerks'],
  ])
    if (due && (due[1][0] === id || due[2][0] === id)) {
      S[key] = [...(S[key] || []), id];
      AU.play('ach');
      checkAch();
      saveRun();
      return;
    }
}

// Health, damage per swing, seconds between swings, and whether swings cleave (level 5+)
function kStats() {
  const L = S.kLvl;
  return {
    max: Math.round(150 * (1 + 0.14 * (L - 1)) * (1 + 0.3 * S.kArmor)),
    dmg: 14 * (1 + 0.12 * (L - 1)) * (1 + 0.3 * S.kArms),
    rate: 0.9 - 0.02 * (L - 1),
    cleave: L >= 5,
  };
}
// Experience needed to reach the next level
const kNeed = L => 6 + 6 * L + 2 * L * L;
// Where the knight stands guard: just outside the wall
const kPost = () => LV[S.lvl].wall + 26;

// Puts the knight at the post with full health (start of a night, after hiring, after loading)
function knightReset() {
  S.kn = S.knight
    ? {
        x: kPost(),
        hp: kStats().max,
        down: 0,
        cd: 0.5,
        ph: 0,
        face: 1,
        swing: 0,
        moving: 0,
        stood: 0,
        fight: 0,
      }
    : null;
}

// How many raiders the knight can hold at once; the rest slip past to the wall
const kHold = () => 2 + (S.kLvl >= 3) + (S.kLvl >= 7) + (kHas('wall') ? 1 : 0) + (kHas('champ') ? 2 : 0);
// Does a walking raider bump into the knight and stop to fight? Sappers and rams push past; archers and
// casters stay back anyway.
function knightBlocks(e) {
  const k = S.kn;
  return (
    k &&
    !k.down &&
    e.off < 60 &&
    e.type !== 'sapper' &&
    e.type !== 'ram' &&
    e.x >= k.x - 4 &&
    e.x <= k.x + 14 + 8 * e.s &&
    S.enemies.filter(o => o.vsK && !o.dead && o.state === 'attack').length < kHold()
  );
}

function knightHurt(d) {
  const k = S.kn;
  if (!k || k.down) return;
  k.hp -= d * (kHas('wall') ? 0.75 : 1) * (cHas('sanct') ? 0.8 : 1); // Shield Wall, the cleric's Sanctuary
  k.flash = 0.12;
  if (k.hp <= 0 && kHas('stand') && !k.stood) {
    // Unbreakable: once a night, back on their feet
    k.stood = 1;
    k.hp = kStats().max;
    text(k.x, GY - 70, 'Unbreakable!', '#c2ad7a');
    AU.play('clank');
    return;
  }
  if (k.hp <= 0) {
    k.hp = 0;
    k.down = cHas('rise') ? 6 : KNIGHT.downTime;
    k.swing = 0;
    text(k.x, GY - 60, S.kName + ' falls!', '#a0524a');
    AU.play('breach');
    dust(k.x, GY, 6);
  }
}

// Heals the knight (Mend Walls); a fallen knight gets back up
function knightHeal(frac) {
  const k = S.kn;
  if (!k) return;
  const max = kStats().max;
  if (k.down) {
    k.down = 0;
    k.hp = max * frac;
  } else k.hp = Math.min(max, k.hp + max * frac);
  for (let i = 0; i < 8; i++)
    part(
      k.x + rand(-8, 8),
      GY - rand(10, 40),
      rand(-10, 10),
      rand(-50, -20),
      rand(0.8, 1.2),
      2,
      '#c2ad7a',
      'spark',
    );
}

function knightKill(e) {
  ST.kKills++;
  if (kHas('wind') && S.kn) S.kn.hp = Math.min(kStats().max, S.kn.hp + kStats().max * 0.06);
  knightXp(e.t.boss ? 12 : e.type === 'giant' ? 5 : e.t.mass >= 2 ? 2 : 1);
}
// Experience: from kills, and from every swing that lands (the knight learns by fighting, even when
// the archers take the kill)
function knightXp(n) {
  S.kXp += n;
  while (S.kLvl < KNIGHT.maxLvl && S.kXp >= kNeed(S.kLvl)) {
    S.kXp -= kNeed(S.kLvl);
    S.kLvl++;
    const k = S.kn;
    if (k) {
      k.hp = Math.min(kStats().max, k.hp + kStats().max * 0.3);
      text(k.x, GY - 70, 'Level ' + S.kLvl + '!', '#c2ad7a');
      if (KPERKS.some(p => p[0] === S.kLvl)) text(k.x, GY - 88, 'Perk ready: choose at camp', '#a89a6a');
    }
    AU.play('ach');
  }
  if (S.kLvl >= KNIGHT.maxLvl) S.kXp = 0;
  checkAch();
}

function knightUpdate(dt) {
  const k = S.kn;
  if (!k) return;
  const st = kStats(),
    post = kPost();
  k.swing = Math.max(0, k.swing - dt * 3.3);
  k.flash = Math.max(0, (k.flash || 0) - dt);
  k.moving = 0;
  k.fight = 0;
  if (k.down) {
    if (S.mode !== 'play') {
      k.down = 0;
      k.hp = st.max;
      return;
    }
    k.down -= dt;
    if (k.down <= 0) {
      k.down = 0;
      k.hp = st.max * 0.4;
      k.x = post;
      text(k.x, GY - 60, S.kName + ' rises', '#c2ad7a');
    }
    return;
  }
  // the nearest raider on the ground within reach of the gate
  let tg = null,
    best = 1e9;
  if (S.mode === 'play')
    for (const e of S.enemies) {
      if (e.dead || e.type === 'bat' || !['walk', 'attack', 'down', 'getup', 'climb'].includes(e.state))
        continue;
      if (e.x < post - 40 || e.x > post + 110) continue;
      const d = Math.abs(e.x - k.x);
      if (d < best) {
        best = d;
        tg = e;
      }
    }
  // nobody at the gate: ride out after the enemy archers shooting at the walls
  if (!tg && S.mode === 'play')
    for (const e of S.enemies) {
      if (e.dead || (e.type !== 'archer' && e.type !== 'firearch') || !['walk', 'attack'].includes(e.state))
        continue;
      if (e.x > post + KNIGHT.sally) continue;
      const d = Math.abs(e.x - k.x);
      if (d < best) {
        best = d;
        tg = e;
      }
    }
  if (!tg) {
    // back to the post, catching breath
    k.hp = Math.min(st.max, k.hp + st.max * 0.03 * dt);
    if (Math.abs(k.x - post) > 2) {
      k.face = post > k.x ? 1 : -1;
      k.x += k.face * Math.min(55 * dt, Math.abs(post - k.x));
      k.ph += dt * 7;
      k.moving = 1;
    } else k.face = 1;
    k.cd = Math.max(k.cd, 0.3);
    return;
  }
  const reach = 20 + 8 * tg.s;
  k.fight = 1;
  k.face = tg.x >= k.x ? 1 : -1;
  if (Math.abs(tg.x - k.x) > reach) {
    k.x = clamp(k.x + k.face * 80 * dt, post - 40, post + KNIGHT.sally);
    k.ph += dt * 9;
    k.moving = 1;
    return;
  }
  k.cd -= dt;
  if (k.cd > 0) return;
  k.cd = st.rate * rand(0.9, 1.1);
  k.swing = 1;
  const hits = st.cleave
    ? S.enemies.filter(
        e =>
          !e.dead &&
          e.type !== 'bat' &&
          ['walk', 'attack', 'down', 'getup', 'climb'].includes(e.state) &&
          (e.x - k.x) * k.face >= -6 &&
          Math.abs(e.x - k.x) <= reach + 6,
      )
    : [tg];
  const sweep = kHas('sweep');
  hits.forEach(e => {
    const big = kHas('champ') && (e.t.boss || e.type === 'giant') ? 2 : 1;
    damage(e, st.dmg * big * (e === tg || sweep ? 1 : 0.6)); // cleaving swings hit the others for 60%
    if (e === tg && !e.dead) knightXp(2);
    if (e.dead) knightKill(e);
    else if (e.t.mass < 3 && e.state === 'walk') e.x += sweep ? 14 : 5; // knocked back a step
  });
  AU.play(tg.t.mass >= 50 || tg.type === 'shield' ? 'clank' : 'hit');
  part(
    k.x + k.face * 16,
    GY - 26,
    k.face * rand(20, 80),
    rand(-80, -20),
    rand(0.15, 0.3),
    1.5,
    '#a9a294',
    'spark',
  );
}

// The knight's look, with the bought gear: Knight's arms lengthen the blade (a gilded guard from level 2,
// a gleaming edge at 3); Knight's armour adds a pauldron, then a shield in the keep's colours, then gold trim
const kGear = () => ({
  wpn: 'sword',
  shield: 1,
  hat: 'greathelm',
  cape: look('ban')[2],
  blade: S.kArms,
  armour: S.kArmor,
});

function drawKnight(g) {
  const k = S.kn;
  if (!k || atCamp()) return; // at camp the knight sits by the fire (drawYard)
  const down = k.down > 0,
    rise = down && k.down < 1 ? k.down : 1;
  g.save();
  if (k.flash > 0) g.filter = 'brightness(1.8)';
  fig(
    g,
    k.x,
    GY,
    1.08,
    down ? (-PI / 2) * rise : 0,
    k.face,
    '#cfc8b6',
    k.swing > 0 ? 'strike' : k.moving ? 'walk' : S.dawn ? 'cheer' : 'stand',
    {
      ...kGear(),
      t: T,
      ph: k.ph,
      k: 1 - k.swing,
      alpha: down ? 0.75 : 1,
    },
  );
  g.restore();
  if (down) return;
  // health bar and level badge
  const st = kStats(),
    r = clamp(k.hp / st.max, 0, 1),
    y = GY - 64;
  g.fillStyle = 'rgba(0,0,0,.55)';
  g.fillRect(k.x - 16, y, 32, 4);
  g.fillStyle = r < 0.3 ? '#9a4a3a' : '#a89a6a';
  g.fillRect(k.x - 16, y, 32 * r, 4);
  g.font = '700 10px Cinzel, Georgia, serif';
  g.textAlign = 'center';
  g.fillStyle = '#c2ad7a';
  g.fillText('Lv ' + S.kLvl, k.x, y - 4);
}
