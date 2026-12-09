// Keep Defense: main.js
// Start-up: fitting the game to the window and the frame loop. Loaded last.

function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  wrap.style.width = W * k + 'px';
  wrap.style.height = H * k + 'px';
  ui.style.zoom = k;
  K = k * Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * K);
  cv.height = Math.round(H * K);
  bgC = drawBG();
  vigC = drawVig();
  castleC = drawCastle();
}
S = newState();
fit();
addEventListener('resize', fit);
syncSliders();
updBest();
$('ver').textContent = 'v' + VERSION;
$('ver').onclick = () => showNews(null);
show('pMenu');
checkNews(); // after an update: the "what's new" note, over the menu
if (document.fonts) document.fonts.ready.then(() => {});
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  AU.setMood(
    S.mode === 'play' && !S.paused ? (S.enemies.some(e => e.t.boss && !e.dead) ? 'boss' : 'battle') : 'calm',
  );
  AU.tick();
  AU.amb(
    dt,
    AU.mood === 'calm',
    S.mode === 'menu' ? 0 : TORCH[S.lvl].length + (CAMPFIRE[S.lvl] != null || S.mode === 'shop' ? 3 : 0),
    S.fires.length,
  );
  if (!S.paused) {
    const n = S.mode === 'play' ? S.speed : 1;
    for (let i = 0; i < n; i++) update(dt);
    updWeather(dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
