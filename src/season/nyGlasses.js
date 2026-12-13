// The New Year (src/season/newyear.js): "2027" party glasses on the people in the photographs, where the
// Santa hats were at Christmas (src/season/photos.js): a real pair, black wayfarers with dark lenses, "20"
// written in white marker on the lens on the left of the picture and "27" on the one on the right. Like the
// hats, they are baked into copies of the photos (tools/season/bake-glasses.mjs, saved in public/ny/),
// never laid over them (the owner's call: baked in, they can never slip where the photo is shown at
// another size or crop), and swapNyPhotos puts the copies in the photos' place while the New Year lasts.
import { photoName } from './photos.js';
import { nyYear } from './nyYear.js';

// The glasses: their front, cut out of the owner's photo of the pair (13 Dec 2026: they are to look exactly
// as in it; tools/season/cut-glasses.py), the background taken away and the arms cut off; beside it, where
// its lenses' middles are in it (glasses-2027.json: { w, h, lenses: [[x, y], [x, y]] }), which the bake
// puts on the eyes. Each year has its own picture, all with 2027's outline (src/season/nyYear.js;
// tools/season/year-glasses.py). (Addresses in the repository: the bake's to draw from, not the site's to load.)
export const glassesImage = (year) => `assets/season/glasses-${year}.webp`;
export const GLASSES_META = 'assets/season/glasses-2027.json';

// Who wears them, by file: for each pair, the middles of the eye on the left of the picture (lx, ly) and
// the one on the right (rx, ry), in the picture's own pixels. The glasses are turned to the line between
// them and sized to it, their lenses' middles about as far apart as the eyes (tilt: degrees, in place of
// that line's; size: larger or smaller than that; squash: narrower, for a face turned away, the glasses
// still on its eyes; arm: for a face seen from the side, the point by the ear the near arm goes back to;
// dim: darker, to sit in a dim photo).
export const NY_PHOTOS = {
  'aadi.webp': [{ lx: 213, ly: 224, rx: 286, ry: 214 }],
  'aripra.webp': [{ lx: 133, ly: 285, rx: 206, ry: 303, squash: 0.85 }],
  'avyukth.webp': [{ lx: 263, ly: 333, rx: 371, ry: 331 }],
  'ayushi.webp': [{ lx: 152, ly: 54, rx: 255, ry: 63 }],
  'bhavneesh.webp': [{ lx: 255, ly: 486, rx: 374, ry: 467 }],
  'darsh.webp': [{ lx: 88, ly: 204, rx: 121, ry: 203 }],
  'deeksha.webp': [{ lx: 226, ly: 435, rx: 400, ry: 435 }],
  'design-head.webp': [{ lx: 310, ly: 156, rx: 370, ry: 156 }],
  'gautam.webp': [{ lx: 191, ly: 294, rx: 253, ry: 295 }],
  'hasini.webp': [{ lx: 244, ly: 261, rx: 304, ry: 265 }],
  'hemanth.webp': [{ lx: 192, ly: 216, rx: 246, ry: 214, dim: 0.78 }],
  'ikshan.webp': [{ lx: 137, ly: 51, rx: 160, ry: 53 }],
  'jasshan.webp': [{ lx: 201, ly: 256, rx: 269, ry: 256 }],
  // (his own glasses are large: these are larger, and a little lower, to hide them)
  'karanjot.webp': [{ lx: 190, ly: 273, rx: 295, ry: 260, size: 1.15 }],
  'karthikeya.webp': [{ lx: 163, ly: 245, rx: 251, ry: 247 }],
  // (his own glasses too)
  'nivaan.webp': [{ lx: 109, ly: 184, rx: 176, ry: 192, size: 1.15 }],
  'prisha.webp': [{ lx: 220, ly: 215, rx: 276, ry: 196 }],
  'pritika.webp': [{ lx: 272, ly: 346, rx: 324, ry: 326 }],
  'randheer.webp': [{ lx: 106, ly: 215, rx: 194, ry: 212 }],
  'rimsha.webp': [{ lx: 293, ly: 353, rx: 369, ry: 360 }],
  'samaara.webp': [{ lx: 198, ly: 271, rx: 267, ry: 266 }],
  'snikitha.webp': [{ lx: 267, ly: 168, rx: 334, ry: 172 }],
  // the October stage photo's two (the one on the left seen almost side on, looking right)
  'stage-photo-october-2026.webp': [
    { lx: 533, ly: 264, rx: 551, ry: 263, squash: 0.58, arm: [507, 264] },
    { lx: 716, ly: 327, rx: 737, ry: 330, size: 0.92 },
  ],
};
const STAGE = 'stage-photo-october-2026.webp';

