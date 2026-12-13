// New Year: the disco lights, a button of their own in the top bar, beside the music's (the owner's
// words: "a button for lighting, like disco lights", its symbol a globe: a ball drawn with meridians and
// parallels, outlined while off and solid while on). Pressed, a mirror ball drops down out of it on a thin
// chain, spinning, its facets glinting, like the theme switch's earrings (src/ui/earrings.js; the motion
// is drop.js), hangs a moment and goes back up, while the lights fade in: coloured beams and the ball's
// spots of light, turning slowly about the button (about the ball while it is down, so they seem to come
// off it), sweeping across the page. Subtle: soft and faint, so the page stays easy to read. Pressed again,
// the lights fade out (no ball). They are on from the start (the owner's call, 13 Dec: on by default,
// stronger, the beams more diffused, the ball bigger on a shorter chain); turned off, they stay off for the
// tab (sessionStorage), and a page opens with them as they were left, and no ball.
//
// Cheap: the lights are one fixed layer over the page (under the bar), never taking the pointer, of two
// small canvases drawn once (at a quarter of the screen's resolution: they are soft anyway) and shown
// large, each turned by a CSS animation the compositor plays; nothing of them runs on the page's thread
// while they are on, and nothing of them exists while they are off. On a dark page they add light to it
// (screen); on a light one they tint it like coloured gels (multiply). A weak device (the lite tier) gets
// one canvas, at lower resolution, blended plainly. The ball is a strip of frames drawn once (on the
// visitor's way to the button: the pointer over it, the focus on it, a press) and stepped through by the
// compositor. With reduced motion nothing turns and nothing drops: the ball fades in hanging still, and
// the lights are a dim still wash.
import { makeHanger } from './drop.js';
import './droppers.css';

const KEY = 'dc-ny-disco'; // '0' once the lights are turned off, for the tab (on by default)
const D2R = Math.PI / 180;
// the lights' colours (a rave's, not a fairground's: no green); on a light page, no white (it would not show)
const PALETTE = ['#ff4fa3', '#41cfff', '#a06cff', '#ffcf5a', '#ff7a4d', '#5b8cff', '#ff5fd2'];
const SPOT_WHITE = '#fff3dc';
// on a light page, no wash of colour (it read as Holi powder): fewer, narrower beams, hard-edged, in gold,
// silver and blue, with the page clear between them, and no spots (the owner's call, 13 Dec: "(c)")
const CRISP = ['#c9961c', '#8c95a6', '#3c6bd0'];
// (on the To do page, pink for the blue: the owner's call, 13 Dec)
const CRISP_TODO = ['#c9961c', '#8c95a6', '#e2539c'];
const BALL = { fall: 380, hold: 850, rise: 460, swing: 7, period: 900, decay: 800, kick: 4 }; // ms, deg
const STILL_HOLD = 900; // ms: reduced motion's still ball
const SLOT = 4; // px: the slot under the button the chain comes down through, each side of it

