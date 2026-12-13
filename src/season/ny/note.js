// The New Year (26 December to 1 January): a note on glass, on the coming-soon pages (workshops,
// outreach; never the page not found). As the page's curtain parts, a sheet of glass stands over the
// whole screen, and on it "Just like 2027" and, under it, "HAPPY NEW YEARRR!!!" are written in white
// marker, stroke by stroke, the way a hand writes them: each stroke an SVG path uncovered along its
// length (stroke-dashoffset, by the browser's own animations), in writing order, the pen pausing at
// sharp turns and lifting between strokes, a brighter tip where it is writing. The letters are drawn
// by hand in note-hand.js; here they are leaned, tilted uphill and shaken a little. The note stays,
// and the glass and note fade away at the visitor's first scroll, click, tap or key, or after 12 s.
// No animation loop and no layout or style reads: a dozen seconds of the browser's own animations,
// then gone; its setting up is done a few milliseconds at a time, so the curtain never waits on it.
// With reduced motion: the note is there already written, and fades the same way. Under the lite tier:
// no pen tip, no sliding streak, no shadow under the ink (but in the lit house, where it is needed).
import { GLYPHS, noteLines } from './note-hand.js';
import { nyYear } from '../nyYear.js';

const NS = 'http://www.w3.org/2000/svg';
const SLANT = Math.tan((11 * Math.PI) / 180); // the hand's lean to the right
const TILT = -5.5; // the lines run uphill to the right (degrees)
const INK = 10.5; // the marker's width, in letter units (a capital is 100 tall)
const WRITE = 3600; // the whole note, pen down to pen up (ms)
const START = 380; // the glass first, then the pen
const STAY = 12000; // from the start, unless the visitor moves on first
const TIP = 12; // the wet, brighter head of the line (letter units)

/**
 * Put up the glass and write the note on it (the page's curtain opening is the moment to call it).
 * @param {{ reduced?: boolean, lite?: boolean }} ctx
 * @returns {() => void} removes it all at once (safe to call twice, or after it has gone by itself)
 */
