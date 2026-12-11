// Christmas on the Core team page (src/season/team.js): a garden gnome with a slingshot, saying "Throw
// a snowball at someone!". Pull back on him (Angry Birds' way: pull away from where it should go) and a
// dotted arc shows where the snowball will land; let go and it flies there, smaller as it goes into the
// picture. On a person it splats and stays: on their photo wherever that photo is shown (the grid,
// their introduction in the panel), kept in this browser (localStorage) until it is cleared or the
// season is over (a new Christmas starts clean). On the background of a photo, or the page, it bursts
// and falls away. Who is a person and what is background: a rough figure for each picture, the
// headshots' from where their hats sit (src/season/photos.js), the film's pictures' marked by hand.
// Enter or Space on him throws at someone on the screen.
//
// Where he is: at the foot of the screen while the grid is in view; sitting in the snow on top of the
// film (the "Collective at work" strip) while that is held on the screen, throwing down into its
// pictures; out of sight elsewhere. With reduced motion the snowball arrives without flying.
import { PHOTOS, photoName } from './photos.js';

const KEY = 'dc-xmas-splats';
const MAX = 14; // splats kept on one picture (the oldest goes)
const G = 1700; // px/s², the snowball's fall
const T = 0.8; // s, the throw's flight
const FORK = [[60, 64], [76, 64]]; // the slingshot's prongs, in the gnome's own drawing (84 x 112)

// the people in the film's pictures (natural px, 960 x 720): ellipses cx, cy, rx, ry, marked by hand
const REEL = {
  '01-circle.webp': [[45, 330, 55, 220], [140, 210, 45, 50], [130, 420, 75, 150], [195, 590, 100, 150], [405, 600, 115, 140], [757, 620, 110, 120], [470, 435, 55, 65], [640, 495, 85, 95]],
  '02-laptop.webp': [[425, 145, 90, 90], [435, 460, 210, 250], [645, 200, 80, 100], [740, 480, 170, 230], [100, 300, 110, 240], [310, 65, 65, 70]],
  '03-wings.webp': [[135, 330, 80, 110], [200, 560, 180, 170], [528, 265, 60, 85], [520, 500, 155, 200], [915, 545, 55, 130]],
  '04-notes.webp': [[335, 295, 65, 90], [330, 560, 190, 160], [775, 300, 65, 80], [740, 540, 140, 170]],
  '05-selfie.webp': [[510, 285, 120, 130], [530, 560, 300, 170], [255, 480, 120, 240]],
  '06-floor.webp': [[140, 260, 55, 65], [175, 430, 165, 120], [560, 270, 130, 150], [765, 340, 85, 160], [895, 440, 70, 215], [305, 75, 40, 75]],
  '07-talk.webp': [[110, 325, 100, 115], [210, 560, 210, 170], [830, 200, 70, 85], [760, 450, 170, 190]],
  '08-room.webp': [[150, 380, 115, 210], [355, 410, 115, 185], [655, 450, 145, 200], [445, 235, 60, 80], [585, 290, 65, 105], [75, 180, 80, 185]],
};

const fileOf = (img) => photoName(img.getAttribute('src'));

/** A picture's people: ellipses in its natural pixels (a headshot's from its hat: the face below the brim, the shoulders and chest; not
 * the hat, which stands over the photo, src/season/photos.js, so a splat under it would not show). */
const figureOf = (file) => {
  if (REEL[file]) return REEL[file];
  const hat = PHOTOS[file]?.find((it) => it.kind === 'hat');
  if (!hat) return null;
  const { x, y, w } = hat;
  return [[x - 0.03 * w, y + 0.28 * w, 0.42 * w, 0.4 * w], [x, y + 1.45 * w, 0.95 * w, 0.75 * w]];
};
const onFigure = (fig, x, y) => !!fig?.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);

// ---- the splats kept: { y: the year, p: { file: [[x, y, r, turn, seed], ...] } }
const year = new Date().getFullYear();
const load = () => {
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.y === year && o.p) return o; } catch { /* none, or unreadable */ }
  return { y: year, p: {} };
};
const save = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private window: they last this visit */ } };

