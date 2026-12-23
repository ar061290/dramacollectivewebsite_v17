// The New Year (26 December to 1 January, by the visitor's date: data-season on <html>, set before the first
// paint by the head script, tools/pages/build.mjs; ?season=newyear previews it). Loaded only then, by the
// page's boot (src/site/boot.js, src/main.js). The owner's design, 13 Dec 2026:
//   no snow, snowmen, candy canes, trees or presents; the tinsel stays as it was, in its colours;
//   the lights stay, in warm white and gold (src/season/lights.js), and every bauble is a single bulb on
//     a wire of its own;
//   party glasses, "20" on one lens and "27" on the other, where the Santa hats were (src/season/photos.js,
//     src/scene/partyGlasses.js);
//   fireworks and confetti (src/season/ny/fx.js): over the screen as a page arrives through the curtain;
//     a small burst at the press of a button, half the time; a firework launcher and a confetti cannon at
//     the foot of every page (src/season/ny/launchers.js); a trail of gold glitter after the buttons that
//     fly from the top bar into a page; the production's lamps pour confetti that settles on their words;
//   the theme switch back, its earrings iced out (src/scene/earrings.js); a disco ball and its lights
//     (src/season/ny/disco.js), the music button's turntables (src/season/ny/turntable.js); on the
//     coming-soon pages a note written on the glass (src/season/ny/note.js).
// What can be taken hold of (the lights, the bulbs, the tinsel) is grabbed through one pointer router here,
// so a grab never also clicks what lies under it; on a phone the tilt moves them.
import { liteTier, phoneTier } from '../util/env.js';
import { onTilt } from './verlet.js';
import { setupTopLights, setupTickerBaubles, setupButtonBaubles } from './lights.js';
import { setupPile } from './pile.js';
import { setupCardLights } from './cardlights.js';
import { setupFlashPlays } from './flashplays.js';
import { makeFx } from './ny/fx.js';
import { setupLaunchers } from './ny/launchers.js';
import { setupCountdown } from './ny/countdown.js';
import { swapNyPhotos } from './nyGlasses.js';
import { setupDisco } from './ny/disco.js';
import { setupTurntable } from './ny/turntable.js';
import { logoGlassesGroup } from '../scene/logoGlasses.js';
import { hasGlasses, nyYear } from './nyYear.js';
import { setupAdvent } from './advent/popup.js';

// arriving through the curtain: it stays closed while the show goes off on it, then parts (src/site/boot.js
// and src/main.js wait on this, as they wait on Santa at Christmas)
let held = null;
export const curtainHeld = () => held;

