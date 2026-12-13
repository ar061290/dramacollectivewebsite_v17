// The New Year theme's year: the one coming (26-31 December), or the one just come (1 January), by the
// visitor's own clock, so the theme needs nothing changed from one year to the next (the owner's call,
// 13 Dec 2026: "store the setup for 2028 and 2029 ... so next year it can auto use" them).
// Everything with the year on it follows this: the party glasses (the owner's photos of each year's pair:
// assets/season/glasses-<year>(-three).webp), the photos baked with them (public/ny/<year>/), the
// launcher's label, the note on the coming-soon pages, the countdown and the midnight show. A year with no
// photos of its glasses (2030 on, until they are given) has no glasses anywhere, rather than the wrong
// year's.
// ?nyyear=2028 shows another year's (kept for the visit, as ?season is); ?nynow=<date> (the countdown's
// clock, src/season/ny/countdown.js) sets the clock it is read from.

/** The years whose glasses there are photos of. */
export const GLASSES_YEARS = [2027, 2028, 2029];

let year = null;

/** @returns {number} the year the New Year theme is for */
export function nyYear() {
  if (year) return year;
  const q = new URLSearchParams(location.search);
  let asked = Number(q.get('nyyear'));
  try {
    if (asked) sessionStorage.setItem('dc-ny-year', String(asked));
    else asked = Number(sessionStorage.getItem('dc-ny-year'));
  } catch { /* private mode: for this page only */ }
  if (asked >= 2000 && asked < 3000) return (year = asked);
  const set = Date.parse(q.get('nynow') ?? '');
  const today = new Date(Number.isNaN(set) ? Date.now() : set);
  return (year = today.getMonth() === 0 ? today.getFullYear() : today.getFullYear() + 1);
}

/** True if this year's glasses are there to wear. */
export const hasGlasses = () => GLASSES_YEARS.includes(nyYear());
