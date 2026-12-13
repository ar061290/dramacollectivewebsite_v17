// New Year: the music button's DJ set. Each press of the button lowers a DJ set out of it, like a prop
// flown in on a theatre's lines, and takes it back up (the owner's words: "drop a turntable and push it
// back up like the other button droppers"; the motion is drop.js, after the theme switch's earrings): a
// cable out of the button to a small spreader bar, two wires from its ends to eyebolts at the set's back
// corners. The set is the gear of a DJ's booth seen from the front, a little from above: two direct-drive
// turntables (a black plinth, a silver platter with strobe dots round its edge, a record with its grooves
// and a light label, an S-shaped tonearm on the right with its headshell on the record, the pitch fader
// on the right edge, start/stop at the front left), a four-channel mixer between them (knobs, faders, a
// crossfader, level meters), and behind it a laptop on a stand showing two decks' waveforms, with
// headphones hung over its screen. No makers' names or marks anywhere. It is wider than it is tall: at
// most 520 px wide (60% of the window) on a laptop, nearly the width of a phone's screen on a phone, and
// kept inside the window (it hangs off centre from the cable where the button is near the edge).
//
// Its records turn while the music plays (the button's state, read once its own click has been handled,
// src/ui/music.js, and watched while the set is out), and stop when it is paused. It is drawn as SVG once,
// on the visitor's way to the button (the pointer over it, the focus on it, a press), and painted into
// canvases there and then, in three layers: the gear, the records' faces (each its own small layer turned
// by a CSS animation, on the compositor), and the tonearms over them. Painted on the CPU, they reach the
// GPU as plain pictures: shown as SVG, their many gradients had a fresh GPU spend half a second and more
// on its first raster of them, every frame held up meanwhile (the drop's first moments with them). With
// reduced motion nothing drops and nothing turns: it fades in hanging still, and out.
import { makeHanger } from './drop.js';
import './droppers.css';

// it falls quicker than the disco ball (1.4 times), hangs at the bottom while the record scratch plays (src/ui/
// music.js: public/ny/audio/record-scratch.mp3, 1.05 s, with a moment for the sound to get going), and goes
// back up quicker (1.8 times): the owner's calls, 13 Dec
const SCRATCH_MS = 1050;
const SET = { fall: Math.round(430 / 1.4), hold: SCRATCH_MS + 80, rise: Math.round(520 / 1.8), swing: 1.6, period: 1100, decay: 900, kick: 1.2 }; // ms, deg
const STILL_HOLD = 1300; // ms: reduced motion's still set
const SLOT = 3; // px: the slot under the button the cable comes down through, each side of it
const TURN = 1.8; // s a turn: 33 1/3 rpm

// ---- the drawing: a view from the front, a little from above, with a touch of perspective ----
// World units: X across (0 to 1000), Z into the picture from the gear's front edge, Y up from its foot.
const K = 0.56; // how much depth is foreshortened (the eye is some 34 degrees above the gear)
const M = 0.83; // and height
const CONV = 0.00024; // how much narrower each unit further back is
const VX = 500;
const BASE = 452; // where the gear's front foot is drawn
const VB = { y: -26, h: 488 }; // the picture's box (the headphones' band rises above the laptop)
const RIG = { y: -100, half: 40 }; // the spreader bar, above the set (set units), and half its length
const EYES = [[13, 280], [987, 280]]; // the eyebolts the wires come down to (X, Z: the decks' back outer corners)
const DECK = { w: 374, d: 300, h: 56 };
const MIX = { x0: 392, x1: 608, d: 300, h: 62 };

const f1 = (n) => Math.round(n * 10) / 10;
/** A point of the world, drawn: [x, y, the scale there]. */
const P = (X, Z, Y = 0) => { const p = 1 - Z * CONV; return [VX + (X - VX) * p, BASE - (Z * K + Y * M) * p, p]; };
const xy = (X, Z, Y) => { const [x, y] = P(X, Z, Y); return `${f1(x)} ${f1(y)}`; };
const poly = (...q) => `M${q.map(([X, Z, Y]) => xy(X, Z, Y)).join('L')}Z`;
/** A horizontal circle of the world (radius r), drawn: an ellipse. */
const ring = (X, Z, Y, r) => { const [x, y, p] = P(X, Z, Y); return { x, y, rx: r * p, ry: r * K * p }; };
const ell = (e, a) => `<ellipse cx="${f1(e.x)}" cy="${f1(e.y)}" rx="${f1(e.rx)}" ry="${f1(e.ry)}" ${a}/>`;
/** The front half of a cylinder's side, between two of its circles (top `t`, bottom `b`). */
const side = (t, b) => `M${f1(b.x - b.rx)} ${f1(b.y)}A${f1(b.rx)} ${f1(b.ry)} 0 0 0 ${f1(b.x + b.rx)} ${f1(b.y)}L${f1(t.x + t.rx)} ${f1(t.y)}A${f1(t.rx)} ${f1(t.ry)} 0 0 1 ${f1(t.x - t.rx)} ${f1(t.y)}Z`;

