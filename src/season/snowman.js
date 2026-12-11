// Christmas (src/season/snow.js): a snowman to be built in the footer's drift, if anyone finds it.
// Snowballs of a few sizes lie in the snow and stack (picked up and dropped on one another, they stay
// on, the one above held by the one below), and the parts lie about among them: arms (curved, branched
// sticks), hats, carrots, coal for buttons and eyes, scarves, boots. A part dropped on a snowball stays
// there, where it was put, and goes where the snowball goes; so does one that touches a snowball as it
// falls or flies, or that a snowball being carried or thrown runs into (as snowballs stick to one another;
// one lying in the snow beside a snowball lying still stays where it lies). Nothing says what to do. In the drift's
// own frame (x across the screen, y up from the footer's top edge: negative), its ground floor(x).

const rnd = (a, b) => a + Math.random() * (b - a);
const PARTS = {
  arm: { w: 48, h: 16 },
  hat: { w: 34, h: 26 },
  carrot: { w: 22, h: 8 },
  coal: { w: 7, h: 7 },
  scarf: { w: 40, h: 14 },
  boot: { w: 24, h: 14 },
  gift: { w: 24, h: 20 },
};
const PAPER = [['#b3203a', '#f1d27a'], ['#1f6b45', '#f4e2b0'], ['#e9c46a', '#a01f35'], ['#f4ecdf', '#1f6b45'], ['#2b4c8c', '#f4ecdf']];

/** (few: a smaller kit, for a strip of snow along a line in a page rather than the footer's drift;
 * gifts: presents lying among the parts, to be picked up and thrown like them; ends: lying only in that
 * share of the width at each end, the middle left clear; sets: with ends, a whole kit (and its gifts) at
 * each end) */
