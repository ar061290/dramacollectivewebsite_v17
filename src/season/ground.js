// Christmas: a strip of snow lying along a line in a page (Apply now: the rule between one role and
// the next), with a snowman's makings in it to build one from, as the footer's drift has (snowballs
// that stack and stick, arms, hats, carrots, coal, a scarf, a boot: src/season/snowman.js), and, where
// asked (the Core team's film: gifts), a few presents. Its own canvas in the element whose top border
// is the line, reaching up from it; the snowballs and parts picked up and dropped, sliding with a
// phone's tilt. Drawn only while on the screen and while something in it moves. A toy can be carried
// from one strip to another, or to the footer's drift (src/season/yard.js).
import { makeSnowman } from './snowman.js';
import { addYard, carry } from './yard.js';

const CELL = 4;
const UP = 150; // (room above the line for a snowman two or three balls high, and one held up)

/** @returns {() => void} cleanup */
export function setupSnowGround(lines, { reduced, lite, phone, pointer, tilt, gifts = 0, empty = false, ends = 0, sets = 1, bare = false }) {
  const all = [];
  for (const el of lines) {
    if (getComputedStyle(el).position === 'static') el.classList.add('xmas-pile-host');
    const canvas = document.createElement('canvas');
    canvas.className = 'xmas-ground';
    canvas.setAttribute('aria-hidden', 'true');
    el.append(canvas);
    all.push({ el, canvas, g: canvas.getContext('2d'), W: 0, h: null, man: null, seen: false, kick: null });
  }
  if (!all.length) return () => {};
  let lean = 0, raf = 0, last = 0;
  const dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.75);
  const build = (s) => {
    s.W = s.el.clientWidth;
    if (!s.W) return;
    s.canvas.width = Math.round(s.W * dpr);
    s.canvas.height = Math.round((UP + 6) * dpr);
    Object.assign(s.canvas.style, { width: `${s.W}px`, height: `${UP + 6}px`, top: `${-UP - 1}px` });
    // the snow: a low wavy bank along the whole line, thinning at its ends
    const n = Math.max(4, Math.round(s.W / CELL)), depth = lite ? 11 : 14;
    s.h = new Float32Array(n);
    let v = 0, target = 0;
    for (let i = 0; i < n; i++) {
      // (bare: no bank of its own, the snow there already drawn, a ledge's: a level floor in it)
      if (bare) { s.h[i] = 5; continue; }
      if (i % 16 === 0) target = (Math.random() - 0.5) * 0.6;
      v += (target - v) * 0.1;
      const ends = Math.min(1, Math.sin((Math.PI * i) / (n - 1)) * 10);
      s.h[i] = depth * ends * (0.8 + v);
    }
    const floor = (x) => { const i = Math.floor(x / CELL); return i >= 0 && i < s.h.length ? -s.h[i] + 1 : 1; };
    // (made again at a new width, what is in it stays: what was built there, or carried there)
    if (s.man) { s.man.setWidth(s.W); s.dirty = true; return; }
    // (empty: none of its own, only what is carried there: the publication's banner)
    s.man = makeSnowman({ W: s.W, lite, phone, floor, few: true, none: empty, ends, sets, gifts: Math.max(gifts ? 1 : 0, Math.round(gifts * Math.min(1, s.W / 1200))) });
    s.dirty = true;
  };
  const drawBank = (g, s) => {
    const { h } = s, n = h.length, y = UP;
    g.beginPath();
    g.moveTo(0, y + 1);
    for (let i = 0; i < n; i++) g.lineTo(i * CELL, y - h[i]);
    g.lineTo((n - 1) * CELL, y + 1);
    g.closePath();
    const grad = g.createLinearGradient(0, y - 16, 0, y + 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.7, '#f3eef0');
    grad.addColorStop(1, '#d9d0dc');
    g.fillStyle = grad;
    g.shadowColor = 'rgba(0,0,0,.25)';
    g.shadowBlur = 4;
    g.shadowOffsetY = 1;
    g.fill();
    g.shadowColor = 'transparent';
  };
  const frame = (now) => {
    raf = 0;
    const k = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    let going = false;
    for (const s of all) {
      if (!s.seen || !s.man) continue;
      s.man.step(k, reduced ? 0 : lean * 0.22);
      const moves = s.man.moving();
      if (!moves && !s.dirty) continue;
      s.dirty = false;
      going ||= moves;
      const g = s.g;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, s.W, UP + 6);
      if (!bare) drawBank(g, s);
      s.man.draw(g, UP);
    }
    if (going) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const kick = () => { raf ||= requestAnimationFrame(frame); };
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) { const s = all.find((x) => x.el === en.target); if (s) { s.seen = en.isIntersecting; if (s.seen) { s.dirty = true; kick(); } } }
  }, { rootMargin: `${UP}px 0px 0px 0px` });
  const ro = new ResizeObserver((entries) => { for (const en of entries) { const s = all.find((x) => x.el === en.target); if (s && Math.abs(s.el.clientWidth - s.W) > 8) { build(s); kick(); } } });
  const offYards = [];
  for (const s of all) {
    s.kick = () => { s.dirty = true; kick(); }; s.up = UP;
    s.live = () => s.seen;
    s.origin = () => { const r = s.canvas.getBoundingClientRect(); return [r.left, r.top + UP]; };
    build(s); io.observe(s.el); ro.observe(s.el);
    offYards.push(addYard(s));
  }
  const offTilt = tilt((x) => { lean = x; kick(); });
  // picking up: in the strip's own frame (x across it, y up from the line: negative); carried over another
  // strip, it is that one's, in its frame
  pointer.add({
    hit(x, y) {
      for (const s of all) {
        if (!s.seen || !s.man) continue;
        const r = s.canvas.getBoundingClientRect();
        const lx = x - r.left, ly = y - (r.top + UP);
        if (lx < 0 || lx > s.W || ly < -UP || ly > 8) continue;
        const grab = s.man.hit(lx, ly);
        if (grab) return carry(s, grab, lx, ly);
      }
      return null;
    },
  });
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    offTilt();
    for (const s of all) { s.canvas.remove(); s.el.classList.remove('xmas-pile-host'); }
    offYards.forEach((off) => off());
  };
}
