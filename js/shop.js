// Keep Defense: shop.js
// The camp shop between nights: what is for sale, the shop panel and buying.

// The pedlar's deal (S.deal): 30% off one thing in the shop, once (S.dealSold once it is bought)
const DEAL_OFF = 0.3,
  SHOP_TABS = ['keep', 'def', 'spell', 'knight', 'ranger', 'cleric'];
function items(tab = S.shopTab) {
  const l = itemsRaw(tab);
  for (const it of l)
    if (it.id === S.deal && !S.dealSold && it.c != null && !it.opts) {
      it.was = it.c;
      it.c = Math.round(it.c * (1 - DEAL_OFF));
    }
  return l;
}
// After a night (not the festival's), a pedlar may stop at the gate: from night 3, three nights in ten
function rollDeal() {
  S.deal = null;
  S.dealSold = 0;
  if (S.night < 3 || rand() > 0.3) return;
  const can = SHOP_TABS.flatMap(itemsRaw).filter(
    it => it.c != null && !it.opts && it.id !== 'keep' && it.id !== 'repair',
  );
  if (can.length) S.deal = can[Math.floor(rand(can.length))].id;
}
const dealItem = () =>
  S.deal && !S.dealSold ? SHOP_TABS.flatMap(items).find(it => it.id === S.deal && it.was) : null;
const dealTab = () => SHOP_TABS.find(t => dealItem() && items(t).some(it => it.id === S.deal && it.was));