export function makeSnowman({ W, lite, phone, floor, few = false, gifts = 0, none = false, ends = 0, sets = 1 }) {
  const lumps = [];
  const parts = [];
  // (radii: the smallest as large as a middling one was, the middling as a large one was, the large larger still)
  const sizes = few ? (phone || lite ? [16, 12, 10] : [18, 14, 11, 12]) : lite ? [32, 23, 18, 26] : phone ? [34, 24, 19, 30, 21] : [36, 26, 20, 34, 24, 19, 26];
  const add = (type, variant, x, extra = {}) => {
    const { w, h } = PARTS[type];
    parts.push({ type, variant, x, y: -60, px: x, py: -60, angle: rnd(-0.5, 0.5), w, h, on: null, dx: 0, dy: 0, ...extra });
  };
  // spread across the drift, the snowballs among the parts; with ends, only in that share of the width
  // at each end; and with two sets as well, a whole kit at each end (the publication's Write for us)
  const kinds = lite
    ? [['arm', 0], ['arm', 1], ['hat', 0], ['hat', 2], ['carrot', 0], ['scarf', 0], ['boot', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['carrot', 1]]
    : [['arm', 0], ['arm', 1], ['arm', 2], ['arm', 0], ['hat', 0], ['hat', 1], ['hat', 2], ['carrot', 0], ['carrot', 1], ['carrot', 0], ['scarf', 0], ['scarf', 1], ['scarf', 2], ['boot', 0], ['boot', 1], ['boot', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['hat', 1], ['scarf', 0]];
  const kit = few ? [['arm', 0], ['arm', 1], ['hat', 0], ['carrot', 0], ['scarf', 1], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['coal', 0], ['boot', 0]] : kinds.slice(0, phone ? 16 : kinds.length);
  if (none) { sizes.length = 0; gifts = 0; }
  const zones = !ends ? [[0.03, 0.97]] : sets > 1 ? [[0.03, ends], [1 - ends, 0.97]] : [[0.03, ends, 1 - ends, 0.97]];
  let paper = 0;
  for (const z of zones) {
    const slots = [];
    const total = sizes.length + kit.length + gifts;
    for (let i = 0; i < total; i++) {
      const u = (i + Math.random() * 0.6) / total;
      // (one span; or two, the first half of the places in the one, the rest in the other)
      slots.push(W * (z.length === 2 ? z[0] + (z[1] - z[0]) * u : u < 0.5 ? z[0] + (z[1] - z[0]) * (u / 0.5) : z[2] + (z[3] - z[2]) * ((u - 0.5) / 0.5)));
    }
    slots.sort(() => Math.random() - 0.5);
    for (const r of sizes) { const x = slots.pop(); lumps.push({ x, y: -80 - r, px: x, py: -80 - r, r }); }
    if (!none) for (const [type, v] of kit) add(type, v, slots.pop() ?? rnd(20, W - 20));
    for (let i = 0; i < gifts; i++) add('gift', paper++ % PAPER.length, slots.pop() ?? rnd(20, W - 20), { angle: rnd(-0.12, 0.12) });
  }

  let held = null; // a lump or a part being moved

  // snowballs that touch stick together: a cluster of them with one on the ground (or in a hand) holds
  // still where it is, the one in the air too; one dragged away leaves the rest, and those left with
  // nothing under them fall
  const touching = (a, b) => Math.hypot(b.x - a.x, b.y - a.y) <= a.r + b.r + 1;
  const freeze = () => {
    const n = lumps.length, root = lumps.map((_, i) => i);
    const find = (i) => (root[i] === i ? i : (root[i] = find(root[i])));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (touching(lumps[i], lumps[j])) root[find(i)] = find(j);
    const anchored = new Set();
    lumps.forEach((l, i) => { if (l === held || l.y + l.r >= floor(l.x) - 1.5) anchored.add(find(i)); });
    // (alone on the ground counts too: the snow holds it)
    lumps.forEach((l, i) => { l.still = l !== held && anchored.has(find(i)) && (lumps.some((o) => o !== l && touching(o, l)) || l.y + l.r >= floor(l.x) - 1.5); });
  };

  const step = (k, gx) => {
    const g = 0.34 * k * k;
    freeze();
    // snowballs: their own weight, the ground, one another
    for (const l of lumps) {
      if (l === held || l.still) { l.px = l.x; l.py = l.y; continue; }
      const vx = (l.x - l.px) * 0.985, vy = (l.y - l.py) * 0.985;
      l.px = l.x;
      l.py = l.y;
      l.x += vx + gx * 0.4 * k * k;
      l.y += vy + g;
    }
    for (let it = 0; it < 4; it++) {
      for (const l of lumps) {
        const f = floor(l.x);
        if (l.y + l.r > f) {
          l.y = f - l.r;
          l.px += (l.x - l.px) * 0.18; // the snow holds it: it rolls little
        }
        if (l.x < l.r) l.x = l.r; else if (l.x > W - l.r) l.x = W - l.r;
      }
      for (let i = 0; i < lumps.length; i++) for (let j = i + 1; j < lumps.length; j++) {
        const a = lumps[i], b = lumps[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, min = a.r + b.r - 2;
        if (d >= min) continue;
        // (one held, or stuck where it is, does not give way)
        if ((a === held || a.still) && (b === held || b.still)) continue;
        const ma = a === held || a.still ? 0 : a.r * a.r, mb = b === held || b.still ? 0 : b.r * b.r, sum = ma + mb || 1;
        const over = min - d, ux = dx / d, uy = dy / d;
        a.x -= ux * over * (ma / sum);
        a.y -= uy * over * (ma / sum);
        b.x += ux * over * (mb / sum);
        b.y += uy * over * (mb / sum);
        // the one on top sits on the one below: snow on snow does not slide (stacks stand)
        const top = uy > 0 ? a : b;
        if (Math.abs(ux) < 0.85 && top !== held) { top.px = top.x; top.py = top.y; }
      }
    }
    // parts: lying in the snow, or on a snowball (where they were put)
    for (const p of parts) {
      if (p === held) { p.px = p.x; p.py = p.y; continue; }
      if (p.on) { p.x = p.on.x + p.dx; p.y = p.on.y + p.dy; p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * 0.97, vy = (p.y - p.py) * 0.97;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + gx * 0.5 * k * k;
      p.y += vy + g;
      const f = floor(p.x) + p.h * 0.15; // (half sunk in the snow)
      const ground = p.y + p.h / 2 >= f - 0.5;
      if (p.y + p.h / 2 > f) { p.y = f - p.h / 2; p.px += (p.x - p.px) * 0.4; p.angle *= 0.9; }
      if (p.x < 8) p.x = 8; else if (p.x > W - 8) p.x = W - 8;
      // (touching a snowball: it sticks, where it touched; not one lying in the snow by one lying still)
      for (const l of lumps) {
        if (ground && l.still) continue;
        if (Math.hypot(p.x - l.x, p.y - l.y) < l.r + Math.min(p.w, p.h) * 0.5) { p.on = l; p.dx = p.x - l.x; p.dy = p.y - l.y; p.px = p.x; p.py = p.y; break; }
      }
    }
  };

  const moving = () => lumps.some((l) => Math.abs(l.x - l.px) + Math.abs(l.y - l.py) > 0.05) || parts.some((p) => !p.on && Math.abs(p.x - p.px) + Math.abs(p.y - p.py) > 0.05);

  // what is under (x, y): a part first (they are on top), then a snowball
  const hit = (x, y) => {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i], c = Math.cos(-p.angle), s = Math.sin(-p.angle);
      const lx = (x - p.x) * c - (y - p.y) * s, ly = (x - p.x) * s + (y - p.y) * c;
      if (Math.abs(lx) <= p.w / 2 + 5 && Math.abs(ly) <= p.h / 2 + 5) return grabPart(p, x, y);
    }
    for (let i = lumps.length - 1; i >= 0; i--) {
      const l = lumps[i];
      if ((x - l.x) ** 2 + (y - l.y) ** 2 <= (l.r + 3) ** 2) return grabLump(l, x, y);
    }
    return null;
  };
  const grabPart = (p, x, y) => {
    const ox = p.x - x, oy = p.y - y;
    let vx = 0, vy = 0;
    return {
      item: p,
      down() { held = p; p.on = null; parts.push(parts.splice(parts.indexOf(p), 1)[0]); },
      move(nx, ny) { vx = nx + ox - p.x; vy = ny + oy - p.y; p.x = nx + ox; p.y = ny + oy; },
      up() {
        held = null;
        // dropped on a snowball: it stays there, where it was put (the topmost snowball under it)
        let best = null;
        for (const l of lumps) { const d = Math.hypot(p.x - l.x, p.y - l.y); if (d < l.r + Math.min(p.w, p.h) * 0.5 + 4 && (!best || l.y < best.y)) best = l; }
        if (best) { p.on = best; p.dx = p.x - best.x; p.dy = p.y - best.y; }
        else { p.px = p.x - vx; p.py = p.y - vy; }
      },
    };
  };
  const grabLump = (l, x, y) => {
    const ox = l.x - x, oy = l.y - y;
    let vx = 0, vy = 0;
    return {
      item: l,
      down() { held = l; },
      move(nx, ny) { vx = nx + ox - l.x; vy = ny + oy - l.y; l.x = nx + ox; l.y = ny + oy; },
      up() { held = null; l.px = l.x - vx * 0.8; l.py = l.y - vy * 0.8; },
    };
  };

  // (what is carried with one: a snowball, the parts stuck on it)
  const carried = (it) => (lumps.includes(it) ? [it, ...parts.filter((p) => p.on === it)] : [it]);
  // one carried off to another strip of snow (src/season/ground.js): out of this one, with what is on it;
  // into that one, moved by (dx, dy) from this one's frame to its; and taken up there again
  const release = (it) => {
    const items = carried(it);
    if (held === it) held = null;
    for (const x of items) { const list = 'r' in x ? lumps : parts; list.splice(list.indexOf(x), 1); }
    return items;
  };
  const accept = (items, dx, dy) => { for (const x of items) { x.x += dx; x.px += dx; x.y += dy; x.py += dy; ('r' in x ? lumps : parts).push(x); } };
  const grab = (it, x, y) => ('r' in it ? grabLump(it, x, y) : grabPart(it, x, y));

  // (skip: what is drawn elsewhere just now; only: just those)
  const draw = (g, oy, skip = null, only = null) => {
    for (const l of lumps) if (!skip?.includes(l) && (!only || only.includes(l))) paintLump(g, l, oy);
    for (const p of parts) if (!skip?.includes(p) && (!only || only.includes(p))) paintPart(g, p, oy);
  };

  // (the patch grown or shrunk: what is in it stays, inside its new width)
  const setWidth = (w) => { W = w; };
  return { step, draw, hit, moving, lumps, parts, carried, release, accept, grab, setWidth };
}

/** Toys out of any patch (in a hand, or falling: src/season/yard.js), drawn with y moved by oy. */
export function drawToys(g, items, oy = 0) {
  for (const x of items) if ('r' in x) paintLump(g, x, oy);
  for (const x of items) if (!('r' in x)) paintPart(g, x, oy);
}
function paintLump(g, l, oy) {
  const x = l.x, y = l.y + oy;
  const gr = g.createRadialGradient(x - l.r * 0.35, y - l.r * 0.4, l.r * 0.1, x, y, l.r);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.7, '#eef0f6');
  gr.addColorStop(1, '#c9c6d6');
  g.fillStyle = gr;
  g.shadowColor = 'rgba(0,0,0,.25)';
  g.shadowBlur = 4;
  g.shadowOffsetY = 2;
  g.beginPath();
  g.arc(x, y, l.r, 0, Math.PI * 2);
  g.fill();
  g.shadowColor = 'transparent';
}
function paintPart(g, p, oy) {
  g.save();
  g.translate(p.x, p.y + oy);
  g.rotate(p.angle);
  PAINT[p.type](g, p.variant, p);
  g.restore();
}

// ---- the parts, drawn about their middles ----
const PAINT = {
  arm(g, v) {
    g.strokeStyle = ['#5b3a22', '#6e4528', '#4a2f1c'][v];
    g.lineCap = 'round';
    g.lineWidth = 3;
    g.beginPath();
    if (v === 0) { g.moveTo(-24, 4); g.quadraticCurveTo(0, -4, 24, 2); g.moveTo(8, -1); g.lineTo(16, -9); g.moveTo(16, 1); g.lineTo(23, -5); }
    else if (v === 1) { g.moveTo(-24, 0); g.bezierCurveTo(-8, 8, 6, -8, 24, -2); g.moveTo(4, -2); g.lineTo(10, 6); g.moveTo(14, -4); g.lineTo(20, -11); g.moveTo(18, -3); g.lineTo(24, 2); }
    else { g.moveTo(-24, 6); g.lineTo(-4, 0); g.lineTo(10, -2); g.lineTo(24, -8); g.moveTo(-4, 0); g.lineTo(2, -8); g.moveTo(10, -2); g.lineTo(18, 4); }
    g.stroke();
  },
  hat(g, v) {
    if (v === 0) { // a top hat
      g.fillStyle = '#16121a';
      g.fillRect(-11, -13, 22, 20);
      g.fillRect(-17, 5, 34, 5);
      g.fillStyle = '#b3203a';
      g.fillRect(-11, 1, 22, 4);
    } else if (v === 1) { // a bobble hat
      g.fillStyle = '#c8102e';
      g.beginPath();
      g.arc(0, 4, 14, Math.PI, 0);
      g.fill();
      g.fillStyle = '#f4ecdf';
      g.fillRect(-15, 3, 30, 6);
      g.beginPath();
      g.arc(0, -11, 5, 0, Math.PI * 2);
      g.fill();
    } else { // Santa's
      g.fillStyle = '#d1182f';
      g.beginPath();
      g.moveTo(-14, 6);
      g.quadraticCurveTo(-2, -16, 14, -10);
      g.lineTo(13, 6);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(-16, 4, 32, 7);
      g.beginPath();
      g.arc(15, -10, 4, 0, Math.PI * 2);
      g.fill();
    }
  },
  carrot(g, v) {
    g.fillStyle = v ? '#f08a24' : '#ff8c1a';
    g.beginPath();
    g.moveTo(-10, -4);
    g.lineTo(11, 0);
    g.lineTo(-10, 4);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(120,50,0,.5)';
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-4, -2.5); g.lineTo(-4, -0.5); g.moveTo(2, 0.5); g.lineTo(2, 2);
    g.stroke();
    g.strokeStyle = '#3c8d3c';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-10, 0); g.lineTo(-15, -4); g.moveTo(-10, 0); g.lineTo(-15, 3);
    g.stroke();
  },
  coal(g) {
    g.fillStyle = '#1b1715';
    g.beginPath();
    g.arc(0, 0, 3.4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath();
    g.arc(-1, -1, 1, 0, Math.PI * 2);
    g.fill();
  },
  scarf(g, v) {
    const [a, b] = [['#c8102e', '#f4ecdf'], ['#1f6b45', '#e9c46a'], ['#2b4c8c', '#f4ecdf']][v];
    g.fillStyle = a;
    g.fillRect(-20, -4, 40, 8);
    g.fillRect(8, 2, 8, 14);
    g.fillStyle = b;
    for (let x = -18; x < 20; x += 8) g.fillRect(x, -4, 3, 8);
    g.fillRect(8, 8, 8, 2.5);
    g.strokeStyle = a;
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 9; x <= 15; x += 2) { g.moveTo(x, 16); g.lineTo(x, 19); }
    g.stroke();
  },
  gift(g, v) {
    const [paper, ribbon] = PAPER[v % PAPER.length];
    g.fillStyle = paper;
    g.fillRect(-12, -10, 24, 20);
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(-12, 6, 24, 4);
    g.fillStyle = ribbon;
    g.fillRect(-2.2, -10, 4.4, 20);
    g.fillRect(-12, -2.2, 24, 4.4);
    g.beginPath();
    g.ellipse(-4, -12, 4.2, 2.6, -0.5, 0, Math.PI * 2);
    g.ellipse(4, -12, 4.2, 2.6, 0.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.fillRect(-12, -10, 24, 2);
  },
  boot(g, v) {
    g.fillStyle = v ? '#2a1c14' : '#6b3f22';
    g.beginPath();
    g.moveTo(-10, -7);
    g.lineTo(-2, -7);
    g.lineTo(-2, 0);
    g.quadraticCurveTo(12, 0, 12, 5);
    g.lineTo(12, 7);
    g.lineTo(-10, 7);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)';
    g.fillRect(-10, 4, 22, 2);
  },
};
