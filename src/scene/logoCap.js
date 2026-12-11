// Christmas: the logo's Santa hat, where it sits on the mark, and the flat drawing of it.
//
// One place for it, in the mark's own units (assets/brand/mark.svg, a 1230 box): on the crown of the
// D, a little right of the middle, over the flames on the left, its bobble up on the right and the
// brim rising a little to the right (the owner's drawing, 11 December). From that one place:
//   the 3D logo the statue becomes wears the 3D hat there (src/scene/santaCap.js, Stage._capTheLogo);
//   the flat vector it hands over to carries this drawing of the same hat, seen square on, at the same
//     place (src/scene/vectorLogo.js), so the hat stays on as the logo goes flat and docks in the footer;
//   every page's footer mark wears it too (src/season/christmas.js), so that last hand-over is unseen.
// No three.js here: the inner pages draw the hat without it.

/** Where the brim's middle sits (x, y), its radius (r: the 3D hat's `santaCap(r)`), its lean (degrees, + clockwise). */
export const LOGO_CAP = { x: 660, y: 275, r: 197, turn: -9 };

const f = (v) => +v.toFixed(4);

// santaCap(1) seen square on (y up there, down here): the cone, bent over toward +x, its edges at
// each height; the fur band; the bobble
const body = (() => {
  const n = 18, left = [], right = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = 1.3 * t * t * t, y = 2.3 * t * (1 - 0.32 * t * t), r = 0.92 * (1 - t);
    left.push([c - r, -y]);
    right.push([c + r, -y]);
  }
  const pts = [...left, ...right.reverse()];
  return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
})();

let made = 0;

/**
 * The hat as an SVG group in the mark's units (for an <svg viewBox="0 0 1230 1230"> laid over the mark),
 * its gradients' ids its own.
 */
export function logoCapGroup() {
  const k = `logo-cap-${++made}`;
  const { x, y, r, turn } = LOGO_CAP;
  return `<g class="logo-cap" transform="translate(${x} ${y}) rotate(${turn}) scale(${r})">`
    + `<defs>`
    + `<linearGradient id="${k}-red" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#e5384f"/><stop offset=".45" stop-color="#c8102e"/><stop offset="1" stop-color="#860a1d"/></linearGradient>`
    + `<linearGradient id="${k}-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ddd5c9"/></linearGradient>`
    + `<radialGradient id="${k}-bob" cx=".38" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d1c4"/></radialGradient>`
    + `</defs>`
    + `<path d="${body}" fill="url(#${k}-red)"/>`
    + `<path d="${body}" fill="none" stroke="rgba(70,0,12,.35)" stroke-width=".025"/>`
    + `<rect x="-1.09" y="-.254" width="2.18" height=".348" rx=".174" fill="url(#${k}-fur)"/>`
    + `<circle cx="1.3" cy="-1.514" r=".26" fill="url(#${k}-bob)"/>`
    + `</g>`;
}
