// Christmas (src/season/christmas.js): presents lying along the foot of a block of the page (the footer,
// the publication's newsletter, the Core team's film), in a few heaps as they would be left under a tree:
// picked up, thrown and dropped (src/season/verlet.js), sliding with a phone's tilt; and, for the footer,
// a string of lights across its top (src/season/lights.js). One canvas over the block, drawn only while
// the block is on the screen.
import { World } from './verlet.js';
import { garland } from './lights.js';
import { drawPresent } from './snow.js';

const PAPER = [['#b3203a', '#f1d27a'], ['#1f6b45', '#f4e2b0'], ['#e9c46a', '#a01f35'], ['#f4ecdf', '#1f6b45'], ['#7a2c5e', '#e9c46a'], ['#2b4c8c', '#f4ecdf'], ['#c8102e', '#1f6b45']];

/**
 * @param {HTMLElement} el  the block
 * @param {object} o
 * @param {Array<[number, number]>} o.heaps  where along the foot (0-1) and how many in each heap
 * @param {boolean} [o.lights]  a string of lights across its top
 * @param {number} [o.scale]  the presents' size (1: the footer's)
 * @returns {() => void}
 */
export function setupPile(el, { reduced, lite, phone, pointer, tilt, heaps, lights: withLights = false, scale = 1, foot = 6 }) {
  if (!el) return () => {};
  if (getComputedStyle(el).position === 'static') el.classList.add('xmas-pile-host');
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-pile';
  canvas.setAttribute('aria-hidden', 'true');
  el.append(canvas);
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, lights = null;
  const world = new World({ gravity: 0.36 });
  const presents = [];
  const build = () => {
    W = el.clientWidth;
    H = el.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (withLights) {
      const n = W < 700 ? 4 : W < 1200 ? 6 : 8, peaks = [];
      for (let i = 0; i <= n; i++) peaks.push([(W * i) / n, i % 2 ? 18 : 8]);
      lights = garland(peaks, { sag: phone ? 0.2 : 0.24, per: phone ? 30 : 38, bulb: phone ? 0.85 : 1 });
    }
    world.floor = () => H - foot;
    world.walls = { left: 6, right: W - 6 };
  };
  build();
  // the heaps: a big one or two below, smaller ones dropped on top, each a little askew
  let k = 0;
  for (const [at, n] of heaps) {
    const x0 = W * at + (Math.random() - 0.5) * W * 0.04;
    for (let i = 0; i < n; i++, k++) {
      const big = i < 2;
      const w = (big ? 52 + Math.random() * 26 : 30 + Math.random() * 18) * scale, h = (big ? 40 + Math.random() * 22 : 24 + Math.random() * 14) * scale;
      const [paper, ribbon] = PAPER[(k * 3 + Math.floor(Math.random() * 2)) % PAPER.length];
      const x = x0 + (big ? (i ? 1 : -1) * (24 + Math.random() * 14) * scale : (Math.random() - 0.5) * 30 * scale);
      presents.push(world.box(Math.max(w, Math.min(W - w, x)), H - 70 * scale - i * 60 * scale - Math.random() * 20, w, h, (Math.random() - 0.5) * 0.5, { paper, ribbon }));
    }
  }

  const local = (x, y) => { const r = el.getBoundingClientRect(); return [x - r.left, y - r.top]; };
  pointer.add({
    hit(x, y) {
      if (!seen) return null;
      const [lx, ly] = local(x, y);
      if (lx < 0 || ly < 0 || lx > W || ly > H) return null;
      const body = world.bodyAt(lx, ly, 6);
      if (body) {
        const corner = world.nearest(lx, ly, 999, body.corners);
        let vx = 0, vy = 0, px = lx, py = ly;
        return {
          down() { corner.pinned = true; corner.x = lx; corner.y = ly; kick(); },
          move(nx, ny) { const [mx, my] = local(nx, ny); corner.x = mx; corner.y = my; vx = mx - px; vy = my - py; px = mx; py = my; kick(); },
          up() { corner.pinned = false; corner.px = corner.x - vx; corner.py = corner.y - vy; kick(); },
        };
      }
      const h = lights?.hit(lx, ly);
      if (!h) return null;
      return { down() { h.down(); kick(); }, move(nx, ny) { const [mx, my] = local(nx, ny); h.move(mx, my); kick(); }, up() { h.up(); kick(); } };
    },
  });

  let lean = 0, seen = false, raf = 0, last = 0, t = 0;
  const offTilt = tilt((x) => { lean = x; kick(); });
  const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) kick(); });
  io.observe(el);
  const kick = () => { if (seen) raf ||= requestAnimationFrame(frame); };
  const frame = (now) => {
    raf = 0;
    if (!seen) return;
    const k2 = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    t += k2;
    world.gravity.x = lean * 0.3;
    world.step(k2);
    if (lights) { lights.world.gravity.x = lean * 0.18; lights.world.step(k2); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    lights?.draw(g, reduced ? 0 : t);
    for (const b of presents) drawPresent(g, b, 0, 0);
    // (going on while the lights twinkle; else only while something still moves)
    if ((lights && !reduced) || world.moving() || lean) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const ro = new ResizeObserver(() => {
    if (Math.abs(el.clientWidth - W) < 2 && Math.abs(el.clientHeight - H) < 2) return;
    const oldH = H;
    build();
    for (const p of world.points) { p.y += H - oldH; p.py += H - oldH; }
    kick();
  });
  ro.observe(el);
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    offTilt();
    canvas.remove();
    el.classList.remove('xmas-pile-host');
  };
}
