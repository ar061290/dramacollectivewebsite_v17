// New Year: the drop and return of a prop hung from a button in the top bar (the disco ball, disco.js;
// the DJ set, turntable.js), after the theme switch's earrings (src/ui/earrings.js). The prop comes down
// out of the button on its line from behind the bar's lower edge (above that edge only a narrow slot
// under the button shows anything: the top of its line), lands with a lively bounce on the line, hangs a
// moment swinging a little, and goes back up into the button, still swinging. It never takes the pointer.
//
// All of it is transforms played by the compositor (Web Animations). The motion is worked out once, when
// the prop is sent down: sampled 60 times a second into keyframes for its line's swing (a rotation about
// the button) and its lift (a translation along the line), so nothing runs on the page's thread while it
// moves, and the layout is read once, then (the button, the bar's edge). Pressed again while it is out,
// it carries on from wherever it is (the motion is a function of time, so where it is now is known
// without reading the page). It goes straight back up when the bar leaves (the bar sliding away as the
// page scrolls down, or the publication's going back up), or when the window is resized.
// With reduced motion there is no drop and no swing: it fades in hanging still, and out again.

const HZ = 60; // keyframes a second: fine enough that the bounce keeps its peaks
const BOUNCE = { period: 240, decay: 0.011 }; // ms, and per ms: the line taking the prop's weight
const NOD = 0.0032; // the line's jolt when the prop is pressed again while it hangs (lift a ms)
const STILL = { fadeIn: 300, fadeOut: 320 }; // ms: reduced motion's fade

const el = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };

/** Lift (1: up in the button, 0: hanging at rest) going back up from 0, a short dip first, then on up. */
const riseCurve = (s) => -0.04 * Math.sin(Math.PI * Math.min(1, s / 0.28)) + Math.max(0, (s - 0.1) / 0.9) ** 1.9;

/**
 * The motion from a lift `u0` and swing `th0` (deg): a fall (as under gravity, from as high as it is),
 * the bounce on the line, a hang, and the rise. Returns where it is at any time (ms), when it lands on its
 * line (`land`, ms) and when it is over.
 */
function fallPlan({ u0, th0, fall, hold, rise, swing, period, decay, kick }) {
  const falling = u0 > 0.02;
  const tf = falling ? fall * Math.sqrt(Math.min(u0, 1.2)) : 0;
  const v = falling ? (2 * u0) / tf : NOD; // its speed as the line takes it (lift a ms)
  const wd = (2 * Math.PI) / BOUNCE.period;
  const amp = v / wd;
  const tr = tf + hold;
  const w = (2 * Math.PI) / period;
  const a0 = th0 ?? swing;
  return {
    end: tr + rise,
    land: tf,
    at(t) {
      let u = t < tf ? u0 * (1 - (t / tf) ** 2) : -amp * Math.exp(-BOUNCE.decay * (t - tf)) * Math.sin(wd * (t - tf));
      let th = a0 * Math.exp(-t / decay) * Math.cos(w * t);
      if (t > tr) {
        const s = Math.min(1, (t - tr) / rise);
        u += riseCurve(s);
        th += kick * Math.sin(w * 1.3 * (t - tr)) * Math.min(1, s * 2);
      }
      return [u, th];
    },
  };
}

/** Straight back up from lift `u0` and swing `th0`: no hang, quicker the higher it already is. */
function upPlan({ u0, th0, rise, period, decay, kick }, quick) {
  const d = rise * (quick ? 0.55 : 0.8) * (0.4 + 0.6 * Math.min(1, Math.max(0, 1 - u0)));
  const w = (2 * Math.PI) / period;
  return {
    end: d,
    at(t) {
      const s = Math.min(1, t / d);
      const u = u0 + (1 - u0) * s ** 1.7;
      const th = th0 * Math.exp(-t / decay) * Math.cos(w * t) + kick * 0.6 * Math.sin(w * 1.3 * t) * s;
      return [u, th];
    },
  };
}

/**
 * A hanger for one prop. Its parts, for the caller to fill: `lift` (the prop and its line, drawn about the
 * pivot: x across, y down from the point under the button it hangs from; the line must reach up past
 * the pivot by a fifth of `hide`, since the bounce takes it below its rest) and `slotLine` (the top of the
 * line in the slot under the button, from the pivot down to the bar's edge).
 * @param {{ name: string, reduced: boolean }} o
 */
