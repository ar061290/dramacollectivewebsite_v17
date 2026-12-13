// Christmas (html[data-season="christmas"]: src/season/): a Santa hat for the site's 3D figures, a soft red
// cone bent over at its tip, a white fur brim and a bobble, in real light. The home page's statue wears it
// on her head, turning with her (src/scene/Stage.js), the logo she becomes wears one when it is whole,
// and the publication's thinker wears one too (src/scene/thinker.js, src/scene/writerStatue.js).
import * as THREE from 'three';
import { hasGlasses } from '../season/nyYear.js';

export const isChristmas = () => document.documentElement.dataset.season === 'christmas';
// (the New Year, 26 December to 1 January: party glasses instead of hats, src/scene/partyGlasses.js; the
// tinsel stays, as it is at Christmas)
export const isNewYear = () => document.documentElement.dataset.season === 'newyear';
export const isFestive = () => isChristmas() || isNewYear();
// (the New Year with that year's glasses to wear: src/season/nyYear.js)
export const wearsGlasses = () => isNewYear() && hasGlasses();

/** A hat whose brim is `r` across (radius), standing on y = 0, bent over towards +x. */
export function santaCap(r) {
  const cap = new THREE.Group();
  cap.name = 'SantaCap';
  const red = new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.78, metalness: 0 });
  const fur = new THREE.MeshStandardMaterial({ color: 0xf7f3ec, roughness: 1, metalness: 0 });
  // the body: a cone, its upper part flopped over to one side
  const H = r * 2.3;
  const cone = new THREE.ConeGeometry(r * 0.92, H, 28, 12, true);
  cone.translate(0, H / 2, 0);
  const p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = y / H;
    p.setX(i, p.getX(i) + r * 1.3 * t * t * t);
    p.setY(i, y * (1 - 0.32 * t * t));
  }
  cone.computeVertexNormals();
  const body = new THREE.Mesh(cone, red);
  body.material.side = THREE.DoubleSide;
  // the fur band: slim, a little taller than it is thick (a ring flattened against the hat, not a tyre)
  const brim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.97, r * 0.12, 12, 40), fur);
  brim.rotation.x = Math.PI / 2;
  brim.scale.z = 1.45;
  brim.position.y = r * 0.08;
  const bobble = new THREE.Mesh(new THREE.SphereGeometry(r * 0.26, 16, 12), fur);
  bobble.position.set(r * 1.3, H * 0.68 - r * 0.05, 0);
  for (const m of [body, brim, bobble]) { m.castShadow = true; cap.add(m); }
  cap.userData.dispose = () => { cone.dispose(); brim.geometry.dispose(); bobble.geometry.dispose(); red.dispose(); fur.dispose(); };
  return cap;
}

/**
 * The top of a figure's head, from its vertices: `each(fn)` calls fn with every vertex (a reused vector,
 * in one space); those within `near` of `from`, if given (a head bone), else those in the top `share` of
 * the figure's height. @returns {{ top, centre, radius }} or null
 */
export function headTop(each, { from = null, near = 0, share = 0.06 } = {}) {
  let maxY = -Infinity, minY = Infinity;
  each((v) => { if (v.y > maxY) maxY = v.y; if (v.y < minY) minY = v.y; });
  const cut = maxY - (maxY - minY) * share;
  const pick = from ? (v) => v.distanceToSquared(from) < near * near : (v) => v.y > cut;
  const top = new THREE.Vector3(0, -Infinity, 0);
  let sx = 0, sz = 0, n = 0, lo = Infinity, hi = -Infinity, back = Infinity, front = -Infinity;
  each((v) => {
    if (!pick(v)) return;
    if (v.y > top.y) top.copy(v);
    sx += v.x; sz += v.z; n++;
    lo = Math.min(lo, v.x); hi = Math.max(hi, v.x);
    back = Math.min(back, v.z); front = Math.max(front, v.z);
  });
  if (!n) return null;
  return { top, centre: new THREE.Vector3(sx / n, top.y, sz / n), radius: Math.max(0.01, (hi - lo + front - back) / 4) };
}

/**
 * A hat on a figure's own top (a figure whose highest point is its head: the thinker), a child of its
 * mesh (in the mesh's own space, so it turns with it). @returns {THREE.Group|null}
 */
