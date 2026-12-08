// Keep Defense: tree.js
// The upgrade tree screen.

const TREE = [
  [
    0,
    [
      ['archer', 'Archers'],
      ['train', 'Archer training'],
      ['grip', 'Strong hands'],
      ['spikes', 'Spike pit'],
    ],
  ],
  [
    1,
    [
      ['meteor', 'Meteor'],
      ['mend', 'Mend Walls'],
      ['knight', 'Knight'],
    ],
  ],
  [
    2,
    [
      ['mage', 'Mage tower'],
      ['frost', 'Frost Fog'],
      ['kArms', "Knight's arms"],
      ['ranger', 'Ranger'],
    ],
  ],
  [
    3,
    [
      ['oil', 'Boiling oil'],
      ['kArmor', "Knight's armour"],
      ['rBow', "Ranger's bow"],
      ['cleric', 'Cleric'],
    ],
  ],
  [
    4,
    [
      ['cata', 'Catapult'],
      ['moat', 'Moat'],
      ['rQuiver', "Ranger's quiver"],
      ['cBless', 'Blessed oils'],
    ],
  ],
  [5, [['cHymn', 'Hymnal']]],
];
let treeBack = 'pShop';
function openTree(from) {
  treeBack = from;
  backTo = from;
  renderTree();
  show('pTree');
}
function renderTree() {
  const can = S.mode === 'shop',
    all = [
      ...items('keep'),
      ...items('def'),
      ...items('spell'),
      ...items('knight'),
      ...items('ranger'),
      ...items('cleric'),
    ],
    by = Object.fromEntries(all.map(i => [i.id, i]));
  const LVM = {
    archer: [S.archers, 6],
    train: [S.archLvl, 8],
    grip: [S.grip, 6],
    spikes: [S.spikes, 3],
    meteor: [S.meteor, 3],
    mend: [S.mend, 3],
    mage: [S.mage, 5],
    frost: [S.frost, 3],
    oil: [S.oil, 3],
    cata: [S.cata, 3],
    moat: [S.moat, 1],
    knight: [S.knight, 1],
    kArms: [S.kArms, 3],
    kArmor: [S.kArmor, 3],
    ranger: [S.ranger, 1],
    rBow: [S.rBow, 3],
    rQuiver: [S.rQuiver, 3],
    cleric: [S.cleric, 1],
    cBless: [S.cBless, 3],
    cHymn: [S.cHymn, 3],
  };
  const btn = (id, c) =>
    `<button data-tid="${id}" ${!can || S.gold < c ? 'disabled' : ''}>${c} gold</button>`;
  $('treeGold').textContent = S.gold + ' gold';
  $('treeSub').textContent = can
    ? 'Each keep stage unlocks the upgrades beneath it. Click a price to buy.'
    : 'You can buy upgrades here between nights, at camp.';
  $('tree').innerHTML = TREE.map(([si, ups]) => {
    const L = LV[si],
      own = si <= S.lvl,
      next = si === S.lvl + 1;
    const st = `<div class="tn stage${own ? ' own' : next ? ' next' : ' lock'}"><h4>${L.name}</h4><small>${L.hp} HP · ${si + 1} archer post${si ? 's' : ''}${L.tax ? ` · ${L.tax} tax` : ''}</small>${own ? '<span class="done">Built</span>' : next ? btn('keep', L.cost) : `<small style="margin-top:6px">${L.cost} gold</small>`}</div>`;
    return `<div class="tcol${ups.length ? '' : ' solo'}">${st}${ups
      .map(([id, nm]) => {
        const [lv, mx] = LVM[id],
          it = by[id],
          locked = si > S.lvl && !lv,
          max = lv >= mx;
        const pips = `<div class="pips">${Array.from({ length: mx }, (_, k) => `<i class="pip${k < lv ? ' on' : ''}"></i>`).join('')}</div>`;
        const act = max
          ? '<span class="done">Complete</span>'
          : locked
            ? `<small style="margin-top:6px">Needs ${L.name}</small>`
            : it && it.c != null
              ? btn(id, it.c)
              : `<small style="margin-top:6px">${id === 'archer' ? 'Raise the keep for a post' : (id === 'kArms' || id === 'kArmor') && !S.knight ? 'Hire a knight first' : (id === 'rBow' || id === 'rQuiver') && !S.ranger ? 'Hire a ranger first' : (id === 'cBless' || id === 'cHymn') && !S.cleric ? 'Hire a cleric first' : 'Not available yet'}</small>`;
        return `<div class="tn${locked ? ' lock' : max ? ' own' : ''}"><h4>${nm}</h4>${pips}${act}</div>`;
      })
      .join('')}</div>`;
  }).join('');
  $('tree')
    .querySelectorAll('[data-tid]')
    .forEach(
      b =>
        (b.onclick = () => {
          buy(b.dataset.tid);
          renderTree();
        }),
    );
}
