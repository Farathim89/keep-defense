// Keep Defense: core.js
// Core: screen size and physics constants, small helpers ($, rand, clamp, lerp, seeded random) and the localStorage wrapper.

// Glossary of short names used everywhere:
//   W, H  logical screen size (the canvas is scaled to fit the window)
//   GY    y of the ground line;  G  gravity for flung raiders;  AG  gravity for arrows
//   S     the current run (see newState in state.js);  e  one raider;  wl  x of the keep's wall
//   T     seconds since start, for animation;  K  canvas pixels per logical pixel
//   P     the mouse pointer;  AU  the audio engine;  ST  lifetime stats;  SET  player settings
//   $     document.getElementById;  sr  seeded random (same castle art every time)

// The game's version. Raise it for every release: the desktop launcher compares it with the one on
// GitHub (tools/launch.ps1 reads this line) to know when to download an update.
const VERSION = '1.5.5';

const W = 1280,
  H = 720,
  GY = 600,
  G = 1700,
  AG = 760,
  PI = Math.PI;
if (!CanvasRenderingContext2D.prototype.roundRect)
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) {
    this.rect(x, y, w, h);
  };
const $ = id => document.getElementById(id);
const cv = $('c'),
  ctx = cv.getContext('2d'),
  wrap = $('wrap'),
  ui = $('ui');
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;
let seed = 1;
const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// localStorage wrapper: every key is prefixed "keepdef." and failures are ignored
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('keepdef.' + k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('keepdef.' + k, JSON.stringify(v));
    } catch (e) {}
  },
};
