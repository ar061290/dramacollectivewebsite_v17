// Christmas on the flash plays page (flash-plays.html) and the coming-soon pages:
// - each play's card: on its right, a little scene in the snow (presents, a snowman in a Santa hat, a
//   Christmas tree hung with baubles and lights; their order changes from card to card), and a string
//   of lights along the right of its top (src/season/cardlights.js);
// - the desk calendar: gold tinsel draped over its top, its ends hanging down its sides
//   (src/season/tinsel.js);
// - the coming-soon sign as a still (before the curtain's three.js, or without it): tinsel over it too
//   (the live board has its own: src/scene/curtain/CurtainStage.js).
// (A TBA date is a bauble: christmas.css. The calendar's December page is dressed all year round:
// flash-plays.css.)
import { setupCardLights } from './cardlights.js';
import { setupTinsel, scallops } from './tinsel.js';

const RED = '#d61f2c', RED_DARK = '#a3121c', GOLD = '#f2c94c', GREEN = '#1f7a46', SNOW = '#fbf7f2', SHADE = '#d9d0dc';

// (each in a slot 76 wide and 140 tall, its foot at about 128)
const gifts = (x) => `<g transform="translate(${x} 0)">
  <rect x="0" y="92" width="42" height="36" fill="${RED}"/><rect x="0" y="92" width="42" height="7" fill="${RED_DARK}"/>
  <rect x="18" y="92" width="6" height="36" fill="${GOLD}"/><rect x="0" y="107" width="42" height="6" fill="${GOLD}"/>
  <path d="M21 92c-9-10-17-4-9 0zM21 92c9-10 17-4 9 0z" fill="${GOLD}"/>
  <rect x="8" y="75" width="24" height="17" fill="${GREEN}"/><rect x="18" y="75" width="4" height="17" fill="${SNOW}"/>
  <path d="M20 75c-7-8-12-3-6 0zM20 75c7-8 12-3 6 0z" fill="${SNOW}"/>
  <rect x="45" y="104" width="29" height="24" fill="${GOLD}"/><rect x="57" y="104" width="5" height="24" fill="${RED}"/><rect x="45" y="113" width="29" height="5" fill="${RED}"/>
  <path d="M59.5 104c-7-8-12-3-6 0zM59.5 104c7-8 12-3 6 0z" fill="${RED}"/>
</g>`;
const snowman = (x) => `<g transform="translate(${x} 0)">
  <path d="M25 82 7 70M13 74 9 66M51 82l18-13M63 73l4-8" stroke="#5a3a1e" stroke-width="2.2" stroke-linecap="round" fill="none"/>
  <circle cx="38" cy="111" r="20" fill="${SNOW}" stroke="${SHADE}"/>
  <circle cx="38" cy="81" r="15" fill="${SNOW}" stroke="${SHADE}"/>
  <circle cx="38" cy="57" r="11.5" fill="${SNOW}" stroke="${SHADE}"/>
  <circle cx="34" cy="54.5" r="1.5" fill="#2a1a1a"/><circle cx="42" cy="54.5" r="1.5" fill="#2a1a1a"/>
  <path d="M38 57.6l11 2.2-11 1.7z" fill="#f08a24"/>
  <circle cx="38" cy="77" r="1.8" fill="#2a1a1a"/><circle cx="38" cy="85" r="1.8" fill="#2a1a1a"/><circle cx="38" cy="104" r="2" fill="#2a1a1a"/>
  <path d="M27 66q11 6 22 0v5q-11 6-22 0z" fill="${RED}"/><path d="M43 70l4 14-6 1-3-13z" fill="${RED_DARK}"/>
  <path d="M27 49c1-13 9-19 19-18 8 1 12 7 14 13h-6c-3-4-6-5-9-4 2 3 4 7 4 9z" fill="${RED}"/>
  <circle cx="60" cy="45" r="3.5" fill="${SNOW}"/><rect x="25" y="46" width="27" height="5.5" rx="2.7" fill="${SNOW}"/>
</g>`;
const tree = (x) => `<g transform="translate(${x} 0)">
  <rect x="33" y="114" width="10" height="16" fill="#6b4423"/>
  <polygon points="38,18 12,62 64,62" fill="#23854c"/><polygon points="38,40 6,90 70,90" fill="#1c7240"/><polygon points="38,66 0,124 76,124" fill="#165e35"/>
  <path d="M19 56q19 10 38-2M12 84q26 12 52-2M7 116q31 12 63-4" stroke="#e8c766" stroke-width="1.6" fill="none"/>
  <circle cx="26" cy="50" r="3.2" fill="${RED}"/><circle cx="49" cy="58" r="3.2" fill="${GOLD}"/><circle cx="20" cy="80" r="3.2" fill="${GOLD}"/>
  <circle cx="55" cy="86" r="3.2" fill="${RED}"/><circle cx="33" cy="101" r="3.2" fill="${SNOW}"/><circle cx="15" cy="114" r="3.2" fill="${RED}"/><circle cx="61" cy="116" r="3.2" fill="${GOLD}"/>
  <g class="xmas-fp-scene__tw"><circle cx="33" cy="46" r="1.7" fill="#fff4c8"/><circle cx="44" cy="72" r="1.7" fill="#ff6b6b"/><circle cx="26" cy="94" r="1.7" fill="#fff4c8"/><circle cx="51" cy="104" r="1.7" fill="#ff6b6b"/><circle cx="41" cy="119" r="1.7" fill="#fff4c8"/></g>
  <path d="M38 6l3 7 7.5.6-5.7 4.9 1.8 7.3L38 21.9l-6.6 3.9 1.8-7.3-5.7-4.9 7.5-.6z" fill="${GOLD}"/>
</g>`;
const ground = `<path d="M0 140v-12c20-6 40 2 60-2s40-4 60 1 40 3 60-2 40-3 60 3v12z" fill="${SNOW}"/><path d="M0 128c20-6 40 2 60-2s40-4 60 1 40 3 60-2 40-3 60 3" stroke="${SHADE}" fill="none"/>`;
const ORDERS = [[gifts, snowman, tree], [snowman, tree, gifts], [tree, gifts, snowman]];
const scene = (i) => `<svg viewBox="0 0 240 140" focusable="false">${ORDERS[i % 3].map((f, k) => f(4 + k * 78)).join('')}${ground}</svg>`;

