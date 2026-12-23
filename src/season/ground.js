// Christmas: banks of snow lying along lines in a page (Apply now: the rule between one role and the
// next; the publication's banner; the Core team's film), and, where asked, a few presents in them. The
// banks themselves are src/season/snow.js's, as every other on the page: swept, rolled into snowballs,
// and snowed on again.

/**
 * @param {Element[]} lines  the elements whose top edge the snow lies along
 * @param {object} o  the season's kit (its `snow`), and:
 * @param {number} [o.gifts]  presents on a wide line (fewer on a narrow one), at each end if `sets` is 2
 * @param {number} [o.ends]  with `sets` 2: the share of the length at each end they lie in
 * @returns {() => void} cleanup
 */
export function setupSnowGround(lines, { snow, lite, gifts = 0, ends = 0, sets = 1 }) {
  const zones = ends && sets > 1 ? [[0.04, ends], [1 - ends, 0.96]] : [[0.05, 0.95]];
  const offs = [...lines].map((el) => snow.addBank(el, { depth: lite ? 13 : 15, gifts, zones }));
  return () => offs.forEach((off) => off());
}
