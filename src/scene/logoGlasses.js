// New Year: the logo's party glasses, the owner's three-lens pair ("2", "0", "27"), and where they sit on
// the mark. In the mark's own units (assets/brand/mark.svg, a 1230 box, y down), its three eyes: the
// chiselled profile's on the left, and the mask face's two on the right (the mask's own, and the one
// on the crescent beside it). From those:
//   the muse's two-lens pair hops onto the mask face's two eyes as her head changes, and turns into
//     the three-lens pair once the profile is made, spreading out to its eye (Stage._placeLogoGlasses);
//   the flat vector it hands over to carries the photo of the same pair at the same place
//     (src/scene/vectorLogo.js), and so does every page's footer mark (src/season/newyear.js).
// No three.js here: the inner pages draw the glasses without it.

import THREE_LENS from '../../assets/season/glasses-2027-three.json';
import { glassesPicture } from './glassesPictures.js';

/** The mark's eyes (read off assets/brand/mark-gold.png, its pixels doubled). */
export const LOGO_EYES = { face: [450, 584], mask: [706, 560], crescent: [860, 560] };

/**
 * The three-lens pair, evenly spaced, fitted to the three eyes by least squares: its middle (between
 * its first and last lenses, as src/scene/partyGlasses.js measures it), the step from one lens to the
 * next (x, y), and that step's length.
 */
export const LOGO_GLASSES = (() => {
  const { face: f, mask: m, crescent: c } = LOGO_EYES;
  const at = [(f[0] + m[0] + c[0]) / 3, (f[1] + m[1] + c[1]) / 3];
  const step = [(c[0] - f[0]) / 2, (c[1] - f[1]) / 2];
  return { at, step, pitch: Math.hypot(...step) };
})();

const f = (v) => +v.toFixed(3);

/** The three-lens pair as an SVG group in the mark's units (for an <svg viewBox="0 0 1230 1230"> laid over the mark). */
export function logoGlassesGroup() {
  const L = THREE_LENS.lenses, first = L[0], last = L[L.length - 1];
  const ox = (first[0] + last[0]) / 2, oy = (first[1] + last[1]) / 2;
  const px = Math.hypot(last[0] - first[0], last[1] - first[1]) / (L.length - 1);
  const { at, step, pitch } = LOGO_GLASSES;
  const k = pitch / px, turn = (Math.atan2(step[1], step[0]) * 180) / Math.PI;
  return `<g class="logo-glasses" transform="translate(${f(at[0])} ${f(at[1])}) rotate(${f(turn)}) scale(${f(k)})">`
    + `<image href="${glassesPicture(3)}" x="${f(-ox)}" y="${f(-oy)}" width="${THREE_LENS.w}" height="${THREE_LENS.h}"/>`
    + `</g>`;
}
