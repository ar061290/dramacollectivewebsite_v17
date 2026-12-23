// Christmas (1 to 25 December, by the visitor's date: data-season on <html>, set before the first paint
// by the head script, tools/pages/build.mjs; ?season=christmas previews it). Loaded only then, by the
// page's boot (src/site/boot.js, src/main.js). Its pieces, each on its own canvas or in the page:
//   the snow (src/season/snow.js): falling over the page, lying on headings and along the footer's top,
//     with presents in it;
//   the lights (src/season/lights.js): a string along the top of the screen, baubles under the bar's
//     buttons;
//   the footer (src/season/footer.js): its own string of lights, a tree with the Instagram mark for its
//     star, CHIREC's mark and words wrapped as presents, and more presents along its foot; its mark wears
//     the logo's Santa hat (capTheEmblem, below);
//   the curtain (src/season/santa.js): snow and Santa's sleigh with Rudolph as a page arrives through it;
//   the theme switch: a shower of snow;
//   the Core team (src/season/team.js): Santa hats, the intro's lights and snow, the snowball gnome.
// Everything a visitor can take hold of (lights, baubles, presents, snow) is grabbed through one pointer
// router here, so that a grab never also clicks what lies under it; on a phone the tilt moves them.
import { liteTier, phoneTier } from '../util/env.js';
import { onTilt } from './verlet.js';
import { setupSnow } from './snow.js';
import { setupTopLights, setupTickerBaubles, setupButtonBaubles } from './lights.js';
import { setupFooter } from './footer.js';
import { setupPile } from './pile.js';
import { dressPhotos } from './photos.js';
import { setupCardLights } from './cardlights.js';
import { setupFlashPlays } from './flashplays.js';
import { setupSnowGround } from './ground.js';
import { addWall } from './yard.js';
import { logoCapGroup } from '../scene/logoCap.js';
import { setupAdvent } from './advent/popup.js';

