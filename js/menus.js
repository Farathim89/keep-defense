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
  'pFest',
  'pSlots',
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
    run = slotRun(SLOT);
  $('best').textContent = b
    ? `Best: ${b} night${b === 1 ? '' : 's'} survived`
    : 'Hold the line. Raise a hut into a castle town.';
  $('bCont').classList.toggle('hidden', !run);
  $('bPlay').classList.toggle('ghost', !!run);
  if (run) $('bCont').textContent = `Continue · Night ${run.night + 1}`;
}
// The slot a new game will save to: picked on the difficulty screen
let pickSlot = 1;
function renderSlotPick() {
  $('slotPick').innerHTML = Array.from(
    { length: SLOTS },
    (_, i) =>
      `<button class="tab${pickSlot === i + 1 ? ' on' : ''}" data-ps="${i + 1}">Slot ${i + 1}${slotRun(i + 1) ? '' : ' · empty'}</button>`,
  ).join('');
  $('slotPick')
    .querySelectorAll('[data-ps]')
    .forEach(
      b =>
        (b.onclick = () => {
          pickSlot = +b.dataset.ps;
          renderSlotPick();
        }),
    );
  const run = slotRun(pickSlot);
  $('diffNote').textContent = run
    ? `Slot ${pickSlot} holds a run (night ${run.night}, ${LV[run.lvl]?.name || ''}). It is replaced once you survive a night.`
    : '';
}
function openNew(slot) {
  AU.init();
  backTo = 'pMenu';
  // the slot asked for, else the last one used if it is free, else the first free one, else the last used
  const free = [...Array(SLOTS)].map((_, i) => i + 1).filter(n => !slotRun(n));
  pickSlot = slot || (free.includes(SLOT) ? SLOT : free[0] || SLOT);
  renderSlotPick();
  show('pDiff');
}
// The save slots screen: continue or delete each saved run (delete asks twice)
function renderSlots() {
  $('slotList').innerHTML = Array.from({ length: SLOTS }, (_, i) => {
    const n = i + 1,
      run = slotRun(n);
    return `<div class="slot${run ? '' : ' empty'}"><div><b>Slot ${n}${n === SLOT && run ? ' · last played' : ''}</b><small>${run ? slotLine(run) : 'Empty'}</small></div><span>${
      run
        ? `<button data-load="${n}">Continue</button><button class="ghost" data-del="${n}">Delete</button>`
        : `<button data-new="${n}">New game</button>`
    }</span></div>`;
  }).join('');
  const el = $('slotList');
  el.querySelectorAll('[data-load]').forEach(b => (b.onclick = () => continueRun(+b.dataset.load)));
  el.querySelectorAll('[data-new]').forEach(b => (b.onclick = () => openNew(+b.dataset.new)));
  el.querySelectorAll('[data-del]').forEach(
    b =>
      (b.onclick = () => {
        if (b.dataset.sure) {
          clearRun(+b.dataset.del);
          renderSlots();
          updBest();
        } else {
          b.dataset.sure = 1;
          b.textContent = 'Delete for good?';
        }
      }),
  );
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
$('bPlay').onclick = () => openNew();
$('bCont').onclick = () => continueRun();
$('bSlots').onclick = () => {
  backTo = 'pMenu';
  renderSlots();
  show('pSlots');
};
document.querySelectorAll('[data-diff]').forEach(
  b =>
    (b.onclick = () => {
      AU.init();
      SLOT = pickSlot; // the new run saves to the slot picked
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
