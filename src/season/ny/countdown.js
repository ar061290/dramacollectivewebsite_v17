// New Year (src/season/newyear.js): the countdown to midnight, and the show at midnight (the owner's calls,
// 13 Dec 2026).
// The countdown ("19 days to New Year") is a little marquee sign hanging on two chains from the middle of the top bar's foot (the bar
// itself has no room to spare at a laptop's widths), going and coming with the bar. It counts in days; with
// one day left, in hours; in the last hour, minutes; in the last minute, seconds; in the last second,
// milliseconds. The number is rounded up, so "2 days" turns straight into "24 hours", never "1 day".
// Pressed, the sign opens into the whole countdown: days, hours, minutes, seconds and milliseconds, all
// running (the owner's call, 13 Dec); pressed again (or Escape, or a press elsewhere), it folds back. Only
// while it is open does anything run every frame.
// At midnight, by the visitor's own clock: the show. The page dims, the year comes up huge in gold, and for
// half a minute rockets go up all over the screen, with confetti. On 1 January a visitor who was not there at
// midnight gets it once, on their first page that day. With reduced motion: the year alone, no fireworks.
// In the last minute, the ball drop (as in Times Square, the owner's call, 13 Dec): a steel pole hangs from
// under the sign, and a glittering ball (the disco's mirror ball, drawn once) slides down it, at the foot as
// midnight strikes, where it flashes out as the show begins. Only its place changes from frame to frame.
// The last ten seconds are heard too, by a visitor with the music on (the owner's call, 13 Dec): ten ticks
// and the crowd's cheer (public/ny/audio/countdown-cheer.mp3), fetched in the last 40 seconds and started so
// that its big hit, 10 seconds in, lands on midnight; the music steps back while it plays (src/ui/music.js).
// ?nynow=2026-12-31T23:59:50 sets the clock (to see the last seconds and the show); ?nyshow plays the show.
import { drawBall } from './disco.js';

const DAY = 864e5, HOUR = 36e5, MIN = 6e4, SEC = 1e3;
const CHEER = new URL('ny/audio/countdown-cheer.mp3', document.baseURI).href;
const CHEER_HIT = 10000; // ms into the cheer: its big hit
const CHEER_LONG = 18000; // ms: the whole of it
const CHEER_FETCH = 40000; // ms before midnight: fetched from then on
const SHOW_MS = 30000;
const DROP_MS = 60000; // the ball drop: the last minute