export function playNote({ reduced = false, lite = false } = {}) {
  const animate = !reduced && typeof Element.prototype.animate === 'function';
  // every animation here counts from this moment, however late it is made
  const base = animate ? document.timeline?.currentTime ?? null : null;
  const anims = [];
  const timed = (a) => { if (base !== null) a.startTime = base; anims.push(a); return a; };

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const glass = document.createElement('div');
  glass.className = 'ny-glass' + (lite ? ' ny-glass--lite' : '');
  glass.setAttribute('aria-hidden', 'true');
  const streak = document.createElement('i');
  streak.className = 'ny-glass__streak';
  glass.append(streak);
  document.body.append(glass);

  // the glass comes in first: a quick fade, its streak of light sliding into place as a pane does
  if (typeof glass.animate === 'function') {
    timed(glass.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 250 : 650, easing: 'cubic-bezier(.2,.6,.3,1)' }));
    if (animate && !lite) timed(streak.animate([{ transform: 'translateX(-14vw)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1500, easing: 'cubic-bezier(.2,.7,.2,1)' }));
  }

  // the note, in the tasks after, a few milliseconds at a time (the page's curtain is opening, and a
  // slow phone's long task would stop it): first where every stroke goes and when it is written (a
  // quick pass), then each stroke drawn and given its animations in writing order, the first ones
  // first, each counted from the start. A stroke whose time is close is made at once, whatever the
  // time it takes (one made late would appear half written). (With reduced motion, all at once.)
  function* build() {
    const strokes = layOut(), box = bounds(strokes);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ny-note' + (animate ? ' ny-note--write' : ''));
    svg.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`);
    svg.style.setProperty('--ar', (box.w / box.h).toFixed(4));
    const ink = document.createElementNS(NS, 'g'), tips = document.createElementNS(NS, 'g');
    ink.setAttribute('class', 'ny-note__ink');
    svg.append(ink, tips);
    glass.append(svg);
    const plan = animate ? schedule(strokes) : null;
    for (let i = 0; i < strokes.length; i++) {
      if (plan) yield START + plan[i].keys[0].t;
      // (the ink's length counted as 100 whatever it is, so that its dashes are set once, in the CSS)
      const path = ink.appendChild(line(trace(strokes[i]), plan ? 100 : strokes[i].len));
      if (plan) pen(strokes[i], path, plan[i], tips);
    }
  }
  const making = build(), began = performance.now();
  const slice = () => {
    const now = performance.now(), until = now + 6;
    let r;
    do r = making.next(); while (!r.done && (performance.now() < until || r.value - (now - began) < 200));
    if (!r.done) step = setTimeout(slice, 0);
  };
  let step = setTimeout(slice, 0);

  /**
   * One stroke's animations, running only while it is being written (so that a frame updates the
   * stroke under the pen, not all of them): the line uncovered from its start as the pen moves (its
   * one dash, set in the CSS, sits just off the start until then: a dash ending exactly at the start
   * would still show its round end), and the pen's tip, a short brighter dash riding on the head of
   * the line with a faint halo round it, gone again as the pen lifts.
   */
  function pen(s, path, { keys }, tips) {
    const t0 = keys[0].t, t1 = keys[keys.length - 1].t;
    const timing = (fill) => ({ duration: t1 - t0, delay: START + t0, fill });
    const frames = (at) => keys.map((key, j) => ({
      offset: (key.t - t0) / (t1 - t0),
      easing: keys[j + 1] && keys[j + 1].s > key.s ? 'cubic-bezier(.36,.08,.6,.96)' : 'linear',
      ...at(key.s),
    }));
    timed(path.animate(frames((w) => ({ strokeDashoffset: 100 - (w / s.len) * 100 })), timing('forwards')));
    if (lite) return;
    for (const cls of ['ny-note__halo', 'ny-note__tip']) {
      const tip = tips.appendChild(line(path.getAttribute('d'), s.len, cls));
      tip.style.strokeDasharray = `${TIP} ${s.len * 2 + 40}`;
      tip.style.strokeDashoffset = `${TIP + 1}`;
      timed(tip.animate(frames((w) => ({ strokeDashoffset: TIP - w })), timing('none')));
    }
  }

  // ---- away: the visitor's first scroll, click, tap or key, or the time ----
  // (no reading of scrollY or of styles here: on a page just changed, either makes the browser lay it
  // all out there and then, which on a slow phone stops the curtain for a tenth of a second. A scroll
  // in the first moments, before anyone could have scrolled, is the browser's own and is let pass.)
  let gone = false, fading = null;
  const since = performance.now();
  const away = () => {
    if (gone || fading) return;
    off();
    if (typeof glass.animate !== 'function') { cleanup(); return; }
    // (from wherever its fade-in has got to: the one keyframe, so it starts from the opacity as it is)
    fading = glass.animate({ opacity: 0 }, { duration: 650, easing: 'cubic-bezier(.25,.6,.4,1)', fill: 'forwards' });
    fading.finished.then(cleanup, cleanup);
  };
  const onScroll = () => { if (performance.now() - since > 300) away(); };
  const onKey = (e) => { if (!['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) away(); };
  const opts = { passive: true, capture: true };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('wheel', away, opts);
  addEventListener('touchmove', away, opts);
  addEventListener('pointerdown', away, opts);
  addEventListener('keydown', onKey, true);
  const timer = setTimeout(away, STAY);
  function off() {
    clearTimeout(timer);
    removeEventListener('scroll', onScroll, { passive: true });
    removeEventListener('wheel', away, opts);
    removeEventListener('touchmove', away, opts);
    removeEventListener('pointerdown', away, opts);
    removeEventListener('keydown', onKey, true);
  }
  function cleanup() {
    if (gone) return;
    gone = true;
    off();
    clearTimeout(step);
    for (const a of anims) a.cancel();
    fading?.cancel();
    glass.remove();
    style.remove();
  }
  return cleanup;
}

// ---- the letters, set out ----

/**
 * Where every stroke goes, in writing order (a quick pass: no curves yet): { runs (its points, in the
 * letter's own units, between sharp turns), m (the letter's place, lean and shake), lens (each run's
 * length on the note, near enough), len, a, b (its ends), line, box }.
 */
function layOut() {
  const rand = seeded(2027);
  const out = [];
  noteLines(nyYear()).forEach((ln, li) => {
    let pen = 0, prev = '';
    const lineM = mul(translate(ln.x, ln.y), mul(rotate(ln.tilt), mul(scale(ln.scale), translate(0, -100))));
    for (const g of ln.glyphs) {
      if (g === ' ') { pen += ln.space; prev = g; continue; }
      const [adv, strokes] = GLYPHS[g];
      if (prev && prev !== ' ') pen += g === '!' ? (prev === '!' ? 4 : 9) : ln.gap;
      // the hand is never quite steady: each letter a touch turned, sized and off the line, and the
      // line itself drifting a little up and down as it goes (a long joined word turns less)
      const turn = (rand() - 0.5) * 6 * Math.min(1, 60 / adv);
      const size = (1 + (rand() - 0.5) * 0.12) * (1 + (ln.grow || 0) * pen / 1000);
      const dy = (rand() - 0.5) * 7 + Math.sin(pen / 190 + li * 2) * 3;
      const dx = (rand() - 0.5) * 4;
      const letterM = mul(translate(adv / 2 + dx, 100 + dy), mul(rotate(turn), mul(scale(size), translate(-adv / 2, -100))));
      const m = mul(rotate(TILT), mul(lineM, mul(translate(pen, 0), mul(LEAN, letterM))));
      for (const s of strokes) out.push(stroke(s, m, li, rand));
      pen += adv;
      prev = g;
    }
  });
  return out;
}

const LEAN = [1, 0, -SLANT, 1, 100 * SLANT, 0]; // lean about the line the letters sit on

/**
 * One stroke: its points split into runs at the sharp turns. A long straight run gets a slight bow
 * (no hand draws a ruled line). Its lengths are measured along the points, which the curve through
 * them follows closely enough for the pen's timing.
 */
function stroke(src, m, li, rand) {
  const runs = [[]];
  for (const tok of src.trim().split(/\s+/)) {
    const corner = tok.endsWith('*');
    const [x, y] = tok.replace('*', '').split(',').map(Number);
    runs[runs.length - 1].push([x, y]);
    if (corner) runs.push([[x, y]]);
  }
  if (runs[runs.length - 1].length < 2) runs.pop();
  for (const run of runs) {
    if (run.length !== 2) continue;
    const [p, q] = run, l = dist(p, q);
    if (l < 28) continue;
    const bow = (rand() - 0.5) * 0.05 * l, mid = lerp(p, q, 0.42 + rand() * 0.16);
    run.splice(1, 0, [mid[0] - ((q[1] - p[1]) / l) * bow, mid[1] + ((q[0] - p[0]) / l) * bow]);
  }
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const lens = runs.map((run) => {
    let l = 0, prev = null;
    for (const p of run) {
      const q = apply(m, p);
      box[0] = Math.min(box[0], q[0]); box[1] = Math.min(box[1], q[1]); box[2] = Math.max(box[2], q[0]); box[3] = Math.max(box[3], q[1]);
      if (prev) l += dist(prev, q);
      prev = q;
    }
    return l;
  });
  const last = runs[runs.length - 1];
  return { runs, m, lens, len: lens.reduce((t, l) => t + l, 0), a: apply(m, runs[0][0]), b: apply(m, last[last.length - 1]), line: li, box };
}

/** A stroke's path: a smooth curve through each run's points, set in its place on the note. */
function trace({ runs, m }) {
  let d = '';
  for (const run of runs) {
    const segs = curve(run);
    if (!d) d = `M${f(apply(m, segs[0][0]))}`;
    for (const [, c1, c2, p1] of segs) d += `C${f(apply(m, c1))} ${f(apply(m, c2))} ${f(apply(m, p1))}`;
  }
  return d;
}

/** A smooth curve through the points (centripetal Catmull-Rom, which never loops or overshoots), as cubic Béziers. */
function curve(pts) {
  if (pts.length === 2) {
    const [p, q] = pts;
    return [[p, lerp(p, q, 1 / 3), lerp(p, q, 2 / 3), q]];
  }
  const n = pts.length;
  const at = (i) => (i < 0 ? lerp(pts[1], pts[0], 2) : i >= n ? lerp(pts[n - 2], pts[n - 1], 2) : pts[i]);
  const segs = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const a = Math.max(1e-3, Math.sqrt(dist(p0, p1))), b = Math.max(1e-3, Math.sqrt(dist(p1, p2))), c = Math.max(1e-3, Math.sqrt(dist(p2, p3)));
    const c1 = [0, 1].map((k) => (a * a * p2[k] - b * b * p0[k] + (2 * a * a + 3 * a * b + b * b) * p1[k]) / (3 * a * (a + b)));
    const c2 = [0, 1].map((k) => (c * c * p1[k] - b * b * p3[k] + (2 * c * c + 3 * c * b + b * b) * p2[k]) / (3 * c * (c + b)));
    segs.push([p1, c1, c2, p2]);
  }
  return segs;
}

// ---- the pen's timing ----

/**
 * When each stroke is written: a stroke takes longer the longer it is (but a long one goes faster),
 * the pen slows into and out of every sharp turn and rests there a moment, and lifts between strokes
 * for longer the further it travels (a new line most of all); the pace is set so that the whole note
 * takes WRITE. Returns, per stroke, its moments: { keys: [{ t (ms), s: length written by then }] }.
 */
function schedule(strokes) {
  const REST = 30; // at a sharp turn (ms)
  const lift = (i) => {
    const a = strokes[i - 1], b = strokes[i];
    return 20 + 2.9 * Math.sqrt(dist(a.b, b.a)) + (a.line !== b.line ? 150 : 0);
  };
  const pace = (l) => Math.pow(l, 0.72);
  let fixed = 0, inked = 0;
  strokes.forEach((s, i) => {
    if (i) fixed += lift(i);
    fixed += REST * (s.lens.length - 1);
    for (const l of s.lens) inked += pace(l);
  });
  const k = Math.max(0.2, (WRITE - fixed) / inked);
  let t = 0;
  return strokes.map((s, i) => {
    if (i) t += lift(i);
    const keys = [{ t, s: 0 }];
    let done = 0;
    s.lens.forEach((l, r) => {
      if (r) { t += REST; keys.push({ t, s: done }); }
      t += Math.max(14, k * pace(l));
      done += l;
      keys.push({ t, s: done });
    });
    return { keys };
  });
}

// ---- small helpers ----

function line(d, len, cls) {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  p.setAttribute('pathLength', +len.toFixed(2));
  if (cls) p.setAttribute('class', cls);
  return p;
}

/** The note's box (round the strokes' points, which the curves keep close to), with room for the ink. */
function bounds(strokes) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const { box } of strokes) {
    x0 = Math.min(x0, box[0]); y0 = Math.min(y0, box[1]); x1 = Math.max(x1, box[2]); y1 = Math.max(y1, box[3]);
  }
  const pad = INK * 2;
  return { x: Math.floor(x0 - pad), y: Math.floor(y0 - pad), w: Math.ceil(x1 - x0 + pad * 2), h: Math.ceil(y1 - y0 + pad * 2) };
}

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f = (p) => `${Math.round(p[0] * 10) / 10},${Math.round(p[1] * 10) / 10}`;
// 2D affine matrices [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const translate = (x, y) => [1, 0, 0, 1, x, y];
const scale = (s) => [s, 0, 0, s, 0, 0];
const rotate = (deg) => { const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, 0, 0]; };
/** The same shake every time (the note is designed, not rolled). */
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- its look (kept here, so that the module stands alone and loads without a build step) ----
// The glass: barely a tint, a broad soft reflection and a thin bright streak across it on the
// diagonal, a hint of fog where the note is, and its edges catching the light; the page stays clear
// through it. Above the page and its top bar, under the curtain between pages and the cursor. The
// note sits over the middle-right of a wide screen and in the middle of a tall one, as large as fits.
const CSS = `
.ny-glass {
  position: fixed; inset: 0; z-index: calc(var(--z-veil, 15) - 1); pointer-events: none; overflow: hidden;
  contain: strict;
  --lit: 255 255 255; --k: 1;
  background:
    radial-gradient(ellipse 60% 50% at 64% 58%, rgb(var(--lit) / calc(.05 * var(--k))), transparent 72%),
    rgb(255 250 244 / calc(.035 * var(--k)));
  box-shadow:
    inset 0 0 0 1px rgb(var(--lit) / .16), inset 0 2px 0 rgb(var(--lit) / .3), inset 2px 0 0 rgb(var(--lit) / .16),
    inset 0 -2px 0 rgb(0 0 0 / .3), inset -2px 0 0 rgb(0 0 0 / .22),
    inset 0 0 0 7px rgb(var(--lit) / .03), inset 0 0 120px rgb(var(--lit) / .06);
}
.ny-glass__streak {
  position: absolute; inset: -10% -20%; display: block;
  background:
    linear-gradient(115deg, transparent 18%, rgb(var(--lit) / calc(.055 * var(--k))) 24%, rgb(var(--lit) / calc(.085 * var(--k))) 27%, rgb(var(--lit) / calc(.03 * var(--k))) 31%, transparent 36%),
    linear-gradient(115deg, transparent 37.5%, rgb(var(--lit) / calc(.15 * var(--k))) 38%, transparent 38.7%),
    linear-gradient(115deg, transparent 66%, rgb(var(--lit) / calc(.045 * var(--k))) 70%, rgb(var(--lit) / calc(.065 * var(--k))) 71.5%, transparent 75%),
    linear-gradient(115deg, transparent 77.4%, rgb(var(--lit) / calc(.1 * var(--k))) 77.9%, transparent 78.5%);
}
.ny-note {
  position: absolute; left: 64vw; top: 60vh; top: 60dvh; height: auto; overflow: visible;
  width: min(54vw, 44vh * var(--ar)); width: min(54vw, 44dvh * var(--ar));
  translate: -50% -50%;
  fill: none; stroke-linecap: round; stroke-linejoin: round;
  filter: drop-shadow(0 2px 2.5px rgb(24 6 14 / .5));
}
.ny-note__ink path { stroke: rgb(255 252 245 / .92); stroke-width: ${INK}; }
.ny-note--write .ny-note__ink path { stroke-dasharray: 100 120; stroke-dashoffset: 101; }
.ny-note__tip { stroke: #fff; stroke-width: ${INK + 1.6}; }
.ny-note__halo { stroke: rgb(255 248 230 / .2); stroke-width: ${INK * 2}; }
.ny-glass--lite .ny-note { filter: none; }
/* a tall screen: the note across the middle, a little below the sign (on a tablet, no wider than a
   hand would write it) */
@media (max-aspect-ratio: 9 / 10) {
  .ny-note { left: 50vw; top: 57vh; top: 57dvh; width: min(92vw, 38vh * var(--ar), 620px); width: min(92vw, 38dvh * var(--ar), 620px); filter: drop-shadow(0 1px 1.5px rgb(24 6 14 / .55)); }
  .ny-note__ink path { stroke-width: ${INK * 1.2}; }
  .ny-note__tip { stroke-width: ${INK * 1.2 + 1.6}; }
}
/* (a short phone: the title comes up sooner, so the note sits a little higher, nearer the sign; a
   tablet's sign reaches further down, so the note sits lower, clear of it) */
@media (max-aspect-ratio: 9 / 10) and (max-height: 700px) {
  .ny-note { top: 54vh; top: 54dvh; }
}
@media (min-aspect-ratio: 3 / 5) and (max-aspect-ratio: 9 / 10) and (min-width: 600px) {
  .ny-note { top: 64vh; top: 64dvh; }
}
/* the lit house: the glass's light shows less on a pale page, so it is a little stronger, its far
   edges take a little shade, and the white ink a firmer shadow to stand off the velvet */
[data-theme="light"] .ny-glass {
  --k: 1.7;
  box-shadow:
    inset 0 0 0 1px rgb(255 255 255 / .35), inset 0 2px 0 rgb(255 255 255 / .6), inset 2px 0 0 rgb(255 255 255 / .35),
    inset 0 -2px 0 rgb(64 20 42 / .22), inset -2px 0 0 rgb(64 20 42 / .16),
    inset 0 0 0 7px rgb(255 255 255 / .06), inset 0 0 120px rgb(255 255 255 / .1);
}
[data-theme="light"] .ny-note, [data-theme="light"] .ny-glass--lite .ny-note { filter: drop-shadow(0 1px 2px rgb(58 18 36 / .7)) drop-shadow(0 0 7px rgb(58 18 36 / .28)); }
@media print { .ny-glass { display: none; } }
`;
