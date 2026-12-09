// Keep Defense: dawn.js
// Dawn after every night: the sky lightens behind the keep, the last of the horde trudges off over the far
// hills, the garrison cheers on the walls, and the gold for holding the keep is counted into your purse
// while coins fly up from the field. Then the camp (or the harvest festival) opens. A click or a key skips it.
// S.dawn holds the scene while it plays (not saved); S.n0 is the gold and kill count when the night began.

const DAWN_LEN = 4.8;

function startDawn(next) {
  const n0 = S.n0 || { gold: S.gold - S.lastBonus, kills: S.kills };
  S.dawn = {
    t: 0,
    next,
    kills: S.kills - n0.kills,
    loot: Math.max(0, S.gold - S.lastBonus - n0.gold),
    bonus: S.lastBonus,
    tax: S.lastTax,
    shown: 0,
    coins: [],
    retreat: [...Array(9)].map(() => ({
      x: rand(830, 1150),
      s: rand(0.3, 0.42),
      ph: rand(7),
      v: rand(12, 22),
    })),
  };
  S.mode = 'dawn';
  campSnd.bell = 1.5; // the pedlar rings as the camp opens
  folkDawn(); // the villagers come back out (yard.js)
  show(null);
}
function endDawn() {
  const d = S.dawn;
  if (!d) return;
  S.dawn = null;
  S.mode = 'shop';
  if (d.next === 'fest') return startFest();
  renderShop();
  show('pShop');
}
// The gold shown in the purse while the bonus is being counted in
const purse = () => (S.dawn ? S.gold - S.dawn.bonus + S.dawn.shown : S.gold);

function dawnUpdate(dt) {
  const d = S.dawn;
  if (!d) return;
  const t0 = d.t;
  d.t += dt;
  // the bonus counts up from 1.2 s to 2.8 s, with coins flying from the field into the purse
  const k = clamp((d.t - 1.2) / 1.6, 0, 1);
  d.shown = Math.round(d.bonus * k);
  if (k > 0 && k < 1) {
    if (Math.floor(t0 * 9) !== Math.floor(d.t * 9)) AU.play('coin');
    if (rand() < dt * 16) d.coins.push({ x: rand(LV[S.lvl].wall + 60, 980), y: GY - rand(0, 30), t: 0 });
  }
  // a rooster somewhere in the village, then the villagers cheer as they come back out
  if (t0 < 0.3 && d.t >= 0.3) AU.play('rooster');
  if (t0 < 1 && d.t >= 1) AU.play('hurrah');
  for (const c of d.coins) c.t += dt * 1.25;
  d.coins = d.coins.filter(c => c.t < 1);
  for (const r of d.retreat) {
    r.x += r.v * dt;
    r.ph += dt * 6;
  }
  if (d.t >= DAWN_LEN) endDawn();
}

// How far the dawn has come (0 to 1), easing out again just before the camp opens
const dawnLight = () =>
  S.dawn ? clamp(S.dawn.t / 2.4, 0, 1) * clamp((DAWN_LEN - S.dawn.t) / 0.6, 0.55, 1) : 0;

// Behind the keep: the sky warming from the horizon up, and the horde leaving over the far hills
function drawDawnSky(g) {
  const d = S.dawn;
  if (!d) return;
  const a = dawnLight(),
    gr = g.createLinearGradient(0, GY, 0, 120);
  gr.addColorStop(0, `rgba(214,150,105,${(0.42 * a).toFixed(3)})`);
  gr.addColorStop(0.35, `rgba(190,135,130,${(0.22 * a).toFixed(3)})`);
  gr.addColorStop(1, 'rgba(150,130,170,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, GY);
  const fade = clamp(1 - d.t / DAWN_LEN, 0, 1) * 0.85;
  for (const r of d.retreat)
    fig(g, r.x, hill(r.x) + 2, r.s, 0, 1, '#151922', 'walk', { ph: r.ph, alpha: fade, lw: 3 });
}

// Over everything: a warm lift of the light, the coins, and the tally of the night
function drawDawnFront(g) {
  const d = S.dawn;
  if (!d) return;
  const a = dawnLight();
  g.fillStyle = `rgba(235,175,125,${(0.07 * a).toFixed(3)})`;
  g.fillRect(0, 0, W, H);
  for (const c of d.coins) {
    const u = c.t * c.t,
      x = lerp(lerp(c.x, c.x - 80, c.t), lerp(c.x - 80, 374, c.t), c.t),
      y = lerp(lerp(c.y, 140, c.t), lerp(140, 34, c.t), c.t);
    g.fillStyle = '#c2a058';
    g.beginPath();
    g.arc(x, y, 3.6 - u, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,235,170,.7)';
    g.fillRect(x - 1, y - 1.6, 1.2, 1.2);
  }
  const al = clamp((d.t - 0.3) * 2.5, 0, 1) * clamp((DAWN_LEN - d.t) * 2.5, 0, 1);
  if (al <= 0) return;
  g.globalAlpha = al;
  g.textAlign = 'center';
  g.font = '700 46px Cinzel, Georgia, serif';
  g.fillStyle = '#000';
  g.fillText('Dawn breaks', W / 2 + 2, 172);
  g.fillStyle = '#d9c9a4';
  g.fillText('Dawn breaks', W / 2, 170);
  g.font = "italic 500 20px 'Alegreya Sans', Georgia, serif";
  g.fillStyle = '#a39c8c';
  g.fillText(`Night ${S.night} is held. The horde slinks back to the hills.`, W / 2, 200);
  const rows = [
    ['Raiders slain', String(d.kills)],
    ['Gold from the fallen', '+' + d.loot],
    [d.tax ? `For holding the keep (${d.tax} town tax)` : 'For holding the keep', '+' + d.shown],
  ];
  g.font = "500 18px 'Alegreya Sans', Georgia, serif";
  rows.forEach(([l, v], i) => {
    const y = 240 + i * 26;
    g.textAlign = 'right';
    g.fillStyle = '#8f96a3';
    g.fillText(l, W / 2 + 60, y);
    g.textAlign = 'left';
    g.fillStyle = i ? '#c2ad7a' : '#c8bfa9';
    g.font = '700 18px Cinzel, Georgia, serif';
    g.fillText(v, W / 2 + 76, y);
    g.font = "500 18px 'Alegreya Sans', Georgia, serif";
  });
  g.textAlign = 'center';
  g.font = "italic 500 14px 'Alegreya Sans', Georgia, serif";
  g.fillStyle = `rgba(143,150,163,${(0.5 + 0.3 * Math.sin(T * 3)).toFixed(3)})`;
  g.fillText('click to go to camp', W / 2, 340);
  g.globalAlpha = 1;
}