/**
 * The baked copy of a photo, from the photo's address (as built or as served by the dev server), or null
 * for one that has none: this year's (src/season/nyYear.js), the headshots' at ny/<year>/team/<file>, the
 * stage photo's at ny/<year>/<file>.
 * @param {string | null | undefined} src
 */
export function nyPhotoOf(src) {
  if (!src || /^(data|blob):/.test(src)) return null;
  const file = photoName(src);
  if (!NY_PHOTOS[file]) return null;
  const year = nyYear();
  return new URL(file === STAGE ? `ny/${year}/${file}` : `ny/${year}/team/${file}`, document.baseURI).href;
}

/**
 * Puts the baked copies in place of the photos that have them, on the page and wherever one is put in
 * later (the Core team's and the writers' panel: its photo and the copy that flies into it,
 * src/site/people.js; the writers' page's hidden copy of its grid), or has its address changed.
 * @returns {() => void} cleanup: every photo back as it was
 */
export function swapNyPhotos() {
  const was = new Map(); // img -> its own src, srcset and data-src
  const back = new Map(); // a copy's address -> the photo's own (for a picture made from a swapped one)
  const swap = (img) => {
    if (img.tagName !== 'IMG') return;
    // (its address, or the one kept aside for when it is reached, data-src)
    const src = img.getAttribute('src'), lazy = img.dataset.src;
    const bySrc = nyPhotoOf(src), byLazy = nyPhotoOf(lazy);
    const to = bySrc || byLazy;
    if (!to) return;
    const needSrc = bySrc && img.src !== to, needLazy = byLazy && new URL(lazy, document.baseURI).href !== to;
    if (!needSrc && !needLazy && !img.hasAttribute('srcset')) return;
    const w = was.get(img);
    if (!w) was.set(img, { src, srcset: img.getAttribute('srcset'), lazy });
    else { if (needSrc) w.src = src; if (needLazy) w.lazy = lazy; } // (changed by the page since: that is what to go back to)
    // (a srcset would choose the photo itself again)
    img.removeAttribute('srcset');
    if (needLazy) img.dataset.src = to;
    if (needSrc) { back.set(to, img.src); img.src = to; }
  };
  const each = (n) => { if (n.nodeType !== 1) return; if (n.tagName === 'IMG') swap(n); else n.querySelectorAll?.('img').forEach(swap); };
  document.querySelectorAll('img').forEach(swap);
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes') swap(m.target);
      else m.addedNodes.forEach(each);
    }
    for (const img of was.keys()) if (!img.isConnected) was.delete(img);
  });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset', 'data-src'] });
  return () => {
    mo.disconnect();
    for (const [img, w] of was) {
      if (w.srcset != null) img.setAttribute('srcset', w.srcset);
      if (w.lazy != null) img.dataset.src = w.lazy;
      if (w.src != null) img.setAttribute('src', w.src);
    }
    was.clear();
    // (a picture made from a swapped one, as the panel's is from the card's: its photo too)
    document.querySelectorAll('img').forEach((img) => { const o = back.get(img.src); if (o) img.src = o; });
  };
}
