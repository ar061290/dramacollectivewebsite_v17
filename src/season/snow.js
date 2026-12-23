// Christmas (src/season/christmas.js): the snow. One canvas over the page for the falling flakes, under the
// top bar and never over the footer (it stops at the footer's top edge, so the footer stands in front of
// it). It lies in banks: on the page's headings (on the eyebrow over each, or the heading's top, as wide as
// the block of words), where it gathers once their words have come to rest; along the top of blocks and
// lines; and, deep, along the footer's top edge, a few presents in it. A bank is drawn on a canvas of its own
// in the page, so it moves with the page exactly.
// How it behaves is the owner's call of 24 Dec, after the snow on claude.ai's new chat: a bank lies part
// deep and goes on growing as it snows; the pointer sweeping along it (a finger, on a touch screen) clears it
// down to a film and rolls what it clears into a snowball before it, which grows, and drops off the end; the
// bare stretch snows over again. Snowballs are picked up, thrown and stacked, and stacked are a snowman
// (src/season/snowman.js, yard.js; what it all looks like: snowart.js).
// The presents are picked up, thrown and dropped (src/season/verlet.js); on a phone the footer's bank slides
// left and right with the tilt, the presents with it. A shower of big flakes on demand (the theme switch,
// the curtain). With reduced motion: no falling snow, the banks still lie there and the toys still move only
// when moved.
import { World } from './verlet.js';
import { makePit, newBall, eye } from './snowman.js';
import { addYard, carry as carryToy, launch } from './yard.js';
import { paper, edge, onLightPage, flakeSprites, FLAKES } from './snowart.js';

const CELL = 3; // a drift's width per height sample (px)
const FILM = 1.8; // what a sweep leaves lying (px)

