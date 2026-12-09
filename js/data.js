// Keep Defense: data.js
// Game data: keep stages, layout spots, raider types, bosses, wave mix, spells, achievements, looks and difficulty settings.

// Keep stages, in build order. wall = x of the wall the raiders attack; armor = share of damage blocked; tax = gold per night
const LV = [
  { name: 'Hut', hp: 150, wall: 185, cost: 0, armor: 0, tax: 0 },
  { name: 'Cabin & Palisade', hp: 260, wall: 242, cost: 100, armor: 0.05, tax: 5 },
  { name: 'Stone Keep', hp: 420, wall: 262, cost: 250, armor: 0.1, tax: 12 },
  { name: 'Walled Keep', hp: 650, wall: 292, cost: 450, armor: 0.15, tax: 20 },
  { name: 'Castle', hp: 950, wall: 345, cost: 700, armor: 0.2, tax: 32 },
  { name: 'Castle Town', hp: 1400, wall: 430, cost: 1000, armor: 0.25, tax: 50 },
];
// Archer posts shared by the Castle and Castle Town stages
const A4 = [
  [115, 360],
  [180, 360],
  [214, 480],
  [245, 480],
  [276, 480],
];
// Archer post positions [x, y] for each keep stage (the number of posts is the archer limit)
const ARCH = [
  [[168, 568]],
  [
    [206, 532],
    [228, 532],
  ],
  [
    [102, 420],
    [166, 420],
    [212, 532],
  ],
  [
    [95, 400],
    [165, 400],
    [240, 500],
    [262, 500],
  ],
  A4,
  [...A4, [390, 410]],
];
// The camp fire in the yard of the first two stages (x; the flames are live, see drawCampfire)
const CAMPFIRE = [16, 30, null, null, null, null];
// Chimney smoke spots per stage
const CHIM = [
  [
    [100, 492],
    [16, 582],
  ],
  [
    [142, 446],
    [30, 582],
  ],
  [[60, 492]],
  [[48, 504]],
  [
    [33, 496],
    [79, 506],
  ],
  [
    [33, 469],
    [79, 479],
  ],
];
// Torch positions per stage (also sets how much torch crackle you hear).
// [x, y] is a wall torch; [x, y, pole] is a torch on a post standing on the ground.
const TORCH = [
  [
    [84, 572],
    [118, 572],
  ],
  [
    [88, 560],
    [126, 560],
    [173, 532],
  ],
  [
    [110, 538],
    [158, 538],
    [200, 528],
    [30, 572, 28],
  ],
  [
    [106, 538],
    [154, 538],
    [208, 552],
    [262, 516],
    [48, 562],
  ],
  [
    [124, 532],
    [164, 532],
    [220, 516],
    [270, 516],
    [302, 490],
    [36, 556],
    [82, 566],
  ],
  [
    [124, 532],
    [164, 532],
    [220, 516],
    [270, 516],
    [302, 490],
    [356, 492],
    [236, 478],
    [36, 530],
    [82, 541],
  ],
];
// Torch posts around the horde's war camp, on the hill behind the field
const CAMPT = [1090, 1145, 1212, 1265];
// Banner pole positions per stage
const BAN = [
  [],
  [],
  [[134, 420]],
  [[186, 400]],
  [[148, 360]],
  [
    [148, 360],
    [422, 410],
  ],
];
// Where the mage stands on the mage tower
const MAGE = [38, 350];
// Raider types. hp and dmg grow each night (see spawn in logic.js); spd in px/s; rate = seconds between attacks;
// size scales the figure; mass >= 50 means it cannot be picked up; boss = name shown on the boss bar
const TYPES = {
  grunt: { hp: 20, spd: 38, dmg: 1.6, rate: 1.2, gold: 5, size: 1, wpn: 'sword', col: '#8790a3', mass: 1 },
  runner: {
    hp: 12,
    spd: 82,
    dmg: 0.9,
    rate: 0.7,
    gold: 6,
    size: 0.86,
    wpn: 'dagger',
    col: '#98a1b1',
    mass: 0.8,
  },
  archer: { hp: 16, spd: 34, dmg: 3, rate: 2.8, gold: 8, size: 1, wpn: 'bow', col: '#7d889d', mass: 1 },
  brute: { hp: 70, spd: 24, dmg: 6, rate: 1.7, gold: 15, size: 1.35, wpn: 'club', col: '#6c778c', mass: 2.2 },
  giant: { hp: 380, spd: 14, dmg: 12, rate: 2.4, gold: 80, size: 2.4, wpn: 'club', col: '#5d6880', mass: 99 },
  shield: {
    hp: 30,
    spd: 30,
    dmg: 2,
    rate: 1.3,
    gold: 10,
    size: 1.05,
    wpn: 'sword',
    col: '#7f889a',
    mass: 1.3,
  },
  climber: {
    hp: 18,
    spd: 46,
    dmg: 14,
    rate: 1,
    gold: 9,
    size: 0.95,
    wpn: 'dagger',
    col: '#8f98a8',
    mass: 0.9,
  },
  bat: { hp: 8, spd: 95, dmg: 1, rate: 1, gold: 4, size: 0.5, wpn: null, col: '#646a80', mass: 0.4 },
  ram: {
    hp: 850,
    spd: 12,
    dmg: 17,
    rate: 3.4,
    gold: 250,
    size: 2.2,
    wpn: null,
    col: '#6c778c',
    mass: 99,
    boss: 'The Siege Ram',
  },
  necro: {
    hp: 800,
    spd: 20,
    dmg: 8,
    rate: 4.6,
    gold: 250,
    size: 1.3,
    wpn: null,
    col: '#8a8fa6',
    mass: 4,
    boss: 'The Necromancer',
  },
  firearch: { hp: 18, spd: 34, dmg: 2, rate: 3.2, gold: 11, size: 1, wpn: 'bow', col: '#8c8480', mass: 1 },
  sapper: { hp: 22, spd: 50, dmg: 30, rate: 2.6, gold: 12, size: 0.95, wpn: null, col: '#8a909c', mass: 1 },
  warlord: {
    hp: 2000,
    spd: 15,
    dmg: 22,
    rate: 2.2,
    gold: 400,
    size: 2.1,
    wpn: 'sword',
    col: '#7a8296',
    mass: 99,
    boss: 'The Warlord',
  },
};
// Boss rotation in Endless Mode, and the night each boss comes during the 30-night siege
const BOSSES = ['ram', 'necro', 'warlord'];
const bossFor = n =>
  n <= 30 ? { 10: 'ram', 20: 'necro', 30: 'warlord' }[n] || null : n % 5 === 0 ? BOSSES[(n / 5) % 3] : null;
