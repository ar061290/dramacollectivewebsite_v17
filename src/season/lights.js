// Christmas (src/season/christmas.js): strings of fairy lights, and baubles. A string hangs between
// pins in dips (src/season/verlet.js), its bulbs glowing and twinkling, each in its colour; it can be
// taken hold of and pulled, and it swings back; on a phone it sways with the tilt. `Garland` is one
// such string drawn into any 2D canvas (the top of the screen's, the footer's, the team intro's);
// setupTopLights hangs one along the top of the screen, fixed there as the page scrolls (over the
// curtain between pages, under the top bar), and a pair of baubles under each of the bar's two
// buttons (Apply now, Become a sponsor, or the publication's own in their place).
import { World, rope } from './verlet.js';

// red and warm white only, in no set order; at the New Year warm white and gold (the owner's call, 13 Dec)
const NEW_YEAR = document.documentElement.dataset.season === 'newyear';
const COLOURS = NEW_YEAR ? ['#fff6e2', '#ffc93c'] : ['#ff3b4e', '#fff4dc'];

/**
 * A string of lights across `width`, pinned at `peaks` (x, y pairs), sagging between them by `sag`.
 * @returns {{ world: World, draw: (g, t) => void, hit: (x, y) => object|null }}
 */
export function garland(peaks, { sag = 0.28, per = 34, bulb = 1 } = {}) {
  const world = new World({ gravity: 0.38, damping: 0.985, iterations: 6 });
  const spans = [];
  for (let i = 0; i < peaks.length - 1; i++) {
    const [x0, y0] = peaks[i], [x1, y1] = peaks[i + 1];
    const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / per));
    spans.push(rope(world, x0, y0, x1, y1, n, sag));
  }
  // a bulb on every point but the pins, each its colour and its own twinkle
  const bulbs = [];
  for (const pts of spans) for (let i = 1; i < pts.length - 1; i++) bulbs.push({ p: pts[i], colour: COLOURS[Math.random() < 0.5 ? 0 : 1], phase: Math.random() * 6.28, speed: 0.02 + Math.random() * 0.03 });
  // a glow, drawn once a colour
  const glows = new Map(COLOURS.map((col) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const s = cv.getContext('2d'), gr = s.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, col);
    gr.addColorStop(0.25, `${col}aa`);
    gr.addColorStop(1, `${col}00`);
    s.fillStyle = gr;
    s.fillRect(0, 0, 64, 64);
    return [col, cv];
  }));
  const draw = (g, t, ox = 0, oy = 0) => {
    // the wire
    g.lineWidth = 1.6;
    g.strokeStyle = '#1f2a1f';
    g.lineJoin = 'round';
    for (const pts of spans) {
      g.beginPath();
      g.moveTo(pts[0].x + ox, pts[0].y + oy);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        g.quadraticCurveTo(a.x + ox, a.y + oy, (a.x + b.x) / 2 + ox, (a.y + b.y) / 2 + oy);
      }
      const end = pts[pts.length - 1];
      g.lineTo(end.x + ox, end.y + oy);
      g.stroke();
    }
    // the bulbs: a cap, a glass drop, and the glow round it
    for (const b of bulbs) {
      const tw = 0.62 + 0.38 * Math.sin(t * b.speed + b.phase);
      const x = b.p.x + ox, y = b.p.y + oy + 5 * bulb;
      const r = 26 * bulb * (0.75 + tw * 0.4);
      g.globalAlpha = 0.55 * tw + 0.15;
      g.drawImage(glows.get(b.colour), x - r, y - r, r * 2, r * 2);
      g.globalAlpha = 1;
      g.fillStyle = '#2c2c2c';
      g.fillRect(x - 2 * bulb, y - 6 * bulb, 4 * bulb, 3.5 * bulb);
      g.fillStyle = b.colour;
      g.beginPath();
      g.ellipse(x, y, 3.2 * bulb, 5 * bulb, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)';
      g.beginPath();
      g.ellipse(x - 1 * bulb, y - 1.5 * bulb, 0.9 * bulb, 1.6 * bulb, 0, 0, Math.PI * 2);
      g.fill();
    }
  };
  // taking hold of the string: the nearest point (not a pin), pulled to the pointer
  const hit = (x, y, ox = 0, oy = 0) => {
    const free = world.points.filter((p) => !p.pinned);
    const p = world.nearest(x - ox, y - oy, 16, free);
    if (!p) return null;
    let vx = 0, vy = 0, lx = x, ly = y;
    return {
      down() { p.pinned = true; },
      move(nx, ny) { p.x = nx - ox; p.y = ny - oy; vx = nx - lx; vy = ny - ly; lx = nx; ly = ny; },
      up() { p.pinned = false; p.px = p.x - vx; p.py = p.y - vy; },
    };
  };
  return { world, draw, hit, bulbs };
}

