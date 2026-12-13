// New Year (src/season/newyear.js): fireworks and confetti, all on one canvas over the page (under the top
// bar), drawn only while something is in the air. A firework is a shell of sparks thrown out as a sphere
// seen from the side, each spark a streak as long as it is fast, slowing, falling and fading, with a
// little glitter crackling after it; a rocket climbs on a trail of gold sparks and bursts at the top of
// its climb. Confetti is paper: small squares, strips and dots that tumble (turning over as they fall,
// so they flash as they show their edge), drift and settle at their own slow pace.
// Balloons (the owner's call, 13 Dec): latex ones in gold, silver and black, and foil number balloons
// spelling the coming year, falling slowly from above the top bar, swaying on their curly strings (a
// drop), or let go from a press and floating up. Each kind is drawn once into a picture and only placed
// after that. Streamers: curly paper ribbons shot from the corners, each a short rope of points that the
// air slows and curls, its paper turning over as it goes (it narrows where its edge is to the eye).
// Confetti thrown at a page's words (the production's lamps: src/season/newyear.js) lands on the letters
// themselves (their tops, found from the word drawn once offscreen: catchWords) and stays there, on a
// small canvas of the word's own, so it goes wherever the word goes.

const FIRE = [
  ['#ff5277', '#ffd0dc'], ['#4f86ff', '#d4e2ff'], ['#ffd257', '#fff4cc'], ['#ffffff', '#ffffff'],
  ['#ff8a3d', '#ffe0c4'], ['#c46bff', '#efd6ff'], ['#4fe0c0', '#d4fff4'],
];
const PAPER = ['#f3c94c', '#ffe9a6', '#fdfdfd', '#ff5c8a', '#4da3ff', '#e8374f', '#9b6bff', '#d9a520', '#c9ced8'];
const GOLD = ['#fff1b8', '#ffd76a', '#f3c94c', '#e9a92a'];
// a balloon's latex, light to dark (highlight, body, shade, rim), and how often each is picked
const LATEX = [
  ['#fff6cc', '#f2c54b', '#b8851c', '#6e4a08'],
  ['#ffffff', '#dfe3ea', '#9aa1ad', '#4b505a'],
  ['#8a8f9c', '#2c2d34', '#121318', '#000000'],
];
const LATEX_ODDS = [0.42, 0.78, 1]; // gold, silver, black
const FOIL = ['#fff6cf', '#f0c24a', '#a8761a', '#ffe28a', '#c48d22', '#fff0b0'];
const RIBBON = ['#f3c94c', '#ffe9a6', '#d9dde3', '#ffffff', '#ff5c8a', '#4da3ff', '#c9a648', '#b9c0cc', '#9b6bff'];

/**
 * @param {{ reduced: boolean, lite: boolean, phone: boolean }} o
 */
