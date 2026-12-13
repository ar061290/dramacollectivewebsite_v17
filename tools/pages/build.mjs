// The shared parts of every page, written into each HTML file between marker comments:
//   <!-- site:head -->    icon, fonts, styles, import map, the theme and curtain check before paint
//   <!-- site:header -->  skip link, the curtain veil (page transitions) and the top bar
//   <!-- site:stage -->   the star sky and the drawn cursor (pages other than the home page,
//                         which has its own stage)
//   <!-- site:footer -->  the curtain-call footer
//   <!-- site:links -->   index.html only: the footer's columns, as the last act (they dock into the
//                         footer as it rises)
//   <!-- site:team -->    team.html only: the core team's cards, from content/team.json
//   <!-- site:contacts --> contact.html and sponsor.html (beside the tiers): who to write to (CONTACTS)
//   <!-- site:pubbanner --> the publication and its reading pages: the banner along the bottom
//   <!-- site:writers --> writers.html only: the writers' cards, issue by issue (writersMonths)
//   <!-- site:issue -->   index.html only: act three's pieces, the newest issue's (homeIssue)
//   <!-- site:gallery --> gallery.html only: the events, a row each (gallery)
//   <!-- site:flash-plays-side --> flash-plays.html only: beside its opening, the year's calendar, the
//                         countdown and the most recent play's pictures, from content/flash-plays.json
//   <!-- site:flash-plays --> flash-plays.html only: the plays on the bill (flashPlays, both)
// It also writes the publication's reading pages whole (READING, below): each piece that is out
// (piece-<slug>.html, from src/publication/pieces-data.js and the piece's text in
// content/pieces/<slug>.html), the editor's note (editors-note.html, from content/editors-note.html),
// all the pieces (pieces.html) and each issue's own page (issue-<month>-<year>.html); and each
// writer's own page (writer-<slug>.html, from content/writers.json, content/team.json and the
// pieces' data).
// Run after editing this file, content/team.json, content/writers.json, content/pieces/,
// content/editors-note.html or the pieces' data:  npm run pages
// Each file keeps its own line endings.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { PIECES, PUBLISHED, pieceHref, issueHref, EDITORS_NOTE } from '../../src/publication/pieces-data.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJSON = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));

// The publication's writers (content/writers.json), each with what their pages need: their photo
// and introduction (their own, or else the core team's, content/team.json, where they are on it),
// the name to call them by, their role on the team, their page and their pieces (found by the name
// printed on them), and the colour of their first piece, for the placeholder tile of a writer whose
// photo has not come in yet (the mark on a tile, as the upcoming list's: src/publication/cards.js).
const TEAM_PEOPLE = readJSON('content/team.json').people;
export const WRITERS = readJSON('content/writers.json').writers.map((w) => {
  const t = w.team ? TEAM_PEOPLE.find((p) => p.id === w.team) : null;
  if (w.team && !t) throw new Error(`content/writers.json: ${w.name}: no "${w.team}" in content/team.json`);
  // (the editor's note is one of its writer's pieces here, though not one of the issue's)
  const pieces = [...PIECES, EDITORS_NOTE].filter((p) => p.author === w.name);
  return {
    ...w,
    first: w.first ?? w.name.split(/\s+/)[0],
    role: t?.role ?? null,
    photo: w.photo ?? (t?.photo ? `assets/team/${t.photo}.webp` : null),
    intro: w.intro ?? t?.intro ?? null,
    href: `./writer-${w.slug}.html`,
    pieces,
    tone: pieces[0]?.tone ?? 1,
  };
});
const writerNamed = (name) => WRITERS.find((w) => w.name === name);

// The pages. In the top bar: About us, Core team, Our outputs (a menu that drops on hover, focus or
// click) and Contact us. Apply now and Become a sponsor are the buttons; they stay on screen when the
// rest of the bar glides up out of view (src/animations/nav.js), and fly down to their own spot on a
// page that has one (src/site/flyin.js). The footer lists every page, the outputs under their own
// heading.
export const OUTPUTS = [
  { key: 'publication', href: './publication.html', label: 'The publication' },
  { key: 'production', href: './production.html', label: 'The production' },
  { key: 'flash-plays', href: './flash-plays.html', label: 'Flash plays' },
  { key: 'workshops', href: './workshops.html', label: 'Workshops' },
  { key: 'outreach', href: './outreach.html', label: 'Social outreach' },
];
const ABOUT = { key: 'about', href: './about.html', label: 'About us' };
const TEAM = { key: 'team', href: './team.html', label: 'Core team' };
const CONTACT = { key: 'contact', href: './contact.html', label: 'Contact us' };
const HOME = { key: 'home', href: './index.html', label: 'Home' };
const CTA = { key: 'sponsor', href: './sponsor.html', label: 'Become a sponsor' };
// Apply now: the roles and the Collective's application form (a Fillout form)
const APPLY = { key: 'apply', href: './apply.html', label: 'Apply now' };
// the Gallery: the events in pictures (content/gallery.json); in the bar beside the light switch on a
// laptop, under Instagram in the Menu, and in the footer with the Collective's pages
const GALLERY = { key: 'gallery', href: './gallery.html', label: 'Gallery' };
export const NAV = [ABOUT, TEAM, ...OUTPUTS, CONTACT];

// The Collective's Instagram. TODO: the handle (it was not given; this opens Instagram itself).
export const INSTAGRAM = { href: 'https://www.instagram.com/', label: 'Instagram' };
// Who to write to (Contact us and the footer)
export const CONTACTS = [
  { name: 'Aadi Ramnani', role: 'President', email: 'aadir6405@students.chirec.ac.in' },
  { name: 'Aripra Sharma', role: 'Executive President', email: 'aripras111460@students.chirec.ac.in' },
];

// The publication's reading pages, written whole by build() (readingPage, below): one per piece that
// is out, in reading order, then the editor's note and the page of all the pieces, and each issue's
// own page (its pieces round a spotlight: issuePage). Each key is the page's own (vite.config.js keys
// its inputs by them, so they must not repeat).
const ISSUES = [...new Set(PUBLISHED.map((p) => p.issue))];
const READING = [
  ...PUBLISHED.map((p) => ({ file: pieceHref(p).slice(2), key: `piece-${p.slug}`, piece: p })),
  { file: 'editors-note.html', key: 'editors-note' },
  { file: 'pieces.html', key: 'pieces' },
  ...ISSUES.map((issue) => ({ file: issueHref(issue).slice(2), key: issueHref(issue).slice(2, -5), issue })),
];

// the Gallery's events (content/gallery.json, checked by readGallery below), each with its own page
const GALLERY_EVENTS = readGallery().events;
const galleryHref = (e) => `./gallery-${e.key}.html`;

