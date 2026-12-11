// Christmas: tinsel draped over something (the flash plays' desk calendar, the coming-soon pages' still
// sign): ropes of short shiny strands on a canvas of its own in the thing (so it moves, turns and
// hides with it), each rope a string of points (src/season/verlet.js) hung between two pins or from
// one; taken hold of and pulled, swaying with a phone's tilt, each strand glinting in its turn. The
// strands are laid once along the ropes (where along a link, which way out, how long) and drawn from
// the ropes' points each frame: a colour a path. Only drawn while it is on the screen.
import { World, rope } from './verlet.js';

export const TINSEL_GOLD = ['#f6d77a', '#d9a520', '#fff1b8', '#a87a12'];
export const TINSEL_RED = ['#d4202c', '#9e1019', '#ff5a52', '#e8c766'];

/**
 * Ropes and strands in a world of their own: what a canvas (below) or a 3D board
 * (src/scene/curtain/CurtainStage.js) draws.
 * @param {{ swags?: number[][], ends?: number[][] }} shape  swags [x0, y0, x1, y1, sag] pinned at both
 *   ends; ends [x, y, length] hanging from a pin (px)
 * @param {object} o
 * @param {number} [o.density]  strands a pixel of rope
 * @param {number[]} [o.len]  a strand's shortest and longest (px)
 * @param {number} [o.link]  a rope's link (px)
 */
/**
 * Swags in scallops along an edge: from (x0, y0) to (x1, y1) in `n` equal swags, each dipping about
 * `depth` px in its middle (a rope's slack is its extra length, and a little extra droops a lot: a
 * rope longer than its span by a share e dips about span * sqrt(3e / 8); here e is worked from the dip).
 */
export function scallops(x0, y0, x1, y1, n, depth) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, span = Math.hypot((x1 - x0) / n, (y1 - y0) / n);
    out.push([x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b, (8 * depth * depth) / (3 * span * span)]);
  }
  return out;
}

export function tinselWorld(shape, { density = 2, len = [4, 9], link = 14, colours = TINSEL_GOLD } = {}) {
  const world = new World({ gravity: 0.38, damping: 0.982, iterations: 6 });
  const ropes = [];
  for (const [x0, y0, x1, y1, sag = 0.15] of shape.swags ?? []) {
    ropes.push(rope(world, x0, y0, x1, y1, Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / link)), sag));
  }
  for (const [x, y, l] of shape.ends ?? []) {
    const n = Math.max(3, Math.round(l / link));
    const pts = [world.point(x, y, { pinned: true })];
    for (let i = 1; i <= n; i++) pts.push(world.point(x + (Math.random() - 0.5) * 2, y + (l * i) / n));
    for (let i = 0; i < n; i++) world.stick(pts[i], pts[i + 1], l / n, 1);
    ropes.push(pts);
  }
  // the strands: on a link (a, b), t along it, out at an angle (rather down than up), its length
  const strands = [];
  for (const pts of ropes) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const m = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) * density));
      for (let j = 0; j < m; j++) {
        const th = Math.random() * Math.PI * 2;
        const l = len[0] + Math.random() * (len[1] - len[0]);
        strands.push({ a, b, t: (j + Math.random()) / m, dx: Math.cos(th) * l, dy: Math.sin(th) * l * 0.9 + l * 0.35, z: Math.random() * 2 - 1, c: (Math.random() * colours.length) | 0, ph: Math.random() * 40, sp: 0.02 + Math.random() * 0.03 });
      }
    }
  }
  // taking hold: the nearest point (not a pin), pulled to the pointer
  const hit = (x, y, r = 18) => {
    const free = world.points.filter((p) => !p.pinned);
    const p = world.nearest(x, y, r, free);
    if (!p) return null;
    let vx = 0, vy = 0, lx = x, ly = y;
    return {
      down() { p.pinned = true; },
      move(nx, ny) { p.x = nx; p.y = ny; vx = nx - lx; vy = ny - ly; lx = nx; ly = ny; },
      up() { p.pinned = false; p.px = p.x - vx; p.py = p.y - vy; },
    };
  };
  // a hand passing through: the points near it pushed along with it
  const brush = (x, y, vx, vy, r = 26) => {
    for (const p of world.points) {
      if (p.pinned) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < r) { const k = (1 - d / r) * 0.6; p.px -= vx * k; p.py -= vy * k; }
    }
  };
  return { world, ropes, strands, hit, brush, colours };
}

