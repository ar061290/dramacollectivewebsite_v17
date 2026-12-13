// Boot: loader, stage (lazy), constellation sky, scroll scenes, reveals, nav, cursor, theme (and
// the earrings on its switch), music, intro.
import gsap from 'gsap';
import { onLite } from './util/governor.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import { SplitText } from 'gsap/SplitText.js';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin.js';
import { CustomEase } from 'gsap/CustomEase.js';
import { reducedMotion, probeWebGL, prefersStatic, readToken, phoneTier, liteTier } from './util/env.js';
import { mark as perfMark } from './util/perf.js';
import { setupField } from './util/field.js';
import { ConstellationField } from './constellation/Constellation.js';
import { playIntro } from './animations/intro.js';
import { setupNav } from './animations/nav.js';
import { setupBrandMark } from './animations/brand.js';
import { setupTransitions } from './site/transition.js';
import { setupCursor } from './animations/cursor.js';
import { setupReveals } from './sections/reveals.js';
import { setupCounters } from './sections/counters.js';
import { setupScenes } from './sections/scenes.js';
import { setupCountdown } from './sections/countdown.js';
import { setupDock } from './sections/dock.js';
import { setupPillars } from './sections/pillars.js';
import { setupTheme, skyTheme, currentTheme } from './ui/theme.js';
import { setupMusic } from './ui/music.js';
import { setupEarrings } from './ui/earrings.js';
import { tilt } from './site/tilt.js';
import { setupFlyIn } from './site/flyin.js';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrollToPlugin, CustomEase);
// GSAP looks whether it can sleep (nothing left to animate) every autoSleep frames, 120 by default: after
// every scroll, tap or tween it ticked on with nothing to do for up to 2 s, and every frame loop that waits
// for it to stand still (the home stage's, src/scene/Stage.js) with it. It looks every 30 now; while
// anything is animating it does not sleep, and a new tween wakes it, so no motion changes.
gsap.config({ autoSleep: 30 });
// lite tier: ScrollTrigger looks for a scroll it may have missed every 2 s rather than every 250 ms (each
// look asks for a frame of its own on a still page; today's browsers do not miss scroll events)
if (liteTier()) ScrollTrigger.config({ syncInterval: 2000 });
else onLite(() => ScrollTrigger.config({ syncInterval: 2000 })); // (the frame governor's verdict, src/util/governor.js)
CustomEase.create('curtain', '.22,.61,.36,1'); // --ease-curtain from the design system

// the statue: on the lite tier the same model with its pictures at 1024 pixels (tools/models/lite-maps.py),
// which lite.js would otherwise shrink to on the phone after downloading them at 2048
const STATUE = new URL('../assets/models/statue-rig.glb', import.meta.url).href;
const STATUE_LITE = new URL('../assets/models/statue-rig-lite.glb', import.meta.url).href;
const ASSETS = {
  statue: liteTier() ? STATUE_LITE : STATUE,
  logo: new URL('../assets/brand/mark.svg', import.meta.url).href,
  logoParts: new URL('../assets/brand/mark-regions.json', import.meta.url).href,
  albedo: new URL('../assets/textures/ring-albedo.webp', import.meta.url).href,
  normal: new URL('../assets/textures/ring-normal.webp', import.meta.url).href,
};

const reduced = reducedMotion();
const cleanups = [];
// ?debug: how long each step of the start takes (printed once the curtain is up)
const marks = [];
const mark = (name) => { perfMark(name); marks.push([name, Math.round(performance.now())]); };
let stage = null;
let sky = null;