export const PAGES = [
  { file: 'index.html', key: 'home' },
  ...NAV.map((n) => ({ file: n.href.slice(2), key: n.key })),
  { file: 'sponsor.html', key: 'sponsor' },
  { file: APPLY.href.slice(2), key: APPLY.key },
  { file: GALLERY.href.slice(2), key: GALLERY.key },
  // the page not found: the coming-soon pages' curtain, NOT FOUND on its board, and four ways on;
  // GitHub Pages serves it for any address on the site that has no page
  { file: '404.html', key: 'notfound' },
  // each event's own page (written whole from content/gallery.json, galleryEventPage below)
  ...GALLERY_EVENTS.map((e) => ({ file: galleryHref(e).slice(2), key: `gallery-${e.key}`, galleryEvent: e })),
  // the publication's own pages, reached from it and not from the menu: its reading pages (each
  // piece, the editor's note, all the pieces; written whole by this file, READING below), Meet our
  // writers and each writer's own page (written whole, writerPage below), Apply to be a writer (with
  // the site's top bar and stars, as a page of the site's own), and, coming soon for now, the
  // newsletter
  ...READING.map(({ file, key }) => ({ file, key, reading: true })),
  { file: 'writers.html', key: 'writers' },
  ...WRITERS.map((w) => ({ file: w.href.slice(2), key: `writer-${w.slug}`, writer: w })),
  { file: 'write.html', key: 'write' },
  { file: 'newsletter.html', key: 'newsletter' },
  // the stage planner, opened from The production: a full-screen app with its own top bar (no
  // shared parts are written into it; it is listed here so Vite builds it)
  { file: 'stage-planner.html', key: 'planner' },
  // the owner's own to-do list: built and given the shared parts like any page, but linked from
  // nowhere (no menu, footer or page points at it) and marked noindex; opened by its address alone
  { file: 'todo.html', key: 'todo' },
  // Aadi's IA tracker, for the team: unlisted and noindex in the same way, its ticks from content/ia.json
  { file: 'ia.html', key: 'ia' },
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const current = (key, page) => (key === page ? ' aria-current="page"' : '');
const link = (n, page, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${n.href}"${current(n.key, page)}>${n.label}</a>`;
const ICON_INSTAGRAM = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.6" y="2.6" width="14.8" height="14.8" rx="4.3" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="10" cy="10" r="3.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="14.6" cy="5.4" r="1" fill="currentColor"/></svg>';

// The four faces every page paints with are preloaded (the top bar and buttons in Lato, the
// headings in Raung, the body in Open Sans): they arrive with the page rather than after its
// first layout asks for them, and document.fonts.ready waits for them, so the text reveals split
// their lines on the real type (SplitText used to split on the fallback, then split again).
// Field measurements (src/util/field.js) go to FIELD_ENDPOINT when the pages are written with it set
// (FIELD_ENDPOINT=https://… node tools/pages/build.mjs); without it the pages carry no endpoint and
// nothing is sent. FIELD_SAMPLE (0-1) is the share of visits that report: one in ten unless set (the
// Pages workflow passes both from the repository's variables; tools/field/README.md).
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const FIELD = process.env.FIELD_ENDPOINT ? `<meta name="dc-field" content="${attr(process.env.FIELD_ENDPOINT)}">
  <meta name="dc-field-sample" content="${attr(process.env.FIELD_SAMPLE || '0.1')}">
  ` : '';
const head = () => `${FIELD}<link rel="icon" href="./assets/brand/mark-gold-144.png">
  <link rel="preload" href="./assets/fonts/Raung-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="./assets/fonts/Lato-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="./assets/fonts/Lato-700.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="./assets/fonts/OpenSans-400.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="./src/styles/main.css">
  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin data-dc-live>
  <!-- the page a link points at is fetched when the pointer settles on it or presses it (prefetch,
       never prerender: a prerendered page would miss the curtain's hand-off), so the velvet closes
       onto a page that is already here -->
  <script type="speculationrules">
  { "prefetch": [{ "source": "document", "where": { "and": [{ "href_matches": "/*" }, { "not": { "selector_matches": "[target], [download], [href^='#']" } }] }, "eagerness": "moderate" }] }
  </script>
  <!-- Bare-module map for running without a build step (any static server). Vite resolves the same
       specifiers from node_modules and ignores this map. Keep the versions in step with package.json. -->
  <script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/",
      "gsap": "https://cdn.jsdelivr.net/npm/gsap@3.13.0/index.js",
      "gsap/": "https://cdn.jsdelivr.net/npm/gsap@3.13.0/",
      "lottie-web/build/player/lottie_light.js": "https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie_light.js/+esm"
    }
  }
  </script>
  <script>
    // arriving through the curtain (src/site/transition.js): it starts closed and opens on this page
    try { if (sessionStorage.getItem('dc-veil') === '1') { sessionStorage.removeItem('dc-veil'); document.documentElement.classList.add('is-veiled'); } } catch (e) {}
    // the owner's trial switches for changes that would show (README: Trial switches): ?flags=a,b turns
    // them on in this browser, ?flags= turns them off; each is a class, flag-<name>, on <html>
    try { var fm = /[?&]flags=([^&#]*)/.exec(location.search), fl = fm ? decodeURIComponent(fm[1]) : (localStorage.getItem('dc-flags') || ''); if (fm) { if (fl) localStorage.setItem('dc-flags', fl); else localStorage.removeItem('dc-flags'); } fl.split(',').forEach(function (n) { if (/^[a-z0-9-]+$/.test(n)) document.documentElement.classList.add('flag-' + n); }); } catch (e) {}
    document.documentElement.classList.add('has-js');
    // the season (README: Seasons), by the visitor's own date: Christmas from 1 to 25 December, the New
    // Year from 26 December to 1 January, the usual theme the rest of the year, every year; on <html>
    // as data-season before the first paint (src/season/). ?season=christmas, newyear or off previews
    // one in this tab from here on; ?season=auto goes back to the date
    try {
      var sm = /[?&]season=([a-z]*)/.exec(location.search), sp = sm ? sm[1] : sessionStorage.getItem('dc-season');
      if (sm) { if (sp && sp !== 'auto') sessionStorage.setItem('dc-season', sp); else { sessionStorage.removeItem('dc-season'); sp = ''; } }
      var sd = new Date(), smo = sd.getMonth(), sda = sd.getDate();
      var sn = sp ? (sp === 'off' ? '' : sp) : smo === 11 && sda <= 25 ? 'christmas' : (smo === 11 || (smo === 0 && sda === 1)) ? 'newyear' : '';
      if (sn === 'christmas' || sn === 'newyear') document.documentElement.dataset.season = sn;
      // (at New Year, the metal of the bands, gold or silver, picked afresh each time a page loads: newyear.css)
      if (sn === 'newyear') document.documentElement.dataset.nyMetal = Math.random() < 0.5 ? 'gold' : 'silver';
    } catch (e) {}
    // the theme before the first paint: ?theme=light or ?theme=dark in the address, for this tab from
    // here on (?theme=auto forgets it), else the visitor's saved choice, else the dark theatre. At
    // Christmas the switch is put away (christmas.css) and the saved choice waits for the season to end:
    // the dark theatre, unless the address asks for light
    try {
      var tm = /[?&]theme=([a-z]*)/.exec(location.search), tq = tm ? tm[1] : sessionStorage.getItem('dc-theme-tab');
      if (tm) { if (tq === 'light' || tq === 'dark') sessionStorage.setItem('dc-theme-tab', tq); else { sessionStorage.removeItem('dc-theme-tab'); tq = ''; } }
      var t = tq || (document.documentElement.dataset.season === 'christmas' ? 'dark' : localStorage.getItem('dc-theme'));
      if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    } catch (e) {}
    // the device's tier (README: Tiers), on <html> before the first paint so that styles can follow it too:
    // tier-phone on every touch screen (no hover, a coarse pointer); tier-lite as well on a device short of
    // memory or cores: a touch screen reading 4 GB or less (Chrome rounds down to a power of two: a 4-6 GB
    // phone reads 4) or 4 cores or fewer, or another device reading 4 GB and 4 cores or less, or 2 GB or
    // less. ?flags=full turns both off (the full experience anywhere), ?flags=lite forces lite.
    try {
      var hc = document.documentElement.classList, mm = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
      if (!hc.contains('flag-full')) {
        var touch = mm('(hover: none) and (pointer: coarse)'), mem = navigator.deviceMemory || 0, cores = navigator.hardwareConcurrency || 0;
        if (touch) hc.add('tier-phone');
        if (hc.contains('flag-lite') || (touch ? (mem && mem <= 4) || (cores && cores <= 4) : (mem && mem <= 2) || (mem && mem <= 4 && cores && cores <= 4))) hc.add('tier-lite');
        // or the frame governor found this device's frames slow earlier in the visit (src/util/governor.js)
        try { if (sessionStorage.getItem('dc-lite') === '1') hc.add('tier-lite'); } catch (e) {}
      }
    } catch (e) {}
    // the failsafe (README): dcFailsafe() shows the page as it is without script (no loader, no closed
    // curtain, the intro's parts shown, the scroll free), for a page whose own script failed before it was
    // up; and if that script has not even started 8 s after the page has loaded (a browser without
    // modules or import maps, a script that did not arrive), it is called then
    // (the page's script sets window.dcBooted as it starts and window.dcUp once the page is up: flags, not
    // performance marks, which some privacy settings hide from scripts)
    window.dcFailsafe = function () {
      var c = document.documentElement.classList; if (c.contains('is-failsafe')) return;
      c.remove('has-js', 'is-loading', 'is-intro', 'is-veiled'); c.add('is-failsafe');
      try { if (window.dcLoader) window.dcLoader.stop(); } catch (e) {}
      // the curtain, taken over by the page's script with inline styles on arrival: back to its open place
      document.querySelectorAll('.veil, .veil__half').forEach(function (v) { v.style.transform = ''; v.style.pointerEvents = ''; });
    };
    addEventListener('load', function () { setTimeout(function () { if (!window.dcBooted) window.dcFailsafe(); }, 8000); });
  </script>`;

// the writers' own pages (Meet our writers, a writer's page, Apply to be a writer) have no Apply now in
// the bar: the way in there is Become a writer, in the publication's banner along the bottom
const WRITER_PAGES = (page) => page === 'writers' || page === 'write' || page.startsWith('writer-');

const header = (page) => {
  const inOutputs = OUTPUTS.some((o) => o.key === page);
  return `<a class="skip-link" href="#main">Skip to content</a>

  <div class="veil" aria-hidden="true">
    <div class="veil__half veil__half--l"></div>
    <div class="veil__half veil__half--r"></div>
  </div>

  <header class="topbar" data-topbar>
    <span class="topbar__ground" aria-hidden="true"></span>
    <a class="topbar__brand" href="${page === 'home' ? '#top' : './index.html'}" aria-label="The Drama Collective, ${page === 'home' ? 'back to top' : 'home'}">
      <span class="topbar__mark" data-lottie="mask-mark"><img src="./assets/brand/mark-gold-144.png" alt="" width="48" height="48"></span>
      <span class="topbar__word"><span>The Drama</span> <span>Collective</span></span>
    </a>
${WRITER_PAGES(page) ? '' : `    <a class="btn btn--inverse btn--sm topbar__apply" href="${APPLY.href}"${current(APPLY.key, page)} data-topbar-keep>${APPLY.label}</a>
`}    <nav class="topbar__nav" aria-label="Main">
      <ul class="topbar__links">
        <li>${link(ABOUT, page)}</li>
        <li>${link(TEAM, page)}</li>
        <li class="topbar__group" data-dropdown>
          <button class="topbar__group-toggle${inOutputs ? ' is-current' : ''}" type="button" aria-expanded="false" aria-controls="outputs-menu">Our outputs<svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <ul class="topbar__dropdown" id="outputs-menu" data-dropdown-menu>
${OUTPUTS.map((o) => `            <li>${link(o, page)}</li>`).join('\n')}
          </ul>
        </li>
        <li>${link(CONTACT, page)}</li>
      </ul>
      <span class="topbar__glint" aria-hidden="true"></span>
    </nav>
    <div class="topbar__tools">
      <a class="icon-btn" href="${INSTAGRAM.href}" target="_blank" rel="noopener" aria-label="The Drama Collective on Instagram" title="Instagram">${ICON_INSTAGRAM}</a>
      <button class="icon-btn music-toggle" type="button" aria-pressed="false" aria-label="Music" aria-keyshortcuts="K" title="Play music (K)" data-music-toggle>
        <span class="music-bars" aria-hidden="true"><svg class="bar" viewBox="0 0 20 20"><rect x="2.5" y="8" width="2.2" height="9"/></svg><svg class="bar" viewBox="0 0 20 20"><rect x="6.9" y="3" width="2.2" height="14"/></svg><svg class="bar" viewBox="0 0 20 20"><rect x="11.3" y="6" width="2.2" height="11"/></svg><svg class="bar" viewBox="0 0 20 20"><rect x="15.7" y="9" width="2.2" height="8"/></svg></span>
      </button>
      <button class="icon-btn theme-toggle" type="button" aria-pressed="false" aria-label="Light mode" title="House lights" data-theme-toggle>
        <svg class="theme-toggle__sun" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="currentColor"/><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M10 1.8v2.1M10 16.1v2.1M1.8 10h2.1M16.1 10h2.1M4.2 4.2l1.5 1.5M14.3 14.3l1.5 1.5M4.2 15.8l1.5-1.5M14.3 5.7l1.5-1.5"/></g></svg>
        <svg class="theme-toggle__moon" viewBox="0 0 20 20" aria-hidden="true"><path d="M15.9 12.6A6.6 6.6 0 0 1 7.4 4.1a6.6 6.6 0 1 0 8.5 8.5Z" fill="currentColor"/></svg>
      </button>
      <a class="btn btn--secondary btn--sm topbar__gallery" href="${GALLERY.href}"${current(GALLERY.key, page)}>${GALLERY.label}</a>
    </div>
    <button class="topbar__menu" type="button" aria-expanded="false" aria-controls="menu-sheet" data-menu-toggle>Menu</button>
    <a class="btn btn--inverse btn--sm topbar__cta" href="${CTA.href}"${current(CTA.key, page)} data-topbar-keep>${CTA.label}</a>
    <div class="topbar__sheet" id="menu-sheet" data-menu-sheet>
      <ul>
${[HOME, ABOUT, TEAM].map((n) => `        <li>${link(n, page)}</li>`).join('\n')}
        <li class="topbar__sheet-group"><span class="eyebrow">Our outputs</span>
          <ul>
${OUTPUTS.map((o) => `            <li>${link(o, page)}</li>`).join('\n')}
          </ul>
        </li>
${[CONTACT, APPLY, CTA].map((n) => `        <li>${link(n, page)}</li>`).join('\n')}
        <li><a href="${INSTAGRAM.href}" target="_blank" rel="noopener"><span class="ig-word">${INSTAGRAM.label}</span></a></li>
        <li>${link(GALLERY, page)}</li>
      </ul>
    </div>
  </header>`;
};

// The star sky and the drawn cursor. The reading pages have no sky (nothing to keep it going on a
// page made to be read): only the cursor, with its glow everywhere (html.is-glow-everywhere); all the
// pieces and an issue's page, their rings among the stars, have the sky.
const stage = (stars = true) => `${stars ? `<div class="stage" aria-hidden="true">
    <canvas class="stage__stars"></canvas>
  </div>

  ` : ''}<div class="cursor" aria-hidden="true">
    <span class="cursor__glow"></span>
    <svg class="cursor__star" viewBox="-12 -17 24 34" focusable="false"><path class="cursor__star-plain" d="M0 -10C1 -2 2 -1 10 0 2 1 1 2 0 10 -1 2 -2 1 -10 0 -2 -1 -1 -2 0 -10Z"/><path class="cursor__star-text" d="M0 -15C0.66 -3 1.32 -1.5 6.6 0 1.32 1.5 0.66 3 0 15 -0.66 3 -1.32 1.5 -6.6 0 -1.32 -1.5 -0.66 -3 0 -15Z"/></svg>
  </div>`;

// The footer's columns: every page in them, the outputs under their own heading, and who to write
// to. `pad` is the indent of the <nav> line; `cls` an extra class. `dock`: the home page's last act,
// whose columns each travel to their own place in the footer (data-dock-col, src/sections/dock.js)
// and each keep the sky clear of themselves on the way (data-mask).
const pageLinks = (page, pad = '      ', cls = '', dock = false) => {
  const i = (n) => pad + '  '.repeat(n);
  const col = (name) => (dock ? ` data-dock-col="${name}" data-mask` : '');
  return `<nav class="curtain__links${cls ? ` ${cls}` : ''}" aria-label="All pages">
${i(1)}<div class="curtain__col"${col('collective')}>
${i(2)}<p class="eyebrow">The Collective</p>
${i(2)}<ul>
${[HOME, ABOUT, TEAM, GALLERY, CONTACT, APPLY, CTA].map((n) => `${i(3)}<li>${link(n, page)}</li>`).join('\n')}
${i(2)}</ul>
${i(1)}</div>
${i(1)}<div class="curtain__col"${col('outputs')}>
${i(2)}<p class="eyebrow">Our outputs</p>
${i(2)}<ul>
${OUTPUTS.map((o) => `${i(3)}<li>${link(o, page)}</li>`).join('\n')}
${i(3)}<li><a href="./stage-planner.html">Stage planner</a></li>
${i(2)}</ul>
${i(1)}</div>
${i(1)}<div class="curtain__col curtain__col--contact"${col('contact')}>
${i(2)}<p class="eyebrow">Write to us</p>
${i(2)}<ul>
${CONTACTS.map((c) => `${i(3)}<li><span class="curtain__who">${esc(c.name)}, ${esc(c.role)}</span><a href="mailto:${c.email}">${c.email}</a></li>`).join('\n')}
${i(3)}<li><a class="curtain__social" href="${INSTAGRAM.href}" target="_blank" rel="noopener">${ICON_INSTAGRAM}<span class="ig-word">${INSTAGRAM.label}</span></a></li>
${i(2)}</ul>
${i(1)}</div>
${pad}</nav>`;
};

// Every page shows the mark; on the home page the stage's own logo flies down into it and hands over
// to it (Stage._placeVector), so the two are the same in the end. On the other pages the columns
// stand beside the mark. On the home page they are the last act (<!-- site:links --> in index.html):
// as the footer rises each is carried down into its own empty slot, in one row (who to write to, the
// Collective, its outputs, then the mark), in step with the logo (src/sections/dock.js), so the
// footer has no copy of its own there.
const footer = (page) => `<footer class="curtain${page === 'home' ? ' curtain--home' : ''}" id="contact" aria-label="${page === 'home' ? 'Credits' : 'Pages and contacts'}">
    <div class="curtain__grid">
${page === 'home'
    ? ['contact', 'collective', 'outputs'].map((k) => `      <div class="curtain__slot curtain__slot--${k}" data-dock-slot="${k}" aria-hidden="true"></div>`).join('\n')
      + '\n      <div class="curtain__mark" aria-hidden="true"><span class="curtain__emblem" data-tilt></span></div>'
    : `      <div class="curtain__mark" aria-hidden="true"><span class="curtain__emblem" data-tilt></span></div>\n      ${pageLinks(page)}`}
    </div>
    <div class="curtain__base">
      <div class="curtain__legal">
        <p class="legal">© 2026 The Drama Collective · CHIREC International School</p>
        <p class="credits">Music: “the smell of old books, reading, writing and studying (a dark academia playlist)”, <a href="https://www.youtube.com/@DarkEnigmatic68" rel="noopener">Dark Enigmatic</a>.</p>
      </div>
      <a class="endorsement" href="https://www.chirec.ac.in" rel="noopener">
        <img class="endorsement__logo" src="./assets/brand/chirec.webp" alt="CHIREC International School" width="475" height="140">
        <span>CHIREC International School: the No.&nbsp;1 school in Hyderabad and Telangana</span>
      </a>
    </div>
  </footer>`;

const DEPTS = [
  { key: 'leadership', label: 'Leadership' },
  { key: 'productions', label: 'Flash plays & production' },
  { key: 'finance', label: 'Finance' },
  { key: 'sponsorship', label: 'Sponsorship' },
  { key: 'design', label: 'Design' },
  { key: 'logistics', label: 'Logistics' },
  { key: 'marketing', label: 'Marketing & outreach' },
  { key: 'photography', label: 'Photography' },
  { key: 'workshops', label: 'Workshops & publication' },
];

const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

/** A WebP picture's size, read from its header (VP8 / VP8L / VP8X); `path` from the site's root. */
function webpSize(path) {
  const b = readFileSync(join(ROOT, path));
  const kind = b.toString('ascii', 12, 16);
  let w, h;
  if (kind === 'VP8 ') { w = b.readUInt16LE(26) & 0x3fff; h = b.readUInt16LE(28) & 0x3fff; }
  else if (kind === 'VP8L') { const v = b.readUInt32LE(21); w = (v & 0x3fff) + 1; h = ((v >> 14) & 0x3fff) + 1; }
  else { w = b.readUIntLE(24, 3) + 1; h = b.readUIntLE(27, 3) + 1; }
  return { w, h };
}

function team() {
  const { people } = JSON.parse(readFileSync(join(ROOT, 'content', 'team.json'), 'utf8'));
  const sizes = {}; // photo sizes, read once each
  const size = (photo) => sizes[photo] ?? (sizes[photo] = webpSize(join('assets', 'team', `${photo}.webp`)));
  const filters = `<div class="team-filter" role="group" aria-label="Show a department">
        <button class="team-filter__btn" type="button" aria-pressed="true" data-filter="all">Everyone</button>
${DEPTS.map((d) => `        <button class="team-filter__btn" type="button" aria-pressed="false" data-filter="${d.key}">${esc(d.label)}</button>`).join('\n')}
      </div>`;
  const cards = people.map((p) => {
    const title = p.name || p.role;
    const photo = p.photo
      ? (() => { const { w, h } = size(p.photo); return `<span class="member__photo"><img src="./assets/team/${p.photo}.webp" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></span>`; })()
      : `<span class="member__photo member__photo--initials"><span>${initials(p.name)}</span></span>`;
    const role = p.name && p.role ? `<span class="member__role">${esc(p.role)}</span>` : '';
    return `        <li class="member" data-dept="${p.dept}" data-flip-id="${p.id}">
          <button class="member__card" type="button" aria-haspopup="dialog" aria-controls="spotlight" data-member="${p.id}">
            ${photo}
            <span class="member__name">${esc(title)}</span>
            ${role}
          </button>
          <div class="member__intro" hidden>
${p.intro.map((t) => `            <p>${esc(t)}</p>`).join('\n')}
          </div>
        </li>`;
  }).join('\n');
  return `${filters}
      <ul class="team-grid" data-spot>
${cards}
      </ul>`;
}

// (`pad` is the indent of the markers the list is written between: its lines are indented under it)
// Each card's "Send a message" opens the popup after the list (messageAsk, below), on that lead.
function contacts(pad = '      ') {
  const cards = CONTACTS.map((c) => {
    const first = c.name.split(/\s+/)[0];
    return `${pad}  <li class="contact-card">
${pad}    <p class="eyebrow">${esc(c.role)}</p>
${pad}    <p class="contact-card__name">${esc(c.name)}</p>
${pad}    <a class="contact-card__email" href="mailto:${c.email}">${c.email.replace('@', '@<wbr>')}</a>
${pad}    <button class="btn btn--secondary btn--sm contact-card__send" type="button" data-write="${c.email}" aria-label="Send ${esc(first)} a message">Send a message</button>
${pad}    <span class="contact-card__spark" data-spark aria-hidden="true"></span>
${pad}  </li>`;
  });
  return `<ul class="contact-cards" data-spot>
${cards.join('\n')}
${pad}</ul>
${pad}${messageAsk(pad)}`;
}

// "Send a message" (Contact us, Become a sponsor, Apply now: src/sections/contactMessage.js): the popup
// that asks the subject, the message, the sender's name and how to reach them, and who it goes to (a
// switch: one lead, the other, or both; opened on the lead whose button it was, or on both). It goes
// by email (FormSubmit) to each one's address and, to Aadi, as a push to his phone too (the IA
// tracker's ntfy.sh topic, content/ia.json).
function messageAsk(pad = '') {
  const { remind } = readIA();
  const to = CONTACTS.map((c) => {
    const first = c.name.split(/\s+/)[0];
    const push = c.email === remind.email ? ` data-ntfy-topic="${esc(remind.ntfyTopic)}"` : '';
    return `      <label class="msg-ask__opt"><input type="radio" name="to" value="${c.email}" data-person="${esc(first)}"${push}><span>${esc(first)}</span></label>`;
  });
  return `<dialog class="ia-ask msg-ask" data-msg-ask aria-labelledby="msg-ask-title">
  <form class="ia-ask__inner" method="dialog" data-msg-form>
    <h2 class="ia-ask__title" id="msg-ask-title" data-msg-title>Send a message</h2>
    <fieldset class="msg-ask__to">
      <legend class="msg-ask__label">To</legend>
      <div class="msg-ask__switch">
${to.join('\n')}
      <label class="msg-ask__opt"><input type="radio" name="to" value="both"><span>Both</span></label>
      <span class="msg-ask__knob" aria-hidden="true"></span>
      </div>
    </fieldset>
    <label class="msg-ask__field"><span class="msg-ask__label">Subject</span><input class="ia-ask__input" name="subject" type="text" maxlength="120" required></label>
    <label class="msg-ask__field"><span class="msg-ask__label">Message</span><textarea class="ia-ask__input msg-ask__text" name="message" rows="5" maxlength="4000" required></textarea></label>
    <div class="msg-ask__pair">
      <label class="msg-ask__field"><span class="msg-ask__label">Your name</span><input class="ia-ask__input" name="from" type="text" autocomplete="name" maxlength="60" required></label>
      <label class="msg-ask__field"><span class="msg-ask__label">How to reach you</span><input class="ia-ask__input" name="reach" type="text" autocomplete="email" maxlength="120" placeholder="Email or phone" required></label>
    </div>
    <div class="ia-ask__actions">
      <button class="btn btn--inverse" type="submit" data-msg-send>Send the message</button>
      <button class="btn btn--ghost" type="button" data-msg-cancel>Cancel</button>
    </div>
  </form>
</dialog>
<div class="ia-toast" role="status" aria-live="polite" data-msg-toast></div>`.split('\n').map((l, i) => (i ? pad + l : l)).join('\n');
}

// ---- The publication: its banner and its reading pages ----

// The banner along the bottom of the screen (houseofheat's ticker), on the publication and each of
// its reading pages: the whole <aside>, the last thing in <main>, sticky to the bottom of the screen
// until it docks on the footer (src/styles/publication-banner.css). The mark; one line, which
// src/publication/ticker.js rolls round and round (copies of it, hidden from screen readers); the
// way to write for us, and beside it the top bar's own "Become a sponsor" (the bar is hidden on
// these pages). [data-mask] keeps the stars from under it in the publication's opening; never
// [data-fly] (src/site/flyin.js: a button kept in the bottom of the screen never arrives).
const PUB_LINE = 'India’s first independent, student-run theatre publication';
const WRITE = { href: './write.html', label: 'Become a writer' };
// (on Apply to be a writer itself, Become a writer goes to the form on the page)
const pubBanner = (page) => `<aside class="pub-ticker" data-pub-ticker aria-label="The publication">
      <div class="pub-ticker__bar" data-mask>
        <span class="pub-mark pub-ticker__mark" aria-hidden="true"></span>
        <div class="pub-ticker__strip">
          <p class="pub-ticker__track"><span class="pub-ticker__item">${PUB_LINE}</span></p>
        </div>
        <div class="pub-ticker__actions">
          <a class="pub-btn pub-ticker__cta" href="${page === 'write' ? '#apply-form' : WRITE.href}">${WRITE.label}</a>
          <a class="btn btn--inverse btn--sm pub-ticker__sponsor" href="${CTA.href}">${CTA.label}</a>
        </div>
      </div>
    </aside>`;

const MONTHS = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** "Oct 2026" as said in a sentence: "October 2026". */
const issueName = (issue) => issue.replace(/^([A-Z][a-z]{2})\b/, (m) => MONTHS[m] ?? m);
/** "Oct 2026" as a machine-readable month: "2026-10". */
const issueDate = (issue) => {
  const [m, y] = issue.split(' ');
  const i = Object.keys(MONTHS).indexOf(m);
  return i < 0 ? '' : `${y}-${String(i + 1).padStart(2, '0')}`;
};
/** A text of content/, set in at the given indent (blank lines stay blank). */
const content = (path, pad) => readFileSync(join(ROOT, 'content', path), 'utf8').replace(/\r\n/g, '\n').trimEnd()
  .split('\n').map((l) => (l ? pad + l : l)).join('\n');

// ---- The home page's act three, this month's publication (<!-- site:issue --> in index.html) ----
// The newest issue's pieces in their order, laid out after a magazine's front page: the first is the
// lead, on the issue's stage photo; the next four are a list, on the logo mark in
// its card's colours on the publication (.issue__tile in src/styles/layout.css); any more are named
// under them, beside the issue's cover (the issue's page again), over the links to the issue and the
// publication. Each piece in the list opens its own page; the lead, the cover and the issue's link
// open the issue's own page (issue-<month>-<year>.html), on the lead. An issue's pictures go in
// ISSUE_ART; an issue without them has the mark on a tile for its lead, and no cover.
const ISSUE_ART = {
  'Oct 2026': { photo: 'assets/publication/stage-photo-october-2026.webp', cover: 'assets/publication/cover-october-2026.webp' },
};
const ISSUE_LISTED = 4; // the pieces in the list under the lead

/** @param {{ toneOf: Function, byline: Function }} cards  the card helpers (src/publication/cards.js) */
function homeIssue({ toneOf, byline }, pad = '          ') {
  const issue = PUBLISHED.at(-1).issue;
  const art = ISSUE_ART[issue] ?? {};
  // the lead is the piece the issue's photo belongs to (its `photo` in pieces-data.js), so the
  // picture is never under someone else's piece; without one, the issue's first piece
  const pieces = PUBLISHED.filter((p) => p.issue === issue);
  const own = art.photo && pieces.find((p) => (p.photo?.src ?? p.photo) === art.photo);
  const lead = own || pieces[0];
  const rest = pieces.filter((p) => p !== lead);
  const listed = rest.slice(0, ISSUE_LISTED);
  const more = rest.slice(ISSUE_LISTED);
  const indent = (ls) => ls.map((l) => `  ${l}`);
  const lang = (p) => (p.lang ? ` lang="${esc(p.lang)}"` : '');
  const img = (src) => { const { w, h } = webpSize(src); return `<img src="./${esc(src)}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`; };
  const tile = (p, cls) => `<span class="issue__art ${cls} issue__tile" data-tone="${toneOf(p)}" aria-hidden="true"><span class="pub-mark"></span></span>`;
  const text = (p) => ['<span class="issue__text">', ...indent([
    ...(p.form ? [`<span class="issue__kicker">${esc(p.form)}</span>`] : []),
    `<span class="issue__title"${lang(p)}>${esc(p.title)}</span>`,
    `<span class="issue__by">${esc(byline(p))}</span>`,
  ]), '</span>'];
  const lines = [
    `<a class="issue__lead" href="${issueHref(issue)}#${lead.slug}">`,
    ...indent([art.photo ? `<span class="issue__art issue__art--photo" aria-hidden="true">${img(art.photo)}</span>` : tile(lead, 'issue__art--lead'), ...text(lead)]),
    '</a>',
    '<ol class="issue__list" data-stagger>',
    ...listed.flatMap((p) => indent(['<li>', ...indent([`<a class="issue__item" href="${pieceHref(p)}">`, ...indent([tile(p, 'issue__art--sm'), ...text(p)]), '</a>']), '</li>'])),
    '</ol>',
    // (the cover repeats the issue's link under it, so it is left out of the tab order and the reading)
    '<div class="issue__foot" data-stagger>',
    ...indent([
      ...(art.cover ? [`<a class="issue__cover" href="${issueHref(issue)}" tabindex="-1" aria-hidden="true">${img(art.cover)}</a>`] : []),
      '<div class="issue__also">',
      ...indent([
        ...(more.length ? [`<p class="issue__kicker">Also in the ${issueName(issue)} issue</p>`, '<ul class="issue__also-list">',
          ...indent(more.map((p) => `<li><a href="${pieceHref(p)}"><span class="issue__title"${lang(p)}>${esc(p.title)}</span> <span class="issue__by">${esc(byline(p))}</span></a></li>`)),
          '</ul>'] : []),
        `<a class="issue__more" href="${issueHref(issue)}">Read the ${MONTHS[issue.slice(0, 3)] ?? issue} issue</a>`,
        '<a class="issue__more" href="./publication.html">The publication</a>',
      ]),
      '</div>',
    ]),
    '</div>',
  ];
  return lines.map((l, i) => (i ? pad + l : l)).join('\n');
}

const ARROW_L = '<svg class="read__arrow" viewBox="0 0 14 10" aria-hidden="true" focusable="false"><path d="M13 5H1.5M5 1 1 5l4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ARROW_R = '<svg class="read__arrow" viewBox="0 0 14 10" aria-hidden="true" focusable="false"><path d="M1 5h11.5M9 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BACK = `<a class="read__back" href="./publication.html">${ARROW_L}<span>The publication</span></a>`;
const PUBLICATION = { href: './publication.html', label: 'The publication', sub: 'This month’s issue and what comes next', note: true };
const ALL = { href: './pieces.html', label: 'All the pieces', sub: 'Every piece we have published', note: true };

// The two large buttons at a reading page's end, each with where it goes under it: the previous
// piece on the left (or the publication), the next on the right (or all the pieces); and under them
// a small way to all the pieces, unless the right-hand button is that already.
const step = (side, to) => `<a class="read__step read__step--${side}" href="${to.href}"${to.rel ? ` rel="${to.rel}"` : ''}>
            <span class="pub-btn read__btn">${side === 'prev' ? ARROW_L : ''}<span>${esc(to.label)}</span>${side === 'next' ? ARROW_R : ''}</span>
            <span class="read__step-sub${to.note ? ' read__step-sub--note' : ''}">${esc(to.sub)}</span>
          </a>`;
const readEnd = (prev, next) => `<footer class="read__end">
        <nav class="read__nav" aria-label="More from the publication">
          ${step('prev', prev)}
          ${step('next', next)}
        </nav>${next === ALL ? '' : `
        <p class="read__all"><a href="${ALL.href}">${ALL.label}</a></p>`}
      </footer>`;

// The top of a reading page: the way back, the issue and form, the title (risen into place by the
// site's [data-reveal]), the piece's dek if it has one (a line under the title), who wrote it (a
// link to the writer's own page, where they have one) and the gold rule.
const authorLink = (name) => {
  const w = writerNamed(name);
  return w ? `<a class="read__author" href="${w.href}">${esc(name)}</a>` : `<span class="read__author">${esc(name)}</span>`;
};
const readHead = ({ issue, kind, title, dek, author: by }) => `<header class="read__head">
        ${BACK}
        <p class="pub-label read__kicker"><time datetime="${issueDate(issue)}">${esc(issue)}</time><span class="read__dot" aria-hidden="true"></span><span>${esc(kind)}</span></p>
        <h1 class="read__title" id="read-title" data-reveal>${esc(title)}</h1>${dek ? `
        <p class="read__dek">${esc(dek)}</p>` : ''}
        <p class="read__by">By ${authorLink(by)}</p>
        <span class="rule read__rule" aria-hidden="true"></span>
      </header>`;

const article = (head, figure, body, end) => `    <article class="read" aria-labelledby="read-title">
      ${head}${figure ? `\n      ${figure}` : ''}
      <div class="read__body">
${body}
      </div>
      ${end}
    </article>`;

/** A piece's page: its text (content/pieces/<slug>.html) in the reading layout. */
function piecePage(p) {
  const i = PUBLISHED.indexOf(p);
  const before = PUBLISHED[i - 1];
  const after = PUBLISHED[i + 1];
  const prev = before ? { href: pieceHref(before), label: 'Previous piece', sub: before.title, rel: 'prev' } : PUBLICATION;
  const next = after ? { href: pieceHref(after), label: 'Next piece', sub: after.title, rel: 'next' } : ALL;
  // a piece's picture, under its byline (its size from the file, so the page holds its place)
  const figure = p.photo
    ? (() => { const { w, h } = webpSize(p.photo.src); return `<figure class="read__figure"><img src="./${esc(p.photo.src)}" alt="${esc(p.photo.alt)}" width="${w}" height="${h}" decoding="async"></figure>`; })()
    : '';
  const kind = p.form.toLowerCase();
  return {
    title: p.title,
    // (the article by sound: "an essay", but "a one-act play", "a university ...")
    description: `${/^[aeiou]/i.test(kind) && !/^(one|uni|use|eu)/i.test(kind) ? 'An' : 'A'} ${kind} by ${p.author}, from the ${issueName(p.issue)} issue of The Drama Collective’s publication.`,
    source: `src/publication/pieces-data.js and content/pieces/${p.slug}.html`,
    main: article(readHead({ issue: p.issue, kind: p.form, title: p.title, dek: p.dek, author: p.author }), figure,
      content(`pieces/${p.slug}.html`, '        '), readEnd(prev, next)),
  };
}

/** The editor's note (content/editors-note.html), ending on the way into the issue (its own page). */
function editorsNotePage() {
  const n = PUBLISHED.filter((p) => p.issue === 'Oct 2026').length;
  return {
    title: 'Editor’s note',
    description: 'The editor’s note for the October 2026 issue of The Drama Collective’s publication, by Kodela Gautam.',
    source: 'content/editors-note.html',
    main: article(readHead({ issue: 'Oct 2026', kind: 'Editorial', title: 'Editor’s note', author: 'Kodela Gautam' }), '',
      content('editors-note.html', '        '),
      readEnd(PUBLICATION, { href: issueHref('Oct 2026'), label: 'Read the October issue', sub: `Its ${NUMBER_WORDS[n] ?? n} pieces`, rel: 'next' })),
  };
}

/** A piece's reading time in minutes: its words (content/pieces/<slug>.html) at 200 a minute, at least one. */
function readMinutes(p) {
  const text = readFileSync(join(ROOT, 'content', 'pieces', `${p.slug}.html`), 'utf8').replace(/<[^>]*>/g, ' ').replace(/&[#a-z0-9]+;/gi, ' ');
  return Math.max(1, Math.round(text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length / 200));
}

/**
 * An issue's own page (issue-<month>-<year>.html), after Bureau Nine's front page: its pieces round
 * a spotlight, one at a time, the first of them in it. Each piece in the spotlight is laid out as
 * Bureau Nine's is: a bar along the top with its title and Read now, its picture (the title large on
 * its colour, which the ring's front passes over), and a line under it with its writer, form, issue
 * and reading time. The page's script (src/pages/issue.js, src/publication/issue.js) stacks them in
 * the spotlight, rings their pictures round it and turns the ring with the wheel, a swipe or the
 * keys, round and round. Without scripts the cards are a grid. #<slug> opens on that piece. The way
 * back goes to the page the reader came from (the publication, without one). The issue's stage photo
 * is not here: it stays where the issue is opened from (the home page's lead, the publication's card).
 */
function issuePage(issue, { pieceMedia, toneOf, byline }) {
  const pieces = PUBLISHED.filter((p) => p.issue === issue);
  const month = MONTHS[issue.slice(0, 3)] ?? issue;
  const two = (n) => String(n).padStart(2, '0');
  const chev = (d) => `<svg viewBox="0 0 6 10" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const cards = pieces.map((p) => `            <li class="pub-piece iss__piece" data-tone="${toneOf(p)}" data-iss-piece="${esc(p.slug)}">
              <a class="iss__card" href="${pieceHref(p)}">
                <span class="iss__bar"><h2 class="iss__name">${esc(p.title)}</h2><span class="pub-btn iss__read">Read now${chev('M1 1l4 4-4 4')}</span></span>
                <span class="iss__pic" aria-hidden="true">${pieceMedia(p)}</span>
                <span class="iss__info"><span>${esc(byline(p))}</span><span class="pub-label">${esc(p.form)}</span><span class="pub-label"><time datetime="${issueDate(p.issue)}">${esc(p.issue)}</time><span class="sr-only">, </span><span class="pub-piece__sep" aria-hidden="true"></span>${readMinutes(p)} min read</span></span>
              </a>
            </li>`);
  return {
    title: `The ${issueName(issue)} issue`,
    description: `The ${issueName(issue)} issue of The Drama Collective’s theatre publication: its ${NUMBER_WORDS[pieces.length] ?? pieces.length} pieces, one at a time.`,
    source: 'src/publication/pieces-data.js and content/pieces/',
    kind: 'issue',
    script: 'issue',
    main: `    <section class="iss" aria-labelledby="iss-title" data-iss style="--iss-n: ${pieces.length}">
      <div class="iss__stage">
        <header class="iss__head">
          <a class="read__back iss__back" href="./publication.html" data-iss-back>${ARROW_L}<span data-iss-back-label>The publication</span></a>
          <h1 class="pub-label iss__title" id="iss-title">The ${esc(month)} issue <span class="iss__year">${esc(issue.slice(4))}</span></h1>
          <a class="pub-btn pub-btn--lg iss__first" href="${pieceHref(pieces[0])}">Read the first piece${chev('M1 1l4 4-4 4')}</a>
          <div class="iss__nav" data-iss-nav hidden>
            <button class="iss__step" type="button" aria-label="The piece before" data-iss-step="-1">${chev('M5 1 1 5l4 4')}</button>
            <p class="pub-label iss__count" aria-hidden="true"><span data-iss-at>01</span> / ${two(pieces.length)}</p>
            <button class="iss__step" type="button" aria-label="The piece after" data-iss-step="1">${chev('M1 1l4 4-4 4')}</button>
            <p class="sr-only" aria-live="polite" data-iss-live></p>
          </div>
        </header>
        <div class="iss__scene">
          <div class="iss__ring" data-iss-ring aria-hidden="true"></div>
          <ol class="pub-pieces__grid iss__pieces" data-iss-pieces>
${cards.join('\n')}
          </ol>
        </div>
        <div class="iss__foot">
          <p class="pub-label iss__hint" aria-hidden="true">Scroll to turn</p>
          <a class="pub-btn iss__footer" href="#contact">Footer</a>
        </div>
      </div>
    </section>`,
  };
}

// the ring of all the pieces: its cards at least, round it as many times as fill it (fewer on a phone
// and a slow device: publication-issue.css)
const RING_FILL = 28;
const RING_FEW = 21;

/** All the pieces: a heading and every piece that is out, the newest issue first, in a ring (turned
 * by the page's script, src/publication/ring.js) or as the grid (without scripts, the grid alone). */
function piecesPage({ pieceCard, pieceMedia, byline, toneOf }) {
  const issues = [...new Set(PUBLISHED.map((p) => p.issue))].reverse();
  const ordered = issues.flatMap((issue) => PUBLISHED.filter((p) => p.issue === issue));
  // the ring's cards, written here so the ring stands from the first paint: each piece round it again
  // and again; the first of each in the tab order (named for its title and writer), the rest hidden
  // from screen readers and out of the tab order; those past a phone's share marked. Each card has a
  // face on either side, the back turned round, so it reads the right way from both
  const reps = Math.max(1, Math.ceil(RING_FILL / ordered.length));
  const all = reps * ordered.length;
  const few = Math.min(all, Math.max(1, Math.ceil(RING_FEW / ordered.length)) * ordered.length);
  const ring = Array.from({ length: reps }, (_, r) => ordered.map((p, i) => {
    const k = r * ordered.length + i;
    const named = r ? ' aria-hidden="true" tabindex="-1"' : ` aria-label="${esc(`${p.title}, ${byline(p)}`)}"`;
    return `                <a class="pub-piece ring__card${k >= few ? ' ring__card--more' : ''}" data-tone="${toneOf(p)}" data-piece="${i}" href="${pieceHref(p)}" style="--i: ${k}"${named}><span class="ring__face">${pieceMedia(p)}</span><span class="ring__face ring__face--back" aria-hidden="true">${pieceMedia(p)}</span></a>`;
  })).flat().join('\n');
  // each card carries its form and its month (the issue, as "2026-10"), for the filters
  const cards = ordered
    .map((p) => pieceCard(p, { level: 2 })
      .replace('<li class="pub-piece"', `<li class="pub-piece" data-form="${esc(p.form ?? '')}" data-month="${issueDate(p.issue)}" data-month-name="${esc(issueName(p.issue))}"`)
      .split('\n').map((l) => `          ${l}`).join('\n'));
  return {
    title: 'All the pieces',
    description: 'Every piece published by The Drama Collective’s theatre publication, the newest issue first.',
    source: 'src/publication/pieces-data.js and src/publication/cards.js',
    main: `    <section class="read read--index" aria-labelledby="read-title">
      <div class="pub-wrap">
        <header class="read__head">
          ${BACK}
          <h1 class="read__title" id="read-title" data-reveal>All the pieces</h1>
          <span class="rule read__rule" aria-hidden="true"></span>
          <!-- the view: the pieces in a ring (off) or as the grid (on); src/publication/ring.js. Shown
               once scripts run (without them, the grid) -->
          <div class="pub-pieces__switch read__views" data-index-views>
            <span class="pub-label pub-pieces__side is-on" data-view-side="circle" aria-hidden="true">Ring</span>
            <input class="pub-pieces__toggle" type="checkbox" role="switch" autocomplete="off" aria-label="Grid view" aria-describedby="index-view-hint" data-index-view>
            <span class="pub-label pub-pieces__side" data-view-side="grid" aria-hidden="true">Grid</span>
            <span class="sr-only" id="index-view-hint">Off: the pieces in a ring. On: the pieces as a grid, with filters.</span>
          </div>
          <!-- two filters, by form and by month (src/publication/index-filters.js fills their chips
               from the cards below); hidden without scripts, which show every piece -->
          <div class="read__filters" data-index-filters hidden>
            <div class="pub-pieces__filter" data-index-filter="form">
              <button class="pub-pieces__filter-btn" type="button" aria-expanded="false" aria-controls="index-forms">
                <span class="pub-label pub-pieces__filter-key">Form</span>
                <span class="pub-label pub-pieces__filter-value" data-index-value>All</span>
                <svg class="pub-pieces__caret" viewBox="0 0 10 6" aria-hidden="true" focusable="false"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <div class="pub-pieces__forms" id="index-forms" role="group" aria-label="Filter the pieces by form" hidden></div>
            </div>
            <div class="pub-pieces__filter" data-index-filter="month">
              <button class="pub-pieces__filter-btn" type="button" aria-expanded="false" aria-controls="index-months">
                <span class="pub-label pub-pieces__filter-key">Month</span>
                <span class="pub-label pub-pieces__filter-value" data-index-value>All</span>
                <svg class="pub-pieces__caret" viewBox="0 0 10 6" aria-hidden="true" focusable="false"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <div class="pub-pieces__forms" id="index-months" role="group" aria-label="Filter the pieces by month" hidden></div>
            </div>
          </div>
        </header>
        <p class="sr-only" aria-live="polite" data-index-status></p>
        <!-- the ring: every piece's picture (its title on its colour) round and round, filled from the
             cards below (src/publication/ring.js); the one pointed at shows large beside it -->
        <div class="ring" data-ring>
          <div class="ring__scene" data-ring-scene>
            <div class="ring__tilt" data-ring-tilt>
              <div class="ring__wheel" data-ring-wheel style="--m-all: ${all}; --m-few: ${few}">
${ring}
              </div>
            </div>
          </div>
          <button class="pub-btn pub-btn--lg ring__grid" type="button" data-ring-grid>Open in grid view</button>
          <div class="ring__peek" data-ring-peek aria-hidden="true"></div>
          <div class="ring__foot">
            <p class="pub-label ring__hint" aria-hidden="true">Scroll to turn</p>
            <a class="pub-btn ring__footer" href="#contact">Footer</a>
          </div>
        </div>
        <ul class="pub-pieces__grid read__grid" data-index-grid>
${cards.join('\n')}
        </ul>
      </div>
    </section>`,
  };
}

// ---- The publication's writers: Meet our writers (writers.html) and each writer's own page ----
// Five writers have neither photo nor introduction yet (content/writers.json: "awaiting"): Anika
// Megha Kruthiventi, Kathya Yaratapalli, Mehek Jain, Nisha Sriram and Venkatesh Kalasamudram. Until
// theirs come in, the mark on a tile in their colour stands in for the photo, and SOON for the words.
const SOON = 'Their introduction is on its way.';
/** Lines of markup set in at the given indent. */
const indented = (html, pad) => html.split('\n').map((l) => (l ? pad + l : l)).join('\n');

/**
 * A writer's photo in a frame of class `cls`; without one, the mark on a tile in their colour.
 * `attrs` go on the frame, and `inner` is markup laid inside it, over the picture.
 */
const portrait = (w, cls, { lazy = true, attrs = '', inner = '' } = {}) => {
  if (!w.photo) return `<span class="${cls} ${cls}--mark pub-tile" data-tone="${w.tone}"${attrs}><span class="pub-mark"></span>${inner}</span>`;
  const { w: width, h } = webpSize(w.photo);
  return `<span class="${cls}"${attrs}><img src="./${esc(w.photo)}" alt="" width="${width}" height="${h}"${lazy ? ' loading="lazy"' : ''} decoding="async">${inner}</span>`;
};
/** A writer's introduction as paragraphs (or the line that says it is on its way), at an indent. */
const introParas = (w, pad) => (w.intro
  ? w.intro.map((t) => `${pad}<p>${esc(t)}</p>`).join('\n')
  : `${pad}<p class="writer-soon">${SOON}</p>`);

/** The issues the writers are grouped by: the dated ones, oldest first, then those still to be dated. */
const writerIssues = () => [...new Set(PIECES.filter((p) => writerNamed(p.author)).map((p) => p.issue))]
  .sort((a, b) => (a === 'TBA') - (b === 'TBA') || issueDate(a).localeCompare(issueDate(b)))
  .map((issue) => ({ issue, key: issue === 'TBA' ? 'tba' : issueDate(issue), label: issue === 'TBA' ? 'Date to be announced' : issueName(issue) }));


/**
 * Meet our writers: the filter by issue, then a section per issue (October 2026, November 2026, ...,
 * then those still to be dated) of the writers with a piece in it, published or to come, as Core
 * team's cards (src/styles/pages.css .member): the photo, the name, and under it "Read all works". A
 * writer with pieces in two issues is in both. Each card is one link, to the writer's own page. Over
 * the photo lies the short version of their introduction (content/writers.json `short`), shown when
 * the photo is pointed at or the card has the keyboard's focus (src/styles/writers.css); to a screen
 * reader it is the link's description, so the link's name stays their name and "Read all works".
 */
function writersMonths() {
  const issues = writerIssues();
  const filters = `<div class="team-filter writers-filter" role="group" aria-label="Show an issue">
        <button class="team-filter__btn" type="button" aria-pressed="true" data-filter="all">Every issue</button>
${issues.map((m) => `        <button class="team-filter__btn" type="button" aria-pressed="false" data-filter="${m.key}">${esc(m.label)}</button>`).join('\n')}
      </div>`;
  const months = issues.map(({ issue, key, label }) => {
    const pieces = PIECES.filter((p) => p.issue === issue && writerNamed(p.author)).sort((a, b) => a.order - b.order);
    const note = pieces.every((p) => p.status === 'latest') ? 'Out now' : pieces.every((p) => p.status === 'upcoming') ? 'Coming' : '';
    const cards = [...new Set(pieces.map((p) => p.author))].map(writerNamed).map((w) => {
      const about = `about-${key}-${w.id}`;
      const words = w.short ? `<span class="member__about-text">${esc(w.short)}</span>` : `<span class="member__about-text writer-soon">${SOON}</span>`;
      return `            <li class="member">
              <a class="member__card" href="${w.href}" data-writer="${w.id}" aria-describedby="${about}">
                ${portrait(w, 'member__photo', { inner: `<span class="member__about" id="${about}" aria-hidden="true">${words}</span>` })}
                <span class="member__name">${esc(w.name)}</span>
                <span class="member__more">Read all works${ARROW_R}</span>
              </a>
            </li>`;
    }).join('\n');
    return `        <section class="writers-month" data-month="${key}" data-flip-id="${key}" aria-labelledby="month-${key}">
          <header class="writers-month__head" data-mask>
            <h2 class="writers-month__title" id="month-${key}">${issue === 'TBA' ? esc(label) : `<time datetime="${key}">${esc(label)}</time>`}</h2>${note ? `
            <p class="eyebrow writers-month__note">${note}</p>` : ''}
          </header>
          <ul class="team-grid writers-grid">
${cards}
          </ul>
        </section>`;
  }).join('\n');
  return `${filters}
      <div class="writers-months" data-spot data-writers>
${months}
      </div>`;
}

// the latest pieces, newest issue first, each issue in its own order (as src/publication/pieces.js)
const byNewest = (a, b) => issueDate(b.issue).localeCompare(issueDate(a.issue)) || a.order - b.order;

/**
 * A writer's own page. The head: a button back to Meet our writers, their photo as a round profile
 * picture, and their name; no introduction on the page itself. The photo and the name open the
 * spotlight panel (Core team's, src/site/people.js, through src/pages/writer.js), filled from the
 * page's .writer-about: their whole introduction, nothing else (their pieces are on the page
 * itself; for visitors without scripts, who have no panel, it is a section at the foot of the page). Below, their pieces in two
 * columns, each under a plain label: on the left the ones to come, as the publication's list
 * (cards.js pieceRow; "Remind me" goes to the newsletter on the publication), and on the right the
 * ones that are out, as its grid of cards (pieceCard), every one of them. A column with nothing in
 * it says so in a line. On a phone the columns stack: the pieces that are out first, or the ones to
 * come when nothing is out yet; the page holds them in that order, and src/styles/writers.css sets
 * them side by side on a wide screen (where src/pages/writer.js puts the ones to come first in the
 * page, so the keyboard and a screen reader take the columns in the order they are seen).
 */
function writerPage(w, { pieceCard, pieceRow }) {
  const out = w.pieces.filter((p) => p.status === 'latest').sort(byNewest);
  const coming = w.pieces.filter((p) => p.status === 'upcoming');
  const next = coming.find((p) => p.issue !== 'TBA');
  const role = ['Writer', w.role].filter(Boolean).join(' · ');
  const column = (kind, label, items, none) => `            <section class="writer-col writer-col--${kind}" aria-labelledby="${kind}-title">
              <h2 class="pub-label writer-col__title" id="${kind}-title">${label}</h2>
${items.length ? `              <ul class="writer-col__${kind === 'out' ? 'grid' : 'list'}">
${indented(items.join('\n'), '                ')}
              </ul>` : `              <p class="writer-col__none">${none}</p>`}
            </section>`;
  const outCol = column('out', 'Out now', out.map((p) => pieceCard(p)), 'Nothing out yet.');
  const upCol = column('upcoming', 'Upcoming', coming.map((p) => pieceRow(p, { next: p === next, remind: './publication.html#news' })), 'Nothing announced yet.');
  return {
    title: w.name,
    description: `${w.name} writes for The Drama Collective’s theatre publication: ${w.intro ? 'an introduction in their own words, and ' : ''}${out.length && coming.length ? 'their pieces, out now and to come' : out.length ? 'their published pieces' : 'their pieces to come'}.`,
    source: 'content/writers.json, content/team.json and src/publication/pieces-data.js',
    kind: 'writer',
    script: 'writer',
    main: `    <article class="writer" aria-labelledby="read-title">
      <header class="writer-head">
        <div class="pub-wrap">
          <a class="pub-btn back-btn" href="./writers.html">${ARROW_L}<span>Back to the writers</span></a>
          <div class="writer-head__who" data-stagger>
            ${portrait(w, 'writer-head__photo', { lazy: false, attrs: ' data-writer-photo' })}
            <div class="writer-head__text">
              <p class="pub-label read__kicker"><span>Writer</span>${w.role ? `<span class="read__dot" aria-hidden="true"></span><span>${esc(w.role)}</span>` : ''}</p>
              <h1 class="read__title writer-head__name" id="read-title"><button class="writer-head__open" type="button" aria-haspopup="dialog" aria-controls="spotlight" data-writer-open>${esc(w.name)}</button></h1>
            </div>
          </div>
        </div>
      </header>

      <div class="writer-pieces">
        <div class="pub-wrap">
          <div class="writer-cols${out.length ? '' : ' writer-cols--none-out'}">
${out.length ? `${outCol}\n${upCol}` : `${upCol}\n${outCol}`}
          </div>
        </div>
      </div>

      <!-- what the spotlight panel holds: their introduction (src/pages/writer.js);
           without scripts, where there is no panel, a part of the page -->
      <section class="writer-about" aria-labelledby="about-title">
        <div class="pub-wrap">
          <h2 class="pub-label writer-col__title" id="about-title">About ${esc(w.name)}</h2>
          <div class="writer-about__body" data-writer-panel data-role="${esc(role)}">
${introParas(w, '            ')}
          </div>
        </div>
      </section>

      <dialog class="spotlight spotlight--writer" id="spotlight" aria-labelledby="spotlight-name">
        <div class="spotlight__inner">
          <div class="spotlight__photo" data-spotlight-photo></div>
          <div class="spotlight__body">
            <p class="eyebrow" data-spotlight-role></p>
            <h2 class="spotlight__name" id="spotlight-name" data-spotlight-name></h2>
            <span class="rule" aria-hidden="true"></span>
            <div class="spotlight__intro" data-spotlight-intro></div>
          </div>
          <button class="icon-btn spotlight__close" type="button" aria-label="Close" data-spotlight-close>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          </button>
        </div>
      </dialog>
    </article>`,
  };
}

/** A reading page, whole, with its shared parts' markers empty (build() fills them like any page's).
 * `kind` adds a class to the page (page--writer), and `script` names the page's own script. */
const readingPage = (key, { title, description, source, main, kind = '', script = 'reading' }) => `<!doctype html>
<html lang="en-IN" class="is-glow-everywhere">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)} · The Drama Collective</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#2a0d1c">
  <!-- site:head -->
  <!-- /site:head -->
</head>
<body class="page page--reading${kind ? ` page--${kind}` : ''} page--${key}">
  <!-- Written by tools/pages/build.mjs (npm run pages) from ${source}: edit those, not this file. -->
  <!-- site:header -->
  <!-- /site:header -->

  <!-- site:stage -->
  <!-- /site:stage -->

  <main id="main" class="page__main page__main--pub page__main--reading">
${main}

    <!-- site:pubbanner -->
    <!-- /site:pubbanner -->
  </main>

  <!-- site:footer -->
  <!-- /site:footer -->

  <script type="module" src="./src/pages/${script}.js"></script>
</body>
</html>
`;

function fill(src, name, html, indent = '  ') {
  const re = new RegExp(`<!-- site:${name} -->[\\s\\S]*?<!-- /site:${name} -->`);
  if (!re.test(src)) return src;
  return src.replace(re, () => `<!-- site:${name} -->\n${indent}${html}\n${indent}<!-- /site:${name} -->`);
}

// The Gallery, from content/gallery.json (the file is checked first, as content/ia.json is): on
// gallery.html one row an event, newest first (its date, its name, how many pictures, then as many of
// its pictures as fit the row, the last tile under the plum with "View all" going to the event's own
// page); on that page (gallery-<key>.html, written whole) every picture, its clips (short, silent,
// played while on screen) and its film. A picture's tile is a link to the picture whole, which
// src/pages/gallery.js opens in a lightbox instead, stepping through the pictures there. The pictures
// and films are made by tools/gallery/make.mjs, which also writes their sizes into the file.
function readGallery() {
  const g = readJSON('content/gallery.json');
  const bad = (why) => { throw new Error(`content/gallery.json: ${why}`); };
  if (!Array.isArray(g.events) || !g.events.length) bad('"events" is missing');
  const keys = new Set();
  for (const e of g.events) {
    if (!/^[a-z0-9-]+$/.test(e.key ?? '') || keys.has(e.key)) bad(`each event needs its own "key", in small letters, digits and - (${JSON.stringify(e.key)})`);
    keys.add(e.key);
    if (typeof e.title !== 'string' || !e.title.trim()) bad(`${e.key}: "title" is missing`);
    if (!/^\d{4}-\d{2}(-\d{2})?$/.test(e.date ?? '')) bad(`${e.key}: "date" should be written YYYY-MM-DD (or YYYY-MM), not ${JSON.stringify(e.date)}`);
    if (typeof e.when !== 'string' || !e.when.trim()) bad(`${e.key}: "when" (the date as shown, like "8 and 9 October 2026") is missing`);
    if (e.film?.drive != null && !/^[\w-]{20,}$/.test(e.film.drive)) bad(`${e.key}: "film.drive" should be the film's Google Drive file id`);
    for (const m of [...(e.photos ?? []), ...(e.clips ?? []), ...(e.film && !e.film.drive ? [e.film] : [])]) {
      if (typeof m.src !== 'string' || !(m.w > 0) || !(m.h > 0)) bad(`${e.key}: a picture or film needs "src", "w" and "h" (run tools/gallery/make.mjs)`);
    }
    if (!e.photos?.length) bad(`${e.key}: no pictures yet (run tools/gallery/make.mjs)`);
  }
  return g;
}
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const galleryCount = (e) => [plural(e.photos.length, 'picture'), e.clips?.length && plural(e.clips.length, 'clip'), e.film && 'the film'].filter(Boolean).join(', ');
/** A picture's tile: a link to it whole, its small picture loaded as it comes near. */
const galleryTile = (e, m, i, cls = '') => `<li class="gal-tile${cls}"><a class="gal-tile__link" href="./${m.src}.webp" data-gal-photo data-w="${m.w}" data-h="${m.h}"><img src="./${m.src}-s.webp" alt="${esc(e.title)}: picture ${i + 1} of ${e.photos.length}${m.from === 'film' ? ', from the film' : ''}" width="${m.tw ?? m.w}" height="${m.th ?? m.h}" loading="lazy" decoding="async"></a></li>`;
const galleryBox = `<!-- a picture whole (src/ui/gallery.js) -->
<dialog class="gal-box" aria-label="Picture" tabindex="-1" data-gal-box>
  <figure class="gal-box__figure">
    <img class="gal-box__img" alt="" data-gal-box-img>
    <figcaption class="gal-box__caption" data-gal-box-caption></figcaption>
  </figure>
  <button class="icon-btn gal-box__btn gal-box__btn--prev" type="button" aria-label="Previous picture" data-gal-prev><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <button class="icon-btn gal-box__btn gal-box__btn--next" type="button" aria-label="Next picture" data-gal-next><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
  <button class="icon-btn gal-box__btn gal-box__close" type="button" aria-label="Close" data-gal-close><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
</dialog>`;

// gallery.html: an event a row. The row holds four pictures and View all; src/styles/gallery.css shows
// as many of the four as the width allows (two on a phone, three on a tablet, all four on a laptop),
// View all always last, over a fifth picture under the plum.
const ROW = 4;
/** An event's row: its first pictures, then View all over the next. (Also the flash plays' pictures.) */
const galleryRow = (e) => {
  const more = e.photos[Math.min(ROW, e.photos.length - 1)];
  return `<ul class="gal-grid gal-grid--row">
${e.photos.slice(0, ROW).map((m, i) => `  ${galleryTile(e, m, i)}`).join('\n')}
  <li class="gal-tile gal-tile--more"><a class="gal-more" href="${galleryHref(e)}" aria-label="View all of ${esc(e.title)}: ${galleryCount(e)}"><img src="./${more.src}-s.webp" alt="" width="${more.tw ?? more.w}" height="${more.th ?? more.h}" loading="lazy" decoding="async"><span class="gal-more__veil" aria-hidden="true"><span class="gal-more__label">View all</span><span class="gal-more__count">${e.photos.length + (e.clips?.length ?? 0)}</span><span class="gal-more__arrow">${ARROW_R}</span></span></a></li>
</ul>`;
};
/**
 * The Gallery (gallery.html), on one screen: its name and the events' names over the events side by
 * side, a column each, after SpiralGallery: each event's pictures, bent round its column as a ribbon
 * that winds on without end, which the wheel or a swipe turns, every column's at once (src/pages/
 * gallery.js, src/ui/spiral.js: drawn with WebGL); across, the columns scroll from event to event (a
 * swipe, the trackpad, Shift and the wheel, the arrows under them or the events' names); under them,
 * what to do and Footer, the way on down. A picture opens whole in the lightbox, stepping through its
 * event (the pictures are in each column as links, for the lightbox, screen readers and the keyboard).
 * Without scripts (or WebGL) each column is its pictures in a plain grid.
 */
function gallery(pad) {
  // an event's date as a small calendar: its month over its day (or days: "8 and 9" as 8–9), the whole
  // date for screen readers
  const cal = (e) => {
    const m = /^(.*?)\s+([A-Za-z]+)\s+\d{4}$/.exec(e.when);
    const days = m ? m[1].replace(/\s+and\s+/g, '–') : String(Number(e.date.slice(8)));
    const month = (m ? m[2] : new Date(e.date).toLocaleString('en', { month: 'short' })).slice(0, 3);
    return `<time class="gal-cal" datetime="${e.date}"><span class="sr-only">${esc(e.when)}</span><span class="gal-cal__month" aria-hidden="true">${esc(month)}</span><span class="gal-cal__day" aria-hidden="true">${esc(days)}</span></time>`;
  };
  const col = (e) => `<section class="gal-col gal-event" id="${e.key}" aria-labelledby="${e.key}-title" data-gal-event data-gal-col>
  <header class="gal-col__head">
    ${cal(e)}
    <h2 class="gal-col__title" id="${e.key}-title"><a class="gal-event__link" href="${galleryHref(e)}">${esc(e.title)}</a></h2>
  </header>
  <div class="gal-spiral">
    <ul class="gal-spiral__ribbon" data-gal-ribbon>
${e.photos.map((m, j) => `      ${galleryTile(e, m, j, ' gal-spiral__tile')}`).join('\n')}
    </ul>
  </div>
</section>`;
  const html = `<div class="gal-track" data-gal-track>
  <div class="gal-stage">
    <header class="gal-head">
      <div class="gal-head__title">
        <p class="eyebrow">The Collective</p>
        <h1 class="gal-head__h1">Gallery</h1>
      </div>
      <nav class="gal-jump" aria-label="The events">
        <ul>
${GALLERY_EVENTS.map((e) => `          <li><a class="gal-jump__link" href="#${e.key}" data-gal-to="${e.key}">${esc(e.title)}</a></li>`).join('\n')}
        </ul>
      </nav>
    </header>
    <div class="gal-view" data-gal-view>
      <div class="gal-cols" role="region" aria-label="The events, side by side" tabindex="0" data-gal-cols>
${GALLERY_EVENTS.map(col).join('\n').split('\n').map((l) => `        ${l}`).join('\n')}
      </div>
    </div>
    <button class="pub-label gal-cue" type="button" aria-label="The next event" data-gal-next><span data-gal-cue>Scroll to see more</span><svg class="gal-cue__arrow" viewBox="0 0 18 12" aria-hidden="true" focusable="false"><path d="M1 6h15M11 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button class="pub-label gal-cue gal-cue--down" type="button" aria-label="Turn the spirals on" data-gal-down><span data-gal-cue-down>Scroll to see more</span><svg class="gal-cue__arrow" viewBox="0 0 12 18" aria-hidden="true" focusable="false"><path d="M6 1v15M1 11l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <a class="btn btn--inverse btn--sm gal-footer" href="#contact">Footer</a>
  </div>
</div>

${galleryBox}`;
  return html.split('\n').map((l, i) => (i && l ? pad + l : l)).join('\n');
}

// An event's own page (gallery-<key>.html, written whole): the way back to the Gallery, its date, name
// and count, its film (ours, made by make.mjs; or, too long to keep in the site, played from Google
// Drive in Drive's own player, put in only once Play is pressed: src/pages/gallery.js; without scripts
// the link opens it on Drive), then every picture (the first larger) and its clips, and the other
// events to go on to.
function galleryEventPage(e) {
  const caption = e.film ? `<figcaption class="gal-film__caption">${esc(e.film.caption ?? `${e.title}: the film`)}${e.film.length ? ` <span class="gal-film__len">${esc(e.film.length)}</span>` : ''}</figcaption>` : '';
  const film = !e.film ? '' : e.film.drive ? `
      <figure class="gal-film">
        <div class="gal-film__frame" data-gal-drive="${esc(e.film.drive)}">
          ${e.film.poster ? `<img class="gal-film__poster" src="./${e.film.poster}.webp" alt="" loading="lazy" decoding="async">` : ''}
          <a class="gal-film__play" href="https://drive.google.com/file/d/${esc(e.film.drive)}/view" target="_blank" rel="noopener" data-gal-play><span class="gal-film__play-icon" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg></span><span>Play the film</span></a>
        </div>
        ${caption}
      </figure>` : `
      <figure class="gal-film">
        <video class="gal-film__video" src="./${e.film.src}.mp4" poster="./${e.film.src}.webp" width="${e.film.w}" height="${e.film.h}" controls playsinline preload="none"></video>
        ${caption}
      </figure>`;
  const clips = e.clips ?? [];
  const clip = (m, i) => `<li class="gal-tile gal-tile--clip"><video class="gal-tile__clip" src="./${m.src}.mp4" poster="./${m.src}.webp" width="${m.w}" height="${m.h}" muted loop playsinline preload="none" aria-label="${esc(e.title)}: clip ${i + 1} of ${clips.length}, without sound" data-gal-clip></video><span class="gal-tile__badge" aria-hidden="true">Clip</span></li>`;
  const others = GALLERY_EVENTS.filter((o) => o !== e);
  const html = `<!doctype html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(e.title)} · Gallery · The Drama Collective</title>
  <meta name="description" content="${esc(`${e.title}, ${e.when}: the CHIREC Drama Collective in pictures (${galleryCount(e)}).`)}">
  <meta name="theme-color" content="#2a0d1c">
  <!-- site:head -->
  <!-- /site:head -->
</head>
<body class="page page--gallery page--gallery-event">
  <!-- Written by tools/pages/build.mjs (npm run pages) from content/gallery.json: edit that, not this file. -->
  <!-- site:header -->
  <!-- /site:header -->

  <!-- site:stage -->
  <!-- /site:stage -->

  <main id="main" class="page__main">
    <header class="act-head ground" data-mask>
      <a class="pub-btn back-btn" href="./gallery.html">${ARROW_L}<span>Back to the gallery</span></a>
      <p class="eyebrow"><time datetime="${e.date}">${esc(e.when)}</time></p>
      <h1 class="act-head__title" data-reveal>${esc(e.title)}</h1>
      <span class="rule" aria-hidden="true"></span>
      <p class="lead">${galleryCount(e)[0].toUpperCase()}${galleryCount(e).slice(1)}: choose any picture to see it whole.</p>
    </header>

    <section class="act gal-event gal-event--all" aria-label="${esc(e.title)}: the pictures" data-gal-event>${film}
      <ul class="gal-grid">
${[...e.photos.map((m, i) => galleryTile(e, m, i, i === 0 ? ' gal-tile--lead' : '')), ...clips.map(clip)].map((l) => `        ${l}`).join('\n')}
      </ul>
    </section>
${others.length ? `
    <nav class="act gal-others ground" aria-labelledby="others-title" data-mask>
      <h2 class="eyebrow" id="others-title">More from the gallery</h2>
      <ul class="gal-jump__list">
${others.map((o) => `        <li><a class="gal-jump__link" href="${galleryHref(o)}">${esc(o.title)}</a></li>`).join('\n')}
      </ul>
    </nav>
` : ''}
    ${galleryBox.split('\n').join('\n    ')}
  </main>

  <!-- site:footer -->
  <!-- /site:footer -->

  <script type="module" src="./src/pages/gallery.js"></script>
</body>
</html>
`;
  return html;
}

// Flash plays (flash-plays.html), from content/flash-plays.json (checked first, as the Gallery's file
// is). Beside the page's opening (site:flash-plays-side): the year's calendar, a month at a time (a
// month a table, from the month of the first date to the month of the last, each day with a play lit
// as a bulb and a link to it on the bill), the countdown to a play (the production page's own), and the
// pictures of the most recent play that has them (its event in the Gallery) as the Gallery's row.
// Under it (site:flash-plays): the bill, month by month, a play a ticket (its date on the stub, every
// date to come tentative, a play with its pictures in the Gallery Played), then the plays whose dates
// are to be announced. Today, the days and plays gone by, the month shown first, the play counted down
// to and the next play are set from the school's own date
// (src/pages/flash-plays.js); as written here, the countdown is to the file's countdown play (else the
// first play), on its first date.
function readFlashPlays() {
  const f = readJSON('content/flash-plays.json');
  const bad = (why) => { throw new Error(`content/flash-plays.json: ${why}`); };
  if (typeof f.year !== 'string' || !f.year.trim()) bad('"year" (the season, like "2026–27") is missing');
  if (!Array.isArray(f.plays) || !f.plays.length) bad('"plays" is missing');
  const keys = new Set();
  for (const p of f.plays) {
    if (!/^[a-z0-9-]+$/.test(p.key ?? '') || keys.has(p.key)) bad(`each play needs its own "key", in small letters, digits and - (${JSON.stringify(p.key)})`);
    keys.add(p.key);
    if (typeof p.title !== 'string' || !p.title.trim()) bad(`${p.key}: "title" is missing`);
    for (const k of ['sub', 'at', 'with']) if (p[k] != null && (typeof p[k] !== 'string' || !p[k].trim())) bad(`${p.key}: "${k}" should be text`);
    if (!Array.isArray(p.dates)) bad(`${p.key}: "dates" should be a list (empty while they are to be announced)`);
    for (const d of p.dates) {
      const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d ?? '');
      const day = t && new Date(Date.UTC(+t[1], t[2] - 1, +t[3]));
      if (!day || day.getUTCMonth() !== t[2] - 1) bad(`${p.key}: a date should be written YYYY-MM-DD, not ${JSON.stringify(d)}`);
    }
    if (new Set(p.dates).size !== p.dates.length) bad(`${p.key}: a date is in "dates" twice`);
    if (p.gallery != null && !GALLERY_EVENTS.some((e) => e.key === p.gallery)) bad(`${p.key}: no event "${p.gallery}" in content/gallery.json`);
  }
  if (f.countdown != null && !f.plays.some((p) => p.key === f.countdown && p.dates.length)) bad(`"countdown" should be the key of a play with a date, not ${JSON.stringify(f.countdown)}`);
  return f;
}
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // the calendar's columns: Monday first
const two = (n) => String(n).padStart(2, '0');
const indentBy = (s, by) => s.split('\n').join(`\n${by}`);
function flashPlays() {
  const { year, plays, countdown } = readFlashPlays();
  const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const day = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const when = (iso, withYear = true) => { const t = day(iso); return `${DAY_NAMES[t.getUTCDay()]} ${t.getUTCDate()} ${MONTH[t.getUTCMonth()]}${withYear ? ` ${t.getUTCFullYear()}` : ''}`; };
  // a play on each of its dates: a show; the first (the earliest, in whatever order the file has them) keeps the play's own id
  // (fp-play-<key>, the later ones fp-play-<key>_<date>: no key can make one that clashes, nor the page's fixed ids)
  const shows = plays.flatMap((p, order) => [...p.dates].sort().map((date, n) => ({ p, date, n, order, id: n ? `fp-play-${p.key}_${date}` : `fp-play-${p.key}` })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order);
  const onDay = new Map();
  for (const s of shows) onDay.set(s.date, [...(onDay.get(s.date) ?? []), s]);
  const months = [];
  if (shows.length) {
    const first = day(shows[0].date), last = day(shows.at(-1).date);
    for (let y = first.getUTCFullYear(), m = first.getUTCMonth(); y < last.getUTCFullYear() || (y === last.getUTCFullYear() && m <= last.getUTCMonth()); m === 11 ? (y++, m = 0) : m++) months.push([y, m]);
  }
  const inMonth = ([y, m]) => (s) => s.date.startsWith(`${y}-${two(m + 1)}`);
  const atLine = (s) => [s.p.at, when(s.date, false)].filter(Boolean).join(', ');

  // the calendar: a month a table, the weeks its rows (six to every page, as a printed calendar has them:
  // every page as tall as the next, its name at the same foot; a week with no days is left blank, and
  // passed over by a screen reader)
  const month = ([y, m]) => {
    const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
    const cells = [...Array(lead).fill(0), ...Array.from({ length: new Date(Date.UTC(y, m + 1, 0)).getUTCDate() }, (_, i) => i + 1)];
    while (cells.length < 42) cells.push(0);
    const cell = (d) => {
      if (!d) return '<td></td>';
      const iso = `${y}-${two(m + 1)}-${two(d)}`;
      const on = onDay.get(iso);
      if (!on) return `<td class="fp-day" data-day="${iso}">${d}</td>`;
      const names = on.map((s) => s.p.title).join('; ');
      return `<td class="fp-day fp-day--on" data-day="${iso}"><a class="fp-day__link" href="#${on[0].id}" aria-label="${esc(`${d} ${MONTH[m]}: ${names}`)}">${d}${on.length > 1 ? `<span class="fp-day__n" aria-hidden="true">${on.length}</span>` : ''}</a></td>`;
    };
    const weeks = Array.from({ length: 6 }, (_, w) => {
      const week = cells.slice(w * 7, w * 7 + 7);
      return `      <tr${week.some(Boolean) ? '' : ' aria-hidden="true"'}>${week.map(cell).join('')}</tr>`;
    });
    // its name printed at the foot of the page, the year stacked beside it (20 over 26); read as "October
    // 2026" (the printed one, with its full stop, is for the eye only)
    const yy = String(y);
    return `<div class="fp-month" data-month="${y}-${two(m + 1)}" data-name="${MONTH[m]} ${y}">
  <table class="fp-month__grid">
    <caption class="fp-month__name"><span class="sr-only">${MONTH[m]} ${y}</span><span class="fp-month__label" aria-hidden="true"><span class="fp-month__m">${MONTH[m]}</span><span class="fp-month__year"><span>${yy.slice(0, 2)}</span><span>${yy.slice(2)}</span></span></span></caption>
    <thead><tr>${WEEK.map((w) => `<th scope="col"><span aria-hidden="true">${DAY_NAMES[w][0]}</span><span class="sr-only">${DAY_NAMES[w]}</span></th>`).join('')}</tr></thead>
    <tbody>
${weeks.join('\n')}
    </tbody>
  </table>
</div>`;
  };
  const span = months.length ? `${MONTH[months[0][1]]} ${months[0][0]} to ${MONTH[months.at(-1)[1]]} ${months.at(-1)[0]}` : '';
  const chevron = (d) => `<svg viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  // the arrows (shown by the page's script; a season of one month has none, and no room kept for them)
  const nav = months.length > 1 ? `
    <div class="fp-cal__nav" data-fp-nav hidden>
      <button class="fp-cal__step" type="button" aria-label="The month before" aria-controls="fp-months" data-fp-step="-1">${chevron('M8.5 2.5 4 7l4.5 4.5')}</button>
      <button class="fp-cal__step" type="button" aria-label="The month after" aria-controls="fp-months" data-fp-step="1">${chevron('M5.5 2.5 10 7l-4.5 4.5')}</button>
      <p class="sr-only" aria-live="polite" data-fp-cal-live></p>
    </div>` : '';
  // a desk calendar standing on the desk (its stand behind, its spiral along the top), turned to face the
  // page's text; the months its pages, turned over the spiral by the arrows under it (the page's script;
  // without it, the pages are a strip to scroll)
  const calendar = months.length ? `<section class="fp-cal" aria-labelledby="fp-cal-title" data-fp-cal>
  <h2 class="fp-side__title eyebrow" id="fp-cal-title">The ${esc(year)} season</h2>
  <div class="fp-desk">
    <div class="fp-desk__body">
      <span class="fp-desk__stand" aria-hidden="true"></span>
      <div class="fp-desk__face">
        <span class="fp-desk__rings" aria-hidden="true"></span>
        <div class="fp-cal__months" id="fp-months" role="region" aria-label="${esc(`The calendar, ${span}`)}" tabindex="0">
          ${indentBy(months.map(month).join('\n'), '          ')}
        </div>
      </div>
    </div>
  </div>
  <div class="fp-cal__foot">
    <p class="fp-key" aria-hidden="true"><span class="fp-key__item"><span class="fp-key__on"></span>A flash play</span><span class="fp-key__item"><span class="fp-key__past"></span>Played</span><span class="fp-key__item"><span class="fp-key__today"></span>Today</span></p>${nav}
  </div>
  <p class="fp-note">Every date to come is tentative and may move.</p>
</section>` : '';

  // the countdown (src/sections/countdown.js), to the file's countdown play, else the first: the page's
  // script sets it again from the school's date
  const counted = (countdown && shows.find((s) => s.p.key === countdown)) || shows[0];
  const UNITS = ['Days', 'Hours', 'Minutes', 'Seconds'];
  const count = counted ? `<section class="fp-count" aria-labelledby="fp-count-title" data-fp-count${countdown ? ` data-fp-feature="${countdown}"` : ''}>
  <h2 class="fp-count__title eyebrow" id="fp-count-title">Countdown</h2>
  <p class="fp-count__play"><a href="#${counted.id}" data-fp-count-play>${esc(counted.p.title)}</a></p>
  <p class="fp-count__when" data-fp-count-when>${esc(atLine(counted))}</p>
  <dl class="count fp-count__clock" data-countdown="${counted.date}T00:00:00+05:30" aria-label="${esc(`Time until ${when(counted.date, false)}`)}">
${UNITS.map((u) => `    <div class="count__unit"><dt>${u}</dt><dd data-unit="${u.toLowerCase()}">--</dd></div>`).join('\n')}
  </dl>
  <p class="fp-count__today" data-fp-count-today hidden>On stage today</p>
</section>` : '';

  // the latest pictures: the play with the most recent event in the Gallery, as its row, opening in its lightbox
  const recent = plays.filter((p) => p.gallery).map((p) => ({ p, ev: GALLERY_EVENTS.find((e) => e.key === p.gallery) }))
    .sort((a, b) => b.ev.date.localeCompare(a.ev.date))[0];
  const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const pictures = recent ? `<section class="fp-recent" aria-labelledby="fp-recent-title" data-gal-event>
  <h2 class="fp-recent__title eyebrow" id="fp-recent-title">The latest pictures</h2>
  <p class="fp-recent__play"><a href="${galleryHref(recent.ev)}">${esc(recent.p.title)}</a>${recent.p.at ? `, ${esc(lower(recent.p.at))}` : ''}, <time datetime="${recent.ev.date}">${esc(recent.ev.when)}</time></p>
  ${indentBy(galleryRow(recent.ev), '  ')}
</section>` : '';

  const parts = [calendar, count, pictures].filter(Boolean);
  const side = parts.length ? `<aside class="fp-side" aria-label="The season at a glance">
  ${indentBy(parts.join('\n'), '  ')}
</aside>` : '';

  // a play on the bill: a ticket, its date on the stub
  const ticket = (s, h) => {
    const { p } = s;
    const t = s.date ? day(s.date) : null;
    // the first showing names the later ones; a later one, only the first
    const others = s.date ? shows.filter((o) => o.p === p && o !== s && (!s.n || !o.n)) : [];
    const also = others.length ? `<p class="fp-play__also">${s.n ? 'Its first showing' : 'And again'}: ${others.map((o) => `<a href="#${o.id}">${when(o.date)}</a>`).join(', ')}</p>` : '';
    // Played where the Gallery has its pictures from that day on, else Tentative (the page's script sets it again by date)
    const gallery = p.gallery ? GALLERY_EVENTS.find((e) => e.key === p.gallery) : null;
    const played = !!t && !!gallery && gallery.date >= s.date;
    const ev = s.n ? null : gallery;
    const pics = ev ? `
    <p class="fp-play__pics"><a href="${galleryHref(ev)}">In the Gallery: ${esc(galleryCount(ev))}${ARROW_R}</a></p>` : '';
    const stub = t
      ? `<p class="fp-play__stub"><time datetime="${s.date}"><span class="fp-play__wd">${DAY_NAMES[t.getUTCDay()].slice(0, 3)}</span> <span class="fp-play__d">${t.getUTCDate()}</span> <span class="fp-play__m">${MONTH[t.getUTCMonth()].slice(0, 3)}</span></time></p>`
      : `<p class="fp-play__stub"><span class="fp-play__d fp-play__d--tba" aria-hidden="true">TBA</span><span class="sr-only">Date to be announced</span></p>`;
    return `<li class="fp-play${t ? '' : ' fp-play--tba'}" id="${s.id}" data-play="${p.key}"${t ? ` data-date="${s.date}" data-when="${when(s.date, false)}"` : ''}>
  ${stub}
  <div class="fp-play__body">
    ${t ? `<p class="fp-play__tags"><span class="tag tag--outline fp-play__state">${played ? 'Played' : 'Tentative'}</span><span class="tag fp-play__next" hidden>Next up</span></p>
    ` : ''}<h${h} class="fp-play__title">${esc(p.title)}${p.sub ? ` <span class="fp-play__sub">${esc(p.sub)}</span>` : ''}</h${h}>${p.at ? `
    <p class="fp-play__at">${esc(p.at)}</p>` : ''}${p.with ? `
    <p class="fp-play__with">${esc(p.with)}</p>` : ''}${also ? `
    ${also}` : ''}${pics}
  </div>
</li>`;
  };
  const list = (items, h = 4) => `<ol class="fp-list">
${items.map((s) => `  ${indentBy(ticket(s, h), '  ')}`).join('\n')}
</ol>`;
  const tba = plays.filter((p) => !p.dates.length).map((p) => ({ p, date: null, n: 0, id: `fp-play-${p.key}` }));
  const bill = [shows.length && `<section class="act fp-bill" aria-labelledby="fp-bill-title">
  <h2 class="act__title fp-bill__title ground" id="fp-bill-title" data-mask>On the bill</h2>
${months.filter(([y, m]) => shows.some(inMonth([y, m]))).map(([y, m]) => `  <div class="fp-bill__month">
    <h3 class="fp-bill__month-name eyebrow">${MONTH[m]} ${y}</h3>
    ${indentBy(list(shows.filter(inMonth([y, m]))), '    ')}
  </div>`).join('\n')}
</section>`, tba.length && `<section class="act fp-bill fp-bill--tba" aria-labelledby="fp-tba-title">
  <h2 class="act__title fp-bill__title ground" id="fp-tba-title" data-mask>Dates to be announced</h2>
  <div class="fp-bill__month">
    ${indentBy(list(tba, 3), '    ')}
  </div>
</section>`, recent && galleryBox].filter(Boolean).join('\n');
  return { side, bill };
}

// Aadi's IA tracker (ia.html, unlisted like To do): one column a subject, its steps from
// content/ia.json, each ticked or not. The ticks are only ever set there (and the page written again);
// nothing on the page can change one. A step marked "scrapped" (Math's first idea) is a turn in the
// road: once it is ticked, the steps before it are shown as the idea left behind.
// The file is checked first, and the build stops with the reason if something in it would not show
// (a date not written YYYY-MM-DD, a "done" that is not true or false, no way to send a reminder).
function readIA() {
  const ia = readJSON('content/ia.json');
  const bad = (why) => { throw new Error(`content/ia.json: ${why}`); };
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ia.updated ?? ''));
  const day = ymd && new Date(Date.UTC(+ymd[1], +ymd[2] - 1, +ymd[3]));
  if (!day || day.getUTCMonth() !== +ymd[2] - 1 || day.getUTCDate() !== +ymd[3]) bad(`"updated" should be a date written YYYY-MM-DD, not ${JSON.stringify(ia.updated)}`);
  if (typeof ia.person !== 'string' || !ia.person.trim()) bad('"person" is missing');
  if (!Array.isArray(ia.subjects) || !ia.subjects.length) bad('"subjects" is missing');
  for (const s of ia.subjects) {
    if (!s.key || !s.name || !Array.isArray(s.steps) || !s.steps.length) bad(`a subject needs a "key", a "name" and its "steps" (${JSON.stringify(s.name ?? s.key)})`);
    if (s.what != null && (typeof s.what !== 'string' || !s.what.trim())) bad(`${s.name}: "what" should be the words the reminder uses, like "Physics IA"`);
    for (const st of s.steps) {
      if (typeof st.label !== 'string' || !st.label.trim()) bad(`a step in ${s.name} has no "label"`);
      if (typeof st.done !== 'boolean') bad(`${s.name}, "${st.label}": "done" should be true or false (no quotes), not ${JSON.stringify(st.done)}`);
    }
  }
  const r = ia.remind ?? {};
  if (!/^[\w-]{1,64}$/.test(r.ntfyTopic ?? '')) bad('"remind.ntfyTopic" should be letters, digits, - and _ only');
  if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(r.email ?? '')) bad('"remind.email" should be the address the email copy goes to');
  return ia;
}
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.4 8.4l3 3 6.2-6.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="square"/></svg>';
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function iaTracker(pad) {
  const ia = readIA();
  const count = (steps) => [steps.filter((s) => s.done).length, steps.length];
  const all = ia.subjects.flatMap((s) => s.steps);
  const [done, total] = count(all);
  const [y, m, d] = ia.updated.split('-').map(Number);
  const updated = `${d} ${MONTH_NAMES[m - 1]} ${y}`;
  const bar = (n, of, label, cls) => `<div class="${cls}" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${of}" aria-valuenow="${n}" aria-valuetext="${n} of ${of} ${of === 1 ? 'step' : 'steps'} done"><span style="--p: ${of ? n / of : 0}"></span></div>`;
  const col = (s) => {
    const [n, of] = count(s.steps);
    const turn = s.steps.findIndex((st) => st.kind === 'scrapped' && st.done);
    const steps = s.steps.map((st, i) => {
      const cls = ['ia-step', st.done ? 'is-done' : '', st.kind === 'scrapped' ? 'ia-step--scrapped' : '', turn > i ? 'is-left-behind' : ''].filter(Boolean).join(' ');
      return `    <li class="${cls}"><span class="ia-tick">${st.done ? TICK : ''}</span><span class="ia-step__label">${esc(st.label)}</span><span class="sr-only">: ${st.done ? 'done' : 'not done yet'}</span></li>`;
    });
    // Remind him (src/pages/ia.js), until the subject is done; then, in its place, Congratulate him (the
    // owner's call, 13 Dec 2026); shown once scripts run
    const remind = n < of
      ? `\n      <button class="ia-col__remind" type="button" data-ia-remind data-what="${esc(s.what ?? `${s.name} IA`)}" data-done="${n}" data-total="${of}" aria-label="Remind ${esc(ia.person)} about ${esc(s.name)}" hidden>Remind him</button>`
      : `\n      <button class="ia-col__remind ia-col__remind--cheer" type="button" data-ia-cheer data-what="${esc(s.what ?? `${s.name} IA`)}" data-done="${n}" data-total="${of}" aria-label="Congratulate ${esc(ia.person)} on ${esc(s.name)}" hidden>Congratulate him</button>`;
    return `<li class="ia-col${n === of ? ' is-complete' : ''}" data-subject="${esc(s.key)}">
  <header class="ia-col__head">
    <h2 class="ia-col__name">${esc(s.name)}</h2>
    <div class="ia-col__meta">
      <p class="ia-col__count"><span class="ia-col__done">${n}</span> / ${of}</p>${remind}
    </div>
  </header>
  ${bar(n, of, `${s.name}: steps done`, 'ia-bar ia-col__bar')}
  <ol class="ia-steps">
${steps.join('\n')}
  </ol>
</li>`;
  };
  const html = `<div class="ia-overall" data-ia-done="${done}" data-ia-total="${total}">
  <p class="ia-overall__count"><span class="ia-overall__n">${done}</span> of ${total} steps done</p>
  <p class="ia-overall__updated">Updated ${esc(updated)}</p>
</div>
${bar(done, total, 'All the IAs: steps done', 'ia-bar ia-overall__bar')}
<ul class="ia-grid">
${ia.subjects.map(col).join('\n')}
</ul>`;
  return html.split('\n').map((l, i) => (i && l ? pad + l : l)).join('\n');
}

// Remind him (ia.html): the popup that asks a visitor's name the first time (src/pages/ia.js then
// remembers it), and the note that says where the reminder went. Where it goes is set here, from
// content/ia.json: a push to Aadi's phone (ntfy.sh) and an email (FormSubmit).
function iaRemind(pad) {
  const { person, remind } = readIA();
  const p = esc(person);
  const html = `<dialog class="ia-ask" data-ia-ask data-person="${p}" data-ntfy-topic="${esc(remind.ntfyTopic)}" data-email="${esc(remind.email)}" aria-labelledby="ia-ask-title">
  <form class="ia-ask__inner" method="dialog" data-ia-ask-form>
    <h2 class="ia-ask__title" id="ia-ask-title" data-ia-ask-title>Remind ${p}</h2>
    <label class="sr-only" for="ia-ask-name">Your name</label>
    <input class="ia-ask__input" id="ia-ask-name" name="name" type="text" autocomplete="name" maxlength="40" placeholder="Your Name" required>
    <div class="ia-ask__actions">
      <button class="btn btn--inverse" type="submit" data-ia-ask-send>Send the reminder</button>
      <button class="btn btn--ghost" type="button" data-ia-ask-cancel>Cancel</button>
    </div>
  </form>
</dialog>
<div class="ia-toast" role="status" aria-live="polite" data-ia-toast></div>`;
  return html.split('\n').map((l, i) => (i && l ? pad + l : l)).join('\n');
}

/** @param {string[]} [only]  page keys or files to write (none: every page) */
export async function build(only = []) {
  // the grid's card is the publication's own (src/publication/cards.js: plain strings, no DOM),
  // loaded here rather than at the top so that importing the page list (vite.config.js) needs it not
  const cardsKit = await import('../../src/publication/cards.js');
  const { pieceCard, pieceRow } = cardsKit;
  // (a piece's writer is found by the name printed on it: one missing from content/writers.json
  // has no page, and no card on Meet our writers)
  if (!only.length) {
    for (const name of new Set(PIECES.map((p) => p.author).filter(Boolean))) {
      if (!writerNamed(name)) console.warn(`${name} writes for the publication but is not in content/writers.json`);
    }
  }
  for (const { file, key, reading, writer, galleryEvent } of PAGES) {
    if (only.length && !only.includes(key) && !only.includes(file)) continue;
    const path = join(ROOT, file);
    let src;
    try { src = readFileSync(path, 'utf8'); } catch { src = null; }
    // a reading page (or a writer's) is written whole each time, from its text (the same text gives
    // the same page)
    let out;
    if (reading) {
      const r = READING.find((p) => p.key === key);
      out = readingPage(key, r.piece ? piecePage(r.piece) : r.issue ? issuePage(r.issue, cardsKit) : key === 'pieces' ? piecesPage(cardsKit) : editorsNotePage());
    } else if (writer) out = readingPage(key, writerPage(writer, { pieceCard, pieceRow }));
    else if (galleryEvent) out = galleryEventPage(galleryEvent);
    else if (src === null) { console.warn(`skip ${file}: not found`); continue; }
    else out = src;
    const crlf = !!src?.includes('\r\n');
    out = out.replace(/\r\n/g, '\n');
    out = fill(out, 'head', head());
    out = fill(out, 'header', header(key));
    if (key !== 'home') out = fill(out, 'stage', stage((!reading && !writer) || key === 'pieces' || key.startsWith('issue-')));
    out = fill(out, 'pubbanner', pubBanner(key), '    ');
    out = fill(out, 'footer', footer(key));
    if (key === 'home') out = fill(out, 'links', pageLinks('home', '        ', 'curtain__links--dock', true), '        ');
    if (key === 'home') out = fill(out, 'issue', homeIssue(await import('../../src/publication/cards.js')), '          ');
    if (key === 'team') out = fill(out, 'team', team(), '      ');
    if (key === 'writers') out = fill(out, 'writers', writersMonths(), '      ');
    if (key === 'contact') out = fill(out, 'contacts', contacts('      '), '      ');
    if (key === 'sponsor') out = fill(out, 'contacts', contacts('        '), '        ');
    if (key === 'apply') out = fill(out, 'message', messageAsk('    '), '    ');
    if (key === 'gallery') out = fill(out, 'gallery', gallery('    '), '    ');
    if (key === 'flash-plays') {
      const { side, bill } = flashPlays();
      out = fill(out, 'flash-plays-side', indentBy(side, '      '), '      ');
      out = fill(out, 'flash-plays', indentBy(bill, '    '), '    ');
    }
    if (key === 'ia') out = fill(out, 'ia', iaTracker('      '), '      ');
    if (key === 'ia') out = fill(out, 'ia-remind', iaRemind('    '), '    ');
    out = out.replace(/(<a [^>]*data-instagram[^>]*href=")[^"]*(")/g, `$1${INSTAGRAM.href}$2`);
    if (crlf) out = out.replace(/\n/g, '\r\n');
    if (out !== src) { writeFileSync(path, out); console.log(`wrote ${file}`); }
    else console.log(`unchanged ${file}`);
  }
}

// run as a script (npm run pages; or, for some pages only, with their keys or files after it);
// importing the page list (vite.config.js) writes nothing
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await build(process.argv.slice(2));
