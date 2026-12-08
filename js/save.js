// Keep Defense: save.js
// Scores and the scoreboard, saving, clearing and continuing a run, and the three save slots.

// Runs are saved in slots keepdef.run1 to run3. SLOT is the slot the current run saves to; the last slot
// used is remembered, so Continue picks up where you left off. A save from before slots moves to slot 1.
const SLOTS = 3;
let SLOT = clamp(store.get('slot', 1) | 0, 1, SLOTS);
(function moveOldSave() {
  const old = store.get('run', null);
  if (!old) return;
  if (!store.get('run1', null)) store.set('run1', old);
  try {
    localStorage.removeItem('keepdef.run');
  } catch (e) {}
})();
const slotRun = n => store.get('run' + n, null);
// Text the player typed, made safe to put in the page
const esc = s =>
  String(s || '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
// Renames the run in slot n
function nameSlot(n, name) {
  const run = slotRun(n);
  if (!run) return;
  run.name = String(name || '')
    .trim()
    .slice(0, 20);
  store.set('run' + n, run);
}
// One line about a saved run, for the menus
function slotLine(run) {
  const when = run.saved ? new Date(run.saved).toLocaleDateString() : '';
  return `Night ${run.night} survived · ${LV[run.lvl]?.name || ''} · ${(DIFF[run.diff] || DIFF.normal).name}${run.endless ? ' · Endless' : ''}${when ? ' · ' + when : ''}`;
}

function runScore() {
  const n = S.mode === 'over' ? S.night - 1 : S.night;
  return Math.round(
    (S.kills * 10 + n * 100 + S.bossKills * 500) * { easy: 0.75, normal: 1, hard: 1.5 }[S.diff],
  );
}
function recordScore(victory) {
  const sc = store.get('scores', []),
    e = {
      s: runScore(),
      n: S.mode === 'over' ? S.night - 1 : S.night,
      k: S.kills,
      d: S.diff,
      st: LV[S.lvl].name,
      e: !!S.endless,
      v: !!victory,
      dt: new Date().toLocaleDateString(),
    };
  sc.push(e);
  sc.sort((a, b) => b.s - a.s);
  const top = sc.slice(0, 10);
  store.set('scores', top);
  return top.indexOf(e) + 1;
}
function saveRun() {
  const o = { saved: Date.now() };
  for (const k of KEEP) o[k] = S[k];
  store.set('run' + SLOT, o);
  store.set('slot', SLOT);
}
function clearRun(n = SLOT) {
  try {
    localStorage.removeItem('keepdef.run' + n);
  } catch (e) {}
}
function continueRun(n = SLOT) {
  const run = slotRun(n);
  if (!run) return;
  SLOT = n;
  store.set('slot', n);
  AU.init();
  S = newState();
  for (const k of KEEP) if (run[k] !== undefined) S[k] = run[k];
  if (!DIFF[S.diff]) S.diff = 'normal';
  if (S.night >= 30) S.endless = true;
  S.mode = 'shop';
  castleC = drawCastle();
  buildDef();
  knightReset();
  rangerReset();
  clericReset();
  if (S.fest === 1) return openFest(); // left during the harvest festival
  renderShop();
  show('pShop');
}