/** @returns {() => void} */
export function setupCountdown({ reduced, lite, phone, fx }) {
  const bar = document.querySelector('[data-topbar]');
  const q = new URLSearchParams(location.search);
  const set = q.get('nynow') ? Date.parse(q.get('nynow')) : NaN;
  const skew = Number.isFinite(set) ? set - Date.now() : 0;
  const now = () => Date.now() + skew;
  const today = new Date(now());
  // midnight into the coming year (on 1 January itself, the one just gone)
  const year = today.getMonth() === 0 ? today.getFullYear() : today.getFullYear() + 1;
  const midnight = new Date(year, 0, 1).getTime();

  let sign = null, board = null, num = null, unit = null, cells = [];
  const PARTS = [['days', 0], ['hours', 2], ['min', 2], ['sec', 2], ['ms', 3]]; // (label, digits shown)
  if (bar) {
    sign = document.createElement('div');
    sign.className = 'ny-count';
    sign.setAttribute('role', 'timer');
    const cellsHtml = PARTS.map(([label], i) => `${i ? `<span class="ny-count__sep">${i === 4 ? '.' : ':'}</span>` : ''}<span class="ny-count__cell${i === 4 ? ' ny-count__cell--ms' : ''}"><b></b><i>${label}</i></span>`).join('');
    sign.innerHTML = `<span class="ny-count__chains" aria-hidden="true"></span><button type="button" class="ny-count__board" aria-expanded="false"><span class="ny-count__short"><span class="ny-count__num"></span><span class="ny-count__unit"></span></span><span class="ny-count__full" aria-hidden="true"><span class="ny-count__cells">${cellsHtml}</span><span class="ny-count__to">to New Year</span></span></button>`;
    board = sign.querySelector('.ny-count__board');
    num = sign.querySelector('.ny-count__num');
    unit = sign.querySelector('.ny-count__unit');
    cells = [...sign.querySelectorAll('.ny-count__cell b')];
    bar.append(sign);
  }

  let timer = 0, raf = 0, shown = false, gone = false;
  const say = (n, u) => {
    if (!sign) return;
    num.textContent = n;
    unit.textContent = u;
    sign.setAttribute('aria-label', n ? `${n} ${u}` : u);
    board.setAttribute('aria-label', `${n ? `${n} ${u}` : u}${n ? '. Show the full countdown' : ''}`);
  };

  // ---- the whole countdown, while the sign is open ----
  let open = false, fullRaf = 0;
  const shownNow = ['', '', '', '', ''];
  const full = () => {
    fullRaf = 0;
    if (!open || gone) return;
    const left = midnight - now();
    if (left <= 0) { fold(); return; }
    const v = [Math.floor(left / DAY), Math.floor(left % DAY / HOUR), Math.floor(left % HOUR / MIN), Math.floor(left % MIN / SEC), Math.floor(left % SEC)];
    for (let i = 0; i < 5; i++) {
      const t = String(v[i]).padStart(PARTS[i][1], '0');
      if (t !== shownNow[i]) { cells[i].textContent = t; shownNow[i] = t; }
    }
    fullRaf = requestAnimationFrame(full);
  };
  const unfold = () => {
    if (open || midnight - now() <= 0) return;
    open = true;
    sign.classList.add('is-open');
    board.setAttribute('aria-expanded', 'true');
    full();
  };
  const fold = () => {
    if (!open) return;
    open = false;
    cancelAnimationFrame(fullRaf); fullRaf = 0;
    sign.classList.remove('is-open');
    board.setAttribute('aria-expanded', 'false');
  };
  const onPress = () => (open ? fold() : unfold());
  const onAway = (e) => { if (open && !sign.contains(e.target)) fold(); };
  const onKey = (e) => { if (open && e.key === 'Escape') fold(); };
  if (board) {
    board.addEventListener('click', onPress);
    document.addEventListener('pointerdown', onAway, true);
    document.addEventListener('keydown', onKey);
  }
  const tick = () => {
    timer = 0; raf = 0;
    if (gone) return;
    const left = midnight - now();
    if (left <= 0) {
      endDrop();
      say('', `Happy ${year}!`);
      sign?.classList.add('is-new');
      // (just now, while here: the show; later that day, once, on the first page)
      if (left > -SHOW_MS) show();
      else {
        let seen = null;
        try { seen = localStorage.getItem('dc-ny-show'); } catch { /* no storage: shown each time */ }
        if (seen !== String(year)) show();
      }
      return;
    }
    let n, u, step;
    if (left > DAY) { n = Math.ceil(left / DAY); u = 'days'; step = DAY; }
    else if (left > HOUR) { n = Math.ceil(left / HOUR); u = n === 1 ? 'hour' : 'hours'; step = HOUR; }
    else if (left > MIN) { n = Math.ceil(left / MIN); u = 'minutes'; step = MIN; }
    else if (left > SEC) { n = Math.ceil(left / SEC); u = 'seconds'; step = SEC; }
    else { n = Math.max(0, Math.round(left)); u = 'ms'; step = 0; }
    u = `${u} to New Year`; // (the owner's call, 13 Dec: "to New Year", not the year)
    say(String(n), u);
    sign?.classList.toggle('is-close', left <= MIN);
    if (left <= DROP_MS) runDrop();
    if (left <= CHEER_FETCH) cheer(left);
    // the next change: when the number goes down by one (the last second: every frame)
    if (step) timer = setTimeout(tick, (left - 1) % step + 1);
    else raf = requestAnimationFrame(tick);
  };
  // ---- the countdown heard: the cheer (see the top) ----
  let cheerEl = null, cheered = false;
  const musicOn = () => document.querySelector('[data-music-toggle]')?.getAttribute('aria-pressed') === 'true';
  const cheer = (left) => {
    if (cheered || document.hidden || !musicOn()) return;
    if (!cheerEl) { cheerEl = new Audio(CHEER); cheerEl.preload = 'auto'; cheerEl.volume = 0.85; }
    if (left > CHEER_HIT) return;
    cheered = true;
    const at = CHEER_HIT - left; // ms into it now (more than 0 for a page opened in the last ten seconds)
    if (at > CHEER_HIT - 500) return; // the hit too close to catch
    const el = cheerEl;
    try { el.currentTime = at / 1000; } catch { /* not loaded yet: from where it is asked */ }
    // starting takes a moment: lined up again, once, as soon as it is really playing
    el.addEventListener('playing', () => {
      const want = (CHEER_HIT - (midnight - now())) / 1000;
      if (Math.abs(el.currentTime - want) > 0.08) { try { el.currentTime = want; } catch { /* as it is */ } }
    }, { once: true });
    el.play().catch(() => { /* refused (nothing pressed on this page yet): the show goes on in silence */ });
    document.dispatchEvent(new CustomEvent('dc:music-duck', { detail: { ms: CHEER_LONG - at } }));
  };
  // ---- the ball drop ----
  let drop = null, dropRaf = 0;
  const makeDrop = () => {
    if (drop || reduced || !bar) return;
    const weak = lite || document.documentElement.classList.contains('tier-lite');
    const r = phone ? 36 : 50;
    const dpr = Math.min(devicePixelRatio || 1, weak ? 1 : 1.5);
    const frames = weak ? 16 : 28;
    const pic = drawBall(r, dpr, frames, weak ? 4 : 2.4, weak ? 14 : 20);
    pic.frame(0);
    const el = document.createElement('div');
    el.className = 'ny-drop-show';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<span class="ny-drop-show__pole"></span><span class="ny-drop-show__ball"><span class="ny-drop-show__glow"></span><span class="ny-drop-show__face"></span></span>';
    const ball = el.querySelector('.ny-drop-show__ball');
    ball.style.width = ball.style.height = `${2 * r}px`;
    pic.cv.className = 'ny-drop-show__strip';
    pic.cv.style.width = `${2 * r * frames}px`;
    pic.cv.style.height = `${2 * r}px`;
    el.querySelector('.ny-drop-show__face').append(pic.cv);
    // (read once: where the sign's foot is; the pole runs from there to two thirds of the way down)
    const top = Math.round(bar.getBoundingClientRect().bottom + (phone ? 46 : 54));
    const len = Math.max(120, Math.round(innerHeight * 0.66 - top - r));
    el.style.setProperty('--top', `${top}px`);
    el.style.setProperty('--pole', `${len + r}px`);
    document.body.append(el);
    drop = { el, ball, len, spin: null };
    // its turning frames, a few at a time, then it turns
    let drawn = 1;
    const more = () => {
      if (!drop || gone) return;
      const t0 = performance.now();
      while (drawn < frames && performance.now() - t0 < 5) pic.frame(drawn++);
      if (drawn < frames) { setTimeout(more, 24); return; }
      drop.spin = pic.cv.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-2 * r * frames}px)` }], { duration: frames * 70, iterations: Infinity, easing: `steps(${frames})` });
    };
    setTimeout(more, 24);
    requestAnimationFrame(() => el.classList.add('is-on'));
  };
  const placeDrop = () => {
    dropRaf = 0;
    if (!drop || gone) return;
    const left = midnight - now();
    const u = Math.min(1, Math.max(0, 1 - left / DROP_MS));
    drop.ball.style.transform = `translate3d(-50%, ${(u * drop.len).toFixed(1)}px, 0)`;
    if (left > 0) dropRaf = requestAnimationFrame(placeDrop);
    else endDrop();
  };
  const endDrop = () => {
    if (!drop || drop.ending) return;
    drop.ending = true;
    drop.el.classList.add('is-done');
    const d = drop;
    setTimeout(() => { d.spin?.cancel(); d.el.remove(); if (drop === d) drop = null; }, 1400);
  };
  const runDrop = () => {
    const left = midnight - now();
    if (reduced || left <= 0 || left > DROP_MS) return;
    makeDrop();
    if (!dropRaf) dropRaf = requestAnimationFrame(placeDrop);
  };

  // (a tab put away and brought back: its timers may have been held)
  const onVis = () => { if (!document.hidden) { clearTimeout(timer); cancelAnimationFrame(raf); tick(); if (open && !fullRaf) full(); } };
  document.addEventListener('visibilitychange', onVis);

  // ---- the show ----
  let overlay = null;
  const show = () => {
    if (shown) return;
    shown = true;
    try { localStorage.setItem('dc-ny-show', String(year)); } catch { /* fine */ }
    const root = document.documentElement;
    overlay = document.createElement('div');
    overlay.className = 'ny-show';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `<span class="ny-show__scrim"></span><span class="ny-show__year">${year}</span><span class="ny-show__words">Happy New Year</span>`;
    document.body.append(overlay);
    root.classList.add('is-ny-show');
    requestAnimationFrame(() => overlay.classList.add('is-on'));
    setTimeout(() => overlay?.classList.add('is-words-gone'), 9000);
    setTimeout(() => overlay?.classList.remove('is-on'), reduced ? 6000 : SHOW_MS - 1500);
    setTimeout(() => { overlay?.remove(); overlay = null; root.classList.remove('is-ny-show'); }, reduced ? 7000 : SHOW_MS);
    if (reduced || !fx) return;
    const W = () => innerWidth, H = () => innerHeight;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const up = (x, h) => fx.rocket(x, H() + 8, rnd(-0.9, 0.9), -Math.sqrt(2 * 0.12 * H() * h), { size: rnd(1, 1.45) });
    // at the stroke of it: a wall of bursts across the screen, and the cannons from both corners
    const first = lite ? 3 : phone ? 5 : 8;
    for (let i = 0; i < first; i++) setTimeout(() => fx.firework(W() * (0.08 + 0.84 * (i + rnd(0.2, 0.8)) / first), H() * rnd(0.15, 0.5), { size: rnd(1.1, 1.5) }), i * 90);
    fx.showConfetti();
    fx.showStreamers();
    fx.balloonDrop({ year });
    // then rockets, a few a second, for half a minute, and confetti again now and then
    const per = lite ? 1 : phone ? 2.2 : 3.4;
    const total = Math.round(per * (SHOW_MS - 4000) / 1000);
    for (let i = 0; i < total; i++) {
      const at = 700 + (i / total) * (SHOW_MS - 4000) + rnd(-200, 200);
      setTimeout(() => { if (!gone) up(W() * rnd(0.06, 0.94), rnd(0.5, 0.9)); }, at);
    }
    for (const at of [9000, 18000]) setTimeout(() => { if (!gone) { fx.showConfetti(); fx.showStreamers(); } }, at);
    setTimeout(() => { if (!gone) fx.balloonDrop({ year }); }, 12000);
  };

  if (q.has('nyshow')) setTimeout(show, 600);
  tick();
  return () => {
    gone = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    cancelAnimationFrame(fullRaf);
    cancelAnimationFrame(dropRaf);
    drop?.spin?.cancel();
    drop?.el.remove();
    cheerEl?.pause();
    cheerEl = null;
    document.removeEventListener('visibilitychange', onVis);
    document.removeEventListener('pointerdown', onAway, true);
    document.removeEventListener('keydown', onKey);
    sign?.remove();
    overlay?.remove();
    document.documentElement.classList.remove('is-ny-show');
  };
}
