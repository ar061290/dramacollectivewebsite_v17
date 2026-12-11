// Christmas (src/season/christmas.js): Santa hats and trees drawn over photographs, wherever the photograph
// is shown. Each is placed in the picture's own pixels (its natural size), and the overlay follows the
// picture's crop on the page (object-fit cover or contain, and its object-position), so a hat sits on the
// same head in the publication's card, the home page's issue and the reading page alike. Pictures and
// what goes on them: PHOTOS, by file; the Core team's (src/season/team.js) pass their own.

export const HAT = `<svg viewBox="0 0 100 80" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="xmas-hat-red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e02a42"/><stop offset="1" stop-color="#8e0f22"/></linearGradient>
  <radialGradient id="xmas-hat-fur" cx=".4" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcd6d0"/></radialGradient></defs>
  <path d="M12 62 C18 34 40 10 66 12 C80 13 92 24 94 40 C88 30 78 27 70 30 C76 40 80 52 82 62 Z" fill="url(#xmas-hat-red)"/>
  <path d="M30 26 C44 18 58 16 66 18" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="6" y="58" width="82" height="16" rx="8" fill="url(#xmas-hat-fur)"/>
  <circle cx="92" cy="42" r="8" fill="url(#xmas-hat-fur)"/>
</svg>`;
export const TREE_SVG = `<svg viewBox="0 0 80 120" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="xmas-ptree" x1="0" x2="1"><stop offset="0" stop-color="#174d2f"/><stop offset=".5" stop-color="#2c8a55"/><stop offset="1" stop-color="#123c25"/></linearGradient></defs>
  <rect x="34" y="102" width="12" height="18" fill="#5b3620"/>
  <path d="M40 4 L60 34 H50 L68 60 H54 L74 88 H58 L78 106 H2 L22 88 H6 L26 60 H12 L30 34 H20 Z" fill="url(#xmas-ptree)"/>
  <path d="M22 32 Q40 44 58 30 M14 58 Q40 72 66 56 M10 86 Q40 100 70 84" fill="none" stroke="#e9c46a" stroke-width="1.6" stroke-dasharray="3 3"/>
  <g class="xmas-tree__lights"><circle cx="32" cy="24" r="2.2" fill="#ff3b4e"/><circle cx="48" cy="40" r="2.2" fill="#fff4dc"/><circle cx="26" cy="50" r="2.4" fill="#fff4dc"/><circle cx="52" cy="66" r="2.4" fill="#ff3b4e"/><circle cx="34" cy="76" r="2.6" fill="#ff3b4e"/><circle cx="58" cy="94" r="2.6" fill="#fff4dc"/><circle cx="20" cy="96" r="2.6" fill="#ff3b4e"/></g>
  <path d="M40 0 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" fill="#f3d98e"/>
</svg>`;

// what goes on which picture (natural pixels: x, y the middle of a hat's brim; w its width; tilt, degrees)
export const PHOTOS = {
  'stage-photo-october-2026.webp': [
    { kind: 'hat', x: 520, y: 234, w: 112, tilt: -8 },
    { kind: 'hat', x: 733, y: 304, w: 96, tilt: 6, flip: true },
    { kind: 'tree', x: 884, y: 290, w: 190, h: 393 },
  ],
  // the Core team's headshots (assets/team/; the writers' are among them): a hat on each, its brim on
  // the top of the head, above the face; baked into copies of the photos (tools/season/bake-hats.mjs)
  'aadi.webp': [{ kind: 'hat', x: 262, y: 142, w: 280, tilt: -4 }],
  'aripra.webp': [{ kind: 'hat', x: 250, y: 178, w: 310, tilt: -8 }],
  'gautam.webp': [{ kind: 'hat', x: 228, y: 196, w: 236, tilt: 3 }],
  'avyukth.webp': [{ kind: 'hat', x: 328, y: 229, w: 370 }],
  'ayushi.webp': [{ kind: 'hat', x: 196, y: 18, w: 300, tilt: -3 }],
  'bhavneesh.webp': [{ kind: 'hat', x: 320, y: 300, w: 350 }],
  'darsh.webp': [{ kind: 'hat', x: 107, y: 168, w: 112, tilt: -4 }],
  'deeksha.webp': [{ kind: 'hat', x: 322, y: 165, w: 520 }],
  'design-head.webp': [{ kind: 'hat', x: 335, y: 92, w: 285 }],
  'hasini.webp': [{ kind: 'hat', x: 270, y: 175, w: 140 }],
  'hemanth.webp': [{ kind: 'hat', x: 222, y: 180, w: 165 }],
  'ikshan.webp': [{ kind: 'hat', x: 152, y: 28, w: 95 }],
  'jasshan.webp': [{ kind: 'hat', x: 232, y: 165, w: 230 }],
  'karthikeya.webp': [{ kind: 'hat', x: 205, y: 118, w: 290 }],
  'nivaan.webp': [{ kind: 'hat', x: 140, y: 106, w: 215, tilt: 4 }],
  'prisha.webp': [{ kind: 'hat', x: 262, y: 135, w: 220, tilt: 8 }],
  'pritika.webp': [{ kind: 'hat', x: 284, y: 262, w: 185, tilt: -3 }],
  'randheer.webp': [{ kind: 'hat', x: 158, y: 125, w: 290 }],
  'rimsha.webp': [{ kind: 'hat', x: 323, y: 272, w: 185 }],
  'samaara.webp': [{ kind: 'hat', x: 227, y: 165, w: 230 }],
  'snikitha.webp': [{ kind: 'hat', x: 292, y: 92, w: 205 }],
  // (karanjot.webp: over his turban, the owner's call, 11 Dec 2026)
  'karanjot.webp': [{ kind: 'hat', x: 262, y: 118, w: 255, tilt: -5 }],
};

