// Christmas: the snowballs lying on a bank of snow, and the presents left in it (src/season/snow.js; the
// owner's call, 24 Dec: snowballs and snowmen as claude.ai's snow has them, no loose arms, hats or carrots
// lying about any more). A ball is rolled up out of the snow by the pointer sweeping through it, grows as
// it is pushed on, and goes over the end of the bank. Taken up and let go over another, it sits on it, and
// two or three so stacked are a snowman (src/season/snowart.js), who looks at the pointer.
// In the bank's own frame: x along it, y up from its line (negative). In the air, or in a hand, a ball or a
// present is src/season/yard.js's.
import { ballShape, paintColumn } from './snowart.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const PAPER = [['#b3203a', '#f1d27a'], ['#1f6b45', '#f4e2b0'], ['#e9c46a', '#a01f35'], ['#f4ecdf', '#1f6b45'], ['#2b4c8c', '#f4ecdf']];
const SIT = 0.82; // how far apart two stacked balls' middles are, of their two radii
const TALLEST = 4;

// where the pointer is on the screen (the snowmen look at it), and when it last moved
export const eye = { x: 0, y: 0, at: -1 };

export const newBall = (x, y, r) => ({ x, y, px: x, py: y, r, shape: ballShape(), turn: rnd(0, 6.3), vx: 0, sink: 0, under: null, dress: 0, wait: 0, count: 1, look: [0, 0.3] });

// the columns among some balls: each its balls, the lowest first
const columns = (balls) => {
  const out = [];
  for (const b of balls) {
    if (b.under && balls.includes(b.under)) continue;
    const col = [b];
    for (let up = balls.find((o) => o.under === b); up; up = balls.find((o) => o.under === up)) col.push(up);
    out.push(col);
  }
  return out;
};
// a column's face and clothes: put on a moment after its last ball has landed; put on afresh whenever a ball
// joins or leaves. (sx, sy): its frame's (0, 0) on the screen. True while something of it still changes.
const dressUp = (col, k, sx, sy) => {
  const base = col[0], head = col[col.length - 1];
  if (base.count !== col.length) { base.count = col.length; base.dress = 0; base.wait = 18; }
  if (col.length < 2) return false;
  let going = false;
  if (base.wait > 0) { base.wait -= k; going = true; } else if (base.dress < 1) { base.dress = Math.min(1, base.dress + k / 16); going = true; }
  const dx = eye.x - (head.x + sx), dy = eye.y - (head.y + sy), d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / 160);
  const want = eye.at < 0 ? [0, 0.3] : [(dx / d) * far, (dy / d) * far];
  for (const i of [0, 1]) { const m = (want[i] - base.look[i]) * Math.min(1, 0.16 * k); base.look[i] += m; if (Math.abs(m) > 0.002) going = true; }
  return going;
};

/**
 * @param {object} o
 * @param {number} o.W  the bank's length
 * @param {(x: number) => number | null} o.floor  the snow's top at x (null: none to lie on)
 * @param {(items: object[], vx: number) => void} o.spill  these go over the edge
 */
