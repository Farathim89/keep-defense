// Keep Defense: logic.js
// Game rules: damage, spawning, kegs, fires, the Warlord rally, waves, nights, game over, the mage and spells.

const grip = () => 1 + 0.25 * S.grip;
function buildDef() {
  S.def = ARCH[S.lvl].slice(0, S.archers).map(([x, y]) => ({ x, y, cd: rand(1), k: 0 }));
}
function damage(e, d, root) {
  if (e.dead || d <= 0) return;
  if (e.t.boss && root) d *= 0.6;
  e.hp -= d;
  if (d >= 1) e.flash = 0.12;
  if (e.hp <= 0) {
    const gd = e.raised ? 1 : Math.max(1, Math.round(e.t.gold * DIFF[S.diff].gold)) * (S.blood ? 2 : 1);
    e.dead = true;
    S.gold += gd;
    S.kills++;
    ST.kills++;
    ST.gold += gd;
    const [cx, cy] = center(e);
    text(cx, cy - 30 * e.s, '+' + gd);
    blood(cx, cy, 5 + e.s * 4);
    AU.play('coin');
    if (root) {
      const c = (S.combo[root] = (S.combo[root] || 0) + 1);
      if (c >= 3) unlock('combo3');
    }
    if (e.type === 'giant') unlock('giant');
    if (e.t.boss) {
      ST.bosses++;
      S.bossKills++;
      unlock(e.type);
      S.banner = { t: e.t.boss + ' falls', sub: 'The horde wavers', life: 3 };
      S.shake = 8;
      AU.play('build');
      AU.jingle('dawn');
      for (let i = 0; i < 30; i++) dust(e.x + rand(e.type === 'ram' ? 110 : 20), GY - rand(60), 1);
    }
    checkAch();
    if (S.held === e) {
      S.held = null;
      e.state = 'air';
      e.vx = 0;
      e.vy = 0;
      e.bounce = 0;
      e.hits = new Set();
      cv.classList.remove('grab');
    }
    if (e.state !== 'air') {
      e.state = 'corpse';
      e.lie = rand() < 0.7 ? 1 : -1;
      e.keg = false;
    }
  }
}
function hurtCastle(d, quiet) {
  if (S.mode !== 'play') return;
  d *= 1 - LV[S.lvl].armor;
  S.hp -= d;
  S.nightDmg += d;
  if (quiet) {
    if (S.hp <= 0) keepFalls();
    return;
  }
  S.hurt = Math.min(0.5, S.hurt + 0.12);
  S.shake = Math.min(7, S.shake + d * 0.35);
  AU.play('cs');
  const wl = LV[S.lvl].wall;
  for (let i = 0; i < 3; i++)
    part(
      wl - rand(10),
      GY - rand(20, 120),
      rand(-80, 20),
      rand(-120, 0),
      rand(0.5, 1),
      rand(1.5, 3),
      '70,74,84',
      'chip',
      900,
    );
  if (S.hp <= 0) keepFalls();
}
function spawn(type) {
  const t = TYPES[type],
    D = DIFF[S.diff],
    n = S.night - 1,
    late = Math.max(0, S.night - 10) ** 2,
    bat = type === 'bat',
    big = t.mass >= 50 || t.boss,
    // giants get only half of a difficulty's extra health and damage, bosses a quarter (on Hard they were
    // walls of their own that toppled most keeps on their night)
    df = t.boss ? 0.25 : big ? 0.5 : 1,
    dh = 1 + (D.hp - 1) * df,
    dd = 1 + (D.dmg - 1) * df;
  const m =
    (big ? 1 + 0.07 * n + 0.012 * Math.min(late, 400) : 1 + 0.14 * n + 0.04 * late) *
    dh *
    (S.night > 30 ? 1 + 0.03 * (S.night - 30) : 1);
  S.enemies.push({
    type,
    t,
    s: t.size,
    x: W + 30 + rand(40),
    y: bat ? rand(330, 440) : GY,
    vx: 0,
    vy: 0,
    hp: t.hp * m,
    max: t.hp * m,
    dmg: t.dmg * (1 + 0.06 * n + 0.004 * (big ? Math.min(late, 400) : late)) * dd,
    state: bat ? 'fly' : 'walk',
    ph: rand(7),
    ang: 0,
    atk: 0,
    k: 0,
    off:
      type === 'archer' || type === 'firearch'
        ? 250 + rand(90)
        : type === 'necro'
          ? 360
          : type === 'climber' || type === 'ram' || type === 'sapper'
            ? 2
            : 4 + rand(26) * t.size,
    tgt: Math.floor(rand(6)),
    stun: 0,
    fade: 1,
    dead: false,
    flash: 0,
    bounce: 0,
    hits: null,
    lie: 1,
    frozen: 0,
    id: ++uid,
    keg: type === 'sapper',
    fuse: null,
    rally: 5,
  });
  if (t.boss) {
    S.banner = {
      t: t.boss,
      sub: {
        ram: 'Iron-headed, too heavy to lift. Break it before it reaches the wall',
        necro: 'It raises the fallen. Strike it down',
        warlord: 'Armoured against arrows. It drives the horde on and calls for more',
      }[type],
      life: 3.4,
    };
    AU.play('horn');
  }
}
function kegBoom(e) {
  e.keg = false;
  e.fuse = null;
  const [x, y] = center(e),
    wl = LV[S.lvl].wall,
    root = e.root;
  let n = 0;
  for (const o of S.enemies) {
    if (o === e || o.dead || o.state === 'held' || o.type === 'bat') continue;
    const [ox, oy] = center(o),
      ds = Math.hypot(ox - x, (oy - y) * 0.6);
    if (ds > 95) continue;
    damage(o, (root ? 60 * grip() : 40) * (1 - ds / 160), root);
    if (o.dead) n++;
    else if (o.t.mass < 50 && o.state !== 'climb') {
      o.state = 'air';
      o.vx = (ox >= x ? 1 : -1) * rand(160, 320);
      o.vy = -rand(320, 520);
      o.bounce = 1;
      o.hits = new Set();
      o.root = root;
    }
  }
  if (x < wl + 70) hurtCastle(e.dmg * (x < wl + 30 ? 1 : 0.5));
  if (S.kn && Math.abs(S.kn.x - x) < 60) knightHurt(e.dmg * 0.6);
  if (root && n >= 3) unlock('keg');
  if (!e.dead) {
    if (root || e.state === 'air' || e.state === 'held') damage(e, e.hp + 1, root);
    else e.dead = true;
    if (e.state !== 'air') {
      e.state = 'air';
      e.vx = rand(150, 260);
      e.vy = -rand(380, 520);
      e.bounce = 1;
      e.hits = new Set([e.id]);
    }
  }
  dust(x, GY, 22);
  S.shake = Math.max(S.shake, 8);
  AU.play('boom');
  for (let i = 0; i < 18; i++)
    part(x, y, rand(-240, 240), rand(-360, -60), rand(0.5, 1.2), rand(1.5, 3), '#b9773f', 'ember', 800);
  for (let i = 0; i < 10; i++)
    part(
      x + rand(-20, 20),
      y - rand(20),
      rand(-30, 30),
      rand(-50, -15),
      rand(1.5, 2.5),
      rand(8, 14),
      '40,38,40',
      'smoke',
    );
}
function ignite(y) {
  if (S.fires.length >= 8) return;
  const wl = LV[S.lvl].wall;
  S.fires.push({
    x: wl - rand(6, 28),
    y: clamp(y, WTOP[S.lvl] + 16, GY - 6),
    life: 8,
    ph: rand(7),
    dps: (1 + 0.06 * (S.night - 1)) * DIFF[S.diff].dmg,
  });
  AU.play('ignite');
}
function douse(f) {
  S.fires = S.fires.filter(o => o !== f);
  ST.doused++;
  AU.play('hiss');
  checkAch();
  for (let i = 0; i < 10; i++)
    part(
      f.x + rand(-6, 6),
      f.y - rand(12),
      rand(-20, 20),
      rand(-70, -30),
      rand(0.6, 1.1),
      rand(4, 8),
      '150,158,172',
      'smoke',
    );
}
function rally(e) {
  if (S.enemies.filter(o => !o.dead).length > 45) return;
  for (let i = 0; i < 3; i++) spawn(rand() < 0.5 ? 'grunt' : 'runner');
  text(e.x, e.y - 125, 'To me!', '#a8908a');
  AU.play('horn');
}
function necroAct(e) {
  const cs = S.enemies
    .filter(o => o.dead && o.state === 'corpse' && o.t.mass < 50 && o.type !== 'bat' && o.fade > 0.25)
    .slice(0, S.diff === 'hard' ? 2 : 3); // on Hard the raised already hit harder, so fewer rise at once
  if (cs.length) {
    for (const o of cs) {
      o.dead = false;
      o.raised = true;
      o.hp = o.max * 0.5;
      o.state = 'getup';
      o.stun = 0.8;
      o.fade = 1;
      o.flash = 0;
      for (let i = 0; i < 8; i++)
        part(
          o.x + rand(-10, 10),
          GY - rand(30),
          rand(-15, 15),
          rand(-60, -25),
          rand(0.8, 1.4),
          rand(3, 5),
          '120,150,130',
          'smoke',
        );
    }
    text(e.x, e.y - 70, 'Rise!', '#8fae95');
    AU.play('raise');
    e.k = 1;
  } else {
    const wl = LV[S.lvl].wall,
      ox = e.x - 14,
      oy = e.y - 48,
      tx = wl - 2,
      ty = GY - rand(40, 120),
      Tt = 1;
    S.arrows.push({
      x: ox,
      y: oy,
      vx: (tx - ox) / Tt,
      vy: (ty - oy - 0.5 * AG * Tt * Tt) / Tt,
      dmg: e.dmg * 2.5,
      f: 0,
      dark: 1,
      life: 3,
    });
  }
}
function buildWave(n) {
  const q = [],
    count = Math.round((6 + Math.floor(n * 2.2) + Math.max(0, n - 30) * 1.5) * DIFF[S.diff].count),
    mix = MIX.filter(m => n >= m[2]).map(m => [m[0], Math.max(m[1] * 0.35, m[1] + m[3] * (n - m[2]))]),
    tot = mix.reduce((a, m) => a + m[1], 0);
  for (let i = 0; i < count; i++) {
    let r = rand(tot),
      t = 'grunt';
    for (const m of mix) {
      if (r < m[1]) {
        t = m[0];
        break;
      }
      r -= m[1];
    }
    q.push(t);
  }
  if (n >= 4 && n % 2 === 0)
    for (let i = 0; i < 3 + Math.floor(n / 3); i++) q.splice(Math.floor(rand(q.length)), 0, 'bat');
  const boss = bossFor(n);
  if (boss) q.splice(Math.floor(q.length * 0.35), 0, boss);
  else if (n % 5 === 0 || n > 35)
    for (let i = 0; i < (n > 30 ? Math.floor((n - 26) / 10) : Math.floor(n / 5)); i++)
      q.splice(Math.floor(q.length * (0.6 + i * 0.08)), 0, 'giant');
  return q;
}
function startNight() {
  S.build = null; // a keep still going up is finished at once
  S.dawn = null;
  S.deal = null; // the pedlar moves on
  S.n0 = { gold: S.gold, kills: S.kills }; // for the tally at dawn
  S.night++;
  S.q = buildWave(S.night);
  S.blood = bloodFor(S.night) ? 1 : 0;
  if (S.blood) {
    // a blood moon: 45% more raiders mixed into the wave (30% on Hard, already a bigger wave; no extra giants or bosses)
    const extra = buildWave(S.night).filter(t => t !== 'giant' && !TYPES[t].boss);
    extra.length = Math.round(extra.length * (S.diff === 'hard' ? 0.3 : 0.45));
    for (const t of extra) S.q.splice(1 + Math.floor(rand(S.q.length)), 0, t);
  }
  S.spawnT = 2;
  S.clearT = -1;
  S.mode = 'play';
  S.enemies = S.enemies.filter(e => !e.dead);
  S.nightDmg = 0;
  S.combo = {};
  S.aim = null;
  S.fires = [];
  const nw =
    S.night === 30
      ? 'The last night. The Warlord leads the final assault'
      : S.night > 30
        ? S.night % 5 === 0
          ? 'Endless. A boss walks with the horde'
          : 'Endless. The horde only grows'
        : S.night % 10 === 0
          ? 'A boss night. Hold fast'
          : S.night === 4
            ? 'Shield bearers and bats join the horde'
            : S.night === 6
              ? 'They bring ladders now'
              : S.night === 8
                ? 'Fire archers. Click the flames on your walls to put them out'
                : S.night === 9
                  ? 'Sappers carry powder kegs. Fling them back into the horde'
                  : S.night % 5 === 0
                    ? 'Something huge stirs in the dark'
                    : S.night === 1
                      ? 'They come from the hills'
                      : 'They come again';
  S.weather = weatherFor(S.night);
  knightReset();
  rangerReset();
  clericReset();
  S.banner = S.blood
    ? {
        t: 'Night ' + S.night,
        sub: nw,
        w: 'A blood moon rises. The horde swells, and every raider is worth double gold',
        wc: '#b0605a',
        life: 3.4,
      }
    : seasonFor(S.night) !== seasonFor(S.night - 1) && S.night > 1
      ? // the season turns (season.js)
        {
          t: 'Night ' + S.night,
          sub: nw,
          w: SEA().name + '. ' + (WEATHER[S.weather].sub || SEA().sub),
          life: 3.6,
        }
      : { t: 'Night ' + S.night, sub: nw, w: WEATHER[S.weather].sub, life: 3.2 };
  if (S.endless && S.night >= 40) unlock('endless40');
  AU.play('horn');
  if (S.blood) AU.play('raise');
  show(null);
}
function endNight() {
  const tax = LV[S.lvl].tax,
    bonus = Math.round((15 + 5 * S.night) * DIFF[S.diff].gold) + tax + (rareHas('ledger') ? 25 : 0);
  S.gold += bonus;
  S.lastBonus = bonus;
  S.lastTax = tax;
  S.mode = 'shop';
  if (S.night > store.get('best', 0)) store.set('best', S.night);
  ST.nights++;
  ST.best = Math.max(ST.best, S.night);
  ST.gold += bonus;
  if (S.night >= 5) unlock('n5');
  if (S.night >= 15) unlock('n15');
  if (S.diff === 'hard' && S.night >= 10) unlock('hard10');
  if (S.night >= 3 && S.nightDmg <= 0) unlock('clean');
  const w = S.weather || 'clear';
  if (w !== 'clear') ST[w + 'N']++;
  S.wxSeen = [...new Set([...(S.wxSeen || []), w])];
  if (w === 'fog' && S.nightDmg <= 0) unlock('ghost');
  if (S.wxSeen.length >= 4) unlock('seasons');
  if (S.blood) ST.bloodN++;
  S.blood = 0;
  checkAch();
  saveStats();
  S.rocks = [];
  S.mets = [];
  S.fires = [];
  S.aim = null;
  saveRun();
  const fest = festDue() && !(S.night === 30 && !S.endless); // the harvest festival instead of camp tonight
  AU.jingle(S.night === 30 || fest ? 'victory' : 'dawn', S.night === 30);
  if (S.night === 30 && !S.endless) {
    unlock('n30');
    $('winTxt').textContent =
      `You held the keep for 30 nights, slew ${S.kills} raiders and broke ${S.bossKills} boss${S.bossKills === 1 ? '' : 'es'}. Score so far: ${runScore().toLocaleString('en-US')}.`;
    show('pWin');
    return;
  }
  if (fest) S.deal = null;
  else rollDeal(); // a pedlar may stop at the gate (shop.js)
  startDawn(fest ? 'fest' : 'shop'); // dawn.js, then the camp or the harvest festival
}
function gameOver() {
  S.hp = 0;
  S.mode = 'over';
  AU.jingle('fallen', true);
  if (S.held) {
    S.held.state = 'air';
    S.held = null;
  }
  for (let i = 0; i < 40; i++) {
    const [x, y] = ARCH[S.lvl][i % ARCH[S.lvl].length];
    part(
      x + rand(-30, 30),
      y + rand(0, 80),
      rand(-20, 20),
      rand(-60, -20),
      rand(2, 4),
      rand(6, 12),
      '35,37,44',
      'smoke',
    );
  }
  const best = Math.max(store.get('best', 0), S.night - 1);
  store.set('best', best);
  clearRun();
  S.aim = null;
  saveStats();
  const sc = runScore(),
    rank = recordScore(false);
  setTimeout(() => {
    $('overTxt').textContent =
      `You held out for ${S.night - 1} night${S.night - 1 === 1 ? '' : 's'}, slew ${S.kills} raiders and built a ${LV[S.lvl].name}. Score ${sc.toLocaleString('en-US')}${rank ? ` (#${rank} on your scoreboard)` : ''}. Best: ${best} nights.`;
    show('pOver');
  }, 1600);
}
function cast() {
  const wl = LV[S.lvl].wall,
    al = S.enemies.filter(e => !e.dead && e.state !== 'held' && (e.type === 'bat' || e.x > wl) && e.x < W);
  if (!al.length) return false;
  const tg = al.reduce((a, b) => (b.hp > a.hp ? b : a)),
    chain = [tg],
    n = 1 + Math.floor(S.mage / 2);
  while (chain.length <= n) {
    const l = chain[chain.length - 1];
    let best = null,
      bd = 170;
    for (const e of al)
      if (!chain.includes(e)) {
        const d = Math.hypot(e.x - l.x, e.y - l.y);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
    if (!best) break;
    chain.push(best);
  }
  const pts = [[MAGE[0] + 6, MAGE[1] - 30]];
  const dmg = 22 + 16 * S.mage;
  chain.forEach((e, i) => {
    const c = center(e);
    pts.push(c);
    damage(e, dmg * Math.pow(0.8, i));
    for (let j = 0; j < 8; j++)
      part(c[0], c[1], rand(-150, 150), rand(-150, 150), rand(0.3, 0.6), 2, '#9d95d0', 'spark');
  });
  S.bolts.push({ pts, life: 0.35 });
  S.flash = 0.3;
  AU.play('zap');
  return true;
}
const spellCd = id => SP[id].cd * (1 - 0.12 * (S[id] - 1)) * (rareHas('drums') ? 0.8 : 1);
function trySpell(id) {
  if (S.mode !== 'play' || S.paused || !S[id]) return;
  if (S.cd[id] > 0) {
    AU.play('nope');
    return;
  }
  if (id === 'meteor') {
    S.aim = S.aim === 'meteor' ? null : 'meteor';
    return;
  }
  castSpell(id);
}
function castSpell(id, x) {
  S.cd[id] = spellCd(id);
  ST.spells++;
  if (id === 'meteor') {
    S.mets.push({ tx: x, sx: x + 320, sy: -90, x: x + 320, y: -90, t: 0 });
    AU.play('whoosh');
  }
  if (id === 'frost') {
    const dur = frostDur(S.frost);
    for (const e of S.enemies) if (!e.dead) e.frozen = dur;
    S.frostFx = 1;
    AU.play('frost');
    for (let i = 0; i < 90; i++)
      part(
        rand(LV[S.lvl].wall, W),
        rand(-20, GY),
        rand(-20, 20),
        rand(30, 70),
        rand(2, 4),
        rand(1, 2),
        '#b8c6d6',
        'snow',
      );
  }
  if (id === 'mend') {
    const h = Math.round((0.15 + 0.07 * S.mend) * S.maxHp);
    S.hp = Math.min(S.maxHp, S.hp + h);
    text(LV[S.lvl].wall - 40, GY - 170, '+' + h + ' HP', '#c2ad7a');
    for (const f of [...S.fires]) douse(f);
    knightHeal(0.4); // also tends the knight, and gets a fallen knight back up
    AU.play('mend');
    for (const [x, y] of ARCH[S.lvl])
      for (let i = 0; i < 8; i++)
        part(
          x + rand(-20, 20),
          y + rand(0, 60),
          rand(-10, 10),
          rand(-50, -20),
          rand(0.8, 1.4),
          rand(1.5, 2.5),
          '#c2ad7a',
          'ember',
        );
  }
}
function fire(d, e, dmg) {
  const ox = d.x + 8,
    oy = d.y - 30,
    T = clamp(Math.abs(e.x - ox) / 700, 0.3, 1.3),
    vx0 = e.state === 'walk' ? -e.t.spd : e.state === 'air' ? e.vx * 0.5 : 0;
  const tx = e.x + vx0 * T,
    ty = e.y - 24 * e.s;
  S.arrows.push({
    x: ox,
    y: oy,
    vx: (tx - ox) / T,
    vy: (ty - oy - 0.5 * AG * T * T) / T,
    dmg,
    f: 1,
    life: 3,
  });
  AU.play('tw');
}
function enemyShoot(e) {
  const wl = LV[S.lvl].wall,
    ox = e.x - 8,
    oy = e.y - 32 * e.s,
    blind = wxIs('fog') && rand() < 0.35, // in fog a third of their arrows fall short
    tx = blind ? wl + rand(25, 110) : wl - 2,
    ty = blind ? GY : GY - rand(30, 110),
    T = clamp((ox - tx) / 520, 0.5, 1.3);
  S.arrows.push({
    x: ox,
    y: oy,
    vx: (tx - ox) / T,
    vy: (ty - oy - 0.5 * AG * T * T) / T,
    dmg: e.dmg,
    f: 0,
    life: 3,
    fire: e.type === 'firearch',
  });
}
