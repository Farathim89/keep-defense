// Keep Defense: settings.js
// Player settings (volumes, brightness, chosen looks), the look() lookup and the settings sliders.

// Volumes (0-1: master, effects, music, ambience), screen brightness (0.6-1.7) and chosen looks, saved under keepdef.set
const SET = Object.assign({ master: 0.8, sfx: 0.8, music: 0.5, amb: 0.7, bright: 1 }, store.get('set', {}));
SET.look = Object.assign({ ban: 'crimson', sky: 'moon', stone: 'grey' }, SET.look || {});
// The chosen look of a group, or the default if it is not unlocked
const look = gr => {
  const o = LOOKS[gr].find(o => o[0] === SET.look[gr]);
  return o && (!o[3] || ACHS.has(o[3])) ? o : LOOKS[gr][0];
};

// Settings sliders: [slider id, number display id, SET key]
const SL = [
  ['vMaster', 'oMaster', 'master'],
  ['vSfx', 'oSfx', 'sfx'],
  ['vMusic', 'oMusic', 'music'],
  ['vAmb', 'oAmb', 'amb'], // weather, crickets, torches
  ['vBright', 'oBright', 'bright'],
];
// Brightness brightens the whole game picture (not the menus) with a CSS filter. Even at 100% the picture
// gets a lift (brighter, with the deepest shadows raised a little) so the night never looks muddy.
function applyBright() {
  cv.style.filter = `brightness(${(1.28 * SET.bright).toFixed(3)}) contrast(0.9)`;
}
function syncSliders() {
  for (const [i, o, k] of SL) {
    $(i).value = Math.round(SET[k] * 100);
    $(o).textContent = Math.round(SET[k] * 100);
  }
  AU.vol();
  applyBright();
}
function saveSet() {
  store.set('set', SET);
}
for (const [i, o, k] of SL)
  $(i).addEventListener('input', () => {
    SET[k] = $(i).value / 100;
    $(o).textContent = $(i).value;
    saveSet();
    if (k === 'bright') return applyBright();
    AU.init();
    AU.vol();
    saveSet();
    if (k === 'sfx') AU.play('buy');
  });