/** @param {{ reduced: boolean, arrivedVeiled?: boolean }} ctx @returns {() => void} cleanup */
export function setupChristmas({ reduced, arrivedVeiled = false }) {
  const lite = liteTier(), phone = phoneTier();
  const cleanups = [];

  // ---- the pointer: handlers asked in turn (the highest first) for what is under it ----
  const handlers = [];
  let active = null, moved = false, sx = 0, sy = 0, blockTouch = false, swallow = false;
  let mx = 0, my = 0, movedAt = 0; // (where and when the hand last moved, while holding)
  const pointer = {
    add(h, priority = 0) { handlers.push({ h, priority }); handlers.sort((a, b) => b.priority - a.priority); },
  };
  const onDown = (e) => {
    if (e.button > 0 || active) return;
    // (a button, or a field, under the pointer is its own: the panel's close, under its lights, closes;
    // but not the season's own, the gnome: he is a button for the keyboard, and taken hold of here. And
    // the top bar's links: the string of lights hangs from just above them, and a press on one took hold
    // of the string and lost its click, the owner's catch, 13 Dec)
    const control = e.target.closest?.('button, input, select, textarea, label, summary, [role="button"], [data-topbar] a[href]');
    if (control && !/(^|\s)xmas-/.test(control.className)) return;
    for (const { h } of handlers) {
      const grab = h.hit(e.clientX, e.clientY, e);
      if (!grab) continue;
      active = grab;
      moved = false;
      sx = e.clientX;
      sy = e.clientY;
      movedAt = 0;
      grab.down();
      blockTouch = e.pointerType === 'touch';
      if (e.pointerType === 'mouse') e.preventDefault(); // (no text selected by the drag)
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
    // (a hand that has stopped before letting go throws nothing: each toy takes its speed from the last
    // move, so it is told once more that the hand is where it stopped)
    if (movedAt && performance.now() - movedAt > 80) active.move(mx, my);
    active.up();
    active = null;
    blockTouch = false;
    // (the click that follows a drag goes to nothing under it; a press let go where it was is a click,
    // and goes to what is under it: a light hanging over a link no longer keeps it from being followed)
    if (moved) { swallow = true; setTimeout(() => { swallow = false; }, 0); }
    document.documentElement.classList.remove('is-xmas-grabbing');
  };
  const onTouchStart = (e) => { if (blockTouch) e.preventDefault(); };
  const onTouchMove = (e) => { if (active && blockTouch) e.preventDefault(); };
  const onClick = (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } };
  addEventListener('pointerdown', onDown, true);
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
  addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
  addEventListener('click', onClick, true);
  cleanups.push(() => {
    removeEventListener('pointerdown', onDown, true);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    removeEventListener('touchstart', onTouchStart, true);
    removeEventListener('touchmove', onTouchMove, true);
    removeEventListener('click', onClick, true);
  });

  // ---- the phone's tilt, one listener for every toy ----
  const tilters = new Set();
  let tiltOff = null;
  const tilt = (fn) => {
    tilters.add(fn);
    if (!tiltOff && phone) tiltOff = onTilt((x, y) => tilters.forEach((f) => f(x, y)));
    return () => tilters.delete(fn);
  };
  cleanups.push(() => tiltOff?.());

  const kit = { reduced, lite, phone, pointer, tilt };
  const snow = setupSnow(kit);
  // (a task ticked done on the to-do page: a present from the sky)
  const onTaskDone = (e) => snow.gift(e.detail?.x);
  document.addEventListener('dc:task-done', onTaskDone);
  cleanups.push(() => document.removeEventListener('dc:task-done', onTaskDone));
  cleanups.push(snow.dispose);
  cleanups.push(setupTopLights({ ...kit, pointer: { add: (h) => pointer.add(h, 30) } }));
  cleanups.push(setupFooter({ ...kit, pointer: { add: (h) => pointer.add(h, 20) } }));
  cleanups.push(capTheEmblem(document.querySelector('.curtain__emblem')));
  cleanups.push(setupTickerBaubles({ ...kit, pointer: { add: (h) => pointer.add(h, 28) } }));
  // a few presents by the publication's newsletter
  cleanups.push(setupPile(document.querySelector('.pub-news__panel'), { ...kit, pointer: { add: (h) => pointer.add(h, 21) }, heaps: phone ? [[0.82, 2]] : [[0.06, 3], [0.93, 2]], scale: 0.85 }));
  // (the snow's own handler, under the others)
  // lights hanging inside the publication's piece cards; on an issue's page only over the big card at the
  // front of its ring, never on the ring's small tiles: that string hangs in the front card's place itself
  // (the list its cards are stacked in), so it stays up while the scroll wipes one card in over another
  // (the owner's call, 11 Dec: it had gone with the card going, and come with the new one only as its wipe
  // reached the top); on the page of all the pieces only in the large card shown beside the ring (made
  // again each time another is pointed at: each new one is lit as it comes) (src/season/cardlights.js)
  const ringPeek = document.querySelector('[data-ring-peek]');
  const issFront = document.querySelector('.iss__pieces');
  // (the all-pieces page: its grid's cards, and the large card; never the ring's own)
  const pieceCards = [...document.querySelectorAll('.pub-piece')].filter((c) => !c.closest('.ring__wheel, .ring__peek, .ring__ghost, .iss__ring, .iss__pieces'));
  if (issFront) pieceCards.push(issFront);
  if (pieceCards.length || ringPeek) {
    const lit = setupCardLights(pieceCards, { ...kit, pointer: { add: (h) => pointer.add(h, 24) }, at: 0 });
    cleanups.push(lit.dispose);
    if (ringPeek) {
      const light = () => { const card = ringPeek.querySelector('.ring__peek-card'); if (card) lit.add(card); };
      const mo = new MutationObserver(light);
      mo.observe(ringPeek, { childList: true });
      light();
      cleanups.push(() => mo.disconnect());
    }
  }
  // baubles hanging from a page's own Apply now and Become a sponsor (the production's, the contact page's),
  // from Apply now's Send a message, the writers' Apply to be a writer and the sponsors' Apply to be a sponsor;
  // and from the foot of each of the IA page's cards, the publication's Apply to be a writer and Meet our
  // writers, the contact cards' Send a message, and the sponsors' last tier's card (the empty space beside
  // Apply to be a sponsor), and the publication's All the pieces
  // (the tier's card is cut to its shape by a mask, which would cut off what hangs from it: they hang from
  // a mark along its foot instead, as wide as its words' side)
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
  const flyers = [...document.querySelectorAll('main [data-fly], main .contact-more__links [data-instagram], main .apply-form__write [data-write], main .writers-open__apply, main .tiers-apply, main .ia-col, main .pub-writers__apply, main .pub-writers__more, main .contact-card__send, main .xmas-tier-foot, main .pub-pieces__all')];
  if (flyers.length) cleanups.push(setupButtonBaubles(flyers, { ...kit, pointer: { add: (h) => pointer.add(h, 27) } }));
  // the piece grids: snow along the top edge of each card of the first row (found again whenever the grid
  // changes: a filter, the width)
  // (and a writer's page's pieces, Out now; not an issue's front cards, stacked in one place: its ring has
  // a ledge of its own, src/season/snow.js)
  for (const grid of document.querySelectorAll('.pub-pieces__grid:not(.iss__pieces), .writer-col__grid')) {
    // (only the cards that join or leave the first row change: a card's ledge, once made, stays with its
    // snow. And the snow's own doings in the grid are not a change of it: a ledge's canvas goes into the
    // grid, which once set the grid rebuilding every ledge, the new canvases setting it off again, so the
    // snow flickered as it was made afresh every few frames)
    const ledges = new Map(), ours = (n) => n.nodeType === 1 && /^xmas-|\sxmas-/.test(n.className?.baseVal ?? n.className ?? '');
    let timer = 0;
    const firstRow = () => {
      timer = 0;
      const cards = [...grid.querySelectorAll('.pub-piece')].filter((x) => (x.parentElement === grid || x.parentElement?.parentElement === grid) && x.getClientRects().length);
      // (where each is laid out, not where it is on the screen: the cards come in one after another, each
      // sliding up into its place, and measured on the way only the first was in the top row)
      const tops = cards.map((x) => x.offsetTop + (x.parentElement === grid ? 0 : x.parentElement.offsetTop)), top = Math.min(...tops);
      const row = new Set(cards.filter((_, i) => tops[i] - top < 4));
      for (const [x, u] of ledges) if (!row.has(x)) { u(); ledges.delete(x); }
      for (const x of row) if (!ledges.has(x)) ledges.set(x, snow.addLedge(x, lite ? 12 : 15));
    };
    const soon = () => { clearTimeout(timer); timer = setTimeout(firstRow, 160); };
    const mo = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].every(ours)) continue;
        if (m.type === 'attributes' && m.attributeName === 'class') {
          // (a class the snow or the lights put on a box to hold their canvas)
          const was = new Set((m.oldValue || '').split(/\s+/)), now = new Set(m.target.classList);
          const changed = [...was, ...now].filter((c) => c && was.has(c) !== now.has(c));
          if (changed.every((c) => c.startsWith('xmas-'))) continue;
        }
        soon();
        return;
      }
    });
    mo.observe(grid, { childList: true, subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['hidden', 'class'] });
    const ro = new ResizeObserver(soon);
    ro.observe(grid);
    firstRow();
    cleanups.push(() => { mo.disconnect(); ro.disconnect(); clearTimeout(timer); ledges.forEach((u) => u()); });
  }
  // the flash plays: scenes and lights on the cards, tinsel on the calendar; and the coming-soon sign's
  // tinsel (src/season/flashplays.js)
  if (document.querySelector('.fp-play, [data-fp-cal], .soon__sign')) cleanups.push(setupFlashPlays(kit, { pointer }));
  // Apply now: snow along the rule between one role and the next, a snowman's makings in it; only under
  // the role's name column, where nothing stands above the rule (the owner's call, 11 Dec: the duties'
  // words come down to it on the right); across it all where the role is one column
  const roleLines = [...document.querySelectorAll('[data-roles] .role + .role')].map((role) => {
    const line = document.createElement('div');
    line.className = 'xmas-role-snow';
    role.prepend(line);
    return line;
  });
  if (roleLines.length) {
    cleanups.push(setupSnowGround(roleLines, { ...kit, pointer: { add: (h) => pointer.add(h, 21) } }));
    cleanups.push(() => roleLines.forEach((l) => l.remove()));
  }
  // snow along the rule under a heading, a snowman's makings in it and no presents (the owner's calls, 11
  // Dec): the publication's This month, a writer's page's Out now and Upcoming; in the empty stretch of the
  // heading's last line (between This month and the issue's name; after Out now)
  for (const head of document.querySelectorAll('.pub-collection__head, .writer-col__title')) cleanups.push(snowUnderHead(head, kit, { add: (h) => pointer.add(h, 21) }));
  // the writers' page: the cover laid over the statue's book is the snowy one the statue draws
  // (src/scene/writerStatue.js), so nothing changes as it is laid there
  const wfront = document.querySelector('.wbook__front');
  if (wfront) {
    const was = wfront.getAttribute('src');
    wfront.src = new URL('xmas/cover-october-2026.webp', document.baseURI).href;
    cleanups.push(() => wfront.setAttribute('src', was));
  }
  // the publication's banner: snow along its top, riding with it, and nothing of a snowman's in it (the
  // owner's call, 11 Dec); a toy carried down to it from a strip of snow above is left there (yard.js)
  // the publication's Write for us: a strip of snow along the top of its box with a snowman's makings
  // and gifts at either end, the middle left clear (the box clips: the strip is on a line laid just
  // over it); All the pieces, above it, a wall no toy goes through, its top a floor they rest on
  const wbox = document.querySelector('.pub-writers__box');
  if (wbox) {
    const line = document.createElement('div');
    line.className = 'xmas-box-line';
    line.setAttribute('aria-hidden', 'true');
    wbox.before(line);
    cleanups.push(setupSnowGround([line], { ...kit, gifts: lite ? 1 : 2, ends: 0.26, sets: 2, pointer: { add: (h) => pointer.add(h, 21) } }), () => line.remove());
  }
  // the production's Event details and its stage planner's door: a strip of snow along the top of each,
  // a snowman's makings and presents in it (the owner's call, 11 Dec). The door clips what is in it and
  // stands in a grid: each strip is on a line laid over the box's top from outside it (out of the
  // grid's flow), kept to the box as the page reflows
  for (const box of document.querySelectorAll('main .act.event, main .planner-door')) {
    const host = box.parentElement, was = host.style.position;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const line = document.createElement('div');
    line.className = 'xmas-top-line';
    line.setAttribute('aria-hidden', 'true');
    box.before(line);
    const fit = () => Object.assign(line.style, { left: `${box.offsetLeft}px`, top: `${box.offsetTop}px`, width: `${box.offsetWidth}px` });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    ro.observe(host);
    // (two presents on each: a strip gives a narrow line fewer, by its width, so the door's narrower line asks for more)
    const gifts = lite ? 1 : box.offsetWidth < 900 ? 4 : 2;
    cleanups.push(setupSnowGround([line], { ...kit, gifts, pointer: { add: (h) => pointer.add(h, 21) } }), () => { ro.disconnect(); line.remove(); host.style.position = was; });
  }
  const allPieces = document.querySelector('.pub-pieces__all');
  if (allPieces) {
    cleanups.push(setupSnowGround([allPieces], { ...kit, empty: true, bare: true, pointer: { add: (h) => pointer.add(h, 21) } }));
    cleanups.push(addWall(allPieces));
  }
  const banner = document.querySelector('.pub-ticker');
  if (banner) cleanups.push(setupSnowGround([banner], { ...kit, empty: true, pointer: { add: (h) => pointer.add(h, 21) } }));

  // the Core team's and the writers' panel (<dialog class="spotlight">): lights across the top of its words
  // (not over the photo, the owner's call, 11 Dec: beside it on a wide screen, under it on a phone), snow along
  // its top edge, and, while it is open, the falling snow in front of it (the panel is drawn over all
  // the page: the snow's canvas goes into it, and comes back when it closes)
  const panel = document.querySelector('dialog.spotlight');
  const panelInner = panel?.querySelector('.spotlight__inner');
  if (panelInner) {
    const words = (card) => {
      const b = card.querySelector('.spotlight__body'), W = card.clientWidth || 1;
      return b ? { at: b.offsetTop, span: [b.offsetLeft / W, (b.offsetLeft + b.offsetWidth) / W] } : { at: 0, span: [0, 1] };
    };
    const lit = setupCardLights([panelInner], { ...kit, pointer: { add: (h) => pointer.add(h, 26) }, place: words });
    cleanups.push(lit.dispose);
    cleanups.push(snow.addLedge(panelInner, lite ? 14 : 18));
    const follow = () => { (panel.open ? panel : document.body).append(snow.canvas); lit.wake(); };
    const mo = new MutationObserver(follow);
    mo.observe(panel, { attributes: true, attributeFilter: ['open'] });
    cleanups.push(() => { mo.disconnect(); document.body.append(snow.canvas); });
  }
  // the publication's issue card: its logo on a bauble
  for (const mark of document.querySelectorAll('.pub-card__mark')) {
    const b = document.createElement('span');
    b.className = 'xmas-bobble';
    b.setAttribute('aria-hidden', 'true');
    mark.replaceWith(b);
    b.append(mark);
    cleanups.push(() => { b.replaceWith(mark); });
  }
  // the cards' words over the hats that rise from the row below (the owner's call, 11 Dec: the words in
  // front, the hat not cut): each card is a layer of its own (its perspective, for the photo's tilt), and
  // a later one is drawn over an earlier, so each is set over all those after it (all within the grid,
  // christmas.css: nothing outside it, the gnome on the team page, is set under them)
  for (const grid of document.querySelectorAll('.team-grid')) {
    const cards = [...grid.querySelectorAll('.member__card')];
    cards.forEach((c, i) => { c.style.zIndex = String(cards.length - i); });
    cleanups.push(() => cards.forEach((c) => { c.style.zIndex = ''; }));
  }
  // hats and trees on the photographs that have them (src/season/photos.js)
  cleanups.push(dressPhotos());
  // the theme switch brings down a shower of snow
  // the production's lamps: snow gathers on their words; as the scroll walks the light along them, the lit
  // lamp throws snow down its beam onto its word (only while the walk moves), and a lamp switched on
  // throws it for as long as it is on, wherever its beam points
  const lampAct = document.querySelector('[data-lamps]');
  if (lampAct && !reduced) {
    const lamps = [...lampAct.querySelectorAll('.lamp')];
    for (const w of lampAct.querySelectorAll('.lamp__word')) cleanups.push(snow.addWords(w));
    const beamOf = (lamp) => {
      const head = lamp.querySelector('.lamp__head'), word = lamp.querySelector('.lamp__word'), beam = lamp.querySelector('.lamp__beam');
      return () => {
        const h = head.getBoundingClientRect();
        if (!h.width || h.bottom < 0 || h.top > innerHeight) return null;
        const w = word.getBoundingClientRect();
        // (the beam hangs from the head and turns: `rotate`, clockwise; down turned by it)
        const th = ((parseFloat(beam?.style.rotate) || 0) * Math.PI) / 180;
        const x0 = h.left + h.width / 2, y0 = h.bottom - 2, y1 = Math.max(y0 + 40, w.top);
        return [x0, y0, x0 - Math.tan(th) * (y1 - y0), y1];
      };
    };
    const aims = new Map(lamps.map((l) => [l, beamOf(l)]));
    const onWalk = (e) => { const l = e.detail?.lamp; if (l) snow.spray(l, aims.get(l), 160); };
    lampAct.addEventListener('dc:lamps-walk', onWalk);
    const onOff = () => lamps.forEach((l, i) => {
      if (l.getAttribute('aria-pressed') === 'true') snow.spray('on' + i, aims.get(l), Infinity);
      else snow.stopSpray('on' + i);
    });
    const mo = new MutationObserver(onOff);
    for (const l of lamps) mo.observe(l, { attributes: true, attributeFilter: ['aria-pressed'] });
    onOff();
    cleanups.push(() => { lampAct.removeEventListener('dc:lamps-walk', onWalk); mo.disconnect(); lamps.forEach((_, i) => snow.stopSpray('on' + i)); });
  }
  const onTheme = (e) => { if (e.target.closest?.('[data-theme-toggle]')) snow.shower(); };
  document.addEventListener('click', onTheme);
  cleanups.push(() => document.removeEventListener('click', onTheme));
  // the advent calendar (src/season/advent/): its button in the top bar, its act on the home page; a door
  // opening throws a puff of snow out of it, and the big days (the 13th, the 20th, Christmas Eve and
  // Day) bring down a snowfall; while the calendar or its card is open over the page, the snow falls in
  // front of it
  cleanups.push(setupAdvent({ season: 'christmas', reduced }));
  let puffs = 0;
  const onAdvent = (e) => {
    const { x, y, big } = e.detail || {};
    if (big) snow.shower(lite ? 100 : 220);
    for (const side of [-1, 1]) {
      const k = `advent${puffs++}`;
      const to = [x + side * (50 + Math.random() * 60), y + 70 + Math.random() * 50];
      snow.spray(k, () => [x, y, to[0], to[1]], 240);
    }
  };
  const onLayer = (e) => (e.detail?.el || (panel?.open ? panel : document.body)).append(snow.canvas);
  document.addEventListener('dc:advent-door', onAdvent);
  document.addEventListener('dc:advent-layer', onLayer);
  cleanups.push(() => { document.removeEventListener('dc:advent-door', onAdvent); document.removeEventListener('dc:advent-layer', onLayer); });
  // arriving through the curtain: snow over it, and Santa going by
  // (Santa on the curtain between pages: src/season/santa.js, from src/site/boot.js and src/main.js)
  // the Core team's own (loaded only there)
  // (elsewhere a photo of someone, a writer's own page: the splats thrown at them, src/season/gnome.js)
  if (!document.querySelector('.team-grid') && document.querySelector('.writer-head__photo img')) {
    import('./gnome.js').then((m) => { cleanups.push(m.setupSplats().dispose); }).catch((err) => console.warn('Christmas splats:', err));
  }
  if (document.querySelector('.team-grid')) {
    import('./team.js').then((m) => { cleanups.push(m.setupTeam({ ...kit, snow, pointer: { add: (h) => pointer.add(h, 25) } })); }).catch((err) => console.warn('Christmas on the team page:', err));
  }
  return () => { while (cleanups.length) { try { cleanups.pop()?.(); } catch (err) { console.warn(err); } } };
}

