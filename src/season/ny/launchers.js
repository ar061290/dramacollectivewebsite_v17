// New Year (src/season/newyear.js): a firework launcher at the foot of the screen on the left and a
// confetti cannon on the right, on every page (the owner's call, 13 Dec: in the snowball gnome's place).
// Held to the foot of the screen until the footer comes up, then riding up on its top (a rail reaching
// from the top of the page to the footer's top edge, each in it sticky at its foot: the gnome's rail on
// the Core team page, here before every footer).
// Pressed and let go, each fires: the launcher sends a rocket up to burst somewhere over the page, the
// cannon a blast of confetti. Held, its barrel turns to the pointer, a dotted line showing the way: the
// rocket bursts where it points, the confetti goes that way, as hard as the pointer is far. The keyboard:
// Enter or Space fires.
import { nyYear } from '../nyYear.js';

const ROCKET_G = 0.12; // px a frame a frame: a rocket's fall (src/season/ny/fx.js)

const tube = (id) => `<linearGradient id="${id}-t" x1="0" x2="1"><stop offset="0" stop-color="#0d0b0c"/><stop offset=".45" stop-color="#3a3336"/><stop offset=".6" stop-color="#1a1517"/><stop offset="1" stop-color="#060505"/></linearGradient>
  <linearGradient id="${id}-g" x1="0" x2="1"><stop offset="0" stop-color="#8a6216"/><stop offset=".4" stop-color="#ffe7a0"/><stop offset=".65" stop-color="#d9a520"/><stop offset="1" stop-color="#6e4a10"/></linearGradient>
  <linearGradient id="${id}-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a24"/><stop offset="1" stop-color="#2c1a10"/></linearGradient>`;

let made = 0;
const ART = {
  // a mortar: a black tube banded in gold on a wooden block, a rocket's gold nose showing, a fuse spitting
  rocket: () => {
    const id = `ny-l${++made}`;
    return `<svg viewBox="0 0 80 100" aria-hidden="true" focusable="false"><defs>${tube(id)}
      <linearGradient id="${id}-n" x1="0" x2="1"><stop offset="0" stop-color="#b3132b"/><stop offset=".5" stop-color="#ff5a6e"/><stop offset="1" stop-color="#7a0b1d"/></linearGradient></defs>
      <ellipse cx="40" cy="95" rx="30" ry="4" fill="rgba(0,0,0,.35)"/>
      <g class="ny-launcher__barrel">
        <path d="M33 14 40 1 47 14Z" fill="url(#${id}-n)"/>
        <rect x="33" y="13" width="14" height="6" fill="url(#${id}-g)"/>
        <rect x="28" y="18" width="24" height="64" rx="3" fill="url(#${id}-t)"/>
        <rect x="28" y="26" width="24" height="5" fill="url(#${id}-g)"/><rect x="28" y="50" width="24" height="3" fill="url(#${id}-g)"/><rect x="28" y="70" width="24" height="5" fill="url(#${id}-g)"/>
        <text x="40" y="64" text-anchor="middle" font-size="8.5" font-weight="700" fill="#f3d98e" font-family="Lato, sans-serif">${String(nyYear()).slice(-2)}</text>
        <ellipse cx="40" cy="18.5" rx="12" ry="3" fill="#1b1517" stroke="url(#${id}-g)" stroke-width="1.6"/>
      </g>
      <rect x="12" y="78" width="56" height="16" rx="3" fill="url(#${id}-w)"/><rect x="12" y="78" width="56" height="2.5" rx="1" fill="url(#${id}-g)"/>
      <path d="M62 80q6-6 8-14" stroke="#c9b18a" stroke-width="1.3" fill="none"/>
      <g class="ny-launcher__spark" transform="translate(70 65)"><path d="M0-5 1.2-1.2 5 0 1.2 1.2 0 5-1.2 1.2-5 0-1.2-1.2Z" fill="#fff3c4"/><circle r="1.6" fill="#fff"/></g>
    </svg>`;
  },
  // a confetti cannon: a gold and white striped barrel widening to its mouth, confetti showing in it
  confetti: () => {
    const id = `ny-l${++made}`;
    return `<svg viewBox="0 0 80 100" aria-hidden="true" focusable="false"><defs>${tube(id)}
      <pattern id="${id}-s" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="10" height="10" fill="#fff6e6"/><rect width="5" height="10" fill="#e9b93c"/></pattern>
      <linearGradient id="${id}-sh" x1="0" x2="1"><stop offset="0" stop-color="rgba(0,0,0,.35)"/><stop offset=".4" stop-color="rgba(255,255,255,.15)"/><stop offset=".7" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(0,0,0,.4)"/></linearGradient></defs>
      <ellipse cx="40" cy="95" rx="30" ry="4" fill="rgba(0,0,0,.35)"/>
      <g class="ny-launcher__barrel">
        <path d="M33 82 25 16h30l-8 66Z" fill="url(#${id}-s)"/>
        <path d="M33 82 25 16h30l-8 66Z" fill="url(#${id}-sh)"/>
        <rect x="31" y="74" width="18" height="7" fill="url(#${id}-g)"/>
        <ellipse cx="40" cy="16" rx="15" ry="4" fill="#2a1520" stroke="url(#${id}-g)" stroke-width="2"/>
        <g><rect x="31" y="9" width="5" height="3" fill="#ff5c8a" transform="rotate(-20 33 10)"/><rect x="40" y="6" width="4" height="6" fill="#4da3ff" transform="rotate(25 42 9)"/><circle cx="47" cy="11" r="2" fill="#f3c94c"/><rect x="36" y="12" width="5" height="3" fill="#fdfdfd" transform="rotate(10 38 13)"/><rect x="44" y="13" width="4" height="3" fill="#9b6bff"/></g>
        <path d="M38 12q-6-9 0-14M44 12q4-8 9-9" stroke="#ff5c8a" stroke-width="1.4" fill="none"/>
      </g>
      <rect x="12" y="78" width="56" height="16" rx="3" fill="url(#${id}-w)"/><rect x="12" y="78" width="56" height="2.5" rx="1" fill="url(#${id}-g)"/>
    </svg>`;
  },
};