/** A small seeded random (the ball's tiles and the spots are the same on every page). */
function seeded(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ICON = '<svg class="disco-toggle__icon" viewBox="0 0 20 20" aria-hidden="true">'
  + '<path class="disco-toggle__hook" d="M10 1.3v2.5"/>'
  + '<circle class="disco-toggle__ball" cx="10" cy="11.2" r="7.1"/>'
  + '<path class="disco-toggle__grid" d="M10 4.1c-4.2 3.6-4.2 10.6 0 14.2M10 4.1c4.2 3.6 4.2 10.6 0 14.2M2.9 11.2h14.2M4 7.5h12M4 14.9h12"/>'
  + '<path class="disco-toggle__spark" d="M17.1 1.2l.55 1.35 1.35.55-1.35.55-.55 1.35-.55-1.35-1.35-.55 1.35-.55z"/>'
  + '</svg>';

// ---- the mirror ball: a strip of frames, the ball turning a little more in each ----

// the lamps its tiles reflect (view space: x right, y up, z towards the viewer): a warm key light from
// above left, and the coloured lights of the room
const LAMPS = [
  { d: [-0.5, 0.55, 0.68], c: [1, 0.96, 0.88], p: 40, k: 1.5 },
  { d: [-0.85, -0.2, 0.48], c: [1, 0.3, 0.68], p: 22, k: 0.95 },
  { d: [0.8, 0.1, 0.58], c: [0.3, 0.82, 1], p: 22, k: 0.9 },
  { d: [0.2, -0.75, 0.62], c: [1, 0.78, 0.32], p: 24, k: 0.8 },
  { d: [0.45, 0.72, 0.5], c: [0.62, 0.45, 1], p: 24, k: 0.65 },
].map((l) => { const n = Math.hypot(...l.d); return { ...l, d: l.d.map((v) => v / n) }; });

/**
 * The ball, `frames` frames side by side, each `2r` CSS px square at `dpr`, turned `step` degrees more
 * than the last. Tiles in rows of latitude (fewer towards the poles), each set a little askew (so the
 * glints scatter), seen from a little below (the ball hangs above the eye). Returns the canvas and
 * `frame(f)`, which draws frame f into it: the caller draws them when it likes (some 6 ms each on a
 * laptop, several times that on a low-end phone).
 */
export function drawBall(r, dpr, frames, step, rows) {
  const S = Math.round(2 * r * dpr);
  const cv = document.createElement('canvas');
  cv.width = S * frames;
  cv.height = S;
  // on the CPU (willReadFrequently keeps a canvas off the GPU in Chromium): the GPU is handed the finished
  // strip, and compiles nothing for its hundreds of gradients the first time the ball comes down
  const g = cv.getContext('2d', { willReadFrequently: true });
  const rnd = seeded(11);
  const tiles = [];
  for (let i = 0; i < rows; i++) {
    const lat0 = -90 + (180 * i) / rows, lat1 = lat0 + 180 / rows, mid = (lat0 + lat1) / 2;
    const n = Math.max(4, Math.round(2 * rows * Math.cos(mid * D2R)));
    const off = (rnd() * 360) / n;
    for (let j = 0; j < n; j++) {
      tiles.push({ lat0, lat1, lon0: off + (360 * j) / n, lon1: off + (360 * (j + 1)) / n, jx: (rnd() - 0.5) * 0.16, jy: (rnd() - 0.5) * 0.16, shade: 0.6 + rnd() * 0.75 });
    }
  }
  const tilt = 14 * D2R, ct = Math.cos(tilt), st = Math.sin(tilt);
  const view = (lat, lon) => {
    const la = lat * D2R, lo = lon * D2R;
    const x = Math.cos(la) * Math.sin(lo), y = Math.sin(la), z = Math.cos(la) * Math.cos(lo);
    return [x, y * ct + z * st, z * ct - y * st];
  };
  const R = r * dpr;
  const frame = (f) => {
    const cx = f * S + S / 2, cy = S / 2, phi = f * step;
    // the ball under its tiles: dark, a little lighter towards the key light
    const body = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, '#4b4752');
    body.addColorStop(0.7, '#1b191f');
    body.addColorStop(1, '#0c0b0e');
    g.fillStyle = body;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    const glints = [];
    for (const t of tiles) {
      const latM = (t.lat0 + t.lat1) / 2, lonM = (t.lon0 + t.lon1) / 2 + phi;
      const c = view(latM, lonM);
      if (c[2] < 0.04) continue; // round the back
      // its normal, a little askew
      let nx = c[0] + t.jx, ny = c[1] + t.jy, nz = c[2];
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      // what it reflects towards the eye: the dim room (brighter above), and the lamps
      const rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1;
      const base = (0.46 + 0.34 * (ry * 0.5 + 0.5)) * t.shade * (0.56 + 0.44 * Math.sqrt(c[2]));
      let cr = base * 0.86, cg = base * 0.88, cb = base * 0.96, spec = 0;
      for (const l of LAMPS) {
        const s = Math.max(0, rx * l.d[0] + ry * l.d[1] + rz * l.d[2]) ** l.p * l.k;
        cr += s * l.c[0]; cg += s * l.c[1]; cb += s * l.c[2]; spec += s;
      }
      const gl = (t.lat1 - t.lat0) * 0.06, gn = (t.lon1 - t.lon0) * 0.06;
      const q = [
        view(t.lat0 + gl, t.lon0 + gn + phi), view(t.lat0 + gl, t.lon1 - gn + phi),
        view(t.lat1 - gl, t.lon1 - gn + phi), view(t.lat1 - gl, t.lon0 + gn + phi),
      ];
      g.fillStyle = `rgb(${Math.min(255, cr * 255) | 0},${Math.min(255, cg * 255) | 0},${Math.min(255, cb * 255) | 0})`;
      g.beginPath();
      g.moveTo(cx + q[0][0] * R, cy - q[0][1] * R);
      for (let k = 1; k < 4; k++) g.lineTo(cx + q[k][0] * R, cy - q[k][1] * R);
      g.closePath();
      g.fill();
      if (spec > 0.95) glints.push([cx + c[0] * R, cy - c[1] * R, Math.min(1, spec - 0.6)]);
    }
    // a soft sheen where the key light falls, and the glints: a little star on each tile that catches it
    const sheen = g.createRadialGradient(cx - R * 0.38, cy - R * 0.42, 0, cx - R * 0.38, cy - R * 0.42, R * 0.75);
    sheen.addColorStop(0, 'rgba(255,250,240,.22)');
    sheen.addColorStop(1, 'rgba(255,250,240,0)');
    g.fillStyle = sheen;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, a] of glints.slice(0, 6)) {
      const s = R * (0.16 + 0.1 * a);
      const glow = g.createRadialGradient(x, y, 0, x, y, s);
      glow.addColorStop(0, `rgba(255,255,255,${0.9 * a})`);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow;
      g.fillRect(x - s, y - s, 2 * s, 2 * s);
      g.fillStyle = `rgba(255,255,255,${0.75 * a})`;
      g.fillRect(x - s * 1.3, y - 0.5 * dpr, s * 2.6, dpr);
      g.fillRect(x - 0.5 * dpr, y - s * 1.3, dpr, s * 2.6);
    }
    g.restore();
    // its rim, crisp on a light page
    g.strokeStyle = 'rgba(10,8,12,.55)';
    g.lineWidth = dpr;
    g.beginPath();
    g.arc(cx, cy, R - dpr / 2, 0, Math.PI * 2);
    g.stroke();
  };
  return { cv, frame };
}

