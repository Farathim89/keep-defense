// Keep Defense: weather.js
// Weather nights: rain (with lightning), fog and snow. Each night's weather is picked from the night
// number, so a saved run always has the same weather. Weather changes the look and sound of the night
// and gives one small twist to the fight (see WEATHER).

// name: shown in the HUD; sub: the line under the night banner
const WEATHER = {
  clear: { name: '', sub: '' },
  rain: { name: 'Rain', sub: 'Rain lashes the walls. Fires burn out fast' }, // fires burn out 2.5x faster
  fog: { name: 'Fog', sub: 'Thick fog. Their archers shoot half blind' }, // a third of enemy arrows fall short
  snow: { name: 'Snow', sub: 'Snow falls. The horde wades slowly' }, // walkers move at 85% speed
};

// Blood moon nights: a rare event from night 7 on, never on a boss or giant night (every 5th), never two
// in a row. 45% more raiders, each worth double gold. Picked from the night number, like the weather.
function bloodRoll(n) {
  if (n < 7 || n % 5 === 0) return false;
  let r = Math.sin(n * 91.17 + 3.31) * 15731.743;
  r -= Math.floor(r);
  return r < 0.16; // nights 12 and 17 of the siege, then now and then in Endless
}
const bloodFor = n => bloodRoll(n) && !bloodRoll(n - 1);

// The weather of night n: about half the nights are clear, the first two always are, and so are blood moons;
// the rest depends on the season
function weatherFor(n) {
  if (n <= 2 || bloodFor(n)) return 'clear';
  let r = Math.sin(n * 127.1 + 0.37) * 43758.5453;
  r -= Math.floor(r);
  const [c, rn, fg] = SEASON[seasonFor(n)].wx; // likelier snow and rarer rain as winter comes (season.js)
  return r < c ? 'clear' : r < rn ? 'rain' : r < fg ? 'fog' : 'snow';
}
// Is weather k in force right now (for the game rules)?
const wxIs = k => S.mode === 'play' && S.weather === k;

// What is on screen: kind k fading in or out by a (0-1), the lightning flash, the snow cover (0-1)
const WX = { k: 'clear', a: 0, flash: 0, bolt: null, nextBolt: 8, thunderAt: 0, snow: 0 };

// Rain drops and snow flakes: fixed random seeds, their positions come from the clock T
const DROPS = [...Array(240)].map(() => ({
  x: rand(W + 200),
  y: rand(H),
  v: rand(820, 1050),
  l: rand(10, 18),
}));
const FLAKES = [...Array(200)].map(() => ({
  x: rand(W),
  y: rand(H),
  v: rand(28, 60),
  s: rand(1.2, 2.8),
  p: rand(7),
}));
const FOGB = [...Array(12)].map((_, i) => ({
  x: rand(W),
  y: 430 + (i % 4) * 55 + rand(-20, 20),
  r: rand(130, 260),
  v: rand(6, 16),
}));

function updWeather(dt) {
  const want = S.mode === 'menu' ? 'clear' : S.weather || 'clear';
  if (WX.k !== want) {
    WX.a -= dt * 0.6;
    if (WX.a <= 0) {
      WX.a = 0;
      WX.k = want;
      WX.snow = 0;
    }
  } else WX.a = Math.min(1, WX.a + dt * 0.35);
  if (WX.k === 'snow') WX.snow = Math.min(1, WX.snow + dt / 80);
  // lightning: a strike, a double flicker, and thunder a moment later
  WX.flash = Math.max(0, WX.flash - dt * 2.6);
  if (WX.k === 'rain' && WX.a > 0.6 && T > WX.nextBolt) {
    WX.flash = 1;
    WX.nextBolt = T + rand(9, 22);
    WX.thunderAt = T + rand(0.4, 1.6);
    let x = rand(500, 1200),
      y = 0;
    WX.bolt = [[x, y]];
    while (y < 420) {
      x += rand(-22, 22);
      y += rand(18, 38);
      WX.bolt.push([x, y]);
    }
  }
  if (WX.thunderAt && T > WX.thunderAt) {
    WX.thunderAt = 0;
    AU.play('thunder', 0.6 + WX.a * 0.4);
  }
  AU.weatherBed(WX.k, WX.a);
}

