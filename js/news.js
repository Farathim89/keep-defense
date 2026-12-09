// Keep Defense: news.js
// The "what's new" note: after an update, the first start shows what changed since the version this
// player last saw. New players don't see it. Clicking the version on the main menu shows it again.
// Add an entry at the top for every release (and raise VERSION in core.js to match).

const NEWS = [
  {
    v: '1.5.9',
    items: [
      'Seasons across the siege: the 30 nights run from late summer through autumn and the first frosts into deep winter. The trees leaf, turn and go bare, leaves drift down in autumn, fireflies keep to the warm nights, and frost and then snow settle on the hills, the pines and every battlement of your keep.',
      'Snow comes more often as winter draws in, and rain less. In Endless the year turns on, six nights a season, starting with spring.',
      'The season is shown under the night in the HUD, and the night banner says when it turns.',
    ],
  },
  {
    v: '1.5.8',
    items: [
      "The harvest festival's travelling merchant now comes with the covered cart, hung with bunting, the rare wares laid out on a trestle table.",
      'Camp life you can hear: villagers murmur round the yard, doors slam as they hide from the horde, a rooster crows at dawn and the village cheers, and the pedlar rings a hand bell while the cart is at your gate.',
      "Fix: the knight's whetstone no longer throws sparks in the yard during a battle.",
    ],
  },
  {
    v: '1.5.7',
    items: [
      'Villagers react to the siege: they run inside when the first raiders come into sight, and come back out cheering at dawn.',
      "A pedlar's cart now and then: from night 3, about three nights in ten, a pedlar pulls up at your gate with 30% off one thing in the shop, for one purchase.",
      "Smoother difficulty: the Siege Ram, giants, blood moons and the Necromancer no longer spike far above the nights around them. Bosses and giants get less of Hard mode's extra health and damage.",
    ],
  },
  {
    v: '1.5.6',
    items: [
      'Dawn after every night: the sky warms behind the keep, the horde trudges off over the hills, your garrison cheers on the walls and the gold for holding the keep is counted into your purse. Click to skip straight to camp.',
      "Hero gear shows: the knight's arms lengthen and gild the sword; the knight's armour adds a pauldron, a shield in your colours and gold trim. The ranger's bow grows bigger and darker with gilded tips, the quiver fills up, and the cleric's blessed oils brighten the orb and trim the robe while the hymnal appears in hand.",
    ],
  },
  {
    v: '1.5.5',
    items: [
      'Life at camp: between nights your garrison gathers round a fire in the yard. Archers warm their hands while one keeps watch, the knight sharpens a sword, the cleric blesses the fire and villagers stroll about, more of them as the keep grows.',
      'Raising the keep is a sight now: scaffolding goes up, workers hammer away, the new keep rises behind it in a cloud of dust and the scaffolding comes down.',
      'Upgrades show on the keep: archer training gives your archers quivers, iron hats, tabards and feathers, and flies a pennant for every two levels; boiling oil gets a brazier and steams; the catapult gets a pile of boulders; the mage tower glows brighter with every level.',
    ],
  },
  {
    v: '1.5.4',
    items: [
      'The first camp is a real camp now: a fenced yard with a crackling camp fire, and your archer keeps watch from a lookout step behind a stake fence.',
      'The Cabin and the Stone Keep get a proper palisade, with the archers (and the ranger) on a walkway behind it.',
      'Archers, the mage, the ranger and the cleric now stand behind the battlements instead of on top of them.',
      'Tidier posts on every keep: nobody overlaps anymore. The cleric prays from the low wall of the Walled Keep, and from the street inside the Castle.',
    ],
  },
  {
    v: '1.5.3',
    items: [
      'Hero balance pass, tested over hundreds of simulated 30-night sieges: each hero now saves your walls about as much as the others.',
      'The knight rides out to cut down enemy archers when the gate is quiet, learns from every blow that lands (not only kills), hits harder, has more health and costs 200 gold (was 220). Holds a third raider from level 3 and a fourth from level 7.',
      'Knight perks: Shield Wall also holds one more raider; Unbreakable gets the knight up at full health.',
      'Ranger: more experience from kills. Eagle Eye now adds 15% to every arrow and 80% against bosses and giants; Pinning Shot holds raiders for 1.5 s.',
      'Cleric: Smite strikes almost twice as hard; Grace heals 30% more (was 40%) and wall mending is a little gentler.',
    ],
  },
  {
    v: '1.5.2',
    items: [
      "Hero cards in the top right during a night: each hero shows a portrait, their level, a bar (the knight's health, the ranger's draw, the cleric's next prayer) and a star when a perk is waiting at camp.",
      'Downloads now live on the GitHub Releases page, with a fresh zip for every version.',
    ],
  },
  {
    v: '1.5.1',
    items: [
      'A third game speed: the Speed button (or F) now steps through ×1, ×2 and ×3.',
      'The speed button now shows ×1 again when you start or load a run.',
    ],
  },
  {
    v: '1.5.0',
    items: [
      'A hero cleric. Hire one at camp from the Walled Keep on: the cleric prays through the night, getting a fallen knight back up sooner, healing a hurt one and mending your walls.',
      'Cleric perks at levels 3, 6 and 9, like Smite or Rise Again, and Blessed oils and a Hymnal to buy.',
      'Name your sieges: type a name when you start a new game, or rename a slot on the Save Slots screen.',
      'Three new achievements.',
    ],
  },
  {
    v: '1.4.0',
    items: [
      'The harvest festival. Once a run, after night 14, the town feasts instead of fighting: the walls are mended, fireworks light the sky, and a travelling merchant sells rare wares.',
      'Ranger perks. At levels 3, 6 and 9 your ranger earns a perk, like Fire Arrows or Pinning Shot. Pick it at camp in the Ranger tab.',
      'Three save slots: keep up to three sieges going at once. New Game asks which slot to use, and Save Slots on the main menu lets you continue or delete each one. Your current run is in slot 1.',
      'An Ambience volume slider in Settings for rain, wind, thunder, crickets and torches.',
      'Three new achievements.',
    ],
  },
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
    played = store.get('best', 0) || slotRun(1) || ST.games; // played before this note existed
  store.set('seen', VERSION);
  if (seen) {
    if (cmpVer(VERSION, seen) > 0) showNews(seen);
  } else if (played && NEWS.length > 1) showNews(NEWS[1].v); // just the latest release
}