/**
 * The footer's mark wears the logo's Santa hat, drawn where the home page's logo wears it (src/scene/logoCap.js),
 * so the home page's logo, docking there with its hat on, hands over to it unseen. The mark is a masked
 * shape (src/styles/pages.css), which would cut off a hat inside it: the hat is laid over the same box
 * beside it, and follows its lean toward the pointer (src/site/tilt.js) and its fading in (the home
 * page's stage, Stage._setEmblem).
 * @returns {() => void}
 */
function capTheEmblem(emblem) {
  const box = emblem?.parentElement;
  if (!box) return () => {};
  box.classList.add('xmas-emblem-box');
  box.insertAdjacentHTML('beforeend', `<svg class="xmas-emblem-cap" viewBox="0 0 1230 1230" aria-hidden="true" focusable="false">${logoCapGroup()}</svg>`);
  const cap = box.lastElementChild;
  const follow = () => {
    cap.style.transform = emblem.style.transform;
    cap.style.opacity = emblem.style.opacity;
  };
  follow();
  const mo = new MutationObserver(follow);
  mo.observe(emblem, { attributes: true, attributeFilter: ['style'] });
  return () => { mo.disconnect(); cap.remove(); box.classList.remove('xmas-emblem-box'); };
}

/**
 * A strip of snow along the rule under a heading (its bottom border), with a snowman's makings in it
 * (src/season/ground.js), across the widest stretch of the heading's last line with no words in it.
 * @returns {() => void}
 */
