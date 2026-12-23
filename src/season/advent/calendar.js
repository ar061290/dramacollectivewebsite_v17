// An advent calendar brought to life (src/season/advent/): the doors on the markup (markup.js), in the home
// page's act or in the pop-up (popup.js). Today's door glows; a door of a day still to come rattles and
// says when it opens; any other opens (its curtains part, its paper door swings, its lid pops off, its
// stub tears, its popper goes off) and then the card behind it comes up: the date, a title, a photo, a
// line from an old play, a fact, a link. A door once opened stays open (state.js); a door opened in one
// calendar opens in the other at once.
// Each opening tells the season (an event, 'dc:advent-door', with where the door is on the screen and
// whether it is one of the big days): Christmas throws a puff of snow from it, or a snowfall
// (src/season/christmas.js); the New Year, confetti, a firework, or the whole show on 1 January
// (src/season/newyear.js). The pop-up and the card are drawn over all the page, so the season's canvas is
// moved into whichever is in front while it is open ('dc:advent-layer').

import { ADVENT } from './data.js';
import { adventYear, doorWhen, markOpened, openedDoors, todaysDoor } from './state.js';

const CLOSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

/** Tell the season which of the calendar's panels is in front (the card, the pop-up, or none). */
export function adventLayer() {
  const el = document.querySelector('dialog.advent-card[open]') || document.querySelector('dialog.advent-pop[open]');
  document.dispatchEvent(new CustomEvent('dc:advent-layer', { detail: { el } }));
}

// ---- the card behind a door: one <dialog> for every calendar on the page ----
let card = null, cardBody = null, cardFrom = null;
function ensureCard() {
  if (card) return;
  card = document.createElement('dialog');
  card.className = 'advent-card';
  card.setAttribute('aria-labelledby', 'advent-card-title');
  card.innerHTML = `<div class="advent-card__inner"><button class="icon-btn advent-card__close" type="button" aria-label="Close" data-advent-card-close>${CLOSE}</button><div data-advent-card-body></div></div>`;
  cardBody = card.querySelector('[data-advent-card-body]');
  document.body.append(card);
  // (a click on the backdrop, outside the card, closes it; Escape is the dialog's own)
  card.addEventListener('click', (e) => { if (e.target === card || e.target.closest('[data-advent-card-close]')) card.close(); });
  // (closed by any means: its button, the backdrop, Escape; watched on its open attribute, as the team's
  // panel is, src/season/christmas.js: the season's canvas goes back, the door has the focus again)
  new MutationObserver(() => {
    adventLayer();
    if (card.open) return;
    const from = cardFrom;
    cardFrom = null;
    if (from?.isConnected) from.focus({ preventScroll: true });
  }).observe(card, { attributes: true, attributeFilter: ['open'] });
}

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

function showCard(season, day, from) {
  ensureCard();
  const cal = ADVENT[season];
  const d = cal.days.find((x) => x.day === day);
  if (!d) return;
  const year = adventYear(season);
  const say = (s) => String(s).replaceAll('{year}', String(year));
  const parts = [el('p', 'eyebrow advent-card__date', cal.dateOf(day))];
  const title = el('h2', 'advent-card__title', say(d.title));
  title.id = 'advent-card-title';
  parts.push(title);
  if (d.img) {
    const img = el('img', 'advent-card__img');
    img.alt = d.alt || '';
    img.decoding = 'async';
    img.src = new URL(d.img, document.baseURI).href;
    parts.push(img);
  }
  const quote = () => {
    if (!d.quote) return null;
    const q = el('blockquote', 'advent-card__quote');
    q.append(el('p', null, d.quote));
    if (d.by) q.append(el('footer', null, d.by));
    return q;
  };
  const text = d.text ? el('p', 'advent-card__text', say(d.text)) : null;
  const order = d.kind === 'finale' ? [text, quote()] : [quote(), text];
  for (const p of order) if (p) parts.push(p);
  if (d.link) {
    const a = el('a', 'btn btn--inverse advent-card__link', d.link.label);
    a.href = new URL(d.link.href, document.baseURI).href;
    parts.push(a);
  }
  cardBody.replaceChildren(...parts);
  cardFrom = from;
  if (!card.open) card.showModal();
  card.querySelector('.advent-card__inner').scrollTop = 0;
}