export function capOnTop(mesh, { share = 0.05, size = 1, rotation = [-0.15, 0.6, -0.2], axis = 0, at = null, near = 0.16 } = {}) {
  const p = mesh.geometry?.attributes?.position;
  if (!p) return null;
  const v = new THREE.Vector3();
  const each = (fn) => { for (let i = 0; i < p.count; i++) fn(v.fromBufferAttribute(p, i)); };
  let found;
  if (at) {
    // (a head known to be about there, the model's own measures say: its top found round that point)
    found = headTop(each, { from: new THREE.Vector3(...at), near });
  } else if (axis > 0) {
    // (a figure with something held up higher than its head, a torch: the highest point near the
    // upright line through the middle of its base, and the head round it)
    let minY = Infinity, maxY = -Infinity;
    each((q) => { minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y); });
    const H = maxY - minY, foot = minY + H * 0.05;
    let bx = 0, bz = 0, n = 0;
    each((q) => { if (q.y < foot) { bx += q.x; bz += q.z; n++; } });
    bx /= n || 1; bz /= n || 1;
    const top = new THREE.Vector3(0, -Infinity, 0), reach = (H * axis) ** 2;
    each((q) => { if ((q.x - bx) ** 2 + (q.z - bz) ** 2 < reach && q.y > top.y) top.copy(q); });
    if (!Number.isFinite(top.y)) return null;
    found = headTop(each, { from: top, near: H * 0.07 });
  } else found = headTop(each, { share });
  if (!found) return null;
  const cap = santaCap(found.radius * size);
  cap.position.set(found.centre.x, found.top.y - found.radius * 0.75, found.centre.z);
  cap.rotation.set(...rotation);
  mesh.add(cap);
  return cap;
}

/**
 * A drift of snow heaped round a figure's base (the thinker's rock), a child of its mesh (in the mesh's own
 * space, so it turns with it): highest against the rock and sloping away to nothing a little beyond it, all
 * round its own outline (how far the base reaches, angle by angle from `foot`, its middle), the top in soft
 * lumps; the inside of it is in the rock. The base is the lowest few percent of the model.
 * @returns {THREE.Mesh|null}
 */
export function snowAtFoot(mesh, foot, { share = 0.04, out = 0.055, tall = 0.04 } = {}) {
  const p = mesh.geometry?.attributes?.position;
  if (!p) return null;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < minY) minY = y; if (y > maxY) maxY = y; }
  const H = maxY - minY, low = minY + H * share, TAU = Math.PI * 2;
  // the base's reach, angle by angle (the farthest of it in each of a ring of sectors, then smoothed)
  const NS = 96, reach = new Array(NS).fill(0);
  let any = false;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) >= low) continue;
    const dx = p.getX(i) - foot.x, dz = p.getZ(i) - foot.z;
    const j = Math.floor((((Math.atan2(dz, dx) % TAU) + TAU) % TAU) / TAU * NS) % NS;
    reach[j] = Math.max(reach[j], Math.hypot(dx, dz));
    any = true;
  }
  if (!any) return null;
  for (let pass = 0; pass < 2; pass++) for (let j = 0; j < NS; j++) if (!reach[j]) reach[j] = Math.max(reach[(j + NS - 1) % NS], reach[(j + 1) % NS]);
  for (let pass = 0; pass < 4; pass++) {
    const was = reach.slice();
    for (let j = 0; j < NS; j++) reach[j] = (was[(j + NS - 1) % NS] + 2 * was[j] + was[(j + 1) % NS]) / 4;
  }
  const T = H * tall, O = H * out, NR = 16, pos = [], col = [], idx = [];
  // (shaded as the snow on the page's strips is: white on top, to their lilac at the foot)
  const top = new THREE.Color(0xffffff), foot2 = new THREE.Color(0xd2c8d8), c = new THREE.Color();
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  for (let i = 0; i <= NR; i++) {
    for (let j = 0; j < NS; j++) {
      const a = (j / NS) * TAU, r = reach[j];
      const edge = r + O * (1 + 0.35 * Math.sin(3 * a + 0.7) + 0.2 * Math.sin(7 * a + 2.1));
      const rho = (i / NR) * edge;
      const lump = 1 + 0.18 * Math.sin(5 * a + 1.3) + 0.08 * Math.sin(11 * a + 0.4);
      // (a rounded shoulder against the rock, then the slope out: a drift's profile; and soft ripples)
      const f = 1 - smooth(r * 0.9, edge, rho);
      const h = T * lump * Math.sqrt(f) * f;
      pos.push(Math.cos(a) * rho, h, Math.sin(a) * rho);
      c.copy(foot2).lerp(top, Math.sqrt(Math.min(1, h / T)));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) {
    const a = i * NS + j, b = i * NS + ((j + 1) % NS), c = a + NS, e = b + NS;
    idx.push(a, b, c, b, e, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const snow = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, emissive: 0x0d0b10 }));
  snow.position.set(foot.x, minY - T * 0.04, foot.z);
  snow.receiveShadow = true;
  mesh.add(snow);
  return snow;
}
