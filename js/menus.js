// Keep Defense: menus.js
// Menus and panels: showing panels, pause, speed, new game, and every menu button.

const PANELS = [
  'pMenu',
  'pDiff',
  'pHow',
  'pSet',
  'pPause',
  'pShop',
  'pOver',
  'pAch',
  'pTree',
  'pWin',
  'pLook',
  'pNews',
];
let backTo = 'pMenu';
function show(id) {
  for (const p of PANELS) $(p).classList.toggle('hidden', p !== id);
  $('tb').classList.toggle('hidden', S.mode !== 'play' || !!id);
}
function back() {
  show(backTo);
}
function togglePause() {
  if (S.mode !== 'play') return;
  S.paused = !S.paused;
  if (S.paused) {
    if (S.held) release();
    $('pauseInfo').textContent = `night ${S.night} · ${DIFF[S.diff].name}`;
    show('pPause');
  } else show(null);
}
function toggleSpeed() {
  S.speed = S.speed === 1 ? 2 : 1;
  $('bSpeed').textContent = 'Speed ×' + S.speed;
}
function toMenu() {
  saveStats();
  S = newState();
  castleC = drawCastle();
  buildDef();
  show('pMenu');
  updBest();
}
function updBest() {
  const b = store.get('best', 0),
    run = store.get('run', null);
  $('best').textContent = b
    ? `Best: ${b} night${b === 1 ? '' : 's'} survived`
    : 'Hold the line. Raise a hut into a castle town.';
  $('bCont').classList.toggle('hidden', !run);
  $('bPlay').classList.toggle('ghost', !!run);
  if (run) $('bCont').textContent = `Continue · Night ${run.night + 1}`;
  $('diffNote').textContent = run
    ? `Your saved run (night ${run.night}, ${LV[run.lvl]?.name || ''}) is replaced once you survive a night.`
    : '';
}
function newGame(diff) {
  ST.games++;
  saveStats();
  S = newState();
  S.diff = DIFF[diff] ? diff : 'normal';
  castleC = drawCastle();
  buildDef();
  startNight();
}
$('bPlay').onclick = () => {
  AU.init();
  backTo = 'pMenu';
  updBest();
  show('pDiff');
};
$('bCont').onclick = continueRun;
document.querySelectorAll('[data-diff]').forEach(
  b =>
    (b.onclick = () => {
      AU.init();
      newGame(b.dataset.diff);
    }),
);
$('bHow').onclick = () => {
  backTo = 'pMenu';
  show('pHow');
};

const APP = location.hash === '#app';
if (APP) $('bExit').classList.remove('hidden');
$('bExit').onclick = () => {
  saveStats();
  window.close();
};
function fsLabel() {
  $('bFull').textContent = document.fullscreenElement ? 'Leave fullscreen' : 'Fullscreen';
}
$('bFull').onclick = () => {
  try {
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
      .then(fsLabel, () => {})
      .catch(() => {});
  } catch (e) {}
};
document.addEventListener('fullscreenchange', () => {
  fsLabel();
  setTimeout(fit, 60);
});
addEventListener('beforeunload', saveStats);
$('bSet1').onclick = () => {
  AU.init();
  backTo = 'pMenu';
  show('pSet');
};
$('bSet2').onclick = () => {
  AU.init();
  backTo = 'pPause';
  show('pSet');
};
$('bResume').onclick = () => togglePause();
$('bTree2').onclick = () => openTree('pPause');
$('bEndless').onclick = () => {
  S.endless = true;
  saveRun();
  renderShop();
  show('pShop');
};
$('bWinMenu').onclick = () => {
  recordScore(true);
  clearRun();
  toMenu();
};
$('bRestart').onclick = () => newGame(S.diff);
$('bQuit').onclick = toMenu;
$('bQuit2').onclick = toMenu;
$('bAgain').onclick = () => newGame(S.diff);
$('bMenu').onclick = () => togglePause();
$('bSpeed').onclick = toggleSpeed;
document.querySelectorAll('[data-back]').forEach(b => (b.onclick = back));
