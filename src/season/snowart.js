// Christmas: how the snow looks (the owner's call, 24 Dec: as the snow on claude.ai's new chat, drawn here
// from scratch). Cut from paper: one flat off-white with a fine grain in it, no gloss; flakes are little
// torn scraps; a snowball is not quite round; two stacked are a snowman, with coal for eyes, a carrot and
// twigs for arms, three have a scarf as well; and he looks at the pointer.

export const SNOW = '#e9e8e5';
const CORAL = '#dc6a4a', CORAL_DARK = '#bd5236', TWIG = '#7d6a5e', COAL = '#33302f';

// the paper: a small tile of grain, the same for everything that is snow
// (on a light page it is whiter, its grain finer, and it has a faint edge to be seen by)
let light = false;
const tiles = [null, null];
/** @returns {boolean} whether that is a change (all the snow is to be drawn again) */
export const onLightPage = (is) => { const was = light; light = is; return was !== is; };
/** the edge of what has just been filled, on a light page */
export const edge = (g) => { if (!light) return; g.strokeStyle = 'rgba(112,72,92,.22)'; g.lineWidth = 1; g.stroke(); };
export const paper = (g) => {
  let tile = tiles[+light];
  if (!tile) {
    const S = 160;
    tile = tiles[+light] = document.createElement('canvas');
    tile.width = tile.height = S;
    const t = tile.getContext('2d');
    t.fillStyle = light ? '#fbf9fa' : SNOW;
    t.fillRect(0, 0, S, S);
    // (a few wide soft patches, then the grain; both laid again over the edges, so the tile has no seam)
    const each = (x, y, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) f(x + dx, y + dy); };
    for (let i = 0; i < 9; i++) {
      const x = Math.random() * S, y = Math.random() * S, r = 18 + Math.random() * 26, dark = i % 2;
      each(x, y, (px, py) => {
        const gr = t.createRadialGradient(px, py, 0, px, py, r);
        gr.addColorStop(0, dark ? 'rgba(196,190,194,.2)' : 'rgba(255,255,255,.3)');
        gr.addColorStop(1, dark ? 'rgba(196,190,194,0)' : 'rgba(255,255,255,0)');
        t.fillStyle = gr;
        t.fillRect(px - r, py - r, r * 2, r * 2);
      });
    }
    for (let i = 0; i < 1500; i++) {
      t.fillStyle = Math.random() < 0.55 ? `rgba(150,147,146,${(0.08 + Math.random() * 0.2) * (light ? 0.6 : 1)})` : `rgba(255,255,255,${0.2 + Math.random() * 0.45})`;
      const s = 0.5 + Math.random() * 0.9;
      t.fillRect(Math.random() * S, Math.random() * S, s, s);
    }
  }
  return g.createPattern(tile, 'repeat');
};

// ---- the flakes: scraps, drawn once and stamped, turned ----
export const FLAKES = 6;
/** on a dark page as the snow is; on a light one (the second set) a shade darker, to be seen on it */
let sets = null;
export const flakeSprites = () => (sets ||= [SNOW, '#cbc4c6'].map(cutOut));
const cutOut = (color) => {
  const scraps = [];
  for (let i = 0; i < FLAKES; i++) {
    const c = document.createElement('canvas');
    c.width = c.height = 24;
    const g = c.getContext('2d'), n = 5 + (i % 3), flat = 0.5 + Math.random() * 0.4;
    g.translate(12, 12);
    g.fillStyle = color;
    g.beginPath();
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, r = 6.5 + Math.random() * 4.5;
      g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * flat);
    }
    g.closePath();
    g.fill();
    scraps.push(c);
  }
  return scraps;
};

// ---- a snowball ----
/** its outline's share of its radius, all round: not quite a circle, each its own */
export const ballShape = () => {
  const n = 11, out = [], a = Math.random() * 6.3, b = Math.random() * 6.3;
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; out.push(1 + 0.03 * Math.sin(2 * t + a) + 0.022 * Math.sin(3 * t + b) + (Math.random() - 0.5) * 0.035); }
  return out;
};
const outline = (g, shape, r) => {
  const n = shape.length, at = (i) => { const k = ((i % n) + n) % n, t = (k / n) * Math.PI * 2; return [Math.cos(t) * r * shape[k], Math.sin(t) * r * shape[k]]; };
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const [x0, y0] = at(i), [x1, y1] = at(i + 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (!i) { const [xp, yp] = at(-1); g.moveTo((xp + x0) / 2, (yp + y0) / 2); }
    g.quadraticCurveTo(x0, y0, mx, my);
  }
  g.closePath();
};
const paintBall = (g, b, x, y) => {
  g.save();
  g.translate(x, y);
  // (its shade stays below while the ball turns)
  const gr = g.createRadialGradient(-b.r * 0.25, -b.r * 0.35, b.r * 0.45, 0, 0, b.r * 1.08);
  gr.addColorStop(0, 'rgba(92,84,96,0)');
  gr.addColorStop(1, 'rgba(92,84,96,.2)');
  g.rotate(b.turn);
  outline(g, b.shape, b.r);
  g.fillStyle = paper(g);
  g.fill();
  edge(g);
  g.rotate(-b.turn);
  g.fillStyle = gr;
  g.save();
  g.rotate(b.turn);
  outline(g, b.shape, b.r);
  g.restore();
  g.fill();
  g.restore();
};

