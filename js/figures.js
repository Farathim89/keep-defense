// Keep Defense: figures.js
// Stick-figure rig: poses, the figure drawer, powder kegs and hit testing.

function pose(kind, ph, k, t) {
  let A1,
    A2,
    L1,
    L2,
    lean = 0;
  switch (kind) {
    case 'walk':
    case 'run': {
      const amp = kind === 'run' ? 0.85 : 0.6,
        a = Math.sin(ph) * amp;
      L1 = [a, -Math.max(0, Math.cos(ph)) * 0.9];
      L2 = [-a, -Math.max(0, -Math.cos(ph)) * 0.9];
      A1 = [-a * 0.9, 0.6];
      A2 = [a * 0.9, 0.6];
      lean = kind === 'run' ? 0.28 : 0.1;
      break;
    }
    case 'strike': {
      const r = k < 0.8 ? lerp(0.7, 3.6, k / 0.8) : lerp(3.6, 0.7, (k - 0.8) / 0.2);
      A1 = [r, 0.35];
      A2 = [0.5, 0.9];
      L1 = [0.42, -0.15];
      L2 = [-0.35, -0.1];
      lean = k < 0.8 ? -0.08 : 0.25;
      break;
    }
    case 'climb': {
      const s = Math.sin(ph);
      A1 = [2.75 + s * 0.35, 0.35];
      A2 = [2.55 - s * 0.35, 0.35];
      L1 = [0.5 + s * 0.35, -1];
      L2 = [0.3 - s * 0.35, -1];
      lean = 0.15;
      break;
    }
    case 'shoot':
      A1 = [PI / 2 - 0.06, 0];
      A2 = [PI / 2 + 0.1, -(0.5 + k * 2.1)];
      L1 = [0.28, 0];
      L2 = [-0.28, 0];
      break;
    case 'held':
      L1 = [Math.sin(t * 13) * 0.4 + 0.1, -0.35];
      L2 = [Math.sin(t * 13 + 2.2) * 0.4 - 0.1, -0.35];
      A1 = [2.5 + Math.sin(t * 16) * 0.45, 0.3];
      A2 = [-2.5 + Math.sin(t * 15 + 1) * 0.45, -0.3];
      break;
    case 'air':
      A1 = [2.2, 0.4];
      A2 = [-2.1, -0.4];
      L1 = [0.55, -0.5];
      L2 = [-0.4, -0.7];
      break;
    case 'cast':
      A1 = [2.5 + Math.sin(t * 3) * 0.1 + k * 0.4, 0.2];
      A2 = [0.4, 0.6];
      L1 = [0.15, 0];
      L2 = [-0.15, 0];
      break;
    // at camp: seated (hips on a log, feet on the ground: see sitY in yard.js), warming hands at the fire,
    // and the knight drawing a whetstone along the sword across the knees
    case 'sit':
    case 'sitwarm':
    case 'sharpen':
      L1 = [1.45, -1.45];
      L2 = [1.3, -1.3];
      lean = -0.04;
      if (kind === 'sit') {
        A1 = [0.9, 0.7];
        A2 = [0.7, 0.8];
      } else if (kind === 'sitwarm') {
        A1 = [1.75, -0.15];
        A2 = [1.6, -0.05];
      } else {
        A1 = [1.35, 0.25];
        A2 = [1.45 + Math.sin(t * 5) * 0.35, 0.2];
      }
      break;
    // dawn: arms up, waving the bow or sword
    case 'cheer': {
      const w = Math.sin(t * 9) * 0.25;
      A1 = [PI - 0.35 + w, 0.15];
      A2 = [PI + 0.55 - w, -0.2];
      L1 = [0.2, 0];
      L2 = [-0.2, 0];
      break;
    }
    case 'warm':
      A1 = [1.75 + Math.sin(t * 0.9) * 0.05, -0.2];
      A2 = [1.6, -0.1];
      L1 = [0.15, 0];
      L2 = [-0.15, 0];
      break;
    default:
      A1 = [0.7, 0.5];
      A2 = [-0.4, 0.6];
      L1 = [0.2, -0.1];
      L2 = [-0.15, -0.25];
  }
  return { A1, A2, L1, L2, lean };
}
function fig(g, x, y, s, ang, face, col, kind, o = {}) {
  const p = pose(kind, o.ph || 0, o.k || 0, o.t || 0),
    lie = Math.abs(Math.sin(ang));
  g.save();
  g.translate(x, y - (23 - 17 * lie) * s);
  g.rotate(ang);
  g.scale(face * s, s);
  g.globalAlpha = o.alpha ?? 1;
  const nx = p.lean * 16,
    sx = p.lean * 13,
    sy = -10,
    hx = nx + p.lean * 4;
  if (o.robe) {
    g.fillStyle = o.robe;
    g.beginPath();
    g.moveTo(sx - 2, sy);
    g.lineTo(-9, 23);
    g.lineTo(9, 23);
    g.lineTo(sx + 2, sy);
    g.fill();
    if (o.trim) {
      // gold trim on the robe (the cleric's Blessed oils, level 2)
      g.strokeStyle = '#a8925a';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(-9, 22.3);
      g.lineTo(9, 22.3);
      g.moveTo(sx, sy + 1);
      g.lineTo(0, 22.3);
      g.stroke();
    }
  }
  if (o.flag) {
    const w = Math.sin((o.t || 0) * 4);
    g.strokeStyle = '#23262d';
    g.lineWidth = 1.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(sx - 4, sy + 8);
    g.lineTo(sx - 7, -56);
    g.stroke();
    g.fillStyle = o.flag;
    g.beginPath();
    g.moveTo(sx - 7, -55);
    g.quadraticCurveTo(sx - 15, -53 + w * 2, sx - 25, -50 + w * 3);
    g.lineTo(sx - 21, -45 + w * 2);
    g.quadraticCurveTo(sx - 14, -44 + w, sx - 7, -42);
    g.fill();
  }
  if (o.cape) {
    const w = Math.sin((o.t || 0) * 3.2);
    g.fillStyle = o.cape;
    g.beginPath();
    g.moveTo(sx + 1, sy - 1);
    g.lineTo(sx - 3, sy - 1);
    g.quadraticCurveTo(sx - 11, 4, sx - 15 + w * 2, 17);
    g.lineTo(sx - 4, 15);
    g.closePath();
    g.fill();
  }
  // archer training kit: a tabard in the keep's colours and a quiver on the back
  if (o.tabard) {
    g.fillStyle = o.tabard;
    g.beginPath();
    g.moveTo(sx - 3.5, sy + 1);
    g.lineTo(sx + 3.5, sy + 1);
    g.lineTo(5, 8);
    g.lineTo(-5, 8);
    g.fill();
  }
  if (o.quiver) {
    g.fillStyle = '#4a3b2c';
    g.save();
    g.translate(sx - 5, sy - 2);
    g.rotate(0.35);
    g.fillRect(-2, 0, 4, 13);
    g.fillStyle = '#8d8678';
    for (let i = 0; i < (o.arrows || 2); i++) g.fillRect(-2 + i * 1.1, -3 - (i % 2), 1, 3 + (i % 2));
    g.restore();
  }
  g.strokeStyle = col;
  g.fillStyle = col;
  g.lineWidth = o.lw || 2.5;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(0, 3);
  g.lineTo(nx, -13);
  const leg = L => {
    const kx = Math.sin(L[0]) * 10.5,
      ky = 3 + Math.cos(L[0]) * 10.5;
    g.moveTo(0, 3);
    g.lineTo(kx, ky);
    g.lineTo(kx + Math.sin(L[0] + L[1]) * 10.5, ky + Math.cos(L[0] + L[1]) * 10.5);
  };
  const arm = A => {
    const ex = sx + Math.sin(A[0]) * 8.5,
      ey = sy + Math.cos(A[0]) * 8.5,
      a2 = A[0] + A[1],
      px = ex + Math.sin(a2) * 8,
      py = ey + Math.cos(a2) * 8;
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.lineTo(px, py);
    return [px, py, a2];
  };
  if (!o.robe) {
    leg(p.L1);
    leg(p.L2);
  }
  const h1 = arm(p.A1),
    h2 = arm(p.A2);
  g.stroke();
  if (o.armour >= 1) {
    // a pauldron on the shoulder (Knight's armour)
    g.fillStyle = '#6d7380';
    g.beginPath();
    g.ellipse(sx, sy + 1.5, 4.6, 3, 0, PI, 0);
    g.fill();
  }
  if (o.book) {
    // the cleric's hymnal in the other hand, glowing at level 3
    if (o.bookGlow) {
      const bg = g.createRadialGradient(h2[0], h2[1], 0, h2[0], h2[1], 10);
      bg.addColorStop(0, 'rgba(230,210,150,.4)');
      bg.addColorStop(1, 'rgba(230,210,150,0)');
      g.fillStyle = bg;
      g.fillRect(h2[0] - 10, h2[1] - 10, 20, 20);
    }
    g.fillStyle = '#4a3020';
    g.fillRect(h2[0] - 3, h2[1] - 2.5, 6, 5);
    g.fillStyle = '#d9cfb2';
    g.fillRect(h2[0] - 2.4, h2[1] - 2, 4.8, 1.2);
  }
  g.beginPath();
  g.arc(hx, -19.5, 5.6, 0, 7);
  g.fill();
  const w = o.wpn,
    dx = Math.sin(h1[2]),
    dy = Math.cos(h1[2]);
  if (w === 'sword' || w === 'dagger') {
    // o.blade (Knight's arms): a longer blade per level, a gilded guard from 2, a gleaming edge at 3
    const L = w === 'sword' ? 14 + 2 * (o.blade || 0) : 7,
      tx = h1[0] + dx * L,
      ty = h1[1] + dy * L;
    if (o.blade >= 3) {
      g.strokeStyle = 'rgba(200,214,235,.35)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(h1[0], h1[1]);
      g.lineTo(tx, ty);
      g.stroke();
    }
    g.strokeStyle = '#757c88';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(h1[0], h1[1]);
    g.lineTo(tx, ty);
    g.stroke();
    g.strokeStyle = o.blade >= 2 ? '#b79a55' : '#757c88';
    g.beginPath();
    g.moveTo(h1[0] + dx * 2 - dy * 3, h1[1] + dy * 2 + dx * 3);
    g.lineTo(h1[0] + dx * 2 + dy * 3, h1[1] + dy * 2 - dx * 3);
    g.stroke();
  } else if (w === 'club') {
    g.strokeStyle = '#4b4239';
    g.lineWidth = 3.6;
    g.beginPath();
    g.moveTo(h1[0] - dx * 2, h1[1] - dy * 2);
    g.lineTo(h1[0] + dx * 15, h1[1] + dy * 15);
    g.stroke();
    g.fillStyle = '#4b4239';
    g.beginPath();
    g.arc(h1[0] + dx * 15, h1[1] + dy * 15, 3.2, 0, 7);
    g.fill();
  } else if (w === 'bow') {
    // o.bowR / o.bowCol / o.bowTips: the ranger's bow, bigger and darker with each level
    g.strokeStyle = o.bowCol || '#5c5146';
    g.lineWidth = 1.6;
    if (kind === 'shoot') {
      const cx = h1[0] - 5,
        cy = h1[1],
        r = o.bowR || 12,
        e1 = [cx + r * Math.cos(-1.15), cy + r * Math.sin(-1.15)],
        e2 = [cx + r * Math.cos(1.15), cy + r * Math.sin(1.15)];
      g.beginPath();
      g.arc(cx, cy, r, -1.15, 1.15);
      g.stroke();
      if (o.bowTips) {
        g.fillStyle = '#b79a55';
        g.fillRect(e1[0] - 1, e1[1] - 1, 2, 2);
        g.fillRect(e2[0] - 1, e2[1] - 1, 2, 2);
      }
      g.strokeStyle = 'rgba(170,170,170,.5)';
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(e1[0], e1[1]);
      g.lineTo(h2[0], h2[1]);
      g.lineTo(e2[0], e2[1]);
      g.stroke();
      if (o.k > 0.15) {
        g.strokeStyle = '#8d8678';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(h2[0], h2[1]);
        g.lineTo(h1[0] + 5, h1[1]);
        g.stroke();
      }
    } else {
      g.beginPath();
      g.arc(h1[0] - 4, h1[1], (9 * (o.bowR || 12)) / 12, -1.2, 1.2);
      g.stroke();
    }
  }
  if (o.shield) {
    // o.armour (Knight's armour): a broader shield from 1, in the keep's colours from 2, gold-rimmed at 3
    const A = o.armour || 0;
    g.fillStyle = A >= 2 ? o.cape || '#363a44' : '#363a44';
    g.strokeStyle = A >= 3 ? '#b79a55' : '#5c6270';
    g.lineWidth = 1.2;
    g.beginPath();
    g.roundRect(6, -17, A >= 1 ? 7 : 6, 24, 2);
    g.fill();
    g.stroke();
    g.fillStyle = A >= 3 ? '#b79a55' : '#5c6270';
    g.beginPath();
    g.arc(9, -5, 1.6, 0, 7);
    g.fill();
  }
  if (o.hat === 'helm') {
    g.strokeStyle = col;
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(hx, -20, 6.6, PI, 0);
    g.moveTo(hx - 5, -24);
    g.lineTo(hx - 8, -30);
    g.moveTo(hx + 5, -24);
    g.lineTo(hx + 7, -30);
    g.stroke();
  }
  if (o.hat === 'greathelm') {
    // the knight's closed helm with a visor slit and a plume
    g.fillStyle = '#6d7380';
    g.beginPath();
    g.roundRect(hx - 6.2, -27.5, 12.4, 13, 2.5);
    g.fill();
    g.fillStyle = '#16191f';
    g.fillRect(hx - 0.5, -22.6, 6.5, 1.7);
    if (o.armour >= 3) {
      g.fillStyle = '#b79a55';
      g.fillRect(hx - 6.2, -16.4, 12.4, 1.4);
    }
    g.strokeStyle = o.cape || '#6b2a2e';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(hx, -27.5);
    g.quadraticCurveTo(hx - 5, -34, hx - 12, -30.5);
    g.stroke();
  }
  if (o.hat === 'hood') {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(hx - 3, -25.5);
    g.lineTo(hx - 11, -15);
    g.lineTo(hx - 2, -15);
    g.fill();
  }
  if (o.hat === 'crown') {
    g.fillStyle = '#857246';
    g.beginPath();
    g.moveTo(hx - 5.5, -23);
    g.lineTo(hx - 6, -30);
    g.lineTo(hx - 3, -26.5);
    g.lineTo(hx, -31.5);
    g.lineTo(hx + 3, -26.5);
    g.lineTo(hx + 6, -30);
    g.lineTo(hx + 5.5, -23);
    g.closePath();
    g.fill();
  }
  if (o.hat === 'kettle') {
    // an iron kettle hat with a brim, and a feather from archer training level 7
    if (o.plume) {
      g.strokeStyle = '#8a3a34';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(hx - 2, -25);
      g.quadraticCurveTo(hx - 7, -32, hx - 13, -29);
      g.stroke();
    }
    g.fillStyle = '#5c606a';
    g.beginPath();
    g.arc(hx, -21.5, 6.2, PI, 0);
    g.fill();
    g.fillRect(hx - 9, -22, 18, 2);
  }
  if (o.hat === 'cap') {
    g.fillStyle = '#3b3530';
    g.beginPath();
    g.arc(hx, -21, 6.2, PI * 1.05, PI * 1.95);
    g.fill();
    g.fillRect(hx - 1, -23, 9, 2);
  }
  if (o.hat === 'wiz') {
    g.fillStyle = o.robe;
    g.beginPath();
    g.moveTo(hx - 8, -22.5);
    g.lineTo(hx + 7, -22.5);
    g.lineTo(hx - 4, -39);
    g.fill();
  }
  if (o.orb) {
    const oc = o.orbRGB || '170,160,220',
      gr = g.createRadialGradient(h1[0], h1[1], 0, h1[0], h1[1], 14 * o.orb);
    gr.addColorStop(0, `rgba(${oc},.55)`);
    gr.addColorStop(1, `rgba(${oc},0)`);
    g.fillStyle = gr;
    g.fillRect(h1[0] - 16 * o.orb, h1[1] - 16 * o.orb, 32 * o.orb, 32 * o.orb);
    g.fillStyle = o.orbCore || '#a69fd0';
    g.beginPath();
    g.arc(h1[0], h1[1], 2.2 * (o.orbR || 1), 0, 7);
    g.fill();
  }
  if (o.eye) {
    g.fillStyle = o.eye;
    g.beginPath();
    g.arc(hx + 2.6, -20.2, o.eyeR || 1.1, 0, 7);
    g.fill();
  }
  g.restore();
}
function keg(g, x, y, ang, lit) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.fillStyle = '#3a2a1c';
  g.beginPath();
  g.roundRect(-6, -8, 12, 16, 3);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.fillRect(-1, -8, 1.2, 16);
  g.fillStyle = '#262a31';
  g.fillRect(-6, -5, 12, 1.8);
  g.fillRect(-6, 3.2, 12, 1.8);
  g.strokeStyle = '#5a5148';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, -8);
  g.quadraticCurveTo(3, -11, 2, -14);
  g.stroke();
  if (lit) {
    const f = 0.7 + rand(0.5),
      gr = g.createRadialGradient(2, -14, 0, 2, -14, 11 * f);
    gr.addColorStop(0, 'rgba(210,150,80,.5)');
    gr.addColorStop(1, 'rgba(210,150,80,0)');
    g.fillStyle = gr;
    g.fillRect(-10, -26, 24, 24);
    g.fillStyle = 'rgba(225,180,110,.95)';
    g.beginPath();
    g.arc(2, -14, 1.4 * f, 0, 7);
    g.fill();
  }
  g.restore();
}
function center(e) {
  if (e.type === 'ram') return [e.x + 50, e.y - 30];
  const lie = Math.abs(Math.sin(e.ang));
  return [e.x, e.y - (23 - 17 * lie) * e.s];
}
function hitE(e, px, py, pad) {
  if (e.type === 'ram')
    return px > e.x - 14 - pad && px < e.x + 106 + pad && py > e.y - 62 - pad && py < e.y + pad;
  const [cx, cy] = center(e),
    dx = px - cx,
    dy = py - cy,
    c = Math.cos(e.ang),
    s = Math.sin(e.ang),
    lx = dx * c + dy * s,
    ly = -dx * s + dy * c;
  return Math.abs(lx) < 9 * e.s + pad && Math.abs(ly) < 24 * e.s + pad;
}