/** A small seeded random (the same set on every page). */
function seeded(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A box (a plinth, a mixer): its inner side (towards the middle), its front, and its top. */
function slab(x0, x1, z0, z1, y0, y1, { top, front, sideFill, edge }) {
  let s = '';
  if (x1 < VX) s += `<path d="${poly([x1, z0, y0], [x1, z1, y0], [x1, z1, y1], [x1, z0, y1])}" fill="${sideFill}"/>`;
  if (x0 > VX) s += `<path d="${poly([x0, z0, y0], [x0, z1, y0], [x0, z1, y1], [x0, z0, y1])}" fill="${sideFill}"/>`;
  s += `<path d="${poly([x0, z0, y0], [x1, z0, y0], [x1, z0, y1], [x0, z0, y1])}" fill="${front}"/>`;
  s += `<path d="${poly([x0, z0, y1], [x1, z0, y1], [x1, z1, y1], [x0, z1, y1])}" fill="${top}"/>`;
  // the lit edge between front and top
  s += `<path d="M${xy(x0, z0, y1)}L${xy(x1, z0, y1)}" stroke="${edge}" stroke-width="1.3" fill="none"/>`;
  return s;
}

/** A knob on a panel at height y: its side, its cap, and the line on it pointing at `turn` (deg, 0 up). */
function knob(X, Z, y, r, turn, { cap = 'url(#nyDjKnob)', line = '#f2f2f2', h = 7 } = {}) {
  const b = ring(X, Z, y, r), t = ring(X, Z, y + h, r * 0.92);
  const a = ((turn - 90) * Math.PI) / 180;
  return `<path d="${side(t, b)}" fill="#0d0d10"/>${ell(t, `fill="${cap}" stroke="#55565c" stroke-width=".6"`)}`
    + `<path d="M${f1(t.x)} ${f1(t.y)}L${f1(t.x + Math.cos(a) * t.rx * 0.85)} ${f1(t.y + Math.sin(a) * t.ry * 0.85)}" stroke="${line}" stroke-width="1.4" stroke-linecap="round"/>`;
}

/** A fader's cap on a panel at height y: a small block with a line across it. */
function faderCap(X, Z, y, w, d, h, across = true) {
  const x0 = X - w / 2, x1 = X + w / 2, z0 = Z - d / 2, z1 = Z + d / 2;
  const l = across ? `M${xy(x0 + 2, Z, y + h)}L${xy(x1 - 2, Z, y + h)}` : `M${xy(X, z0 + 2, y + h)}L${xy(X, z1 - 2, y + h)}`;
  return `<path d="${poly([x0, z0, y], [x1, z0, y], [x1, z0, y + h], [x0, z0, y + h])}" fill="#55585f"/>`
    + `<path d="${poly([x0, z0, y + h], [x1, z0, y + h], [x1, z1, y + h], [x0, z1, y + h])}" fill="url(#nyDjCap)"/>`
    + `<path d="${l}" stroke="#fff" stroke-width="1.2"/>`;
}

// ---- a turntable (its left front corner at x0) ----
// (the platter close to the front, as on the real thing; the buttons in the corner its curve leaves free)
const PLATTER = { dx: 170, z: 152, r: 128, rec: 120, label: 40, h: 13 };

function deckBase(x0, id) {
  const { w, d, h } = DECK;
  let s = '';
  // feet under the front corners
  for (const fx of [x0 + 34, x0 + w - 34]) {
    const t = ring(fx, 16, 0, 20), b = ring(fx, 16, -8, 20);
    s += `<path d="${side(t, b)}" fill="#09090b"/>`;
  }
  s += slab(x0, x0 + w, 0, d, 0, h, { top: 'url(#nyDjPlinth)', front: 'url(#nyDjFront)', sideFill: '#0b0b0d', edge: '#6e7077' });
  // a faint bevel along the top's other edges
  s += `<path d="M${xy(x0, 0, h)}L${xy(x0, d, h)}L${xy(x0 + w, d, h)}L${xy(x0 + w, 0, h)}" stroke="rgba(255,255,255,.12)" stroke-width=".9" fill="none"/>`;
  // the platter: its side (the strobe dots round it), its top ring, the record
  const cx = x0 + PLATTER.dx, cz = PLATTER.z, top = h + PLATTER.h;
  const pb = ring(cx, cz, h + 1, PLATTER.r), pt = ring(cx, cz, top, PLATTER.r);
  s += ell(ring(cx, cz, h, PLATTER.r + 4), 'fill="rgba(0,0,0,.55)"');
  s += `<path d="${side(pt, pb)}" fill="url(#nyDjRim)"/>`;
  // the strobe dots: rows of small dots round the platter's edge (they seem to stand still under the
  // strobe at the right speed, so they are drawn still)
  for (const [k, dr, sz] of [[0.24, 0, 1.25], [0.5, 0, 1.0], [0.76, 0, 0.8]]) {
    const yy = pb.y + (pt.y - pb.y) * k;
    for (let i = 1; i < 54; i++) {
      const a = (Math.PI * i) / 54, c = Math.cos(a), sn = Math.sin(a);
      s += `<ellipse cx="${f1(pt.x + c * (pt.rx + dr))}" cy="${f1(yy + sn * pt.ry)}" rx="${f1(sz * 1.3 * sn + 0.2)}" ry="${f1(sz)}" fill="#202226"/>`;
    }
  }
  s += ell(pt, 'fill="url(#nyDjPlate)"');
  const rec = ring(cx, cz, top + 1.5, PLATTER.rec);
  s += ell(rec, 'fill="#0a0a0c"');
  // the grooves, and the gaps between the tracks
  for (let r = 46; r <= PLATTER.rec - 2; r += 3.2) {
    const e = ring(cx, cz, top + 1.5, r);
    s += ell(e, 'fill="none" stroke="rgba(255,255,255,.05)" stroke-width=".6"');
  }
  for (const r of [68, 86, 103, 117]) s += ell(ring(cx, cz, top + 1.5, r), 'fill="none" stroke="rgba(255,255,255,.13)" stroke-width="1.1"');
  s += ell(ring(cx, cz, top + 1.5, PLATTER.rec - 0.5), 'fill="none" stroke="rgba(255,255,255,.22)" stroke-width=".8"');
  // the sheen: light caught in the grooves, in two opposite fans that stay put as the record turns
  const [rx, ry, p] = P(cx, cz, top + 1.5);
  s += `<g transform="translate(${f1(rx)} ${f1(ry)}) scale(${f1(p * 100) / 100} ${f1(p * K * 1000) / 1000})">`;
  for (const [a0, al] of [[-128, 0.16], [52, 0.1]]) {
    const wedge = (w, op) => {
      const a = ((a0 - w) * Math.PI) / 180, b = ((a0 + w) * Math.PI) / 180, r0 = 46, r1 = PLATTER.rec - 3;
      return `<path d="M${f1(Math.cos(a) * r0)} ${f1(Math.sin(a) * r0)}L${f1(Math.cos(a) * r1)} ${f1(Math.sin(a) * r1)}A${r1} ${r1} 0 0 1 ${f1(Math.cos(b) * r1)} ${f1(Math.sin(b) * r1)}L${f1(Math.cos(b) * r0)} ${f1(Math.sin(b) * r0)}A${r0} ${r0} 0 0 0 ${f1(Math.cos(a) * r0)} ${f1(Math.sin(a) * r0)}Z" fill="rgba(235,238,255,${op})"/>`;
    };
    s += wedge(14, al * 0.45) + wedge(6, al * 0.7) + wedge(2, al);
  }
  s += '</g>';
  // start/stop at the front left, the speed buttons beside it, the power dial at the corner, the target light
  const btn = (xa, xb, za, zb, hh, topFill) => `<path d="${poly([xa, za, h], [xb, za, h], [xb, za, h + hh], [xa, za, h + hh])}" fill="#4c4f55"/>`
    + `<path d="${poly([xa, za, h + hh], [xb, za, h + hh], [xb, zb, h + hh], [xa, zb, h + hh])}" fill="${topFill}"/>`;
  s += btn(x0 + 46, x0 + 96, 10, 38, 4, 'url(#nyDjSilver)');
  s += `<path d="M${xy(x0 + 51, 13, h + 4)}L${xy(x0 + 91, 13, h + 4)}" stroke="rgba(255,255,255,.55)" stroke-width=".9"/>`;
  s += btn(x0 + 102, x0 + 124, 9, 23, 3, '#8d9198') + btn(x0 + 128, x0 + 150, 9, 23, 3, '#8d9198');
  s += ell(ring(x0 + 113, 29, h, 2.4), 'fill="#ff9a3c"');
  {
    const b = ring(x0 + 23, 27, h, 12), t = ring(x0 + 23, 27, h + 6, 12);
    s += `<path d="${side(t, b)}" fill="#3a3c41"/>${ell(t, 'fill="url(#nyDjSilver)" stroke="#2a2b2f" stroke-width=".6"')}`;
    s += `<path d="M${f1(t.x)} ${f1(t.y)}L${f1(t.x - t.rx * 0.7)} ${f1(t.y - t.ry * 0.5)}" stroke="#ff7a2a" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  {
    const b = ring(x0 + 26, 84, h, 6), t = ring(x0 + 26, 84, h + 16, 6);
    s += `<path d="${side(t, b)}" fill="url(#nyDjRimSmall)"/>${ell(t, 'fill="#fff4d6"')}`;
  }
  // the pitch fader on the right edge: its slot, the scale beside it, the cap at the middle, its light
  const fxs = x0 + w - 24;
  s += `<path d="${poly([fxs - 3, 36, h], [fxs + 3, 36, h], [fxs + 3, 172, h], [fxs - 3, 172, h])}" fill="#050506" stroke="rgba(255,255,255,.18)" stroke-width=".6"/>`;
  for (let z = 40; z <= 168; z += 16) s += `<path d="M${xy(fxs + 7, z, h)}L${xy(fxs + 13, z, h)}" stroke="rgba(255,255,255,.35)" stroke-width=".7"/>`;
  s += faderCap(fxs, 104, h, 22, 14, 8);
  s += ell(ring(fxs - 14, 104, h, 2.4), 'fill="#4dff88"');
  // the eyebolt the set hangs by, at the back outer corner, if this deck has one
  for (const [ex, ez] of EYES) {
    if (ex < x0 || ex > x0 + w) continue;
    // (a steel plate on the corner, its eye standing up off it)
    const inward = ex < VX ? 1 : -1;
    s += `<path d="${poly([ex, ez - 9, h], [ex + inward * 22, ez - 9, h], [ex + inward * 22, ez + 9, h], [ex, ez + 9, h])}" fill="url(#nyDjSilver)" stroke="#3c3e43" stroke-width=".7"/>`;
    const [bx, by] = P(ex, ez, h);
    s += `<ellipse cx="${f1(bx)}" cy="${f1(by - 10)}" rx="6" ry="8" fill="none" stroke="#2a2b2f" stroke-width="4"/>`;
    s += `<ellipse cx="${f1(bx)}" cy="${f1(by - 10)}" rx="6" ry="8" fill="none" stroke="url(#nyDjSilverV)" stroke-width="2.6"/>`;
    s += `<path d="M${f1(bx)} ${f1(by - 2.5)}V${f1(by + 1)}" stroke="#b9bdc4" stroke-width="3"/>`;
  }
  return s;
}

/** The record's turning part (its label and the light along its grooves), in the record's own round
 * space (radius 124): its layer is squashed to the record's ellipse, and turns. */
function recordFace(label, ink, id) {
  const r = PLATTER.label;
  const rnd = seeded(id === 'a' ? 3 : 9);
  const R = PLATTER.rec;
  let s = `<svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}" aria-hidden="true">`;
  // light along a few stretches of groove (music, louder there): they show the record turning
  for (let i = 0; i < 9; i++) {
    const rr = 50 + rnd() * (R - 56), a = rnd() * Math.PI * 2, len = 0.3 + rnd() * 0.7;
    const b = a + len;
    s += `<path d="M${f1(Math.cos(a) * rr)} ${f1(Math.sin(a) * rr)}A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(Math.cos(b) * rr)} ${f1(Math.sin(b) * rr)}" fill="none" stroke="rgba(255,255,255,${(0.05 + rnd() * 0.07).toFixed(2)})" stroke-width="${f1(1 + rnd() * 2.5)}"/>`;
  }
  s += `<circle r="${r}" fill="${label}"/>`;
  s += `<circle r="${r - 4}" fill="none" stroke="${ink}" stroke-width="1" opacity=".7"/>`;
  // its print: an arc of small type, a line under the hole, a star (no maker's name)
  for (let i = 0; i < 13; i++) {
    const a = ((-160 + i * 11) * Math.PI) / 180, b = a + (6 + (i % 3) * 2) * (Math.PI / 180);
    s += `<path d="M${f1(Math.cos(a) * 30)} ${f1(Math.sin(a) * 30)}A30 30 0 0 1 ${f1(Math.cos(b) * 30)} ${f1(Math.sin(b) * 30)}" fill="none" stroke="${ink}" stroke-width="2.6"/>`;
  }
  s += `<rect x="-17" y="14" width="34" height="3" rx="1" fill="${ink}"/><rect x="-11" y="20" width="22" height="2.2" rx="1" fill="${ink}" opacity=".7"/>`;
  s += `<path d="M22 -4l2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" fill="${ink}"/>`;
  s += '<circle r="3.2" fill="#d9dce2"/><circle r="1.4" cx="-.8" cy="-.9" fill="#fff"/>';
  return `${s}</svg>`;
}

/** The tonearm, its base and counterweight, the arm rest: over the record. */
function tonearm(x0) {
  const h = DECK.h, ay = h + 30;
  let s = '';
  // the base: a silver housing, the gimbal on it, the height ring
  const bx = x0 + 316, bz = 222;
  {
    const b = ring(bx, bz, h, 30), t = ring(bx, bz, h + 8, 30);
    s += `<path d="${side(t, b)}" fill="#2a2b30"/>${ell(t, 'fill="url(#nyDjBase)" stroke="#16171a" stroke-width=".8"')}`;
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24;
      s += `<path d="M${f1(t.x + Math.cos(a) * t.rx * 0.82)} ${f1(t.y + Math.sin(a) * t.ry * 0.82)}L${f1(t.x + Math.cos(a) * t.rx * 0.95)} ${f1(t.y + Math.sin(a) * t.ry * 0.95)}" stroke="rgba(255,255,255,.35)" stroke-width=".6"/>`;
    }
    const gb = ring(bx, bz, h + 8, 15), gt = ring(bx, bz, ay - 2, 15);
    s += `<path d="${side(gt, gb)}" fill="url(#nyDjRimSmall)"/>${ell(gt, 'fill="#1b1c20" stroke="#a9adb4" stroke-width="1"')}`;
  }
  // the anti-skate dial beside it
  s += knob(x0 + 356, 262, h, 9, 40, { cap: 'url(#nyDjSilver)', line: '#222', h: 5 });
  // the arm rest: a post with its cradle
  {
    const b = ring(x0 + 346, 116, h, 6), t = ring(x0 + 346, 116, ay - 4, 5);
    s += `<path d="${side(t, b)}" fill="url(#nyDjRimSmall)"/>${ell(t, 'fill="#26272b"')}`;
  }
  // the counterweight behind the pivot: a short cylinder lying along the arm
  {
    const [cx1, cy1] = P(bx + 4, 252, ay), [cx2, cy2] = P(bx + 6, 286, ay);
    const r = 15;
    s += `<path d="M${f1(cx1 - r)} ${f1(cy1)}L${f1(cx2 - r * 0.97)} ${f1(cy2)}A${r} ${f1(r * 0.55)} 0 0 1 ${f1(cx2 + r * 0.97)} ${f1(cy2)}L${f1(cx1 + r)} ${f1(cy1)}Z" fill="url(#nyDjWeight)" stroke="#2b2c30" stroke-width=".7"/>`;
    s += `<ellipse cx="${f1(cx1)}" cy="${f1(cy1)}" rx="${r}" ry="${f1(r * 0.55)}" fill="url(#nyDjSilver)" stroke="#3a3b40" stroke-width=".7"/>`;
    s += `<ellipse cx="${f1(cx1)}" cy="${f1(cy1)}" rx="${f1(r * 0.5)}" ry="${f1(r * 0.28)}" fill="#1c1d21"/>`;
  }
  // the arm: an S from the pivot to the headshell, a silver tube lit along its top
  const pts = [[bx, bz], [bx - 6, 172], [x0 + 292, 146], [x0 + 286, 114], [x0 + 281, 92], [x0 + 266, 82], [x0 + 254, 74]];
  const q = pts.map(([X, Z]) => P(X, Z, ay));
  const path = `M${f1(q[0][0])} ${f1(q[0][1])}C${f1(q[1][0])} ${f1(q[1][1])} ${f1(q[2][0])} ${f1(q[2][1])} ${f1(q[3][0])} ${f1(q[3][1])}C${f1(q[4][0])} ${f1(q[4][1])} ${f1(q[5][0])} ${f1(q[5][1])} ${f1(q[6][0])} ${f1(q[6][1])}`;
  // its shadow on the record, a little below and to the right
  s += `<path d="${path}" transform="translate(5 9)" stroke="rgba(0,0,0,.45)" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  s += `<path d="${path}" stroke="#2c2d31" stroke-width="7.2" fill="none" stroke-linecap="round"/>`;
  s += `<path d="${path}" stroke="url(#nyDjArm)" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  s += `<path d="${path}" transform="translate(-.6 -1.3)" stroke="rgba(255,255,255,.85)" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  // the gimbal's top over the arm's root
  {
    const t = ring(bx, bz, ay + 2, 9);
    s += ell(t, 'fill="url(#nyDjSilver)" stroke="#2a2b2f" stroke-width=".7"');
  }
  // the headshell: a black plate set at an angle, its finger lift, the cartridge under it on the record
  {
    const [hx, hz] = [x0 + 254, 74];
    const ang = (-148 * Math.PI) / 180; // its direction along the plate, in the record's plane (X, Z)
    const ux = Math.cos(ang), uz = Math.sin(ang), vx = -uz, vz = ux;
    const at = (a, b, y) => [hx + ux * a + vx * b, hz + uz * a + vz * b, y];
    const yh = ay - 2;
    s += `<path d="${poly(at(-2, -7, yh - 10), at(26, -8, yh - 10), at(26, 8, yh - 10), at(-2, 7, yh - 10))}" fill="#1a1a1d"/>`;
    s += `<path d="${poly(at(-2, -7.5, yh), at(30, -9, yh), at(30, 9, yh), at(-2, 7.5, yh))}" fill="url(#nyDjShell)" stroke="#0a0a0c" stroke-width=".7"/>`;
    s += `<path d="M${xy(...at(0, 0, yh + 0.5))}L${xy(...at(27, 0, yh + 0.5))}" stroke="rgba(255,255,255,.3)" stroke-width=".8"/>`;
    s += `<path d="M${xy(...at(16, 9, yh))}Q${xy(...at(20, 22, yh + 2))} ${xy(...at(30, 24, yh + 5))}" stroke="url(#nyDjSilver)" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    // the stylus' tip on the groove
    s += `<circle cx="${f1(P(...at(24, 0, DECK.h + PLATTER.h + 2))[0])}" cy="${f1(P(...at(24, 0, DECK.h + PLATTER.h + 2))[1])}" r="1.4" fill="#e7e9ee"/>`;
  }
  return s;
}