async function boot() {
  window.dcBooted = true; // for the failsafe in the head (tools/pages/build.mjs)
  mark('boot');
  // the countdown's digits (act two) are the only type on the page in Lato's black weight: the browser
  // fetched it once they were made, after the curtain, and its arrival had every line reveal split itself
  // again (SplitText's autoSplit splits again whenever a font arrives) and the scroll's measures taken
  // again, in the middle of the intro. Asked for now, it arrives with the rest of the type, which the
  // curtain waits for as before.
  const blackType = document.querySelector('[data-countdown]') ? document.fonts.load('900 1em Lato').catch(() => {}) : null;
  cleanups.push(setupField());
  // arriving through the curtain from another page: part it now, onto the loader
  const arrivedVeiled = document.documentElement.classList.contains('is-veiled');
  // the season (data-season, set by the head script for the visitor's date: src/season/): its code is
  // fetched only then
  // (at Christmas, the curtain stays closed while Santa goes by on it: src/season/santa.js)
  const sleigh = document.documentElement.dataset.season === 'christmas' && arrivedVeiled && !reduced
    ? import('./season/santa.js').then((m) => m.flyAcross()).catch(() => {}) : null;
  if (document.documentElement.dataset.season === 'christmas') {
    import('./season/christmas.js').then((m) => { cleanups.push(m.setupChristmas({ reduced, arrivedVeiled })); }).catch((err) => console.warn('Christmas could not start.', err));
  }
  // (at New Year, the curtain stays closed while fireworks or confetti go off on it: src/season/newyear.js)
  const newYear = document.documentElement.dataset.season === 'newyear'
    ? import('./season/newyear.js').then((m) => { cleanups.push(m.setupNewYear({ reduced, arrivedVeiled })); return m.curtainHeld(); }).catch((err) => console.warn('The New Year could not start.', err))
    : null;
  const transitions = setupTransitions({ reduced });
  cleanups.push(transitions.dispose);
  transitions.open(sleigh || (arrivedVeiled ? newYear : null));
  // one frame for the loader to be painted before the rest of the start-up (the sky, the WebGL probe and
  // the stage's import took the page's thread for a tenth of a second before the first frame could be
  // painted); in a background tab, where no frame comes, it goes on after a tenth of a second
  await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 100); });

  // the theme and music switches work from the first moment, before the stage has loaded; the
  // music starts by itself once the curtain is up, and the earrings on the theme switch wait for it
  // too (their model is fetched once the page is idle)
  let curtainUp;
  const opened = new Promise((r) => { curtainUp = r; });
  cleanups.push(setupMusic({ reduced, opened }));
  const earrings = setupEarrings({ reduced, opened });
  cleanups.push(earrings.cleanup);
  cleanups.push(setupTheme({
    reduced,
    onSwitch: earrings.drop,
    onChange: (theme, { instant = false } = {}) => {
      sky?.setTheme(skyTheme());
      if (!stage) return;
      const daylight = theme === 'light' ? 1 : 0;
      // the new theme is being pictured for the circle that reveals it (src/ui/theme.js): the stage
      // takes its new light at once and draws it now, so the picture is already right
      if (instant) {
        gsap.killTweensOf(stage.state, 'daylight');
        stage.state.daylight = daylight;
        stage.renderOnce();
        stage.wake();
        return;
      }
      gsap.to(stage.state, { daylight, duration: reduced ? 0 : 0.7, ease: 'sine.inOut', overwrite: 'auto' });
    },
  }));

  // the loader is already running (index.html): the satin and the sunburst's rays
  const loader = document.querySelector('.loader');

  // the sky works everywhere, even without WebGL
  sky = new ConstellationField({
    canvas: document.querySelector('.stage__stars'),
    theme: skyTheme(),
    reducedMotion: reduced,
    covers: (x, y) => (stage ? stage.covers(x, y) : false),
  });

  const still = document.querySelector('.stage__fallback');
  // the still picture is fetched only when it is needed: no live stage, or the stage's WebGL context
  // taken away later (lossless WebP: the PNG's very pixels in 374 KB rather than 927)
  const loadStill = () => { if (!still.getAttribute('src')) still.src = new URL('../assets/fallback/hero.webp', import.meta.url).href; };

  // live scene or the still picture. The live stage loads behind the loader and goes on loading after it:
  // the curtain no longer waits for the statue (1.8 MB, then its shaders), only for the rays to go round
  // once; a statue that arrives later lights up then (attachStage, below).
  const gl = probeWebGL();
  const live = gl.ok && !prefersStatic(gl.renderer);
  const stageReady = live ? loadStage() : Promise.resolve(null);
  let stillShown = null;
  if (!live) {
    loadStill();
    still.hidden = false;
    mark('still shown');
    // never let a stalled decode hold the curtain
    stillShown = Promise.race([still.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  }

  // the type ready, and the loader's rays round once (by the clock as well, 2.3 s from the start: in a
  // background tab its timer beats once a second)
  const cycle = Promise.race([window.dcLoader?.cycle ?? Promise.resolve(), new Promise((r) => setTimeout(r, Math.max(0, 2300 - performance.now())))]);
  await Promise.all([document.fonts.ready, blackType, cycle, stillShown]);
  mark('fonts and loader cycle');
  // a statue already in (a visit with it in the cache): the curtain goes up on it, as it always did
  const PENDING = {};
  const early = await Promise.race([stageReady, Promise.resolve(PENDING)]);

  // curtain: loader out
  await gsap.to(loader, { autoAlpha: 0, duration: reduced ? 0 : 0.45, ease: 'curtain' });
  loader.classList.add('is-done');
  window.dcLoader?.stop();
  // the page scrolls again (index.html held it at the top while the loader was up)
  document.documentElement.classList.remove('is-loading');
  window.scrollTo(0, 0);
  mark('curtain up');
  window.dcUp = true;
  curtainUp();
  if (new URLSearchParams(location.search).has('debug')) console.info('start:', marks.map(([n, t]) => `${n} ${t} ms`).join(' · '));

  /** The live stage, once it is in: drawn, its scroll scenes, the pointer, the morph. */
  const attachStage = (s) => {
    stage = s;
    stage.state.daylight = currentTheme() === 'light' ? 1 : 0; // (the theme may have changed meanwhile)
    stage.setOccluder(document.querySelector('.curtain'));
    document.querySelector('.curtain')?.classList.add('has-stage-logo');
    stage.start();
    // the browser may take the stage's WebGL context away while the page is open (its GPU process
    // crashed): the still picture stands in, faded up, until the context is given back
    stage.onLost = () => {
      loadStill();
      still.hidden = false;
      gsap.fromTo(still, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduced ? 0 : 0.4, ease: 'curtain' });
    };
    stage.onRestored = () => {
      gsap.killTweensOf(still);
      still.hidden = true;
      gsap.set(still, { clearProps: 'opacity,visibility' });
      // once the stage has started again: whether it should settle and stop (at the footer, under the
      // Menu sheet) as before the loss, and the morph's programs and buffers warmed again in a quiet moment
      // (a context that comes back starts with nothing on the GPU)
      requestAnimationFrame(() => reapply?.());
      if (stage?.morph) {
        const rewarm = () => stage?.warmMorph();
        if (window.requestIdleCallback) requestIdleCallback(rewarm, { timeout: 4000 }); else setTimeout(rewarm, 1000);
      }
    };
    cleanups.push(setupScenes({ stage }));
    cleanups.push(app.setupStatueInteraction({ stage, sky }));
    const onPointer = (e) => {
      if (e.pointerType !== 'mouse' || reduced) return;
      stage.setPointer((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    cleanups.push(() => window.removeEventListener('pointermove', onPointer));
    // the phone tier (README): the morph (a large mesh, built in a worker, then put on the GPU) is made
    // once the visitor has begun to scroll toward it, rather than as soon as the intro ends; and the
    // stage's GPU memory is given back after half a minute in a hidden tab
    if (phoneTier()) {
      whenScrolled(0.5).then(() => { if (stage) prepareMorph(); });
      releaseWhenHidden();
    } else prepareMorph();
    if (new URLSearchParams(location.search).has('debug')) import('./ui/debug.js').then(({ setupDebug }) => cleanups.push(setupDebug({ stage })));
  };
  if (early !== PENDING && early) attachStage(early);
  sky.start();

  cleanups.push(setupNav({ reduced }));
  // the bar's Apply now and Become a sponsor fly to their own spots on the page, if it has any
  cleanups.push(setupFlyIn({ reduced }));
  cleanups.push(setupCursor({ reduced }));
  cleanups.push(setupReveals({ reduced }));
  // act four: the five pillars, prompt cards on a ring, turned by the scroll (and touch, mouse, keys)
  cleanups.push(setupPillars({ reduced, sky }));
  cleanups.push(setupCounters({ reduced }));
  // act two counts down to the production; the last act's copy docks into the footer
  const countdown = document.querySelector('[data-countdown]');
  if (countdown) cleanups.push(setupCountdown(countdown, reduced));
  cleanups.push(setupDock());
  // the Lotties load alongside the intro, never ahead of it (the hero's words must not wait on them)
  const lotties = setupLotties();

  // what the intro animates: the live lights; the still picture's opacity; or, while the statue is still
  // on its way, nothing (it lights up the same way once it is in)
  const stageLight = (s) => ({
    set: (l, r) => { Object.assign(s.state, { stageLight: l, ringReveal: r }); s.wake(); },
    tween: (vars) => gsap.to(s.state, vars),
  });
  const stillLight = {
    set: () => gsap.set(still, { autoAlpha: 1 }),
    tween: (vars) => gsap.fromTo(still, { autoAlpha: 0 }, { autoAlpha: 1, duration: vars.duration, ease: vars.ease }),
  };
  const waiting = { set: () => {}, tween: (vars) => gsap.to({}, { duration: vars.duration }) };
  const light = stage ? stageLight(stage) : live ? waiting : stillLight;
  if (!live && !reduced) gsap.set(still, { autoAlpha: 0 });
  playIntro({
    hero: document.querySelector('.hero'),
    light,
    scrollCue: { play: () => lotties.then(() => { cueOn = true; if (cueSeen) app.scrollCue?.play(); }) },
    reduced,
    onComplete: () => { mark('intro done'); ScrollTrigger.refresh(); },
  });
  // the statue that arrives after the curtain: its lights come up as in the intro, and its scenes join
  // the scroll; one that fails gives way to the still picture, faded up
  if (live && !stage) {
    stageReady.then((s) => {
      if (!s) {
        loadStill();
        still.hidden = false;
        gsap.fromTo(still, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduced ? 0 : 0.9, ease: 'curtain' });
        return;
      }
      attachStage(s);
      mark('statue lit');
      const l = stageLight(s);
      if (reduced) l.set(1, 1);
      else {
        l.tween({ stageLight: 1, duration: 0.9, ease: 'power2.out' });
        l.tween({ ringReveal: 1, duration: 0.6, ease: 'power1.out', delay: 0.45 });
      }
      reapply?.();
      ScrollTrigger.refresh();
    });
  }
  // the footer's mark leans toward the pointer, as on the other pages
  for (const el of document.querySelectorAll('[data-tilt]')) cleanups.push(tilt(el, { reduced, max: 10 }));

  watchVisibility();
}

/** The live stage: the code, the statue and its pictures, then its shaders. Resolves with the stage
 * ready to draw, or null where it failed (the still picture then; the failsafe, README). */
async function loadStage() {
  let s = null;
  try {
    const [{ Stage }, { setupStatueInteraction }] = await Promise.all([
      import('./scene/Stage.js'),
      import('./scene/interaction.js'),
    ]);
    app.setupStatueInteraction = setupStatueInteraction;
    mark('stage code');
    s = new Stage({
      container: document.querySelector('.stage__gl'),
      reducedMotion: reduced,
      colors: {
        warm: readToken('--gold-300'),
        cool: readToken('--slate-200'),
        rim: readToken('--slate-300'),
        floor: readToken('--plum-800'),
      },
    });
    s.state.daylight = currentTheme() === 'light' ? 1 : 0;
    s.preWarm(); // the shaders compile while the statue downloads (Stage.preWarm)
    // a statue that stops arriving (no bytes for 20 s: a stalled connection, not a slow one) gives way to
    // the still picture, as a statue that fails does (the failsafe, README)
    let arriving = performance.now();
    let watch = 0;
    const stalled = new Promise((_, reject) => {
      watch = setInterval(() => {
        // time the page spends hidden or frozen (a phone's screen off, the browser in the background) is
        // not a stall: the clock starts again when it is back
        if (document.hidden) { arriving = performance.now(); return; }
        if (performance.now() - arriving > 20000) reject(new Error('The statue stopped arriving.'));
      }, 1000);
    });
    const awake = () => { arriving = performance.now(); };
    document.addEventListener('visibilitychange', awake);
    document.addEventListener('resume', awake);
    try {
      await Promise.race([
        s.load({
          statueUrl: ASSETS.statue,
          textureUrls: { albedo: ASSETS.albedo, normal: ASSETS.normal },
          onProgress: () => { arriving = performance.now(); },
        }),
        stalled,
      ]);
    } finally {
      clearInterval(watch);
      document.removeEventListener('visibilitychange', awake);
      document.removeEventListener('resume', awake);
    }
    mark('statue loaded');
    // its shaders ready, so its first frames on the screen are smooth
    await s.warm();
    mark('shaders');
    return s;
  } catch (err) {
    console.error('Stage failed, showing the still picture instead.', err);
    s?.dispose();
    return null;
  }
}

// The morph mesh is built once the hero is up, in a worker (src/scene/morph.js); then, in a quiet
// moment, its vertices go to the GPU and its programs compile, so its first frame on screen is cheap.
/** Resolves once the page has been scrolled `screens` screens down. */
function whenScrolled(screens) {
  return new Promise((resolve) => {
    const check = () => {
      if (scrollY < innerHeight * screens) return;
      removeEventListener('scroll', check);
      resolve();
    };
    addEventListener('scroll', check, { passive: true });
    check();
  });
}

/**
 * The phone tier: after 30 s in a hidden tab the stage's WebGL context is let go (its GPU memory given
 * back: a phone short of memory may otherwise discard the whole tab), and asked for again when the tab is
 * back; meanwhile the stage shows its still picture, as when the browser drops a context itself.
 */
function releaseWhenHidden() {
  let timer = 0;
  let released = false;
  const onVisibility = () => {
    clearTimeout(timer);
    if (document.hidden) {
      timer = setTimeout(() => {
        if (!document.hidden || !stage || stage.lost) return;
        released = true;
        stage.renderer.forceContextLoss();
      }, 30000);
    } else if (released) {
      released = false;
      stage?.renderer.forceContextRestore();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);
  cleanups.push(() => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVisibility); });
}

async function prepareMorph() {
  try {
    const [svg, parts] = await Promise.all([
      fetch(ASSETS.logo).then((r) => r.text()),
      fetch(ASSETS.logoParts).then((r) => r.json()).catch(() => null), // without it, the morph is whole-figure
    ]);
    await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 300)));
    const morph = await stage?.prepareMorph(svg, parts);
    if (morph) mark('morph ready');
    if (morph) console.info(`morph ready: ${morph.triangles} triangles in ${morph.ms} ms (the logo ${morph.logoMs} ms)`, morph.parts);
    if (morph && stage) {
      await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 2000 }) : setTimeout(r, 300)));
      await stage.warmMorph();
    }
  } catch (err) {
    console.warn('Morph unavailable; the statue holds its pose instead.', err);
  }
}