// ---- the lights: two canvases, beams and spots, drawn once and turned by the compositor ----

/** The beams: a fan of soft coloured rays out of the centre, faint at the source, fading far out, with
 * coloured light between them too (no gap of plain page: the owner's call, 13 Dec), each beam's colour
 * blending into the next's. */
function drawBeams(g, n, light, crisp = CRISP) {
  const c = n / 2;
  const rnd = seeded(5);
  if (light) { crispBeams(g, c, rnd, crisp); fadeOut(g, n, c, true); return; }
  const beams = [];
  let a = 0.25;
  while (a < Math.PI * 2 - 0.3) {
    beams.push({ a, w: 0.075 + rnd() * 0.06, col: PALETTE[beams.length % PALETTE.length], k: 0.75 + rnd() * 0.25 });
    a += 0.5 + rnd() * 0.45;
  }
  const rgba = (hex, al) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${al.toFixed(3)})`;
  if (g.createConicGradient) {
    const cg = g.createConicGradient(0, c, c);
    cg.addColorStop(0, 'rgba(0,0,0,0)');
    // (across each beam, a soft bell over the light between, FLOOR of a beam's: no hard edge to it, as
    // light through haze; between two beams, the one's colour turning into the next's)
    const FLOOR = 0.42;
    const BELL = [[-1, FLOOR], [-0.6, 0.6], [-0.3, 0.88], [0, 1], [0.3, 0.88], [0.6, 0.6], [1, FLOOR]];
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const last = beams[beams.length - 1], first = beams[0];
    const gapA = last.a + last.w, gapB = first.a - first.w + Math.PI * 2;
    const t = (Math.PI * 2 - gapA) / (gapB - gapA);
    const [r0, g0, b0] = hex(last.col), [r1, g1, b1] = hex(first.col);
    const wrap = `rgba(${Math.round(r0 + (r1 - r0) * t)},${Math.round(g0 + (g1 - g0) * t)},${Math.round(b0 + (b1 - b0) * t)},${(FLOOR * (last.k + (first.k - last.k) * t)).toFixed(3)})`;
    cg.addColorStop(0, wrap);
    for (const b of beams) {
      for (const [f, al] of BELL) cg.addColorStop(Math.min(1, Math.max(0, (b.a + f * b.w) / (Math.PI * 2))), rgba(b.col, al * b.k));
    }
    cg.addColorStop(1, wrap);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.fillRect(0, 0, n, n);
  } else {
    // (no conic gradients: a wash of the beams' colours, and each beam a few wedges over it, narrower and
    // brighter towards its middle)
    beams.forEach((b, i) => {
      const next = beams[(i + 1) % beams.length];
      g.fillStyle = rgba(b.col, 0.42 * b.k);
      g.beginPath();
      g.moveTo(c, c);
      g.arc(c, c, c, b.a, next.a + (i === beams.length - 1 ? Math.PI * 2 : 0));
      g.closePath();
      g.fill();
    });
    for (const b of beams) {
      for (const [f, al] of [[1, 0.25], [0.6, 0.35], [0.3, 0.45]]) {
        g.fillStyle = rgba(b.col, al * b.k);
        g.beginPath();
        g.moveTo(c, c);
        g.arc(c, c, c, b.a - b.w * f, b.a + b.w * f);
        g.closePath();
        g.fill();
      }
    }
  }
  fadeOut(g, n, c, light);
  // and a haze about the source, the beams' colours mixed in the air (on a dark page)
  if (!light) {
    const haze = g.createRadialGradient(c, c, 0, c, c, c * 0.6);
    haze.addColorStop(0, 'rgba(255,170,230,.34)');
    haze.addColorStop(0.35, 'rgba(160,120,255,.14)');
    haze.addColorStop(1, 'rgba(90,140,255,0)');
    g.fillStyle = haze;
    g.fillRect(0, 0, n, n);
  }
}

/** A light page's beams: fewer and narrower, each a hard-edged wedge with a brighter core, in turn gold,
 * silver and blue (pink on the To do page), the page clear between them. */
function crispBeams(g, c, rnd, crisp) {
  const rgba = (hex, al) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${al.toFixed(3)})`;
  let a = 0.3, i = 0;
  while (a < Math.PI * 2 - 0.5) {
    const w = 0.022 + rnd() * 0.016, col = crisp[i++ % crisp.length];
    for (const [f, al] of [[1, 0.5], [0.45, 0.85]]) {
      g.fillStyle = rgba(col, al);
      g.beginPath();
      g.moveTo(c, c);
      g.arc(c, c, c, a - w * f, a + w * f);
      g.closePath();
      g.fill();
    }
    a += 0.85 + rnd() * 0.5;
  }
}

