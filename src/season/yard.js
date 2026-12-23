// Christmas: every bank of snow on the page (src/season/snow.js), and the snowballs and presents between them.
// One taken up leaves its bank (with whatever stands on it) and is carried anywhere on the page, drawn
// over it; let go, it falls (thrown, it flies) until it comes down on a bank's snow, or on a snowball
// lying there, from above, and is that bank's: no edges but those. In the air it is in the page's own
// frame, so the page scrolling carries it; each bank has its own frame (x along it, y up from its line).
// A snowball that finds nothing under it falls out of the page; a present goes back where it came from.
//
// A bank: { pit, live(), origin() -> [x, y] on the screen of its frame's (0, 0), kick() }.
import { drawToys } from './snowman.js';

const yards = new Set();
const walls = new Set(); // { el, r: [left, top, right, bottom] in the page }: what toys cannot go through
const air = []; // { items, lead, held, vx, vy }: toys in a hand or falling, in the page's frame
const G = 0.34, FALL = 18;

/** @returns {() => void} the patch taken off again */
export function addYard(yard) {
  yards.add(yard);
  return () => { yards.delete(yard); };
}

/** A wall: an element no toy, carried or flying, can go through (the owner's call, 11 Dec: the publication's All the pieces). */
export function addWall(el) {
  const w = { el, r: null };
  walls.add(w);
  return () => { walls.delete(w); };
}
// (where the walls are in the page: read as a toy is taken up, and as the window changes)
const measureWalls = () => { for (const w of walls) { const r = w.el.getBoundingClientRect(); w.r = r.width ? [r.left + scrollX, r.top + scrollY, r.right + scrollX, r.bottom + scrollY] : null; } };
addEventListener('resize', () => { if (air.length) measureWalls(); });
// a toy kept out of the walls: pushed back out the side it came from (from (px, py)); flying, it bounces off
// (the whole way it went this step, not only where it ended: a hand swept right past a wall leaves the
// toy at the side it met; it gets by only by going round)
const fend = (a, px, py) => {
  const it = a.lead, p = 'r' in it ? it.r : Math.max(it.w, it.h) * 0.4;
  for (const w of walls) {
    if (!w.r) continue;
    const L = w.r[0] - p, T = w.r[1] - p, R = w.r[2] + p, B = w.r[3] + p;
    const dx = it.x - px, dy = it.y - py;
    // where the way from (px, py) enters the wall, if it does (Liang-Barsky)
    let t0 = 0, t1 = 1, side = null, hit = true;
    for (const [q, d, s] of [[-dx, px - L, 'L'], [dx, R - px, 'R'], [-dy, py - T, 'T'], [dy, B - py, 'B']]) {
      if (q === 0) { if (d < 0) hit = false; continue; }
      const t = d / q;
      // (>=: a toy left on a side, moving in from it, is entering by it)
      if (q < 0) { if (t >= t0) { t0 = t; side = s; } } else if (t < t1) t1 = t;
    }
    if (!hit || t0 > t1) continue;
    let x, y;
    if (!side) {
      // (inside already: out by the nearest side)
      const [d, axis] = [[T - it.y, 'y'], [B - it.y, 'y'], [L - it.x, 'x'], [R - it.x, 'x']].sort((m, n) => Math.abs(m[0]) - Math.abs(n[0]))[0];
      x = it.x + (axis === 'x' ? d : 0); y = it.y + (axis === 'y' ? d : 0);
    } else if (side === 'L' || side === 'R') {
      // (stopped at the side; it slides on along it)
      x = side === 'L' ? L : R; y = it.y;
      a.vx = (side === 'L' ? -1 : 1) * Math.abs(a.vx) * 0.4;
    } else {
      x = it.x; y = side === 'T' ? T : B;
      a.vy = side === 'T' ? Math.min(0, a.vy) : Math.abs(a.vy) * 0.3;
    }
    move(a.items, x - it.x, y - it.y);
  }
};

// the canvas over the page the toys out of their patches are drawn on: there while there are any
let lift = null, raf = 0, last = 0;
const dpr = () => Math.min(devicePixelRatio || 1, 1.5);
const paint = () => {
  if (!air.length) { lift?.canvas.remove(); lift = null; return; }
  if (!lift) {
    const canvas = document.createElement('canvas');
    canvas.className = 'xmas-lift';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    lift = { canvas, g: canvas.getContext('2d'), w: 0, h: 0, k: 0 };
  }
  const w = innerWidth, h = innerHeight, k = dpr();
  if (lift.w !== w || lift.h !== h || lift.k !== k) {
    lift.w = w; lift.h = h; lift.k = k;
    lift.canvas.width = Math.round(w * k);
    lift.canvas.height = Math.round(h * k);
    Object.assign(lift.canvas.style, { width: `${w}px`, height: `${h}px` });
  }
  const g = lift.g;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, w, h);
  g.translate(-scrollX, 0);
  for (const a of air) drawToys(g, a.items, 0, -scrollY);
};
const move = (items, dx, dy) => { for (const x of items) { x.x += dx; x.px += dx; x.y += dy; x.py += dy; } };