/** The strands drawn on a 2D canvas: a path a colour, then the few glinting now. */
export function drawTinsel(g, tw, t, ox = 0, oy = 0) {
  const { strands, colours } = tw;
  g.lineCap = 'round';
  g.lineWidth = 1.15;
  for (let c = 0; c < colours.length; c++) {
    g.strokeStyle = colours[c];
    g.beginPath();
    for (const s of strands) {
      if (s.c !== c) continue;
      const x = s.a.x + (s.b.x - s.a.x) * s.t + ox, y = s.a.y + (s.b.y - s.a.y) * s.t + oy;
      g.moveTo(x, y);
      g.lineTo(x + s.dx, y + s.dy);
    }
    g.stroke();
  }
  if (t === null) return;
  g.strokeStyle = '#fffbe8';
  g.lineWidth = 1.6;
  g.beginPath();
  for (const s of strands) {
    if (Math.sin(t * s.sp + s.ph) < 0.97) continue;
    const x = s.a.x + (s.b.x - s.a.x) * s.t + ox, y = s.a.y + (s.b.y - s.a.y) * s.t + oy;
    g.moveTo(x, y);
    g.lineTo(x + s.dx, y + s.dy);
  }
  g.stroke();
}

/**
 * Tinsel draped over an element: a canvas in it reaching `pad` px past each side.
 * @param {HTMLElement} host
 * @param {(w: number, h: number) => { swags?: number[][], ends?: number[][] }} shape  in the host's px
 *   from its top left corner (for its size now)
 * @returns {() => void} cleanup
 */
export function setupTinsel(host, shape, { reduced, lite, pointer, tilt, pad = 44, colours = TINSEL_GOLD, className = '' }) {
  if (getComputedStyle(host).position === 'static') host.classList.add('xmas-pile-host');
  const canvas = document.createElement('canvas');
  canvas.className = `xmas-tinsel ${className}`.trim();
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const g = canvas.getContext('2d');
  let tw = null, W = 0, H = 0, dpr = 1, seen = false, lean = 0, raf = 0, last = 0, t = 0;
  const build = () => {
    W = host.clientWidth; H = host.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.75);
    canvas.width = Math.round((W + pad * 2) * dpr);
    canvas.height = Math.round((H + pad * 2) * dpr);
    Object.assign(canvas.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${W + pad * 2}px`, height: `${H + pad * 2}px` });
    const sh = shape(W, H);
    const off = (r) => r.map((v, i) => (i < 4 && (sh.swags?.includes(r)) ? v + pad : v));
    // (into the canvas's own px: every x and y moved by the pad)
    tw = tinselWorld({
      swags: (sh.swags ?? []).map(([x0, y0, x1, y1, sag]) => [x0 + pad, y0 + pad, x1 + pad, y1 + pad, sag]),
      ends: (sh.ends ?? []).map(([x, y, l]) => [x + pad, y + pad, l]),
    }, { density: lite ? 1.1 : 2, colours });
    void off;
    kick();
  };
  const frame = (now) => {
    raf = 0;
    if (!tw || !seen) { last = 0; return; }
    const k = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    t += k;
    tw.world.gravity.x = lean * 0.2;
    tw.world.step(k);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W + pad * 2, H + pad * 2);
    drawTinsel(g, tw, reduced || lite ? null : t);
    // (on: while it moves, and while it glints, unless motion is reduced or the device is a slow one)
    if (tw.world.moving() || !(reduced || lite)) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const kick = () => { raf ||= requestAnimationFrame(frame); };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); });
  io.observe(host);
  const ro = new ResizeObserver(() => { if (Math.abs(host.clientWidth - W) > 2 || Math.abs(host.clientHeight - H) > 2) build(); });
  ro.observe(host);
  const offTilt = tilt((x) => { lean = x; kick(); });
  // (client px to the canvas's own, through whatever turns the host: its box's scale)
  const local = (x, y) => { const r = canvas.getBoundingClientRect(); const sx = r.width / (W + pad * 2) || 1, sy = r.height / (H + pad * 2) || 1; return [(x - r.left) / sx, (y - r.top) / sy]; };
  pointer.add({
    hit(x, y) {
      if (!tw || !seen || (host.checkVisibility && !host.checkVisibility({ visibilityProperty: true, opacityProperty: true }))) return null;
      const [lx, ly] = local(x, y);
      if (lx < 0 || ly < 0 || lx > W + pad * 2 || ly > H + pad * 2) return null;
      const h = tw.hit(lx, ly, 20);
      if (!h) return null;
      return {
        down() { h.down(); kick(); },
        move(nx, ny) { const [mx, my] = local(nx, ny); h.move(mx, my); kick(); },
        up() { h.up(); kick(); },
      };
    },
  });
  // a mouse passing through it brushes it aside
  let px = NaN, py = NaN;
  const onMove = (e) => {
    if (!tw || !seen || e.pointerType !== 'mouse') return;
    const [lx, ly] = local(e.clientX, e.clientY);
    if (!Number.isNaN(px)) { tw.brush(lx, ly, lx - px, ly - py); kick(); }
    px = lx; py = ly;
  };
  if (!reduced) addEventListener('pointermove', onMove, { passive: true });
  build();
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    offTilt();
    removeEventListener('pointermove', onMove);
    canvas.remove();
    host.classList.remove('xmas-pile-host');
  };
}
