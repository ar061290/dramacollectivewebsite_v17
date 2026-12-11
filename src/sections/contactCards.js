// The leads' contact cards, on Contact us and on Become a sponsor (the list is written into both
// pages by tools/pages/build.mjs, between <!-- site:contacts --> markers): the follow-spot lights
// them, each leans toward the pointer, and "Send a message" opens the popup that writes to that lead
// (src/sections/contactMessage.js); a spark goes off on the card as it opens.
import { followSpot } from '../site/spotlight.js';
import { tilt } from '../site/tilt.js';
import { loadLottie, freeze } from '../animations/lottie.js';
import { setupContactMessages } from './contactMessage.js';

/**
 * @param {object} o
 * @param {boolean} o.reduced   reduced motion: no tilt, and the spark shows as a still
 * @returns {() => void}        cleanup
 */
export function setupContactCards({ reduced }) {
  const list = document.querySelector('.contact-cards');
  if (!list) return () => {};
  const cleanups = [];
  cleanups.push(followSpot(list, { reduced }).dispose);
  cleanups.push(setupContactMessages());
  for (const card of list.querySelectorAll('.contact-card')) {
    cleanups.push(tilt(card, { reduced, max: 5 }));
    const button = card.querySelector('[data-write]');
    if (!button) continue;
    let spark = null, alive = true;
    loadLottie(card.querySelector('[data-spark]'), 'spark').then((a) => {
      if (alive) spark = a; else a?.destroy();
    });
    const onWrite = () => { if (reduced) freeze(spark, 20); else spark?.goToAndPlay(0, true); };
    button.addEventListener('click', onWrite);
    cleanups.push(() => {
      alive = false;
      button.removeEventListener('click', onWrite);
      spark?.destroy();
    });
  }
  return () => cleanups.forEach((c) => c());
}