/** @returns {() => void} cleanup */
export function setupFlashPlays(kit, { pointer, scenes = true }) {
  const cleanups = [];
  const cards = [...document.querySelectorAll('.fp-play')];
  // (at the New Year only the lights: no scene in the snow, the owner's call, 13 Dec)
  if (scenes) cards.forEach((card, i) => {
    const el = document.createElement('span');
    el.className = 'xmas-fp-scene';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = scene(i);
    card.classList.add('xmas-fp-card');
    card.append(el);
    cleanups.push(() => { el.remove(); card.classList.remove('xmas-fp-card'); });
  });
  if (cards.length) cleanups.push(setupCardLights(cards, { ...kit, pointer: { add: (h) => pointer.add(h, 24) }, at: 0, span: [0.58, 1] }).dispose);
  // the calendar: three shallow swags along its top (over its spiral, clear of the first week), the ends hanging
  const face = document.querySelector('[data-fp-cal] .fp-desk__face');
  if (face) {
    cleanups.push(setupTinsel(face, (w, h) => ({
      swags: scallops(-10, -6, w + 10, -6, 3, Math.min(9, h * 0.03)),
      ends: [[-10, -6, h * 0.44], [w + 10, -6, h * 0.3]],
    }), { ...kit, pointer: { add: (h) => pointer.add(h, 25) }, className: 'xmas-tinsel--cal' }));
  }
  // the coming-soon sign, as a still
  const sign = document.querySelector('.soon__sign');
  if (sign) {
    cleanups.push(setupTinsel(sign, (w, h) => ({
      swags: scallops(-8, 2, w + 8, 2, 3, Math.min(16, h * 0.08)),
      ends: [[-8, 2, h * 0.55], [w + 8, 2, h * 0.55]],
    }), { ...kit, pointer: { add: (h) => pointer.add(h, 25) }, className: 'xmas-tinsel--sign' }));
  }
  return () => cleanups.forEach((c) => c());
}
