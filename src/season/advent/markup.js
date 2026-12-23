// The advent calendars' markup (src/season/advent/): a theatre's front with its doors, as a string, so the
// same calendar is written into the home page when the site is built (tools/pages/build.mjs, the
// <!-- site:advent --> block) and into the pop-up on every page (popup.js). It holds no state: which
// doors are open, today's and the locked are set on it by calendar.js.
//
// Christmas (25 doors): a marquee sign, ten balcony boxes with velvet curtains, eight paper doors on the
// ground floor either side of the stage (the 25th, its grand curtain), and six presents under a tree.
// The New Year (7 doors, 26 December to 1 January; no presents, no snow, no tree): the sign, two boxes,
// a paper door, two admit-one tickets, a party popper, a clock nearly at midnight, and the stage.

import { ADVENT } from './data.js';

const GLYPH = { quote: 'quote', fact: 'fact', moment: 'moment', surprise: 'surprise', finale: 'finale' };

const inside = (door, big = false) =>
  `<span class="advent__inside${big ? ' advent__inside--big' : ''}"><span class="advent__glyph advent__glyph--${GLYPH[door.kind] || 'fact'}"></span>${big ? `<span class="advent__hello">${door.title}</span>` : ''}</span>`;

/** One door: a <button> (its date in its name) with the parts its kind of door is drawn with. */
function door(season, cal, day, shape, n = 0) {
  const d = cal.days.find((x) => x.day === day);
  const num = cal.numOf ? cal.numOf(day) : String(day);
  const date = cal.dateOf(day);
  const open = `<button class="advent__door advent__door--${shape}" type="button" data-day="${day}" aria-label="${date}">`;
  const close = '</button>';
  switch (shape) {
    case 'box':
      return `${open}<span class="advent__plaque" aria-hidden="true">${num}</span>`
        + `<span class="advent__opening" aria-hidden="true">${inside(d)}<span class="advent__drape advent__drape--l"></span><span class="advent__drape advent__drape--r"></span><span class="advent__valance"></span></span>`
        + `<span class="advent__rail" aria-hidden="true"></span>${close}`;
    case 'paper':
      return `${open}<span class="advent__frame" aria-hidden="true">${inside(d)}<span class="advent__leaf"><span class="advent__num">${num}</span><span class="advent__knob"></span></span></span>${close}`;
    case 'present':
      return `${open}<span class="advent__gift advent__gift--c${n % 4}" aria-hidden="true">${inside(d)}<span class="advent__box"></span><span class="advent__lid"><span class="advent__bow"></span></span><span class="advent__tag">${num}</span></span>${close}`;
    case 'ticket':
      return `${open}<span class="advent__ticket" aria-hidden="true"><span class="advent__ticket-body">${inside(d)}<span class="advent__admit">Admit one</span></span><span class="advent__stub"><span class="advent__num">${num}</span><span class="advent__month">Dec</span></span></span>${close}`;
    case 'popper':
      return `${open}<span class="advent__popper" aria-hidden="true">${inside(d)}<span class="advent__streamers"></span><span class="advent__cone"></span><span class="advent__tag">${num}</span></span>${close}`;
    case 'stage':
      return `${open}<span class="advent__arch" aria-hidden="true">${inside(d, true)}<span class="advent__drape advent__drape--l"></span><span class="advent__drape advent__drape--r"></span><span class="advent__swag"></span><span class="advent__plaque advent__plaque--stage">${season === 'newyear' ? '1 Jan' : num}</span></span>${close}`;
    default:
      return '';
  }
}

const sign = (cal) =>
  `<div class="advent__sign" aria-hidden="true"><span class="advent__bulbs"></span><span class="advent__sign-title">${cal.sign[0]}</span><span class="advent__sign-sub">${cal.sign[1]}</span></div>`;