// ---- the snowman: what two or three stacked balls wear ----
const pop = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
const twig = (g, x, y, r, side, s) => {
  g.save();
  g.translate(x + side * r * 0.86, y - r * 0.05);
  g.scale(side * s, s);
  g.strokeStyle = TWIG;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = Math.max(1.2, r * 0.13);
  const l = r * 0.74;
  g.beginPath();
  g.moveTo(-l * 0.25, l * 0.1);
  g.quadraticCurveTo(l * 0.45, l * 0.1, l * 0.8, -l * 0.55);
  g.moveTo(l * 0.55, -l * 0.18);
  g.lineTo(l * 1.05, -l * 0.3);
  g.moveTo(l * 0.62, -l * 0.28);
  g.lineTo(l * 0.45, -l * 0.72);
  g.stroke();
  g.restore();
};
const face = (g, x, y, r, gx, gy, s) => {
  // (the whole face slides round the head towards what he looks at)
  const fx = x + gx * r * 0.34, fy = y - r * 0.12 + gy * r * 0.2;
  g.fillStyle = COAL;
  for (const side of [-1, 1]) {
    // (the eye on the far side of a turned head is seen narrower)
    const thin = 1 - Math.max(0, side * gx) * 0.35;
    g.beginPath();
    g.ellipse(fx + side * r * 0.33 * (1 - Math.abs(gx) * 0.18), fy - r * 0.14, r * 0.105 * thin * s, r * 0.125 * s, 0, 0, Math.PI * 2);
    g.fill();
  }
  // the carrot: foreshortened when he looks out at you, long when he looks aside
  const tx = gx * r * 0.95 + r * 0.08, ty = r * 0.26 + gy * r * 0.42;
  const d = Math.hypot(tx, ty) || 1, nx = -ty / d, ny = tx / d, w = r * 0.15 * s;
  const bx = fx, by = fy + r * 0.12;
  g.fillStyle = CORAL;
  g.beginPath();
  g.moveTo(bx + nx * w, by + ny * w);
  g.quadraticCurveTo(bx - (tx / d) * w * 1.3, by - (ty / d) * w * 1.3, bx - nx * w, by - ny * w);
  g.lineTo(bx + tx * s, by + ty * s);
  g.closePath();
  g.fill();
};
const scarf = (g, top, below, s) => {
  const r = Math.min(top.r, below.r), x = (top.x + below.x) / 2;
  const y = below.y - below.r * 0.74;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  // the end that hangs, then the turn round the neck over it
  g.fillStyle = CORAL_DARK;
  g.beginPath();
  g.moveTo(r * 0.12, r * 0.05);
  g.lineTo(r * 0.56, r * 0.0);
  g.lineTo(r * 0.72, r * 0.95);
  g.lineTo(r * 0.28, r * 1.02);
  g.closePath();
  g.fill();
  g.fillStyle = CORAL;
  g.beginPath();
  g.moveTo(-r * 0.86, -r * 0.2);
  g.quadraticCurveTo(0, r * 0.12, r * 0.86, -r * 0.24);
  g.lineTo(r * 0.84, r * 0.12);
  g.quadraticCurveTo(0, r * 0.46, -r * 0.84, r * 0.14);
  g.closePath();
  g.fill();
  g.restore();
};

/** A column of snowballs, the lowest first, moved by (ox, oy); `look`: [x, y] each -1 to 1. */
export function paintColumn(g, balls, ox, oy, dress, look) {
  const n = balls.length;
  const s = n > 1 && dress > 0 ? pop(dress) : 0;
  const at = balls.map((b) => ({ x: b.x + ox, y: b.y + oy, r: b.r }));
  if (s) { const a = at[n - 2]; for (const side of [-1, 1]) twig(g, a.x, a.y, a.r, side, s); }
  balls.forEach((b, i) => paintBall(g, b, at[i].x, at[i].y));
  if (!s) return;
  if (n > 2) scarf(g, at[n - 1], at[n - 2], s);
  const h = at[n - 1];
  face(g, h.x, h.y, h.r, look[0], look[1], s);
}