const app = { scrollCue: null, setupStatueInteraction: null };
let cueOn = false; // the intro has started the scroll cue
let cueSeen = true; // the hero (and its cue) on the screen

async function setupLotties() {
  // scroll cue: a slow descending dot, two CSS animations the compositor plays (src/styles/layout.css:
  // the Lottie it was, frame for frame); with reduced motion the CSS's own still frame
  const cueEl = document.querySelector('.hero__cue');
  if (cueEl && !reduced) {
    const cue = {
      play: () => { cueEl.classList.add('is-playing'); cueEl.classList.remove('is-paused'); },
      pause: () => cueEl.classList.add('is-paused'),
    };
    app.scrollCue = cue;
    // the cue plays in the hero only: off the screen it rests
    const io = new IntersectionObserver(([e]) => { cueSeen = e.isIntersecting; if (!cueOn) return; if (cueSeen) cue.play(); else cue.pause(); });
    io.observe(cueEl);
    cleanups.push(() => io.disconnect());
  }

  // nav mark: the curtain rises on the mark once, and again on hover
  cleanups.push(await setupBrandMark({ reduced }));
}

// Pause both canvases when the tab is hidden or the stage is covered by the footer. Covered by the
// footer, the stage first plays out to where the scroll has got to (a fast scroll to the end leaves
// the scrubbed sequence behind it) and only then stops, so it never freezes mid-morph over the footer.
let reapply = null; // watchVisibility's apply, for a stage whose context has come back

