// The advent calendars on the site (src/season/advent/), set up by the season (src/season/christmas.js,
// src/season/newyear.js) on every page: a button in the top bar, beside the music's, that opens the
// season's calendar over the page (made the first time it is pressed); a gold dot on it while today's door
// is waiting. On the home page the calendar is also an act of its own (#advent, written in when the site
// is built: tools/pages/build.mjs), brought to life here. Not on the IA tracker and To do pages (their
// bare top bar: the logo and the theme switch alone).

import { openedDoors, todaysDoor } from './state.js';

const LABEL = { christmas: 'Advent calendar', newyear: 'New Year calendar' };
const ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.8" y="4" width="14.4" height="13.2" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.8 8h14.4M6.6 2.4v3.2M13.4 2.4v3.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M10 9.6l1.05 2.1 2.3.33-1.67 1.62.4 2.3L10 14.86l-2.07 1.09.4-2.3-1.68-1.62 2.31-.33z" fill="currentColor"/></svg>';
const CLOSE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

/**
 * @param {{ season: 'christmas'|'newyear', reduced?: boolean }} opts
 * @returns {() => void} undo
 */
export function setupAdvent({ season, reduced = false }) {
  if (!LABEL[season]) return () => {};
  const cleanups = [];
  let gone = false;

  // the home page's act
  const home = document.querySelector(`.advent-act .advent[data-advent="${season}"]`);
  if (home) {
    import('./calendar.js').then((m) => { if (!gone) cleanups.push(m.bindAdvent(home, { reduced }).dispose); })
      .catch((err) => console.warn('The advent calendar could not start.', err));
  }

  // the button in the top bar, and the pop-up
  const tools = document.querySelector('.topbar__tools');
  if (tools && !document.body.classList.contains('page--bare')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-btn advent-toggle';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-label', LABEL[season]);
    btn.title = LABEL[season];
    btn.innerHTML = ICON;
    const music = tools.querySelector('[data-music-toggle]');
    if (music) music.before(btn); else tools.prepend(btn);
    const badge = () => {
      const t = todaysDoor(season);
      btn.classList.toggle('has-new', !!t && !openedDoors(season).has(t));
    };
    badge();
    document.addEventListener('dc:advent-door', badge);

    let dialog = null, bound = null, loading = null;
    const make = () => loading || (loading = Promise.all([import('./markup.js'), import('./calendar.js')]).then(([mk, cal]) => {
      dialog = document.createElement('dialog');
      dialog.className = 'advent-pop';
      dialog.setAttribute('aria-labelledby', 'advent-pop-title');
      dialog.innerHTML = `<div class="advent-pop__inner"><button class="icon-btn advent-pop__close" type="button" aria-label="Close" data-advent-pop-close>${CLOSE}</button>${mk.adventHeading(season, { id: 'advent-pop-title' })}${mk.adventHTML(season)}</div>`;
      document.body.append(dialog);
      bound = cal.bindAdvent(dialog.querySelector('.advent'), { reduced });
      dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-advent-pop-close]')) dialog.close(); });
      // (closed by any means, watched on its open attribute: the season's canvas goes back, the button has
      // the focus again)
      new MutationObserver(() => { cal.adventLayer(); if (!dialog.open) btn.focus({ preventScroll: true }); })
        .observe(dialog, { attributes: true, attributeFilter: ['open'] });
      return cal;
    }));
    const onPress = () => {
      make().then((cal) => {
        if (gone || dialog.open) return;
        dialog.showModal();
        dialog.querySelector('.advent-pop__inner').scrollTop = 0;
        bound.focusToday();
      }).catch((err) => console.warn('The advent calendar could not open.', err));
    };
    btn.addEventListener('click', onPress);
    cleanups.push(() => {
      btn.removeEventListener('click', onPress);
      document.removeEventListener('dc:advent-door', badge);
      bound?.dispose();
      dialog?.remove();
      btn.remove();
    });
  }

  return () => { gone = true; cleanups.forEach((f) => f()); };
}