// Wave mix: [type, weight, first night it appears, weight change per night after that]
const MIX = [
  ['grunt', 42, 1, -1],
  ['runner', 16, 2, 0],
  ['archer', 14, 3, 0.6],
  ['shield', 10, 4, 0.3],
  ['brute', 10, 5, 0.4],
  ['climber', 8, 6, 0.2],
  ['firearch', 7, 8, 0.6],
  ['sapper', 6, 9, 0.3],
];
// Spells: recharge in seconds, keep stage needed to learn it, cost of levels 1-3
const SP = {
  meteor: { name: 'Meteor', key: '1', cd: 26, req: 1, cost: [160, 260, 360] },
  frost: { name: 'Frost Fog', key: '2', cd: 40, req: 2, cost: [200, 300, 400] },
  mend: { name: 'Mend Walls', key: '3', cd: 45, req: 1, cost: [150, 240, 330] },
};
const frostDur = l => 2.5 + 1 * l,
  metDmg = l => 60 + 30 * l;
// Spell order in the spell bar and on keys 1, 2, 3
const SPIDS = ['meteor', 'frost', 'mend'];
// Achievements: [id, name, description, optional check run after kills and purchases]
const ACH = [
  ['first', 'First Blood', 'Slay your first raider', () => ST.kills >= 1],
  ['fling100', 'Sky Thrower', 'Fling 100 raiders', () => ST.flung >= 100],
  ['combo3', 'Splat', 'Kill 3 raiders with one throw'],
  ['moon', 'Moon Toss', 'Throw a raider far above the sky'],
  ['n5', 'Night Watch', 'Survive 5 nights in one run'],
  ['n15', 'The Long Night', 'Survive 15 nights in one run'],
  ['stone', 'Stone and Mortar', 'Raise a Stone Keep', () => S.lvl >= 2],
  ['town', 'Castle Town', 'Raise a Castle Town', () => S.lvl >= 5],
  ['garrison', 'Full Garrison', 'Man all six archer posts', () => S.archers >= 6],
  ['arch', 'Archmage', 'Empower the mage to level 5', () => S.mage >= 5],
  ['giant', 'Giant Slayer', 'Slay a giant'],
  ['ram', 'Ram Breaker', 'Destroy the Siege Ram'],
  ['necro', 'Rest in Peace', 'Slay the Necromancer'],
  ['clean', 'Untouched', 'Take no damage in a night (night 3+)'],
  ['hard10', 'Iron Will', 'Survive 10 nights on Hard'],
  ['slayer', 'Thousand Graves', 'Slay 1000 raiders in total', () => ST.kills >= 1000],
  ['n30', 'Siege Broken', 'Survive all 30 nights'],
  ['endless40', 'Night Without End', 'Reach night 40 in Endless Mode'],
  ['warlord', 'Kingslayer', 'Slay the Warlord'],
  ['keg', 'Return to Sender', 'Kill 3 raiders with one thrown keg'],
  ['douse', 'Firewatch', 'Put out 30 fires', () => ST.doused >= 30],
  // weather (weather.js) and the knight (knight.js)
  ['storm', 'Storm Rider', 'Survive 5 rain nights', () => ST.rainN >= 5],
  ['ghost', 'Ghost in the Fog', 'Take no damage on a fog night'],
  ['winter', 'Winter Siege', 'Survive 5 snow nights', () => ST.snowN >= 5],
  ['seasons', 'Four Skies', 'Survive a clear, rain, fog and snow night in one run'],
  ['knight', 'Sworn Sword', 'Hire a knight', () => S.knight >= 1],
  ['knight10', 'Champion of the Gate', 'Raise your knight to level 10', () => S.kLvl >= 10],
  ['kkills', 'The Gate Holds', 'Your knights slay 200 raiders', () => ST.kKills >= 200],
  ['perks', 'Battle-Hardened', 'Give your knight all three perks', () => (S.kPerks || []).length >= 3],
  // the ranger (ranger.js) and blood moons (weather.js)
  ['ranger', 'Eagle Eye', 'Hire a ranger', () => S.ranger >= 1],
  ['rkills', 'Sharp Eyes', 'Your rangers slay 300 raiders', () => ST.rKills >= 300],
  ['blood1', 'Red Harvest', 'Survive a blood moon', () => ST.bloodN >= 1],
  ['blood3', 'Moonstruck', 'Survive 3 blood moons', () => ST.bloodN >= 3],
  ['rperks', 'Master Archer', 'Give your ranger all three perks', () => (S.rPerks || []).length >= 3],
  // the cleric (cleric.js)
  ['cleric', 'Faithful', 'Hire a cleric', () => S.cleric >= 1],
  ['cheal', 'Mender', 'Your clerics restore 5000 health', () => ST.cHeal >= 5000],
  ['cperks', 'Saintly', 'Give your cleric all three perks', () => (S.cPerks || []).length >= 3],
  // the harvest festival (festival.js)
  ['fest', 'Harvest Home', 'Celebrate the harvest festival'],
  ['festall', 'Big Spender', "Buy all three of the merchant's wares"],
];
// Unlockable looks: [id, name, swatch colour, achievement that unlocks it (none = free)]
const LOOKS = {
  ban: [
    ['crimson', 'Crimson', '#4a2227'],
    ['night', 'Night Blue', '#25304a', 'n5'],
    ['moss', 'Moss Green', '#2c3a28', 'n15'],
    ['violet', 'Violet', '#3a2c4a', 'arch'],
    ['gold', 'Old Gold', '#5c4b26', 'town'],
    ['bone', 'Bone White', '#6b665a', 'necro'],
    ['forest', 'Ranger Green', '#2f4030', 'rkills'],
  ],
  sky: [
    ['moon', 'Moonlit', '#aab1be'],
    ['harvest', 'Harvest Moon', '#b3a27e', 'ram'],
    ['blood', 'Blood Moon', '#94645f', 'n30'],
    ['aurora', 'Pale Aurora', '#7fa89a', 'endless40'],
    ['winter', 'Winter Moon', '#c4cdda', 'winter'],
    ['ember', 'Ember Dusk', '#b07a5a', 'blood3'],
  ],
  stone: [
    ['grey', 'Grey Stone', '#383e4a'],
    ['basalt', 'Basalt', '#1f2229', 'giant'],
    ['moss', 'Mossgrown', '#3a4536', 'clean'],
    ['sand', 'Sandstone', '#5a5040', 'warlord'],
    ['rime', 'Rimefrost', '#4f5a6b', 'seasons'],
  ],
};
// Groups on the Looks screen
const LOOKG = [
  ['ban', 'Banners', 'Flown from the keep from the Stone Keep on'],
  ['sky', 'Sky', 'The night above the siege'],
  ['stone', 'Stone', 'The walls of your keep'],
];
// Colour wash laid over the keep art for each stone look
const TINT = {
  grey: null,
  basalt: 'rgba(4,6,10,.36)',
  moss: 'rgba(48,72,42,.22)',
  sand: 'rgba(130,108,72,.2)',
  rime: 'rgba(150,172,205,.16)',
};
// Sky looks: gradient colours, moon colour, moon glow, moon radius, aurora on/off
const SKIES = {
  moon: { c: ['#0a1122', '#18223a', '#2b3550'], m: '#aab1be', gl: '150,160,185', r: 32 },
  harvest: { c: ['#0f0f1a', '#1e1e2c', '#33303a'], m: '#b3a27e', gl: '170,150,110', r: 40 },
  blood: { c: ['#130b14', '#24161f', '#38252c'], m: '#94645f', gl: '150,85,80', r: 34 },
  aurora: { c: ['#08111a', '#12212c', '#22363f'], m: '#aab1be', gl: '140,170,175', r: 30, aur: 1 },
  winter: { c: ['#0c1424', '#1a2640', '#303d57'], m: '#c4cdda', gl: '165,180,210', r: 29 },
  ember: { c: ['#120d14', '#2a1a20', '#4a2e2a'], m: '#d09a72', gl: '200,140,100', r: 36 },
  // the blood moon event night (weather.js); not a look you can pick
  bloodmoon: { c: ['#16080c', '#2c1118', '#4a1d22'], m: '#b4493e', gl: '200,75,62', r: 46 },
};
// y of the wall top per stage (climbers breach here)
const WTOP = [546, 520, 518, 500, 430, 410];
// Boiling oil cauldron position per stage (needs a Walled Keep)
const OILP = [null, null, null, [283, 500], [334, 430], [419, 410]];
// Catapult position (needs a Castle)
const CATA = [150, 360];
// Difficulty multipliers for raider hp, raider damage, raider count and gold
const DIFF = {
  easy: { name: 'Easy', hp: 0.75, dmg: 0.6, count: 0.8, gold: 1.25 },
  normal: { name: 'Normal', hp: 1, dmg: 1, count: 1, gold: 1 },
  hard: { name: 'Hard', hp: 1.3, dmg: 1.4, count: 1.2, gold: 0.9 },
};
// Fields of S that are saved after every night (see save.js)
const KEEP = [
  'night',
  'gold',
  'kills',
  'lvl',
  'hp',
  'maxHp',
  'archers',
  'archLvl',
  'grip',
  'mage',
  'spikes',
  'oil',
  'cata',
  'moat',
  'diff',
  'lastBonus',
  'lastTax',
  'meteor',
  'frost',
  'mend',
  'endless',
  'bossKills',
  'wxSeen',
  'knight',
  'kName',
  'kLvl',
  'kXp',
  'kArms',
  'kArmor',
  'kPerks',
  'ranger',
  'rName',
  'rLvl',
  'rXp',
  'rBow',
  'rQuiver',
  'rPerks',
  'fest',
  'festOffer',
  'rare',
  'name',
  'cleric',
  'cName',
  'cLvl',
  'cXp',
  'cBless',
  'cHymn',
  'cPerks',
  'deal',
  'dealSold',
];