// ---- the mixer ----
function mixer() {
  const { x0, x1, d, h } = MIX;
  let s = slab(x0, x1, 0, d, 0, h, { top: 'url(#nyDjMixTop)', front: 'url(#nyDjFront)', sideFill: '#0b0b0d', edge: '#74767d' });
  // its faceplate, a shade lighter, inset
  s += `<path d="${poly([x0 + 7, 7, h], [x1 - 7, 7, h], [x1 - 7, d - 7, h], [x0 + 7, d - 7, h])}" fill="url(#nyDjFace)" stroke="rgba(255,255,255,.1)" stroke-width=".7"/>`;
  // the headphone socket and its two small knobs on the front
  {
    const [jx, jy] = P(470, 0, 26);
    s += `<circle cx="${f1(jx)}" cy="${f1(jy)}" r="5" fill="#b9bdc4"/><circle cx="${f1(jx)}" cy="${f1(jy)}" r="2.4" fill="#0a0a0b"/>`;
    for (const kx of [512, 540]) { const [x, y] = P(kx, 0, 28); s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="5.4" fill="#2c2d32" stroke="#6b6d74" stroke-width=".7"/><path d="M${f1(x)} ${f1(y)}V${f1(y - 4.4)}" stroke="#eee" stroke-width="1"/>`; }
  }
  const chans = [424, 466, 534, 576];
  const turns = [[30, -40, 0, 20, -60], [10, 20, -30, 0, 45], [-20, 0, 35, -15, 0], [45, -10, 10, 30, -35]];
  chans.forEach((cx, i) => {
    // trim, high, mid, low and the filter, top to bottom
    [276, 250, 224, 198, 172].forEach((z, j) => {
      s += knob(cx, z, h, j === 0 ? 9 : 10, turns[i][j], j === 4 ? { cap: 'url(#nyDjKnobRing)' } : j === 0 ? { cap: 'url(#nyDjKnobLight)', line: '#1a1a1a' } : {});
    });
    // the cue button
    const lit = i === 0 || i === 2;
    s += `<path d="${poly([cx - 9, 141, h], [cx + 9, 141, h], [cx + 9, 153, h], [cx - 9, 153, h])}" fill="${lit ? '#ffa23d' : '#5c4128'}"/>`;
    if (lit) s += `<path d="${poly([cx - 9, 141, h], [cx + 9, 141, h], [cx + 9, 153, h], [cx - 9, 153, h])}" fill="none" stroke="rgba(255,200,120,.6)" stroke-width="2.4" opacity=".55"/>`;
    // the channel fader: its slot and cap
    s += `<path d="${poly([cx - 2.2, 34, h], [cx + 2.2, 34, h], [cx + 2.2, 128, h], [cx - 2.2, 128, h])}" fill="#040405" stroke="rgba(255,255,255,.15)" stroke-width=".6"/>`;
    s += faderCap(cx, [98, 110, 86, 66][i], h, 20, 13, 9);
  });
  // the crossfader at the front
  s += `<path d="${poly([452, 16, h], [548, 16, h], [548, 22, h], [452, 22, h])}" fill="#040405" stroke="rgba(255,255,255,.15)" stroke-width=".6"/>`;
  s += faderCap(500, 19, h, 13, 20, 9, false);
  // the level meters between the middle channels, lit to the music's level, and the master knobs under them
  for (const [mx, lvl] of [[494, 9], [506, 8]]) {
    for (let i = 0; i < 13; i++) {
      const z = 160 + i * 9.4;
      const col = i < 8 ? ['#46ff86', '#123a20'] : i < 11 ? ['#ffc63d', '#3e3010'] : ['#ff4545', '#3c1212'];
      const on = i < lvl;
      s += `<path d="${poly([mx - 3.6, z, h], [mx + 3.6, z, h], [mx + 3.6, z + 5.4, h], [mx - 3.6, z + 5.4, h])}" fill="${on ? col[0] : col[1]}"${on ? ' filter="url(#nyDjGlow)"' : ''}/>`;
    }
  }
  s += knob(500, 136, h, 10, 20, { cap: 'url(#nyDjKnobLight)', line: '#1a1a1a' }) + knob(500, 112, h, 8, -30);
  return s;
}

// ---- the laptop on its stand, and the headphones over its screen ----
function laptop() {
  let s = '';
  const L = 380, R = 620;
  // the stand: two struts behind, rising from behind the mixer to the laptop's underside
  for (const sx of [418, 582]) s += `<path d="${poly([sx - 7, 300, 40], [sx + 7, 300, 40], [sx + 7, 330, 118], [sx - 7, 330, 118])}" fill="url(#nyDjSilverV)" stroke="#55585f" stroke-width=".6"/>`;
  // the screen: the lid's silver edge, the black glass, the display
  const zb = 395, yb = 138, tilt = (12 * Math.PI) / 180, H = 172;
  const zt = zb + H * Math.sin(tilt), yt = yb + H * Math.cos(tilt);
  const lerp = (a, b, k) => a + (b - a) * k;
  const at = (u, v) => [lerp(L, R, u), lerp(zt, zb, v), lerp(yt, yb, v)]; // u across, v down the lid
  s += `<path d="${poly(at(0, 0), at(1, 0), at(1, 1), at(0, 1))}" fill="url(#nyDjLid)"/>`;
  s += `<path d="${poly(at(0.012, 0.012), at(0.988, 0.012), at(0.988, 0.99), at(0.012, 0.99))}" fill="#08090b"/>`;
  // (the display, drawn in its own flat space, 200 x 120, laid onto the screen)
  const tl = P(...at(0.04, 0.07)), tr = P(...at(0.96, 0.07)), bl = P(...at(0.04, 0.9));
  const m = [(tr[0] - tl[0]) / 200, (tr[1] - tl[1]) / 200, (bl[0] - tl[0]) / 120, (bl[1] - tl[1]) / 120, tl[0], tl[1]].map((n) => +n.toFixed(4));
  s += `<g transform="matrix(${m.join(' ')})">${display()}</g>`;
  // the glass's sheen
  s += `<path d="${poly(at(0.04, 0.07), at(0.5, 0.07), at(0.3, 0.9), at(0.04, 0.9))}" fill="url(#nyDjGlass)"/>`;
  s += `<path d="M${xy(...at(0, 0))}L${xy(...at(1, 0))}" stroke="rgba(255,255,255,.7)" stroke-width="1"/>`;
  // the base: the keyboard deck, tilted up towards the hinge by the stand, and its front edge
  const zf = 262, yf = 100;
  const bt = (u, v) => [lerp(L, R, u), lerp(zf, zb, v), lerp(yf, yb, v)];
  s += `<path d="${poly([L, zf, yf - 9], [R, zf, yf - 9], [R, zf, yf], [L, zf, yf])}" fill="#7d8189"/>`;
  s += `<path d="${poly(bt(0, 0), bt(1, 0), bt(1, 1), bt(0, 1))}" fill="url(#nyDjDeckTop)"/>`;
  // the keys: a dark well, ruled into rows and keys
  const kx0 = 0.08, kx1 = 0.92, kv0 = 0.52, kv1 = 0.95;
  s += `<path d="${poly(bt(kx0, kv0), bt(kx1, kv0), bt(kx1, kv1), bt(kx0, kv1))}" fill="#26272c"/>`;
  for (let i = 1; i < 5; i++) {
    const v = lerp(kv1, kv0, i / 5);
    s += `<path d="M${xy(...bt(kx0, v))}L${xy(...bt(kx1, v))}" stroke="#8b8f97" stroke-width=".5"/>`;
  }
  for (let i = 1; i < 14; i++) {
    const u = lerp(kx0, kx1, i / 14);
    s += `<path d="M${xy(...bt(u, kv0))}L${xy(...bt(u + 0.004, kv1))}" stroke="#8b8f97" stroke-width=".45"/>`;
  }
  s += `<path d="${poly(bt(0.36, 0.08), bt(0.64, 0.08), bt(0.64, 0.44), bt(0.36, 0.44))}" fill="#b4b8bf" stroke="#9a9ea6" stroke-width=".6"/>`;
  s += `<path d="M${xy(...bt(0, 0))}L${xy(...bt(1, 0))}" stroke="rgba(255,255,255,.65)" stroke-width=".9"/>`;
  s += headphones(at);
  return s;
}

/** What the DJ's software shows (in a flat 200 x 120): two decks' waveforms, the decks, the library. */
function display() {
  const rnd = seeded(41);
  let s = '<rect width="200" height="120" fill="#0d1016"/><rect width="200" height="4.5" fill="#1a1e28"/>';
  for (const x of [4, 30, 150, 176]) s += `<rect x="${x}" y="1.5" width="${12 + rnd() * 8}" height="1.5" fill="#5d6577"/>`;
  // the two scrolling waveforms, one a deck, the play head through both, the beat grid
  const wave = (y, h, cols) => {
    let w = `<rect x="0" y="${y}" width="200" height="${h}" fill="#090b10"/>`;
    for (let x = 0; x < 200; x += 1.6) {
      const beat = 0.55 + 0.45 * Math.abs(Math.sin((x / 200) * Math.PI * 9));
      const a = (h / 2 - 0.6) * Math.min(1, beat * (0.45 + rnd() * 0.6));
      w += `<rect x="${f1(x)}" y="${f1(y + h / 2 - a)}" width="1.1" height="${f1(a * 2)}" fill="${cols[0]}"/>`;
      w += `<rect x="${f1(x)}" y="${f1(y + h / 2 - a * 0.45)}" width="1.1" height="${f1(a * 0.9)}" fill="${cols[1]}"/>`;
    }
    for (let x = 6; x < 200; x += 12.5) w += `<rect x="${x}" y="${y}" width=".4" height="${h}" fill="rgba(255,255,255,.18)"/>`;
    return w;
  };
  s += wave(6, 16, ['#2f7dff', '#a8ceff']) + wave(23.5, 16, ['#ff7d1f', '#ffd6a3']);
  s += '<rect x="79.6" y="5" width=".9" height="35.5" fill="#ff4d5e"/>';
  // the decks: a platter on each, the track's name, its tempo and time, its overview with what has played
  for (const [x0, col] of [[2, '#2f7dff'], [102, '#ff7d1f']]) {
    s += `<rect x="${x0}" y="43" width="96" height="42" rx="1.5" fill="#141822"/>`;
    s += `<circle cx="${x0 + 16}" cy="62" r="12" fill="#0b0d12" stroke="#59627a" stroke-width="1.4"/><circle cx="${x0 + 16}" cy="62" r="3" fill="${col}"/>`;
    s += `<path d="M${x0 + 16} 62L${x0 + 16 + 9} ${62 - 7}" stroke="#e8ecf5" stroke-width="1.2"/>`;
    s += `<rect x="${x0 + 34}" y="47" width="${34 + rnd() * 20}" height="3" fill="#d7dbe6"/><rect x="${x0 + 34}" y="53" width="${22 + rnd() * 16}" height="2.2" fill="#7f889c"/>`;
    s += `<rect x="${x0 + 34}" y="59" width="20" height="6" fill="${col}" opacity=".9"/><rect x="${x0 + 58}" y="59" width="13" height="6" fill="#3a4152"/><rect x="${x0 + 75}" y="59" width="17" height="6" fill="#3a4152"/>`;
    s += `<rect x="${x0 + 34}" y="70" width="58" height="9" fill="#090b10"/>`;
    for (let x = 0; x < 58; x += 1.5) {
      const a = 1 + rnd() * 3.4;
      s += `<rect x="${f1(x0 + 34 + x)}" y="${f1(74.5 - a)}" width="1" height="${f1(a * 2)}" fill="${x < 22 ? '#5a6273' : col}"/>`;
    }
  }
  // the library
  s += '<rect x="2" y="88" width="196" height="4.4" fill="#1b2030"/>';
  for (let i = 0; i < 5; i++) {
    const y = 93.5 + i * 5;
    if (i === 1) s += `<rect x="2" y="${y - 0.6}" width="196" height="4.6" fill="#24407a"/>`;
    for (const [x, w] of [[5, 40 + rnd() * 30], [92, 30 + rnd() * 20], [150, 10], [170, 14]]) s += `<rect x="${x}" y="${y + 1}" width="${f1(w)}" height="1.6" fill="${i === 1 ? '#dfe6f8' : '#717a8e'}"/>`;
  }
  return s;
}

/** Headphones hooked over the screen's top right corner: the band over the corner, one cup hanging in
 * front of the screen, the other beside its edge. */
function headphones(at) {
  const [tx, ty] = P(...at(1, 0)); // the corner
  const a = [tx - 30, ty + 36], c = [tx + 19, ty + 33]; // the cups' middles: in front, and beside
  let s = '';
  // the band: from the front cup's yoke up over the corner and down to the other's
  const band = `M${f1(a[0] + 1)} ${f1(a[1] - 21)}C${f1(a[0] - 2)} ${f1(ty - 22)} ${f1(c[0] - 2)} ${f1(ty - 26)} ${f1(c[0])} ${f1(c[1] - 19)}`;
  s += `<path d="${band}" stroke="#0a0a0c" stroke-width="11" fill="none" stroke-linecap="round"/>`;
  s += `<path d="${band}" stroke="#2a2a30" stroke-width="7.5" fill="none" stroke-linecap="round"/>`;
  s += `<path d="${band}" transform="translate(-.8 -2.2)" stroke="rgba(255,255,255,.32)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  // the far cup, beside the screen's edge, turned half away: its cushion towards the screen, the shell outside
  s += `<path d="M${f1(c[0])} ${f1(c[1] - 22)}V${f1(c[1] - 15)}" stroke="url(#nyDjSilver)" stroke-width="3.6"/>`;
  s += `<ellipse cx="${f1(c[0] - 3)}" cy="${f1(c[1])}" rx="8" ry="18" fill="#141417"/>`;
  s += `<ellipse cx="${f1(c[0] + 2)}" cy="${f1(c[1])}" rx="8.5" ry="18.5" fill="url(#nyDjCup)" stroke="#050506" stroke-width=".8"/>`;
  s += `<ellipse cx="${f1(c[0] + 3.5)}" cy="${f1(c[1])}" rx="4.5" ry="11" fill="url(#nyDjSilver)" stroke="#2d2e33" stroke-width=".6"/>`;
  // the near cup, in front of the screen, facing out: its yoke, cushion, shell and silver plate
  s += `<path d="M${f1(a[0] + 1)} ${f1(a[1] - 24)}V${f1(a[1] - 18)}" stroke="url(#nyDjSilver)" stroke-width="4"/>`;
  s += `<path d="M${f1(a[0] - 18)} ${f1(a[1] + 2)}C${f1(a[0] - 18)} ${f1(a[1] - 21)} ${f1(a[0] + 19)} ${f1(a[1] - 21)} ${f1(a[0] + 19)} ${f1(a[1] + 2)}" stroke="url(#nyDjSilver)" stroke-width="2.6" fill="none"/>`;
  s += `<ellipse cx="${f1(a[0] + 3)}" cy="${f1(a[1] + 2)}" rx="18" ry="21" fill="#111114"/>`;
  s += `<ellipse cx="${f1(a[0])}" cy="${f1(a[1] + 1)}" rx="16.5" ry="19.5" fill="url(#nyDjCup)" stroke="#050506" stroke-width=".8"/>`;
  s += `<ellipse cx="${f1(a[0] - 0.5)}" cy="${f1(a[1] + 1)}" rx="10" ry="12" fill="url(#nyDjSilver)" stroke="#2d2e33" stroke-width=".7"/>`;
  s += `<ellipse cx="${f1(a[0] - 0.5)}" cy="${f1(a[1] + 1)}" rx="5.5" ry="6.8" fill="#1c1d21"/>`;
  s += `<path d="M${f1(a[0] - 12)} ${f1(a[1] - 9)}A15 18 0 0 1 ${f1(a[0] + 2)} ${f1(a[1] - 17)}" stroke="rgba(255,255,255,.35)" stroke-width="1.3" fill="none"/>`;
  return s;
}

const DEFS_BASE = `<defs>
<linearGradient id="nyDjPlinth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1c21"/><stop offset=".55" stop-color="#25252b"/><stop offset="1" stop-color="#2d2d33"/></linearGradient>
<linearGradient id="nyDjMixTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1e22"/><stop offset="1" stop-color="#2a2b30"/></linearGradient>
<linearGradient id="nyDjFace" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27282d"/><stop offset=".5" stop-color="#303137"/><stop offset="1" stop-color="#24252a"/></linearGradient>
<linearGradient id="nyDjFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1a1e"/><stop offset=".25" stop-color="#121215"/><stop offset="1" stop-color="#08080a"/></linearGradient>
<linearGradient id="nyDjRim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4e5157"/><stop offset=".22" stop-color="#9ea2a9"/><stop offset=".42" stop-color="#eef0f4"/><stop offset=".6" stop-color="#b4b8bf"/><stop offset=".85" stop-color="#7b7f86"/><stop offset="1" stop-color="#3f4247"/></linearGradient>
<linearGradient id="nyDjRimSmall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a5d63"/><stop offset=".45" stop-color="#e6e8ec"/><stop offset="1" stop-color="#55585e"/></linearGradient>
<radialGradient id="nyDjPlate" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#e9ebef"/><stop offset=".6" stop-color="#b3b7be"/><stop offset="1" stop-color="#7d8188"/></radialGradient>
<linearGradient id="nyDjSilver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f5f8"/><stop offset=".5" stop-color="#b8bcc3"/><stop offset="1" stop-color="#7c8088"/></linearGradient>
<linearGradient id="nyDjSilverV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c8088"/><stop offset=".45" stop-color="#eef0f3"/><stop offset="1" stop-color="#8d9199"/></linearGradient>
<radialGradient id="nyDjKnob" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#5a5b62"/><stop offset=".55" stop-color="#2b2c31"/><stop offset="1" stop-color="#17171a"/></radialGradient>
<radialGradient id="nyDjKnobLight" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#cfd2d8"/><stop offset="1" stop-color="#8e9299"/></radialGradient>
<radialGradient id="nyDjKnobRing" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#5a5b62"/><stop offset=".62" stop-color="#2b2c31"/><stop offset=".63" stop-color="#ff8a3a"/><stop offset=".8" stop-color="#d9601c"/><stop offset=".81" stop-color="#17171a"/></radialGradient>
<linearGradient id="nyDjCap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9da1a8"/><stop offset="1" stop-color="#e4e6ea"/></linearGradient>
<linearGradient id="nyDjLid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3e5e9"/><stop offset=".5" stop-color="#b9bdc4"/><stop offset="1" stop-color="#9599a1"/></linearGradient>
<linearGradient id="nyDjDeckTop" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d4d7dc"/><stop offset="1" stop-color="#a9adb4"/></linearGradient>
<linearGradient id="nyDjGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(255,255,255,.1)"/><stop offset=".6" stop-color="rgba(255,255,255,.02)"/><stop offset="1" stop-color="rgba(255,255,255,0)"/></linearGradient>
<radialGradient id="nyDjCup" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#3d3e44"/><stop offset=".6" stop-color="#1c1c20"/><stop offset="1" stop-color="#0b0b0d"/></radialGradient>
<filter id="nyDjGlow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>`;

const DEFS_TOP = `<defs>
<linearGradient id="nyDjArm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f4f7"/><stop offset=".5" stop-color="#c3c7cd"/><stop offset="1" stop-color="#8a8e95"/></linearGradient>
<radialGradient id="nyDjBase" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#eceef2"/><stop offset=".6" stop-color="#a9adb4"/><stop offset="1" stop-color="#6b6f76"/></radialGradient>
<linearGradient id="nyDjWeight" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6d7178"/><stop offset=".4" stop-color="#eceef1"/><stop offset="1" stop-color="#70747b"/></linearGradient>
<linearGradient id="nyDjShell" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3b40"/><stop offset="1" stop-color="#111113"/></linearGradient>
<linearGradient id="nyDjTopSilver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f5f8"/><stop offset=".5" stop-color="#b8bcc3"/><stop offset="1" stop-color="#7c8088"/></linearGradient>
<linearGradient id="nyDjTopRim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a5d63"/><stop offset=".45" stop-color="#e6e8ec"/><stop offset="1" stop-color="#55585e"/></linearGradient>
</defs>`;

/** The set's markup: the gear, the records' turning faces (placed over the records), the tonearms. */
/** The set's pictures (SVG): the gear, the tonearms that go over the records, and the records' faces
 * (each with where it goes, in % of the set's box, and its width there, a share of the set's). */
function drawSet() {
  const vb = `0 ${VB.y} 1000 ${VB.h}`;
  const decks = [[8, 'a'], [1000 - 8 - DECK.w, 'b']];
  const gear = `<svg class="ny-dj__gear" viewBox="${vb}" aria-hidden="true">${DEFS_BASE}${laptop()}${mixer()}${decks.map(([x0, id]) => deckBase(x0, id)).join('')}</svg>`;
  // the tonearms' layer uses its own gradients (the gear's are in the other picture)
  const arms = `<svg class="ny-dj__arms" viewBox="${vb}" aria-hidden="true">${DEFS_TOP}${decks.map(([x0]) => tonearm(x0)).join('').replaceAll('nyDjSilver)', 'nyDjTopSilver)').replaceAll('nyDjRimSmall)', 'nyDjTopRim)')}</svg>`;
  // the records' faces: placed at each record's middle, squashed to its ellipse
  const faces = decks.map(([x0, id]) => {
    const e = ring(x0 + PLATTER.dx, PLATTER.z, DECK.h + PLATTER.h + 1.5, PLATTER.rec);
    const style = `left:${((e.x / 1000) * 100).toFixed(3)}%;top:${(((e.y - VB.y) / VB.h) * 100).toFixed(3)}%;width:${(((2 * e.rx) / 1000) * 100).toFixed(3)}%;transform:translate(-50%,-50%) scaleY(${(e.ry / e.rx).toFixed(4)})`;
    const [label, ink] = id === 'a' ? ['#e9c46a', '#5a1f3c'] : ['#6d2751', '#f3d98e'];
    return { style, share: (2 * e.rx) / 1000, svg: recordFace(label, ink, id) };
  });
  return { gear, arms, faces };
}

/** An SVG picture painted into a new canvas `w` x `h` (device px) on the CPU (willReadFrequently keeps a
 * canvas off the GPU in Chromium): the GPU is then handed a finished bitmap. Resolves to the canvas. */
async function paint(svg, w, h) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w));
  cv.height = Math.max(1, Math.round(h));
  const src = svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${cv.width}" height="${cv.height}" `);
  const url = URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, cv.width, cv.height);
  } finally {
    URL.revokeObjectURL(url);
  }
  return cv;
}

