// Keep Defense: textures.js
// Procedural textures, made once at start-up: smooth value noise, film grain and mottled washes
// that give the painted art its grain. Nothing here is loaded from image files.

// Smooth 2D value noise on a 256 x 256 lattice that wraps around. Returns 0..1.
const noise2 = (() => {
  const N = 256,
    v = new Float32Array(N * N);
  let s = 4242;
  for (let i = 0; i < N * N; i++) {
    s = (s * 16807) % 2147483647;
    v[i] = s / 2147483647;
  }
  const ease = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = ease(x - xi),
      yf = ease(y - yi),
      i0 = xi & 255,
      j0 = yi & 255,
      i1 = (i0 + 1) & 255,
      j1 = (j0 + 1) & 255;
    const a = v[j0 * N + i0],
      b = v[j0 * N + i1],
      c = v[j1 * N + i0],
      d = v[j1 * N + i1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
})();

// Fractal noise: several octaves of noise2 added together, for cloud and stone-like patterns. Returns 0..1.
function fbm(x, y, octaves = 4) {
  let total = 0,
    amp = 0.5,
    freq = 1,
    norm = 0;
  for (let i = 0; i < octaves; i++) {
    total += amp * noise2(x * freq + i * 31.7, y * freq + i * 17.3);
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return total / norm;
}

// A small tile of grey speckles, used as a repeating film-grain pattern.
const GRAIN = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d'),
    img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 90;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
})();

// Lays film grain over everything already painted on a prerendered layer.
// onlyPainted: grain only where the layer is not transparent (for the keep).
function grainOver(g, alpha, onlyPainted) {
  const c = g.canvas;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (onlyPainted) {
    // tint a copy of the grain with the layer's own shape, then overlay it
    const t = document.createElement('canvas');
    t.width = c.width;
    t.height = c.height;
    const tg = t.getContext('2d');
    tg.fillStyle = tg.createPattern(GRAIN, 'repeat');
    tg.fillRect(0, 0, t.width, t.height);
    tg.globalCompositeOperation = 'destination-in';
    tg.drawImage(c, 0, 0);
    g.globalAlpha = alpha;
    g.globalCompositeOperation = 'overlay';
    g.drawImage(t, 0, 0);
  } else {
    g.globalAlpha = alpha;
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = g.createPattern(GRAIN, 'repeat');
    g.fillRect(0, 0, c.width, c.height);
  }
  g.restore();
}

// Paints a soft, blotchy wash of one colour over a rectangle (logical coordinates).
// The wash is strongest where fractal noise is above `from`; `scale` sets blotch size in pixels.
// mode: canvas composite mode, e.g. 'source-over', or 'source-atop' to stay inside what is already painted.
function mottle(g, x, y, w, h, rgb, maxAlpha, scale, from = 0.5, mode = 'source-over', seedX = 0) {
  const step = 3,
    cw = Math.max(1, Math.ceil(w / step)),
    ch = Math.max(1, Math.ceil(h / step));
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const cg = c.getContext('2d'),
    img = cg.createImageData(cw, ch),
    [r, gg, b] = rgb;
  for (let j = 0; j < ch; j++)
    for (let i = 0; i < cw; i++) {
      const n = fbm((x + i * step) / scale + seedX, (y + j * step) / scale),
        a = clamp((n - from) / (1 - from), 0, 1) * maxAlpha,
        k = (j * cw + i) * 4;
      img.data[k] = r;
      img.data[k + 1] = gg;
      img.data[k + 2] = b;
      img.data[k + 3] = a * 255;
    }
  cg.putImageData(img, 0, 0);
  g.save();
  g.globalCompositeOperation = mode;
  g.imageSmoothingEnabled = true;
  g.drawImage(c, x, y, w, h);
  g.restore();
}