/**
 * @param {{ reduced: boolean, lite: boolean, phone: boolean, fx: ReturnType<import('./fx.js').makeFx> }} o
 * @returns {() => void}
 */
export function setupLaunchers({ reduced, phone, fx }) {
  const footer = document.querySelector('footer.curtain');
  // the rail: from the top of the page down to the footer's top edge (or the whole page, without one)
  const anchor = document.createElement('div');
  anchor.className = 'ny-rail-anchor';
  anchor.setAttribute('aria-hidden', 'false');
  const rail = document.createElement('div');
  rail.className = 'ny-rail';
  anchor.append(rail);
  if (footer) footer.before(anchor); else document.body.append(anchor);
  const fit = () => { rail.style.height = `${Math.max(0, anchor.offsetTop)}px`; };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(document.body);

  const aim = document.createElement('canvas');
  aim.className = 'ny-aim';
  aim.setAttribute('aria-hidden', 'true');
  document.body.append(aim);
  const ag = aim.getContext('2d');

  const make = (kind, label) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `ny-launcher ny-launcher--${kind}`;
    b.setAttribute('aria-label', label);
    b.title = label;
    b.innerHTML = ART[kind]();
    rail.append(b);
    return b;
  };
  const left = make('rocket', 'Set off a firework');
  const right = make('confetti', 'Fire the confetti cannon');

  // where a launcher fires from: the mouth of its barrel (on the screen), and which way it points
  const mouth = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.82, r]; };
  // (the barrel turns about its foot, on the block)
  const point = (b, ang) => { b.querySelector('.ny-launcher__barrel').style.transform = `rotate(${ang}rad)`; };

  // a rocket that tops out at (x, y): straight up to that height, across to it as it climbs
  const rocketTo = (x0, y0, x, y) => {
    const h = Math.max(90, y0 - y), vy = -Math.sqrt(2 * ROCKET_G * h), T = -vy / ROCKET_G;
    return [(x - x0) / T, vy];
  };
  const fire = (b, x, y) => {
    const [x0, y0, r] = mouth(b);
    const top = r.top + r.height * 0.05;
    if (b === left) {
      if (x === undefined) { x = x0 + (0.25 + Math.random() * 0.75) * Math.min(520, innerWidth * 0.45); y = innerHeight * (0.14 + Math.random() * 0.26); }
      const [vx, vy] = rocketTo(x0, top, x, y);
      fx.rocket(x0, top, vx, vy, { size: phone ? 0.8 : 1 });
    } else {
      let dir = -Math.PI * 0.62, speed = 13;
      if (x !== undefined) { dir = Math.atan2(y - top, x - x0); speed = Math.min(19, 7 + Math.hypot(x - x0, y - top) / 45); }
      fx.confetti(x0, top, { count: 90, dir, spread: 0.6, speed });
      // (and a couple of streamers with it)
      for (let i = 0; i < 2; i++) { const a = dir + (Math.random() - 0.5) * 0.4, s = speed * (0.8 + Math.random() * 0.3); fx.streamer?.(x0, top, Math.cos(a) * s, Math.sin(a) * s); }
    }
    b.classList.remove('is-firing');
    void b.offsetWidth;
    b.classList.add('is-firing');
  };

  // ---- held: aimed at the pointer ----
  let held = null, sx = 0, sy = 0, moved = false, px = 0, py = 0;
  const sizeAim = () => { aim.width = innerWidth; aim.height = innerHeight; };
  const drawAim = () => {
    ag.clearRect(0, 0, aim.width, aim.height);
    if (!held || !moved) return;
    const [x0, , r] = held.at;
    const top = r.top + r.height * 0.05;
    ag.setLineDash([3, 7]);
    ag.lineWidth = 2.5;
    ag.lineCap = 'round';
    ag.strokeStyle = 'rgba(255, 233, 166, .85)';
    ag.beginPath();
    ag.moveTo(x0, top);
    if (held.b === left) {
      // the rocket's way up to where it will burst, and a ring there
      const [vx, vy] = rocketTo(x0, top, px, py);
      let x = x0, y = top, v = vy;
      while (v < 0) { x += vx; y += v; v += ROCKET_G; ag.lineTo(x, y); }
      ag.stroke();
      ag.setLineDash([]);
      ag.beginPath(); ag.arc(x, y, 9, 0, Math.PI * 2); ag.stroke();
    } else {
      const dir = Math.atan2(py - top, px - x0), len = Math.min(240, Math.hypot(px - x0, py - top));
      ag.lineTo(x0 + Math.cos(dir) * len, top + Math.sin(dir) * len);
      ag.stroke();
    }
  };
  const onDown = (e) => {
    const b = e.currentTarget;
    if (e.button > 0 || reduced) return;
    held = { b, at: mouth(b), id: e.pointerId };
    sx = px = e.clientX; sy = py = e.clientY; moved = false;
    try { b.setPointerCapture(e.pointerId); } catch { /* gone */ }
    sizeAim();
    b.classList.add('is-aiming');
    e.preventDefault();
  };
  const onMove = (e) => {
    if (!held || e.pointerId !== held.id) return;
    px = e.clientX; py = e.clientY;
    if (Math.abs(px - sx) + Math.abs(py - sy) > 8) moved = true;
    if (moved) {
      const [x0, y0] = held.at;
      point(held.b, Math.max(-1.2, Math.min(1.2, Math.atan2(px - x0, y0 - py))));
    }
    drawAim();
  };
  let skipClick = false;
  const onUp = (e) => {
    if (!held || e.pointerId !== held.id) return;
    const { b } = held;
    if (moved) fire(b, px, Math.min(py, held.at[2].top - 40));
    else fire(b);
    skipClick = true; // (the click that follows has fired already)
    setTimeout(() => { skipClick = false; }, 0);
    held = null;
    b.classList.remove('is-aiming');
    ag.clearRect(0, 0, aim.width, aim.height);
    setTimeout(() => point(b, 0), 260);
  };
  const onClick = (e) => { if (skipClick) { skipClick = false; return; } fire(e.currentTarget); };
  for (const b of [left, right]) {
    b.addEventListener('pointerdown', onDown);
    b.addEventListener('pointermove', onMove);
    b.addEventListener('pointerup', onUp);
    b.addEventListener('pointercancel', onUp);
    b.addEventListener('click', onClick);
  }
  return () => {
    ro.disconnect();
    anchor.remove();
    aim.remove();
  };
}
