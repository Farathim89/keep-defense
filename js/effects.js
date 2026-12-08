// Keep Defense: effects.js
// Particles, dust, blood and floating text.

function part(x, y, vx, vy, life, size, col, kind, grav = 0) {
  if (S.parts.length < 700) S.parts.push({ x, y, vx, vy, life, max: life, size, col, kind, grav });
}
function dust(x, y, n) {
  for (let i = 0; i < n; i++)
    part(
      x + rand(-8, 8),
      y - rand(3),
      rand(-60, 60),
      rand(-50, -5),
      rand(0.4, 0.9),
      rand(3, 6),
      '95,102,118',
      'dust',
    );
}
function blood(x, y, n) {
  for (let i = 0; i < n; i++)
    part(x, y, rand(-110, 110), rand(-220, -40), rand(2, 4), rand(1.5, 3), '#4b1a1f', 'blood', 900);
}
function text(x, y, t, col = '#b89a52') {
  S.texts.push({ x, y, t, col, life: 1.3 });
}
