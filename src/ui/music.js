// Music, on by default: "the smell of old books, reading, writing and studying (a dark academia
// playlist)" by Dark Enigmatic (credited in the footer). The site opens with it playing unless the
// visitor has turned it off on an earlier page of this visit, or has asked their browser to save data.
// No browser lets a page start sound before the visitor has done anything on it (a scroll does not
// count), so on a first page the button shows that it is waiting, and the music starts with the
// visitor's first tap, click or key anywhere on the page.
// It plays from the site's own MP3 (public/music/the-smell-of-old-books.mp3) in a plain audio
// element. The file is the whole playlist (some 47 MB), so it is streamed: nothing of it is asked for
// until the music is wanted, and then only its first few bytes (the length) before playing from the
// chosen point, which is fetched from there on as it goes (in Chromium by the page itself, half a
// minute ahead, src/ui/musicStream.js; elsewhere by the browser).
//
// Each page starts the music somewhere new: a random point in the playlist, never its very start and
// never where the last page had got to, so every visit (and every page of it) opens on a different
// piece. Whether the visitor wants it on is remembered for this visit (sessionStorage), so the next
// page carries on playing if the browser lets it (a click on a link of the same site normally does;
// otherwise the button shows that it is waiting, and it starts with the visitor's next tap, click or
// key, on the button or anywhere else). It fades in and out, and pauses while the tab is hidden.
//
// Besides the button, it answers the play and pause shortcuts people already use:
//   - the system's own media controls, through the browser's media session: media keys, a touchpad
//     gesture set to play/pause (a three-finger tap on many laptops), headset buttons, the browser's
//     and the phone's own controls. Playing it from there while the tab is hidden is heard there too
//     (the visitor asked for it); otherwise a hidden tab still pauses it.
//   - K on the page, as on video sites, wherever the visitor is not typing;
//   - a three-finger tap on a touch screen.
// All of them turn it on or off just as the button does (and are remembered as the button is); a
// pause from outside the page with no media session (a headset unplugged) counts as turning it off.
import gsap from 'gsap';
import { canStream, streamInto } from './musicStream.js';

// At the New Year (26 December to 1 January, src/season/newyear.js), and only then: the site's own party
// loop instead (a minute long, looped; public/ny/audio), and a record scratch each time the visitor turns the
// music on or off (the owner's calls, 13 Dec).
const NEW_YEAR = document.documentElement.dataset.season === 'newyear';
export const TRACK = NEW_YEAR ? { title: 'New Year party', by: 'The Drama Collective' } : {
  title: 'the smell of old books, reading, writing and studying (a dark academia playlist)',
  by: 'Dark Enigmatic',
};
const VOLUME = 0.6; // of full volume: background music, under the page
// the mark, shown with the track by the system's media controls
// (lossless WebP: the mark's very pixels in 31 KB, against the page's 81 KB PNG; only the system's media card shows it)
const ARTWORK = new URL('../../assets/brand/mark-gold-art.webp', import.meta.url).href;
// the site's own recording: under Vite, public/ is the site's root; run without a build, it is the folder
const site = (path) => (import.meta.env ? new URL(path, document.baseURI).href : new URL(`../../public/${path}`, import.meta.url).href);
const FILE = site(NEW_YEAR ? 'ny/audio/party-loop.mp3' : 'music/the-smell-of-old-books.mp3');
const SCRATCH = NEW_YEAR ? site('ny/audio/record-scratch.mp3') : null;
const DUCKED = 0.2; // of VOLUME, while a page has asked the music to step back (dc:music-duck)
const KEY = 'dc-music'; // { on, t }: whether the visitor wants it, and where it had got to (seconds)
// the events that count as the visitor's own doing, inside which a browser lets music start. A touch's
// pointerdown is not one (its pointerup and touchend are), and Safari, like every browser on iOS, lets
// it start only inside a touchend or a click, so all of these are listened for.
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];

const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
const write = (v) => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: it starts over */ } };