/** A bauble on a short thread from (x, y): its world, and how to draw it. */
function bauble(x, y, len, colour, size) {
  const world = new World({ gravity: 0.4, damping: 0.99, iterations: 4 });
  const pts = [world.point(x, y, { pinned: true })];
  const n = 4;
  for (let i = 1; i <= n; i++) pts.push(world.point(x, y + (len * i) / n));
  for (let i = 0; i < n; i++) world.stick(pts[i], pts[i + 1], len / n);
  const end = pts[n];
  return { world, pts, end, colour, size, anchor: pts[0] };
}
// (the New Year's bulb: one of the strings' lights on a wire of its own, lit, in its glow; drawn once a
// colour and size, and stamped)
const bulbs = new Map();
function bulbArt(colour, size) {
  const key = colour + size;
  if (bulbs.has(key)) return bulbs.get(key);
  const S = Math.ceil(size * 4.5), cv = document.createElement('canvas');
  const k = 2;
  cv.width = cv.height = S * 2 * k;
  const g = cv.getContext('2d');
  g.scale(k, k);
  const c = S, by = S + size * 0.55; // the glass's middle, a little under the canvas's middle
  const glow = g.createRadialGradient(c, by, 0, c, by, S);
  glow.addColorStop(0, `${colour}cc`);
  glow.addColorStop(0.22, `${colour}66`);
  glow.addColorStop(1, `${colour}00`);
  g.fillStyle = glow;
  g.fillRect(0, 0, S * 2, S * 2);
  // the cap, dark, and the glass drop under it, white hot in the middle
  g.fillStyle = '#2a2622';
  g.fillRect(c - size * 0.34, by - size * 1.25, size * 0.68, size * 0.55);
  const glass = g.createRadialGradient(c - size * 0.12, by - size * 0.1, 0, c, by, size * 0.75);
  glass.addColorStop(0, '#ffffff');
  glass.addColorStop(0.45, colour);
  glass.addColorStop(1, colour);
  g.fillStyle = glass;
  g.beginPath();
  g.ellipse(c, by, size * 0.48, size * 0.75, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.beginPath();
  g.ellipse(c - size * 0.17, by - size * 0.25, size * 0.12, size * 0.24, 0, 0, Math.PI * 2);
  g.fill();
  const art = { cv, S, top: by - size * 1.25 };
  bulbs.set(key, art);
  return art;
}
function drawBulb(g, b) {
  const { pts, end, size } = b;
  const colour = b.colour === '#c8102e' ? COLOURS[0] : COLOURS[1];
  g.strokeStyle = '#1f2a1f';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) g.lineTo(p.x, p.y);
  g.stroke();
  const angle = Math.atan2(end.x - pts[pts.length - 2].x, end.y - pts[pts.length - 2].y);
  const art = bulbArt(colour, Math.round(size * 1.15));
  g.save();
  g.translate(end.x, end.y);
  g.rotate(-angle);
  g.drawImage(art.cv, -art.S, -art.top, art.S * 2, art.S * 2);
  g.restore();
}