/** @param {{ reduced: boolean, arrivedVeiled?: boolean }} ctx @returns {() => void} cleanup */
export function setupNewYear({ reduced, arrivedVeiled = false }) {
  const lite = liteTier(), phone = phoneTier();
  const cleanups = [];

  // the music's credit at the foot of the curtain: at the New Year the site's own party loop plays (src/ui/music.js)
  const credits = [...document.querySelectorAll('.credits')], creditWas = credits.map((p) => p.innerHTML);
  credits.forEach((p) => { p.textContent = 'Music: the New Year party loop, made for the site.'; });
  cleanups.push(() => credits.forEach((p, i) => { p.innerHTML = creditWas[i]; }));

  // ---- the pointer: handlers asked in turn (the highest first) for what is under it ----
  const handlers = [];
  let active = null, moved = false, sx = 0, sy = 0, blockTouch = false, swallow = false;
  let mx = 0, my = 0, movedAt = 0;
  const pointer = { add(h, priority = 0) { handlers.push({ h, priority }); handlers.sort((a, b) => b.priority - a.priority); } };
  const onDown = (e) => {
    if (e.button > 0 || active) return;
    // (a button, a field or a link of the top bar is its own: pressed, it is pressed)
    if (e.target.closest?.('button, input, select, textarea, label, summary, [role="button"], [data-topbar] a[href]')) return;
    for (const { h } of handlers) {
      const grab = h.hit(e.clientX, e.clientY, e);
      if (!grab) continue;
      active = grab;
      moved = false; sx = e.clientX; sy = e.clientY; movedAt = 0;
      grab.down();
      blockTouch = e.pointerType === 'touch';
      if (e.pointerType === 'mouse') e.preventDefault();
      document.documentElement.classList.add('is-xmas-grabbing');
      return;
    }
  };
  const onMove = (e) => {
    if (!active) return;
    if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 4) moved = true;
    active.move(e.clientX, e.clientY);
    mx = e.clientX; my = e.clientY; movedAt = performance.now();
  };
  const onUp = () => {
    if (!active) return;
    if (movedAt && performance.now() - movedAt > 80) active.move(mx, my);
    active.up();
    // (a grab that asks for it, a balloon popped, swallows the click even without a move)
    const sw = moved || active.swallow;
    active = null;
    blockTouch = false;
    if (sw) { swallow = true; setTimeout(() => { swallow = false; }, 0); }
    document.documentElement.classList.remove('is-xmas-grabbing');
  };
  const onTouchStart = (e) => { if (blockTouch) e.preventDefault(); };
  const onTouchMove = (e) => { if (active && blockTouch) e.preventDefault(); };
  const onSwallow = (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } };
  addEventListener('pointerdown', onDown, true);
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
  addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
  addEventListener('click', onSwallow, true);
  cleanups.push(() => {
    removeEventListener('pointerdown', onDown, true);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    removeEventListener('touchstart', onTouchStart, true);
    removeEventListener('touchmove', onTouchMove, true);
    removeEventListener('click', onSwallow, true);
  });
  const tilters = new Set();
  let tiltOff = null;
  const tilt = (fn) => { tilters.add(fn); if (!tiltOff && phone) tiltOff = onTilt((x, y) => tilters.forEach((f) => f(x, y))); return () => tilters.delete(fn); };
  cleanups.push(() => tiltOff?.());
  const kit = { reduced, lite, phone, pointer, tilt };
  const at = (p) => ({ add: (h) => pointer.add(h, p) });

  // ---- fireworks and confetti ----
  const fx = makeFx({ reduced, lite, phone });
  cleanups.push(fx.dispose);
  // the balloons can be popped and thrown (fx.hit): above everything else that can be taken hold of
  if (!reduced) pointer.add({ hit: (x, y) => fx.hit(x, y) }, 40);
  if (new URLSearchParams(location.search).has('debug')) { window.__fx = fx; cleanups.push(() => { delete window.__fx; }); }
  const year = nyYear();
  // the curtain's silver foil fringe (the photo booth's backdrop, the owner's call, 13 Dec) is drawn by CSS
  // on each half from the first paint (newyear.css); it shimmers and sways only while the curtain is in
  // view (the veil takes the pointer then: src/site/transition.js)
  const veil = document.querySelector('.veil');
  if (veil) {
    const live = () => { const on = !reduced && getComputedStyle(veil).pointerEvents !== 'none'; veil.classList.toggle('is-ny-shimmer', on); };
    const mo = new MutationObserver(live);
    mo.observe(veil, { attributes: true, attributeFilter: ['style', 'class'] });
    live();
    cleanups.push(() => { mo.disconnect(); veil.classList.remove('is-ny-shimmer'); });
  }
  // arriving through the curtain: a show over the whole screen on the curtain while it is still closed (the
  // canvas is over it): fireworks, confetti, streamers and a balloon drop with the year in foil, all at once
  // (the owner's call, 13 Dec); it parts once the shells have burst, the rest still falling over the page
  if (arrivedVeiled && !reduced) {
    fx.showFireworks({ quick: true });
    fx.showConfetti();
    fx.showStreamers();
    // the balloons and the year in foil: on two arrivals in five, at random, and never on the way into the
    // productions page (the owner's calls, 13 Dec)
    if (!document.body.classList.contains('page--production') && Math.random() < 0.4) fx.balloonDrop({ year });
    held = new Promise((r) => setTimeout(r, 1600));
  }
  // now and then, a balloon drop (every minute or so; less often on a weak device; not while the tab is away)
  if (!reduced) {
    let drops = 0;
    const next = () => { drops = setTimeout(() => { if (!document.hidden) fx.balloonDrop({ year }); next(); }, (lite ? 100 : 55) * 1000 * (0.8 + Math.random() * 0.5)); };
    next();
    cleanups.push(() => clearTimeout(drops));
  }
  // a coming-soon page (not the 404): the note written on a pane of glass over it, at once (src/season/ny/note.js)
  if (document.querySelector('.soon:not(.soon--notfound)')) {
    let gone = false, stop = null;
    import('./ny/note.js').then((m) => { if (!gone) stop = m.playNote({ reduced, lite }); }).catch((err) => console.warn('The note could not start.', err));
    cleanups.push(() => { gone = true; stop?.(); });
  }
  // a button pressed: half the time nothing, else a little confetti, a small firework or a few balloons let
  // go, as likely (the owner's call, 13 Dec: 50 / ⅙ / ⅙ / ⅙), where it was pressed
  const onPress = (e) => {
    const b = e.target.closest?.('button, a.btn, [role="button"], input[type="submit"], .icon-btn');
    if (!b || b.closest('.ny-launcher, .ny-count, .advent__door')) return;
    if (Math.random() < 0.5) return;
    let x = e.clientX, y = e.clientY;
    if (!x && !y) { const r = b.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    const pick = Math.random() * 3;
    if (pick < 1) fx.confetti(x, y, { count: 26, spread: 2.4, speed: 6.5 });
    else if (pick < 2) fx.firework(x, y, { size: 0.32 });
    else fx.releaseBalloons(x, y, 3);
  };
  document.addEventListener('click', onPress);
  cleanups.push(() => document.removeEventListener('click', onPress));
  // the buttons flying from the top bar into a page (src/site/flyin.js): gold glitter streaming after them
  const fliers = new Set();
  let flyRaf = 0;
  const trail = () => {
    flyRaf = 0;
    for (const c of fliers) {
      if (!c.isConnected) { fliers.delete(c); continue; }
      const r = c.getBoundingClientRect(), was = c._nyAt;
      c._nyAt = [r.left + r.width / 2, r.top + r.height / 2];
      if (!was) continue;
      const dx = c._nyAt[0] - was[0], dy = c._nyAt[1] - was[1], d = Math.hypot(dx, dy);
      if (d < 0.5) continue;
      // (from its back edge: a streak along the way it came, white-hot and narrowing as it fades, with the
      // glitter packed tight about it; stronger and more concentrated, the owner's call, 13 Dec)
      const bx = (dx / d) * r.width * 0.3, by = (dy / d) * r.height * 0.3;
      // (not across a jump, when a stalled frame let it leap: that would be a straight bar off its curve)
      if (d < 140) fx.streak(was[0] - bx, was[1] - by, c._nyAt[0] - bx, c._nyAt[1] - by, Math.max(lite ? 4 : 6, Math.min(r.height * 0.4, lite ? 7 : 11)));
      const n = Math.min(lite ? 8 : 22, 3 + Math.round(d / 3));
      for (let i = 0; i < n; i++) {
        const f = i / n;
        fx.glitter(was[0] + dx * f - bx, was[1] + dy * f - by, lite ? 1 : 2, Math.min(r.height * 0.28, 7));
      }
    }
    if (fliers.size) flyRaf = requestAnimationFrame(trail);
  };
  const flyMo = new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList.contains('fly-clone')) fliers.add(n);
    if (fliers.size && !flyRaf) flyRaf = requestAnimationFrame(trail);
  });
  flyMo.observe(document.body, { childList: true });
  cleanups.push(() => { flyMo.disconnect(); cancelAnimationFrame(flyRaf); });
  // the launcher and the cannon
  cleanups.push(setupLaunchers({ reduced, lite, phone, fx }));
  // the countdown to midnight under the top bar, and the show at midnight
  cleanups.push(setupCountdown({ reduced, lite, phone, fx }));
  // the disco button beside the music's (a mirror ball and the lights), and the music's DJ set
  // (on the IA tracker and To do pages, nothing drops from them: the disco button only switches the lights,
  // and the music's scratch plays at once, src/ui/music.js; the owner's calls, 13 Dec)
  const drops = !document.body.matches('.page--ia, .page--todo');
  cleanups.push(setupDisco({ reduced, lite, phone, drops }));
  if (drops) cleanups.push(setupTurntable({ reduced, lite, phone }));
  // the 20/27 glasses on the team's faces and the October stage photo (copies in public/ny/)
  // (the year's glasses, if there are photos of them: src/season/nyYear.js)
  if (hasGlasses()) {
    cleanups.push(swapNyPhotos());
    // the footer's mark in the logo's three-lens glasses (src/scene/logoGlasses.js)
    cleanups.push(glassTheEmblem(document.querySelector('.curtain__emblem')));
  }

  // ---- the lights ----
  cleanups.push(setupTopLights({ ...kit, pointer: at(30) }));
  cleanups.push(setupTickerBaubles({ ...kit, pointer: at(28) }));
  cleanups.push(setupFooter({ ...kit, pointer: at(20) }));
  const lastTier = document.querySelector('main .ticket--bronze'), tierWords = lastTier?.querySelector('.ticket__main');
  if (tierWords) {
    const mark = document.createElement('div');
    mark.className = 'xmas-tier-foot';
    lastTier.classList.add('xmas-pile-host');
    lastTier.append(mark);
    const fit = () => { const a = lastTier.getBoundingClientRect(), b = tierWords.getBoundingClientRect(); Object.assign(mark.style, { left: `${b.left - a.left}px`, width: `${b.width}px` }); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(lastTier);
    cleanups.push(() => { ro.disconnect(); mark.remove(); lastTier.classList.remove('xmas-pile-host'); });
  }
  // the bulbs hanging from a page's own buttons (as Christmas's baubles did: src/season/christmas.js)
  const flyers = [...document.querySelectorAll('main [data-fly], main .contact-more__links [data-instagram], main .apply-form__write [data-write], main .writers-open__apply, main .tiers-apply, main .ia-col, main .pub-writers__apply, main .pub-writers__more, main .contact-card__send, main .xmas-tier-foot, main .pub-pieces__all')];
  if (flyers.length) cleanups.push(setupButtonBaubles(flyers, { ...kit, pointer: at(27) }));
  // lights inside the publication's piece cards (as at Christmas: src/season/christmas.js)
  const ringPeek = document.querySelector('[data-ring-peek]');
  const issFront = document.querySelector('.iss__pieces');
  const pieceCards = [...document.querySelectorAll('.pub-piece')].filter((c) => !c.closest('.ring__wheel, .ring__peek, .ring__ghost, .iss__ring, .iss__pieces'));
  if (issFront) pieceCards.push(issFront);
  if (pieceCards.length || ringPeek) {
    const lit = setupCardLights(pieceCards, { ...kit, pointer: at(24), at: 0 });
    cleanups.push(lit.dispose);
    if (ringPeek) {
      const light = () => { const card = ringPeek.querySelector('.ring__peek-card'); if (card) lit.add(card); };
      const mo = new MutationObserver(light);
      mo.observe(ringPeek, { childList: true });
      light();
      cleanups.push(() => mo.disconnect());
    }
  }
  // the flash plays' cards: their lights alone; the calendar's tinsel; the coming-soon sign's tinsel
  if (document.querySelector('.fp-play, [data-fp-cal], .soon__sign')) cleanups.push(setupFlashPlays(kit, { pointer, scenes: false }));
  // the Core team's and the writers' panel: lights across the top of its words; while it is open, the
  // fireworks' canvas goes into it (the panel is drawn over all the page)
  const panel = document.querySelector('dialog.spotlight');
  const panelInner = panel?.querySelector('.spotlight__inner');
  if (panelInner) {
    const words = (card) => {
      const b = card.querySelector('.spotlight__body'), W = card.clientWidth || 1;
      return b ? { at: b.offsetTop, span: [b.offsetLeft / W, (b.offsetLeft + b.offsetWidth) / W] } : { at: 0, span: [0, 1] };
    };
    const lit = setupCardLights([panelInner], { ...kit, pointer: at(26), place: words });
    cleanups.push(lit.dispose);
    const fxCanvas = document.querySelector('.ny-fx');
    const follow = () => { (panel.open ? panel : document.body).append(fxCanvas); lit.wake(); };
    const mo = new MutationObserver(follow);
    mo.observe(panel, { attributes: true, attributeFilter: ['open'] });
    cleanups.push(() => { mo.disconnect(); document.body.append(fxCanvas); });
  }

  // the New Year calendar (src/season/advent/): its button in the top bar, its act on the home page; a door
  // opening sends up confetti and a small firework from it, the party popper a burst of confetti, and the
  // stage on 1 January the whole show; while the calendar or its card is open over the page, the
  // fireworks' canvas goes into it
  cleanups.push(setupAdvent({ season: 'newyear', reduced }));
  const onAdvent = (e) => {
    const { x, y, last, popper } = e.detail || {};
    if (last) { fx.showFireworks({ quick: true }); fx.confetti(x, y, { count: lite ? 50 : 90, spread: 2.6, speed: 9 }); return; }
    if (popper) { fx.confetti(x, y, { count: lite ? 60 : 120, dir: -Math.PI / 2 + 0.25, spread: 1.4, speed: 11 }); return; }
    fx.confetti(x, y, { count: lite ? 26 : 46, spread: 2.6, speed: 7 });
    fx.firework(x, Math.max(40, y - 90), { size: 0.34 });
  };
  const fxLayer = document.querySelector('.ny-fx');
  const onLayer = (e) => { if (fxLayer) (e.detail?.el || (panel?.open ? panel : document.body)).append(fxLayer); };
  document.addEventListener('dc:advent-door', onAdvent);
  document.addEventListener('dc:advent-layer', onLayer);
  cleanups.push(() => { document.removeEventListener('dc:advent-door', onAdvent); document.removeEventListener('dc:advent-layer', onLayer); });

  // ---- the production's lamps: confetti down their beams, settling on their words ----
  const lampAct = document.querySelector('[data-lamps]');
  if (lampAct && !reduced) {
    const lamps = [...lampAct.querySelectorAll('.lamp')];
    for (const w of lampAct.querySelectorAll('.lamp__word')) cleanups.push(fx.catchWords(w));
    const beamOf = (lamp) => {
      const head = lamp.querySelector('.lamp__head'), word = lamp.querySelector('.lamp__word'), beam = lamp.querySelector('.lamp__beam');
      return () => {
        const h = head.getBoundingClientRect();
        if (!h.width || h.bottom < 0 || h.top > innerHeight) return null;
        const w = word.getBoundingClientRect();
        const th = ((parseFloat(beam?.style.rotate) || 0) * Math.PI) / 180;
        const x0 = h.left + h.width / 2, y0 = h.bottom - 2, y1 = Math.max(y0 + 40, w.top);
        return [x0, y0, x0 - Math.tan(th) * (y1 - y0), y1];
      };
    };
    const aims = new Map(lamps.map((l) => [l, beamOf(l)]));
    // (the shower down the lamp the scroll has lit: much more of it than a lamp switched on pours, the
    // owner's call, 13 Dec; less on a weak device)
    const onWalk = (e) => { const l = e.detail?.lamp; if (l) fx.stream(l, aims.get(l), 420, lite ? 2.5 : 4.5); };
    lampAct.addEventListener('dc:lamps-walk', onWalk);
    const onOff = () => lamps.forEach((l, i) => {
      if (l.getAttribute('aria-pressed') === 'true') fx.stream('on' + i, aims.get(l), Infinity);
      else fx.stopStream('on' + i);
    });
    const mo = new MutationObserver(onOff);
    for (const l of lamps) mo.observe(l, { attributes: true, attributeFilter: ['aria-pressed'] });
    onOff();
    cleanups.push(() => { lampAct.removeEventListener('dc:lamps-walk', onWalk); mo.disconnect(); lamps.forEach((_, i) => fx.stopStream('on' + i)); });
  }

  return () => { while (cleanups.length) { try { cleanups.pop()?.(); } catch (err) { console.warn(err); } } };
}

