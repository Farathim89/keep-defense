// Keep Defense: festival.js
// The harvest festival: once a run, after night 14, no fight but a feast. The townsfolk mend the walls,
// lanterns and fireworks light the keep, and a travelling merchant offers three rare wares for gold.
// Saved per run in S: fest (0 = still to come, 1 = going on now, 2 = done), festOffer (the merchant's
// three ware ids) and rare (wares bought: { id: 1 }, and relic: 2 once it has been used).

const FEST_NIGHT = 14;
// The merchant's wares: [id, name, price, description, can it be offered?]
const RARE = [
  ['glass', 'Dragonglass Arrowheads', 380, "Your archers' arrows hit 25% harder for the rest of the run."],
  ['drums', 'War Drums of the North', 340, 'Your spells recharge 20% faster for the rest of the run.'],
  [
    'relic',
    "Saint's Relic",
    450,
    'Once this run, when the keep would fall, it holds instead with a third of its health.',
  ],
  [
    'masons',
    "Masons' Guild Charter",
    420,
    'Your walls have 15% more health, now and for every keep you raise after.',
  ],
  ['ledger', "Merchant's Ledger", 300, 'Trade with the merchant road brings 25 more gold every night.'],
  [
    'draught',
    "Hero's Draught",
    300,
    'Each of your heroes gains two levels at once.',
    () => S.knight || S.ranger || S.cleric,
  ],
];
const rareHas = id => !!(S.rare && S.rare[id]);
// The keep's full health for stage l, with the masons' charter
const hpFor = l => Math.round(LV[l].hp * (rareHas('masons') ? 1.15 : 1));

// Called at the end of a night: true if the festival takes the place of the camp tonight
function festDue() {
  return !S.fest && S.night >= FEST_NIGHT;
}
function startFest() {
  S.fest = 1;
  const can = RARE.filter(r => !r[4] || r[4]());
  S.festOffer = [];
  while (S.festOffer.length < 3 && can.length)
    S.festOffer.push(can.splice(Math.floor(rand(can.length)), 1)[0][0]);
  S.hp = S.maxHp; // the townsfolk mend the walls as they celebrate
  S.weather = 'clear'; // and the sky clears for the fireworks
  S.rare = S.rare || {};
  unlock('fest');
  saveRun();
  openFest();
}
function openFest() {
  renderFest();
  show('pFest');
}
function renderFest() {
  const ware = id => RARE.find(r => r[0] === id);
  $('festBody').innerHTML = S.festOffer
    .map(ware)
    .filter(Boolean)
    .map(
      ([id, name, c, desc]) =>
        `<div class="card"><h3>${name}</h3><p>${desc}</p>${rareHas(id) ? '<span class="done">Bought</span>' : `<button data-rare="${id}" ${S.gold < c ? 'disabled' : ''}>${c} gold</button>`}</div>`,
    )
    .join('');
  $('festGold').textContent = S.gold + ' gold';
  $('festBody')
    .querySelectorAll('[data-rare]')
    .forEach(b => (b.onclick = () => buyRare(b.dataset.rare)));
}
function buyRare(id) {
  const r = RARE.find(r => r[0] === id);
  if (!r || rareHas(id) || S.gold < r[2] || !S.festOffer.includes(id)) return;
  S.gold -= r[2];
  S.rare[id] = 1;
  AU.play('buy');
  if (id === 'masons') {
    S.maxHp = hpFor(S.lvl);
    S.hp = S.maxHp;
  }
  if (id === 'draught') {
    if (S.knight) {
      S.kLvl = Math.min(KNIGHT.maxLvl, S.kLvl + 2);
      S.kXp = 0;
    }
    if (S.ranger) {
      S.rLvl = Math.min(RANGER.maxLvl, S.rLvl + 2);
      S.rXp = 0;
    }
    if (S.cleric) {
      S.cLvl = Math.min(CLERIC.maxLvl, S.cLvl + 2);
      S.cXp = 0;
    }
    knightReset();
  }
  if (S.festOffer.every(rareHas)) unlock('festall');
  checkAch();
  saveRun();
  renderFest();
}
function endFest() {
  S.fest = 2;
  saveRun();
  renderShop();
  show('pShop');
}
$('bFestGo').onclick = endFest;

// The keep's health hit zero: the Saint's Relic saves it once, otherwise the keep falls
function keepFalls() {
  if (S.rare && S.rare.relic === 1) {
    S.rare.relic = 2;
    S.hp = S.maxHp / 3;
    S.banner = { t: "The Saint's Relic shines", sub: 'By some miracle, the walls hold', life: 3.2 };
    AU.play('mend');
    S.flash = 0.6;
    return;
  }
  gameOver();
}

// Lanterns along the walls and fireworks over the keep while the festival goes on
function festUpdate(dt) {
  if (S.fest !== 1 || S.mode !== 'shop') return;
  S.fwT = (S.fwT || 0) - dt;
  if (S.fwT > 0) return;
  S.fwT = rand(0.5, 1.3);
  const x = rand(60, 460),
    y = rand(150, 320),
    col = ['#c9a86a', '#b06a5a', '#8fae95', '#9d95d0', '#d0c4a0'][Math.floor(rand(5))];
  for (let i = 0; i < 46; i++) {
    const a = rand(0, PI * 2),
      v = rand(70, 190);
    part(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.9, 1.7), rand(1.6, 2.6), col, 'fw', 70);
  }
  AU.play('thud', 0.25);
}
function drawFest(g) {
  if (S.fest !== 1 || S.mode !== 'shop') return;
  const wl = LV[S.lvl].wall,
    top = WTOP[S.lvl] - 30;
  // a string of lanterns from the keep down to a pole in the field
  const x0 = 30,
    x1 = wl + 120,
    y1 = GY - 70;
  g.strokeStyle = 'rgba(40,36,34,.8)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x0, top);
  g.quadraticCurveTo((x0 + x1) / 2, top + 60, x1, y1);
  g.stroke();
  g.fillStyle = '#3a2e26';
  g.fillRect(x1 - 2, y1, 4, GY - y1);
  for (let i = 1; i < 12; i++) {
    const t = i / 12,
      x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1,
      y = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * (top + 60) + t * t * y1 + 6,
      fl = 0.85 + Math.sin(T * 5 + i * 1.7) * 0.15,
      c = i % 3 ? '214,150,80' : '200,90,70',
      gr = g.createRadialGradient(x, y, 0, x, y, 18 * fl);
    gr.addColorStop(0, `rgba(${c},.32)`);
    gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr;
    g.fillRect(x - 20, y - 20, 40, 40);
    g.fillStyle = `rgba(${c},.9)`;
    g.beginPath();
    g.ellipse(x, y, 3.2, 4.4, 0, 0, 7);
    g.fill();
  }
}