function drawBauble(g, b) {
  if (NEW_YEAR) { drawBulb(g, b); return; }
  const { pts, end, size, colour } = b;
  g.strokeStyle = 'rgba(240,220,170,.85)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) g.lineTo(p.x, p.y);
  g.stroke();
  const angle = Math.atan2(end.x - pts[pts.length - 2].x, end.y - pts[pts.length - 2].y);
  g.save();
  g.translate(end.x, end.y);
  g.rotate(-angle);
  g.fillStyle = '#c9a648';
  g.fillRect(-size * 0.22, -1, size * 0.44, size * 0.3);
  const gr = g.createRadialGradient(-size * 0.35, size * 0.55, size * 0.1, 0, size * 0.85, size);
  gr.addColorStop(0, '#fff');
  gr.addColorStop(0.18, colour);
  gr.addColorStop(1, '#2a0712');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, size * 0.85, size * 0.75, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** The string along the top of the screen and the buttons' baubles. */
export function setupTopLights({ reduced, lite, phone, pointer, tilt }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-lights';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const HEIGHT = 230;
  let W = 0, dpr = 1, lights = null, baubles = [];
  const peaksFor = (w) => {
    // pins near the top, between them dips of different depths (as drawn in the owner's sketch)
    const n = w < 700 ? 4 : w < 1200 ? 6 : 8;
    const out = [];
    for (let i = 0; i <= n; i++) out.push([(w * i) / n + (i === 0 ? -10 : i === n ? 10 : 0), i % 2 ? 14 : 2]);
    return out;
  };
  const build = () => {
    W = innerWidth;
    dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    lights = garland(peaksFor(W), { sag: phone ? 0.22 : 0.26, per: phone ? 30 : 38, bulb: phone ? 0.85 : 1 });
    placeBaubles();
  };
  // under each of the bar's two buttons, two baubles on threads of different lengths
  const placeBaubles = () => {
    baubles = [];
    for (const btn of document.querySelectorAll('.topbar > [data-topbar-keep]')) {
      const r = btn.getBoundingClientRect();
      if (!r.width || btn.classList.contains('is-away')) continue;
      const y = r.bottom;
      baubles.push({ btn, at: 0.28, ...bauble(r.left + r.width * 0.28, y, 26, '#c8102e', phone ? 8 : 10) });
      baubles.push({ btn, at: 0.72, ...bauble(r.left + r.width * 0.72, y, 40, '#e9c46a', phone ? 9 : 11) });
    }
  };
  // the buttons may move (the bar's own, the fly-in to a page's spot): their places looked at now and then
  const watchButtons = () => {
    for (const b of baubles) {
      const r = b.btn.getBoundingClientRect();
      const away = !r.width || b.btn.classList.contains('is-away') || getComputedStyle(b.btn).visibility === 'hidden';
      b.hidden = away;
      b.anchor.x = r.left + r.width * b.at;
      b.anchor.y = r.bottom;
    }
  };
  build();

  pointer.add({
    hit(x, y) {
      if (y > HEIGHT) return null;
      for (const b of baubles) {
        if (b.hidden) continue;
        const free = b.pts.slice(1);
        const p = b.world.nearest(x, y, 18, free);
        if (p) {
          let vx = 0, vy = 0, lx = x, ly = y;
          return {
            down() { p.pinned = true; },
            move(nx, ny) { p.x = nx; p.y = ny; vx = nx - lx; vy = ny - ly; lx = nx; ly = ny; kick(); },
            up() { p.pinned = false; p.px = p.x - vx; p.py = p.y - vy; kick(); },
          };
        }
      }
      const h = lights.hit(x, y);
      if (!h) return null;
      return { down: h.down, move(nx, ny) { h.move(nx, ny); kick(); }, up() { h.up(); kick(); } };
    },
  });

  let lean = 0;
  const offTilt = tilt((x) => { lean = x; kick(); });
  let raf = 0, last = 0, t = 0, seen = 0;
  const kick = () => { raf ||= requestAnimationFrame(frame); };
  const frame = (now) => {
    raf = 0;
    const k = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    t += k;
    if (now - seen > 400) { seen = now; watchButtons(); }
    lights.world.gravity.x = lean * 0.18;
    lights.world.step(k);
    for (const b of baubles) { b.world.gravity.x = lean * 0.3; b.world.step(k); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, HEIGHT);
    lights.draw(g, reduced ? 0 : t);
    for (const b of baubles) if (!b.hidden) drawBauble(g, b);
    // the bulbs twinkle all the time (not with reduced motion: then only while something swings)
    if (!reduced || lights.world.moving() || baubles.some((b) => b.world.moving())) raf = requestAnimationFrame(frame);
  };
  const onResize = () => { build(); kick(); };
  addEventListener('resize', onResize, { passive: true });
  kick();
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('resize', onResize);
    offTilt();
    canvas.remove();
  };
}

