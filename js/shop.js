// Keep Defense: shop.js
// The camp shop between nights: what is for sale, the shop panel and buying.

function items(tab = S.shopTab) {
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
  if (tab === 'knight') {
    const st = kStats(),
      up = (id, name, lv, costs, desc) => ({
        id,
        h: `${name} · level ${lv} / 3`,
        p: S.knight ? desc : 'Hire a knight first. ' + desc,
        c: S.knight && lv < 3 ? costs[lv] : null,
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
      up('kArms', "Knight's arms", S.kArms, KNIGHT.arms, 'A keener blade: 30% more damage per level.'),
      up('kArmor', "Knight's armour", S.kArmor, KNIGHT.armor, 'Heavier plate: 30% more health per level.'),
      {
        id: 'kabout',
        h: 'How a knight fights',
        p: 'Grows stronger from every kill: holds 3 raiders at once from level 4 and 4 from level 8, and cleaves through crowds from level 5. Catches breath between fights. Gets back up 18 s after falling, sooner if you cast Mend Walls.',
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
    tab = (id, l) => `<button class="tab${S.shopTab === id ? ' on' : ''}" data-tab="${id}">${l}</button>`;
  el.innerHTML = `<h2>Night ${S.night} survived</h2><p class="sub">The raiders fall back to the hills. You earn ${S.lastBonus} gold for holding${S.lastTax ? ` (${S.lastTax} of it town tax)` : ''}. ${S.kills} slain so far · ${DIFF[S.diff].name} · progress saved.</p>
 <div class="tabs">${tab('keep', 'Keep & Garrison')}${tab('def', 'Defences')}${tab('spell', 'Spells')}${tab('knight', 'Knight')}</div>
 <div class="grid">${items()
   .map(
     it =>
       `<div class="card"><h3>${it.h}</h3><p>${it.p}</p>${it.c == null ? '' : `<button data-id="${it.id}" ${S.gold < it.c ? 'disabled' : ''}>${it.lbl ? it.lbl + ' · ' : ''}${it.c} gold</button>`}</div>`,
   )
   .join('')}</div>
 <div class="row"><span class="gold">${S.gold} gold</span><span style="display:flex;gap:10px"><button class="ghost" id="bShopQuit">Main Menu</button><button class="ghost" id="bShopTree">Upgrade Tree</button><button class="ghost" id="bShopSet">Settings</button><button class="big" id="bNext">Face Night ${S.night + 1}</button></span></div>`;
  el.querySelectorAll('[data-id]').forEach(b => (b.onclick = () => buy(b.dataset.id)));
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
  const it = [...items('keep'), ...items('def'), ...items('spell'), ...items('knight')].find(
    i => i.id === id,
  );
  if (!it || it.c == null || S.gold < it.c) return;
  S.gold -= it.c;
  AU.play('buy');
  if (id === 'keep') {
    S.lvl++;
    S.maxHp = LV[S.lvl].hp;
    S.hp = S.maxHp;
    castleC = drawCastle();
    buildDef();
    AU.play('build');
    S.shake = 5;
    for (let i = 0; i < 40; i++) dust(rand(20, LV[S.lvl].wall), GY - rand(0, 160), 1);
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