const frame = (now) => {
  raf = 0;
  const k = last ? Math.min(2, (now - last) / (1000 / 60)) : 1;
  last = now;
  for (let i = air.length - 1; i >= 0; i--) {
    const a = air[i];
    if (a.held) continue;
    a.vy = Math.min(FALL, a.vy + G * k * k);
    a.vx *= 0.99;
    const ox0 = a.lead.x, oy0 = a.lead.y;
    let dx = a.vx * k;
    // (a present stays on the page at its sides; a snowball falls on past them)
    const wall = innerWidth + scrollX - 8, gift = a.lead.type === 'gift';
    if (gift && (a.lead.x + dx < scrollX + 8 || a.lead.x + dx > wall)) { a.vx = -a.vx * 0.4; dx = 0; }
    const dy = a.vy * k;
    move(a.items, dx, dy);
    if (!gift) for (const b of a.items) b.turn += dx / b.r;
    // onto a bank's snow, or a snowball on it, from above
    for (const q of yards) {
      if (!q.live()) continue;
      const [ox, oy] = q.origin();
      const on = q.pit.lands(a.lead, a.lead.x - scrollX - ox, a.lead.y - scrollY - oy, Math.max(0, dy), a.items.length);
      if (!on) continue;
      move(a.items, -ox - scrollX, -oy - scrollY);
      q.pit.accept(a.items, on, a.vx);
      q.kick();
      air.splice(i, 1);
      break;
    }
    if (air[i] === a && walls.size) fend(a, ox0, oy0);
    // (down past the foot of the page with nothing under it)
    if (air[i] === a && a.lead.y > document.documentElement.scrollHeight + 60) {
      air.splice(i, 1);
      const q = a.home;
      if (gift && q) { a.lead.x = 40 + Math.random() * 60; a.lead.y = -20; q.pit.accept(a.items, true, 0); q.kick(); }
    }
  }
  paint();
  if (air.some((a) => !a.held)) raf = requestAnimationFrame(frame);
  else last = 0;
};
const kick = () => { raf ||= requestAnimationFrame(frame); };
addEventListener('scroll', () => { if (air.length) paint(); }, { passive: true });

/** Snowballs gone over the end of their bank: in its frame still, on their way down now. */
export function launch(yard, items, vx) {
  const [x0, y0] = yard.origin();
  move(items, x0 + scrollX, y0 + scrollY);
  air.push({ items, lead: items[0], held: false, vx, vy: 0.4, home: yard });
  kick();
}

/**
 * What is taken up from a bank (`item`, from its pit's hit): the pointer's handlers for it.
 * Taken up, it leaves the bank; let go, it falls, or flies as it was thrown.
 */
export function carry(yard, item, lx, ly) {
  let a = null, ox = 0, oy = 0, hist = [];
  return {
    down() {
      const items = yard.pit.release(item);
      yard.kick();
      const [x0, y0] = yard.origin();
      move(items, x0 + scrollX, y0 + scrollY);
      // (held where it was taken: its offset from the hand)
      ox = item.x - (x0 + scrollX + lx); oy = item.y - (y0 + scrollY + ly);
      if (walls.size) measureWalls();
      a = { items, lead: item, held: true, vx: 0, vy: 0, home: yard };
      air.push(a);
      paint();
    },
    move(nx, ny) {
      if (!a) return;
      const px = nx + scrollX, py = ny + scrollY, fx = item.x, fy = item.y;
      move(a.items, px + ox - item.x, py + oy - item.y);
      if (walls.size) fend(a, fx, fy);
      hist.push([px, py, performance.now()]);
      if (hist.length > 5) hist.shift();
      paint();
    },
    up() {
      if (!a) return;
      // (thrown: as fast as the hand was going at the end, a little less; only its last moves count, so a
      // hand that stopped before letting go throws nothing)
      const now = performance.now();
      hist = hist.filter((h) => now - h[2] <= 100);
      if (hist.length > 1) {
        const [x0, y0, t0] = hist[0], [x1, y1, t1] = hist[hist.length - 1], dt = Math.max(16, t1 - t0) / (1000 / 60);
        a.vx = Math.max(-24, Math.min(24, ((x1 - x0) / dt) * 0.8));
        a.vy = Math.max(-24, Math.min(FALL, ((y1 - y0) / dt) * 0.8));
      }
      a.held = false;
      kick();
    },
  };
}