/**
 * The publication's banner along the bottom (src/styles/publication-banner.css): a pair of baubles under
 * each of its two buttons, on a canvas hanging from the banner (drawn only while it is on the screen).
 */
export function setupTickerBaubles({ reduced, lite, phone, pointer, tilt }) {
  const ticker = document.querySelector('.pub-ticker');
  const buttons = ticker ? [...ticker.querySelectorAll('.pub-ticker__cta, .pub-ticker__sponsor')] : [];
  if (!buttons.length) return () => {};
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-ticker-baubles';
  canvas.setAttribute('aria-hidden', 'true');
  ticker.append(canvas);
  const g = canvas.getContext('2d');
  const HEIGHT = 90;
  let W = 0, dpr = 1, baubles = [];
  const build = () => {
    W = ticker.clientWidth;
    dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    const tr = ticker.getBoundingClientRect();
    baubles = [];
    for (const btn of buttons) {
      const r = btn.getBoundingClientRect();
      if (!r.width) continue;
      // (from the banner's foot: the buttons sit in it)
      const y = tr.bottom - tr.top - ticker.clientHeight;
      baubles.push(bauble(r.left - tr.left + r.width * 0.3, y, 24, '#c8102e', phone ? 7 : 9));
      baubles.push(bauble(r.left - tr.left + r.width * 0.72, y, 38, '#e9c46a', phone ? 8 : 10));
    }
  };
  build();
  const local = (x, y) => { const r = canvas.getBoundingClientRect(); return [x - r.left, y - r.top]; };
  pointer.add({
    hit(x, y) {
      if (!seen) return null;
      const [lx, ly] = local(x, y);
      if (ly < -4 || ly > HEIGHT) return null;
      for (const b of baubles) {
        const p = b.world.nearest(lx, ly, 18, b.pts.slice(1));
        if (!p) continue;
        let vx = 0, vy = 0, px = lx, py = ly;
        return {
          down() { p.pinned = true; kick(); },
          move(nx, ny) { const [mx, my] = local(nx, ny); p.x = mx; p.y = my; vx = mx - px; vy = my - py; px = mx; py = my; kick(); },
          up() { p.pinned = false; p.px = p.x - vx; p.py = p.y - vy; kick(); },
        };
      }
      return null;
    },
  });
  let lean = 0, seen = false, raf = 0, last = 0;
  const offTilt = tilt((x) => { lean = x; kick(); });
  const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) kick(); }, { rootMargin: '0px 0px 100px 0px' });
  io.observe(ticker);
  const kick = () => { if (seen) raf ||= requestAnimationFrame(frame); };
  const frame = (now) => {
    raf = 0;
    const k = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    for (const b of baubles) { b.world.gravity.x = lean * 0.3; b.world.step(k); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, HEIGHT);
    for (const b of baubles) drawBauble(g, b);
    if (baubles.some((b) => b.world.moving()) || lean) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const ro = new ResizeObserver(() => { build(); kick(); });
  ro.observe(ticker);
  kick();
  return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); offTilt(); canvas.remove(); };
}

/**
 * Baubles hanging from a page's own buttons (the production's and contact page's Apply now and Become a
 * sponsor, which fly in from the top bar: src/site/flyin.js). Each button holds its own small canvas
 * hanging from its foot, so the baubles go wherever it goes; taken hold of and swung, swaying with a
 * phone's tilt, drawn only while on the screen.
 */
