// Christmas (src/season/christmas.js): a string of lights hanging inside a card, across its top (the
// publication's piece cards, an issue's cards round its ring, a Core team intro): its own canvas in the
// card (so it turns with the card, as an issue's ring turns), taken hold of and pulled, swaying with a
// phone's tilt (src/season/lights.js). Only the cards on the screen are drawn, and of an issue's ring
// only the card at the front moves (the others keep the picture they have).
import { garland } from './lights.js';

/**
 * @param {Iterable<HTMLElement>} cards
 * @param {object} o
 * @param {(card: HTMLElement) => boolean} [o.live]  whether a card may move and be taken hold of
 * @param {number} [o.at]  how far down from the card's top the string is pinned (px)
 * @param {[number, number]} [o.span]  the part of the card's width it hangs across (a share at each end)
 * @param {(card: HTMLElement) => { at: number, span: [number, number] }} [o.place]  both, worked out from the
 *   card as it is laid out each time its string is made (a panel's part of it: the Core team intro's words)
 * @returns {{ add: (card: HTMLElement) => void, dispose: () => void }}
 */
export function setupCardLights(cards, { reduced, lite, phone, pointer, tilt, live = () => true, at = 0, per = 30, span = [0, 1], place = null }) {
  const all = new Map(); // card -> its string
  let lean = 0, raf = 0, last = 0, t = 0;
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) { const s = all.get(en.target); if (s) { s.seen = en.isIntersecting; if (s.seen) { s.dirty = true; kick(); } } }
  });
  const build = (s) => {
    const { card, canvas } = s;
    const where = place?.(card) ?? { at, span };
    s.W = card.clientWidth;
    s.H = Math.min(card.clientHeight, 160);
    s.dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
    canvas.width = Math.round(s.W * s.dpr);
    canvas.height = Math.round(s.H * s.dpr);
    canvas.style.height = `${s.H}px`;
    canvas.style.top = `${where.at}px`;
    const x0 = s.W * where.span[0], wide = s.W * (where.span[1] - where.span[0]);
    const n = wide < 260 ? 2 : wide < 520 ? 3 : 4, peaks = [];
    for (let i = 0; i <= n; i++) peaks.push([x0 + (wide * i) / n, i % 2 ? 6 : 2]);
    s.lights = garland(peaks, { sag: 0.2, per: phone ? 24 : per, bulb: phone ? 0.65 : 0.75 });
    s.dirty = true;
  };
  const add = (card) => {
    if (all.has(card)) return;
    if (getComputedStyle(card).position === 'static') card.classList.add('xmas-pile-host');
    const canvas = document.createElement('canvas');
    canvas.className = 'xmas-card-lights';
    canvas.setAttribute('aria-hidden', 'true');
    card.append(canvas);
    const s = { card, canvas, g: canvas.getContext('2d'), seen: false };
    build(s);
    all.set(card, s);
    io.observe(card);
  };
  for (const c of cards) add(c);

  pointer.add({
    hit(x, y) {
      for (const s of all.values()) {
        if (!s.seen || !live(s.card)) continue;
        const r = s.canvas.getBoundingClientRect();
        const sx = r.width / s.W || 1, lx = (x - r.left) / sx, ly = (y - r.top) / sx;
        if (lx < 0 || lx > s.W || ly < -6 || ly > s.H) continue;
        const h = s.lights.hit(lx, ly);
        if (!h) continue;
        const local = (nx, ny) => { const q = s.canvas.getBoundingClientRect(); return [(nx - q.left) / (q.width / s.W || 1), (ny - q.top) / (q.width / s.W || 1)]; };
        return {
          down() { h.down(); s.dirty = true; kick(); },
          move(nx, ny) { const [mx, my] = local(nx, ny); h.move(mx, my); kick(); },
          up() { h.up(); kick(); },
        };
      }
      return null;
    },
  });
  const offTilt = tilt((x) => { lean = x; kick(); });
  const kick = () => { raf ||= requestAnimationFrame(frame); };
  const frame = (now) => {
    raf = 0;
    const k = last ? Math.min(2.5, (now - last) / (1000 / 60)) : 1;
    last = now;
    t += k;
    let going = false;
    for (const s of all.values()) {
      // (a card taken out of the page, as the all-pieces page's large card is each time another is shown)
      if (!s.card.isConnected) { io.unobserve(s.card); ro.unobserve(s.card); all.delete(s.card); continue; }
      if (!s.seen) continue;
      const moves = live(s.card);
      if (!moves && !s.dirty) continue;
      s.dirty = false;
      if (moves) {
        s.lights.world.gravity.x = lean * 0.18;
        s.lights.world.step(k);
        going ||= !reduced || s.lights.world.moving();
      }
      s.g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      s.g.clearRect(0, 0, s.W, s.H);
      s.lights.draw(s.g, reduced ? 0 : t);
    }
    if (going) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const ro = new ResizeObserver((entries) => { for (const en of entries) { const s = all.get(en.target); if (s && (Math.abs(s.card.clientWidth - s.W) > 2 || place)) build(s); } kick(); });
  for (const c of all.keys()) ro.observe(c);
  kick();
  return {
    add(card) { add(card); ro.observe(card); kick(); },
    // (a card that has come to the front: drawn again, and moving)
    wake() { for (const s of all.values()) s.dirty = true; kick(); },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      offTilt();
      for (const s of all.values()) { s.canvas.remove(); s.card.classList.remove('xmas-pile-host'); }
    },
  };
}