// the gold the Instagram mark is painted with (newyear.css)
const GOLD = `<svg class="ny-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="ny-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c2"/><stop offset=".35" stop-color="#e9c46a"/><stop offset=".6" stop-color="#b8862b"/><stop offset="1" stop-color="#ffe9a3"/></linearGradient>
</defs></svg>`;

/** The footer: its string of lights along the top (no presents), and the Instagram mark in gold. */
function setupFooter({ reduced, lite, phone, pointer, tilt }) {
  const footer = document.querySelector('footer.curtain');
  if (!footer) return () => {};
  const undo = [];
  document.body.insertAdjacentHTML('beforeend', GOLD);
  undo.push(() => document.querySelector('.ny-defs')?.remove());
  for (const social of document.querySelectorAll('.curtain__social')) {
    social.classList.add('is-ny-gold');
    undo.push(() => social.classList.remove('is-ny-gold'));
  }
  undo.push(setupPile(footer, { reduced, lite, phone, pointer, tilt, lights: true, heaps: [] }));
  footer.classList.add('is-ny');
  undo.push(() => footer.classList.remove('is-ny'));
  return () => { while (undo.length) undo.pop()(); };
}

/**
 * The footer's mark wears the logo's three-lens glasses, drawn where the home page's logo wears them
 * (src/scene/logoGlasses.js), so the home page's logo, docking there with them on, hands over to it
 * unseen (as the Santa hat does at Christmas: src/season/christmas.js capTheEmblem). The mark is a masked
 * shape, which would cut the glasses off inside it: they are laid over the same box beside it, and follow
 * its lean toward the pointer and its fading in.
 * @returns {() => void}
 */
function glassTheEmblem(emblem) {
  const box = emblem?.parentElement;
  if (!box) return () => {};
  box.classList.add('ny-emblem-box');
  box.insertAdjacentHTML('beforeend', `<svg class="ny-emblem-glasses" viewBox="0 0 1230 1230" aria-hidden="true" focusable="false">${logoGlassesGroup()}</svg>`);
  const glasses = box.lastElementChild;
  const follow = () => {
    glasses.style.transform = emblem.style.transform;
    glasses.style.opacity = emblem.style.opacity;
  };
  follow();
  const mo = new MutationObserver(follow);
  mo.observe(emblem, { attributes: true, attributeFilter: ['style'] });
  return () => { mo.disconnect(); glasses.remove(); box.classList.remove('ny-emblem-box'); };
}