/** A splat's drawing, from its seed: a lumpy pat of snow pushed out in a few short splashes where it hit,
 * crumbs and clumps thrown round it, grainy, lit from the top left and shaded at its lower right. */
const splatSvg = (seed) => {
  let s = (seed % 2147483646) + 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const f = (v) => v.toFixed(1);
  const TAU = Math.PI * 2;
  // the outline: a bumpy round, pushed out where the splashes go
  const lobes = Array.from({ length: 4 + Math.floor(rnd() * 3) }, () => [rnd() * TAU, 5 + rnd() * 8, 0.3 + rnd() * 0.26]);
  const path = (k, dx = 0, dy = 0) => {
    const n = 44, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      let r = 22 + Math.sin(a * 5 + seed) * 1.6 + Math.sin(a * 9 + seed * 0.7) * 1.1;
      for (const [la, len, w] of lobes) { const d = ((a - la + 3 * Math.PI) % TAU) - Math.PI; r += len * Math.exp(-((d / w) ** 2)); }
      pts.push([50 + dx + Math.cos(a) * r * k, 50 + dy + Math.sin(a) * r * k * 0.92]);
    }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let d = `M${mid(pts[n - 1], pts[0]).map(f).join(' ')}`;
    for (let i = 0; i < n; i++) d += `Q${pts[i].map(f).join(' ')} ${mid(pts[i], pts[(i + 1) % n]).map(f).join(' ')}`;
    return d + 'Z';
  };
  const blob = path(1);
  // clumps beyond the splashes and between them, a few crumbs further out
  let bits = '';
  for (const [la, len] of lobes) {
    const r = 22 + len + 5 + rnd() * 5, a = la + (rnd() - 0.5) * 0.3;
    bits += `<ellipse cx="${f(50 + Math.cos(a) * r)}" cy="${f(50 + Math.sin(a) * r * 0.92)}" rx="${f(2.6 + rnd() * 2.6)}" ry="${f(2 + rnd() * 1.8)}" transform="rotate(${f((a * 180) / Math.PI)} ${f(50 + Math.cos(a) * r)} ${f(50 + Math.sin(a) * r * 0.92)})"/>`;
  }
  for (let i = 0; i < 6; i++) { const a = rnd() * TAU, r = 31 + rnd() * 14; bits += `<circle cx="${f(50 + Math.cos(a) * r)}" cy="${f(50 + Math.sin(a) * r * 0.92)}" r="${f(0.9 + rnd() * 1.7)}"/>`; }
  let grain = '';
  for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = 4 + rnd() * 16; grain += `<circle cx="${f(50 + Math.cos(a) * r)}" cy="${f(50 + Math.sin(a) * r)}" r="${f(0.8 + rnd() * 1.8)}"/>`; }
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">`
    + `<g fill="rgba(70,85,115,.32)" transform="translate(1.4 2.2)"><path d="${blob}"/>${bits}</g>`
    + `<g fill="#dfe8f3"><path d="${blob}"/>${bits}</g>`
    + `<path d="${path(0.9, -1.8, -2.2)}" fill="#fbfdff"/>`
    + `<g fill="rgba(160,182,212,.42)">${grain}</g>`
    + `<path d="${path(0.42, -6, -7)}" fill="#fff" opacity=".95"/><circle cx="38" cy="36" r="2.6" fill="#fff"/>`
    + '</svg>';
};

/** Where a picture's natural pixels are in its box (object-fit cover or contain, object-position). */
const fitOf = (img) => {
  const nw = img.naturalWidth || +img.getAttribute('width'), nh = img.naturalHeight || +img.getAttribute('height');
  const bw = img.offsetWidth, bh = img.offsetHeight;
  if (!nw || !nh || !bw || !bh) return null;
  const cs = getComputedStyle(img);
  const s = cs.objectFit === 'contain' ? Math.min(bw / nw, bh / nh) : Math.max(bw / nw, bh / nh);
  const [px, py] = (cs.objectPosition || '50% 50%').split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
  return { nw, nh, bw, bh, s, ox: (bw - nw * s) * px, oy: (bh - nh * s) * py };
};