export function setupButtonBaubles(buttons, { reduced, lite, phone, pointer, tilt }) {
  const HEIGHT = 90, SIDE = 24;
  const all = [];
  for (const btn of buttons) {
    if (getComputedStyle(btn).position === 'static') btn.classList.add('xmas-bauble-host');
    const canvas = document.createElement('canvas');
    canvas.className = 'xmas-button-baubles';
    canvas.setAttribute('aria-hidden', 'true');
    btn.append(canvas);
    all.push({ btn, canvas, g: canvas.getContext('2d'), baubles: [], W: 0, dpr: 1, seen: false, at: null });
  }
  if (!all.length) return () => {};
  const build = (s) => {
    s.W = s.btn.offsetWidth + SIDE * 2;
    s.dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
    s.canvas.width = Math.round(s.W * s.dpr);
    s.canvas.height = Math.round(HEIGHT * s.dpr);
    s.canvas.style.width = s.W + 'px';
    const w = s.btn.offsetWidth;
    s.baubles = [
      bauble(SIDE + w * 0.28, 0, 24, '#c8102e', phone ? 7 : 9),
      bauble(SIDE + w * 0.7, 0, 38, '#e9c46a', phone ? 8 : 10),
    ];
  };
  all.forEach(build);
  pointer.add({
    hit(x, y) {
      for (const s of all) {
        if (!s.seen) continue;
        const r = s.canvas.getBoundingClientRect();
        const lx = x - r.left, ly = y - r.top;
        if (lx < 0 || lx > s.W || ly < -4 || ly > HEIGHT) continue;
        for (const b of s.baubles) {
          const p = b.world.nearest(lx, ly, 18, b.pts.slice(1));
          if (!p) continue;
          let vx = 0, vy = 0, px = lx, py = ly;
          const local = (nx, ny) => { const q = s.canvas.getBoundingClientRect(); return [nx - q.left, ny - q.top]; };
          return {
            down() { p.pinned = true; kick(); },
            move(nx, ny) { const [mx, my] = local(nx, ny); p.x = mx; p.y = my; vx = mx - px; vy = my - py; px = mx; py = my; kick(); },
            up() { p.pinned = false; p.px = p.x - vx; p.py = p.y - vy; kick(); },
          };
        }
      }
      return null;
    },
  });
  let lean = 0, raf = 0, last = 0;
  const offTilt = tilt((x) => { lean = x; kick(); });
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) { const s = all.find((a) => a.btn === en.target); if (s) s.seen = en.isIntersecting; }
    kick();
  }, { rootMargin: '0px 0px 120px 0px' });
  for (const s of all) io.observe(s.btn);
  const kick = () => { if (all.some((s) => s.seen)) raf ||= requestAnimationFrame(frame); };
  const frame = (now) => {
    raf = 0;
    const k = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    let going = !!lean && !reduced;
    for (const s of all) {
      if (!s.seen) continue;
      // (the button moved since the last frame: in its own frame the baubles are carried back as far, so
      // they lag and swing as a real one would; kept up while it is on the screen, since it flies in)
      const r = s.btn.getBoundingClientRect();
      if (s.at && !reduced) {
        const dx = r.left - s.at[0], dy = r.top + scrollY - s.at[1];
        if (dx || dy) {
          const mx = Math.max(-16, Math.min(16, dx)), my = Math.max(-16, Math.min(16, dy));
          for (const b of s.baubles) for (const q of b.world.points) if (!q.pinned) { q.x -= mx; q.px -= mx; q.y -= my; q.py -= my; }
        }
      }
      s.at = [r.left, r.top + scrollY]; // (in the page: the page scrolling is not the button moving)
      going = true;
      for (const b of s.baubles) {
        b.world.gravity.x = lean * 0.3;
        b.world.step(k);
        // (never up past the button's foot, where the canvas ends: thrown up there they were cut off, the
        // owner's catch, 11 Dec; the ball itself kept whole below it)
        for (const q of b.world.points) if (!q.pinned) { const top = q === b.end ? b.size + 2 : 2; if (q.y < top) { q.y = top; q.py = Math.min(q.py, top); } }
      }
      s.g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      s.g.clearRect(0, 0, s.W, HEIGHT);
      for (const b of s.baubles) drawBauble(s.g, b);
    }
    if (going) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const ro = new ResizeObserver(() => { all.forEach(build); kick(); });
  for (const s of all) ro.observe(s.btn);
  kick();
  return () => {
    cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); offTilt();
    for (const s of all) { s.canvas.remove(); s.btn.classList.remove('xmas-bauble-host'); }
  };
}