/** The set's layers in its box, from its pictures: painted (at `width` CSS px across) or, should painting
 * fail, as the SVG itself. */
async function build(box, pic, width, dpr) {
  const div = (cls) => { const d = document.createElement('div'); d.className = cls; return d; };
  const glow = div('ny-dj__glow');
  const faces = pic.faces.map((f) => { const rec = div('ny-dj__record'); rec.style.cssText = f.style; const spin = div('ny-dj__spin'); rec.append(spin); return rec; });
  const at = (i) => faces[i].firstChild;
  try {
    const px = width * dpr, py = (px * VB.h) / 1000;
    const [gear, arms, ...faceCv] = await Promise.all([paint(pic.gear, px, py), paint(pic.arms, px, py), ...pic.faces.map((f) => paint(f.svg, px * f.share, px * f.share))]);
    gear.className = 'ny-dj__gear';
    arms.className = 'ny-dj__arms';
    faceCv.forEach((cv, i) => at(i).append(cv));
    box.replaceChildren(glow, gear, ...faces, arms);
  } catch {
    pic.faces.forEach((f, i) => { at(i).innerHTML = f.svg; });
    box.replaceChildren(glow);
    box.insertAdjacentHTML('beforeend', pic.gear);
    box.append(...faces);
    box.insertAdjacentHTML('beforeend', pic.arms);
  }
}

