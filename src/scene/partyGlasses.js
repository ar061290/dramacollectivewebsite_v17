// The New Year (html[data-season="newyear"], 26 December to 1 January): party glasses for the site's 3D
// faces, in place of the Christmas hats (the owner's calls, 13 Dec 2026). They are the owner's own photographs
// of them ("like it is in the pic I sent, don't draw your own"): the front cut out of the photo
// (tools/season/cut-glasses.py: assets/season/glasses-2027.webp, two lenses, "20" and "27"; and
// glasses-2027-three.webp, three, "2", "0" and "27", the logo's, src/scene/Stage.js), the shape of the 3D
// front its outline, and its face that picture, frame, rivets, lenses and hand-written figures as they are;
// its edges and the arms in the same black. Each is laid on a face from where its eyes are, found by eye on
// the model once and kept in the code that wears them (src/scene/masks.js, thinker.js, writerStatue.js), the
// face's own slope found here from its stone.
import * as THREE from 'three';
import TWO from '../../assets/season/glasses-2027.json';
import THREE_LENS from '../../assets/season/glasses-2027-three.json';
import { glassesPicture } from './glassesPictures.js';

// (every year's pair has 2027's outline and lenses: src/scene/glassesPictures.js; the picture is the year's)
const PICTURES = {
  2: { data: TWO, url: glassesPicture(2) },
  3: { data: THREE_LENS, url: glassesPicture(3) },
};
const RIM_DEPTH = 0.075; // the front's thickness (in eye distances)

// (each picture loaded once, for every pair on the page)
const textures = {};
function pictureOf(n) {
  if (!textures[n]) {
    const t = new THREE.TextureLoader().load(PICTURES[n].url, () => { for (const f of t.userData.waiting) f(); t.userData.waiting = []; });
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.userData.waiting = [];
    textures[n] = t;
  }
  return textures[n];
}

/**
 * The glasses: two lenses (their middles 1 apart) or three (each 1 from the next), the middle of them at the
 * origin, looking along +z, upright; arms back along -z, `temples` long (0: none). `onReady` is called once
 * the picture is in (a scene that draws only when something moves draws again then).
 * @param {{ lenses?: 2 | 3, temples?: number, onReady?: () => void }} [o]
 * @returns {THREE.Group}  with userData.dispose(), and userData.width (the front's, in the same units)
 */
export function partyGlasses({ lenses = 2, temples = 1.4, onReady } = {}) {
  const group = new THREE.Group();
  group.name = 'PartyGlasses';
  const { data } = PICTURES[lenses];
  const L = data.lenses, first = L[0], last = L[L.length - 1];
  // the picture's pixels to the glasses' units: the middle of the lenses at 0, y up
  const ox = (first[0] + last[0]) / 2, oy = (first[1] + last[1]) / 2;
  const k = (L.length - 1) / Math.hypot(last[0] - first[0], last[1] - first[1]);
  const shape = new THREE.Shape(data.outline.map(([x, y]) => new THREE.Vector2((x - ox) * k, -(y - oy) * k)));
  // the face (front and back) shows the picture where it lay in the photo; the edges, black
  const uv = {
    generateTopUV: (g, v, a, b, c) => [a, b, c].map((i) => new THREE.Vector2((v[i * 3] / k + ox) / data.w, 1 - (-v[i * 3 + 1] / k + oy) / data.h)),
    generateSideWallUV: () => [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()],
  };
  const geo = new THREE.ExtrudeGeometry(shape, { depth: RIM_DEPTH, bevelEnabled: false, curveSegments: 1, UVGenerator: uv });
  geo.translate(0, 0, -RIM_DEPTH);
  const tex = pictureOf(lenses);
  if (onReady) { if (tex.image) onReady(); else tex.userData.waiting.push(onReady); }
  // (matte, the photo's own shine being in it, so no light in a scene greys its black; and lit a little of
  // its own, so the figures read in the dimmest light)
  const face = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0x262626, roughness: 1, metalness: 0, alphaTest: 0.5 });
  const black = new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.3, metalness: 0 });
  const front = new THREE.Mesh(geo, [face, black]);
  group.add(front);
  const disposables = [geo, face, black];
  // the arms: from the outer corners, at the rivets' height, back
  let minX = Infinity, maxX = -Infinity;
  for (const p of shape.getPoints()) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); }
  group.userData.width = maxX - minX;
  if (temples > 0) {
    const armGeo = new THREE.BoxGeometry(0.06, 0.11, temples);
    armGeo.translate(0, 0, -temples / 2);
    disposables.push(armGeo);
    for (const x of [minX + 0.04, maxX - 0.04]) {
      const arm = new THREE.Mesh(armGeo, black);
      arm.position.set(x, 0.24, -RIM_DEPTH);
      arm.rotation.y = Math.sign(x) * 0.05; // (a touch inward, to the ears)
      group.add(arm);
    }
  }
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  group.userData.dispose = () => disposables.forEach((d) => d.dispose());
  return group;
}

