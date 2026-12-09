// Keep Defense: update.js
// The per-frame simulation: archers, defences, every raider state, arrows, rocks, meteors and particles.

function update(dt) {
  T += dt;
  P.vx = lerp(P.vx, (P.x - P.lx) / dt, 0.3);
  P.lx = P.x;
  for (const c of CLOUDS) {
    c.x += c.v * dt;
    if (c.x > W + 200) c.x = -250;
  }
  for (const f of FOG) {
    f.x += f.v * dt;
    if (f.x > W + 300) f.x = -300;
  }
  const wl = LV[S.lvl].wall;
  S.smT -= dt;
  if (S.smT <= 0) {
    S.smT = 0.35;
    for (const [x, y] of CHIM[S.lvl])
      part(x + rand(-2, 2), y, rand(3, 9), rand(-24, -14), 4, 4, '85,92,106', 'smoke');
  }
  yardUpdate(dt);
  dawnUpdate(dt);
  const ratio = S.hp / S.maxHp;
  if (ratio < 0.5 && rand() < dt * 8 * (1 - ratio)) {
    const [x, y] = ARCH[S.lvl][Math.floor(rand(ARCH[S.lvl].length))];
    part(
      x + rand(-15, 15),
      y + rand(0, 40),
      rand(-5, 5),
      rand(-30, -15),
      rand(2, 3),
      rand(5, 9),
      '30,32,38',
      'smoke',
    );
  }
  if (ratio < 0.25 && rand() < dt * 10) {
    const [x, y] = ARCH[S.lvl][Math.floor(rand(ARCH[S.lvl].length))];
    part(
      x + rand(-15, 15),
      y + rand(10, 50),
      rand(-15, 15),
      rand(-60, -30),
      rand(0.6, 1.2),
      rand(1, 2),
      '#b9773f',
      'ember',
    );
  }
  if (S.mode === 'play') {
    S.spawnT -= dt;
    if (S.q.length && S.spawnT <= 0) {
      spawn(S.q.shift());
      S.spawnT = Math.max(0.35, 1.7 - S.night * 0.06) * rand(0.5, 1.4);
    }
    const rate = 2.1 * Math.pow(0.9, S.archLvl) * (kHas('cry') && S.kn && S.kn.fight ? 0.8 : 1), // Battle Cry
      dmg = (9 + 4 * S.archLvl) * (rareHas('glass') ? 1.25 : 1);
    for (const d of S.def) {
      d.harass = Math.max(0, (d.harass || 0) - dt);
      if (d.harass > 0) {
        d.k = 0;
        continue;
      }
      d.cd -= dt;
      if (d.cd <= 0) {
        const tg = S.enemies
          .filter(
            e =>
              !e.dead &&
              e.state !== 'held' &&
              (e.type === 'bat' ? e.x < d.x + 700 : e.x > wl && e.x < Math.min(W - 5, d.x + 820)),
          )
          .sort((a, b) => (b.state === 'bite') - (a.state === 'bite') || a.x - b.x);
        if (tg.length) {
          fire(d, tg[tg[0].state === 'bite' ? 0 : Math.floor(rand(Math.min(2, tg.length)))], dmg);
          d.cd = rate * rand(0.9, 1.1);
        } else d.cd = 0.2;
      }
      d.k = clamp(1 - d.cd / rate, 0, 1);
    }
    if (S.mage) {
      S.mageT -= dt;
      if (S.mageT <= 0) S.mageT = cast() ? Math.max(1.6, 5.6 - S.mage * 0.7) : 0.5;
    }
    if (S.oil && OILP[S.lvl]) {
      S.oilT -= dt;
      if (S.oilT <= 0) {
        const zone = S.enemies.filter(
          e => !e.dead && e.x < wl + 75 && ['walk', 'attack', 'climb', 'down', 'getup'].includes(e.state),
        );
        if (zone.length) {
          S.pour = 0.9;
          S.oilT = 9 - S.oil * 1.5;
          const dm = 25 + 15 * S.oil;
          zone.forEach(e => damage(e, dm));
          AU.play('oil');
        } else S.oilT = 0.4;
      }
    }
    if (S.cata && S.lvl >= 4) {
      S.cataT -= dt;
      if (S.cataT <= 0) {
        const c = S.enemies.filter(
          e => !e.dead && e.type !== 'bat' && e.state !== 'held' && e.x > wl + 140 && e.x < W - 20,
        );
        if (c.length) {
          let best = c[0],
            bn = 0;
          for (const e of c) {
            const n = c.filter(o => Math.abs(o.x - e.x) < 70).length;
            if (n > bn) {
              bn = n;
              best = e;
            }
          }
          const ox = CATA[0] + 8,
            oy = CATA[1] - 34,
            Tf = 1.5,
            tx = best.x - (best.state === 'walk' ? best.t.spd * Tf : 0);
          S.rocks.push({ x: ox, y: oy, vx: (tx - ox) / Tf, vy: (GY - oy - 0.5 * 900 * Tf * Tf) / Tf });
          S.cataArm = 1;
          S.cataT = Math.max(2.5, 7 - S.cata * 1.2);
          AU.play('cata');
        } else S.cataT = 0.5;
      }
    }
    if (!S.q.length && !S.enemies.some(e => !e.dead)) {
      if (S.clearT < 0) {
        S.clearT = 2;
        S.banner = { t: 'The horde falls back', sub: 'Gather your gold', life: 2.2 };
      }
      S.clearT -= dt;
      if (S.clearT <= 0 && S.clearT > -1) endNight();
    }
  }
  S.heavyT -= dt;
  knightUpdate(dt);
  rangerUpdate(dt);
  clericUpdate(dt);
  festUpdate(dt);
  for (const f of S.fires) {
    f.life -= dt * (wxIs('rain') ? 2.5 : 1); // rain puts fires out

    hurtCastle(f.dps * dt, 1);
    if (rand() < dt * 4)
      part(
        f.x + rand(-4, 4),
        f.y - 12,
        rand(-4, 8),
        rand(-45, -25),
        rand(1.2, 2),
        rand(4, 7),
        '38,36,38',
        'smoke',
      );
    if (rand() < dt * 3)
      part(f.x, f.y - 8, rand(-15, 15), rand(-60, -30), rand(0.4, 0.8), 1.5, '#b9773f', 'ember');
  }
  S.fires = S.fires.filter(f => f.life > 0);
  const lord = S.enemies.find(e => e.type === 'warlord' && !e.dead),
    aura = e => lord && e !== lord && !e.dead && Math.abs(e.x - lord.x) < 180;
  for (const e of S.enemies) {
    e.flash -= dt;
    if (e.frozen > 0) {
      e.frozen -= dt;
      if (!e.dead && ['walk', 'attack', 'climb', 'fly', 'bite', 'getup', 'down'].includes(e.state)) continue;
    }
    if (e.burn > 0 && !e.dead) {
      // Fire Arrows: burning, faster put out in the rain
      e.burn -= dt * (wxIs('rain') ? 2 : 1);
      damage(e, e.burnD * dt);
      if (e.dead) rangerKill(e);
      if (rand() < dt * 9) {
        const [cx, cy] = center(e);
        part(
          cx + rand(-5, 5),
          cy + rand(-8, 8),
          rand(-10, 10),
          rand(-50, -25),
          rand(0.3, 0.6),
          1.5,
          '#b9773f',
          'ember',
        );
      }
    }
    if (e.keg && e.fuse != null) {
      e.fuse -= dt;
      if (e.fuse <= 0) {
        kegBoom(e);
        continue;
      }
    }
    if (
      e.type === 'warlord' &&
      !e.dead &&
      (e.state === 'walk' || e.state === 'attack') &&
      S.mode === 'play'
    ) {
      e.rally -= dt;
      if (e.rally <= 0) {
        e.rally = 11;
        rally(e);
      }
    }
    switch (e.state) {
      case 'walk': {
        if (e.pin > 0) {
          e.pin -= dt; // pinned by a ranger's arrow
          break;
        }
        let sp = e.t.spd;
        if (aura(e)) sp *= 1.3;
        if (wxIs('snow')) sp *= 0.85; // wading through snow (bats fly, so they never walk)
        if (S.moat && e.x < wl + 72) sp *= 0.45;
        if (S.spikes && e.x > wl + 80 && e.x < wl + 150) {
          sp *= 0.6;
          damage(e, (3 + 3 * S.spikes) * dt);
        }
        e.x -= sp * dt;
        e.ph += sp * dt * 0.14;
        if (knightBlocks(e)) {
          // stopped by the knight: fight the knight instead of the wall
          e.state = 'attack';
          e.vsK = 1;
          e.atk = e.t.rate * rand(0.3, 1);
          break;
        }
        if (e.x <= wl + e.off) {
          if (e.type === 'climber') {
            e.state = 'climb';
            e.x = wl + 7;
            AU.play('grab');
          } else {
            e.state = 'attack';
            e.atk = e.t.rate * rand(0.3, 1);
            if (e.keg && e.fuse == null) {
              e.fuse = e.t.rate;
              e.atk = 99;
              AU.play('fuse');
            }
          }
        }
        break;
      }
      case 'climb': {
        e.y -= 24 * dt;
        e.ph += dt * 9;
        e.x = wl + 7;
        if (e.y <= WTOP[S.lvl] + 4) {
          hurtCastle(e.dmg);
          text(e.x, e.y - 50, 'Breach!', '#a0524a');
          AU.play('breach');
          dust(e.x, e.y - 20, 6);
          e.dead = true;
          e.fade = 0;
        }
        break;
      }
      case 'fly':
      case 'bite': {
        const d = S.def.length ? S.def[e.tgt % S.def.length] : null,
          fx = d ? d.x + 12 : wl + 12,
          fy = (d ? d.y - 30 : WTOP[S.lvl] - 14) + 11.5,
          dx = fx - e.x,
          dy = fy - e.y,
          dist = Math.hypot(dx, dy) || 1;
        e.ph += dt * 16;
        if (e.state === 'fly') {
          e.x += (dx / dist) * e.t.spd * dt;
          e.y += (dy / dist) * e.t.spd * dt + Math.sin(T * 5 + e.id) * 30 * dt;
          if (dist < 12) {
            e.state = 'bite';
            e.atk = 0.6;
          }
        } else {
          e.x = lerp(e.x, fx + Math.sin(T * 7 + e.id) * 6, Math.min(1, dt * 6));
          e.y = lerp(e.y, fy + Math.cos(T * 9 + e.id) * 4, Math.min(1, dt * 6));
          e.atk -= dt;
          if (e.atk <= 0) {
            e.atk = 1;
            hurtCastle(e.dmg);
            if (d) d.harass = 1.3;
          }
          if (dist > 40) e.state = 'fly';
        }
        break;
      }
      case 'attack': {
        if (e.vsK) {
          // keep fighting the knight while the knight stands and is close; otherwise march on
          const k = S.kn;
          if (!k || k.down || Math.abs(e.x - k.x) > 26 + 8 * e.s) {
            e.vsK = 0;
            e.state = 'walk';
            break;
          }
        } else if (e.x > wl + e.off + 3) {
          e.state = 'walk';
          break;
        }
        e.atk -= dt * (S.moat && e.x < wl + 72 ? 0.6 : 1);
        e.k = 1 - clamp(e.atk / e.t.rate, 0, 1);
        if (e.type === 'sapper') {
          e.k = 0;
          break;
        }
        if (e.atk <= 0) {
          e.atk = e.t.rate;
          if (e.type === 'archer' || e.type === 'firearch') enemyShoot(e);
          else if (e.type === 'necro') necroAct(e);
          else if (e.vsK) knightHurt(e.dmg * (aura(e) ? 1.25 : 1));
          else {
            hurtCastle(e.dmg * (aura(e) ? 1.25 : 1));
            dust(wl + 4, GY - rand(10, 40), 2);
          }
          e.k = 0;
        }
        break;
      }
      case 'held': {
        const tx = Math.max(wl + 8, P.x),
          ty = Math.min(GY, P.y + 40 * e.s);
        e.x += (tx - e.x) * Math.min(1, dt * 28);
        e.y += (ty - e.y) * Math.min(1, dt * 28);
        e.ang = lerp(e.ang, clamp(-P.vx * 0.0005, -0.7, 0.7), Math.min(1, dt * 10));
        e.ph += dt;
        break;
      }
      case 'air': {
        e.vy += G * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.ang += e.vx * dt * 0.012;
        if (e.root && e.y < -450) unlock('moon');
        if (e.x < wl + 6) {
          e.x = wl + 6;
          if (e.vx < -300) {
            damage(e, (-e.vx - 300) * 0.06 * grip(), e.root);
            AU.play('thud', 0.5);
            dust(e.x, e.y - 20, 4);
          }
          e.vx = Math.abs(e.vx) * 0.3;
        }
        if (e.x > W + 40) {
          e.x = W + 40;
          e.vx = -Math.abs(e.vx) * 0.4;
        }
        const sp = Math.hypot(e.vx, e.vy);
        if (sp > 380)
          for (const o of S.enemies) {
            if (
              o === e ||
              o.dead ||
              !['walk', 'attack', 'down', 'getup', 'climb'].includes(o.state) ||
              e.hits.has(o.id)
            )
              continue;
            const [ax, ay] = center(e),
              [bx, by] = center(o);
            if (Math.abs(ax - bx) < 8 * (o.s + e.s) && Math.abs(ay - by) < 13 * (o.s + e.s)) {
              e.hits.add(o.id);
              const d = sp * 0.022 * grip();
              damage(o, d, e.root);
              damage(e, d * 0.5, e.root);
              if (o.t.mass < 50) {
                o.root = e.root;
                o.state = 'air';
                o.vx = (e.vx * 0.55) / Math.sqrt(o.t.mass);
                o.vy = -220 - Math.abs(e.vy) * 0.2;
                o.bounce = 0;
                o.hits = new Set([e.id]);
              }
              e.vx *= 0.5;
              AU.play('thud', 0.6);
              dust(bx, by, 4);
              if (e.keg) {
                kegBoom(e);
                break;
              }
            }
          }
        if (e.y >= GY) {
          e.y = GY;
          const imp = Math.abs(e.vy) + Math.abs(e.vx) * 0.3;
          let d = Math.max(0, imp - 430) * 0.085 * grip();
          if (e.keg && imp > 260) kegBoom(e);
          if (S.moat && e.x < wl + 72 && imp > 200) {
            d *= 1.5;
            AU.play('splash');
            for (let i = 0; i < 10; i++)
              part(
                e.x + rand(-6, 6),
                GY - 4,
                rand(-90, 90),
                rand(-260, -80),
                rand(0.5, 0.9),
                rand(1.5, 2.5),
                '#4a5a72',
                'drop',
                900,
              );
          }
          if (S.spikes && e.x > wl + 80 && e.x < wl + 150 && imp > 250) d += 8 * S.spikes;
          if (d > 0) damage(e, d, e.root);
          dust(e.x, GY, Math.min(14, (imp / 80) | 0));
          if (imp > 200) {
            AU.play('thud', imp / 1400);
            S.shake = Math.max(S.shake, Math.min(4, imp / 500));
          }
          if (e.vy > 320 && !e.dead && e.bounce < 1) {
            e.vy = -e.vy * 0.25;
            e.vx *= 0.5;
            e.bounce++;
          } else {
            e.vy = 0;
            e.vx = 0;
            e.ang = ((((e.ang + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
            e.lie = e.ang >= 0 ? 1 : -1;
            e.state = e.dead ? 'corpse' : 'down';
            e.stun = 0.8 + rand(0.5);
          }
        }
        break;
      }
      case 'down':
        e.stun -= dt;
        e.ang = lerp(e.ang, (e.lie * PI) / 2, Math.min(1, dt * 10));
        if (e.stun <= 0) {
          e.state = 'getup';
          e.stun = 0.45;
        }
        break;
      case 'getup':
        e.stun -= dt;
        e.ang = lerp(e.ang, 0, Math.min(1, dt * 8));
        if (e.stun <= 0) {
          e.ang = 0;
          e.state = e.type === 'bat' ? 'fly' : 'walk';
        }
        break;
      case 'corpse':
        e.ang = lerp(e.ang, (e.lie * PI) / 2, Math.min(1, dt * 9));
        e.y = Math.min(GY, e.y + 300 * dt);
        e.fade -= dt * 0.22;
        break;
    }
  }
  S.enemies = S.enemies.filter(e => e.fade > 0);
  for (const a of S.arrows) {
    a.life -= dt;
    if (a.stuck) continue;
    a.vy += AG * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    if (a.f) {
      for (const e of S.enemies)
        if (!e.dead && hitE(e, a.x, a.y, 2) && !(a.hit && a.hit.has(e.id))) {
          if (a.rg) {
            // a ranger arrow: finds the gap in a shield, may pass on through
            a.hit.add(e.id);
            if (--a.pierce <= 0) a.life = 0;
            AU.play(e.type === 'warlord' ? 'clank' : 'hit');
            blood(a.x, a.y, 2);
            rangerHit(a, e);
            if (a.life <= 0) break;
            continue;
          }
          a.life = 0;
          if (e.type === 'shield' && (e.state === 'walk' || e.state === 'attack') && a.vx > 0) {
            AU.play('clank');
            for (let i = 0; i < 4; i++)
              part(a.x, a.y, rand(-120, 20), rand(-120, 40), rand(0.15, 0.3), 1.5, '#a9a294', 'spark');
            if (rand() < 0.35) text(e.x, e.y - 58, 'Blocked', '#8f96a3');
          } else if (e.type === 'warlord') {
            damage(e, a.dmg * 0.5);
            AU.play('clank');
            part(a.x, a.y, rand(-80, 20), rand(-80, 20), rand(0.15, 0.3), 1.5, '#a9a294', 'spark');
          } else {
            damage(e, a.dmg);
            AU.play('hit');
            blood(a.x, a.y, 2);
          }
          break;
        }
    } else if (a.x <= wl) {
      hurtCastle(a.dmg);
      if (a.fire) ignite(a.y);
      a.life = 0;
    }
    if (a.fire && !a.stuck && rand() < 0.5)
      part(a.x, a.y, rand(-20, 20), rand(-30, 10), rand(0.2, 0.45), 1.6, '#b9773f', 'ember');
    if (a.y >= GY && a.life > 0) {
      a.y = GY - rand(2);
      a.stuck = 1;
      a.life = 2.5;
      a.ang = Math.atan2(a.vy, a.vx);
    }
  }
  S.arrows = S.arrows.filter(a => a.life > 0 && a.x > -50 && a.x < W + 80);
  for (const r of S.rocks) {
    r.vy += 900 * dt;
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    if (r.y >= GY) {
      r.done = 1;
      for (const e of S.enemies) {
        if ((e.dead && e.state !== 'corpse') || e.state === 'held' || e.type === 'bat') continue;
        const ds = Math.abs(e.x - r.x);
        if (ds > 80) continue;
        damage(e, (35 + 20 * S.cata) * (1 - ds / 120));
        if (e.t.mass < 50 && e.state !== 'climb') {
          e.state = 'air';
          e.vx = (e.x >= r.x ? 1 : -1) * rand(120, 280);
          e.vy = -rand(300, 520);
          e.bounce = 1;
          e.hits = new Set();
        }
      }
      dust(r.x, GY, 18);
      S.shake = Math.max(S.shake, 6);
      AU.play('thud', 1.2);
      for (let i = 0; i < 8; i++)
        part(
          r.x,
          GY - 4,
          rand(-160, 160),
          rand(-300, -100),
          rand(0.8, 1.4),
          rand(2, 3.5),
          '60,62,70',
          'chip',
          900,
        );
    }
  }
  S.rocks = S.rocks.filter(r => !r.done);
  for (const m of S.mets) {
    m.t += dt / 0.8;
    const t = Math.min(1, m.t);
    m.x = lerp(m.sx, m.tx, t);
    m.y = lerp(m.sy, GY, t * t);
    part(
      m.x + rand(-4, 4),
      m.y + rand(-4, 4),
      rand(-20, 20),
      rand(-40, 0),
      rand(0.4, 0.8),
      rand(4, 7),
      '70,60,55',
      'smoke',
    );
    if (rand() < 0.6) part(m.x, m.y, rand(-60, 60), rand(-60, 30), rand(0.2, 0.5), 1.6, '#b9773f', 'ember');
    if (m.t >= 1) {
      m.done = 1;
      const R = 95,
        dm = metDmg(S.meteor);
      for (const e of S.enemies) {
        if ((e.dead && e.state !== 'corpse') || e.state === 'held') continue;
        const ds = Math.abs(center(e)[0] - m.tx);
        if (ds > R) continue;
        damage(e, dm * (1 - ds / (R * 1.6)));
        if (e.t.mass < 50 && e.state !== 'climb') {
          e.state = 'air';
          e.vx = (e.x >= m.tx ? 1 : -1) * rand(150, 320);
          e.vy = -rand(380, 620);
          e.bounce = 1;
          e.hits = new Set();
        }
      }
      dust(m.tx, GY, 26);
      S.shake = Math.max(S.shake, 9);
      AU.play('meteor');
      for (let i = 0; i < 24; i++)
        part(
          m.tx,
          GY - 4,
          rand(-220, 220),
          rand(-380, -120),
          rand(0.6, 1.4),
          rand(1.5, 3),
          '#b9773f',
          'ember',
          700,
        );
    }
  }
  S.mets = S.mets.filter(m => !m.done);
  S.frostFx = Math.max(0, S.frostFx - dt * 0.8);
  if (S.mode === 'play') for (const k of SPIDS) S.cd[k] = Math.max(0, S.cd[k] - dt);
  for (const t of TOASTS) if (t === TOASTS[0]) t.life -= dt;
  while (TOASTS.length && TOASTS[0].life <= 0) TOASTS.shift();
  S.cataArm = Math.max(0, S.cataArm - dt * 1.6);
  S.pour = Math.max(0, S.pour - dt);
  if (S.pour > 0 && OILP[S.lvl]) {
    const [ox, oy] = OILP[S.lvl];
    for (let i = 0; i < 3; i++)
      part(
        lerp(ox + 6, wl + 10, rand()) + rand(-2, 2),
        lerp(oy, GY, rand()),
        rand(-10, 10),
        rand(40, 120),
        rand(0.2, 0.4),
        rand(2, 3),
        '#5c3f1e',
        'drop',
        600,
      );
    part(
      wl + 10 + rand(-8, 60),
      GY - 3,
      rand(-10, 10),
      rand(-40, -20),
      rand(1, 1.6),
      rand(4, 7),
      '110,104,96',
      'smoke',
    );
  }
  for (const p of S.parts) {
    p.life -= dt;
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'smoke') {
      p.vx += 6 * dt;
    }
    if (p.y > GY && p.grav) {
      p.y = GY;
      p.vx = 0;
      p.vy = 0;
      p.grav = 0;
    }
    if (p.kind === 'dust') {
      p.vx *= 0.95;
      p.vy *= 0.95;
    }
  }
  S.parts = S.parts.filter(p => p.life > 0);
  for (const t of S.texts) {
    t.life -= dt;
    t.y -= 28 * dt;
  }
  S.texts = S.texts.filter(t => t.life > 0);
  for (const b of S.bolts) b.life -= dt;
  S.bolts = S.bolts.filter(b => b.life > 0);
  S.shake = Math.max(0, S.shake - dt * 14);
  S.hurt = Math.max(0, S.hurt - dt * 0.8);
  S.flash = Math.max(0, S.flash - dt * 1.4);
  if (S.banner && (S.banner.life -= dt) <= 0) S.banner = null;
}