function watchVisibility() {
  let stageInView = true;
  let covered = false; // the phone's Menu sheet over the page
  const apply = () => {
    if (document.hidden) { stage?.stop(); sky?.stop(); return; }
    if (covered) { sky?.hold('menu'); stage?.stopWhenSettled(); return; }
    sky?.release('menu');
    if (stageInView) { stage?.start(); sky?.start(); return; }
    sky?.stop();
    stage?.stopWhenSettled();
  };
  reapply = apply;
  const onMenu = (e) => { covered = e.detail === 'covered'; apply(); };
  document.addEventListener('dc:menu', onMenu);
  cleanups.push(() => document.removeEventListener('dc:menu', onMenu));
  // a pixel off the top: at the end of the page <main>'s foot sits exactly on the screen's top edge,
  // which an observer still counts as in view
  const io = new IntersectionObserver(([entry]) => { stageInView = entry.isIntersecting; apply(); }, { rootMargin: '-1px 0px 0px 0px' });
  io.observe(document.querySelector('main'));
  document.addEventListener('visibilitychange', apply);
  cleanups.push(() => { io.disconnect(); document.removeEventListener('visibilitychange', apply); });
}

/** Tear everything down: GPU resources, listeners, ScrollTriggers, SplitTexts, Lotties. */
export function destroy() {
  while (cleanups.length) {
    try { cleanups.pop()?.(); } catch (err) { console.warn(err); }
  }
  ScrollTrigger.getAll().forEach((t) => t.kill());
  sky?.dispose();
  stage?.dispose();
  sky = null;
  stage = null;
}

window.addEventListener('pagehide', (e) => { if (!e.persisted) destroy(); });
window.dramaCollective = { destroy, get stage() { return stage; }, get sky() { return sky; } };

boot().catch((err) => {
  // a start that throws before the curtain is up would leave the loader up for good: the page is shown
  // as it is without script instead (the failsafe, README); after that, the page is left as it is
  console.error('The home page could not start.', err);
  if (!window.dcUp) window.dcFailsafe?.();
});