/** Along each beam: nothing at the source, full a little way out, fading to nothing at the edge. */
function fadeOut(g, n, c, light) {
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createRadialGradient(c, c, 0, c, c, c);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(0.04, 'rgba(0,0,0,.45)');
  fade.addColorStop(0.12, 'rgba(0,0,0,1)');
  fade.addColorStop(0.55, light ? 'rgba(0,0,0,.9)' : 'rgba(0,0,0,.85)');
  fade.addColorStop(0.85, 'rgba(0,0,0,.6)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, n, n);
  g.globalCompositeOperation = 'source-over';
}

/** The ball's spots: small soft patches of light scattered round the centre (none close to it). */
function drawSpots(g, n, scale, light) {
  const c = n / 2;
  const rnd = seeded(23);
  // one per this many CSS px square, on average
  const count = Math.round((Math.PI * (c * scale) ** 2) / (165 * 165));
  const prev = g.globalCompositeOperation;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const rr = c * Math.sqrt(0.012 + rnd() * 0.988), a = rnd() * Math.PI * 2;
    const x = c + rr * Math.cos(a), y = c + rr * Math.sin(a);
    const far = rr / c;
    const s = (3 + rnd() * 4.5 + far * 3) / scale; // px: larger and softer further out
    const white = !light && rnd() < 0.55;
    const col = white ? SPOT_WHITE : PALETTE[(rnd() * PALETTE.length) | 0];
    const al = (0.55 + rnd() * 0.45) * (1 - far * 0.45);
    const r = parseInt(col.slice(1, 3), 16), gg = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
    const dot = g.createRadialGradient(x, y, 0, x, y, s);
    dot.addColorStop(0, `rgba(${r},${gg},${b},${al.toFixed(3)})`);
    dot.addColorStop(0.55, `rgba(${r},${gg},${b},${(al * 0.6).toFixed(3)})`);
    dot.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    g.fillStyle = dot;
    g.fillRect(x - s, y - s, 2 * s, 2 * s);
  }
  g.globalCompositeOperation = prev;
}