const GNOME = `<svg viewBox="0 0 84 112" aria-hidden="true" focusable="false">
  <ellipse cx="41" cy="108" rx="31" ry="4" fill="rgba(0,0,0,.28)"/>
  <ellipse cx="30" cy="104" rx="10" ry="5" fill="#4a2c18"/><ellipse cx="52" cy="104" rx="10" ry="5" fill="#4a2c18"/>
  <path d="M18 102C16 84 20 66 40 62C60 66 64 84 62 102Z" fill="#2b4c8c"/>
  <path d="M24 98C24 86 27 74 34 66" stroke="rgba(255,255,255,.14)" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="18" y="84" width="44" height="6" fill="#5b3620"/><rect x="36" y="83" width="8" height="8" rx="1.5" fill="none" stroke="#e9c46a" stroke-width="2"/>
  <path d="M22 70C14 76 12 86 16 92" stroke="#24407a" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="16" cy="93" r="4.5" fill="#f2c4a6"/>
  <path d="M23 46C21 63 28 80 40 87C52 80 59 63 57 46C50 53 30 53 23 46Z" fill="#f7f3ee"/>
  <path d="M31 61C33 70 36 77 40 81M49 61C47 70 44 77 40 81M40 58V80" stroke="#ddd5cc" stroke-width="1.4" fill="none"/>
  <circle cx="40" cy="44" r="12" fill="#f2c4a6"/>
  <circle cx="34.5" cy="42.5" r="1.9" fill="#2a1a12"/><circle cx="45.5" cy="42.5" r="1.9" fill="#2a1a12"/>
  <circle cx="35" cy="41.8" r=".6" fill="#fff"/><circle cx="46" cy="41.8" r=".6" fill="#fff"/>
  <path d="M29 51C33 48 37 50 40 52C43 50 47 48 51 51C47 55 43 55 40 53C37 55 33 55 29 51Z" fill="#fff"/>
  <circle cx="40" cy="48" r="5" fill="#e98b7a"/><circle cx="38.5" cy="46.5" r="1.4" fill="#fff" opacity=".6"/>
  <path d="M21 40C24 24 34 8 52 2C46 14 54 26 59 40Z" fill="#c8102e"/>
  <path d="M29 34C31 24 37 15 46 9" stroke="rgba(255,255,255,.22)" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M42 8C46 5 52 2 52 2C50 7 50 10 51 13C47 13 43 11 42 8Z" fill="#fff"/>
  <path d="M19 41Q40 47 61 41L60 37Q40 43 20 37Z" fill="#9a0c22"/>
  <path d="M58 70C66 74 68 82 68 88" stroke="#24407a" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M68 104V80M68 80L60 64M68 80L76 64" stroke="#7a4a24" stroke-width="4.5" stroke-linecap="round" fill="none"/>
  <circle cx="68" cy="89" r="4.5" fill="#f2c4a6"/>
  <g class="xmas-gnome__band"><path d="M60 64Q68 73 76 64" stroke="#3a2a22" stroke-width="1.6" fill="none"/><circle cx="68" cy="69" r="5.2" fill="#fbfdff"/><circle cx="66.6" cy="67.6" r="1.6" fill="#fff"/></g>
</svg>`;

/**
 * @param {{ reduced: boolean, lite: boolean, phone: boolean, pointer: { add: Function }, line: HTMLElement|null }} o
 *   line: where he sits on top of the film (team.js), or none
 * @returns {() => void}
 */