// a few gold sparks from a door as it opens (Christmas; the New Year has its own confetti)
function sparks(host, x, y) {
  for (let i = 0; i < 12; i++) {
    const s = el('span', 'advent-spark');
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    host.append(s);
    const a = Math.random() * Math.PI * 2, r = 28 + Math.random() * 46;
    const run = s.animate(
      [{ transform: 'translate(0, 0) scale(1.2)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r - 12}px) scale(.2)`, opacity: 0 }],
      { duration: 620 + Math.random() * 420, easing: 'cubic-bezier(.2, .8, .3, 1)' },
    );
    run.onfinish = () => s.remove();
  }
}

/**
 * @param {HTMLElement} root  a calendar's `.advent[data-advent]` (markup.js)
 * @returns {{ dispose: () => void, focusToday: () => void }}
 */
export function bindAdvent(root, { reduced = false } = {}) {
  const season = root.dataset.advent;
  const cal = ADVENT[season];
  if (!cal) return { dispose() {}, focusToday() {} };
  const doors = [...root.querySelectorAll('.advent__door[data-day]')];
  const note = root.querySelector('[data-advent-note]');
  const last = cal.days.length;
  let opened = openedDoors(season);
  let noteTimer = 0;

  const restNote = () => {
    if (!note) return;
    const t = todaysDoor(season);
    const allPast = doorWhen(season, last) < 0;
    const before = doorWhen(season, 1) > 0;
    if (before) note.textContent = `The first door opens on ${cal.dateOf(1)}.`;
    else if (t && !opened.has(t)) note.textContent = `Today’s door, ${cal.dateOf(t)}, is glowing.`;
    else if (allPast || (t === last && opened.has(last))) note.textContent = season === 'newyear' ? 'Every door is open. Happy New Year!' : 'Every door is open. Merry Christmas!';
    else note.textContent = 'Today’s door is open. The next one opens tomorrow.';
  };
  const say = (text) => {
    if (!note) return;
    note.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(restNote, 3600);
  };

  const label = (door, day) => {
    const when = doorWhen(season, day);
    const date = cal.dateOf(day);
    door.classList.toggle('is-locked', when > 0);
    door.classList.toggle('is-today', when === 0);
    door.classList.toggle('is-open', opened.has(day) && when <= 0);
    if (when > 0) door.setAttribute('aria-disabled', 'true');
    else door.removeAttribute('aria-disabled');
    door.setAttribute('aria-label', when > 0 ? `${date}: opens on its day`
      : opened.has(day) ? `${date}: opened` : when === 0 ? `${date}: today’s door` : date);
  };
  const paint = () => { for (const door of doors) label(door, Number(door.dataset.day)); restNote(); };
  paint();

  const open = (door, day) => {
    const d = cal.days.find((x) => x.day === day) || {};
    markOpened(season, day);
    opened = openedDoors(season);
    label(door, day);
    door.classList.add('is-opening');
    const r = door.getBoundingClientRect();
    const popper = door.classList.contains('advent__door--popper');
    const x = r.left + r.width / 2, y = r.top + r.height * (popper ? 0.3 : 0.45);
    document.dispatchEvent(new CustomEvent('dc:advent-door', {
      detail: { season, day, x, y, big: !!d.big, last: day === last, popper, from: root },
    }));
    if (season === 'christmas' && !reduced) sparks(root.closest('dialog') || document.body, x, y);
    restNote();
    const wait = reduced ? 0 : door.classList.contains('advent__door--stage') ? 1250 : 800;
    setTimeout(() => {
      door.classList.remove('is-opening');
      if (door.isConnected) showCard(season, day, door);
    }, wait);
  };

  const onClick = (e) => {
    const door = e.target.closest?.('.advent__door[data-day]');
    if (!door || !root.contains(door)) return;
    const day = Number(door.dataset.day);
    const when = doorWhen(season, day);
    if (when > 0) {
      say(`This door opens on ${cal.dateOf(day)}.`);
      if (!reduced) {
        door.classList.remove('is-shake');
        void door.offsetWidth; // (to shake again on a second press)
        door.classList.add('is-shake');
      }
      return;
    }
    if (opened.has(day)) showCard(season, day, door);
    else open(door, day);
  };
  const onShook = (e) => { if (e.animationName === 'advent-shake') e.target.classList.remove('is-shake'); };
  root.addEventListener('click', onClick);
  root.addEventListener('animationend', onShook);

  // a door opened in the other calendar (the pop-up, or the home page's act): open here too, without a show
  const onDoor = (e) => {
    const { season: s, day, from } = e.detail || {};
    if (s !== season || from === root) return;
    opened = openedDoors(season);
    const door = doors.find((x) => Number(x.dataset.day) === day);
    if (door) label(door, day);
    restNote();
  };
  document.addEventListener('dc:advent-door', onDoor);

  // the bulbs and today's glow run only while the calendar is on screen
  const io = new IntersectionObserver(([en]) => root.classList.toggle('is-live', en.isIntersecting && !reduced));
  io.observe(root);

  return {
    focusToday() {
      const t = todaysDoor(season);
      const door = doors.find((x) => Number(x.dataset.day) === t) || doors.find((x) => !x.classList.contains('is-locked') && !x.classList.contains('is-open'));
      if (!door) return;
      door.focus({ preventScroll: true });
      door.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    },
    dispose() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('animationend', onShook);
      document.removeEventListener('dc:advent-door', onDoor);
      io.disconnect();
      clearTimeout(noteTimer);
    },
  };
}
