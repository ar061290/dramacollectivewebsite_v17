// Christmas: tinsel in three.js (the coming-soon pages' marquee board, src/scene/curtain/CurtainStage.js):
// a rope of short metallic strands along a curve, fluffed out every way from its middle, each strand
// catching the light in its turn (a glint that runs along it now and then). One draw of lines a rope.
import * as THREE from 'three';

const PALETTES = {
  gold: [[1.0, 0.8, 0.34], [0.86, 0.6, 0.16], [1.0, 0.92, 0.6], [0.66, 0.44, 0.1]],
  red: [[0.86, 0.1, 0.14], [0.6, 0.04, 0.08], [1.0, 0.3, 0.28], [0.95, 0.78, 0.4]],
  silver: [[0.86, 0.88, 0.92], [0.62, 0.65, 0.72], [1.0, 1.0, 1.0], [0.75, 0.78, 0.86]],
};

const VERT = /* glsl */ `
attribute vec3 tcol;
attribute float phase;
uniform float uTime;
varying vec3 vCol;
varying float vGlint;
void main() {
  vCol = tcol;
  vGlint = pow(0.5 + 0.5 * sin(uTime * 1.6 + phase), 14.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
varying vec3 vCol;
varying float vGlint;
void main() { gl_FragColor = vec4(vCol * (0.85 + vGlint * 1.5), 1.0); }`;

/**
 * @param {THREE.Curve<THREE.Vector3>} curve  the rope's middle
 * @param {object} o
 * @param {{ value: number }} o.time  the uniform the scene's clock moves (shared, not copied)
 * @param {number} o.len   a strand's longest (world units)
 * @param {number} o.step  how far apart along the rope the strands spring (world units)
 * @param {number} [o.per]  strands at each step
 * @param {'gold'|'red'|'silver'} [o.palette]
 * @returns {THREE.LineSegments}
 */
export function tinselRope(curve, { time, len, step, per = 4, palette = 'gold' }) {
  const pal = PALETTES[palette] ?? PALETTES.gold;
  const n = Math.max(2, Math.round(curve.getLength() / step));
  const count = n * per;
  const pos = new Float32Array(count * 6), col = new Float32Array(count * 6), ph = new Float32Array(count * 2);
  const p = new THREE.Vector3(), d = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < n; i++) {
    curve.getPointAt(i / (n - 1), p);
    for (let j = 0; j < per; j++, k++) {
      // (every way out from the rope, a little more down than up, and flatter front to back)
      d.set(Math.random() * 2 - 1, Math.random() * 2 - 1.25, (Math.random() * 2 - 1) * 0.5).normalize();
      const l = len * (0.45 + Math.random() * 0.55);
      const c = pal[(Math.random() * pal.length) | 0];
      pos.set([p.x + d.x * l * 0.12, p.y + d.y * l * 0.12, p.z + d.z * l * 0.12, p.x + d.x * l, p.y + d.y * l, p.z + d.z * l], k * 6);
      // (darker at the root, as the strands hide one another there)
      col.set([c[0] * 0.55, c[1] * 0.55, c[2] * 0.55, c[0], c[1], c[2]], k * 6);
      ph[k * 2] = ph[k * 2 + 1] = Math.random() * 40;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('tcol', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: time } });
  const rope = new THREE.LineSegments(geo, mat);
  rope.frustumCulled = false;
  return rope;
}

/**
 * Tinsel draped over a board in three.js (the coming-soon pages' marquee board): ropes that hang and
 * swing (the physics of src/season/tinsel.js, worked in the board's own plane, `S` of its units a
 * world unit, y down), drawn as strands, taken hold of and pulled, brushed by a passing hand, swinging
 * as the board swings. Gold over its top, the ends down its sides; red under its foot.
 * @param {THREE.Object3D} parent  the board's group (its pivot the board's top edge)
 * @param {object} o  fw, fh: the board's size; by: its middle's height in the group; time: the clock uniform
 * @returns {{ step: (k: number, swing: {a: number, v: number}) => boolean, grab: (x: number, y: number) => object|null, brush: (x: number, y: number, vx: number, vy: number) => void, dispose: () => void }}
 */
export function tinselBoard(parent, { fw, fh, by, time, lite, tinselWorld, scallops, gold, red }) {
  const S = 220, z0 = 0.085;
  const P = (wx, wy) => [wx * S, -wy * S];
  const top = by + fh / 2, bot = by - fh / 2, x = fw / 2;
  const opts = { density: lite ? 0.7 : 1.3, len: [8, 19], link: 22 };
  const worlds = [
    // gold in four shallow swags along the top (dipping a little over the frame, not over the letters),
    // its ends down the sides; red in three under the foot
    tinselWorld({
      swags: scallops(...P(-x - 0.02, top + 0.004), ...P(x + 0.02, top + 0.004), 4, fh * S * 0.07),
      ends: [[...P(-x - 0.02, top), fh * 0.55 * S], [...P(x + 0.02, top), fh * 0.42 * S]],
    }, { ...opts, colours: gold }),
    tinselWorld({ swags: scallops(...P(-x * 0.97, bot - 0.01), ...P(x * 0.97, bot - 0.01), 3, fh * S * 0.09) }, { ...opts, colours: red }),
  ];
  const strands = worlds.flatMap((w) => w.strands.map((s) => ({ s, cols: w.colours })));
  const count = strands.length;
  const pos = new Float32Array(count * 6), col = new Float32Array(count * 6), ph = new Float32Array(count * 2);
  const c = new THREE.Color();
  strands.forEach(({ s, cols }, i) => {
    c.set(cols[s.c]);
    col.set([c.r * 0.55, c.g * 0.55, c.b * 0.55, c.r, c.g, c.b], i * 6);
    ph[i * 2] = ph[i * 2 + 1] = s.ph;
  });
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('tcol', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: time } });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.frustumCulled = false;
  parent.add(mesh);
  const place = () => {
    strands.forEach(({ s }, i) => {
      const rx = s.a.x + (s.b.x - s.a.x) * s.t, ry = s.a.y + (s.b.y - s.a.y) * s.t;
      const zz = z0 + s.z * 0.012;
      pos.set([rx / S, -ry / S, zz, (rx + s.dx) / S, -(ry + s.dy) / S, zz + s.z * 0.03], i * 6);
    });
    posAttr.needsUpdate = true;
  };
  place();
  let held = 0;
  return {
    // (a step of the ropes, the board's swing pulling them aside; true while any moves)
    step(k, swing) {
      let moving = held > 0;
      for (const w of worlds) {
        w.world.gravity.x = -Math.sin(swing.a) * 0.38 - swing.v * 0.05;
        w.world.step(k);
        moving ||= w.world.moving(0.05);
      }
      if (moving || Math.abs(swing.v) > 1e-4) place();
      return moving;
    },
    // (x, y in the board's group: world units, y up)
    grab(x, y) {
      for (const w of worlds) {
        const h = w.hit(x * S, -y * S, 30);
        if (h) {
          return {
            down() { held++; h.down(); },
            move(nx, ny) { h.move(nx * S, -ny * S); },
            up() { held = Math.max(0, held - 1); h.up(); },
          };
        }
      }
      return null;
    },
    brush(x, y, vx, vy) { for (const w of worlds) w.brush(x * S, -y * S, vx * S, -vy * S, 34); },
    dispose() { parent.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