export function setupGnome({ reduced, lite, phone, pointer, line }) {
  // (every grid of people: the Core team's one; the writers' page has one for each issue, and a copy of
  // the first for its opening)
  const grids = [...document.querySelectorAll('.team-grid')];
  if (!grids.length) return () => {};
  const store = load();
  const cleanups = [];

  // ---- the splats on the pictures
  const splats = setupSplats(store);
  const dressAll = splats.dressAll;
  cleanups.push(splats.dispose);

  // ---- the gnome
  const gnome = document.createElement('button');
  gnome.type = 'button';
  gnome.className = 'xmas-gnome is-away';
  gnome.setAttribute('aria-label', 'A garden gnome with a slingshot: pull back on him and let go to throw a snowball at someone, or press Enter to throw at someone on the screen');
  const HELLO = 'Throw a snowball at someone!';
  gnome.innerHTML = `${GNOME}<span class="xmas-gnome__say">${HELLO}</span>`;
  document.body.append(gnome);
  const say = gnome.querySelector('.xmas-gnome__say');
  cleanups.push(() => gnome.remove());
  // (his line is always showing, the owner's call, 11 Dec: what he says to a throw shows for a while,
  // then he is back to it)
  let sayTimer = 0;
  const speak = (text, ms = 2200) => {
    clearTimeout(sayTimer);
    say.textContent = text;
    if (text !== HELLO) sayTimer = setTimeout(() => { say.textContent = HELLO; }, ms);
  };

  // where he is: in the corner of the screen from the grid on, until the film's snow comes up to his feet;
  // then he stands in it and goes up with it, as the publication's banner goes with the footer once it
  // reaches it (the owner's call, 11 Dec: he had jumped across onto the film, and before that stood in
  // front of it as it came up past him). Away above the grid.
  let mode = '', aiming = false, wanted = 'away', onReel = false, onGrid = false;
  const setMode = (m) => {
    wanted = m;
    if (aiming || m === mode) return;
    mode = m;
    if (m !== 'away') speak(HELLO, 5000);
    gnome.classList.toggle('is-away', m === 'away');
    duckSoon();
  };
  const pick = () => setMode(onReel || onGrid ? 'here' : 'away');
  const gridsOn = new Set();
  const ioGrid = new IntersectionObserver((entries) => {
    for (const en of entries) gridsOn[en.isIntersecting ? 'add' : 'delete'](en.target);
    onGrid = gridsOn.size > 0;
    pick();
  }, { rootMargin: '-30% 0px -30% 0px' });
  grids.forEach((g) => ioGrid.observe(g));
  const win = line?.parentElement?.querySelector('.reel__window');
  const ioReel = win ? new IntersectionObserver(([en]) => { onReel = en.isIntersecting; pick(); }) : null;
  if (win) ioReel.observe(win);
  // the ride, left to the browser as it scrolls (the owner's catch, 11 Dec: moved by the page's script he
  // came a frame or more behind the scroll, and with the film held in place while it runs across, he went
  // on up past it): on the Core team's page he stands in a tall rail whose foot is the film's snow line,
  // held to the foot of the screen (sticky) until the line comes up to his feet, then standing in its
  // snow, held with the film and going on up with it. The rail reaches up past the grid.
  let rail = null, ro = null;
  if (line) {
    rail = document.createElement('div');
    rail.className = 'xmas-gnome-rail';
    line.append(rail);
    rail.append(gnome);
    const grid0 = grids[0], reel = line.closest('.reel') ?? line.parentElement;
    const measure = () => { rail.style.height = `${Math.max(0, reel.getBoundingClientRect().top - grid0.getBoundingClientRect().top) + innerHeight * 2}px`; };
    measure();
    ro = new ResizeObserver(measure);
    ro.observe(document.body);
  }
  // (where he would stand over a name in the grid, as on a phone's narrow screen, where he stands over its
  // left column: he ducks down out of sight but for the tip of his hat, his line gone, until the page is
  // scrolled to where he hides none, or he is reached by the keyboard; the owner's call, 11 Dec. Looked
  // at once the scrolling stops, not as it goes)
  const names = [...document.querySelectorAll('.team-grid .member__name, .team-grid .member__role')];
  let ducked = false, duckTimer = 0;
  const duck = () => {
    let over = false;
    if (mode === 'here' && !aiming && !flight && document.activeElement !== gnome) {
      // (his box stays where he stands as he ducks, only his drawing and his line go down; his line by its
      // own box in his, not as drawn, shrunk away while he is ducked)
      const g = gnome.getBoundingClientRect(), sl = g.left + say.offsetLeft, st = g.top + say.offsetTop;
      const boxes = [[g.left, g.top, g.right, g.bottom], [sl, st, sl + say.offsetWidth, st + say.offsetHeight]];
      for (const el of names) {
        const r = el.getBoundingClientRect();
        if (r.bottom < st || r.top > innerHeight) continue;
        if (boxes.some(([l, t, rr, b]) => r.left < rr && r.right > l && r.top < b && r.bottom > t)) { over = true; break; }
      }
    }
    if (over !== ducked) { ducked = over; gnome.classList.toggle('is-ducked', over); }
  };
  function duckSoon() { clearTimeout(duckTimer); duckTimer = setTimeout(duck, 160); }
  // (taken hold of, or throwing, he is up at once, for his slingshot to be where it is drawn)
  const rise = () => {
    if (!ducked) return;
    ducked = false;
    const drawn = [gnome.querySelector('svg'), say];
    for (const el of drawn) el.style.transition = 'none';
    gnome.classList.remove('is-ducked');
    requestAnimationFrame(() => { for (const el of drawn) el.style.transition = ''; });
  };
  addEventListener('scroll', duckSoon, { passive: true });
  gnome.addEventListener('focus', rise);
  gnome.addEventListener('blur', duckSoon);
  const onResize = () => { if (canvas.width) sizeCanvas(); duckSoon(); };
  addEventListener('resize', onResize);
  cleanups.push(() => { ioGrid.disconnect(); ioReel?.disconnect(); ro?.disconnect(); rail?.remove(); removeEventListener('resize', onResize); removeEventListener('scroll', duckSoon); clearTimeout(sayTimer); clearTimeout(duckTimer); });

  // ---- the throw: a canvas over the page while aiming, flying or bursting
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-throw';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 0;
  canvas.height = 0;
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, lite ? 1 : 1.5);
  // (the size of the screen only while something is drawn on it: none the rest of the time)
  let CW = 0, CH = 0;
  const sizeCanvas = () => { CW = canvas.clientWidth; CH = canvas.clientHeight; canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr); };
  const wake = () => { if (!canvas.width) sizeCanvas(); };
  cleanups.push(() => canvas.remove());
  const PULL = phone ? 84 : 120; // px, the furthest he can be pulled
  const BALL = phone ? 7 : 9;
  let aim = null; // { ax, ay, px, py }: the fork's middle, the pouch
  let flight = null; // { ax, ay, vx, vy, t, lx, ly }
  const bits = []; // crumbs of a burst
  let raf = 0, last = 0;

  const forkAt = () => {
    const r = gnome.querySelector('svg').getBoundingClientRect(), k = r.width / 84;
    return FORK.map(([x, y]) => [r.left + x * k, r.top + y * k]);
  };
  const reach = () => Math.hypot(innerWidth, innerHeight) * 0.85;
  const landing = (ax, ay, px, py) => {
    const dx = ax - px, dy = ay - py, d = Math.hypot(dx, dy) || 1, k = reach() / PULL;
    return [ax + dx * k, ay + dy * k, d];
  };
  const velocity = (ax, ay, lx, ly) => [(lx - ax) / T, (ly - ay - 0.5 * G * T * T) / T];

  const ball = (x, y, r) => {
    g.beginPath();
    g.arc(x, y + r * 0.5, r, 0, Math.PI * 2);
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.fill();
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.7, '#eef3f9');
    gr.addColorStop(1, '#c9d4e2');
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = gr;
    g.fill();
  };
  const draw = (now) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, CW, CH);
    if (aim) {
      const [[lx0, ly0], [rx0, ry0]] = aim.fork;
      const [lx, ly, d] = landing(aim.ax, aim.ay, aim.px, aim.py);
      if (d > 14) {
        // the arc, dotted, and where it comes down
        const [vx, vy] = velocity(aim.ax, aim.ay, lx, ly);
        g.fillStyle = '#fff';
        g.strokeStyle = 'rgba(40,20,30,.55)';
        g.lineWidth = 1.2;
        for (let i = 1; i < 30; i++) {
          const t = (i / 30) * T;
          g.beginPath();
          g.arc(aim.ax + vx * t, aim.ay + vy * t + 0.5 * G * t * t, 4.4 - (i / 30) * 2, 0, Math.PI * 2);
          g.fill();
          g.stroke();
        }
        g.strokeStyle = 'rgba(40,20,30,.5)';
        g.lineWidth = 4;
        g.beginPath(); g.arc(lx, ly, 13, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,.9)';
        g.lineWidth = 2;
        g.beginPath(); g.arc(lx, ly, 13, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(lx - 19, ly); g.lineTo(lx - 7, ly); g.moveTo(lx + 7, ly); g.lineTo(lx + 19, ly); g.moveTo(lx, ly - 19); g.lineTo(lx, ly - 7); g.moveTo(lx, ly + 7); g.lineTo(lx, ly + 19); g.stroke();
      }
      // the band, pulled back to the pouch, and the snowball in it
      g.strokeStyle = '#3a2a22';
      g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(lx0, ly0); g.lineTo(aim.px, aim.py); g.lineTo(rx0, ry0); g.stroke();
      ball(aim.px, aim.py, BALL);
    }
    if (flight) {
      flight.t += reduced ? T : dt;
      const t = Math.min(T, flight.t);
      const x = flight.ax + flight.vx * t, y = flight.ay + flight.vy * t + 0.5 * G * t * t;
      if (flight.t >= T) { const f = flight; flight = null; land(f.lx, f.ly); duckSoon(); }
      else ball(x, y, BALL * (1 - 0.4 * (t / T)));
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt;
      if (b.life <= 0) { bits.splice(i, 1); continue; }
      b.vy += G * 0.5 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      g.globalAlpha = Math.min(1, b.life * 2);
      g.fillStyle = '#fbfdff';
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    if (aim || flight || bits.length) raf = requestAnimationFrame(draw);
    else { last = 0; canvas.width = 0; canvas.height = 0; }
  };
  const kick = () => { wake(); raf ||= requestAnimationFrame(draw); };
  const burst = (x, y, stuck) => {
    if (reduced) return;
    const n = lite ? 8 : 16;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = (stuck ? 60 : 120) + Math.random() * 160;
      bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (stuck ? 40 : 120), r: 1.2 + Math.random() * (stuck ? 2 : 3), life: 0.45 + Math.random() * 0.4 });
    }
    kick();
  };
  cleanups.push(() => cancelAnimationFrame(raf));

  // where it comes down: a picture of a person (it stays), a picture's background or the page (it bursts)
  const land = (x, y) => {
    const host = document.elementsFromPoint(x, y).map((el) => el.closest?.('.member__photo, .reel__frame, .spotlight__photo')).find(Boolean);
    const img = host?.querySelector('img');
    if (img && img.complete) {
      const f = fitOf(img), r = img.getBoundingClientRect();
      if (f && r.width) {
        const nx = ((x - r.left) * (f.bw / r.width) - f.ox) / f.s, ny = ((y - r.top) * (f.bh / r.height) - f.oy) / f.s;
        const file = fileOf(img);
        if (onFigure(figureOf(file), nx, ny)) {
          const list = (store.p[file] ??= []);
          list.push([Math.round(nx), Math.round(ny), Math.round(f.nw * (file in REEL ? 0.07 : 0.12) * (0.85 + Math.random() * 0.3)), Math.round(Math.random() * 360), (Math.random() * 1e9) | 0]);
          while (list.length > MAX) list.shift();
          save(store);
          dressAll(file);
          burst(x, y, true);
          speak(['Got them!', 'Right on!', 'Splat!', 'Bullseye!'][(Math.random() * 4) | 0]);
          return;
        }
      }
    }
    burst(x, y, false);
    speak(img ? 'Missed them! Again?' : 'Missed! Try again?');
  };
  const throwTo = (lx, ly) => {
    rise();
    const [[lx0, ly0], [rx0, ry0]] = forkAt();
    const ax = (lx0 + rx0) / 2, ay = (ly0 + ry0) / 2;
    const [vx, vy] = velocity(ax, ay, lx, ly);
    flight = { ax, ay, vx, vy, t: 0, lx, ly };
    kick();
  };

  // taking hold of him (the Christmas pointer router, ahead of the snow: src/season/christmas.js)
  pointer.add({
    hit(x, y) {
      if (mode === 'away' || flight) return null;
      const r = gnome.querySelector('svg').getBoundingClientRect(); // (where he is drawn: ducked, the tip of his hat)
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
      return {
        down() {
          rise();
          const fork = forkAt(), [[lx0, ly0], [rx0, ry0]] = fork;
          aiming = true;
          aim = { fork, ax: (lx0 + rx0) / 2, ay: (ly0 + ry0) / 2, px: (lx0 + rx0) / 2, py: (ly0 + ry0) / 2 + 5 };
          gnome.classList.add('is-aiming');
          kick();
        },
        move(nx, ny) {
          if (!aim) return;
          let dx = nx - aim.ax, dy = ny - aim.ay;
          const d = Math.hypot(dx, dy);
          if (d > PULL) { dx *= PULL / d; dy *= PULL / d; }
          aim.px = aim.ax + dx;
          aim.py = aim.ay + dy;
          kick();
        },
        up() {
          const a = aim;
          aim = null;
          aiming = false;
          gnome.classList.remove('is-aiming');
          duckSoon();
          if (a) {
            const [lx, ly, d] = landing(a.ax, a.ay, a.px, a.py);
            if (d > 14) throwTo(lx, ly);
            else speak('Pull me back, then let go!', 2200);
          }
          kick();
          if (wanted !== mode) setMode(wanted);
        },
      };
    },
  });

  // the keyboard: at someone on the screen (one of the people in the pictures there, whose middle shows)
  const onKey = (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || flight) return;
    e.preventDefault();
    const spots = [];
    for (const img of document.querySelectorAll('.reel__frame img, .team-grid .member__photo img')) {
      const fig = figureOf(fileOf(img)), f = fig && fitOf(img);
      if (!f) continue;
      const r = img.getBoundingClientRect(), host = img.closest('.member__photo, .reel__frame');
      if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      for (const [cx, cy] of fig) {
        const x = r.left + (f.ox + cx * f.s) * (r.width / f.bw), y = r.top + (f.oy + cy * f.s) * (r.height / f.bh);
        if (x < 8 || x > innerWidth - 8 || y < 70 || y > innerHeight - 8) continue;
        if (document.elementsFromPoint(x, y).some((el) => host.contains(el))) spots.push([x, y]);
      }
    }
    if (!spots.length) { speak('Nobody in sight!'); return; }
    throwTo(...spots[(Math.random() * spots.length) | 0]);
  };
  gnome.addEventListener('keydown', onKey);
  cleanups.push(() => gnome.removeEventListener('keydown', onKey));

  return () => { while (cleanups.length) cleanups.pop()(); };
}

