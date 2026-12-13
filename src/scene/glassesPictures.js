// The New Year's glasses, the owner's photos of each year's pair (tools/season/cut-glasses.py cut 2027's out;
// tools/season/year-glasses.py made 2028's and 2029's from it, their last figure changed to the one in
// that year's photo, so every year's pair has 2027's outline: assets/season/glasses-2027(-three).json).
// The picture for the theme's year (src/season/nyYear.js). No three.js here: the inner pages' footer mark
// wears the three-lens pair without it.
import { nyYear } from '../season/nyYear.js';

const PICTURES = {
  2027: { 2: new URL('../../assets/season/glasses-2027.webp', import.meta.url).href, 3: new URL('../../assets/season/glasses-2027-three.webp', import.meta.url).href },
  2028: { 2: new URL('../../assets/season/glasses-2028.webp', import.meta.url).href, 3: new URL('../../assets/season/glasses-2028-three.webp', import.meta.url).href },
  2029: { 2: new URL('../../assets/season/glasses-2029.webp', import.meta.url).href, 3: new URL('../../assets/season/glasses-2029-three.webp', import.meta.url).href },
};

/** This year's picture of the pair with `lenses` lenses (2 or 3); 2027's for a year with none (not worn then: hasGlasses). */
export const glassesPicture = (lenses) => (PICTURES[nyYear()] ?? PICTURES[2027])[lenses];