export function setupSnow({ reduced, lite, phone, pointer, tilt }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    W = innerWidth;
    H = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  resize();

  // ---- the falling flakes (and the crumbs of a sweep and the showers' big flakes) ----
  const scrapSets = flakeSprites();
  let scraps = scrapSets[0];
  const COUNT = reduced ? 0 : Math.round(Math.max(24, Math.min(lite ? 45 : phone ? 60 : 120, (W * H) / 18500)));
  const flakes = [];
  // (r: half its size; fall: its speed once falling, px a frame)
  const flake = (y = Math.random() * H, big = false) => ({
    x: Math.random() * W,
    y,
    r: big ? 3.2 + Math.random() * 2.8 : 1.1 + Math.random() * 1.5,
    fall: big ? 1.3 + Math.random() * 0.8 : 0.33 + Math.random() * 0.33,
    vy: 0.4,
    vx: 0,
    drift: -0.05 + (Math.random() - 0.5) * 0.16,
    phase: Math.random() * Math.PI * 2,
    sway: 0.3 + Math.random() * 0.7,
    turn: Math.random() * 6.3,
    spin: (Math.random() - 0.5) * 0.03,
    img: Math.floor(Math.random() * FLAKES),
    a: big ? 0.95 : 0.5 + Math.random() * 0.4,
    big,
    once: false,
  });
  for (let i = 0; i < COUNT; i++) flakes.push(flake());
  const clumps = []; // crumbs of a sweep: they fall by gravity, and land on what is under them

  // ---- the drifts: on the headings, on a few blocks, and along the footer's top ----
  // Each has its own small canvas in the page, in the box round what it lies on, so the page carries it
  // as it carries the words (scrolled, moved, faded, hidden with them: never a frame behind). Their places
  // on the screen are read each frame only for the snow falling onto them and for the pointer.
  const footerEl = document.querySelector('footer.curtain');
  // (on the publication the banner rests on the footer's top: the drift lies on the banner)
  const ticker = document.querySelector('.pub-ticker');
  let footerTop = Infinity, tickerH = 0; // the drift's foot, in the page; the banner's height
  const drifts = [];
  let headsAt = 0, seenAt = 0; // (when the drifts were last sized, and looked at)
  const DEPTH = lite ? 11 : 15;
  // a slow wave along a bank, no two alike (about 0, to about 1 either way)
  const waves = () => {
    const p = [70, 31, 12].map((l) => [l * (0.8 + Math.random() * 0.5), Math.random() * 6.3]);
    return (x) => 0.55 * Math.sin(x / p[0][0] + p[0][1]) + 0.32 * Math.sin(x / p[1][0] + p[1][1]) + 0.13 * Math.sin(x / p[2][0] + p[2][1]);
  };
  // the most a drift holds at each point: long low swells, its ends rounded off
  const capOf = (n, depth) => {
    const cap = new Float32Array(n), wave = waves();
    for (let i = 0; i < n; i++) cap[i] = depth * 1.45 * (0.86 + 0.2 * wave(i * CELL)) * rounded(Math.min(i, n - 1 - i), depth);
    return cap;
  };
  const rounded = (cells, depth) => { const t = Math.min(1, (cells * CELL + 1) / Math.max(6, depth * 0.9)); return Math.sqrt(1 - (1 - t) * (1 - t)); };
  // a heading's drift is only as long as the words that are there: its ends are rounded off at theirs
  const capToWords = (d) => {
    const { open, n } = d;
    let sum = 0;
    for (let i = 0; i < n; i++) sum = (sum * 31 + open[i] + 1) | 0;
    if (sum === d.openSum) return;
    d.openSum = sum;
    d.whole ||= capOf(n + 24, d.depth).subarray(12, 12 + n);
    if (d.whole.length !== n) d.whole = capOf(n + 24, d.depth).subarray(12, 12 + n);
    let from = 0;
    for (let i = 0; i < n; i++) { from = open[i] ? from + 1 : 0; d.cap[i] = from; }
    let to = 0;
    for (let i = n - 1; i >= 0; i--) { to = open[i] ? to + 1 : 0; const c = Math.min(d.cap[i], to); d.cap[i] = c ? d.whole[i] * rounded(c - 1, d.depth) : 0; }
  };
  // (full: part deep already, as the footer's and a block's are; a heading's fills from the sky)
  const makeDrift = (w, depth, full) => {
    const n = Math.max(4, Math.round(w / CELL));
    const cap = capOf(n, depth), h = new Float32Array(n), foot = new Float32Array(n), a = waves(), b = waves();
    // (its underside is not a ruled line either: it hangs over the edge a little, here more, there less)
    for (let i = 0; i < n; i++) { foot[i] = Math.max(0.4, Math.min(1.4, depth / 14) * (1.5 + 1.5 * a(i * CELL))); if (full) h[i] = cap[i] * (0.62 + 0.12 * b(i * CELL)); }
    return { h, cap, sole: foot, drop: new Float32Array(n), n, max: depth * 1.75, w, x: 0, y: 0, on: false, dirty: true };
  };
  // (a block's or the footer's drift is full along all its new length; a heading's new length is bare,
  // to be filled from the sky; what lay on the old length stays, unless it was only the first stand-in)
  const resizeDrift = (d, w) => {
    const old = d.h, full = !!d.ledge || !!d.foot;
    Object.assign(d, makeDrift(w, d.depth, full));
    if (old.length >= 5) d.h.set(old.subarray(0, Math.min(old.length, d.n)));
    for (let i = 0; i < d.n; i++) d.h[i] = Math.min(d.h[i], d.cap[i]);
    d.pit.setWidth(w);
    d.cornerN = 0;
    if (d.gifts && !d.given && w > 60) { d.given = true; d.pit.giveGifts(d.zones, Math.max(1, Math.round(d.gifts * Math.min(1, w / 1200)))); }
  };
  // the snowballs and presents on a drift (src/season/snowman.js), and the drift as somewhere for others to
  // come down on (src/season/yard.js)
  const settleIn = (d) => {
    d.maxR = d.foot ? (lite ? 22 : 27) : Math.max(13, Math.min(21, d.depth * 1.4));
    d.pit = makePit({
      W: d.w,
      // (no snow to lie on past the ends, nor over words that have gone)
      floor: (x) => { const i = Math.floor(x / CELL); return i < 0 || i >= d.n || (d.shut && d.shut[i] >= 2) ? null : d.drop[i] - d.h[i]; },
      spill: (items, vx) => launch(d.yard, items, vx),
    });
    d.yard = { pit: d.pit, live: () => d.on, origin: () => [d.x, d.y], kick: () => { d.dirty = true; kick(); } };
    d.offYard = addYard(d.yard);
    drifts.push(d);
    return d;
  };
  const takeOff = (d) => { d.offYard(); d.canvas?.remove(); const i = drifts.indexOf(d); if (i >= 0) drifts.splice(i, 1); };

  // a drift's canvas, in the nearest box round what it lies on that does not cut off what stands above
  // it (made a positioned box if it is not one)
  const hosted = new Set();
  const mount = (d, host) => {
    // (an element that cannot hold another, a switch's input: the box round it)
    let box = /^(INPUT|IMG|TEXTAREA|SELECT|VIDEO|CANVAS)$/.test(host.tagName) ? host.parentElement : host;
    for (let i = 0; i < 5 && box.parentElement && box.parentElement !== document.body && /hidden|clip|auto|scroll/.test(getComputedStyle(box).overflow); i++) box = box.parentElement;
    if (getComputedStyle(box).position === 'static') { box.classList.add('xmas-drift-host'); hosted.add(box); }
    if (!d.canvas) {
      d.canvas = document.createElement('canvas');
      d.canvas.className = 'xmas-drift';
      d.canvas.setAttribute('aria-hidden', 'true');
      d.g = d.canvas.getContext('2d');
    }
    box.append(d.canvas);
    d.box = box;
    d.host = host;
    d.placed = false;
    d.cw = 0;
  };
  // the box round an element's words (not round the drift's own canvas, if that is in there)
  const range = document.createRange();
  const wordsOf = (el, canvas) => {
    range.selectNodeContents(el);
    if (canvas && canvas.parentElement === el) range.setEndBefore(canvas);
    return range.getBoundingClientRect();
  };

  // the headings: the eyebrow over a heading is where its snow lies (else the heading's own top), as
  // wide as the whole block of words: the eyebrow and the heading, every line of it
  const heads = [...document.querySelectorAll('main h1, main h2')].filter((el) => !el.classList.contains('sr-only') && !el.closest('footer.curtain, .topbar, [hidden], .gal-spiral, dialog, .ia-col')).slice(0, 14);
  for (const el of heads) {
    const eyebrow = el.previousElementSibling?.matches?.('.eyebrow') ? el.previousElementSibling : null;
    settleIn({ ...makeDrift(10, DEPTH, false), el, top: eyebrow || el, eyebrow, lede: null, depth: DEPTH, off: -2, shown: false, still: 0, hidden: 0 });
  }
  // and along the top edge of a few blocks, a deep drift as wide as the block (the publication's Write
  // for us; others asked for by a page: [data-xmas-ledge], or by src/season/team.js through addLedge)
  // (pick: the block it lies on changes, as an issue's front card does: found again as it is sized)
  // (more: `exact`, a line rather than a block: the snow as long as it and no longer; `gifts`, `zones`:
  // presents in it, and in which shares of its length)
  const ledge = (el, depth = lite ? 14 : 18, pick = null, more = {}) => settleIn({ ...makeDrift(10, depth, true), el, top: el, ledge: true, depth, off: 0, pick, shown: true, still: 999, hidden: 0, ...more });
  for (const el of document.querySelectorAll('.iss__first, .ring__grid, .iss__footer, .ring__footer, .gal-footer, .pub-pieces__toggle, .pub-pieces__filter-btn, .contact-card, [data-fillout-id], .ia-col, .role__skills li, .role__apply, .todo__input, .todo__add button[type="submit"], .todo__mini, .todo__card, .write-form__cover, .gal-jump__link, .issue__lead, .pub-pieces__all, [data-xmas-ledge]')) ledge(el, el.matches('.iss__first, .ring__grid, .issue__lead') ? 12 : el.matches('.iss__footer, .ring__footer, .gal-footer') ? 9 : el.matches('.pub-pieces__toggle, .pub-pieces__filter-btn, .role__skills li, .gal-jump__link') ? 6 : el.matches('.role__apply, .todo__mini') ? 8 : el.matches('.todo__input, .todo__add button[type="submit"]') ? 11 : undefined);
  // an issue's page: the card at the front of its ring
  const ring = document.querySelector('.iss__pieces');
  if (ring) ledge(ring, lite ? 14 : 18, () => ring.querySelector('.iss__piece.is-current'));
  // which are on (or near) the screen: only theirs are measured
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) { const d = drifts.find((x) => x.top === en.target); if (d) { d.near = en.isIntersecting; if (d.near) headsAt = 0; } }
  }, { rootMargin: '120px 0px' });
  for (const d of drifts) if (!d.foot) io.observe(d.top);
  // words of a page's own that gather snow as a heading's do (the production's lamps' words)
  const addWords = (el) => {
    const d = settleIn({ ...makeDrift(10, DEPTH, false), el, top: el, eyebrow: null, lede: null, depth: DEPTH, off: -2, shown: false, still: 0, hidden: 0 });
    io.observe(el);
    headsAt = 0;
    return () => { io.unobserve(el); takeOff(d); };
  };
  // (a ledge added later: observed as it comes)
  const addLedge = (el, depth) => { const d = ledge(el, depth); io.observe(el); headsAt = 0; return () => { io.unobserve(el); takeOff(d); }; };
  // (and a bank along a line: src/season/ground.js)
  const addBank = (el, { depth, gifts, zones }) => { const d = ledge(el, depth, null, { exact: true, gifts, zones }); io.observe(el); headsAt = 0; return () => { io.unobserve(el); takeOff(d); }; };

  // the words a heading's snow watches: the smallest boxes that hold its words (each word, where a page
  // moves its words one by one; else the line, or the heading itself), not what is there only for
  // screen readers, nor the drift's own canvas
  const wordsIn = (root) => {
    const out = [];
    const walk = (e) => {
      if (e.tagName === 'CANVAS' || e.classList.contains('sr-only') || out.length >= 40) return;
      let text = false;
      for (const c of e.childNodes) if (c.nodeType === 3 && c.textContent.trim()) { text = true; break; }
      if (text || !e.firstElementChild) out.push(e);
      for (const c of e.children) walk(c);
    };
    walk(root);
    return out;
  };
  // does a word show? (seen at all, and not faded out between it and its heading)
  const seen = (w, root) => {
    if (w.checkVisibility && !w.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    let o = 1;
    for (let e = w; e && o > 0.85; e = e.parentElement) { o *= +getComputedStyle(e).opacity; if (e === root) break; }
    return o > 0.85;
  };
  const where = new WeakMap(); // a word's last place: on the screen, and in the page
  // which stretches of a heading's drift have words under them that show and have come to rest: only
  // there does snow gather; a stretch whose words have gone (or moved off) loses its snow
  const lookAtWords = (d) => {
    if (!d.open || d.open.length !== d.n) { d.open = new Uint8Array(d.n); d.shut = new Uint8Array(d.n); }
    const open = d.open;
    open.fill(0);
    let any = false;
    for (const w of d.words || []) {
      // (the words themselves, not the box round them: a line wrapper as wide as a heading without a
      // measure, the Core team's film's, would hold snow out over the empty page past its last word)
      range.selectNodeContents(w);
      if (d.canvas?.parentElement === w) range.setEndBefore(d.canvas);
      const r = range.getBoundingClientRect();
      const was = where.get(w), sy = r.top, py = r.top + scrollY;
      where.set(w, { x: r.left, sy, py });
      if (!r.width || !r.height || !was) continue;
      const rest = Math.abs(r.left - was.x) < 0.5 && (Math.abs(sy - was.sy) < 0.5 || Math.abs(py - was.py) < 0.5);
      if (!rest || !seen(w, d.el)) continue;
      const i0 = Math.max(0, Math.floor((r.left - 4 - d.x) / CELL)), i1 = Math.min(d.n - 1, Math.ceil((r.right + 4 - d.x) / CELL));
      for (let i = i0; i <= i1; i++) open[i] = 1;
      if (i1 >= i0) any = true;
    }
    for (let i = 0; i < d.n; i++) {
      if (open[i]) { d.shut[i] = 0; continue; }
      if (d.shut[i] < 255) d.shut[i]++;
      if (d.shut[i] >= 2 && d.h[i] > 0) { d.h[i] = 0; d.dirty = true; }
    }
    capToWords(d);
    return any;
  };
  // a drift's size and its canvas's place in its box (a few times a second; the place only once what it
  // lies on has come to rest, so a reveal's movement is never baked into it)
  const sizeDrift = (d) => {
    const host = d.pick ? d.pick() : d.top;
    if (!host) return;
    if (host !== d.host || !d.canvas?.isConnected) mount(d, host);
    const r = host.getBoundingClientRect();
    if (!r.width) return;
    let w, tx;
    if (d.ledge) {
      // (a rounded box, a pill: its snow lies along the flat of its top, in from the curves)
      if (d.round === undefined || d.roundOf !== host) { d.roundOf = host; d.round = parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0; }
      // (its own width where its canvas is inside it: a box turned, the publication's cover on Apply to be a
      // writer, is wider on the screen than along its top, and its snow turns with it)
      const bw = host === d.box ? host.offsetWidth : r.width;
      // (it follows a rounded corner a little way down, and hangs just past a square one)
      d.corner = d.exact ? 0 : Math.min(d.round, r.height / 2, bw / 4);
      const inset = d.exact ? 0 : d.corner > 3 ? d.corner * 0.3 : -2;
      w = bw - inset * 2; tx = inset;
    }
    else {
      const a = wordsOf(d.el, d.canvas);
      let left = a.left, right = a.right;
      for (const o of [d.eyebrow, d.lede]) { if (!o) continue; const b = wordsOf(o, d.canvas); if (b.width) { left = Math.min(left, b.left); right = Math.max(right, b.right); } }
      if (!(right > left)) return;
      w = right - left + 12;
      tx = left - r.left - 6;
    }
    if (Math.abs(w - d.w) > CELL * 2 || d.n < 5) resizeDrift(d, w);
    d.tx = tx;
    if (!d.ledge) d.words = [d.eyebrow, d.el, d.lede].filter(Boolean).flatMap(wordsIn);
    if (d.corner > 3 && d.cornerN !== d.n) {
      d.cornerN = d.n;
      const R = d.corner, from = R * 0.3;
      for (let i = 0; i < d.n; i++) { const e = from + Math.min(i, d.n - 1 - i) * CELL; d.drop[i] = e < R ? R - Math.sqrt(R * R - (R - e) * (R - e)) : 0; }
      d.dirty = true;
    }
    if (!d.placed || d.still > 250) {
      const b = d.box.getBoundingClientRect();
      const left = r.left - b.left - d.box.clientLeft + d.box.scrollLeft + tx, top = r.top - b.top - d.box.clientTop + d.box.scrollTop + d.off;
      if (!d.placed || Math.abs(left - d.left0) + Math.abs(top - d.top0) > 0.2) { d.left0 = left; d.top0 = top; d.cw = 0; }
      d.placed = true;
    }
    d.x = r.left + tx;
    fitCanvas(d);
  };
  // the canvas as big as what is on it: the snow, and room over it and at its ends for snowballs only while
  // there are any (never past the page's sides: a wider page would scroll sideways)
  const UNDER = 14;
  const fitCanvas = (d) => {
    const toys = !d.pit.empty();
    const up = Math.max(Math.ceil(d.max) + 6, toys ? Math.ceil((d.pit.height() + 16) / 40) * 40 : 0);
    const side = (room) => (toys ? Math.max(2, Math.min(30, Math.floor(room) - 1)) : 2);
    const ml = side(d.x), mr = side(document.documentElement.clientWidth - d.x - d.w);
    const cw = Math.ceil(d.w) + ml + mr, ch = up + UNDER;
    if (d.cw === cw && d.ch === ch && d.ml === ml) return;
    d.cw = cw; d.ch = ch; d.ml = ml; d.up = up;
    const px = Math.round(cw * dpr), py = Math.round(ch * dpr);
    if (d.canvas.width !== px) d.canvas.width = px;
    if (d.canvas.height !== py) d.canvas.height = py;
    Object.assign(d.canvas.style, { width: `${cw}px`, height: `${ch}px`, left: `${d.left0 - ml}px`, top: `${d.top0 - up}px` });
    d.dirty = true;
  };
  const sizeHeads = () => { for (const d of drifts) if (!d.foot && d.near) sizeDrift(d); };
  // where each lies on the screen now, whether its words show, and whether they have come to rest (a
  // heading's snow gathers only on words that stand still where they belong; words gone, it goes)
  const placeHeads = (dt, look) => {
    for (const d of drifts) {
      if (d.foot) continue;
      if (!d.near || !d.host) { d.on = false; d.ready = false; continue; }
      const r = d.host.getBoundingClientRect();
      const py = r.top + scrollY;
      const rest = d.sy0 !== undefined && Math.abs(r.left - d.sx0) < 0.5 && (Math.abs(r.top - d.sy0) < 0.5 || Math.abs(py - d.py0) < 0.5);
      d.sx0 = r.left; d.sy0 = r.top; d.py0 = py;
      d.still = rest ? d.still + dt : 0;
      d.x = r.left + (d.tx ?? 0);
      d.y = r.top + d.off;
      if (look && !d.ledge) d.shown = lookAtWords(d);
      d.on = r.width > 0 && r.bottom > -40 && r.top < H + 40 && d.shown;
      d.ready = d.on && (d.ledge || d.still > 250);
    }
  };

  // the footer's drift: its canvas just above the footer's top edge (the banner's, on the publication),
  // in the footer's own box; tall enough for a snowman and a present held up
  const FOOT_UP = 300, FOOT_DOWN = 10;
  // (none on the gallery's page: its film and its footer are busy enough; the falling snow still stops at it.
  // None where the publication's banner is either, nor presents: there the snow lies
  // along the banner itself, wherever it is, riding at the foot of the screen or resting on the footer,
  // as a block's ledge does, the owner's call, 11 Dec)
  const footSnow = footerEl && !document.body.classList.contains('page--gallery') && !ticker;
  const foot = footSnow ? settleIn({ ...makeDrift(W, lite ? 18 : 24, true), depth: lite ? 18 : 24, x: 0, foot: true }) : null;
  if (foot) {
    foot.canvas = document.createElement('canvas');
    foot.canvas.className = 'xmas-drift xmas-drift--foot';
    foot.canvas.setAttribute('aria-hidden', 'true');
    foot.g = foot.canvas.getContext('2d');
    foot.box = footerEl.parentElement;
    if (getComputedStyle(foot.box).position === 'static') { foot.box.classList.add('xmas-drift-host'); hosted.add(foot.box); }
    foot.box.append(foot.canvas);
  }
  const measureFooter = () => {
    if (!footerEl) return;
    const r = footerEl.getBoundingClientRect();
    tickerH = ticker && getComputedStyle(ticker).display !== 'none' ? ticker.offsetHeight : 0;
    footerTop = r.top + scrollY - tickerH;
    if (!foot) return;
    const b = foot.box.getBoundingClientRect();
    const cw = foot.box.clientWidth, ch = FOOT_UP + FOOT_DOWN;
    if (foot.cw !== cw) {
      foot.cw = cw; foot.ch = ch;
      foot.canvas.width = Math.round(cw * dpr);
      foot.canvas.height = Math.round(ch * dpr);
      foot.canvas.style.width = cw + 'px';
      foot.canvas.style.height = ch + 'px';
    }
    foot.canvas.style.left = '0px';
    foot.canvas.style.top = (r.top - b.top - foot.box.clientTop - tickerH - FOOT_UP) + 'px';
  };

  // the drift's surface at screen-x x (the y of its top), or null outside it
  const surface = (d, x) => {
    const i = Math.floor((x - d.x) / CELL);
    if (i < 0 || i >= d.n) return null;
    return d.y + d.drop[i] - d.h[i];
  };
  const add = (d, x, amount) => {
    const i = Math.floor((x - d.x) / CELL);
    if (i < 0 || i >= d.n) return;
    for (let k = -3; k <= 3; k++) {
      const j = i + k;
      if (j < 0 || j >= d.n || (d.open && !d.open[j])) continue;
      d.h[j] = Math.min(Math.max(d.h[j], d.cap[j]), d.h[j] + amount * [0.3, 0.2, 0.1, 0.05][Math.abs(k)]);
    }
    d.dirty = true;
  };
  // it goes on snowing: every bank deepens, a film over a swept stretch in a few seconds, slower the nearer it
  // is to all it holds (a few times a second: each time is a drawing of it)
  const TICK = 260;
  const grow = (d, dt) => {
    d.tick = (d.tick || 0) + dt;
    if (d.tick < TICK) return;
    const s = Math.min(1, d.tick / 1000), rate = (d.depth / 18) * 1.15 * s;
    d.tick = 0;
    d.swell ||= waves();
    let any = false;
    for (let i = 0; i < d.n; i++) {
      const room = d.cap[i] - d.h[i];
      if (room < 0.4 || (d.open && !d.open[i])) continue;
      d.h[i] += Math.min(room, rate * (0.75 + 0.5 * d.swell(i * CELL)) * (0.12 + 0.88 * (room / d.cap[i]) ** 1.5));
      any = true;
    }
    if (any) d.dirty = true;
  };
  // snow slides down a slope steeper than it can hold (its own swells and round ends it does hold); on a
  // tilted phone, the footer's drift leans with it (left and right only)
  const settle = (d, lean = 0) => {
    const { h, cap, open } = d, repose = d.foot ? 1.3 : 0.9;
    let moved = false;
    for (let i = 0; i < d.n - 1; i++) {
      if (open && open[i] !== open[i + 1]) continue;
      const diff = h[i] - h[i + 1] - Math.max(-9, Math.min(9, cap[i] - cap[i + 1])) + lean * 1.4;
      const over = diff > repose ? diff - repose : diff < -repose ? diff + repose : 0;
      if (!over) continue;
      const m = over > 0 ? Math.min(h[i], over * 0.22) : Math.max(-h[i + 1], over * 0.22);
      h[i] -= m; h[i + 1] += m;
      moved ||= Math.abs(m) > 0.02;
    }
    if (d.foot && lean) {
      // snow carried to the lower end piles up there (never past the drift's own top)
      for (let i = 0; i < d.n; i++) h[i] = Math.max(0, Math.min(d.max * 1.4, h[i]));
    }
    if (moved) d.dirty = true;
  };

  // ---- the presents in the footer's drift: boxes on the snow, in the footer's own frame (x across
  // the screen, y up from the footer's top edge, negative) ----
  const world = new World({ gravity: 0.34 });
  const presents = [];
  const PAPER = [['#b3203a', '#f1d27a'], ['#1f6b45', '#f4e2b0'], ['#e9c46a', '#a01f35'], ['#f4ecdf', '#b3203a'], ['#7a2c5e', '#e9c46a']];
  if (foot) {
    const n = lite ? 3 : phone ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const w = 26 + Math.random() * 22, h = 22 + Math.random() * 18;
      const [paper, ribbon] = PAPER[i % PAPER.length];
      const x = W * (0.12 + (0.76 * i) / Math.max(1, n - 1)) + (Math.random() - 0.5) * 40;
      presents.push(world.box(x, -60 - Math.random() * 40, w, h, (Math.random() - 0.5) * 0.4, { paper, ribbon }));
    }
    world.floor = (x) => { const i = Math.floor(x / CELL); return i >= 0 && i < foot.n ? -foot.h[i] + 1 : 1; };
    world.walls = { left: 4, right: W - 4 };
  }
  // a present dropped from the sky into the drift (a task ticked done on the to-do page, the owner's call,
  // 11 Dec): from over the top of the screen if the footer is in view (from over the screen as it comes
  // into view, if not), falling no faster than a parcel under a little parachute would, landing about
  // under where it was ticked. Drawn on the falling snow's canvas while it is above the drift's. The
  // oldest goes once there are more than a few.
  const gifts = [];
  const GIFTS = lite ? 4 : phone ? 6 : 10, FALL = 11;
  const gift = (sx) => {
    if (!foot) return;
    const w = 24 + Math.random() * 20, h = 20 + Math.random() * 16;
    const [paper, ribbon] = PAPER[Math.floor(Math.random() * PAPER.length)];
    const x = Math.max(w, Math.min(W - w, Number.isFinite(sx) ? sx + (Math.random() - 0.5) * 30 : W * (0.15 + Math.random() * 0.7)));
    const fy = footerTop - scrollY;
    const y = reduced ? -70 : -Math.min(fy, H + 60) - h;
    const b = world.box(x, y, w, h, (Math.random() - 0.5) * 0.6, { paper, ribbon, falling: !reduced });
    presents.push(b);
    gifts.push(b);
    if (gifts.length > GIFTS) { const old = gifts.shift(); world.remove(old); presents.splice(presents.indexOf(old), 1); }
    kick();
  };
  // ---- the pointer: snow swept, a snowball or a present picked up ----
  // A sweep along a bank, from (x0, y0) to (x1, y1) on the screen: what it goes through is cleared, down to a
  // film, and rolled up in the ball before it (made of it, if there is none there yet)
  const sweep = (d, x0, y0, x1, y1) => {
    const dx = x1 - x0, dir = Math.sign(dx);
    // (along it: a pointer only crossing it, on its way to what is under it, leaves it as it is)
    if (Math.abs(dx) < 1 || Math.abs(dx) < Math.abs(y1 - y0) * 0.5) return;
    if (Math.max(x0, x1) < d.x - 30 || Math.min(x0, x1) > d.x + d.w + 30) return;
    if (Math.max(y0, y1) < d.y - Math.max(d.max, d.maxR * 2) - 8 || Math.min(y0, y1) > d.y + 14) return;
    const lx0 = x0 - d.x, lx = x1 - d.x, ly = y1 - d.y, { pit } = d;
    const now = performance.now();
    let area = 0;
    const clear = (i) => {
      if (i < 0 || i >= d.n || (d.open && !d.open[i])) return;
      const take = d.h[i] - FILM;
      if (take > 0) { d.h[i] = FILM; area += take * CELL; }
    };
    const a = Math.floor(lx0 / CELL), b = Math.floor(lx / CELL);
    for (let i = a; dir > 0 ? i <= b : i >= b; i += dir) {
      if (i < 0 || i >= d.n) continue;
      const y = y0 + (y1 - y0) * Math.min(1, Math.abs(i - a) / Math.max(1, Math.abs(b - a))), top = d.y + d.drop[i] - d.h[i];
      if (y > top - 5 && y < d.y + d.drop[i] + 6) clear(i);
    }
    // the ball before the hand: one it has come up to (a snowman stands: he is not rolled along)
    let ball = null;
    for (const o of pit.balls) {
      // (only by its foot, unless it is on the roll already: by its upper half it is for picking up)
      const on = o === d.rolled && now - d.rolledAt < 220;
      if (!pit.lone(o) || ly < o.y - (on ? o.r + 3 : -o.r * 0.12) || ly > o.y + o.r + (on ? 50 : 5)) continue;
      if ((o.x - lx0) * dir < -o.r * 0.5 || (o.x - lx) * dir > o.r + (on ? 26 : 3)) continue;
      if (!ball || (o.x - ball.x) * dir > 0) ball = o;
    }
    if (!ball) {
      // (not while one is on the roll, a frame ahead of the hand)
      if (area < 24 || now - (d.rolledAt || 0) < 350) { if (area) { d.dirty = true; crumbs(d, x1, dir, 1); } return; }
      ball = newBall(lx, 0, 3);
      ball.r = 1;
      ball.y = Math.min(0, ly);
      pit.balls.push(ball);
      if (pit.balls.length > BALLS) { const old = pit.balls.find((o) => o !== ball && pit.lone(o)); if (old) pit.balls.splice(pit.balls.indexOf(old), 1); }
      ball.fresh = true;
    }
    // (a ball as big as they come lets the rest crumble)
    const r = Math.sqrt(ball.r * ball.r + (area * 0.95) / Math.PI);
    if (r > d.maxR && area > 20) crumbs(d, x1, dir, Math.min(3, Math.ceil(area / 60)));
    ball.r = Math.max(3.4, Math.min(d.maxR, r));
    const to = lx + dir * (ball.r + 2);
    if ((to - ball.x) * dir > 0) {
      ball.turn += (to - ball.x) / ball.r;
      // (it picks up what lies between the hand and its middle)
      area = 0;
      for (let i = b; dir > 0 ? i * CELL <= to : i * CELL >= to; i += dir) clear(i);
      ball.r = Math.min(d.maxR, Math.sqrt(ball.r * ball.r + (area * 0.95) / Math.PI));
      ball.x = to;
      // (a present in its way is pushed on before it)
      for (const q of pit.gifts) if ((q.x - ball.x) * dir > 0 && Math.abs(q.x - ball.x) < ball.r + q.w * 0.5) { q.x = Math.max(12, Math.min(d.w - 12, ball.x + dir * (ball.r + q.w * 0.5))); q.angle = dir * 0.12; }
    }
    d.rolled = ball; d.rolledAt = now;
    ball.sink = 0;
    ball.fresh ||= ball.y > -ball.r;
    ball.vx = dir * Math.min(2.4, Math.abs(dx) * 0.12);
    d.dirty = true;
    d.stir = true;
  };
  const BALLS = lite ? 5 : 9; // (on one bank)
  const crumbs = (d, x, dir, n) => {
    if (clumps.length > 60) return;
    for (; n > 0; n--) clumps.push({ x: x + dir * 6, y: (surface(d, x) ?? d.y) - 4, vx: dir * (0.4 + Math.random() * 1.4), vy: -0.8 - Math.random() * 1.6, r: 1 + Math.random() * 1.3, turn: Math.random() * 6, img: Math.floor(Math.random() * FLAKES) });
  };
  const sweepAll = (x0, y0, x1, y1) => { for (const d of drifts) if (d.on) sweep(d, x0, y0, x1, y1); };
  // the mouse, or a pen, only moving: swept once a frame, along the way it has come since the last
  const hand = { x: 0, y: 0, here: false, way: [] };
  const onHand = (e) => {
    eye.x = e.clientX; eye.y = e.clientY; eye.at = e.timeStamp;
    if (e.pointerType === 'touch' || document.documentElement.classList.contains('is-xmas-grabbing')) { hand.here = false; hand.way.length = 0; return; }
    if (!hand.here) { hand.x = e.clientX; hand.y = e.clientY; hand.here = true; }
    if (hand.way.length > 30) hand.way.length = 0;
    hand.way.push(e.clientX, e.clientY);
  };
  const onLeave = () => { hand.here = false; hand.way.length = 0; over(false); };
  addEventListener('pointermove', onHand, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  let isOver = false;
  const over = (on) => { if (on !== isOver) { isOver = on; document.documentElement.classList.toggle('is-xmas-over', on); } };
  const toyAt = (x, y) => {
    let best = null;
    for (const d of drifts) {
      if (!d.on || d.pit.empty() || y > d.y + 12 || x < d.x - 30 || x > d.x + d.w + 30) continue;
      const h = d.pit.hit(x - d.x, y - d.y);
      if (h) { best = { d, item: h.item }; break; }
    }
    return best;
  };

  let held = null; // { body, corner, vx, vy }
  let lastX = 0, lastY = 0;
  pointer.add({
    hit(x, y, e) {
      const toy = toyAt(x, y);
      if (toy) return carryToy(toy.d.yard, toy.item, x - toy.d.x, y - toy.d.y);
      if (foot && foot.on) {
        const ly = y - foot.y;
        const body = world.bodyAt(x, ly, 6);
        if (body) {
          const corner = world.nearest(x, ly, 999, body.corners);
          return {
            down() { corner.pinned = true; corner.x = x; corner.y = ly; held = { body, corner }; lastX = x; lastY = y; },
            move(nx, ny) { corner.x = nx; corner.y = Math.max(16 - FOOT_UP, ny - foot.y); held.vx = nx - lastX; held.vy = ny - lastY; lastX = nx; lastY = ny; kick(); },
            up() { corner.pinned = false; corner.px = corner.x - (held?.vx || 0); corner.py = corner.y - (held?.vy || 0); held = null; kick(); },
          };
        }
      }
      // a finger put down on a bank sweeps it (a mouse sweeps without being pressed)
      if (e?.pointerType !== 'touch') return null;
      for (const d of drifts) {
        if (!d.on) continue;
        const s = surface(d, x);
        if (s === null || y < s - 14 || y > d.y + 6) continue;
        let px = x, py = y;
        return { down() {}, move(nx, ny) { sweepAll(px, py, nx, ny); px = nx; py = ny; kick(); }, up() {} };
      }
      return null;
    },
  });

  // ---- the frame ----
  let t = 0, raf = 0, last = 0, lean = 0;
  const offTilt = tilt((x) => { lean = x; });
  const kick = () => { raf ||= requestAnimationFrame(frame); };
  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(100, now - last) : 16;
    const k = dt / (1000 / 60);
    last = now;
    t += k;
    // the drifts' places: the footer's from its edge in the page, the others' read now (they are drawn
    // by the page itself, where they are; this is for what falls onto them)
    const footY = footerTop - scrollY;
    if (foot) { foot.y = footY; foot.on = footY < H + 60 && footY > -40; foot.ready = foot.on; }
    if (now - headsAt > 700) { headsAt = now; sizeHeads(); }
    const look = now - seenAt > 150;
    if (look) seenAt = now;
    placeHeads(dt, look);

    // where the mouse has been since the last frame, swept
    const light = document.documentElement.dataset.theme === 'light';
    scraps = scrapSets[light ? 1 : 0];
    if (onLightPage(light)) for (const d of drifts) d.dirty = true;
    if (hand.way.length) {
      for (let i = 0; i < hand.way.length; i += 2) { const x = hand.way[i], y = hand.way[i + 1]; sweepAll(hand.x, hand.y, x, y); hand.x = x; hand.y = y; }
      hand.way.length = 0;
      over(!!toyAt(hand.x, hand.y));
    }

    // words that have come to rest: snow falls onto them, a little flurry of its own, until they hold
    // what they can
    if (!reduced) {
      for (const d of drifts) {
        if (d.foot || d.ledge || !d.ready || extra > (lite ? 30 : 70)) continue;
        let sum = 0, cap = 0;
        for (let i = 0; i < d.n; i += 3) { sum += d.h[i]; cap += d.cap[i]; }
        if (sum > cap * 0.5 || Math.random() > (lite ? 0.35 : 0.7)) continue;
        // (over a word that is there)
        let i = 0, tries = 0;
        do { i = Math.floor(Math.random() * d.n); } while (d.open && !d.open[i] && ++tries < 6);
        if (d.open && !d.open[i]) continue;
        const f = flake(d.y - 30 - Math.random() * 90);
        f.x = d.x + i * CELL + Math.random() * CELL;
        f.once = true;
        f.local = true;
        f.fade = 0;
        f.fall = 0.8 + Math.random() * 0.5;
        f.vy = f.fall;
        flakes.push(f);
        extra++;
      }
    }

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    // nothing is drawn over the footer (or the banner resting on it): everything below is cut away
    const cut = Math.min(H, footY);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, cut);
    g.clip();

    if (sprays.size) throwSnow(now);
    // flakes
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.vy += (f.fall - f.vy) * 0.05;
      f.x += (Math.sin(t * 0.012 * f.sway + f.phase) * 0.22 * f.sway + f.drift + f.vx) * k;
      f.turn += f.spin * k;
      f.vx *= 0.96;
      f.y += f.vy * k;
      // landing on a drift
      // (thrown snow goes once it is past the word it was thrown at)
      let landed = f.y > cut || (f.thrown && f.y > f.end);
      if (!landed) {
        for (const d of drifts) {
          if (!d.ready) continue;
          const s = surface(d, f.x);
          if (s !== null && f.y >= s && f.y < d.y + 6) { add(d, f.x, f.r * (f.local ? 2.6 : 0.8)); landed = true; break; }
        }
      }
      if (landed || f.y > H + 10) {
        if (f.once) { if (f.local) extra--; if (f.thrown) thrownBy.set(f.spray, (thrownBy.get(f.spray) || 1) - 1); flakes.splice(i, 1); continue; }
        Object.assign(f, flake(-10 - Math.random() * 40));
        continue;
      }
      if (f.x < -10) f.x += W + 20; else if (f.x > W + 10) f.x -= W + 20;
      const s = f.r * 2.6;
      if (f.local) f.fade = Math.min(1, f.fade + 0.06 * k);
      // (they come out of the dark at the top, and go thin towards the foot of the screen)
      const thin = f.once ? 1 : Math.max(0, Math.min(1, (f.y + 8) / 110)) * Math.max(0.2, Math.min(1, (H - f.y) / (H * 0.4)));
      g.globalAlpha = f.a * (f.local ? f.fade : 1) * thin;
      stamp(f, s);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the crumbs of a sweep, falling
    g.globalAlpha = 1;
    for (let i = clumps.length - 1; i >= 0; i--) {
      const c = clumps[i];
      c.vy += 0.3 * k;
      c.vx *= 0.99;
      c.x += c.vx * k;
      c.y += c.vy * k;
      let gone = c.y > H + 10 || c.y > cut + 4;
      if (!gone && c.vy > 0) {
        for (const d of drifts) {
          if (!d.ready) continue;
          const s = surface(d, c.x);
          if (s !== null && c.y >= s && c.y < d.y + 6) { add(d, c.x, c.r); gone = true; break; }
        }
      }
      if (gone) { clumps.splice(i, 1); continue; }
      c.turn += c.vx * 0.1 * k;
      stamp(c, c.r * 2.6);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.restore();
    // the drifts, each on its own canvas (drawn again only when its snow has changed)
    for (const d of drifts) {
      if (d.foot || !d.on || !d.canvas) continue;
      if (d.ready) grow(d, dt);
      settle(d);
      if (!d.pit.empty()) { d.pit.step(k, 0, d.x, d.y); d.toys = true; }
      if ((!d.dirty && !d.pit.moving()) || !d.placed) continue;
      if (d.toys || !d.cw) { fitCanvas(d); d.toys = !d.pit.empty(); }
      d.dirty = false;
      const dg = d.g;
      dg.setTransform(dpr, 0, 0, dpr, 0, 0);
      dg.clearRect(0, 0, d.cw, d.ch);
      d.pit.draw(dg, d.ml, d.up);
      drawDrift(dg, d, d.ml, d.up);
      d.pit.drawGifts(dg, d.ml, d.up);
    }
    // the footer's: its snowballs, its drift, the presents in it (cut at its foot: they sit in it)
    if (foot && foot.on && foot.cw) {
      grow(foot, dt);
      settle(foot, lean);
      world.gravity.x = lean * 0.22;
      world.walls.right = W - 4;
      for (const b of gifts) {
        if (!b.falling) continue;
        for (const p of b.corners) { if (p.y - p.py > FALL) p.py = p.y - FALL; if (p.onFloor) b.falling = false; }
      }
      world.step(k);
      foot.pit.step(k, lean * 0.22, 0, foot.y);
      const fg = foot.g, base = FOOT_UP;
      fg.setTransform(dpr, 0, 0, dpr, 0, 0);
      fg.clearRect(0, 0, foot.cw, foot.ch);
      fg.save();
      fg.beginPath();
      fg.rect(0, 0, foot.cw, base + 2);
      fg.clip();
      foot.pit.draw(fg, 0, base);
      drawDrift(fg, foot, 0, base);
      foot.pit.drawGifts(fg, 0, base);
      for (const b of presents) drawPresent(fg, b, 0, base);
      fg.restore();
      // (a present still falling, over the drift's canvas: on the falling snow's)
      const over = foot.y - FOOT_UP;
      if (over > 0 && gifts.some((b) => b.corners.some((p) => p.y < -FOOT_UP))) {
        g.save();
        g.beginPath();
        g.rect(0, 0, W, over);
        g.clip();
        for (const b of gifts) if (b.corners.some((p) => p.y < -FOOT_UP)) drawPresent(g, b, 0, foot.y);
        g.restore();
      }
    }
    raf = requestAnimationFrame(frame);
  };
  let extra = 0; // (flakes of the little flurries now falling)
  // (a flake or a crumb, turned as it falls)
  const stamp = (f, s) => {
    const c = Math.cos(f.turn) * dpr, n = Math.sin(f.turn) * dpr;
    g.setTransform(c, n, -n, c, f.x * dpr, f.y * dpr);
    g.drawImage(scraps[f.img], -s / 2, -s / 2, s, s);
  };
  const drawDrift = (dg, d, x, y) => {
    const { h, n, drop, sole } = d;
    // (only where snow lies: each run of it its own bank; its top a smooth line through the heights, its
    // underside hanging a little over the edge where it is deep, on it where there is only a film)
    dg.beginPath();
    let any = false;
    for (let i = 0; i < n; i++) {
      if (h[i] <= 0.3) continue;
      const i0 = i;
      while (i < n - 1 && h[i + 1] > 0.3) i++;
      if (i - i0 < 1) continue;
      any = true;
      const X = (j) => x + j * CELL + CELL / 2, top = (j) => y + drop[j] - h[j], low = (j) => y + drop[j] + Math.min(1, h[j] / 10) * sole[j];
      dg.moveTo(X(i0) - CELL / 2, low(i0));
      dg.lineTo(X(i0) - CELL / 2, top(i0));
      for (let j = i0; j < i; j += 2) { const q = Math.min(i, j + 2); dg.quadraticCurveTo(X(j), top(j), (X(j) + X(q)) / 2, (top(j) + top(q)) / 2); }
      dg.lineTo(X(i) + CELL / 2, top(i));
      dg.lineTo(X(i) + CELL / 2, low(i));
      for (let j = i; j > i0; j -= 3) dg.lineTo(X(j), low(j));
      dg.closePath();
    }
    if (!any) return;
    dg.fillStyle = paper(dg);
    dg.fill();
    edge(dg);
  };

  // snow thrown from one point toward another (a lamp's beam onto its word), for as long as asked
  // (`aim` gives [x0, y0, x1, y1] on the screen, or null while there is nothing to throw from)
  const sprays = new Map();
  // (each thrower its own share of the flakes, so that one lamp switched on first does not take them all)
  const thrownBy = new Map();
  const spray = (key, aim, ms = 140) => { if (reduced) return; sprays.set(key, { aim, until: performance.now() + ms }); kick(); };
  const stopSpray = (key) => { sprays.delete(key); };
  const throwSnow = (now) => {
    const share = Math.max(lite ? 18 : 34, (lite ? 70 : 160) / Math.max(1, sprays.size));
    for (const [key, s] of sprays) {
      if (now > s.until) { sprays.delete(key); continue; }
      const at = s.aim();
      if (!at || (thrownBy.get(key) || 0) > share) continue;
      const [x0, y0, x1, y1] = at;
      for (let n = lite ? 1 : 2; n > 0; n--) {
        const f = flake(y0);
        f.x = x0 + (Math.random() - 0.5) * 10;
        // (its speed falls away as a flake's does: thrown so that it comes down about there)
        f.vx = ((x1 - x0) / 25) * (0.8 + Math.random() * 0.4);
        f.vy = Math.max(1, (y1 - y0) / 24) * (0.8 + Math.random() * 0.4);
        f.fall = 0.7 + Math.random() * 0.6;
        f.once = true;
        f.thrown = true;
        f.spray = key;
        f.end = y1 + 26;
        f.a = 0.85;
        flakes.push(f);
        thrownBy.set(key, (thrownBy.get(key) || 0) + 1);
      }
    }
  };
  // a shower of big flakes from the top (the theme switch, the curtain): they fall once
  const shower = (n = lite ? 70 : 160) => {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      const f = flake(-20 - Math.random() * H * 0.8, true);
      f.once = true;
      f.vy = 1 + Math.random() * 1.5;
      flakes.push(f);
    }
    kick();
  };

  const onResize = () => { resize(); if (foot) { resizeDrift(foot, W); foot.cw = 0; } for (const d of drifts) d.cw = 0; measureFooter(); headsAt = 0; };
  addEventListener('resize', onResize, { passive: true });
  const ro = new ResizeObserver(() => measureFooter());
  ro.observe(document.body);
  measureFooter();
  sizeHeads();
  kick();
  return {
    shower,
    gift,
    addLedge,
    addWords,
    addBank,
    spray,
    stopSpray,
    canvas,
    dispose() {
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      ro.disconnect();
      io.disconnect();
      offTilt();
      removeEventListener('pointermove', onHand);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      over(false);
      for (const d of drifts) d.offYard();
      canvas.remove();
      for (const d of drifts) d.canvas?.remove();
      for (const el of hosted) el.classList.remove('xmas-drift-host');
    },
  };
}

