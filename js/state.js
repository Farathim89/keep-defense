// Keep Defense: state.js
// Run state (newState), the pointer, and the sky decorations (stars, clouds, fog).

// S: the current run. K: canvas scale. bgC/castleC/castleF/vigC: prerendered layers (castleF: battlements and
// fences drawn in front of the defenders). T: clock. uid: id counter
let S,
  K = 1,
  bgC,
  castleC,
  castleF,
  vigC,
  T = 0,
  uid = 0;
// Pointer: position, last x, smoothed speed and a short history for throw velocity
const P = { x: 640, y: 300, lx: 640, vx: 0, hist: [], down: false };
const STARS = [...Array(150)].map(() => ({
  x: rand(W),
  y: Math.pow(rand(), 1.5) * 390,
  r: rand(0.5, 1.5),
  p: rand(7),
  s: rand(0.6, 2),
}));
const CLOUDS = [...Array(6)].map(() => ({
  x: rand(-200, W),
  y: rand(40, 270),
  v: rand(4, 10),
  b: [...Array(5)].map(() => ({ dx: rand(-90, 90), dy: rand(-12, 12), rx: rand(40, 95), ry: rand(10, 22) })),
}));
const FOG = [...Array(8)].map(() => ({ x: rand(W), y: rand(560, 650), r: rand(120, 260), v: rand(5, 14) }));

// A fresh run. mode: menu | play | shop | over. q: raiders still to spawn tonight.
// lvl: keep stage; archers/archLvl/grip/mage/spikes/oil/cata/moat and meteor/frost/mend: upgrade levels
function newState() {
  return {
    mode: 'menu',
    name: '', // the player's name for this siege (shown with its save slot)
    paused: false,
    speed: 1,
    gold: 0,
    night: 0,
    kills: 0,
    lvl: 0,
    hp: 150,
    maxHp: 150,
    archers: 0,
    archLvl: 0,
    grip: 0,
    mage: 0,
    mageT: 3,
    endless: false,
    bossKills: 0,
    meteor: 0,
    frost: 0,
    mend: 0,
    cd: { meteor: 0, frost: 0, mend: 0 },
    aim: null,
    mets: [],
    frostFx: 0,
    combo: {},
    nightDmg: 0,
    spikes: 0,
    oil: 0,
    cata: 0,
    moat: 0,
    oilT: 4,
    cataT: 3,
    pour: 0,
    cataArm: 0,
    rocks: [],
    diff: 'normal',
    shopTab: 'keep',
    lastTax: 0,
    enemies: [],
    arrows: [],
    parts: [],
    texts: [],
    bolts: [],
    def: [],
    fires: [],
    weather: 'clear', // this night's weather (weather.js)
    wxSeen: [], // weathers survived this run (for the Four Skies achievement)
    // the knight (knight.js): hired?, name, level, experience, arms and armour upgrades, kn = the figure on the field
    knight: 0,
    kName: '',
    kLvl: 1,
    kXp: 0,
    kArms: 0,
    kArmor: 0,
    kn: null,
    kPerks: [], // perks picked at levels 3, 6 and 9
    // the ranger (ranger.js): hired?, name, level, experience, bow and quiver upgrades, rg = the figure on the wall
    ranger: 0,
    rName: '',
    rLvl: 1,
    rXp: 0,
    rBow: 0,
    rQuiver: 0,
    rPerks: [], // perks picked at levels 3, 6 and 9
    rg: null,
    // the cleric (cleric.js): hired?, name, level, experience, oils and hymnal upgrades, perks, cl = the figure
    cleric: 0,
    cName: '',
    cLvl: 1,
    cXp: 0,
    cBless: 0,
    cHymn: 0,
    cPerks: [],
    cl: null,
    blood: 0, // is tonight a blood moon (weather.js)
    // the harvest festival (festival.js): 0 to come, 1 now, 2 done; the merchant's wares; wares bought
    fest: 0,
    festOffer: [],
    rare: {},
    fwT: 0,
    q: [],
    spawnT: 0,
    clearT: -1,
    held: null,
    shake: 0,
    hurt: 0,
    flash: 0,
    banner: null,
    smT: 0,
    thrown: 0,
    lastBonus: 0,
    heavyT: 0,
  };
}
