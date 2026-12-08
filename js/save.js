// Keep Defense: save.js
// Scores and the scoreboard, saving, clearing and continuing a run.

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
  const o = {};
  for (const k of KEEP) o[k] = S[k];
  store.set('run', o);
}
function clearRun() {
  try {
    localStorage.removeItem('keepdef.run');
  } catch (e) {}
}
function continueRun() {
  const run = store.get('run', null);
  if (!run) return;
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
  renderShop();
  show('pShop');
}
