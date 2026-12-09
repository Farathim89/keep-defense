// Keep Defense: render.js
// Drawing each frame: raiders, bats, the ram, fires, projectiles, overlays and the HUD.

function ladder(g, x1, y1, x2, y2) {
  const dx = x2 - x1,
    dy = y2 - y1,
    L = Math.hypot(dx, dy),
    nx = (-dy / L) * 4,
    ny = (dx / L) * 4;
  g.strokeStyle = '#3d3127';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x1 - nx, y1 - ny);
  g.lineTo(x2 - nx, y2 - ny);
  g.moveTo(x1 + nx, y1 + ny);
  g.lineTo(x2 + nx, y2 + ny);
  for (let i = 6; i < L; i += 8) {
    const t = i / L,
      x = x1 + dx * t,
      y = y1 + dy * t;
    g.moveTo(x - nx, y - ny);
    g.lineTo(x + nx, y + ny);
  }
  g.stroke();
}
function drawBat(g, e) {
  const [cx, cy] = center(e),
    fl = ['fly', 'bite', 'held'].includes(e.state) ? Math.sin(e.ph) : -0.3;
  g.save();
  g.translate(cx, cy);
  g.rotate(e.ang);
  g.globalAlpha = e.state === 'corpse' ? Math.min(1, e.fade * 1.5) : 1;
  g.fillStyle = e.flash > 0 ? '#c9bdb4' : e.frozen > 0 && !e.dead ? '#a9bfd4' : e.t.col;
  g.beginPath();
  g.ellipse(0, 0, 4, 5, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(-3, -3.5);
  g.lineTo(-2.4, -8.5);
  g.lineTo(0, -5);
  g.lineTo(2.4, -8.5);
  g.lineTo(3, -3.5);
  g.fill();
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * 3, -1);
    g.lineTo(s * 10, -4 - fl * 8);
    g.lineTo(s * 18, -1 - fl * 11);
    g.lineTo(s * 14, 3 - fl * 4);
    g.lineTo(s * 10, 1);
    g.lineTo(s * 7, 4.5);
    g.closePath();
    g.fill();
  }
  if (e.state !== 'corpse') {
    g.fillStyle = 'rgba(160,60,55,.95)';
    g.fillRect(-2.6, -2, 1.4, 1.4);
    g.fillRect(1.2, -2, 1.4, 1.4);
  }
  g.restore();
}
function drawRam(g, e) {
  const x = e.x,
    y = e.y,
    k = e.state === 'attack' ? e.k : 0,
    lo = k < 0.8 ? (k / 0.8) * 16 : lerp(16, -6, (k - 0.8) / 0.2),
    fr = e.frozen > 0 && !e.dead;
  g.save();
  g.globalAlpha = e.state === 'corpse' ? Math.min(1, e.fade * 1.5) : 1;
  if (!e.dead)
    for (const [i, dx] of [
      [0, 100],
      [1, 116],
      [2, 132],
    ])
      fig(
        g,
        x + dx,
        y,
        0.9,
        0,
        -1,
        fr ? '#a9bfd4' : '#7d889d',
        e.state === 'walk' && !fr ? 'walk' : 'strike',
        { ph: e.ph + i * 1.7, k: 0.75, eye: 'rgba(150,55,50,.9)' },
      );
  g.fillStyle = '#2e251d';
  g.fillRect(x + 8, y - 24, 94, 8);
  for (const wx of [x + 24, x + 84]) {
    g.fillStyle = '#1e1915';
    g.beginPath();
    g.arc(wx, y - 9, 9, 0, 7);
    g.fill();
    g.strokeStyle = '#3a3027';
    g.lineWidth = 1.5;
    g.beginPath();
    const a = -(e.x / 9);
    for (let i = 0; i < 4; i++) {
      g.moveTo(wx, y - 9);
      g.lineTo(wx + Math.cos(a + (i * PI) / 2) * 8, y - 9 + Math.sin(a + (i * PI) / 2) * 8);
    }
    g.stroke();
  }
  g.strokeStyle = '#2a2b2f';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x + 30, y - 56);
  g.lineTo(x + 30 + lo, y - 34);
  g.moveTo(x + 76, y - 56);
  g.lineTo(x + 76 + lo, y - 34);
  g.stroke();
  g.fillStyle = e.flash > 0 ? '#5a4c3e' : '#3a2e24';
  g.fillRect(x - 4 + lo, y - 38, 104, 11);
  g.fillStyle = 'rgba(0,0,0,.3)';
  g.fillRect(x - 4 + lo, y - 30, 104, 3);
  g.fillStyle = '#4b505a';
  g.beginPath();
  g.moveTo(x - 16 + lo, y - 33);
  g.lineTo(x - 4 + lo, y - 42);
  g.lineTo(x - 4 + lo, y - 23);
  g.closePath();
  g.fill();
  g.fillStyle = fr ? '#4b5868' : e.flash > 0 ? '#4a3d31' : '#2d241c';
  g.beginPath();
  g.moveTo(x + 2, y - 44);
  g.lineTo(x + 52, y - 70);
  g.lineTo(x + 106, y - 44);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(0,0,0,.35)';
  for (let i = 1; i < 5; i++) g.fillRect(x + 2 + i * 20, y - 62 + Math.abs(i - 2.5) * 6, 1.5, 18);
  g.fillStyle = 'rgba(150,165,195,.08)';
  g.beginPath();
  g.moveTo(x + 52, y - 70);
  g.lineTo(x + 106, y - 44);
  g.lineTo(x + 52, y - 44);
  g.fill();
  g.restore();
}
function drawEnemy(g, e) {
  if (e.type === 'bat') return drawBat(g, e);
  if (e.type === 'ram') return drawRam(g, e);
  const wl = LV[S.lvl].wall;
  if (e.state === 'climb') ladder(g, wl + 18, GY, wl + 5, WTOP[S.lvl] - 8);
  const t = e.t,
    col = e.flash > 0 ? '#c9bdb4' : e.frozen > 0 && !e.dead ? '#a9bfd4' : t.col;
  let kind = 'walk',
    o = {
      ph: e.ph,
      wpn: t.wpn,
      eye: 'rgba(150,55,50,.9)',
      eyeR: e.type === 'giant' ? 1.6 : 1.1,
      alpha: e.state === 'corpse' ? Math.min(1, e.fade * 1.5) : 1,
      lw: e.type === 'giant' ? 2.2 : 2.5,
    };
  if (e.type === 'brute' || e.type === 'giant') o.hat = 'helm';
  if (e.type === 'archer' || e.type === 'firearch') o.hat = 'hood';
  if (e.type === 'sapper') o.hat = 'cap';
  if (e.type === 'warlord') {
    Object.assign(o, {
      hat: 'crown',
      shield: !e.dead,
      cape: '#3a2427',
      flag: e.dead ? null : '#2e2a30',
      t: T + e.id,
      lw: 2.4,
      eyeR: 1.5,
    });
  }
  if (e.type === 'shield' && !e.dead) o.shield = 1;
  if (e.state === 'walk') kind = e.type === 'runner' ? 'run' : 'walk';
  else if (e.state === 'climb') {
    kind = 'climb';
  } else if (e.state === 'attack') {
    kind = e.type === 'archer' ? 'shoot' : 'strike';
    o.k = e.k;
  } else if (e.state === 'held') {
    kind = 'held';
    o.t = T + e.id;
  } else if (e.state === 'air') kind = 'air';
  else kind = 'lie';
  if (e.state === 'corpse') o.eye = null;
  let fy = e.y;
  if (e.type === 'necro') {
    Object.assign(o, {
      robe: '#29263a',
      hat: 'hood',
      wpn: null,
      orbRGB: '140,180,150',
      orbCore: '#9dbfa5',
      eye: e.dead ? null : 'rgba(150,190,160,.9)',
      t: T,
    });
    if (!e.dead && (e.state === 'walk' || e.state === 'attack')) {
      o.orb = 0.9 + Math.sin(T * 4) * 0.15;
      fy -= 4 + Math.sin(T * 2 + e.id) * 3;
    }
    if (e.state === 'attack') {
      kind = 'cast';
      o.k = e.k;
    }
  }
  if (e.type === 'sapper' && e.state === 'attack') {
    kind = 'strike';
    o.k = 0.15;
  }
  if (e.type === 'firearch' && e.state === 'attack' && e.k > 0.15) {
    const [hx, hy] = [e.x - 14, e.y - 31];
    const gr = g.createRadialGradient(hx, hy, 0, hx, hy, 10);
    gr.addColorStop(0, 'rgba(200,130,70,.45)');
    gr.addColorStop(1, 'rgba(200,130,70,0)');
    g.fillStyle = gr;
    g.fillRect(hx - 10, hy - 10, 20, 20);
  }
  if (e.keg && e.state === 'attack') keg(g, e.x - 13, GY - 8, 0, e.fuse != null);
  fig(g, e.x, fy, e.s, e.ang, -1, col, kind, o);
  if (e.keg && e.state !== 'attack') {
    const [cx, cy] = center(e),
      c = Math.cos(e.ang),
      s = Math.sin(e.ang);
    keg(g, cx + (8 * c + 2 * s) * e.s, cy + (8 * s - 2 * c) * e.s - 4, e.ang + 0.2, e.fuse != null);
  }
  if (e.type === 'climber' && e.state === 'walk') {
    const b = Math.sin(e.ph * 2) * 1.2;
    ladder(g, e.x - 16, e.y - 41 + b, e.x + 15, e.y - 33 + b);
  }
  if (!e.dead && !e.t.boss && e.hp < e.max && e.state !== 'held') {
    const [cx, cy] = center(e),
      w = 24 * e.s,
      y = cy - 34 * e.s;
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.fillRect(cx - w / 2 - 1, y - 1, w + 2, 5);
    g.fillStyle = '#7b3434';
    g.fillRect(cx - w / 2, y, w * Math.max(0, e.hp / e.max), 3);
  }
}
function render() {
  const g = ctx;
  g.setTransform(K, 0, 0, K, 0, 0);
  if (bgC.blood !== !!S.blood || bgC.season !== seasonNow()) bgC = drawBG(); // the blood moon rose or set, or the season turned
  if (castleC.season !== seasonNow() && !S.build) castleC = drawCastle(); // frost or snow on the walls (season.js)
  g.drawImage(bgC, 0, 0, W, H);
  for (const s of STARS) {
    const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(T * s.s + s.p));
    if (Math.hypot(s.x - 1010, s.y - 125) < 70) continue;
    g.fillStyle = `rgba(190,198,215,${a.toFixed(2)})`;
    g.fillRect(s.x, s.y, s.r, s.r);
  }
  for (const c of CLOUDS) {
    g.fillStyle = 'rgba(130,140,170,.07)'; // moonlit tops
    for (const b of c.b) {
      g.beginPath();
      g.ellipse(c.x + b.dx, c.y + b.dy - 3, b.rx, b.ry, 0, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(46,54,76,.34)';
    for (const b of c.b) {
      g.beginPath();
      g.ellipse(c.x + b.dx, c.y + b.dy, b.rx, b.ry, 0, 0, 7);
      g.fill();
    }
  }
  drawLiveBack(g);
  drawWeatherBack(g);
  drawDawnSky(g);
  g.save();
  if (S.shake > 0) g.translate(rand(-S.shake, S.shake), rand(-S.shake, S.shake) * 0.6);
  if (S.build) drawBuild(g);
  else g.drawImage(castleC, 0, 0, W, H);
  const wl = LV[S.lvl].wall;
  for (const [x, y] of BAN[S.lvl]) {
    if (S.cata && S.lvl >= 4 && x === 148) continue;
    g.strokeStyle = '#22252c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - 36);
    g.stroke();
    g.fillStyle = look('ban')[2];
    g.beginPath();
    for (let i = 0; i <= 6; i++) g.lineTo(x + 1 + i * 3.4, y - 35 + (Math.sin(T * 4 - i * 0.8) * 2 * i) / 6);
    for (let i = 6; i >= 0; i--) g.lineTo(x + 1 + i * 3.4, y - 23 + (Math.sin(T * 4 - i * 0.8) * 2 * i) / 6);
    g.fill();
  }
  for (const [x, y, pole] of TORCH[S.lvl]) drawTorch(g, x, y, pole);
  if (CAMPFIRE[S.lvl] != null) drawCampfire(g, CAMPFIRE[S.lvl]);
  drawUpgrades(g);
  if (S.cata && S.lvl >= 4) {
    const [x, y] = CATA;
    g.fillStyle = '#2b231b';
    g.fillRect(x - 16, y - 9, 32, 5);
    g.fillStyle = '#1c1712';
    g.beginPath();
    g.arc(x - 11, y - 3.5, 3.5, 0, 7);
    g.arc(x + 11, y - 3.5, 3.5, 0, 7);
    g.fill();
    g.fillStyle = '#30271e';
    g.beginPath();
    g.moveTo(x - 7, y - 8);
    g.lineTo(x, y - 22);
    g.lineTo(x + 7, y - 8);
    g.fill();
    const a = lerp(2.75, 5.0, S.cataArm * S.cataArm);
    g.save();
    g.translate(x, y - 20);
    g.rotate(a);
    g.fillStyle = '#3a2e24';
    g.fillRect(-3, -1.5, 26, 3);
    g.strokeStyle = '#3a2e24';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(23, 0, 3.5, 0, PI);
    g.stroke();
    if (S.cataArm < 0.05) {
      g.fillStyle = '#4a4c52';
      g.beginPath();
      g.arc(23, 1.5, 3, 0, 7);
      g.fill();
    }
    g.restore();
  }
  // at camp only the first post keeps watch (the rest are at the fire: drawYard); nobody while building
  for (const d of S.build ? [] : atCamp() ? S.def.slice(0, 1) : S.def)
    S.dawn
      ? fig(g, d.x, d.y - Math.abs(Math.sin(T * 6 + d.x)) * 3, 0.82, 0, 1, '#a89d86', 'cheer', {
          ...archerKit(),
          t: T + d.x,
        })
      : fig(g, d.x, d.y, 0.82, 0, 1, '#a89d86', 'shoot', { ...archerKit(), k: d.k });
  if (S.mage) {
    const ch = S.mode === 'play' ? clamp(1 - S.mageT / 1.2, 0, 1) : 0;
    fig(g, MAGE[0], MAGE[1], 0.85, 0, 1, '#9c96b8', 'cast', {
      t: T,
      k: ch,
      robe: '#3f3b5c',
      hat: 'wiz',
      orb: 0.6 + ch * 0.8 + Math.sin(T * 3) * 0.1,
    });
  }
  drawCleric(g);
  if (!S.build) drawRanger(g);
  drawYard(g);
  // battlements and fences in front of the defenders
  if (castleF && !S.build) g.drawImage(castleF, 0, 0, W, H);
  drawScaffold(g);
  if (S.oil && OILP[S.lvl]) {
    const [x, y] = OILP[S.lvl];
    g.fillStyle = 'rgba(190,110,50,.5)';
    g.fillRect(x - 4, y - 2, 8, 2);
    g.save();
    g.translate(x, y - 7);
    g.rotate(S.pour > 0 ? 0.9 : 0);
    g.fillStyle = '#24272d';
    g.beginPath();
    g.ellipse(0, 0, 7, 5.5, 0, 0, 7);
    g.fill();
    g.fillStyle = '#4a3520';
    g.fillRect(-6, -5.5, 12, 2);
    g.restore();
    if (S.pour > 0.1) {
      g.strokeStyle = 'rgba(92,63,30,.9)';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(x + 6, y - 6);
      g.quadraticCurveTo(wl + 12, y, wl + 10 + Math.sin(T * 30) * 1.5, GY);
      g.stroke();
    }
  }
  for (const a of S.arrows)
    if (a.stuck && !a.dark) {
      g.globalAlpha = Math.min(1, a.life);
      g.strokeStyle = '#6f695e';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(a.x - Math.cos(a.ang) * 9, a.y - Math.sin(a.ang) * 9);
      g.stroke();
      g.globalAlpha = 1;
    }
  for (const f of S.fires) {
    const fl = 0.8 + Math.sin(T * 15 + f.ph) * 0.12 + Math.sin(T * 6.1 + f.ph) * 0.08,
      a = Math.min(1, f.life),
      gr = g.createRadialGradient(f.x, f.y - 8, 1, f.x, f.y - 8, 40 * fl);
    gr.addColorStop(0, `rgba(200,120,60,${(0.24 * a).toFixed(3)})`);
    gr.addColorStop(1, 'rgba(200,120,60,0)');
    g.fillStyle = gr;
    g.fillRect(f.x - 42, f.y - 50, 84, 84);
    g.globalAlpha = a;
    g.fillStyle = 'rgba(190,115,58,.85)';
    g.beginPath();
    g.moveTo(f.x - 7, f.y);
    g.quadraticCurveTo(f.x - 9, f.y - 10 * fl, f.x - 2, f.y - 22 * fl);
    g.quadraticCurveTo(f.x + 1, f.y - 12, f.x + 3, f.y - 17 * fl);
    g.quadraticCurveTo(f.x + 9, f.y - 8 * fl, f.x + 7, f.y);
    g.fill();
    g.fillStyle = 'rgba(222,178,108,.8)';
    g.beginPath();
    g.ellipse(f.x, f.y - 4, 2.6, 6 * fl, 0, 0, 7);
    g.fill();
    g.globalAlpha = 1;
  }
  if (S.enemies.some(e => e.type === 'warlord' && !e.dead)) {
    const l = S.enemies.find(e => e.type === 'warlord' && !e.dead),
      gr = g.createRadialGradient(l.x, GY, 10, l.x, GY, 180);
    gr.addColorStop(0, 'rgba(120,45,45,.14)');
    gr.addColorStop(1, 'rgba(120,45,45,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(l.x, GY, 180, 22, 0, 0, 7);
    g.fill();
  }
  for (const e of S.enemies) if (e.state === 'corpse') drawEnemy(g, e);
  drawKnight(g);
  drawFest(g);
  for (const e of S.enemies) if (e.state !== 'corpse' && e !== S.held) drawEnemy(g, e);
  if (S.moat) {
    const x = wl + 7;
    g.fillStyle = 'rgba(14,24,38,.85)';
    g.fillRect(x, GY - 5, 64, 22);
    g.fillStyle = 'rgba(150,165,195,.16)';
    g.fillRect(x, GY - 5, 64, 1);
    for (let i = 0; i < 4; i++) g.fillRect(x + ((T * 11 + i * 17) % 58), GY - 2 + (i % 2) * 4, 6, 1);
  }
  for (const r of S.rocks) {
    g.fillStyle = '#4a4c52';
    g.beginPath();
    g.arc(r.x, r.y, 6, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(150,160,185,.15)';
    g.beginPath();
    g.arc(r.x + 1.5, r.y - 1.5, 3, 0, 7);
    g.fill();
  }
  if (S.held) drawEnemy(g, S.held);
  for (const m of S.mets) {
    const gr = g.createRadialGradient(m.x, m.y, 2, m.x, m.y, 44);
    gr.addColorStop(0, 'rgba(200,120,65,.4)');
    gr.addColorStop(1, 'rgba(200,120,65,0)');
    g.fillStyle = gr;
    g.fillRect(m.x - 44, m.y - 44, 88, 88);
    g.strokeStyle = 'rgba(150,95,60,.35)';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(m.x, m.y);
    g.lineTo(m.x + 34, m.y - 50);
    g.stroke();
    g.fillStyle = '#5e3c2c';
    g.beginPath();
    g.arc(m.x, m.y, 9, 0, 7);
    g.fill();
    g.fillStyle = '#b9773f';
    g.beginPath();
    g.arc(m.x - 2, m.y + 2, 4.5, 0, 7);
    g.fill();
  }
  for (const a of S.arrows)
    if (a.dark && !a.stuck) {
      const gr = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, 14);
      gr.addColorStop(0, 'rgba(140,180,150,.6)');
      gr.addColorStop(1, 'rgba(140,180,150,0)');
      g.fillStyle = gr;
      g.fillRect(a.x - 14, a.y - 14, 28, 28);
      g.fillStyle = '#9dbfa5';
      g.beginPath();
      g.arc(a.x, a.y, 3, 0, 7);
      g.fill();
    }
  for (const a of S.arrows)
    if (a.fire && !a.stuck) {
      const gr = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, 12);
      gr.addColorStop(0, 'rgba(200,125,65,.5)');
      gr.addColorStop(1, 'rgba(200,125,65,0)');
      g.fillStyle = gr;
      g.fillRect(a.x - 12, a.y - 12, 24, 24);
    }
  for (const a of S.arrows)
    if (!a.stuck && !a.dark) {
      const an = Math.atan2(a.vy, a.vx),
        cx = Math.cos(an),
        sy = Math.sin(an);
      g.strokeStyle = a.f ? '#9a917f' : '#7a6f66';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(a.x - cx * 14, a.y - sy * 14);
      g.stroke();
      g.strokeStyle = '#5a5148';
      g.beginPath();
      g.moveTo(a.x - cx * 12, a.y - sy * 12);
      g.lineTo(a.x - cx * 15 - sy * 2, a.y - sy * 15 + cx * 2);
      g.stroke();
    }
  for (const b of S.bolts) {
    const a = b.life / 0.35;
    for (const [w, al] of [
      [6, 0.12],
      [2, 0.85],
    ]) {
      g.strokeStyle = `rgba(170,163,220,${(al * a).toFixed(2)})`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(b.pts[0][0], b.pts[0][1]);
      for (let i = 1; i < b.pts.length; i++) {
        const [x0, y0] = b.pts[i - 1],
          [x1, y1] = b.pts[i];
        for (let j = 1; j <= 7; j++) {
          const t = j / 7;
          g.lineTo(lerp(x0, x1, t) + (j < 7 ? rand(-9, 9) : 0), lerp(y0, y1, t) + (j < 7 ? rand(-9, 9) : 0));
        }
      }
      g.stroke();
    }
  }
  for (const p of S.parts) {
    const l = p.life / p.max;
    if (p.kind === 'smoke' || p.kind === 'dust') {
      const r = p.size * (1 + (1 - l) * 1.6);
      g.fillStyle = `rgba(${p.col},${(l * (p.kind === 'dust' ? 0.35 : 0.3)).toFixed(3)})`;
      g.beginPath();
      g.arc(p.x, p.y, r, 0, 7);
      g.fill();
    } else if (p.kind === 'chip') {
      g.fillStyle = `rgba(${p.col},${l.toFixed(2)})`;
      g.fillRect(p.x, p.y, p.size, p.size);
    } else if (p.kind === 'fw') {
      // a firework spark: a glowing streak along its flight
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.min(1, l * 1.6);
      g.strokeStyle = p.col;
      g.lineWidth = p.size;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(p.x - p.vx * 0.06, p.y - p.vy * 0.06);
      g.lineTo(p.x, p.y);
      g.stroke();
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    } else {
      g.globalAlpha = Math.min(1, l * 2);
      g.fillStyle = p.col;
      g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      g.globalAlpha = 1;
    }
  }
  g.font = '700 15px Cinzel, Georgia, serif';
  g.textAlign = 'center';
  for (const t of S.texts) {
    g.globalAlpha = Math.min(1, t.life);
    g.fillStyle = '#000';
    g.fillText(t.t, t.x + 1, t.y + 1);
    g.fillStyle = t.col;
    g.fillText(t.t, t.x, t.y);
  }
  g.globalAlpha = 1;
  g.restore();
  drawLiveFront(g);
  for (const f of FOG) {
    const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
    gr.addColorStop(0, 'rgba(105,118,145,.075)');
    gr.addColorStop(1, 'rgba(105,118,145,0)');
    g.fillStyle = gr;
    g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }
  drawSeasonFront(g);
  drawWeatherFront(g);
  if (S.blood) {
    // a faint red wash over the whole field under a blood moon
    g.fillStyle = `rgba(120,24,22,${(0.07 + 0.02 * Math.sin(T * 0.8)).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
  }
  g.drawImage(vigC, 0, 0, W, H);
  drawDawnFront(g);
  if (S.hurt > 0) {
    g.fillStyle = `rgba(60,10,14,${(S.hurt * 0.45).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
  }
  if (S.flash > 0) {
    g.fillStyle = `rgba(120,112,175,${(S.flash * 0.18).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
  }
  if (S.frostFx > 0) {
    g.fillStyle = `rgba(150,175,205,${(S.frostFx * 0.14).toFixed(3)})`;
    g.fillRect(0, 0, W, H);
  }
  if (S.aim === 'meteor' && S.mode === 'play' && !S.paused) {
    const x = clamp(P.x, LV[S.lvl].wall + 40, W - 20);
    g.strokeStyle = 'rgba(190,125,75,.55)';
    g.lineWidth = 2;
    g.setLineDash([6, 6]);
    g.beginPath();
    g.ellipse(x, GY, 95, 16, 0, 0, 7);
    g.stroke();
    g.beginPath();
    g.moveTo(x, GY);
    g.lineTo(x + 60, GY - 260);
    g.stroke();
    g.setLineDash([]);
  }
  if (S.mode !== 'menu') hud(g);
}
// One small card per hired hero, top right under the Speed and Menu buttons: a portrait, name, level
// (with a star when a perk waits at camp) and a bar: the knight's health, the ranger's draw, the
// cleric's next prayer.
function heroCards(g) {
  const list = [];
  if (S.knight && S.kn) {
    const k = S.kn,
      max = kStats().max;
    list.push({
      name: S.kName,
      lvl: S.kLvl,
      due: kPerkDue(),
      bar: k.down > 0 ? 1 - k.down / KNIGHT.downTime : k.hp / max,
      barCol: k.down > 0 ? '#5a5f6b' : k.hp / max < 0.3 ? '#9a4a3a' : '#a89a6a',
      note: k.down > 0 ? 'down ' + Math.ceil(k.down) + 's' : '',
      look: ['#cfc8b6', kGear()],
    });
  }
  if (S.ranger && S.rg)
    list.push({
      name: S.rName,
      lvl: S.rLvl,
      due: rPerkDue(),
      bar: S.rg.k,
      barCol: '#8fa07a',
      look: ['#b4b09a', rGear()],
    });
  if (S.cleric && S.cl)
    list.push({
      name: S.cName,
      lvl: S.cLvl,
      due: cPerkDue(),
      bar: S.cl.k,
      barCol: '#d6c79a',
      look: ['#c8c0aa', { ...cGear(), book: 0 }],
    });
  const w = 136,
    h = 46,
    y = 60;
  list.forEach((c, i) => {
    const x = W - 16 - (list.length - i) * (w + 8) + 8,
      cx = x + 23,
      cy = y + 23;
    g.fillStyle = 'rgba(8,10,16,.66)';
    g.beginPath();
    g.roundRect(x, y, w, h, 6);
    g.fill();
    g.strokeStyle = c.due ? '#8a7640' : '#232a38';
    g.lineWidth = 1;
    g.stroke();
    // portrait: head and shoulders in a round frame
    g.save();
    g.beginPath();
    g.arc(cx, cy, 17, 0, 7);
    g.fillStyle = '#121722';
    g.fill();
    g.clip();
    fig(g, cx + 2, cy + 50, 1.45, 0, 1, c.look[0], 'stand', { t: T, ...c.look[1] });
    g.restore();
    g.strokeStyle = '#3a3426';
    g.beginPath();
    g.arc(cx, cy, 17, 0, 7);
    g.stroke();
    // name, shrunk to fit
    g.textAlign = 'left';
    let fs = 12;
    g.font = `700 ${fs}px Cinzel, Georgia, serif`;
    while (fs > 9 && g.measureText(c.name).width > w - 52) g.font = `700 ${--fs}px Cinzel, Georgia, serif`;
    g.fillStyle = '#c9bfa6';
    g.fillText(c.name, x + 46, y + 17);
    g.font = "500 12px 'Alegreya Sans', Georgia, serif";
    g.fillStyle = '#8f96a3';
    g.fillText('Lv ' + c.lvl + (c.note ? ' · ' + c.note : ''), x + 46, y + 31);
    if (c.due) {
      g.font = '700 13px Georgia, serif';
      g.fillStyle = '#c2ad7a';
      g.textAlign = 'right';
      g.fillText('★', x + w - 8, y + 31);
      g.textAlign = 'left';
    }
    g.fillStyle = 'rgba(0,0,0,.55)';
    g.fillRect(x + 46, y + 36, w - 56, 4);
    g.fillStyle = c.barCol;
    g.fillRect(x + 46, y + 36, (w - 56) * clamp(c.bar, 0, 1), 4);
  });
}
function hud(g) {
  g.textAlign = 'left';
  g.fillStyle = 'rgba(8,10,16,.62)';
  g.beginPath();
  g.roundRect(16, 14, 330, 64, 6);
  g.fill();
  g.strokeStyle = '#232a38';
  g.lineWidth = 1;
  g.stroke();
  g.font = '700 15px Cinzel, Georgia, serif';
  g.fillStyle = '#bdb5a3';
  g.fillText(LV[S.lvl].name, 30, 38);
  g.fillStyle = '#1b1f29';
  g.fillRect(30, 48, 226, 12);
  const r = clamp(S.hp / S.maxHp, 0, 1);
  g.fillStyle = r < 0.3 ? '#7b2e2e' : '#6a3a32';
  g.fillRect(30, 48, 226 * r, 12);
  g.fillStyle = 'rgba(255,255,255,.06)';
  g.fillRect(30, 48, 226 * r, 4);
  g.font = "500 13px 'Alegreya Sans', Georgia, serif";
  g.fillStyle = '#8f96a3';
  g.fillText(`${Math.ceil(Math.max(0, S.hp))} / ${S.maxHp}`, 264, 59);
  g.fillStyle = 'rgba(8,10,16,.62)';
  g.beginPath();
  g.roundRect(354, 14, 120, 40, 6);
  g.fill();
  g.stroke();
  g.fillStyle = '#9c8148';
  g.beginPath();
  g.arc(374, 34, 9, 0, 7);
  g.fill();
  g.fillStyle = '#7a6436';
  g.beginPath();
  g.arc(374, 34, 5.5, 0, 7);
  g.fill();
  g.font = '700 18px Cinzel, Georgia, serif';
  g.fillStyle = '#c2ad7a';
  g.fillText(purse(), 391, 41);
  if (S.night) {
    g.textAlign = 'center';
    g.font = '700 24px Cinzel, Georgia, serif';
    g.fillStyle = '#bdb5a3';
    const wn =
      S.fest === 1 && S.mode === 'shop'
        ? 'Harvest Festival'
        : S.blood
          ? 'Blood Moon'
          : (WEATHER[S.weather] || WEATHER.clear).name;
    g.fillText((S.endless ? 'Endless · ' : '') + 'Night ' + S.night + (wn ? ' · ' + wn : ''), W / 2, 42);
    g.font = "italic 500 14px 'Alegreya Sans', Georgia, serif";
    g.fillStyle = '#8f96a3';
    g.fillText(SEA().name, W / 2, 60);
    if (S.mode === 'play') {
      const left = S.q.length + S.enemies.filter(e => !e.dead).length;
      g.font = "500 15px 'Alegreya Sans', Georgia, serif";
      g.fillStyle = '#8f96a3';
      g.fillText(left + ' raider' + (left === 1 ? '' : 's') + ' remain', W / 2, 62);
    }
  }
  if (S.banner) {
    const b = S.banner,
      a = Math.min(1, b.life, (3.4 - b.life) * 2);
    g.globalAlpha = clamp(a, 0, 1);
    g.textAlign = 'center';
    g.font = '700 48px Cinzel, Georgia, serif';
    g.fillStyle = '#000';
    g.fillText(b.t, W / 2 + 2, 232);
    g.fillStyle = '#c8bfa9';
    g.fillText(b.t, W / 2, 230);
    g.font = "italic 500 20px 'Alegreya Sans', Georgia, serif";
    g.fillStyle = '#8f96a3';
    g.fillText(b.sub, W / 2, 262);
    if (b.w) {
      g.font = "italic 500 17px 'Alegreya Sans', Georgia, serif";
      g.fillStyle = b.wc || '#7f93ad';
      g.fillText(b.w, W / 2, 288);
    }
    g.globalAlpha = 1;
  }
  if (S.mode === 'play' && S.night === 1 && S.thrown < 2) {
    g.textAlign = 'center';
    g.font = "500 19px 'Alegreya Sans', Georgia, serif";
    g.globalAlpha = 0.6 + 0.3 * Math.sin(T * 3);
    g.fillStyle = '#c8bfa9';
    g.fillText('Click and hold a stick man, drag him up, then let go to fling him', W / 2 + 120, 680);
    g.globalAlpha = 1;
  }
  const boss = S.mode === 'play' && S.enemies.find(e => e.t.boss && !e.dead);
  if (boss) {
    g.textAlign = 'center';
    g.font = '700 14px Cinzel, Georgia, serif';
    g.fillStyle = '#b8a7a0';
    g.fillText(boss.t.boss, W / 2, 88);
    g.fillStyle = 'rgba(0,0,0,.65)';
    g.fillRect(W / 2 - 182, 94, 364, 11);
    g.fillStyle = '#6e2e2e';
    g.fillRect(W / 2 - 180, 96, 360 * Math.max(0, boss.hp / boss.max), 7);
  }
  if (S.mode === 'play') {
    SPIDS.filter(k => S[k]).forEach((k, i) => {
      const x = 20 + i * 66,
        y = 640,
        s = 56,
        cx = x + s / 2,
        cy = y + s / 2;
      g.fillStyle = 'rgba(8,10,16,.75)';
      g.beginPath();
      g.roundRect(x, y, s, s, 6);
      g.fill();
      g.strokeStyle = S.aim === k ? '#c2ad7a' : '#2a3040';
      g.lineWidth = S.aim === k ? 2 : 1;
      g.stroke();
      if (k === 'meteor') {
        g.strokeStyle = 'rgba(160,100,60,.6)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(cx + 2, cy + 2);
        g.lineTo(cx + 14, cy - 14);
        g.stroke();
        g.fillStyle = '#a0623a';
        g.beginPath();
        g.arc(cx - 2, cy + 5, 7, 0, 7);
        g.fill();
      }
      if (k === 'frost') {
        g.strokeStyle = '#a9bfd4';
        g.lineWidth = 2;
        g.beginPath();
        for (let j = 0; j < 3; j++) {
          const a = (j * PI) / 3;
          g.moveTo(cx - Math.cos(a) * 13, cy + 2 - Math.sin(a) * 13);
          g.lineTo(cx + Math.cos(a) * 13, cy + 2 + Math.sin(a) * 13);
        }
        g.stroke();
      }
      if (k === 'mend') {
        g.strokeStyle = '#7a6040';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - 10, cy + 14);
        g.lineTo(cx + 5, cy - 3);
        g.stroke();
        g.fillStyle = '#8f96a3';
        g.save();
        g.translate(cx + 6, cy - 4);
        g.rotate(-PI / 4 + PI / 2);
        g.fillRect(-10, -4, 20, 8);
        g.restore();
      }
      const c = S.cd[k];
      if (c > 0) {
        g.save();
        g.beginPath();
        g.roundRect(x, y, s, s, 6);
        g.clip();
        g.fillStyle = 'rgba(0,0,0,.62)';
        g.beginPath();
        g.moveTo(cx, cy);
        g.arc(cx, cy, s, -PI / 2, -PI / 2 + (2 * PI * c) / spellCd(k));
        g.closePath();
        g.fill();
        g.restore();
        g.textAlign = 'center';
        g.font = '700 16px Cinzel, Georgia, serif';
        g.fillStyle = '#bdb5a3';
        g.fillText(Math.ceil(c), cx, cy + 6);
      }
      g.textAlign = 'left';
      g.font = "700 12px 'Alegreya Sans', Georgia, serif";
      g.fillStyle = '#8f96a3';
      g.fillText(SP[k].key, x + 5, y + 14);
    });
    if (S.aim === 'meteor') {
      g.textAlign = 'left';
      g.font = "500 15px 'Alegreya Sans', Georgia, serif";
      g.fillStyle = '#c8bfa9';
      g.fillText(
        'Click the field to call the meteor · right-click or Esc to cancel',
        20 + SPIDS.filter(k => S[k]).length * 66 + 8,
        673,
      );
    }
  }
  if (S.mode === 'play') heroCards(g);
  if (TOASTS.length) {
    const t = TOASTS[0],
      a = clamp(Math.min(t.life, 3.6 - t.life) * 3, 0, 1);
    g.globalAlpha = a;
    g.fillStyle = 'rgba(12,14,20,.9)';
    g.beginPath();
    g.roundRect(16, 86, 330, 50, 6);
    g.fill();
    g.strokeStyle = '#5a4f39';
    g.lineWidth = 1;
    g.stroke();
    g.textAlign = 'left';
    g.font = "500 13px 'Alegreya Sans', Georgia, serif";
    g.fillStyle = '#8f96a3';
    g.fillText('Achievement unlocked', 30, 105);
    g.font = '700 17px Cinzel, Georgia, serif';
    g.fillStyle = '#c2ad7a';
    g.fillText(t.t, 30, 127);
    g.globalAlpha = 1;
  }
  if (S.paused) {
    g.fillStyle = 'rgba(3,4,8,.45)';
    g.fillRect(0, 0, W, H);
  }
}
