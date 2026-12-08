// Keep Defense: news.js
// The "what's new" note: after an update, the first start shows what changed since the version this
// player last saw. New players don't see it. Clicking the version on the main menu shows it again.
// Add an entry at the top for every release (and raise VERSION in core.js to match).

const NEWS = [
  {
    v: '1.3.0',
    items: [
      'A hero ranger. Hire one at camp from the Stone Keep on: the ranger shoots sappers, climbers and enemy archers first, and their arrows find the gaps in shields.',
      'Knight perks. At levels 3, 6 and 9 your knight earns a perk; pick one of two at camp in the Knight tab.',
      'Blood moon nights. Now and then the moon turns red: the horde swells by more than half, and every raider is worth double gold.',
      'A brighter picture, and rain that sounds like rain (and is quieter).',
      'Five new achievements and two new looks: Ranger Green banners and the Ember Dusk sky.',
    ],
  },
  {
    v: '1.2.0',
    items: [
      'A hero knight. Hire one at camp in the new Knight tab: the knight guards your gate, fights the raiders who reach it, grows stronger with every kill and gets back up after falling.',
      "Knight's arms and Knight's armour in the shop and the Upgrade Tree.",
      'Seven new achievements for weather nights and knightly deeds.',
      'Two new looks to unlock: the Winter Moon sky and Rimefrost stone.',
      'This note, so you always know what changed.',
    ],
  },
  {
    v: '1.1.0',
    items: [
      'Weather nights: rain with lightning, fog and snow, each with its own twist.',
      'Real-sounding instruments and a stone-hall echo for the music.',
      'A painted night landscape, textured stone and wood, and more torches.',
      'A brightness slider in Settings.',
    ],
  },
];

// -1, 0 or 1, comparing versions like '1.10.2' and '1.9'
function cmpVer(a, b) {
  const x = String(a).split('.').map(Number),
    y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

// Fills the note with every release newer than `since` (all of them if since is null) and shows it.
function showNews(since) {
  const list = NEWS.filter(n => !since || cmpVer(n.v, since) > 0).slice(0, 3);
  if (!list.length) return false;
  $('newsBody').innerHTML = list
    .map(n => `<h3>Version ${n.v}</h3><ul>${n.items.map(i => `<li>${i}</li>`).join('')}</ul>`)
    .join('');
  backTo = 'pMenu';
  show('pNews');
  return true;
}

// At start-up: show the note once after an update, then remember this version.
function checkNews() {
  const seen = store.get('seen', null),
    played = store.get('best', 0) || store.get('run', null) || ST.games; // played before this note existed
  store.set('seen', VERSION);
  if (seen) {
    if (cmpVer(VERSION, seen) > 0) showNews(seen);
  } else if (played && NEWS.length > 1) showNews(NEWS[1].v); // just the latest release
}