/** The rig, in the hanger's space (px about the pivot): the cable, the spreader bar, the two wires to the eyebolts. */
function drawRig({ s, setLeft, setTop, ys, top }) {
  const eyes = EYES.map(([X, Z]) => { const [x, y] = P(X, Z, DECK.h); return [setLeft + x * s, setTop + (y - 18 - VB.y) * s]; });
  const half = RIG.half * s;
  const x0 = Math.min(eyes[0][0], -half) - 4, x1 = Math.max(eyes[1][0], half) + 4;
  const y0 = top, y1 = Math.max(eyes[0][1], eyes[1][1]) + 4;
  const X = (x) => f1(x - x0), Y = (y) => f1(y - y0);
  let svg = `<svg class="ny-dj__rig" style="left:${f1(x0)}px;top:${f1(y0)}px;width:${f1(x1 - x0)}px;height:${f1(y1 - y0)}px" viewBox="0 0 ${f1(x1 - x0)} ${f1(y1 - y0)}" aria-hidden="true">`;
  // the cable out of the button, its shackle on the bar
  svg += `<path d="M${X(0)} 0V${Y(ys - 4)}" class="ny-dj__cable"/>`;
  svg += `<ellipse cx="${X(0)}" cy="${Y(ys - 3)}" rx="2.4" ry="3.2" class="ny-dj__shackle"/>`;
  // the wires from the bar's ends to the eyebolts
  for (const [i, [ex, ey]] of eyes.entries()) {
    const bx = i ? half - 1.5 : -half + 1.5;
    svg += `<path d="M${X(bx)} ${Y(ys + 1)}L${X(ex)} ${Y(ey)}" class="ny-dj__wire"/>`;
  }
  // the spreader bar: black, its ends capped in steel
  svg += `<rect x="${X(-half)}" y="${Y(ys - 2.2)}" width="${f1(2 * half)}" height="4.4" rx="2" class="ny-dj__bar"/>`;
  for (const bx of [-half, half - 4]) svg += `<rect x="${X(bx)}" y="${Y(ys - 2.6)}" width="4" height="5.2" rx="1" class="ny-dj__barcap"/>`;
  return `${svg}</svg>`;
}