const TREE = '<svg class="advent__tree" viewBox="0 0 100 130" aria-hidden="true" focusable="false">'
  + '<path class="advent__tree-star" d="M50 2l3.6 7.6 8.3 1-6.1 5.7 1.6 8.2L50 20.4l-7.4 4.1 1.6-8.2-6.1-5.7 8.3-1z"/>'
  + '<path class="advent__tree-tier" d="M50 18L72 50H60L82 80H66L92 114H8L34 80H18L40 50H28z"/>'
  + '<path class="advent__tree-snow" d="M41 50c4 3 7 1 9-1 3 3 6 3 10 1M19 80c5 3 9 1 12-1 4 3 9 4 13 1 4 3 9 3 13 0 4 3 9 4 14 1M9 114c6 2 12 1 16-1 5 3 11 3 16 0 5 3 11 3 17 0 5 3 11 3 16 0 6 2 12 2 17 0"/>'
  + '<rect class="advent__tree-trunk" x="44" y="114" width="12" height="14"/>'
  + '<g class="advent__tree-baubles"><circle cx="44" cy="42" r="2.6"/><circle cx="58" cy="62" r="2.8"/><circle cx="36" cy="70" r="2.6"/><circle cx="66" cy="94" r="3"/><circle cx="30" cy="100" r="2.8"/><circle cx="50" cy="86" r="2.6"/><circle cx="76" cy="106" r="2.6"/><circle cx="22" cy="108" r="2.4"/></g>'
  + '</svg>';

const CLOCK = '<svg class="advent__clock" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
  + '<circle class="advent__clock-rim" cx="50" cy="50" r="46"/><circle class="advent__clock-face" cx="50" cy="50" r="40"/>'
  + '<g class="advent__clock-ticks"><path d="M50 13v8M50 79v8M13 50h8M79 50h8M68.5 18l-3 5.2M81.9 31.5l-5.2 3M81.9 68.5l-5.2-3M68.5 81.9l-3-5.2M31.5 81.9l3-5.2M18 68.5l5.2-3M18 31.5l5.2 3M31.5 18l3 5.2"/></g>'
  + '<path class="advent__clock-hand advent__clock-hand--h" d="M50 50L49 24"/><path class="advent__clock-hand advent__clock-hand--m" d="M50 50L33 20.6"/>'
  + '<circle class="advent__clock-pin" cx="50" cy="50" r="3"/></svg>';

/**
 * @param {'christmas'|'newyear'} season
 * @returns {string} the calendar: `<div class="advent" data-advent="…">`, its doors closed
 */
export function adventHTML(season) {
  const cal = ADVENT[season];
  if (!cal) return '';
  const L = cal.layout;
  let house;
  if (season === 'christmas') {
    const boxes = L.boxes.map((d) => door(season, cal, d, 'box')).join('');
    const paper = L.paper.map((d) => door(season, cal, d, 'paper'));
    const presents = L.presents.map((d, i) => door(season, cal, d, 'present', i));
    house = sign(cal)
      + `<div class="advent__balcony">${boxes}</div>`
      + `<div class="advent__ground">${paper.slice(0, 2).join('')}${door(season, cal, L.stage, 'stage')}${paper.slice(2).join('')}</div>`
      + `<div class="advent__yard"><div class="advent__pile advent__pile--l">${presents.slice(0, 3).join('')}</div>${TREE}<div class="advent__pile advent__pile--r">${presents.slice(3).join('')}</div></div>`;
  } else {
    house = sign(cal)
      + '<div class="advent__front">'
      + door(season, cal, L.boxes[0], 'box') + `<div class="advent__clockwrap">${CLOCK}</div>` + door(season, cal, L.boxes[1], 'box')
      + door(season, cal, L.paper[0], 'paper') + door(season, cal, L.stage, 'stage') + door(season, cal, L.poppers[0], 'popper')
      + door(season, cal, L.tickets[0], 'ticket') + door(season, cal, L.tickets[1], 'ticket')
      + '</div>';
  }
  return `<div class="advent advent--${season}" data-advent="${season}">`
    + `<div class="advent__house">${house}</div>`
    + '<p class="advent__note" aria-live="polite" data-advent-note></p>'
    + '</div>';
}

/** The heading over a calendar (the home page's act and the pop-up): its eyebrow, title and lede. */
export function adventHeading(season, { id, level = 2 } = {}) {
  const cal = ADVENT[season];
  if (!cal) return '';
  return `<header class="section-heading advent-heading">`
    + `<p class="eyebrow">${cal.label}</p>`
    + `<h${level} ${id ? `id="${id}" ` : ''}class="advent-heading__title">${cal.heading}</h${level}>`
    + '<span class="rule" aria-hidden="true"></span>'
    + `</header><p class="advent-heading__lede">${cal.lede}</p>`;
}