// Behind the keep: clouds close in over the sky, fog thickens on the far fields, lightning lights the sky.
function drawWeatherBack(g) {
  const a = WX.a;
  if (a <= 0) return;
  if (WX.k === 'rain') {
    g.fillStyle = `rgba(9,12,19,${(0.42 * a).toFixed(3)})`;
    g.fillRect(0, 0, W, GY);
    const f = WX.flash > 0.55 || (WX.flash > 0.2 && WX.flash < 0.35) ? WX.flash : WX.flash * 0.3;
    if (f > 0.02) {
      g.fillStyle = `rgba(150,165,205,${(0.3 * f * a).toFixed(3)})`;
      g.fillRect(0, 0, W, GY);
      if (WX.bolt && WX.flash > 0.5) {
        g.strokeStyle = `rgba(215,222,245,${(0.8 * f).toFixed(3)})`;
        g.lineWidth = 1.6;
        g.beginPath();
        WX.bolt.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }
    }
  } else if (WX.k === 'fog') {
    const gr = g.createLinearGradient(0, 360, 0, GY);
    gr.addColorStop(0, 'rgba(92,104,130,0)');
    gr.addColorStop(1, `rgba(92,104,130,${(0.4 * a).toFixed(3)})`);
    g.fillStyle = gr;
    g.fillRect(0, 360, W, GY - 360);
  } else if (WX.k === 'snow') {
    g.fillStyle = `rgba(70,78,98,${(0.14 * a).toFixed(3)})`;
    g.fillRect(0, 0, W, GY);
  }
}

// In front of everything: rain, fog banks or snow.
function drawWeatherFront(g) {
  const a = WX.a;
  if (a <= 0) return;
  if (WX.k === 'rain') {
    g.strokeStyle = `rgba(150,165,195,${(0.3 * a).toFixed(3)})`;
    g.lineWidth = 1;
    g.beginPath();
    for (const d of DROPS) {
      const y = ((d.y + T * d.v) % (H + 40)) - 20,
        x = ((((d.x - y * 0.16) % (W + 200)) + W + 200) % (W + 200)) - 100;
      g.moveTo(x, y);
      g.lineTo(x - d.l * 0.16, y + d.l);
    }
    g.stroke();
    // splashes on the field
    g.fillStyle = `rgba(160,175,205,${(0.35 * a).toFixed(3)})`;
    for (let i = 0; i < 26; i++) g.fillRect(rand(W), GY + 2 + rand(H - GY - 4), rand(2, 4), 1);
    if (WX.flash > 0.5) {
      g.fillStyle = `rgba(170,185,220,${(0.1 * WX.flash * a).toFixed(3)})`;
      g.fillRect(0, 0, W, H);
    }
  } else if (WX.k === 'fog') {
    for (const b of FOGB) {
      const x = ((((b.x - T * b.v) % (W + 520)) + W + 520) % (W + 520)) - 260;
      const gr = g.createRadialGradient(x, b.y, 0, x, b.y, b.r);
      gr.addColorStop(0, `rgba(112,124,150,${(0.2 * a).toFixed(3)})`);
      gr.addColorStop(1, 'rgba(112,124,150,0)');
      g.fillStyle = gr;
      g.save();
      g.translate(x, b.y);
      g.scale(1.8, 0.55);
      g.translate(-x, -b.y);
      g.fillRect(x - b.r, b.y - b.r, b.r * 2, b.r * 2);
      g.restore();
    }
    const gr = g.createLinearGradient(0, GY - 40, 0, H);
    gr.addColorStop(0, 'rgba(100,112,138,0)');
    gr.addColorStop(1, `rgba(100,112,138,${(0.22 * a).toFixed(3)})`);
    g.fillStyle = gr;
    g.fillRect(0, GY - 40, W, H - GY + 40);
  } else if (WX.k === 'snow') {
    // snow settling on the field
    const c = WX.snow * a;
    g.fillStyle = `rgba(175,186,208,${(0.2 * c).toFixed(3)})`;
    g.fillRect(0, GY, W, H - GY);
    g.fillStyle = `rgba(190,200,220,${(0.22 * c).toFixed(3)})`;
    g.fillRect(0, GY - 1, W, 2);
    g.fillStyle = `rgba(222,228,242,${(0.85 * a).toFixed(3)})`;
    for (const f of FLAKES) {
      const y = ((f.y + T * f.v) % (H + 20)) - 10,
        x = (((f.x + Math.sin(T * 0.8 + f.p) * 18 - T * 12) % W) + W) % W;
      g.fillRect(x, y, f.s, f.s);
    }
  }
}