/**
 * @param {{ reduced: boolean, lite: boolean, phone: boolean }} o
 * @returns {() => void} cleanup: removes everything it added (the lights' state stays kept for the tab)
 */
export function setupDisco({ reduced, lite, phone, drops = true }) {
  const tools = document.querySelector('.topbar__tools');
  if (!tools) return () => {};
  const root = document.documentElement;
  const music = tools.querySelector('[data-music-toggle]');

  // ---- the button ----
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'icon-btn disco-toggle';
  button.setAttribute('aria-label', 'Disco lights');
  button.setAttribute('aria-pressed', 'false');
  button.dataset.discoToggle = '';
  button.title = 'Disco lights';
  button.innerHTML = ICON;
  if (music) music.after(button);
  else tools.insertBefore(button, tools.querySelector('[data-theme-toggle]'));

  const read = () => { try { return sessionStorage.getItem(KEY) !== '0'; } catch { return true; } };
  const write = (v) => { try { sessionStorage.setItem(KEY, v ? '1' : '0'); } catch { /* private mode */ } };
  const weak = () => lite || root.classList.contains('tier-lite');
  const isLight = () => root.dataset.theme === 'light';
  // (CSS px to a canvas px: a quarter of the screen's resolution for the soft light of a dark page; finer
  // for a light page's hard-edged beams)
  const lightScale = () => (isLight() ? (weak() ? 4 : 2.5) : weak() ? 6 : 4);

  let on = false;
  let gone = false;
  let idle = 0;

  // ---- the lights ----
  let lights = null; // { el, origin, canvases, at: { x, y }, R }
  let fade = null;
  let themeWatch = null;

  /** The button's centre as it is with the bar down (wherever the bar is now: slid away, or the publication's waiting above). */
  const source = () => {
    const bar = button.closest('[data-topbar]');
    const r = button.getBoundingClientRect();
    if (!bar) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const b = bar.getBoundingClientRect(), t = tools.getBoundingClientRect();
    // the tools sit in the middle of the bar's height; the button in the middle of theirs
    return { x: r.left + r.width / 2, y: (b.height - t.height) / 2 + (r.top - t.top) + r.height / 2 };
  };

  /** How far the lights must reach from their source to cover the screen, even from the ball at its lowest. */
  const reach = (at, extra) => Math.ceil(Math.max(
    Math.hypot(at.x, at.y), Math.hypot(innerWidth - at.x, at.y),
    Math.hypot(at.x, innerHeight - at.y), Math.hypot(innerWidth - at.x, innerHeight - at.y),
  ) + extra);

  const crisp = document.body.classList.contains('page--todo') ? CRISP_TODO : CRISP;
  const drawLights = () => {
    const light = isLight();
    for (const cv of lights.canvases) {
      const g = cv.getContext('2d', { willReadFrequently: true }); // on the CPU, as the ball (drawBall)
      g.clearRect(0, 0, cv.width, cv.height);
      if (cv.dataset.kind !== 'spots') drawBeams(g, cv.width, light, crisp);
      if (cv.dataset.kind !== 'beams' && !light) drawSpots(g, cv.width, lights.scale, light);
    }
  };

  /** Size and place the lights for the window as it is (style writes only, but for the button's place). */
  const placeLights = () => {
    if (!lights) return;
    const at = source();
    const R = reach(at, Math.min(260, innerHeight * 0.3));
    lights.at = at;
    lights.origin.style.left = `${at.x}px`;
    lights.origin.style.top = `${at.y}px`;
    for (const cv of lights.canvases) {
      cv.style.width = cv.style.height = `${2 * R}px`;
      cv.style.left = cv.style.top = `${-R}px`;
    }
    // much larger than they were drawn for: drawn again, finer
    if (R > lights.R * 1.25) { lights.R = R; sizeCanvases(); drawLights(); }
  };

  const sizeCanvases = () => {
    for (const cv of lights.canvases) cv.width = cv.height = Math.max(128, Math.min(1024, Math.round((2 * lights.R) / lights.scale)));
  };

  const makeLights = () => {
    const el = document.createElement('div');
    el.className = 'ny-lights';
    el.setAttribute('aria-hidden', 'true');
    if (reduced) el.classList.add('is-still');
    const origin = document.createElement('div');
    origin.className = 'ny-lights__origin';
    el.append(origin);
    // a weak device, or nothing turning: one canvas, beams and spots together
    const kinds = weak() || reduced ? ['both'] : ['beams', 'spots'];
    const canvases = kinds.map((k) => {
      const cv = document.createElement('canvas');
      cv.className = `ny-lights__${k}`;
      cv.dataset.kind = k;
      origin.append(cv);
      return cv;
    });
    const at = source();
    lights = { el, origin, canvases, at, R: reach(at, Math.min(260, innerHeight * 0.3)), scale: lightScale() };
    sizeCanvases();
    drawLights();
    document.body.append(el);
    placeLights();
    // the page's theme switched while they are on: drawn again for it
    themeWatch = new MutationObserver(() => { if (lights) { lights.scale = lightScale(); sizeCanvases(); drawLights(); } });
    themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  };

  const dropLights = () => {
    themeWatch?.disconnect();
    themeWatch = null;
    lights?.el.remove();
    lights = null;
  };

  /** Fade the lights to `to` (0 or 1), from wherever they are; off, they are taken away once faded. */
  const fadeLights = (to, { delay = 0, duration = 900 } = {}) => {
    const el = lights.el;
    const from = fade ? Number(getComputedStyle(el).opacity) : 1 - to;
    fade?.cancel();
    el.style.opacity = String(to);
    fade = el.animate([{ opacity: from }, { opacity: to }], { duration, delay, easing: to ? 'cubic-bezier(.3,0,.3,1)' : 'ease-in', fill: 'backwards' });
    const mine = fade;
    fade.finished.then(() => {
      if (fade !== mine) return;
      fade = null;
      if (!to) dropLights();
    }, () => {});
  };

  // ---- the ball ----
  let ball = null; // { hanger, sprite, r, frames, spin, ... }
  const ballSize = () => (innerWidth < 600 ? 44 : innerWidth < 1100 ? 54 : 60);

  /** It turns (its frames stepped through, looping) once all its frames are drawn, while it is out. */
  const turn = () => {
    ball.spin?.cancel();
    ball.spin = null;
    if (reduced || ball.drawn < ball.frames || !ball.hanger.out) return;
    const { strip, r, frames } = ball;
    ball.spin = strip.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-2 * r * frames}px)` }], {
      duration: frames * (weak() ? 70 : 60), iterations: Infinity, easing: `steps(${frames})`,
    });
  };
  const whenIdle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 150 }) : setTimeout(fn, 16));

  /** Draw the ball ahead (on the way to the button), so a press drops it at once: its first frame now, the
   * rest a few at a time while the page is idle (all at once, they held a low-end phone's page up for a
   * second), so a press never waits on them; it turns once they are all there. */
  const prepare = () => {
    if (ball || gone) return;
    const r = ballSize();
    const w = weak();
    const dpr = Math.min(devicePixelRatio || 1, w ? 1 : 1.5);
    const frames = reduced ? 1 : w ? 18 : 30;
    const step = w ? 3.4 : 2;
    const pic = drawBall(r, dpr, frames, step, w ? 14 : 18);
    pic.frame(0);
    const strip = pic.cv;
    strip.className = 'ny-ball__strip';
    strip.style.width = `${2 * r * frames}px`;
    strip.style.height = `${2 * r}px`;
    const hanger = makeHanger({ name: 'ball', reduced });
    const chain = document.createElement('div');
    chain.className = 'ny-ball__chain';
    const bob = document.createElement('div');
    bob.className = 'ny-ball';
    bob.style.width = bob.style.height = `${2 * r}px`;
    bob.innerHTML = '<div class="ny-ball__halo"></div><div class="ny-ball__cap"></div><div class="ny-ball__face"></div>';
    bob.querySelector('.ny-ball__face').append(strip);
    // glints that come and go on its face, each at its own pace
    const rnd = seeded(31);
    for (let i = 0; i < (w ? 3 : 5); i++) {
      const s = document.createElement('span');
      s.className = 'ny-ball__glint';
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.8 * r;
      s.style.left = `${r + d * Math.cos(a)}px`;
      s.style.top = `${r + d * Math.sin(a)}px`;
      s.style.animationDuration = `${0.9 + rnd() * 0.8}s`;
      s.style.animationDelay = `${-rnd() * 1.5}s`;
      bob.append(s);
    }
    hanger.lift.append(chain, bob);
    ball = { hanger, strip, chain, bob, r, frames, step, spin: null, drawn: 1 };
    const more = (dl) => {
      if (gone || ball?.strip !== strip) return;
      const t0 = performance.now();
      const room = () => (dl && !dl.didTimeout ? dl.timeRemaining() > 2 : performance.now() - t0 < 6);
      do pic.frame(ball.drawn++); while (ball.drawn < frames && room());
      // the rest: while the ball is out (a press came first), straight on, so it starts turning while it
      // hangs; until then, when the page is idle
      if (ball.drawn < frames) { if (ball.hanger.out) setTimeout(more, 0); else whenIdle(more); } else turn();
    };
    if (frames > 1) whenIdle(more);
  };

  // (drops false: the lights alone, no ball, so nothing of it is drawn either: the IA tracker and To do pages)
  const onIntent = () => prepare();
  if (drops) {
    button.addEventListener('pointerenter', onIntent);
    button.addEventListener('focus', onIntent);
    button.addEventListener('pointerdown', onIntent);
  }

  /** The ball comes down out of the button, hangs, and goes back up; the lights, meanwhile, come off it. */
  const dropBall = () => {
    prepare();
    const { hanger, chain, bob, r } = ball;
    // read once: where the button's glyph ends, and the bar's edge
    const glyph = button.querySelector('svg').getBoundingClientRect();
    const btn = button.getBoundingClientRect();
    const bar = button.closest('[data-topbar]');
    const edge = Math.round(bar ? bar.getBoundingClientRect().bottom : btn.bottom);
    const px = Math.round(btn.left + btn.width / 2), py = Math.round(glyph.bottom);
    const below = edge - py; // the line's length inside the bar
    // the chain under the bar: 0.6 of what it was (the owner's call), to the top of the ball's cap
    const line = Math.round(0.6 * (Math.min(210, Math.max(120, innerHeight * 0.2)) - 45));
    const yBall = below + line + 7 + r;
    const halo = r * 1.9;
    const hide = yBall + halo - below + 6; // lifted this far, all of it is behind the bar's edge
    hanger.place({ px, py, edge, slot: SLOT, hide });
    bob.style.left = `${-r}px`;
    bob.style.top = `${yBall - r}px`;
    const capTop = yBall - r - 7;
    const top = -Math.ceil(hide * 0.22 + 8);
    chain.style.top = `${top}px`;
    chain.style.height = `${capTop - top}px`;
    // the lights' source follows the ball while it is down: from the button, to the ball, and back
    const followers = [];
    if (lights && !reduced) {
      const at = lights.at;
      followers.push({
        el: lights.origin,
        map: (u, th) => {
          const d = yBall - u * hide, s = Math.sin(th * D2R), c = Math.cos(th * D2R);
          const w = Math.max(0, Math.min(1.2, 1 - u));
          return `translate3d(${(w * (px - d * s - at.x)).toFixed(1)}px, ${(w * (py + d * c - at.y)).toFixed(1)}px, 0)`;
        },
      });
    }
    hanger.drop({ ...BALL, hold: reduced ? STILL_HOLD : BALL.hold, followers, gone: () => { ball?.spin?.cancel(); if (ball) ball.spin = null; } });
    // it turns now if its frames are all drawn (if not, prepare's drawing sets it turning when they are)
    if (!ball.spin) turn();
  };

  const setPressed = () => {
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? 'Turn the disco lights off' : 'Disco lights';
  };

  const turnOn = (withBall) => {
    on = true;
    write(true);
    setPressed();
    if (!lights) makeLights();
    else placeLights();
    if (withBall) dropBall();
    // they come up as the ball comes out of the bar (straight away without it)
    fadeLights(1, { delay: withBall && !reduced ? 260 : 0, duration: reduced ? 600 : 1100 });
  };

  const turnOff = () => {
    on = false;
    write(false);
    setPressed();
    ball?.hanger.up();
    if (lights) fadeLights(0, { duration: reduced ? 400 : 750 });
  };

  const onClick = () => { if (on) turnOff(); else turnOn(drops); };
  button.addEventListener('click', onClick);

  // the window resized, or the bar laid out anew as its fonts came: the lights' source moved with the button
  let placing = 0;
  const onResize = () => {
    if (placing || !lights) return;
    placing = requestAnimationFrame(() => { placing = 0; placeLights(); });
  };
  addEventListener('resize', onResize);
  document.fonts?.ready.then(() => { if (!gone) onResize(); });

  // on (as they are by default, unless turned off in this tab): on from the start, pressed, and no ball (the
  // lights come up once the page is quiet)
  if (read()) {
    on = true;
    setPressed();
    const go = () => { idle = 0; if (!gone && on && !lights) turnOn(false); };
    idle = window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 300);
  }

  // ?debug: hooks for the lab
  if (new URLSearchParams(location.search).has('debug')) {
    window.__disco = { get on() { return on; }, get lights() { return lights; }, get ball() { return ball; }, phone };
  }

  return () => {
    gone = true;
    if (idle) (window.cancelIdleCallback ?? clearTimeout)(idle);
    cancelAnimationFrame(placing);
    removeEventListener('resize', onResize);
    button.removeEventListener('click', onClick);
    button.removeEventListener('pointerenter', onIntent);
    button.removeEventListener('focus', onIntent);
    button.removeEventListener('pointerdown', onIntent);
    fade?.cancel();
    fade = null;
    dropLights();
    ball?.spin?.cancel();
    ball?.hanger.stop();
    ball = null;
    button.remove();
    if (window.__disco) delete window.__disco;
  };
}
