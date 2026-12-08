// Keep Defense: stats.js
// Lifetime stats, achievements and the achievement toasts.

// Lifetime stats on this computer, saved under keepdef.stats
const ST = Object.assign(
  {
    kills: 0,
    flung: 0,
    nights: 0,
    best: 0,
    games: 0,
    bosses: 0,
    gold: 0,
    spells: 0,
    doused: 0,
    rainN: 0, // nights survived in rain, fog and snow
    fogN: 0,
    snowN: 0,
    kKills: 0, // raiders slain by knights
    rKills: 0, // raiders slain by rangers
    bloodN: 0, // blood moon nights survived
    cHeal: 0, // health restored by clerics
  },
  store.get('stats', {}),
);
// Ids of unlocked achievements
const ACHS = new Set(store.get('ach', []));
const TOASTS = [];
function saveStats() {
  store.set('stats', ST);
}
function unlock(id) {
  if (ACHS.has(id)) return;
  const a = ACH.find(a => a[0] === id);
  if (!a) return;
  ACHS.add(id);
  store.set('ach', [...ACHS]);
  TOASTS.push({ t: a[1], life: 3.6 });
  AU.play('ach');
  saveStats();
}
function checkAch() {
  for (const a of ACH) if (a[3] && !ACHS.has(a[0]) && a[3]()) unlock(a[0]);
}