export function makeFx({ reduced, lite, phone }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ny-fx';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  // (fewer of everything on a weak device; a cap over all, so many bursts at once never pile up)
  const SCALE = lite ? 0.45 : phone ? 0.7 : 1;
  const CAP = lite ? 900 : phone ? 1800 : 3200;
  let W = 0, H = 0, dpr = 1;
  const size = () => {
    W = innerWidth; H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.25);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  size();

  const sparks = []; // fireworks' sparks, rockets, glitter
  const paper = []; // confetti
  const later = []; // things to start a little later: [at, fn]
  const catchers = []; // words confetti lands on
  const streams = new Map(); // confetti poured along a beam, by key
  const balloons = []; // latex and foil balloons, falling or rising
  const ribbons = []; // streamers
  let raf = 0, last = 0;
  const kick = () => { raf ||= requestAnimationFrame(frame); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const room = () => sparks.length + paper.length < CAP;

  // ---- fireworks ----
  /** A shell bursting at (x, y), in the viewport. size: 1 a full shell, less a small one. */
  const firework = (x, y, { size: k = 1, colours = FIRE[(Math.random() * FIRE.length) | 0], willow = Math.random() < 0.18 } = {}) => {
    if (reduced) return;
    const n = Math.round((willow ? 70 : 110) * k * SCALE + 14);
    const speed = (willow ? 4.6 : 7.2) * Math.sqrt(k) * (phone ? 0.75 : 1);
    const [c0, c1] = willow ? ['#ffcf6b', '#fff1c8'] : colours;
    for (let i = 0; i < n && room(); i++) {
      // (a point on a sphere, seen from the side: the shell looks full, its middle dense, as a real one does)
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const s = speed * rnd(0.9, 1.04);
      sparks.push({ kind: 0, x, y, vx: Math.cos(th) * r * s, vy: Math.sin(th) * r * s, life: 0, max: rnd(55, 78) * (willow ? 1.6 : 1) * (0.7 + 0.3 * k), c: Math.random() < 0.3 ? c1 : c0, w: (willow ? 1.6 : 2.3) * (0.6 + 0.4 * Math.sqrt(k)), drag: willow ? 0.968 : 0.962, g: willow ? 0.035 : 0.05, glit: !willow && Math.random() < 0.25 });
    }
    // a white flash at the heart of it
    sparks.push({ kind: 2, x, y, vx: 0, vy: 0, life: 0, max: 9, c: '#fff', r: 26 * Math.sqrt(k) });
    kick();
  };
  /** A rocket from (x, y) going (vx, vy) px a frame: it bursts where its climb tops out. */
  const rocket = (x, y, vx, vy, opts = {}) => {
    if (reduced) { return; }
    sparks.push({ kind: 1, x, y, vx, vy, life: 0, max: 200, c: '#ffe3a0', opts });
    kick();
  };
  /** A few shells over the whole screen. quick: all of them burst where they are, at once and just after
   * (no rockets climbing first): the arrival through the curtain, over the curtain while it is closed. */
  // (over the curtain: twice as many, and larger, the owner's call; in two rows, high and low, by turns)
  const showFireworks = ({ quick = false } = {}) => {
    if (reduced) return;
    const n = quick ? (lite ? 5 : phone ? 9 : 14) : (lite ? 3 : phone ? 5 : 7);
    for (let i = 0; i < n; i++) {
      const at = performance.now() + i * (quick ? rnd(55, 95) : rnd(140, 260));
      const x = W * (0.08 + 0.84 * ((i + rnd(0.1, 0.9)) / n));
      later.push([at, () => {
        // (the first two burst at once, high on the screen; the rest climb from its foot)
        if (quick) firework(x, H * (i % 2 ? rnd(0.4, 0.62) : rnd(0.14, 0.34)), { size: rnd(1.3, 1.75) });
        else if (i < 2) firework(x, H * rnd(0.22, 0.4), { size: rnd(0.9, 1.15) });
        else rocket(x + rnd(-40, 40), H + 10, rnd(-0.8, 0.8), -Math.sqrt(2 * 0.12 * H * rnd(0.55, 0.85)), { size: rnd(0.85, 1.1) });
      }]);
    }
    kick();
  };

  // ---- balloons ----
  const sprites = new Map(); // drawn once each: 'latex0'..'latex2' at a size, and the foil digits
  const SDPR = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
  const latexSprite = (kind, w) => {
    const key = `l${kind}:${w}`;
    if (sprites.has(key)) return sprites.get(key);
    const h = w * 1.22, [c0, c1, c2, c3] = LATEX[kind];
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * SDPR); cv.height = Math.ceil(h * 1.06 * SDPR);
    const o = cv.getContext('2d');
    o.scale(SDPR, SDPR);
    const cx = w / 2;
    // the knot
    o.fillStyle = c2;
    o.beginPath(); o.moveTo(cx, h * 0.95); o.lineTo(cx - w * 0.08, h * 1.05); o.lineTo(cx + w * 0.08, h * 1.05); o.closePath(); o.fill();
    // the body: round at the top, drawn in to the knot
    o.beginPath();
    o.moveTo(cx, h * 0.97);
    o.bezierCurveTo(cx - w * 0.16, h * 0.92, cx - w * 0.5, h * 0.72, cx - w * 0.5, h * 0.42);
    o.bezierCurveTo(cx - w * 0.5, h * 0.15, cx - w * 0.28, 0, cx, 0);
    o.bezierCurveTo(cx + w * 0.28, 0, cx + w * 0.5, h * 0.15, cx + w * 0.5, h * 0.42);
    o.bezierCurveTo(cx + w * 0.5, h * 0.72, cx + w * 0.16, h * 0.92, cx, h * 0.97);
    const body = o.createRadialGradient(cx - w * 0.17, h * 0.28, w * 0.04, cx, h * 0.45, h * 0.66);
    body.addColorStop(0, c0); body.addColorStop(0.22, c1); body.addColorStop(0.78, c2); body.addColorStop(1, c3);
    o.fillStyle = body;
    o.fill();
    // its shine: a long soft highlight up the left, and a small sharp one
    o.save();
    o.clip();
    o.globalAlpha = kind === 2 ? 0.55 : 0.7;
    o.fillStyle = '#fff';
    o.beginPath(); o.ellipse(cx - w * 0.2, h * 0.27, w * 0.08, h * 0.15, -0.45, 0, 6.283); o.fill();
    o.globalAlpha = kind === 2 ? 0.25 : 0.35;
    o.beginPath(); o.ellipse(cx + w * 0.2, h * 0.62, w * 0.05, h * 0.09, -0.3, 0, 6.283); o.fill();
    o.restore();
    const s = { cv, w, h: h * 1.06, knot: h * 1.04, col: c1 };
    sprites.set(key, s);
    return s;
  };
  const foilSprite = (ch, hpx) => {
    const key = `f${ch}:${hpx}`;
    if (sprites.has(key)) return sprites.get(key);
    const fs = hpx, pad = fs * 0.14;
    const font = `700 ${fs}px Lato, "Helvetica Neue", Arial, sans-serif`;
    const m = document.createElement('canvas').getContext('2d');
    m.font = font;
    const w = m.measureText(ch).width + pad * 2, h = fs * 1.02 + pad * 2;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * SDPR); cv.height = Math.ceil(h * SDPR);
    const o = cv.getContext('2d');
    o.scale(SDPR, SDPR);
    o.font = font;
    o.textAlign = 'center';
    o.textBaseline = 'middle';
    o.lineJoin = 'round';
    const x = w / 2, y = h / 2 + fs * 0.04;
    const foil = o.createLinearGradient(0, 0, w, h);
    FOIL.forEach((c, i) => foil.addColorStop(i / (FOIL.length - 1), c));
    // puffed: the figure drawn fat (a wide round stroke), its seam a thin darker line round it
    o.lineWidth = fs * 0.2;
    o.strokeStyle = '#8a5e12';
    o.strokeText(ch, x, y);
    o.lineWidth = fs * 0.17;
    o.strokeStyle = foil;
    o.strokeText(ch, x, y);
    o.fillStyle = foil;
    o.fillText(ch, x, y);
    // its shine: a bright band across, on the figure only
    o.globalCompositeOperation = 'source-atop';
    const band = o.createLinearGradient(0, h * 0.15, w, h * 0.55);
    band.addColorStop(0.3, 'rgba(255,255,255,0)');
    band.addColorStop(0.45, 'rgba(255,255,255,.75)');
    band.addColorStop(0.55, 'rgba(255,255,255,0)');
    o.fillStyle = band;
    o.fillRect(0, 0, w, h);
    o.globalCompositeOperation = 'source-over';
    const s = { cv, w, h, knot: h * 0.92, col: FOIL[1] };
    sprites.set(key, s);
    return s;
  };
  const balloon = (spr, x, y, vy, { up = false, tv = rnd(1.4, 2.2), vx0 = rnd(-0.25, 0.25), sway = rnd(0, 6.28), sv = rnd(0.012, 0.026) } = {}) => {
    balloons.push({ spr, x, y, vx: vx0, vx0, vy, up, tv, sway, sv, rot: 0, life: 0, str: spr.h * rnd(0.7, 1), ph: rnd(0, 6.28), held: false });
  };
  const pickLatex = () => { const r = Math.random(); return LATEX_ODDS.findIndex((p) => r < p); };
  /** Balloons falling from above the top bar across the screen; with `year`, its figures in foil among them. */
  const balloonDrop = ({ year = null, count } = {}) => {
    if (reduced) return;
    const n = count ?? (lite ? 7 : phone ? 11 : 18);
    const big = phone ? 46 : 64;
    for (let i = 0; i < n; i++) {
      const w = Math.round(big * rnd(0.78, 1.12) / 4) * 4;
      const spr = latexSprite(pickLatex(), w);
      balloon(spr, W * ((i + rnd(0.1, 0.9)) / n), -spr.h - rnd(20, H * 0.5), rnd(0.6, 1.4));
    }
    if (year) {
      const hd = lite ? 120 : phone ? 104 : 172;
      const figs = String(year).split('').map((ch) => foilSprite(ch, hd));
      const span = figs.reduce((a, f) => a + f.w * 0.9, 0);
      let x = W * rnd(0.25, 0.75) - span / 2;
      x = Math.max(12, Math.min(W - span - 12, x));
      // (the figures fall as one, in a row: the same speed, drift and sway, so the year stays readable)
      const tv = rnd(1.3, 1.6), vx0 = rnd(-0.12, 0.12), sway = rnd(0, 6.28), sv = rnd(0.012, 0.018);
      figs.forEach((f, i) => {
        balloon(f, x + f.w * 0.45, -f.h - 30 - (i % 2) * 8, 0.9, { tv, vx0, sway, sv });
        x += f.w * 0.9;
      });
    }
    kick();
  };
  /** A few small balloons let go at (x, y), floating up. */
  const releaseBalloons = (x, y, n = 3) => {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const spr = latexSprite(pickLatex(), phone ? 32 : 40);
      balloon(spr, x + rnd(-18, 18), y + rnd(-6, 10), -rnd(0.5, 1.3), { up: true, tv: rnd(1.3, 1.9) });
    }
    kick();
  };

  // ---- touch: a balloon popped (a tap or a click) or taken hold of and thrown (a drag); and whatever is
  // falling pushed aside by the pointer passing through it ----
  const under = (x, y) => {
    for (let i = balloons.length - 1; i >= 0; i--) {
      const b = balloons[i], s = b.spr;
      const dx = (x - b.x) / (s.w * 0.5), dy = (y - b.y) / (s.h * 0.5);
      if (dx * dx + dy * dy < 1) return b;
    }
    return null;
  };
  const pop = (b) => {
    const i = balloons.indexOf(b);
    if (i < 0) return;
    balloons.splice(i, 1);
    const r = Math.max(b.spr.w, b.spr.h) * 0.5;
    sparks.push({ kind: 2, x: b.x, y: b.y, vx: 0, vy: 0, life: 0, max: 7, c: '#fff', r: r * 1.1 });
    confetti(b.x, b.y, { count: 16, dir: 0, spread: 6.28, speed: 4.2 });
    // (its scraps, in its own colour)
    const col = b.spr.col;
    if (col) for (let j = 0; j < 7 && room(); j++) { piece(b.x + rnd(-r, r) * 0.5, b.y + rnd(-r, r) * 0.5, rnd(-2.5, 2.5), rnd(-3, 0.5)); paper[paper.length - 1].c = col; }
    kick();
  };
  /** For the page's pointer (src/season/newyear.js): a balloon under (x, y), to pop or throw. */
  const hit = (x, y) => {
    const b = under(x, y);
    if (!b) return null;
    let t0 = 0, x0 = 0, y0 = 0, ox = 0, oy = 0, lx = 0, ly = 0, lt = 0, vx = 0, vy = 0, far = false;
    return {
      swallow: true, // (a tap on a balloon pops it; it never also clicks what lies under it)
      down() { t0 = lt = performance.now(); x0 = lx = x; y0 = ly = y; ox = b.x - x; oy = b.y - y; b.held = true; kick(); },
      move(px, py) {
        const now = performance.now(), dt = Math.max(8, now - lt);
        vx = ((px - lx) / dt) * 16.7; vy = ((py - ly) / dt) * 16.7;
        lx = px; ly = py; lt = now;
        if (Math.abs(px - x0) + Math.abs(py - y0) > 8) far = true;
        b.x = px + ox; b.y = py + oy;
        kick();
      },
      up() {
        b.held = false;
        if (!far && performance.now() - t0 < 450) { pop(b); return; }
        b.vx = Math.max(-14, Math.min(14, vx)); b.vy = Math.max(-14, Math.min(14, vy));
        kick();
      },
    };
  };
  let pmx = 0, pmy = 0, pmt = 0;
  const onPointer = (e) => {
    const now = performance.now(), x = e.clientX, y = e.clientY;
    const dt = now - pmt;
    const ok = pmt && dt < 80;
    const dvx = ok ? ((x - pmx) / Math.max(8, dt)) * 16.7 : 0, dvy = ok ? ((y - pmy) / Math.max(8, dt)) * 16.7 : 0;
    pmx = x; pmy = y; pmt = now;
    if (!ok || (!balloons.length && !paper.length && !ribbons.length)) return;
    const sp = Math.hypot(dvx, dvy);
    if (sp < 0.5) return;
    // balloons: nudged by the pointer brushing them
    for (const b of balloons) {
      if (b.held) continue;
      const rr = Math.max(b.spr.w, b.spr.h) * 0.55 + 16, d = Math.hypot(b.x - x, b.y - y);
      if (d > rr) continue;
      const f = (1 - d / rr) * 0.22;
      b.vx += dvx * f; b.vy += dvy * f;
    }
    // confetti: blown along
    for (const p of paper) {
      const d = Math.abs(p.x - x) + Math.abs(p.y - y);
      if (d > 90) continue;
      const f = (1 - d / 90) * 0.3;
      p.vx += dvx * f; p.vy += dvy * f; p.vr += (Math.random() - 0.5) * 0.2;
    }
    // streamers: the points it passes through pushed (a rope's speed is where it was: shift that back)
    for (const r of ribbons) {
      for (let j = 0; j < r.n; j++) {
        const o = j * 4, d = Math.abs(r.p[o] - x) + Math.abs(r.p[o + 1] - y);
        if (d > 60) continue;
        const f = (1 - d / 60) * 0.35;
        r.p[o + 2] -= dvx * f; r.p[o + 3] -= dvy * f;
      }
    }
    kick();
  };
  if (!reduced) addEventListener('pointermove', onPointer, { passive: true });

  // ---- streamers ----
  const streamer = (x, y, vx, vy) => {
    if (reduced) return;
    const n = lite ? 9 : 14, seg = lite ? 10 : 8;
    const p = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      // the head fastest, the rest slower and slower: it unrolls as it flies
      const f = 1 - (i / n) * 0.6;
      p.set([x, y, x - vx * f, y - vy * f], i * 4);
    }
    ribbons.push({ n, seg, p, c: RIBBON[(Math.random() * RIBBON.length) | 0], w: rnd(3.4, 5.2), ph: rnd(0, 6.28), curl: rnd(0.08, 0.16) * (Math.random() < 0.5 ? -1 : 1), life: 0, max: rnd(320, 440) });
    kick();
  };
  /** Streamers from both lower corners, and a few dropped from the top. */
  const showStreamers = () => {
    if (reduced) return;
    const per = lite ? 3 : phone ? 5 : 8, sp = Math.sqrt(H) * 0.66;
    for (let i = 0; i < per; i++) {
      const a = -Math.PI * 0.3 + rnd(-0.22, 0.22), b = -Math.PI * 0.7 + rnd(-0.22, 0.22), s = sp * rnd(0.75, 1.1);
      streamer(-6, H + 6, Math.cos(a) * s, Math.sin(a) * s);
      streamer(W + 6, H + 6, Math.cos(b) * s, Math.sin(b) * s);
    }
    for (let i = 0; i < (lite ? 2 : 5); i++) streamer(rnd(0.1, 0.9) * W, -10, rnd(-1.5, 1.5), rnd(0.5, 2));
  };

  // ---- glitter (the fly-in's trail): bright gold points in a soft glow, a third of them four-pointed
  // stars that flash as they twinkle (stronger, the owner's call, 13 Dec) ----
  let halo = null; // one small glow, drawn once, stamped under each point
  const haloSprite = () => {
    if (halo) return halo;
    const n = 32, cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const o = cv.getContext('2d');
    const gr = o.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(255,236,170,.9)');
    gr.addColorStop(0.3, 'rgba(255,205,90,.45)');
    gr.addColorStop(1, 'rgba(255,190,60,0)');
    o.fillStyle = gr;
    o.fillRect(0, 0, n, n);
    return (halo = cv);
  };
  const glitter = (x, y, n = 3, spread = 6) => {
    if (reduced) return;
    for (let i = 0; i < n && room(); i++) {
      const star = Math.random() < 0.33;
      sparks.push({ kind: 3, x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), vx: rnd(-0.45, 0.45), vy: rnd(-0.3, 0.6), life: 0, max: rnd(40, 80), c: Math.random() < 0.2 ? '#ffffff' : GOLD[(Math.random() * GOLD.length) | 0], r: star ? rnd(2.4, 4.2) : rnd(1.5, 3.2), tw: rnd(0.25, 0.6), star, glow: !lite && Math.random() < 0.55 });
    }
    kick();
  };
  /**
   * The fly-in's streak: one stretch of its path, (x0, y0) to (x1, y1), w wide: a gold glow round a
   * white-hot core, narrowing as it fades, so a flight's stretches run together into one tapering tail
   * (a deeper gold on the light theme, where white would vanish).
   */
  const streak = (x0, y0, x1, y1, w = 6) => {
    if (reduced || !room()) return;
    const light = document.documentElement.dataset.theme === 'light';
    sparks.push({ kind: 4, x: x1, y: y1, x0, y0, w, life: 0, max: lite ? 22 : 36, glow: light ? '#c9961c' : '#ffc94a', mid: light ? '#d9a520' : '#ffd76a', core: light ? '#ffe9a3' : '#fff6da' });
    kick();
  };

  // ---- confetti ----
  const piece = (x, y, vx, vy) => {
    const shape = Math.random();
    const s = (phone ? 0.85 : 1) * rnd(0.8, 1.2);
    paper.push({
      x, y, vx, vy, life: 0, max: rnd(260, 420),
      w: shape < 0.62 ? 7 * s : shape < 0.85 ? 3.2 * s : 5 * s, h: shape < 0.62 ? 4.5 * s : shape < 0.85 ? 11 * s : 5 * s, round: shape >= 0.85,
      rot: rnd(0, 6.28), vr: rnd(-0.12, 0.12), flip: rnd(0, 6.28), vf: rnd(0.08, 0.22), sway: rnd(0, 6.28),
      c: PAPER[(Math.random() * PAPER.length) | 0], catchable: false,
    });
  };
  /** A blast of confetti from (x, y) toward `dir` (radians, 0 right, -PI/2 up), `spread` wide. */
  const confetti = (x, y, { count = 60, dir = -Math.PI / 2, spread = 1.1, speed = 9 } = {}) => {
    if (reduced) return;
    const n = Math.round(count * SCALE) + 6;
    for (let i = 0; i < n && room(); i++) {
      const a = dir + rnd(-spread / 2, spread / 2), s = speed * rnd(0.45, 1.05);
      piece(x, y, Math.cos(a) * s, Math.sin(a) * s);
    }
    kick();
  };
  /** Confetti over the whole screen: cannons from the two lower corners, and a fall from the top. */
  const showConfetti = () => {
    if (reduced) return;
    const sp = Math.sqrt(H) * 0.62;
    confetti(-10, H + 10, { count: 120, dir: -Math.PI * 0.32, spread: 0.55, speed: sp });
    confetti(W + 10, H + 10, { count: 120, dir: -Math.PI * 0.68, spread: 0.55, speed: sp });
    const n = Math.round(90 * SCALE);
    for (let i = 0; i < n && room(); i++) piece(rnd(0, W), rnd(-120, -10), rnd(-1, 1), rnd(0.5, 2));
    kick();
  };

  // ---- words that catch confetti ----
  /**
   * A word confetti settles on: the tops of its letters (found by drawing it offscreen in its own type),
   * a pile growing on them. @returns {() => void}
   */
  const catchWords = (el) => {
    const host = el;
    if (getComputedStyle(host).position === 'static') host.classList.add('ny-catch-host');
    const cv = document.createElement('canvas');
    cv.className = 'ny-catch';
    cv.setAttribute('aria-hidden', 'true');
    host.append(cv);
    const c = { el, cv, g: cv.getContext('2d'), tops: null, w: 0, h: 0, pad: 18, pile: [], rect: null, k: 1, dirty: false };
    const measure = () => {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.setEndBefore(cv);
      const rr = range.getBoundingClientRect(), hr = host.getBoundingClientRect();
      const s = getComputedStyle(el);
      const text = s.textTransform === 'uppercase' ? el.textContent.toUpperCase() : el.textContent;
      const off = document.createElement('canvas'), o = off.getContext('2d');
      o.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      if ('letterSpacing' in o) o.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
      const m = o.measureText(text.trim());
      const tw = Math.ceil(m.width) + 4, asc = m.fontBoundingBoxAscent || parseFloat(s.fontSize) * 0.9, desc = m.fontBoundingBoxDescent || parseFloat(s.fontSize) * 0.25;
      const lh = rr.height || asc + desc;
      off.width = tw; off.height = Math.ceil(lh) + 2;
      o.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      if ('letterSpacing' in o) o.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
      o.fillStyle = '#000';
      o.textBaseline = 'alphabetic';
      o.fillText(text.trim(), 0, (lh - (asc + desc)) / 2 + asc);
      const px = o.getImageData(0, 0, off.width, off.height).data;
      // (scaled to the word as it is drawn on the page, if a transform sizes it)
      c.k = rr.width / Math.max(1, m.width);
      c.w = Math.ceil(rr.width) + 8;
      c.h = Math.ceil(rr.height) + c.pad;
      c.x0 = rr.left - hr.left - 4; // the canvas's place in its box
      c.y0 = rr.top - hr.top - c.pad;
      const tops = new Float32Array(c.w).fill(Infinity);
      for (let X = 0; X < c.w; X++) {
        const sx = Math.round((X - 4) / c.k);
        if (sx < 0 || sx >= off.width) continue;
        for (let Y = 0; Y < off.height; Y++) if (px[(Y * off.width + sx) * 4 + 3] > 140) { tops[X] = c.pad + Y * c.k; break; }
      }
      // (a little smoothed, so a piece lies across a letter's top rather than in a pixel's gap)
      c.tops = tops;
      const dpr2 = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
      cv.width = Math.round(c.w * dpr2); cv.height = Math.round(c.h * dpr2);
      Object.assign(cv.style, { left: c.x0 + 'px', top: c.y0 + 'px', width: c.w + 'px', height: c.h + 'px' });
      c.g.setTransform(dpr2, 0, 0, dpr2, 0, 0);
      c.dirty = true;
      redraw(c);
    };
    catchers.push(c);
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    document.fonts?.ready.then(measure);
    measure();
    return () => { ro.disconnect(); cv.remove(); catchers.splice(catchers.indexOf(c), 1); host.classList.remove('ny-catch-host'); };
  };
  const redraw = (c) => {
    c.g.clearRect(0, 0, c.w, c.h);
    for (const p of c.pile) drawPaper(c.g, p.x, p.y, p);
    c.dirty = false;
  };
  const land = (c, p, lx) => {
    // lies where the letter's top is under it, a little into whatever lies there already
    const X = Math.max(0, Math.min(c.w - 1, Math.round(lx)));
    const top = c.tops[X];
    if (!Number.isFinite(top)) return false;
    const y = top - 1.2;
    c.pile.push({ x: lx, y, w: p.w, h: p.h, round: p.round, rot: (Math.random() - 0.5) * 0.9 + (Math.random() < 0.5 ? 0 : Math.PI / 2), flip: 0.35 + Math.random() * 0.65, c: p.c, flat: true });
    // (the pile grows a little where it fell, so more lies on top; never much above the letters)
    const w = Math.max(p.w, p.h) * 0.6;
    for (let i = Math.max(0, X - w); i < Math.min(c.w, X + w); i++) if (Number.isFinite(c.tops[i | 0]) && c.tops[i | 0] > c.pad - 9) c.tops[i | 0] -= 0.9;
    if (c.pile.length > (lite ? 90 : 220)) c.pile.splice(0, 1);
    c.dirty = true;
    return true;
  };

  /** Confetti poured along a beam: `aim()` gives [x0, y0, x1, y1] (or null), for `ms` (Infinity: until stopped). */
  /** Confetti poured down a beam (aim: its head and foot) for `ms`, `rate` times the usual amount. */
  const stream = (key, aim, ms = 160, rate = 1) => { if (reduced) return; streams.set(key, { aim, until: performance.now() + ms, rate }); kick(); };
  const stopStream = (key) => { streams.delete(key); };

  // ---- drawing ----
  function drawPaper(gg, x, y, p) {
    const cs = Math.cos(p.rot), sn = Math.sin(p.rot), f = p.flat ? p.flip : Math.cos(p.flip);
    gg.save();
    gg.translate(x, y);
    gg.transform(cs, sn, -sn * f, cs * f, 0, 0);
    gg.fillStyle = p.c;
    if (p.round) { gg.beginPath(); gg.arc(0, 0, p.w / 2, 0, 6.283); gg.fill(); }
    else gg.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    // (its face catching the light as it turns)
    if (!p.flat && f > 0.7) { gg.fillStyle = 'rgba(255,255,255,.35)'; gg.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * 0.3); }
    gg.restore();
  }

  function frame(now) {
    raf = 0;
    const k = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    for (let i = later.length - 1; i >= 0; i--) if (now >= later[i][0]) { const f = later[i][1]; later.splice(i, 1); f(); }
    // streams: a few pieces a frame from each beam's head, going down it
    let rects = null;
    for (const [key, s] of streams) {
      if (now > s.until) { streams.delete(key); continue; }
      const a = s.aim();
      if (!a) continue;
      const [x0, y0, x1, y1] = a, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      const per = (lite ? 0.6 : 1.4) * s.rate, wide = 6 * Math.sqrt(s.rate), side = 0.9 * Math.sqrt(s.rate);
      for (let n = per * k + Math.random(); n >= 1 && room(); n--) {
        const sp = rnd(2.2, 4.2);
        piece(x0 + rnd(-wide, wide), y0 + rnd(0, 6), (dx / len) * sp + rnd(-side, side), (dy / len) * sp);
        paper[paper.length - 1].catchable = true;
        paper[paper.length - 1].max = 520;
      }
    }
    // (where the words are, once a frame, and only while there is confetti that may land on them)
    if (catchers.length && paper.some((p) => p.catchable)) rects = catchers.map((c) => { const r = c.cv.getBoundingClientRect(); return r.width ? r : null; });

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // balloons: falling (or rising) at their own slow pace, swaying, on curly strings
    if (balloons.length) {
      const dark = document.documentElement.dataset.theme !== 'light';
      g.lineWidth = 1;
      g.strokeStyle = dark ? 'rgba(255,248,235,.55)' : 'rgba(60,30,45,.45)';
      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        b.life += k;
        b.sway += b.sv * k;
        if (!b.held) {
          // (pushed or thrown, it slows back to its own drift and fall)
          b.vy += (b.up ? -0.022 : 0.03) * k;
          if (b.up ? b.vy < -b.tv : b.vy > b.tv) b.vy += ((b.up ? -b.tv : b.tv) - b.vy) * Math.min(1, 0.06 * k);
          b.vx += (b.vx0 - b.vx) * Math.min(1, 0.025 * k);
          b.x += (b.vx + Math.sin(b.sway) * 0.45) * k;
          b.y += b.vy * k;
        }
        b.rot = Math.sin(b.sway) * 0.1;
        const s = b.spr;
        if (b.y - s.h > H + b.str || b.y + s.h + b.str < -40 || b.life > 2400) { balloons.splice(i, 1); continue; }
        // the string, from the knot, curling as it hangs
        const kx = b.x - Math.sin(b.rot) * (s.knot - s.h / 2), ky = b.y + Math.cos(b.rot) * (s.knot - s.h / 2);
        g.beginPath();
        g.moveTo(kx, ky);
        for (let j = 1; j <= 6; j++) {
          const t = j / 6;
          g.lineTo(kx + Math.sin(b.ph + j * 1.3 + b.life * 0.05) * 3.2 * t - Math.sin(b.sway) * 6 * t, ky + b.str * t);
        }
        g.stroke();
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.rot);
        g.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h);
        g.restore();
      }
    }
    // streamers: a rope of points, slowed and curled by the air, falling
    if (ribbons.length) {
      g.lineCap = 'round';
      const sub = k > 1.5 ? 2 : 1, kk = k / sub;
      for (let i = ribbons.length - 1; i >= 0; i--) {
        const r = ribbons[i], p = r.p, n = r.n;
        r.life += k;
        for (let s = 0; s < sub; s++) {
          const drag = Math.pow(0.972, kk);
          for (let j = 0; j < n; j++) {
            const o = j * 4, x = p[o], y = p[o + 1];
            const a = r.ph + j * 0.75 + r.life * 0.11;
            const vx = (x - p[o + 2]) * drag + Math.cos(a) * r.curl * kk, vy = (y - p[o + 3]) * drag + (0.085 + Math.sin(a) * r.curl) * kk;
            p[o + 2] = x; p[o + 3] = y; p[o] = x + vx; p[o + 1] = y + vy;
          }
          for (let it = 0; it < 2; it++) {
            for (let j = 1; j < n; j++) {
              const o = j * 4, q = o - 4, dx = p[o] - p[q], dy = p[o + 1] - p[q + 1], d = Math.hypot(dx, dy);
              if (d <= r.seg) continue;
              const m = ((d - r.seg) / d) * 0.5;
              p[o] -= dx * m; p[o + 1] -= dy * m; p[q] += dx * m; p[q + 1] += dy * m;
            }
          }
        }
        let low = Infinity;
        for (let j = 0; j < n; j++) low = Math.min(low, p[j * 4 + 1]);
        if (r.life > r.max || low > H + 20) { ribbons.splice(i, 1); continue; }
        g.globalAlpha = r.life > r.max - 40 ? Math.max(0, (r.max - r.life) / 40) : 1;
        g.strokeStyle = r.c;
        for (let j = 1; j < n; j++) {
          g.lineWidth = r.w * (0.2 + 0.8 * Math.abs(Math.cos(r.ph * 0.7 + j * 0.6 + r.life * 0.07)));
          g.beginPath();
          g.moveTo(p[j * 4 - 4], p[j * 4 - 3]);
          g.lineTo(p[j * 4], p[j * 4 + 1]);
          g.stroke();
        }
      }
      g.globalAlpha = 1;
    }
    // sparks, added light on light
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += k;
      if (s.life >= s.max) { sparks.splice(i, 1); continue; }
      const t = s.life / s.max;
      if (s.kind === 1) {
        // a rocket: climbs, slows, and bursts at the top
        s.vy += 0.12 * k;
        s.x += s.vx * k; s.y += s.vy * k;
        if (Math.random() < 0.9) sparks.push({ kind: 3, x: s.x + rnd(-1.5, 1.5), y: s.y + 4, vx: rnd(-0.4, 0.4), vy: rnd(0.4, 1.4), life: 0, max: rnd(14, 26), c: GOLD[(Math.random() * 4) | 0], r: rnd(0.8, 1.6), tw: 0 });
        g.fillStyle = '#fff6d6';
        g.globalAlpha = 1;
        g.beginPath(); g.arc(s.x, s.y, 2, 0, 6.283); g.fill();
        if (s.vy > -0.6) { sparks.splice(i, 1); firework(s.x, s.y, { size: s.opts.size ?? rnd(0.7, 1) }); }
        continue;
      }
      if (s.kind === 2) {
        // the flash
        const a = 1 - t;
        const gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        gr.addColorStop(0, `rgba(255,250,235,${0.85 * a})`);
        gr.addColorStop(1, 'rgba(255,240,200,0)');
        g.globalAlpha = 1;
        g.fillStyle = gr;
        g.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
        continue;
      }
      if (s.kind === 4) {
        // a stretch of a fly-in's streak (square ends, so the stretches meet without bright beads where they overlap)
        const a = t < 0.35 ? 1 : 1 - (t - 0.35) / 0.65, w = s.w * (1 - 0.6 * t); // (full for a third of its life, then fading)
        g.lineCap = 'butt';
        g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.x, s.y);
        if (!lite) { g.globalAlpha = 0.12 * a; g.strokeStyle = s.glow; g.lineWidth = w * 2.6; g.stroke(); }
        g.globalAlpha = 0.55 * a; g.strokeStyle = s.mid; g.lineWidth = w * 1.7; g.stroke();
        g.globalAlpha = a; g.strokeStyle = s.core; g.lineWidth = w * 0.7; g.stroke();
        g.lineCap = 'round';
        continue;
      }
      if (s.kind === 3) {
        // glitter: a twinkling point, drifting down
        s.vy += 0.02 * k;
        s.x += s.vx * k; s.y += s.vy * k;
        const tw = s.tw ? (0.5 + 0.5 * Math.sin(s.life * s.tw * 2.2)) : 1;
        const al = (1 - t) * (0.5 + 0.5 * tw);
        if (s.glow) {
          const hr = s.r * 3.2;
          g.globalAlpha = al * 0.7;
          g.drawImage(halo || haloSprite(), s.x - hr, s.y - hr, hr * 2, hr * 2);
        }
        g.globalAlpha = al;
        g.fillStyle = s.c;
        g.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
        if (s.star) {
          // its four points, longest at the top of its twinkle
          const len = s.r * (1.2 + 2.6 * tw), th = Math.max(0.8, s.r * 0.28);
          g.fillRect(s.x - len, s.y - th / 2, len * 2, th);
          g.fillRect(s.x - th / 2, s.y - len, th, len * 2);
        }
        continue;
      }
      // a spark of a shell: slows, falls, its streak as long as its speed, fading out
      const d = Math.pow(s.drag, k);
      s.vx *= d; s.vy = s.vy * d + s.g * k;
      s.x += s.vx * k; s.y += s.vy * k;
      const a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      g.globalAlpha = a;
      g.strokeStyle = s.c;
      g.lineWidth = s.w * (1 - t * 0.5);
      g.beginPath();
      g.moveTo(s.x - s.vx * 6, s.y - s.vy * 6);
      g.lineTo(s.x, s.y);
      g.stroke();
      // (its bright head, while it is young)
      if (t < 0.6) { g.fillStyle = '#fffaf0'; g.fillRect(s.x - 1, s.y - 1, 2, 2); }
      if (s.glit && t > 0.45 && Math.random() < 0.18 && room()) sparks.push({ kind: 3, x: s.x, y: s.y, vx: rnd(-0.3, 0.3), vy: rnd(0, 0.4), life: 0, max: rnd(10, 22), c: '#fff8e0', r: rnd(1, 1.8), tw: 0.9 });
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    // confetti
    for (let i = paper.length - 1; i >= 0; i--) {
      const p = paper[i];
      p.life += k;
      // (air holds paper back: a blast slows at once, then it falls at its own slow pace, swaying)
      const d = Math.pow(0.955, k);
      p.vx *= d; p.vy = p.vy * d + 0.13 * k;
      if (p.vy > 2.1) p.vy = 2.1 + (p.vy - 2.1) * 0.5;
      p.sway += 0.05 * k;
      p.x += (p.vx + Math.sin(p.sway) * 0.55) * k; p.y += p.vy * k;
      p.rot += p.vr * k; p.flip += p.vf * k;
      if (p.y > H + 30 || p.life > p.max || p.x < -60 || p.x > W + 60) { paper.splice(i, 1); continue; }
      if (rects && p.catchable && p.vy > 0) {
        let landed = false;
        for (let j = 0; j < catchers.length; j++) {
          const r = rects[j], c = catchers[j];
          if (!r || p.x < r.left || p.x > r.right || p.y < r.top || p.y > r.bottom) continue;
          const lx = p.x - r.left, X = Math.round(lx);
          if (X >= 0 && X < c.w && p.y - r.top >= c.tops[X] - 2) { landed = land(c, p, lx); if (landed) break; }
        }
        if (landed) { paper.splice(i, 1); continue; }
      }
      g.globalAlpha = p.life > p.max - 40 ? Math.max(0, (p.max - p.life) / 40) : 1;
      drawPaper(g, p.x, p.y, p);
    }
    g.globalAlpha = 1;
    for (const c of catchers) if (c.dirty) redraw(c);
    if (sparks.length || paper.length || later.length || streams.size || balloons.length || ribbons.length) raf = requestAnimationFrame(frame);
    else { last = 0; g.clearRect(0, 0, W, H); }
  }

  const onResize = () => { size(); };
  addEventListener('resize', onResize, { passive: true });
  return {
    firework, rocket, confetti, glitter, streak, showFireworks, showConfetti, catchWords, stream, stopStream,
    balloonDrop, releaseBalloons, streamer, showStreamers,
    get busy() { return sparks.length + paper.length + balloons.length + ribbons.length; },
    hit,
    /** (?debug: the balloons now in the air, for the lab) */
    peek: () => balloons.map((b) => ({ x: b.x, y: b.y, w: b.spr.w, h: b.spr.h })),
    dispose() { cancelAnimationFrame(raf); removeEventListener('resize', onResize); removeEventListener('pointermove', onPointer); canvas.remove(); catchers.slice().forEach((c) => c.cv.remove()); },
  };
}
