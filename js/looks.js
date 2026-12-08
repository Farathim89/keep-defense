// Keep Defense: looks.js
// The Looks screen: unlockable banners, skies and stone.

let lookBack = 'pMenu';
function openLooks(from) {
  lookBack = from;
  if (S.mode === 'menu') {
    S.lvl = 5;
    S.archers = 6;
    S.mage = 1;
    castleC = drawCastle();
    buildDef();
  }
  renderLooks();
  show('pLook');
}
function closeLooks() {
  if (S.mode === 'menu') {
    S = newState();
    castleC = drawCastle();
    buildDef();
  }
  show(lookBack);
}
function renderLooks() {
  $('looks').innerHTML = LOOKG.map(
    ([gr, title]) =>
      `<div class="orn">${title}</div><div class="lk">${LOOKS[gr]
        .map(o => {
          const a = o[3] && ACH.find(a => a[0] === o[3]),
            ok = !a || ACHS.has(o[3]),
            on = look(gr)[0] === o[0];
          return `<button class="lko${on ? ' on' : ''}" data-lg="${gr}" data-lo="${o[0]}" ${ok ? '' : 'disabled'} title="${ok ? '' : `Earn ${a[1]}: ${a[2]}`}"><i style="background:${o[2]}"></i><b>${o[1]}</b><small>${on ? 'In use' : ok ? 'Unlocked' : 'Earn ' + a[1]}</small></button>`;
        })
        .join('')}</div>`,
  ).join('');
  $('looks')
    .querySelectorAll('[data-lg]')
    .forEach(
      b =>
        (b.onclick = () => {
          SET.look[b.dataset.lg] = b.dataset.lo;
          saveSet();
          AU.play('buy');
          if (b.dataset.lg === 'sky') bgC = drawBG();
          else castleC = drawCastle();
          renderLooks();
        }),
    );
}
$('bLook').onclick = () => {
  AU.init();
  openLooks('pMenu');
};
$('bLook2').onclick = () => openLooks('pPause');
$('bLookBack').onclick = closeLooks;