function snowUnderHead(head, kit, pointer) {
  const host = getComputedStyle(head).position === 'static';
  if (host) head.classList.add('xmas-pile-host');
  const line = document.createElement('div');
  line.className = 'xmas-head-snow';
  head.append(line);
  const PAD = 24;
  const fit = () => {
    // (where the words are: each line of each of the heading's texts, its own strip left out)
    const hr = head.getBoundingClientRect(), W = head.clientWidth, rects = [];
    const walk = document.createTreeWalker(head, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() && !line.contains(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width && r.height) rects.push([r.left - hr.left, r.right - hr.left, r.bottom]);
    }
    if (!rects.length) return;
    const lastLine = Math.max(...rects.map((r) => r[2]));
    const row = rects.filter((r) => r[2] >= lastLine - 6).sort((x, y) => x[0] - y[0]);
    let best = [0, 0];
    for (let i = 0; i <= row.length; i++) {
      const from = i ? row[i - 1][1] + PAD : 0, to = i < row.length ? row[i][0] - PAD : W;
      if (to - from > best[1] - best[0]) best = [from, to];
    }
    const wide = best[1] - best[0] >= 160;
    Object.assign(line.style, { left: best[0] + 'px', width: wide ? (best[1] - best[0]) + 'px' : '0px' });
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(head);
  const off = setupSnowGround([line], { ...kit, pointer });
  return () => { off(); ro.disconnect(); line.remove(); if (host) head.classList.remove('xmas-pile-host'); };
}