/**
 * The snowballs' splats on people's photos, wherever a photo of them is shown: the Core team's page and
 * the writers' (with the gnome, setupGnome), a writer's own page and its panel (christmas.js; the owner's
 * catch, 11 Dec: they had been drawn only where the gnome was).
 * @returns {{ dressAll: (file?: string) => void, dispose: () => void }}
 */
export function setupSplats(store = load()) {
  const layers = new Map(); // img -> { layer, place }
  // the copy of a photo that flies into the panel (src/site/people.js) wears nothing laid over it, which
  // could not keep up with it: it flies as a picture with its hat drawn in (the copies made by
  // tools/season/bake-hats.mjs) and its splats painted in, made here and kept (the owner's call, 11 Dec)
  const frozen = new Map(); // file and its splats -> the picture's address
  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const bakedOf = (src) => {
    // (a headshot whose overlays are all hats: those are the ones baked; one that is not there, the
    // picture as it is, frozenOf)
    const file = photoName(src);
    return PHOTOS[file]?.length && PHOTOS[file].every((it) => it.kind === 'hat') ? new URL(`xmas/team/${file}`, document.baseURI).href : null;
  };
  const frozenOf = async (src) => {
    const file = photoName(src), list = store.p[file] ?? [], baked = bakedOf(src);
    if (!baked && !list.length) return null;
    const key = `${file} ${JSON.stringify(list)}`;
    if (frozen.has(key)) return frozen.get(key);
    const made = (async () => {
      const pic = await loadImg(baked ?? src).catch((err) => (baked ? loadImg(src) : Promise.reject(err)));
      if (!list.length) return pic.src;
      const c = document.createElement('canvas');
      c.width = pic.naturalWidth; c.height = pic.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(pic, 0, 0);
      const marks = await Promise.all(list.map(([, , , , seed]) => loadImg(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(splatSvg(seed).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" '))}`)));
      g.shadowColor = 'rgba(40,50,70,.35)'; g.shadowBlur = 3; g.shadowOffsetY = 2;
      list.forEach(([x, y, r, turn], i) => { g.save(); g.translate(x, y); g.rotate((turn * Math.PI) / 180); g.drawImage(marks[i], -r, -r, 2 * r, 2 * r); g.restore(); });
      const blob = await new Promise((res) => c.toBlob(res, 'image/webp', 0.9));
      return blob ? URL.createObjectURL(blob) : null;
    })().catch(() => null);
    frozen.set(key, made);
    return made;
  };
  const freeze = (img) => { const from = img.currentSrc || img.src; frozenOf(from).then((u) => { if (u && img.isConnected && (img.currentSrc || img.src) === from) img.src = u; }); };
  // (made ahead, as a card is pointed at or reached by the keyboard, so it is there when the copy sets off)
  const warm = (e) => { const im = e.target.closest?.('.member__card, .writer-head__photo')?.querySelector('img'); if (im) frozenOf(im.currentSrc || im.src); };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('focusin', warm);
  const dress = (img) => {
    if (img.classList.contains('spotlight__flyer')) { freeze(img); return; }
    const list = store.p[fileOf(img)];
    let entry = layers.get(img);
    if (!list?.length && !entry) return;
    if (!entry) {
      const layer = document.createElement('span');
      layer.className = 'xmas-splats';
      layer.setAttribute('aria-hidden', 'true');
      img.after(layer);
      const inReel = !!img.closest('.reel__frame');
      const place = () => {
        const f = fitOf(img);
        if (!f) return;
        if (!inReel) Object.assign(layer.style, { left: `${img.offsetLeft}px`, top: `${img.offsetTop}px`, width: `${f.bw}px`, height: `${f.bh}px` });
        for (const el of layer.children) {
          const [x, y, r] = el._at;
          Object.assign(el.style, { left: `${f.ox + (x - r) * f.s}px`, top: `${f.oy + (y - r) * f.s}px`, width: `${2 * r * f.s}px`, height: `${2 * r * f.s}px` });
        }
      };
      const ro = new ResizeObserver(place);
      ro.observe(img);
      if (!img.complete) img.addEventListener('load', place, { once: true });
      entry = { layer, place, ro };
      layers.set(img, entry);
    }
    const have = entry.layer.children.length;
    (list ?? []).slice(have).forEach(([x, y, r, turn, seed]) => {
      const el = document.createElement('span');
      el.className = 'xmas-splat';
      el.innerHTML = splatSvg(seed);
      el.style.transform = `rotate(${turn}deg)`;
      el._at = [x, y, r];
      entry.layer.append(el);
    });
    // (the oldest let go when there were too many)
    while (entry.layer.children.length > (list?.length ?? 0)) entry.layer.firstElementChild.remove();
    [...entry.layer.children].forEach((el, i) => { const [x, y, r] = list[i]; el._at = [x, y, r]; });
    entry.place();
  };
  const dressAll = (file) => document.querySelectorAll('img').forEach((img) => { if (!file || fileOf(img) === file) dress(img); });
  dressAll();
  // (the panel's photo, put in when someone is chosen)
  const mo = new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'IMG') dress(n); else n.querySelectorAll?.('img').forEach(dress);
    }
    for (const [img, e] of layers) if (!img.isConnected) { e.ro.disconnect(); e.layer.remove(); layers.delete(img); }
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return {
    dressAll,
    dispose: () => {
      mo.disconnect();
      document.removeEventListener('pointerover', warm);
      document.removeEventListener('focusin', warm);
      for (const [, e] of layers) { e.ro.disconnect(); e.layer.remove(); }
      layers.clear();
      for (const m of frozen.values()) m.then((u) => { if (u?.startsWith('blob:')) URL.revokeObjectURL(u); });
    },
  };
}