function itemsRaw(tab) {
  const N = LV[S.lvl + 1],
    slots = ARCH[S.lvl].length,
    miss = Math.ceil(S.maxHp - S.hp),
    rep = Math.min(miss, S.gold * 2);
  if (tab === 'spell') {
    const sp = (id, desc) =>
      S.lvl < SP[id].req && !S[id]
        ? { id, h: 'Learn ' + SP[id].name, p: `Needs a ${LV[SP[id].req].name}. ` + desc, c: null }
        : {
            id,
            h: S[id] ? `${SP[id].name} · level ${S[id]} / 3` : 'Learn ' + SP[id].name,
            p: desc + ` Recharges in ${Math.round(S[id] ? spellCd(id) : SP[id].cd)} s.`,
            c: S[id] < 3 ? SP[id].cost[S[id]] : null,
          };
    return [
      sp(
        'meteor',
        `Press 1, then click the field. A falling star crushes everything where it lands for ${metDmg(Math.max(1, S.meteor))} damage.`,
      ),
      sp(
        'frost',
        `Press 2. A freezing fog locks every raider in place for ${frostDur(Math.max(1, S.frost)).toFixed(1)} s.`,
      ),
      sp(
        'mend',
        `Press 3. Restores ${Math.round((0.15 + 0.07 * Math.max(1, S.mend)) * 100)}% of the keep's health at once.`,
      ),
      {
        id: 'info',
        h: 'Your spells',
        p: 'Spells recharge during the night and sit in the bar at the bottom left. Click a spell or press its number. Each level hits harder and recharges faster.',
        c: null,
      },
    ];
  }
  if (tab === 'cleric') {
    const st = cStats(),
      up = (id, name, lv, costs, req, desc) => ({
        id,
        h: `${name} · level ${lv} / 3`,
        p: !S.cleric
          ? 'Hire a cleric first. ' + desc
          : S.lvl < req
            ? `Needs a ${LV[req].name}. ` + desc
            : desc,
        c: S.cleric && S.lvl >= req && lv < 3 ? costs[lv] : null,
      });
    return [
      S.cleric
        ? {
            id: 'cinfo',
            h: `${S.cName} · level ${S.cLvl}`,
            p: `Prays every ${st.rate.toFixed(1)} s: heals the knight ${Math.round(st.knight * 100)}% or mends the walls ${(st.walls * 100).toFixed(1)}%. ${S.cLvl < CLERIC.maxLvl ? `${S.cXp} / ${kNeed(S.cLvl)} experience to the next level.` : 'At the height of their power.'}`,
            c: null,
          }
        : {
            id: 'cleric',
            h: 'Hire a cleric',
            p:
              S.lvl < CLERIC.req
                ? `Needs a ${LV[CLERIC.req].name}. A cleric who prays for your knight and your walls through the night.`
                : 'A cleric prays through the night: gets a fallen knight back up sooner, heals a hurt one, and mends the walls a little.',
            c: S.lvl < CLERIC.req ? null : CLERIC.hire,
          },
      up('cBless', 'Blessed oils', S.cBless, CLERIC.bless, 4, 'Prayers heal 30% more per level.'),
      up('cHymn', 'Hymnal', S.cHymn, CLERIC.hymn, 5, 'Prays 12% sooner per level.'),
      cPerkDue()
        ? (([L, a, b]) => ({
            id: 'cperk',
            h: `Choose a perk · level ${L}`,
            p: `<b>${a[1]}:</b> ${a[2]}<br><b>${b[1]}:</b> ${b[2]}`,
            c: null,
            opts: [a, b],
          }))(cPerkDue())
        : {
            id: 'cabout',
            h: S.cPerks.length ? 'Perks' : 'How a cleric helps',
            p: S.cPerks.length
              ? S.cPerks.map(perkName).join(', ') +
                '.' +
                (S.cPerks.length < 3 ? ` Another perk at level ${CPERKS[S.cPerks.length][0]}.` : '')
              : 'Safe behind the walls. Each prayer goes where it is needed most: a fallen knight first, then a hurt knight, then the walls. Grows stronger with every prayer that helps, and picks a perk at levels 3, 6 and 9.',
            c: null,
          },
    ];
  }
  if (tab === 'ranger') {
    const st = rStats(),
      up = (id, name, lv, costs, req, desc) => ({
        id,
        h: `${name} · level ${lv} / 3`,
        p: !S.ranger
          ? 'Hire a ranger first. ' + desc
          : S.lvl < req
            ? `Needs a ${LV[req].name}. ` + desc
            : desc,
        c: S.ranger && S.lvl >= req && lv < 3 ? costs[lv] : null,
      });
    return [
      S.ranger
        ? {
            id: 'rinfo',
            h: `${S.rName} · level ${S.rLvl}`,
            p: `${Math.round(st.dmg)} damage an arrow, a shot every ${st.rate.toFixed(1)} s${st.pierce > 1 ? ', piercing' : ''}${st.volley ? ', volleys' : ''}. ${S.rLvl < RANGER.maxLvl ? `${Math.floor(S.rXp)} / ${kNeed(S.rLvl)} experience to the next level.` : 'At the height of their power.'}`,
            c: null,
          }
        : {
            id: 'ranger',
            h: 'Hire a ranger',
            p:
              S.lvl < RANGER.req
                ? `Needs a ${LV[RANGER.req].name}. A keen-eyed ranger who shoots the most dangerous raiders first.`
                : 'A keen-eyed ranger takes the wall and shoots the most dangerous raiders first: sappers with kegs, climbers and enemy archers.',
            c: S.lvl < RANGER.req ? null : RANGER.hire,
          },
      up('rBow', "Ranger's bow", S.rBow, RANGER.bow, 3, 'A heavier war bow: 30% more damage per level.'),
      up(
        'rQuiver',
        "Ranger's quiver",
        S.rQuiver,
        RANGER.quiver,
        4,
        'A deeper quiver: draws 12% quicker per level.',
      ),
      rPerkDue()
        ? (([L, a, b]) => ({
            id: 'rperk',
            h: `Choose a perk · level ${L}`,
            p: `<b>${a[1]}:</b> ${a[2]}<br><b>${b[1]}:</b> ${b[2]}`,
            c: null,
            opts: [a, b],
          }))(rPerkDue())
        : {
            id: 'rabout',
            h: S.rPerks.length ? 'Perks' : 'How a ranger fights',
            p: S.rPerks.length
              ? S.rPerks.map(perkName).join(', ') +
                '.' +
                (S.rPerks.length < 3 ? ` Another perk at level ${RPERKS[S.rPerks.length][0]}.` : '')
              : 'Safe up on the wall. Their arrows find the gaps in shields. Grows stronger from every kill: arrows pierce a second raider from level 5, and every third shot is a volley from level 8. Picks a perk at levels 3, 6 and 9.',
            c: null,
          },
    ];
  }
  if (tab === 'knight') {
    const st = kStats(),
      up = (id, name, lv, costs, req, desc) => ({
        id,
        h: `${name} · level ${lv} / 3`,
        p: !S.knight
          ? 'Hire a knight first. ' + desc
          : S.lvl < req
            ? `Needs a ${LV[req].name}. ` + desc
            : desc,
        c: S.knight && S.lvl >= req && lv < 3 ? costs[lv] : null,
      });
    return [
      S.knight
        ? {
            id: 'kinfo',
            h: `${S.kName} · level ${S.kLvl}`,
            p: `${st.max} HP, ${Math.round(st.dmg)} damage a swing${st.cleave ? ', cleaving' : ''}. ${S.kLvl < KNIGHT.maxLvl ? `${S.kXp} / ${kNeed(S.kLvl)} experience to the next level.` : 'At the height of their power.'} Fully rested at the start of every night.`,
            c: null,
          }
        : {
            id: 'knight',
            h: 'Hire a knight',
            p:
              S.lvl < KNIGHT.req
                ? `Needs a ${LV[KNIGHT.req].name}. A sworn knight who guards your gate and fights the raiders who reach it.`
                : 'A sworn knight guards your gate, holding off two raiders at a time so they cannot strike the wall, and cutting down any who come close.',
            c: S.lvl < KNIGHT.req ? null : KNIGHT.hire,
          },
      up('kArms', "Knight's arms", S.kArms, KNIGHT.arms, 2, 'A keener blade: 30% more damage per level.'),
      up('kArmor', "Knight's armour", S.kArmor, KNIGHT.armor, 3, 'Heavier plate: 30% more health per level.'),
      kPerkDue()
        ? (([L, a, b]) => ({
            id: 'kperk',
            h: `Choose a perk · level ${L}`,
            p: `<b>${a[1]}:</b> ${a[2]}<br><b>${b[1]}:</b> ${b[2]}`,
            c: null,
            opts: [a, b],
          }))(kPerkDue())
        : {
            id: 'kabout',
            h: S.kPerks.length ? 'Perks' : 'How a knight fights',
            p: S.kPerks.length
              ? S.kPerks.map(perkName).join(', ') +
                '.' +
                (S.kPerks.length < 3 ? ` Another perk at level ${KPERKS[S.kPerks.length][0]}.` : '')
              : 'Grows stronger from every fight: holds 3 raiders at once from level 3 and 4 from level 7, and cleaves through crowds from level 5. When the gate is quiet, rides out to cut down enemy archers. Picks a perk at levels 3, 6 and 9. Gets back up 18 s after falling, sooner if you cast Mend Walls.',
            c: null,
          },
    ];
  }
  if (tab === 'def')
    return [
      {
        id: 'spikes',
        h: 'Spike pit',
        p: `Level ${S.spikes} / 3. Sharpened stakes before the walls hurt and slow raiders. Fling raiders onto them for extra damage.`,
        c: S.spikes < 3 ? 120 + 100 * S.spikes : null,
      },
      {
        id: 'oil',
        h: 'Boiling oil',
        p:
          S.lvl < 3
            ? 'Needs a Walled Keep. A cauldron that scalds every raider at the foot of the wall.'
            : `Level ${S.oil} / 3. Scalds every raider at the foot of the wall, including climbers on their ladders.`,
        c: S.lvl < 3 || S.oil >= 3 ? null : 200 + 100 * S.oil,
      },
      {
        id: 'cata',
        h: 'Catapult',
        p:
          S.lvl < 4
            ? 'Needs a Castle. Hurls boulders into the thickest crowd of raiders.'
            : `Level ${S.cata} / 3. Boulders crush and scatter the thickest crowd.`,
        c: S.lvl < 4 || S.cata >= 3 ? null : 300 + 150 * S.cata,
      },
      {
        id: 'moat',
        h: 'Moat',
        p:
          S.lvl < 4
            ? 'Needs a Castle. A dark ditch of water before the walls.'
            : S.moat
              ? 'Dug and flooded. Raiders wade slowly and strike weakly, and thrown ones splash down hard.'
              : 'Raiders wade slowly and strike weakly in the water. Thrown raiders splash down hard.',
        c: S.lvl < 4 || S.moat ? null : 350,
      },
    ];
  return [
    {
      id: 'keep',
      h: N ? 'Raise the ' + N.name : 'Castle Town complete',
      p: N
        ? `Max HP ${N.hp}, one more archer post, ${Math.round(N.armor * 100)}% tougher walls and ${N.tax} gold tax each night.`
        : 'Your keep can grow no further. Long may it stand.',
      c: N ? N.cost : null,
    },
    {
      id: 'repair',
      h: 'Repair the walls',
      p: miss > 0 ? `${miss} HP of damage. Masons charge 1 gold per 2 HP.` : 'The walls stand whole.',
      c: miss > 0 ? Math.max(1, Math.ceil(rep / 2)) : null,
      lbl: miss > 0 ? (rep < miss ? `Mend ${rep} HP` : 'Mend all') : null,
    },
    {
      id: 'archer',
      h: 'Hire an archer',
      p:
        `Posts filled ${S.archers} / ${slots}. Archers shoot the nearest raider and swat bats.` +
        (S.archers >= slots && N ? ' Raise the keep for more posts.' : ''),
      c: S.archers < slots ? 50 + 40 * S.archers : null,
    },
    {
      id: 'train',
      h: 'Archer training',
      p: `Level ${S.archLvl} / 8. Sharper arrows and a quicker draw.`,
      c: S.archLvl < 8 ? 80 + 70 * S.archLvl : null,
    },
    {
      id: 'grip',
      h: 'Strong hands',
      p: `Level ${S.grip} / 6. Your throws hit 25% harder per level.`,
      c: S.grip < 6 ? 60 + 55 * S.grip : null,
    },
    {
      id: 'mage',
      h: S.mage ? 'Empower the mage' : 'Build a mage tower',
      p:
        S.lvl < 2 && !S.mage
          ? 'Needs a Stone Keep first. A mage calls pale lightning onto the strongest raider.'
          : S.mage
            ? `Level ${S.mage} / 5. Stronger bolts that chain further and strike sooner.`
            : 'A mage calls pale lightning onto the strongest raider, chaining to those nearby.',
      c: (S.lvl < 2 && !S.mage) || S.mage >= 5 ? null : S.mage ? 200 + 160 * S.mage : 260,
    },
  ];
}
function renderShop() {
  const el = $('pShop'),
    dt = dealTab(),
    tab = (id, l) =>
      `<button class="tab${S.shopTab === id ? ' on' : ''}" data-tab="${id}">${l}${dt === id ? ' <span class="dealtag">deal</span>' : ''}</button>`,
    deal = dealItem();
  el.innerHTML = `<h2>Night ${S.night} survived</h2><p class="sub">The raiders fall back to the hills. You earn ${S.lastBonus} gold for holding${S.lastTax ? ` (${S.lastTax} of it town tax)` : ''}. ${S.kills} slain so far · ${DIFF[S.diff].name} · progress saved.</p>${deal ? `<p class="sub pedlar">A pedlar has pulled up at your gate: <b>${deal.h}</b> for ${deal.c} gold instead of ${deal.was}, while the cart is here.</p>` : ''}
 <div class="tabs">${tab('keep', 'Keep & Garrison')}${tab('def', 'Defences')}${tab('spell', 'Spells')}${tab('knight', 'Knight' + (kPerkDue() ? ' ★' : ''))}${tab('ranger', 'Ranger' + (rPerkDue() ? ' ★' : ''))}${tab('cleric', 'Cleric' + (cPerkDue() ? ' ★' : ''))}</div>
 <div class="grid">${items()
   .map(
     it =>
       `<div class="card${it.was ? ' deal' : ''}"><h3>${it.h}</h3>${it.was ? `<span class="dealtag">Pedlar's deal · was ${it.was}</span>` : ''}<p>${it.p}</p>${it.opts ? `<span class="opts">${it.opts.map(o => `<button data-perk="${o[0]}">${o[1]}</button>`).join('')}</span>` : it.c == null ? '' : `<button data-id="${it.id}" ${S.gold < it.c ? 'disabled' : ''}>${it.lbl ? it.lbl + ' · ' : ''}${it.c} gold</button>`}</div>`,
   )
   .join('')}</div>
 <div class="row"><span class="gold">${S.gold} gold</span><span style="display:flex;gap:10px"><button class="ghost" id="bShopQuit">Main Menu</button><button class="ghost" id="bShopTree">Upgrade Tree</button><button class="ghost" id="bShopSet">Settings</button><button class="big" id="bNext">Face Night ${S.night + 1}</button></span></div>`;
  el.querySelectorAll('[data-id]').forEach(b => (b.onclick = () => buy(b.dataset.id)));
  el.querySelectorAll('[data-perk]').forEach(
    b =>
      (b.onclick = () => {
        choosePerk(b.dataset.perk);
        renderShop();
      }),
  );
  el.querySelectorAll('[data-tab]').forEach(
    b =>
      (b.onclick = () => {
        S.shopTab = b.dataset.tab;
        renderShop();
      }),
  );
  $('bNext').onclick = startNight;
  $('bShopSet').onclick = () => {
    backTo = 'pShop';
    show('pSet');
  };
  $('bShopQuit').onclick = toMenu;
  $('bShopTree').onclick = () => openTree('pShop');
}
function buy(id) {
  const it = [
    ...items('keep'),
    ...items('def'),
    ...items('spell'),
    ...items('knight'),
    ...items('ranger'),
    ...items('cleric'),
  ].find(i => i.id === id);
  if (!it || it.c == null || S.gold < it.c) return;
  S.gold -= it.c;
  if (it.was) S.dealSold = 1; // the pedlar's deal is for one purchase
  AU.play('buy');
  if (id === 'keep') {
    const oldC = castleC,
      oldF = castleF;
    S.lvl++;
    S.maxHp = hpFor(S.lvl);
    S.hp = S.maxHp;
    castleC = drawCastle();
    startBuild(oldC, oldF); // scaffolding, dust and hammering (yard.js)
    buildDef();
    rangerReset(); // the ranger moves up to the new wall
    clericReset();
    S.banner = {
      t: 'The ' + LV[S.lvl].name + ' rises',
      sub: 'Your people build through the night',
      life: 2.6,
    };
  }
  if (id === 'repair') {
    S.hp = Math.min(S.maxHp, S.hp + it.c * 2);
  }
  if (id === 'archer') {
    S.archers++;
    buildDef();
  }
  if (id === 'train') S.archLvl++;
  if (id === 'grip') S.grip++;
  if (id === 'mage') {
    S.mage++;
    if (S.mage === 1) {
      castleC = drawCastle();
      AU.play('build');
    }
  }
  if (id === 'spikes') {
    S.spikes++;
    castleC = drawCastle();
  }
  if (id === 'oil') S.oil++;
  if (id === 'cata') S.cata++;
  if (id === 'moat') {
    S.moat = 1;
    castleC = drawCastle();
    AU.play('splash');
  }
  if (SP[id]) S[id]++;
  if (id === 'knight') {
    S.knight = 1;
    S.kName = KNIGHT.names[Math.floor(rand(KNIGHT.names.length))];
    knightReset();
    AU.play('horn');
    S.banner = { t: S.kName, sub: 'swears to guard your gate', life: 2.6 };
  }
  if (id === 'ranger') {
    S.ranger = 1;
    S.rName = RANGER.names[Math.floor(rand(RANGER.names.length))];
    rangerReset();
    AU.play('horn');
    S.banner = { t: S.rName, sub: 'the ranger takes the wall', life: 2.6 };
  }
  if (id === 'cleric') {
    S.cleric = 1;
    S.cName = CLERIC.names[Math.floor(rand(CLERIC.names.length))];
    clericReset();
    AU.play('mend');
    S.banner = { t: S.cName, sub: 'comes to pray for your keep', life: 2.6 };
  }
  if (id === 'cBless') S.cBless++;
  if (id === 'cHymn') S.cHymn++;
  if (id === 'rBow') S.rBow++;
  if (id === 'rQuiver') S.rQuiver++;
  if (id === 'kArms') S.kArms++;
  if (id === 'kArmor') {
    S.kArmor++;
    knightReset();
  }
  checkAch();
  saveRun();
  renderShop();
  if (!$('pTree').classList.contains('hidden')) renderTree();
}