/**
 * A point to start from in a playlist `duration` seconds long: well clear of the start and the very
 * end, and at least a tenth of the playlist away from `last` (where the previous page had got to).
 */
function pickStart(duration, last) {
  const from = Math.min(30, duration * 0.03);
  const to = duration - Math.min(90, duration * 0.08);
  if (!(to > from)) return 0; // too short to choose from (it is never this short, but never throw)
  let t = from;
  for (let i = 0; i < 8; i++) {
    t = from + Math.random() * (to - from);
    if (typeof last !== 'number' || Math.abs(t - last) > duration * 0.1) break;
  }
  return t;
}

/**
 * @param {{ reduced: boolean, opened?: Promise<void> }} o  opened: the page's curtain is up (the music
 *   starts by itself only then; a press of the button before then starts it at once)
 */
export function setupMusic({ reduced, opened }) {
  const button = document.querySelector('[data-music-toggle]');
  if (!button) return () => {};

  let wanted = false; // the visitor's choice; the audio may be briefly paused while the tab is hidden
  let blocked = false; // wanted, but the browser would not let it start on its own: it waits for the visitor
  let audio = null;
  let stream = null; // Chromium: the page feeding the element (src/ui/musicStream.js)
  let placed = false; // whether this page's random starting point has been set
  let fade = null;
  let waitGesture = null; // while it is blocked: the next tap, click or key starts it
  const level = { v: 0 }; // the volume being faded (0..VOLUME)
  let sounding = false; // playing, as far as this page knows ('playing' to 'pause')
  let ownPause = false; // a pause this page asked for, not one from outside (see 'pause')
  let fromAway = false; // started from the system's controls while the tab is hidden: heard there too
  let multiTouch = false; // a touch of two or more fingers is under way (or just ended)
  let everPlayed = false; // played on this page at least once: the browser then sends media keys to its media session
  let disposed = false; // the page has been taken down
  const session = 'mediaSession' in navigator ? navigator.mediaSession : null;
  const saveData = navigator.connection?.saveData === true; // the visitor's browser asks to save data
  const last = read().t; // where the previous page had got to, to start well away from it

  const setUi = (state) => {
    // held back by the browser it is not playing, so it is not shown as on (nor as 'Now playing'):
    // it is marked out instead as waiting for the visitor, whose click on it then starts it
    const on = wanted && !blocked;
    button.setAttribute('aria-pressed', String(on));
    button.classList.toggle('is-playing', on && state === 'playing');
    button.classList.toggle('is-loading', on && state === 'loading');
    button.classList.toggle('is-blocked', wanted && blocked);
    button.title = !wanted ? 'Play music (K)'
      : blocked ? 'Play music (K; your browser waits for a tap, click or key to start it)'
        : `Now playing: ${TRACK.title}, ${TRACK.by} (K to pause)`;
    if (session) {
      try { session.playbackState = on && state === 'playing' ? 'playing' : audio ? 'paused' : 'none'; } catch { /* older browsers */ }
    }
  };

  const fadeTo = (to, duration, onComplete) => {
    fade?.kill();
    fade = gsap.to(level, {
      v: to,
      duration: reduced ? 0 : duration,
      ease: 'sine.inOut',
      onUpdate: () => { if (audio) audio.volume = Math.max(0, Math.min(1, level.v)); },
      onComplete,
    });
  };

  // its level: full, or a fifth of it while a page has asked it to step back (see duck)
  let duckUntil = 0, duckTimer = 0;
  const loud = () => (Date.now() < duckUntil ? VOLUME * DUCKED : VOLUME);
  // heard: unmuted (it is muted until it first really plays, see start) and faded up
  const rise = () => {
    if (!audio) return;
    audio.muted = false;
    // a hidden tab is given no frames to fade in (started there from the system's controls): set
    if (document.hidden) { fade?.kill(); level.v = loud(); audio.volume = level.v; return; }
    fadeTo(loud(), 1.6);
  };
  // every pause this page makes itself goes through here, so 'pause' can tell it from one from outside
  const halt = () => {
    if (!audio || audio.paused) return;
    ownPause = true;
    audio.pause();
  };

  const forgetGesture = () => {
    if (!waitGesture) return;
    for (const type of GESTURES) document.removeEventListener(type, waitGesture, true);
    waitGesture = null;
  };
  // autoplay was refused: start on the visitor's next tap, click or key anywhere but the music button
  // (whose click, in this state, starts it too: see toggle). The listener stays until the music is
  // really playing, as one tap brings several of these events and a browser may let only the last of
  // them start it.
  const awaitGesture = () => {
    if (waitGesture) return;
    waitGesture = (e) => {
      if (button.contains(e.target)) return;
      // the shortcuts start it themselves (K, a three-finger tap): this would start it, then the
      // shortcut would turn it off again
      if (e.type === 'keydown' && (isShortcut(e) || isMediaKey(e))) return;
      if (multiTouch && e.type !== 'keydown') return;
      if (wanted && audio?.paused && !document.hidden) { load(); play(); }
    };
    for (const type of GESTURES) document.addEventListener(type, waitGesture, true);
  };

  const play = () => {
    if (!audio) return;
    if (!audio.paused) {
      // turned back on while still fading out: fade back in rather than pause at the end of it (or,
      // if it is still finding its place, leave that to 'playing')
      fade?.kill();
      if (audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !audio.seeking) { setUi('playing'); rise(); }
      else setUi('loading');
      return;
    }
    blocked = false;
    setUi('loading');
    audio.play().catch((err) => {
      // turned off or paused for a hidden tab meanwhile, or another try (the same tap's next event) took
      if (!wanted || !audio?.paused || err?.name === 'AbortError') return;
      if (err?.name === 'NotAllowedError') { blocked = true; setUi('paused'); awaitGesture(); }
      else console.warn('Music could not start.', err);
    });
  };

  const build = () => {
    audio = new Audio();
    // only the length is asked for until it plays; then it streams from the chosen point
    audio.preload = 'metadata';
    audio.loop = true;
    audio.volume = 0;
    level.v = 0;
    audio.addEventListener('playing', () => {
      sounding = true;
      everPlayed = true;
      blocked = false;
      forgetGesture();
      // playing although it is off (resumed by the browser or the phone after it paused it, or after
      // a pause from outside): stopped, silently, so the button and what is heard agree
      if (!wanted) { fade?.kill(); level.v = 0; audio.volume = 0; halt(); return; }
      setUi('playing');
      // only if it is still wanted: turned off while it was finding its place, it is stop()'s fade-out
      // that pauses it, and a fade up here would cut that short and leave it playing, the button off
      if (wanted && (!document.hidden || fromAway)) rise();
    });
    audio.addEventListener('waiting', () => setUi('loading'));
    audio.addEventListener('pause', () => {
      const own = ownPause;
      ownPause = false;
      // paused from outside the page while it was playing and in view (a headset unplugged, the
      // phone's own controls where there is no media session): the visitor's doing, so it is off
      if (!own && sounding && wanted && !document.hidden) { wanted = false; forgetGesture(); remember(); }
      // stopped from outside with its level up: back to nothing, so it fades in when next turned on
      if (!own) { fade?.kill(); level.v = 0; if (audio) audio.volume = 0; }
      sounding = false;
      setUi('paused');
    });
    audio.addEventListener('error', () => {
      if (!audio?.error) return;
      console.warn('Music could not load.', audio.error);
      wanted = false;
      write({ on: false });
      teardown();
      setUi('paused');
    });
    // a new point in the playlist for this page, as soon as its length is known (it has been asked to
    // play already, and is muted or silent until it really does)
    audio.addEventListener('loadedmetadata', () => {
      if (!placed && Number.isFinite(audio.duration)) {
        placed = true;
        try { audio.currentTime = pickStart(audio.duration, last); } catch { /* not seekable here: it plays from the top */ }
      }
    }, { once: true });
  };

  // the file is given only when it is to be heard: at the curtain, or inside the visitor's own tap, click or
  // key. Until then the element can be asked to play without anything being fetched, so a browser that
  // refuses says so at once, and one that allows it simply waits for the file.
  const load = () => {
    if (!audio) build();
    if (audio.getAttribute('src')) return;
    // (the New Year's loop is a single megabyte, all of it heard over and over: from the plain file)
    if (NEW_YEAR || !canStream()) { audio.src = FILE; return; }
    const a = audio;
    stream = streamInto(a, FILE, {
      // it could not start (no byte ranges where the site is served, say): the plain file, as elsewhere
      onFail: () => {
        stream = null;
        if (audio !== a) return;
        a.src = FILE;
        if (wanted && !document.hidden) play();
      },
    });
  };

  // Inside the visitor's click: the element is made and set playing there and then, not once its
  // length is in, since Safari (and every browser on iOS) lets audio start only inside the visitor's
  // own tap or click, and from then on lets that element play. Until it really plays, from its new
  // place, it is muted rather than only silent: iOS ignores volume, so the fade cannot hush it there.
  const start = () => {
    load();
    if (!placed) audio.muted = true;
    play();
  };

  const teardown = () => {
    fade?.kill();
    forgetGesture();
    blocked = false;
    if (!audio) return;
    halt();
    stream?.dispose();
    stream = null;
    audio.removeAttribute('src');
    audio.load(); // drop the stream
    audio = null;
  };

  const stop = () => {
    forgetGesture();
    blocked = false;
    // not heard yet (still finding its place, or held back by the browser): nothing to fade, so it
    // stops at once; so it does in a hidden tab (paused there from the system's controls), which is
    // given no frames to fade out in. The level goes back to nothing, so it fades in when next on.
    if (!audio || audio.paused || level.v <= 0 || document.hidden) {
      fade?.kill();
      level.v = 0;
      if (audio) audio.volume = 0;
      halt();
      setUi('paused');
      return;
    }
    // the element is kept, paused where it is: turned on again on this page, it carries on from there
    fadeTo(0, 0.6, () => { halt(); setUi('paused'); });
    // and if the tab is hidden during the fade (which is then given no frames), a timer, which still
    // runs there, finishes it
    const a = audio;
    setTimeout(() => {
      if (wanted || audio !== a || a.paused) return;
      fade?.kill();
      level.v = 0;
      a.volume = 0;
      halt();
      setUi('paused');
    }, 700);
  };

  const remember = () => {
    const t = audio && placed ? audio.currentTime : undefined;
    write({ on: wanted, t: typeof t === 'number' ? t : last });
  };

  // the button answers at once; the audio's own events then say when it is really playing
  const turnOn = () => {
    // wanted already (held back by the browser, or paused while the tab was hidden): this, the
    // visitor's own doing, starts it
    if (wanted) { if (!audio || audio.paused) start(); return; }
    wanted = true;
    remember();
    setUi('loading');
    start();
  };
  const turnOff = () => {
    if (!wanted) return;
    wanted = false;
    fromAway = false;
    remember();
    setUi('paused');
    stop();
  };
  // New Year: the record scratch, on the visitor's every turn of it on or off (the button, K, a
  // three-finger tap, the play/pause key), and only in view; for the button's own press, once the DJ set
  // that press lowers out of it has landed (it says so: dc:music-scratch, src/season/ny/turntable.js, which
  // marks the button data-ny-dj). Its element is made once the curtain is up (see below), or at the first turn.
  let scratch = null;
  const makeScratch = () => {
    if (!SCRATCH || scratch) return;
    scratch = new Audio(SCRATCH);
    scratch.preload = 'auto';
    scratch.volume = 0.75;
  };
  const scratchIt = () => {
    if (!SCRATCH || document.hidden) return;
    makeScratch();
    try { scratch.currentTime = 0; } catch { /* not loaded yet: it plays from the start anyway */ }
    scratch.play().catch(() => { /* refused or cut short: the music turns on or off all the same */ });
  };
  // held back by the browser, it is not on in the visitor's eyes: the button (or a shortcut) starts
  // it then, rather than turning it off
  const toggle = (scratch = true) => {
    if (scratch) scratchIt();
    if (wanted && !blocked && !(audio?.paused && document.hidden)) turnOff(); else turnOn();
  };

  // ---- the shortcuts ----
  // K, wherever the visitor is not typing (and not with Ctrl, Alt or Cmd: those are the browser's). A
  // radio button or a checkbox takes no text, so K there is the shortcut too.
  const NOT_TEXT = ['radio', 'checkbox', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image'];
  function isShortcut(e) {
    if (e.key !== 'k' && e.key !== 'K') return false;
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return false;
    const el = e.target;
    if (el?.tagName === 'INPUT') return NOT_TEXT.includes(el.type);
    return !el?.closest?.('textarea, select, [contenteditable]:not([contenteditable="false"])');
  }
  // the play/pause media keys (and a touchpad gesture set to send them) reach the page as keys while
  // nothing has played on it: the browser has no media session to give them to yet. Once the music
  // has played, the browser sends them to the session instead (ACTIONS below), never to both.
  function isMediaKey(e) {
    return !everPlayed && ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop'].includes(e.key);
  }
  const onKey = (e) => {
    if (e.repeat || e.defaultPrevented) return;
    if (isMediaKey(e)) {
      if (e.key === 'MediaPlayPause') toggle();
      else if (e.key === 'MediaPlay') turnOn();
      else turnOff();
      return;
    }
    if (isShortcut(e)) toggle();
  };
  // a three-finger tap: three fingers down together, none moved far, all lifted quickly. Its last
  // touchend is the visitor's own doing, inside which every browser lets the music start.
  let tap = null; // { t0, max, starts: Map(id -> [x, y]), moved }
  const onTouchStart = (e) => {
    if (e.touches.length === e.changedTouches.length) {
      // a new touch: fingers already on the screen are not part of it
      multiTouch = false;
      tap = { t0: e.timeStamp, max: 0, starts: new Map(), moved: false };
    }
    if (!tap) return;
    for (const t of e.changedTouches) tap.starts.set(t.identifier, [t.clientX, t.clientY]);
    tap.max = Math.max(tap.max, e.touches.length);
    if (e.touches.length >= 2) multiTouch = true;
  };
  const onTouchMove = (e) => {
    if (!tap) return;
    for (const t of e.changedTouches) {
      const s = tap.starts.get(t.identifier);
      if (s && Math.hypot(t.clientX - s[0], t.clientY - s[1]) > 24) tap.moved = true;
    }
  };
  // once the last finger is off: the multi-finger touch's own events have gone by, so the next
  // click (a mouse, a touchpad) may start the music again
  const touchOver = () => setTimeout(() => { multiTouch = false; });
  const onTouchEnd = (e) => {
    if (!e.touches.length) touchOver();
    if (!tap || e.touches.length) return;
    const t = tap;
    tap = null;
    if (t.max === 3 && !t.moved && e.timeStamp - t.t0 < 450) toggle();
  };
  const onTouchCancel = (e) => { tap = null; if (!e.touches.length) touchOver(); };
  document.addEventListener('keydown', onKey);
  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove', onTouchMove, { passive: true });
  document.addEventListener('touchend', onTouchEnd, { passive: true });
  document.addEventListener('touchcancel', onTouchCancel, { passive: true });

  // the system's own controls (media keys, touchpad gestures, headsets, the browser's and the phone's
  // controls): the same on and off. They reach the page once its music has played.
  // (pause and stop also stop it if it is still fading out, already off)
  const silence = () => { if (wanted) turnOff(); else if (audio && !audio.paused) stop(); };
  const ACTIONS = {
    play: () => { fromAway = document.hidden; turnOn(); },
    pause: silence,
    stop: silence,
  };
  if (session) {
    try {
      if (typeof MediaMetadata === 'function') {
        session.metadata = new MediaMetadata({
          title: TRACK.title,
          artist: TRACK.by,
          album: 'The Drama Collective',
          artwork: [{ src: ARTWORK, sizes: '615x615', type: 'image/webp' }],
        });
      }
    } catch { /* no metadata: the controls still work */ }
    for (const [action, fn] of Object.entries(ACTIONS)) {
      try { session.setActionHandler(action, fn); } catch { /* an action this browser does not know */ }
    }
  }

  const timer = setInterval(() => { if (wanted) remember(); }, 2000);

  // the visitor's choice as stored for this visit (another page may have changed it since this one
  // was last in view: back to it from the back/forward cache)
  const storedWant = () => read().on ?? !saveData;
  const onVisibility = () => {
    // hidden while it is still fading out, after being turned off: stopped at once (no frames there)
    if (document.hidden && audio && !wanted && !audio.paused) {
      fade?.kill();
      level.v = 0;
      audio.volume = 0;
      halt();
      setUi('paused');
      return;
    }
    // back in view: if the visitor turned it on or off on another page meanwhile, that choice holds
    if (!document.hidden) {
      const want = storedWant();
      if (want !== wanted) { if (want) turnOn(); else turnOff(); return; }
    }
    if (!wanted || !audio) return;
    fromAway = false;
    if (document.hidden) {
      remember();
      // paused at once, not faded: a fade is drawn frame by frame, and a hidden tab is given no frames,
      // so it would never reach its end (nor the pause there). The level goes back to nothing, so the
      // music fades in again when the tab is back.
      fade?.kill();
      level.v = 0;
      audio.volume = 0;
      halt();
    } else play();
  };

  const onPageShow = (e) => {
    if (!e.persisted) return;
    const want = storedWant();
    if (want !== wanted) { if (want) turnOn(); else turnOff(); }
  };
  const onButton = () => toggle(!button.hasAttribute('data-ny-dj'));
  button.addEventListener('click', onButton);
  document.addEventListener('dc:music-scratch', scratchIt);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pageshow', onPageShow);
  window.addEventListener('pagehide', remember);
  setUi('paused');

  // the lite tier: the bars hold still while the page scrolls, and go on from where they were once it
  // has stopped (drawn on the page's thread, their motion is a frame of the page's style, layout and
  // paint: src/styles/components.css)
  let heldTimer = 0;
  const onScroll = () => {
    if (!document.documentElement.classList.contains('tier-lite')) return;
    if (heldTimer) clearTimeout(heldTimer); else button.classList.add('is-held');
    heldTimer = setTimeout(() => { heldTimer = 0; button.classList.remove('is-held'); }, 200);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // every tier: the bars hold still while the button is out of sight (the bar slid up out of view as
  // the page scrolls down; on the publication and its reading pages, tucked above the screen until it
  // is called down), and go on from where they were as soon as the bar starts back (its slide begins
  // before the observer can see it). Out of sight, their motion was still a frame of the page's style,
  // layout and paint each time, most of a reading page's work at rest.
  const bar = button.closest('.topbar');
  let unseen = false;
  const setUnseen = (on) => { if (on !== unseen) { unseen = on; button.classList.toggle('is-unseen', on); } };
  const sight = new IntersectionObserver(([e]) => setUnseen(!e.isIntersecting));
  sight.observe(button);
  const moves = (e) => (e.propertyName === 'transform' && e.target === button.parentElement) || (e.propertyName === 'top' && e.target === bar);
  const onSlide = (e) => { if (moves(e)) setUnseen(false); };
  // (looked at again once a slide is over: one turned back half way would leave the observer nothing new to report)
  const onSlid = (e) => { if (moves(e)) { sight.unobserve(button); sight.observe(button); } };
  bar?.addEventListener('transitionrun', onSlide);
  bar?.addEventListener('transitionend', onSlid);
  bar?.addEventListener('transitioncancel', onSlid);

  // on unless the visitor turned it off earlier in this visit (or their browser is set to save data:
  // the playlist is a large file): from a new point. It is asked to play at once, silent (volume 0, but
  // not muted: a browser may let a muted start through, then stop it when it is unmuted), but with no file
  // yet, so that a refusal shows on the button straight away and the visitor's first tap, click or key
  // starts it, as ever. The file itself comes once the page's curtain is up: with it, and with the
  // artwork the system's media controls fetch for it, it would otherwise share the link with the page's
  // own loading.
  if (storedWant()) {
    wanted = true;
    build();
    if (document.hidden) setUi('paused'); else play();
    Promise.resolve(opened).then(() => {
      if (disposed || !wanted || !audio || audio.getAttribute('src')) return; // off, or started by the visitor
      load();
      if (document.hidden) setUi('paused'); else play();
    });
  }

  // a jump to somewhere new in the playlist, asked for by a page (To do, as a task is ticked done:
  // the event dc:music-jump): only while it is playing, a quick fade down, a new point well away from
  // where it was (pickStart), and up again once it is there (the stream follows the seek by itself)
  const jump = () => {
    if (!audio || !wanted || blocked || audio.paused || !placed || !Number.isFinite(audio.duration)) return;
    const a = audio;
    fadeTo(0, 0.25, () => {
      if (audio !== a || !wanted || a.paused) return;
      a.addEventListener('seeked', () => { if (audio === a && wanted) rise(); }, { once: true });
      try { a.currentTime = pickStart(a.duration, a.currentTime); } catch { rise(); }
    });
  };
  document.addEventListener('dc:music-jump', jump);

  // a page asking the music to step back for a while (the New Year's countdown and cheer, src/season/ny/
  // countdown.js: the event dc:music-duck, detail.ms): faded down to a fifth, and up again once that time is over
  const duck = (e) => {
    const ms = Number(e.detail?.ms) || 0;
    if (ms <= 0) return;
    duckUntil = Date.now() + ms;
    clearTimeout(duckTimer);
    const sounds = () => audio && wanted && !blocked && !audio.paused && !document.hidden;
    if (sounds() && level.v > 0) fadeTo(loud(), 0.8);
    duckTimer = setTimeout(() => { if (sounds()) fadeTo(VOLUME, 2.5); }, ms);
  };
  document.addEventListener('dc:music-duck', duck);
  // New Year: the scratch fetched (some 18 KB) once the curtain is up, so the first turn of the music has it at hand
  if (SCRATCH) Promise.resolve(opened).then(() => { if (!disposed) makeScratch(); });

  return () => {
    disposed = true;
    clearInterval(timer);
    if (wanted) remember();
    document.removeEventListener('dc:music-jump', jump);
    document.removeEventListener('dc:music-duck', duck);
    clearTimeout(duckTimer);
    scratch?.pause();
    scratch = null;
    button.removeEventListener('click', onButton);
    document.removeEventListener('dc:music-scratch', scratchIt);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('touchstart', onTouchStart);
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('touchend', onTouchEnd);
    document.removeEventListener('touchcancel', onTouchCancel);
    if (session) {
      for (const action of Object.keys(ACTIONS)) { try { session.setActionHandler(action, null); } catch { /* unknown */ } }
      try { session.metadata = null; session.playbackState = 'none'; } catch { /* older browsers */ }
    }
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pageshow', onPageShow);
    window.removeEventListener('pagehide', remember);
    window.removeEventListener('scroll', onScroll);
    clearTimeout(heldTimer);
    button.classList.remove('is-held');
    sight.disconnect();
    bar?.removeEventListener('transitionrun', onSlide);
    bar?.removeEventListener('transitionend', onSlid);
    bar?.removeEventListener('transitioncancel', onSlid);
    button.classList.remove('is-unseen');
    teardown();
  };
}
