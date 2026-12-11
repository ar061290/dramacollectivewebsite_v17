// Christmas (src/season/christmas.js): the snow. One canvas over the page for the falling flakes, under the
// top bar and never over the footer (it stops at the footer's top edge, so the footer stands in front of
// it). Snow lying on the page's headings (on the eyebrow over each, or the heading's top, as wide as the
// block of words) gathers from the sky once their words have come to rest, a little flurry falling onto
// them; a deep drift lies along the footer's top edge, with a few presents in it and the makings of a
// snowman (where the publication's banner is, none: the snow lies along the banner instead). What lies is drawn on canvases of
// its own in the page, so it moves with the page exactly. Flakes that land on lying snow add to it. A drift is scooped by dragging across it (the scooped snow falls, and the
// sky fills it in again); the presents are picked up, thrown and dropped (src/season/verlet.js); on a
// phone the footer's drift slides left and right with the tilt, the presents with it. A shower of big
// flakes on demand (the theme switch, the curtain). With reduced motion: no falling snow, the drifts
// still lie there and the toys still move only when moved.
import { World } from './verlet.js';
import { makeSnowman } from './snowman.js';
import { addYard, carry as carryToy } from './yard.js';

const CELL = 3; // a drift's width per height sample (px)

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

  // a flake, drawn once and stamped
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  {
    const s = sprite.getContext('2d'), grad = s.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    s.fillStyle = grad;
    s.fillRect(0, 0, 32, 32);
  }

  // ---- the falling flakes (and the scooped clumps and the showers' big flakes) ----
  const COUNT = reduced ? 0 : lite ? 60 : phone ? 90 : 150;
  const flakes = [];
  const flake = (y = Math.random() * H, big = false) => ({
    x: Math.random() * W,
    y,
    r: big ? 2.6 + Math.random() * 3.2 : 0.7 + Math.random() * 2.1,
    vy: 0,
    vx: 0,
    phase: Math.random() * Math.PI * 2,
    sway: 0.3 + Math.random() * 0.7,
    a: big ? 0.95 : 0.45 + Math.random() * 0.5,
    big,
    once: false,
  });
  for (let i = 0; i < COUNT; i++) flakes.push(flake());
  const clumps = []; // snow scooped off a drift: falls by gravity, lands on what is under it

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
  // the most a drift holds at each point: lumps of a few sizes, smoothed, tapering at the ends
  const capOf = (n, depth, wavy) => {
    const cap = new Float32Array(n);
    let v = 0, target = 0;
    for (let i = 0; i < n; i++) {
      if (i % (wavy ? 14 : 9) === 0) target = (Math.random() - 0.5) * (wavy ? 0.7 : 0.35);
      v += (target - v) * 0.12;
      const t = i / (n - 1), ends = Math.min(1, Math.sin(Math.PI * t) * (wavy ? 8 : 2.6));
      cap[i] = Math.max(0, depth * ends * (0.82 + v) * 1.3);
    }
    return cap;
  };
  // (full: lying there already, as the footer's and a block's are; a heading's fills from the sky)
  const makeDrift = (w, depth, wavy, full) => {
    const n = Math.max(4, Math.round(w / CELL));
    const cap = capOf(n, depth, wavy);
    const h = full ? cap.map((c) => c / 1.3) : new Float32Array(n);
    return { h, cap, n, max: depth * 1.35, w, x: 0, y: 0, on: false, dirty: true };
  };
  // (a block's or the footer's drift is full along all its new length; a heading's new length is bare,
  // to be filled from the sky; what lay on the old length stays, unless it was only the first stand-in)
  const resizeDrift = (d, w) => {
    const old = d.h, full = !!d.ledge || !!d.foot;
    Object.assign(d, makeDrift(w, d.depth, full, full));
    if (old.length >= 5) d.h.set(old.subarray(0, Math.min(old.length, d.n)));
    for (let i = 0; i < d.n; i++) d.h[i] = Math.min(d.h[i], d.cap[i]);
  };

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
    drifts.push({ ...makeDrift(10, DEPTH, false, false), el, top: eyebrow || el, eyebrow, lede: null, depth: DEPTH, off: -2, shown: false, still: 0, hidden: 0 });
  }
  // and along the top edge of a few blocks, a deep drift as wide as the block (the publication's Write
  // for us; others asked for by a page: [data-xmas-ledge], or by src/season/team.js through addLedge)
  // (pick: the block it lies on changes, as an issue's front card does: found again as it is sized)
  const ledge = (el, depth = lite ? 14 : 18, pick = null) => {
    const d = { ...makeDrift(10, depth, true, true), el, top: el, ledge: true, depth, off: 0, pick, shown: true, still: 999, hidden: 0 };
    drifts.push(d);
    return d;
  };
  for (const el of document.querySelectorAll('.iss__first, .ring__grid, .iss__footer, .ring__footer, .gal-footer, .pub-pieces__toggle, .pub-pieces__filter-btn, .contact-card, [data-fillout-id], .ia-col, .role__skills li, .role__apply, .todo__input, .todo__add button[type="submit"], .todo__mini, .todo__card, .act.event, .planner-door, .write-form__cover, .gal-jump__link, .issue__lead, .pub-pieces__all, [data-xmas-ledge]')) ledge(el, el.matches('.iss__first, .ring__grid, .issue__lead') ? 12 : el.matches('.iss__footer, .ring__footer, .gal-footer') ? 9 : el.matches('.pub-pieces__toggle, .pub-pieces__filter-btn, .role__skills li, .gal-jump__link') ? 6 : el.matches('.role__apply, .todo__mini') ? 8 : el.matches('.todo__input, .todo__add button[type="submit"]') ? 11 : undefined);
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
    const d = { ...makeDrift(10, DEPTH, false, false), el, top: el, eyebrow: null, lede: null, depth: DEPTH, off: -2, shown: false, still: 0, hidden: 0 };
    drifts.push(d);
    io.observe(el);
    headsAt = 0;
    return () => { io.unobserve(el); d.canvas?.remove(); drifts.splice(drifts.indexOf(d), 1); };
  };
  // (a ledge added later: observed as it comes)
  const addLedge = (el, depth) => { const d = ledge(el, depth); io.observe(el); headsAt = 0; return () => { io.unobserve(el); d.canvas?.remove(); drifts.splice(drifts.indexOf(d), 1); }; };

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
      const inset = Math.min(d.round * 0.7, bw / 4, r.height * 0.35);
      w = bw + 8 - inset * 2; tx = -4 + inset;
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
    const cw = Math.ceil(d.w) + 4, ch = Math.ceil(d.max) + 10;
    if (d.cw !== cw || d.ch !== ch) {
      d.cw = cw; d.ch = ch;
      d.canvas.width = Math.round(cw * dpr);
      d.canvas.height = Math.round(ch * dpr);
      d.canvas.style.width = cw + 'px';
      d.canvas.style.height = ch + 'px';
      d.dirty = true;
    }
    if (!d.placed || d.still > 250) {
      const b = d.box.getBoundingClientRect();
      d.canvas.style.left = (r.left - b.left - d.box.clientLeft + d.box.scrollLeft + tx - 2) + 'px';
      d.canvas.style.top = (r.top - b.top - d.box.clientTop + d.box.scrollTop + d.off - (ch - 6)) + 'px';
      d.placed = true;
    }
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
  // None where the publication's banner is either, nor a snowman's makings or presents: there the snow lies
  // along the banner itself, wherever it is, riding at the foot of the screen or resting on the footer,
  // as a block's ledge does, the owner's call, 11 Dec)
  const footSnow = footerEl && !document.body.classList.contains('page--gallery') && !ticker;
  const foot = footSnow ? { ...makeDrift(W, lite ? 22 : 30, true, true), depth: lite ? 22 : 30, x: 0, foot: true } : null;
  if (foot) {
    drifts.push(foot);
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
    return d.y - d.h[i];
  };
  const add = (d, x, amount) => {
    const i = Math.floor((x - d.x) / CELL);
    if (i < 0 || i >= d.n) return;
    for (let k = -2; k <= 2; k++) {
      const j = i + k;
      if (j < 0 || j >= d.n || (d.open && !d.open[j])) continue;
      d.h[j] = Math.min(d.cap[j], d.h[j] + amount * (k === 0 ? 0.4 : k * k === 1 ? 0.2 : 0.1));
    }
    d.dirty = true;
  };
  // snow slides down a slope steeper than it can hold; on a tilted phone, the footer's drift leans
  // with it (left and right only)
  const settle = (d, lean = 0) => {
    const h = d.h, repose = d.foot ? 2.4 : 1.6;
    let moved = false;
    for (let i = 0; i < d.n - 1; i++) {
      const diff = h[i] - h[i + 1] + lean * 1.4;
      if (diff > repose) { const m = (diff - repose) * 0.25; h[i] -= m; h[i + 1] += m; moved ||= m > 0.01; }
      else if (diff < -repose) { const m = (-diff - repose) * 0.25; h[i] += m; h[i + 1] -= m; moved ||= m > 0.01; }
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
  // and a snowman to be built there, if anyone finds the makings (src/season/snowman.js)
  const snowman = foot ? makeSnowman({ W, lite, phone, floor: (x) => world.floor(x) }) : null;
  // (its toys carried to and from the strips of snow along lines in the page: src/season/yard.js)
  const footYard = foot ? { man: snowman, get W() { return W; }, up: FOOT_UP, live: () => foot.on, origin: () => [0, foot.y], kick: () => kick() } : null;
  const offYard = footYard ? addYard(footYard) : () => {};

  // ---- the pointer: a present picked up, or a drift scooped ----
  let held = null; // { body, corner, vx, vy } or { drift }
  let lastX = 0, lastY = 0;
  pointer.add({
    // (asked first for the presents, then the drifts)
    hit(x, y) {
      if (foot && foot.on) {
        const ly = y - foot.y;
        const part = snowman.hit(x, ly);
        if (part) return carryToy(footYard, part, x, ly);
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
      for (const d of drifts) {
        if (!d.on) continue;
        const s = surface(d, x);
        if (s === null || y < s - 14 || y > d.y + 6) continue;
        return {
          down() { held = { drift: d, vx: 0, vy: 0 }; lastX = handX = x; lastY = handY = y; scoop(d, x, y, 0, 0); kick(); },
          move(nx, ny) {
            held.vx = nx - lastX; held.vy = ny - lastY;
            handX = nx; handY = ny;
            // (more is taken only where the pointer goes through snow)
            const s = surface(d, nx);
            if (s !== null && ny > s - 16 && ny < d.y + 8) scoop(d, nx, ny, held.vx, held.vy);
            lastX = nx; lastY = ny; kick();
          },
          up() { letGo(held?.vx || 0, held?.vy || 0); held = null; kick(); },
        };
      }
      return null;
    },
  });
  // a scoop takes a good handful: it is carried along with the pointer (a heap of lumps round it) and
  // falls when let go, the pointer's speed in it; what the hand cannot hold falls off as it is taken
  const carry = []; // { ox, oy, r }: the lumps in the hand, round the pointer
  let handX = 0, handY = 0;
  const HAND = lite ? 22 : 38;
  const scoop = (d, x, y, vx, vy) => {
    const i0 = Math.floor((x - d.x) / CELL), R = d.foot ? 8 : 5;
    let taken = 0;
    for (let k = -R; k <= R; k++) {
      const j = i0 + k;
      if (j < 0 || j >= d.n) continue;
      const take = Math.min(d.h[j], (d.foot ? 6 : 4) * (1 - Math.abs(k) / (R + 1)));
      d.h[j] -= take;
      taken += take;
    }
    if (taken > 0.2) d.dirty = true;
    let lumps = Math.min(14, Math.round(taken / 1.4));
    for (; lumps > 0 && carry.length < HAND; lumps--) {
      // (heaped on the pointer: wider and higher the more is held)
      const spread = 5 + carry.length * 0.35;
      carry.push({ ox: (Math.random() - 0.5) * 2 * spread, oy: -Math.random() * (3 + carry.length * 0.32) - 1, r: 1.8 + Math.random() * 2.4 });
    }
    for (; lumps > 0; lumps--) {
      clumps.push({ x: x + (Math.random() - 0.5) * 12, y: (surface(d, x) ?? d.y) - 2, vx: vx * 0.5 + (Math.random() - 0.5) * 2, vy: Math.min(0, vy * 0.5) - Math.random() * 1.5, r: 1.6 + Math.random() * 2.2 });
    }
  };
  const letGo = (vx, vy) => {
    for (const c of carry) clumps.push({ x: handX + c.ox, y: handY + c.oy, vx: vx * 0.6 + (Math.random() - 0.5) * 1.6, vy: vy * 0.6 - Math.random() * 0.8, r: c.r });
    carry.length = 0;
  };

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

    // words that have come to rest: snow falls onto them, a little flurry of its own, until they hold
    // what they can
    if (!reduced) {
      for (const d of drifts) {
        if (d.foot || d.ledge || !d.ready || extra > (lite ? 30 : 70)) continue;
        let sum = 0, cap = 0;
        for (let i = 0; i < d.n; i += 3) { sum += d.h[i]; cap += d.cap[i]; }
        if (sum > cap * 0.8 || Math.random() > (lite ? 0.35 : 0.7)) continue;
        // (over a word that is there)
        let i = 0, tries = 0;
        do { i = Math.floor(Math.random() * d.n); } while (d.open && !d.open[i] && ++tries < 6);
        if (d.open && !d.open[i]) continue;
        const f = flake(d.y - 30 - Math.random() * 90);
        f.x = d.x + i * CELL + Math.random() * CELL;
        f.once = true;
        f.local = true;
        f.fade = 0;
        f.vy = 0.8 + Math.random() * 0.6;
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
      f.vy += ((f.big ? 1.6 : 0.45 + f.r * 0.32) - f.vy) * 0.05;
      f.x += (Math.sin(t * 0.012 * f.sway + f.phase) * 0.35 * f.sway + f.vx) * k;
      f.vx *= 0.96;
      f.y += f.vy * k;
      // landing on a drift
      // (thrown snow goes once it is past the word it was thrown at)
      let landed = f.y > cut || (f.thrown && f.y > f.end);
      if (!landed) {
        for (const d of drifts) {
          if (!d.ready) continue;
          const s = surface(d, f.x);
          if (s !== null && f.y >= s && f.y < d.y + 4) { add(d, f.x, f.r * (f.local ? 1.7 : d.foot ? 0.18 : 0.3)); landed = true; break; }
        }
      }
      if (landed || f.y > H + 10) {
        if (f.once) { if (f.local) extra--; if (f.thrown) thrownBy.set(f.spray, (thrownBy.get(f.spray) || 1) - 1); flakes.splice(i, 1); continue; }
        Object.assign(f, flake(-10 - Math.random() * 40));
        continue;
      }
      if (f.x < -10) f.x += W + 20; else if (f.x > W + 10) f.x -= W + 20;
      const s = f.r * 2.4;
      if (f.local) f.fade = Math.min(1, f.fade + 0.06 * k);
      g.globalAlpha = f.a * (f.local ? f.fade : 1);
      g.drawImage(sprite, f.x - s / 2, f.y - s / 2, s, s);
    }
    // scooped snow, falling
    g.globalAlpha = 1;
    g.fillStyle = '#fbf7f2';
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
          if (s !== null && c.y >= s && c.y < d.y + 6) { add(d, c.x, c.r * 0.6); gone = true; break; }
        }
      }
      if (gone) { clumps.splice(i, 1); continue; }
      g.beginPath();
      g.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    // the handful being carried (over everything: it is in the hand)
    if (carry.length) {
      g.globalAlpha = 1;
      g.fillStyle = '#fbf7f2';
      g.shadowColor = 'rgba(0,0,0,.28)';
      g.shadowBlur = 4;
      g.shadowOffsetY = 1;
      g.beginPath();
      for (const c of carry) { g.moveTo(handX + c.ox + c.r, handY + c.oy); g.arc(handX + c.ox, handY + c.oy, c.r, 0, Math.PI * 2); }
      g.fill();
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
    }
    // the drifts, each on its own canvas (drawn again only when its snow has changed)
    for (const d of drifts) {
      if (d.foot || !d.on || !d.canvas) continue;
      settle(d);
      if (!d.dirty || !d.cw) continue;
      d.dirty = false;
      const dg = d.g;
      dg.setTransform(dpr, 0, 0, dpr, 0, 0);
      dg.clearRect(0, 0, d.cw, d.ch);
      drawDrift(dg, d, 2, d.ch - 6);
    }
    // the footer's: its drift, the presents in it, the snowman's makings (cut at its foot: they sit in it)
    if (foot && foot.on && foot.cw) {
      settle(foot, lean);
      world.gravity.x = lean * 0.22;
      world.walls.right = W - 4;
      for (const b of gifts) {
        if (!b.falling) continue;
        for (const p of b.corners) { if (p.y - p.py > FALL) p.py = p.y - FALL; if (p.onFloor) b.falling = false; }
      }
      world.step(k);
      snowman.step(k, lean * 0.22);
      const fg = foot.g, base = FOOT_UP;
      fg.setTransform(dpr, 0, 0, dpr, 0, 0);
      fg.clearRect(0, 0, foot.cw, foot.ch);
      fg.save();
      fg.beginPath();
      fg.rect(0, 0, foot.cw, base + 2);
      fg.clip();
      drawDrift(fg, foot, 0, base);
      for (const b of presents) drawPresent(fg, b, 0, base);
      snowman.draw(fg, base);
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
  const drawDrift = (dg, d, x, y) => {
    const { h, n } = d;
    let any = false;
    for (let i = 0; i < n; i++) if (h[i] > 0.3) { any = true; break; }
    if (!any) return;
    // (only where snow lies: each run of it its own mound, its foot tucked just under the edge)
    dg.beginPath();
    for (let i = 0; i < n; i++) {
      if (h[i] <= 0.3) continue;
      const i0 = i;
      while (i < n - 1 && h[i + 1] > 0.3) i++;
      dg.moveTo(x + Math.max(0, i0 - 1) * CELL, y + 1);
      for (let j = i0; j <= i; j++) dg.lineTo(x + j * CELL, y - h[j]);
      dg.lineTo(x + Math.min(n - 1, i + 1) * CELL, y + 1);
      dg.closePath();
    }
    const grad = dg.createLinearGradient(0, y - d.max, 0, y + 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.7, '#f3eef0');
    grad.addColorStop(1, '#d9d0dc');
    dg.fillStyle = grad;
    dg.shadowColor = 'rgba(0,0,0,.25)';
    dg.shadowBlur = d.foot ? 6 : 3;
    dg.shadowOffsetY = 1;
    dg.fill();
    dg.shadowColor = 'transparent';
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

  const onResize = () => { resize(); if (foot) { resizeDrift(foot, W); foot.cw = 0; snowman?.setWidth(W); } for (const d of drifts) d.cw = 0; measureFooter(); headsAt = 0; };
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
    spray,
    stopSpray,
    canvas,
    dispose() {
      cancelAnimationFrame(raf);
      removeEventListener('resize', onResize);
      ro.disconnect();
      io.disconnect();
      offTilt();
      offYard();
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