export function makeHanger({ name, reduced }) {
  const root = el(`ny-drop ny-drop--${name}`);
  root.setAttribute('aria-hidden', 'true');
  const stage = el('ny-drop__stage'); // below the bar's edge, where the prop hangs
  const swing = el('ny-drop__swing');
  const lift = el('ny-drop__lift');
  const slot = el('ny-drop__slot'); // the narrow slot under the button, in the bar
  const slotSwing = el('ny-drop__swing');
  const slotLine = el('ny-drop__line');
  swing.append(lift);
  stage.append(swing);
  slotSwing.append(slotLine);
  slot.append(slotSwing);
  root.append(stage, slot);

  let geo = null; // where it hangs: { px, py, edge, hide }
  let opts = null; // the motion's settings
  let plan = null; // the motion under way
  let anims = [];
  let followers = []; // other elements moved with it: { el, map(u, th) => transform }
  let bar = null;
  let onGone = null;
  let still = false; // reduced motion's fade under way

  const cancel = () => { for (const a of anims) a.cancel(); anims = []; };

  /** It is up in the button: nothing of it is left on the page. */
  const finish = () => {
    cancel();
    plan = null;
    still = false;
    unwatch();
    root.remove();
    const cb = onGone;
    onGone = null;
    cb?.();
  };

  /** Play `p` from its start: every part's keyframes sampled from it, all on the compositor. */
  const run = (p) => {
    cancel();
    plan = p;
    const n = Math.max(2, Math.ceil((p.end * HZ) / 1000) + 1);
    const liftK = [], swingK = [], slotK = [], fk = followers.map(() => []);
    for (let i = 0; i < n; i++) {
      const [u, th] = p.at((p.end * i) / (n - 1));
      liftK.push({ transform: `translate3d(0, ${(-u * geo.hide).toFixed(1)}px, 0)` });
      swingK.push({ transform: `rotate(${th.toFixed(2)}deg)` });
      // the top of the line shows in the slot only while the prop is below the bar's edge
      slotK.push({ opacity: Math.min(1, Math.max(0, (1 - u) / 0.05)).toFixed(2) });
      followers.forEach((f, j) => fk[j].push({ transform: f.map(u, th) }));
    }
    const timing = { duration: p.end, easing: 'linear', fill: 'forwards' };
    anims = [
      lift.animate(liftK, timing), swing.animate(swingK, timing),
      slotSwing.animate(swingK, timing), slot.animate(slotK, timing),
      ...followers.map((f, j) => f.el.animate(fk[j], timing)),
    ];
    anims[0].finished.then(() => { if (plan === p) finish(); }, () => {});
  };

  /** Where it is now: [lift, swing], from the motion under way (nothing read from the page). */
  const now = () => {
    if (!plan || !anims[0]) return [1, 0];
    return plan.at(Math.min(plan.end, Number(anims[0].currentTime) || 0));
  };

  // the bar leaving (nav.js's slide as the page scrolls down; the publication's bar going back up), or
  // the window resized: it goes straight back up
  const onSlide = (e) => {
    const tools = bar?.querySelector('.topbar__tools');
    if ((e.target === tools && e.propertyName === 'transform') || (e.target === bar && e.propertyName === 'top')) up(true);
  };
  const onResize = () => up(true);
  let watching = false;
  const watch = () => {
    if (watching) return;
    watching = true;
    bar?.addEventListener('transitionrun', onSlide);
    addEventListener('resize', onResize);
  };
  function unwatch() {
    if (!watching) return;
    watching = false;
    bar?.removeEventListener('transitionrun', onSlide);
    removeEventListener('resize', onResize);
  }

  /** Send it back up into the button now (quick: the bar is leaving). */
  function up(quick = false) {
    if (still) { finish(); return; }
    if (!plan) return;
    const [u0, th0] = now();
    run(upPlan({ ...opts, u0, th0 }, quick));
  }

  return {
    root,
    lift,
    slotLine,
    get out() { return !!plan || still; },
    /**
     * Where it hangs, read from the page by the caller once, as it is sent down: the pivot (`px`, `py`,
     * viewport px: the point under the button it hangs from), the bar's lower edge `edge`, the slot's
     * half width `slot` and the lift `hide` that takes the whole prop up behind the bar's edge.
     */
    place(g) {
      geo = g;
      bar = document.querySelector('[data-topbar]');
      stage.style.top = `${g.edge}px`;
      swing.style.left = `${g.px}px`;
      swing.style.top = `${g.py - g.edge}px`;
      const top = Math.floor(g.py - 2);
      slot.style.left = `${g.px - g.slot}px`;
      slot.style.top = `${top}px`;
      slot.style.width = `${2 * g.slot}px`;
      slot.style.height = `${Math.max(0, g.edge - top)}px`;
      slotSwing.style.left = `${g.slot}px`;
      slotSwing.style.top = `${g.py - top}px`;
      slotLine.style.height = `${Math.max(0, g.edge - g.py + 2)}px`;
    },
    /**
     * Bring it down (or, while it is out, carry on from where it is: down again, a fresh hang), then up.
     * o: { fall, hold, rise, swing, period, decay, kick } (ms and degrees), followers, gone (called once
     * it is all the way up). Returns how long from now until it is down (ms: landing on its line; faded in,
     * with reduced motion), its hang then starting.
     */
    drop(o) {
      opts = o;
      followers = o.followers || [];
      onGone = o.gone || null;
      if (!root.isConnected) document.body.append(root);
      watch();
      if (reduced) {
        // still: hanging at rest, faded in and out
        cancel();
        still = true;
        lift.style.transform = 'none';
        const total = STILL.fadeIn + o.hold + STILL.fadeOut;
        const k = [{ opacity: 0 }, { opacity: 1, offset: STILL.fadeIn / total }, { opacity: 1, offset: (STILL.fadeIn + o.hold) / total }, { opacity: 0 }];
        anims = [stage.animate(k, { duration: total, fill: 'forwards' }), slot.animate(k, { duration: total, fill: 'forwards' })];
        const mine = anims[0];
        mine.finished.then(() => { if (anims[0] === mine) finish(); }, () => {});
        return STILL.fadeIn;
      }
      const [u0, th0] = plan ? now() : [1, undefined];
      const p = fallPlan({ ...o, u0, th0 });
      run(p);
      return p.land;
    },
    up,
    /** Gone at once, wherever it is. */
    stop() { if (plan || still) finish(); },
  };
}