/** A present: its paper, a ribbon each way across it, a bow on top. `oy` shifts it down the screen. */
export function drawPresent(g, b, ox, oy) {
  const { x, y, angle } = World.pose(b);
  g.save();
  g.translate(x + ox, y + oy);
  g.rotate(angle);
  const w = b.w, h = b.h, rw = Math.max(3, w * 0.14);
  g.shadowColor = 'rgba(0,0,0,.35)';
  g.shadowBlur = 5;
  g.shadowOffsetY = 2;
  g.fillStyle = b.paper;
  g.fillRect(-w / 2, -h / 2, w, h);
  g.shadowColor = 'transparent';
  // a little shine on the paper
  g.fillStyle = 'rgba(255,255,255,.12)';
  g.fillRect(-w / 2, -h / 2, w, h * 0.35);
  g.fillStyle = b.ribbon;
  g.fillRect(-rw / 2, -h / 2, rw, h);
  g.fillRect(-w / 2, -rw / 2, w, rw);
  // the bow
  g.beginPath();
  g.ellipse(-rw * 0.9, -h / 2 - rw * 0.35, rw * 0.9, rw * 0.55, -0.5, 0, Math.PI * 2);
  g.ellipse(rw * 0.9, -h / 2 - rw * 0.35, rw * 0.9, rw * 0.55, 0.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}
