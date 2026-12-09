// Keep Defense: input.js
// Mouse and keyboard: grabbing and flinging raiders, spells, putting out fires, shortcuts.

function toLogical(ev) {
  const r = cv.getBoundingClientRect();
  return [((ev.clientX - r.left) / r.width) * W, ((ev.clientY - r.top) / r.height) * H];
}
cv.addEventListener('pointerdown', ev => {
  AU.init();
  if (S.mode === 'dawn') return endDawn();
  if (S.mode !== 'play' || S.paused) return;
  [P.x, P.y] = toLogical(ev);
  P.lx = P.x;
  P.hist = [[P.x, P.y, performance.now()]];
  if (ev.button === 2) {
    S.aim = null;
    return;
  }
  const sl = SPIDS.filter(k => S[k]);
  for (let i = 0; i < sl.length; i++) {
    const x = 20 + i * 66;
    if (P.x >= x && P.x <= x + 56 && P.y >= 640 && P.y <= 696) {
      trySpell(sl[i]);
      return;
    }
  }
  if (S.aim === 'meteor') {
    castSpell('meteor', clamp(P.x, LV[S.lvl].wall + 40, W - 20));
    S.aim = null;
    return;
  }
  let best = null,
    bd = 1e9;
  for (const e of S.enemies) {
    if (e.dead || !['walk', 'attack', 'air', 'down', 'getup', 'climb', 'fly', 'bite'].includes(e.state))
      continue;
    if (hitE(e, P.x, P.y, 10)) {
      const [cx, cy] = center(e),
        d = Math.hypot(cx - P.x, cy - P.y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
  }
  if (!best) {
    const f = S.fires.find(f => Math.hypot(f.x - P.x, f.y - 9 - P.y) < 28);
    if (f) {
      douse(f);
      if (rand() < 0.3) text(f.x, f.y - 30, 'Doused', '#8f96a3');
    }
    return;
  }
  if (best.t.mass >= 50) {
    if (S.heavyT <= 0) {
      text(P.x, P.y - 10, 'Too heavy!', '#8f96a3');
      AU.play('heavy');
      S.heavyT = 0.6;
    }
    return;
  }
  best.state = 'held';
  S.held = best;
  cv.classList.add('grab');
  cv.setPointerCapture(ev.pointerId);
  AU.play('grab');
});
cv.addEventListener('pointermove', ev => {
  [P.x, P.y] = toLogical(ev);
  const now = performance.now();
  P.hist.push([P.x, P.y, now]);
  while (P.hist.length > 2 && now - P.hist[0][2] > 90) P.hist.shift();
});
function release() {
  const e = S.held;
  if (!e) return;
  S.held = null;
  cv.classList.remove('grab');
  const now = performance.now(),
    h = P.hist.find(p => now - p[2] <= 100) || [P.x, P.y, now - 16],
    dtm = Math.max(0.016, (now - h[2]) / 1000);
  let vx = (P.x - h[0]) / dtm,
    vy = (P.y - h[1]) / dtm;
  const m = Math.hypot(vx, vy);
  if (m > 2000) {
    vx *= 2000 / m;
    vy *= 2000 / m;
  }
  const k = 1 / Math.sqrt(e.t.mass);
  e.vx = vx * k;
  e.vy = vy * k;
  e.state = 'air';
  e.bounce = 0;
  e.hits = new Set();
  S.thrown++;
  e.root = ++uid;
  if (Math.hypot(vx, vy) > 300) {
    ST.flung++;
    checkAch();
  }
}
cv.addEventListener('contextmenu', ev => ev.preventDefault());
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
addEventListener('keydown', ev => {
  if (ev.target && ev.target.tagName === 'INPUT' && ev.target.type === 'text') return; // typing a name
  const k = ev.key.toLowerCase();
  if (S.mode === 'dawn' && [' ', 'enter', 'escape'].includes(k)) return endDawn();
  if (k === 'escape' && S.aim) {
    S.aim = null;
    return;
  }
  if (k === '1' || k === '2' || k === '3') {
    trySpell(SPIDS[+k - 1]);
    return;
  }
  if (k === 'escape' || k === 'p') {
    if (!$('pLook').classList.contains('hidden')) {
      closeLooks();
      return;
    }
    const sub = ['pHow', 'pSet', 'pDiff', 'pAch', 'pTree', 'pSlots'].some(
      p => !$(p).classList.contains('hidden'),
    );
    if (S.mode === 'play') {
      if (sub) {
        back();
        return;
      }
      togglePause();
    } else if (sub) back();
  }
  if (k === 'f' && S.mode === 'play') toggleSpeed();
  if (k === 'm') {
    SET.master = SET.master > 0 ? 0 : 0.8;
    syncSliders();
    saveSet();
  }
});