// Each drawing gets gradients of its own (ids made unique): a gradient is looked up by id across the
// whole page, and where the first of the same id is in a part not drawn (the writers' page keeps a
// hidden copy of its grid for its opening, src/writers/opening.js), every hat that names it is drawn
// with no fill at all
let made = 0;
const own = (svg) => { const n = ++made; return svg.replace(/id="([^"]+)"/g, `id="$1-${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${n})`); };

/**
 * A picture's own file name, from its address, as PHOTOS (and the gnome's lists, and the splats kept) name
 * it: the site as built renames the files in assets/ with a mark of their contents (assets/team/aadi.webp
 * is assets/aadi-Bo-VAqRG.webp there; the dev server keeps the names), so the mark is taken off.
 * @param {string | null | undefined} src
 */
export function photoName(src) {
  const base = (src || '').split(/[?#]/)[0].split('/').pop();
  if (PHOTOS[base]) return base;
  const m = base.match(/^(.+)-[A-Za-z0-9_-]{8}(\.[A-Za-z0-9]+)$/);
  return m ? m[1] + m[2] : base;
}

/** Overlays for one <img> (its own list, or the one PHOTOS has for its file). @returns {() => void} */
export function dress(img, items = PHOTOS[photoName(img.getAttribute('src') || img.dataset.src)]) {
  if (!items?.length) return () => {};
  const host = img.parentElement;
  if (getComputedStyle(host).position === 'static') host.classList.add('xmas-photo-host');
  // a headshot's hats are let out of the frame (they rise past its top edge, and stay clear of its tint): its layer goes
  // beside the frame that clips, over it, rather than in it, and copies the frame's lean (the cards'
  // tilt, src/site/tilt.js, an inline transform) and its being hidden (the panel's photo while its
  // copy flies in, src/site/people.js)
  // (a headshot: hats and nothing else; a scene, the stage photo with its tree, keeps all inside)
  const clips = (el) => getComputedStyle(el).overflow !== 'visible';
  const out = clips(host) && !!host.parentElement && items.every((it) => it.kind === 'hat');
  // (beside the frame, in the nearest box that does not clip either: the Core team's panel's photo is in
  // a panel that clips too, and its hat rises over the panel's edge and its snow, the owner's call, 11 Dec)
  let box = out ? host.parentElement : host;
  while (out && box.parentElement && clips(box)) box = box.parentElement;
  const near = box === host.parentElement;
  const between = []; // the frame and anything clipping between it and the box: their fading, the layer's
  for (let e = host; out && e && e !== box; e = e.parentElement) between.push(e);
  if (out && getComputedStyle(box).position === 'static') box.classList.add('xmas-photo-host');
  const layer = document.createElement('span');
  layer.className = out ? 'xmas-photo xmas-photo--out' : 'xmas-photo';
  layer.setAttribute('aria-hidden', 'true');
  for (const it of items) {
    const el = document.createElement('span');
    el.className = `xmas-photo__${it.kind}`;
    el.innerHTML = own(it.kind === 'hat' ? HAT : TREE_SVG);
    if (it.flip) el.classList.add('is-flipped');
    layer.append(el);
    it.el = el;
  }
  if (out && near) host.after(layer); else if (out) box.append(layer); else host.append(layer);
  if (out && !near) layer.classList.add('xmas-photo--over');
  let mo = null;
  if (out) {
    const mirror = () => {
      const hs = host.style;
      if (near) Object.assign(layer.style, { transform: hs.transform, transformOrigin: hs.transformOrigin, translate: hs.translate, rotate: hs.rotate, scale: hs.scale });
      const all = [img, ...between];
      layer.style.visibility = all.some((e) => e.style.visibility === 'hidden') ? 'hidden' : '';
      const o = all.reduce((k, e) => k * (e.style.opacity === '' ? 1 : +e.style.opacity), 1);
      layer.style.opacity = o === 1 ? '' : String(o);
    };
    mo = new MutationObserver(mirror);
    for (const e of [img, ...between]) mo.observe(e, { attributes: true, attributeFilter: ['style'] });
    mirror();
  }
  // the picture's place in its box (its offset there), and its crop: scale and where its natural
  // pixels begin
  const place = () => {
    const nw = img.naturalWidth || +img.getAttribute('width'), nh = img.naturalHeight || +img.getAttribute('height');
    const bw = img.offsetWidth, bh = img.offsetHeight;
    if (!nw || !nh || !bw || !bh) return;
    const cs = getComputedStyle(img);
    const fit = cs.objectFit;
    const s = fit === 'cover' ? Math.max(bw / nw, bh / nh) : fit === 'contain' ? Math.min(bw / nw, bh / nh) : fit === 'none' ? 1 : null;
    const sx = s ?? bw / nw, sy = s ?? bh / nh;
    const [px, py] = (cs.objectPosition || '50% 50%').split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
    let ox = (bw - nw * sx) * px, oy = (bh - nh * sy) * py;
    if (out) {
      // the layer is the frame's box, beside it; the picture's place in the frame is added in (the frame's
      // place in the box: its offsets, through the boxes between, untouched by any lean)
      let fx = host.offsetLeft, fy = host.offsetTop;
      for (let e = host.offsetParent; !near && e && e !== box; e = e.offsetParent) { fx += e.offsetLeft + e.clientLeft; fy += e.offsetTop + e.clientTop; }
      Object.assign(layer.style, { left: `${fx}px`, top: `${fy}px`, width: `${host.offsetWidth}px`, height: `${host.offsetHeight}px` });
      ox += img.offsetLeft; oy += img.offsetTop;
    } else Object.assign(layer.style, { left: `${img.offsetLeft}px`, top: `${img.offsetTop}px`, width: `${bw}px`, height: `${bh}px`, borderRadius: cs.borderRadius });
    for (const it of items) {
      const w = it.w * sx;
      if (it.kind === 'hat') {
        const h = w * 0.8;
        Object.assign(it.el.style, { left: `${ox + it.x * sx - w / 2}px`, top: `${oy + it.y * sy - h * 0.86}px`, width: `${w}px`, transform: `rotate(${it.tilt || 0}deg)${it.flip ? ' scaleX(-1)' : ''}` });
      } else {
        const h = it.h * sy;
        Object.assign(it.el.style, { left: `${ox + it.x * sx - w / 2}px`, top: `${oy + it.y * sy}px`, width: `${w}px`, height: `${h}px` });
      }
    }
  };
  const ro = new ResizeObserver(place);
  ro.observe(img);
  if (out) ro.observe(host);
  if (!img.complete) img.addEventListener('load', place, { once: true });
  place();
  const undo = () => { ro.disconnect(); mo?.disconnect(); layer.remove(); host.classList.remove('xmas-photo-host'); if (out) box.classList.remove('xmas-photo-host'); };
  undo.layer = layer;
  return undo;
}

/** Every picture on the page that PHOTOS has something for, and every one put in later (the Core team's
 * and the writers' panel: its photo, and the copy that flies into it). */
export function dressPhotos() {
  const undo = new Map();
  const fileOf = (img) => photoName(img.getAttribute('src'));
  const consider = (img) => {
    if (undo.has(img) || !PHOTOS[fileOf(img)] || img.classList.contains('spotlight__flyer')) return;
    // (a copy of a dressed picture's box brings a copy of its overlay, placed for the other's size: gone)
    img.parentElement?.querySelectorAll(':scope > .xmas-photo').forEach((l) => { if (![...undo.values()].some((u) => u.layer === l)) l.remove(); });
    const u = dress(img);
    undo.set(img, u);
  };
  document.querySelectorAll('img').forEach(consider);
  const mo = new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.tagName === 'IMG') consider(n);
      else n.querySelectorAll?.('img').forEach(consider);
    }
    for (const [img, u] of undo) if (!img.isConnected) { u(); undo.delete(img); }
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return () => { mo.disconnect(); undo.forEach((u) => u()); };
}