/**
 * Glasses laid on a face: `each(fn)` calls fn with each of the stone's points (a reused vector, in the
 * space the glasses are to be put in); the eyes are given across and up the face (u, v) as seen from in
 * front, along `forward`, with `up` the face's rough up (u then runs to the right: up × forward). The
 * face's slope there is found from the stone in front (the front-most of it, over a small grid round the
 * eyes), and the glasses set square to it, just clear of it.
 * @returns {THREE.Group|null}  added to `parent`
 */
export function glassesOnFace(parent, each, { left, right, forward = [0, 0, 1], up = [0, 1, 0], size = 1, gap = 0.08, lift = 0, temples = 1.4, onReady }) {
  const F = new THREE.Vector3(...forward).normalize(), U = new THREE.Vector3(...up).normalize();
  const R = new THREE.Vector3().crossVectors(U, F).normalize();
  U.crossVectors(F, R);
  const du = right[0] - left[0], dv = right[1] - left[1], d = Math.hypot(du, dv);
  if (!d) return null;
  const mu = (left[0] + right[0]) / 2, mv = (left[1] + right[1]) / 2 + lift * d;
  const ax = du / d, ay = dv / d; // along the eyes, in (u, v)
  // the grid: along the eyes s (± 0.8 d), across t (± 0.36 d); the front-most of the stone in each cell
  const cell = 0.08 * d, ns = 21, nt = 9;
  const best = new Float32Array(ns * nt).fill(-Infinity);
  each((p) => {
    const u = p.dot(R) - mu, v = p.dot(U) - mv;
    const s = u * ax + v * ay, t = -u * ay + v * ax;
    const i = Math.round(s / cell + (ns - 1) / 2), j = Math.round(t / cell + (nt - 1) / 2);
    if (i < 0 || j < 0 || i >= ns || j >= nt) return;
    const w = p.dot(F), k = j * ns + i;
    if (w > best[k]) best[k] = w;
  });
  const cells = [];
  for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
    const w = best[j * ns + i];
    if (w > -Infinity) cells.push([(i - (ns - 1) / 2) * cell, (j - (nt - 1) / 2) * cell, w]);
  }
  if (cells.length < 6) return null;
  // (an eye's hole sees through to whatever is behind: the cells far behind the rest are left out)
  const ws = cells.map((c) => c[2]).sort((a, b) => a - b), mid = ws[Math.floor(ws.length * 0.6)];
  const face = cells.filter((c) => c[2] > mid - 0.35 * d);
  // the face's plane there, w = a s + b t + c, by least squares
  let S = 0, T = 0, W = 0, SS = 0, TT = 0, ST = 0, SW = 0, TW = 0;
  for (const [s, t, w] of face) { S += s; T += t; W += w; SS += s * s; TT += t * t; ST += s * t; SW += s * w; TW += t * w; }
  const N = face.length;
  const m = new THREE.Matrix3().set(SS, ST, S, ST, TT, T, S, T, N);
  const sol = new THREE.Vector3(SW, TW, W).applyMatrix3(m.clone().invert());
  let [a, b, c] = sol.toArray();
  if (!Number.isFinite(a + b + c)) { a = 0; b = 0; c = mid; }
  // (a steep slope is a face turned well away: kept to a believable lean)
  a = THREE.MathUtils.clamp(a, -1.2, 1.2); b = THREE.MathUtils.clamp(b, -1.2, 1.2);
  // the axes, in (s, t, w), then in the parent's space
  const sx = new THREE.Vector3(1, 0, a).normalize();
  const nz = new THREE.Vector3(-a, -b, 1).normalize();
  const ty = new THREE.Vector3().crossVectors(nz, sx).normalize();
  sx.crossVectors(ty, nz);
  const toSpace = (v) => {
    // (s, t) → (u, v) → the parent's space
    const u = v.x * ax - v.y * ay, vv = v.x * ay + v.y * ax;
    return new THREE.Vector3().addScaledVector(R, u).addScaledVector(U, vv).addScaledVector(F, v.z);
  };
  const X = toSpace(sx).normalize(), Z = toSpace(nz).normalize(), Y = new THREE.Vector3().crossVectors(Z, X).normalize();
  // clear of the stone over the lenses (the bridge rests on the nose): the front-most of it above the plane
  let clear = 0;
  for (const [s, t, w] of face) {
    if (Math.abs(s) > 0.75 * d) continue;
    clear = Math.max(clear, (w - (a * s + b * t + c)) * nz.z);
  }
  const k = d * size;
  const glasses = partyGlasses({ temples, onReady });
  glasses.scale.setScalar(k);
  glasses.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const at = toSpace(new THREE.Vector3(0, 0, c)).add(new THREE.Vector3().addScaledVector(R, mu).addScaledVector(U, mv));
  glasses.position.copy(at).addScaledVector(Z, clear + gap * k + RIM_DEPTH * k);
  parent.add(glasses);
  return glasses;
}

/** A mesh's own points, for glassesOnFace. */
export const pointsOf = (mesh) => {
  const p = mesh.geometry.attributes.position, v = new THREE.Vector3();
  return (fn) => { for (let i = 0; i < p.count; i++) fn(v.fromBufferAttribute(p, i)); };
};

/** Glasses and all they hold, taken off. */
export function takeOff(glasses) {
  if (!glasses) return;
  glasses.removeFromParent();
  glasses.userData.dispose?.();
}
