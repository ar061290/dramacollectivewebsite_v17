// Christmas: on a page arriving through the curtain between pages (src/site/boot.js, src/main.js), the
// curtain stays closed while Santa goes by on it in his sleigh, Rudolph in front with his nose aglow,
// from the top left down to the bottom right, snow falling with him; then it parts. Drawn inside the
// curtain (.veil), cut to what its halves cover, so never on the page. Flat: an SVG moved by the
// browser's own animation; the snow on a canvas.
import { liteTier } from '../util/env.js';
const SLEIGH = `<svg class="xmas-santa__art" viewBox="0 0 360 120" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="xmas-nose"><stop offset="0" stop-color="#ff6b6b"/><stop offset=".35" stop-color="#ff2a2a" stop-opacity=".9"/><stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/></radialGradient>
    <linearGradient id="xmas-sleigh" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e2233d"/><stop offset="1" stop-color="#8e0f22"/></linearGradient>
  </defs>
  <!-- the reins, from Rudolph to the sleigh -->
  <path d="M250 58 Q200 52 150 62" fill="none" stroke="#e9c46a" stroke-width="1.6"/>
  <!-- the sleigh, Santa and his sack -->
  <g class="xmas-santa__sleigh">
    <path d="M10 92 Q4 104 24 104 H150 Q168 104 172 90" fill="none" stroke="#e9c46a" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M28 96 V86 M150 96 V86" stroke="#e9c46a" stroke-width="2.4"/>
    <path d="M18 56 Q14 88 34 88 H146 Q164 88 160 66 L150 62 Q140 78 120 78 H60 Q44 78 40 56 Z" fill="url(#xmas-sleigh)" stroke="#5a0815" stroke-width="1.2"/>
    <path d="M20 58 H44" stroke="#e9c46a" stroke-width="3"/>
    <!-- the sack -->
    <path d="M30 58 Q22 26 46 22 Q64 20 64 40 Q66 56 58 60 Z" fill="#7a4a2a"/>
    <rect x="40" y="16" width="12" height="10" rx="1.5" fill="#3ddc97"/><rect x="50" y="22" width="10" height="9" rx="1.5" fill="#ffd166"/>
    <!-- Santa -->
    <path d="M78 74 Q74 40 98 38 Q120 38 118 74 Z" fill="#d1182f"/>
    <rect x="76" y="62" width="44" height="6" fill="#2a1a10"/><rect x="94" y="61" width="8" height="8" fill="#e9c46a"/>
    <circle cx="100" cy="30" r="10" fill="#f6d2b8"/>
    <path d="M90 33 Q100 52 112 33 Q106 40 100 40 Q94 40 90 33 Z" fill="#fff"/>
    <path d="M89 26 Q98 6 116 18 L126 30 Q114 22 110 26 Z" fill="#d1182f"/><circle cx="127" cy="31" r="3.6" fill="#fff"/>
    <rect x="88" y="23" width="24" height="5" rx="2.5" fill="#fff"/>
    <path d="M114 50 Q130 50 140 58" stroke="#d1182f" stroke-width="7" stroke-linecap="round" fill="none"/>
  </g>
  <!-- Rudolph -->
  <g class="xmas-santa__deer">
    <path d="M262 58 Q258 46 272 44 H308 Q322 44 320 58 Q318 66 300 66 H276 Q262 66 262 58 Z" fill="#8a5a33"/>
    <path class="xmas-santa__legs" d="M270 64 L262 82 M280 64 L284 84 M302 64 L296 82 M312 62 L322 80" stroke="#6b4426" stroke-width="4" stroke-linecap="round"/>
    <path d="M266 50 Q254 50 252 58" stroke="#8a5a33" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M316 48 Q324 30 334 30 Q344 30 346 38 Q348 46 338 46 Q330 46 324 54 Z" fill="#8a5a33"/>
    <path d="M330 30 Q326 16 318 12 M326 22 Q318 22 314 18 M336 30 Q342 16 350 12 M342 22 Q350 22 354 16" stroke="#c9a876" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <circle cx="334" cy="36" r="1.6" fill="#1b0f08"/>
    <circle class="xmas-santa__glow" cx="349" cy="41" r="14" fill="url(#xmas-nose)"/>
    <circle cx="349" cy="41" r="4" fill="#ff2a2a"/>
  </g>
</svg>`;

const LONG = 2080; // the flight, from the top left to the bottom right (ms)

/** Santa across the closed curtain: resolves once he has gone by. */
export function flyAcross() {
  return new Promise((resolve) => { flyOver({ lite: liteTier(), from: 0, onDone: resolve }); });
}

export function flyOver({ lite, from = 0, onDone = () => {} }) {
  const veil = document.querySelector('.veil');
  const halves = veil ? [...veil.querySelectorAll('.veil__half')] : [];
  if (halves.length !== 2) { onDone(); return () => {}; }
  const layer = document.createElement('div');
  layer.className = 'xmas-sky';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `<canvas class="xmas-sky__snow"></canvas><div class="xmas-santa">${SLEIGH}</div>`;
  veil.append(layer);
  const canvas = layer.querySelector('canvas'), g = canvas.getContext('2d');
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const flakes = Array.from({ length: lite ? 70 : 150 }, () => ({ x: Math.random() * W, y: Math.random() * H * 1.2 - H * 0.3, r: 1 + Math.random() * 3.4, v: 2 + Math.random() * 3, s: Math.random() * 6 }));
  const start = performance.now() - from;
  // what the curtain covers now: its left half's right edge, its right half's left edge
  const clip = () => {
    const l = halves[0].getBoundingClientRect().right, r = halves[1].getBoundingClientRect().left;
    layer.style.clipPath = l >= r - 1 ? 'none' : `polygon(0 0, ${l}px 0, ${l}px 100%, 0 100%, 0 0, ${r}px 0, 100% 0, 100% 100%, ${r}px 100%, ${r}px 0)`;
  };
  let raf = 0;
  const frame = (now) => {
    clip();
    const e = (now - start) / (LONG + 250);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#fff';
    g.globalAlpha = Math.max(0, Math.min(1, 3 * (1 - e)));
    for (const f of flakes) {
      f.y += f.v;
      if (f.y > H + 6) f.y -= H + 12;
      f.x += Math.sin(now / 300 + f.s) * 0.6;
      g.beginPath();
      g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      g.fill();
    }
    if (e < 1) raf = requestAnimationFrame(frame);
    else done();
  };
  clip();
  raf = requestAnimationFrame(frame);
  // the sleigh: from off the top left to off the bottom right, a little rise and fall on the way
  const santa = layer.querySelector('.xmas-santa');
  const w = Math.min(420, Math.max(220, W * 0.3));
  santa.style.width = `${w}px`;
  const anim = santa.animate([
    { transform: `translate(${-w * 1.1}px, ${H * 0.04}px) rotate(14deg)` },
    { transform: `translate(${W * 0.32}px, ${H * 0.26}px) rotate(10deg)`, offset: 0.4 },
    { transform: `translate(${W * 0.62}px, ${H * 0.42}px) rotate(16deg)`, offset: 0.7 },
    { transform: `translate(${W + w * 0.2}px, ${H * 0.86}px) rotate(18deg)` },
  ], { duration: LONG, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
  anim.currentTime = Math.min(from, LONG);
  let gone = false;
  function done() { if (gone) return; gone = true; cancelAnimationFrame(raf); anim.cancel(); layer.remove(); onDone(); }
  return done;
}