export function makePit({ W, floor, spill }) {
  const balls = [];
  const gifts = [];
  let going = false;

  const step = (k, lean, sx, sy) => {
    going = false;
    for (const col of columns(balls)) {
      const b = col[0], was = b.x;
      if (lean && col.length === 1) b.vx += lean * 0.05 * k;
      if (Math.abs(b.vx) > 0.02) {
        b.x += b.vx * k;
        b.vx *= Math.pow(0.93, k);
        going = true;
        // (rolled against another: on to it goes the push)
        for (const o of balls) {
          if (o === b || o.under || Math.abs(o.x - b.x) >= (o.r + b.r) * 0.9 || Math.sign(o.x - b.x) !== Math.sign(b.vx)) continue;
          if (!balls.some((t) => t.under === o)) o.vx = b.vx * 0.8;
          b.x = o.x - Math.sign(b.vx) * (o.r + b.r) * 0.9;
          b.vx = 0;
        }
      } else b.vx = 0;
      b.turn += (b.x - was) / b.r;
      // over the end, or no snow under it any more
      const f = floor(b.x);
      if (b.x < 0 || b.x > W || f === null) {
        for (const o of col) balls.splice(balls.indexOf(o), 1);
        spill(col, Math.sign(b.vx || (b.x < W / 2 ? -1 : 1)) * Math.min(5, Math.max(1.1, Math.abs(b.vx))));
        continue;
      }
      // (it lies where it came down: the snow may grow up round it, and lets it down if taken away)
      const rest = f + b.sink - b.r + 1;
      if (b.y < rest - 0.05) { b.y = Math.min(rest, b.y + 2.4 * k); going = true; }
      else if (b.fresh) { b.y = rest; }
      // (never snowed under: past a third of its height it rides up on it)
      const top = f - b.r * 0.34;
      if (b.y > top + 0.05) { b.y += (top - b.y) * Math.min(1, 0.1 * k); going = true; }
      b.fresh = false;
      for (let i = 1; i < col.length; i++) {
        const o = col[i], u = col[i - 1], tx = u.x, ty = u.y - (u.r + o.r) * SIT, e = Math.min(1, 0.3 * k);
        if (Math.abs(tx - o.x) + Math.abs(ty - o.y) > 0.1) going = true;
        o.x += (tx - o.x) * e;
        o.y += (ty - o.y) * e;
      }
      if (dressUp(col, k, sx, sy)) going = true;
    }
    for (const p of gifts) {
      const f = floor(p.x);
      if (f === null && (p.x < 0 || p.x > W)) p.x = Math.max(14, Math.min(W - 14, p.x));
      const rest = (f ?? 0) + p.h * 0.15 - p.h / 2;
      if (Math.abs(p.vx) > 0.02) { p.x = Math.max(10, Math.min(W - 10, p.x + p.vx * k)); p.vx *= Math.pow(0.8, k); going = true; }
      if (Math.abs(p.y - rest) > 0.1) { p.y += (rest - p.y) * Math.min(1, 0.4 * k); going = true; }
      if (Math.abs(p.angle) > 0.13) { p.angle *= Math.pow(0.86, k); going = true; }
    }
  };

  const colOf = (b) => columns(balls).find((c) => c.includes(b));
  // what is under (x, y): a ball (with all that stands on it), or a present
  const hit = (x, y) => {
    for (let i = gifts.length - 1; i >= 0; i--) {
      const p = gifts[i];
      if (Math.abs(x - p.x) <= p.w / 2 + 4 && Math.abs(y - p.y) <= p.h / 2 + 5) return { item: p };
    }
    let best = null;
    for (const b of balls) { const d = Math.hypot(x - b.x, y - b.y); if (d <= Math.max(b.r + 4, 12) && (!best || d < best.d)) best = { d, item: b }; }
    return best;
  };
  // taken out of the snow, with what stands on it
  const release = (it) => {
    if (it.type === 'gift') { gifts.splice(gifts.indexOf(it), 1); return [it]; }
    const col = colOf(it), items = col.slice(col.indexOf(it));
    for (const b of items) balls.splice(balls.indexOf(b), 1);
    // (a snowman taken up by his foot keeps his face on; a part of one starts bare)
    if (it.under) { it.under = null; it.count = 0; }
    return items;
  };
  // would `lead`, its middle at (x, y) on its way down by dy, come to lie here? The ball it lands on, or true
  // for the snow, or null
  const lands = (lead, x, y, dy, many) => {
    if (x < 0 || x > W) return null;
    if (lead.type !== 'gift') {
      let on = null;
      for (const col of columns(balls)) {
        const t = col[col.length - 1], reach = t.r + lead.r;
        if (col.length + many > TALLEST || Math.abs(x - t.x) > Math.max(9, reach * 0.62)) continue;
        // (above it, or just come through its top)
        if (y - dy > t.y || y < t.y - reach * SIT - 2) continue;
        if (!on || t.y < on.y) on = t;
      }
      if (on) return on;
    }
    const f = floor(x);
    if (f === null) return null;
    const half = lead.type === 'gift' ? lead.h / 2 : lead.r;
    return y + half >= f && (y + half - dy <= f + 3 || y <= 4) ? true : null;
  };
  const accept = (items, on, vx) => {
    const lead = items[0];
    if (lead.type === 'gift') { lead.vx = vx * 0.5; gifts.push(lead); going = true; return; }
    lead.under = on === true ? null : on;
    lead.vx = on === true ? vx * 0.55 : 0;
    if (on === true) { lead.sink = Math.min(4, lead.r * 0.2); lead.fresh = true; }
    balls.push(...items);
    going = true;
  };
  const add = (x, r) => { const f = floor(x) ?? 0; const b = newBall(x, f - r + 1, r); balls.push(b); going = true; return b; };
  const lone = (b) => !b.under && !balls.some((o) => o.under === b);

  // presents lying in it from the start: [from, to] shares of the length, how many
  let paper = Math.floor(Math.random() * PAPER.length);
  const giveGifts = (zones, each) => {
    for (const [a, b] of zones) for (let i = 0; i < each; i++) {
      const w = 24, h = 20;
      gifts.push({ type: 'gift', x: W * (a + (b - a) * ((i + rnd(0.2, 0.8)) / each)), y: -10, px: 0, py: 0, w, h, vx: 0, angle: rnd(-0.12, 0.12), paper: PAPER[paper++ % PAPER.length] });
    }
    going = true;
  };

  const draw = (g, ox, oy) => {
    for (const col of columns(balls)) paintColumn(g, col, ox, oy, col[0].dress, col[0].look);
  };
  const drawGifts = (g, ox, oy) => { for (const p of gifts) paintGift(g, p, ox, oy); };
  // how far up from the line it all reaches
  const height = () => {
    let h = 0;
    for (const b of balls) h = Math.max(h, b.r * 1.1 - b.y);
    for (const p of gifts) h = Math.max(h, p.h - p.y);
    return h;
  };
  return {
    balls, gifts, step, hit, release, lands, accept, add, lone, giveGifts, draw, drawGifts, height,
    moving: () => going,
    empty: () => !balls.length && !gifts.length,
    setWidth: (w) => { W = w; for (const b of balls) if (!b.under) b.x = Math.min(b.x, w - 1); for (const p of gifts) p.x = Math.min(p.x, w - 14); },
  };
}

/** What is out of any bank (in a hand, or falling: src/season/yard.js), drawn moved by (ox, oy). */
export function drawToys(g, items, ox, oy) {
  if (items[0].type === 'gift') { paintGift(g, items[0], ox, oy); return; }
  dressUp(items, 1, ox, oy);
  paintColumn(g, items, ox, oy, items[0].dress, items[0].look);
}

function paintGift(g, p, ox, oy) {
  const [paperC, ribbon] = p.paper;
  g.save();
  g.translate(p.x + ox, p.y + oy);
  g.rotate(p.angle);
  g.fillStyle = paperC;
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
  g.restore();
}