/**
 * @param {{ reduced: boolean, lite: boolean, phone: boolean }} o
 * @returns {() => void} cleanup: removes everything it added
 */
export function setupTurntable({ reduced, lite, phone }) {
  const button = document.querySelector('[data-music-toggle]');
  if (!button) return () => {};
  let set = null; // { hanger, box, rig }
  let gone = false;
  let watch = null; // the button's state, watched while the set is out

  const playing = () => button.getAttribute('aria-pressed') === 'true';
  const spin = () => set?.box.classList.toggle('is-playing', !reduced && playing());

  /** Its width for this window (CSS px), with the bar's lower edge at `edge`: up to 520 px (60% of the
   * window) on a laptop, nearly the screen's on a phone, and short enough for the window's height (a
   * phone held sideways). */
  const widthFor = (edge) => {
    const vw = innerWidth, vh = innerHeight;
    const W = vw < 600 ? Math.min(vw - 24, 440) : Math.min(520, vw * 0.6);
    const units = VB.h + (VB.y - RIG.y); // from the spreader bar to the set's foot
    return Math.max(200, Math.min(W, ((vh - edge - 40) / units) * 1000));
  };
  const barEdge = () => Math.round((button.closest('[data-topbar]') || button).getBoundingClientRect().bottom);

  /** Draw and paint the set ahead (on the way to the button), so a press lowers it at once. Resolves once
   * it is painted. */
  const prepare = () => {
    if (gone) return Promise.resolve();
    if (set) return set.ready;
    const hanger = makeHanger({ name: 'dj', reduced });
    const box = document.createElement('div');
    box.className = 'ny-dj';
    const rig = document.createElement('div');
    rig.className = 'ny-dj__rigbox';
    hanger.lift.append(rig, box);
    hanger.slotLine.classList.add('ny-dj__cable-top');
    // painted for the width it would hang at now, at up to 1.5 device px a CSS px (1 on a weak device)
    const dpr = lite || document.documentElement.classList.contains('tier-lite') ? 1 : Math.min(1.5, devicePixelRatio || 1);
    const ready = build(box, drawSet(), widthFor(barEdge()), dpr);
    set = { hanger, box, rig, ready };
    return ready;
  };
  const onIntent = () => { prepare(); };
  button.addEventListener('pointerenter', onIntent);
  button.addEventListener('focus', onIntent);
  button.addEventListener('pointerdown', onIntent);

  // the button's own press scratches as the set lands (see lower), not as it is pressed (src/ui/music.js)
  button.setAttribute('data-ny-dj', '');
  let scratchTimer = 0;

  /** Lower the set from the button (or, while it is out, carry on from where it is), then take it up. A
   * press with nothing painted yet (a finger's first: no pointer passed over it) waits for the painting. */
  let waiting = false;
  const lower = async () => {
    if (waiting) return;
    waiting = true;
    await prepare();
    waiting = false;
    if (gone || !set) return;
    const { hanger, box, rig } = set;
    // read once: the button's glyph, and the bar's edge
    const btn = button.getBoundingClientRect();
    const glyph = (button.querySelector('.music-bars') || button).getBoundingClientRect();
    const edge = barEdge();
    const px = Math.round(btn.left + btn.width / 2), py = Math.round(glyph.bottom);
    const below = edge - py;
    const vw = innerWidth;
    const W = widthFor(edge);
    const s = W / 1000, H = VB.h * s;
    // under the button where it fits, kept 12 px inside the window where it does not
    const left = Math.max(12, Math.min(vw - 12 - W, px - W / 2));
    const setLeft = Math.round(left - px);
    const ys = below + 16; // the spreader bar, just under the bar's edge
    const setTop = Math.round(ys + (VB.y - RIG.y) * s);
    box.style.left = `${setLeft}px`;
    box.style.top = `${setTop}px`;
    box.style.width = `${Math.round(W)}px`;
    box.style.height = `${Math.round(H)}px`;
    const hide = setTop + H * 1.08 - below + 6; // lifted this far, all of it (and its glow) is behind the bar's edge
    const top = -Math.ceil(hide * 0.22 + 8);
    rig.innerHTML = drawRig({ s, setLeft, setTop, ys, top });
    hanger.place({ px, py, edge, slot: SLOT, hide });
    // its records turn as the music plays: as the button now says, once its own click is handled, and as it
    // changes while the set is out
    spin();
    if (!watch) {
      watch = new MutationObserver(spin);
      watch.observe(button, { attributes: true, attributeFilter: ['aria-pressed'] });
    }
    const down = hanger.drop({ ...SET, hold: reduced ? STILL_HOLD : SET.hold, gone: () => { watch?.disconnect(); watch = null; set?.box.classList.remove('is-playing'); } });
    // the scratch as it lands (music.js plays it: dc:music-scratch); pressed again before then, at the new landing
    clearTimeout(scratchTimer);
    scratchTimer = setTimeout(() => { if (!gone) document.dispatchEvent(new CustomEvent('dc:music-scratch')); }, down);
  };

  // each press: once the music's own handler has run (the button then says whether it plays)
  let timer = 0;
  const onClick = () => { clearTimeout(timer); timer = setTimeout(() => { timer = 0; if (!gone) lower(); }, 0); };
  button.addEventListener('click', onClick);

  if (new URLSearchParams(location.search).has('debug')) {
    window.__turntable = { get set() { return set; }, lower, phone };
  }

  return () => {
    gone = true;
    clearTimeout(timer);
    clearTimeout(scratchTimer);
    button.removeAttribute('data-ny-dj');
    button.removeEventListener('click', onClick);
    button.removeEventListener('pointerenter', onIntent);
    button.removeEventListener('focus', onIntent);
    button.removeEventListener('pointerdown', onIntent);
    watch?.disconnect();
    watch = null;
    set?.hanger.stop();
    set = null;
    if (window.__turntable) delete window.__turntable;
  };
}
