// A small Verlet physics for the season's toys (src/season/): points that carry their own speed (where
// they are and where they were), sticks that hold two of them a length apart, and pins. Strings of
// lights and baubles are chains of points; a present is four corner points held square by six sticks
// (its sides and diagonals), so it tumbles and comes to rest on a corner or a face as a box would.
// No dependency, a few hundred operations a frame. Lengths in CSS pixels, time in 60ths of a second.

export class World {
  constructor({ gravity = 0.32, damping = 0.992, iterations = 5 } = {}) {
    this.points = [];
    this.sticks = [];
    this.bodies = [];
    this.gravity = { x: 0, y: gravity };
    this.damping = damping;
    this.iterations = iterations;
    // floor(x) -> the y below which nothing may go there (a flat floor, or a pile of snow's surface)
    this.floor = null;
    this.walls = null; // { left, right }
    this.friction = 0.82; // the share of a point's sideways speed kept while it touches the floor
  }

  point(x, y, { pinned = false, mass = 1 } = {}) {
    const p = { x, y, px: x, py: y, pinned, mass, onFloor: false };
    this.points.push(p);
    return p;
  }

  stick(a, b, length = Math.hypot(b.x - a.x, b.y - a.y), stiffness = 1) {
    const s = { a, b, length, stiffness };
    this.sticks.push(s);
    return s;
  }

  /** A box (a present): its corners, held by its sides and diagonals. */
  box(cx, cy, w, h, angle = 0, extra = {}) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const at = (dx, dy) => this.point(cx + dx * c - dy * s, cy + dx * s + dy * c);
    const corners = [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)];
    for (let i = 0; i < 4; i++) this.stick(corners[i], corners[(i + 1) % 4]);
    this.stick(corners[0], corners[2]);
    this.stick(corners[1], corners[3]);
    const body = { corners, w, h, ...extra };
    this.bodies.push(body);
    return body;
  }

  /** A body taken out of the world, its corners and its sticks with it. */
  remove(body) {
    const gone = new Set(body.corners);
    this.points = this.points.filter((p) => !gone.has(p));
    this.sticks = this.sticks.filter((s) => !gone.has(s.a) && !gone.has(s.b));
    this.bodies = this.bodies.filter((b) => b !== body);
  }

  /** A body's middle and its angle (from its top edge). */
  static pose(body) {
    const [a, b, c, d] = body.corners;
    return {
      x: (a.x + b.x + c.x + d.x) / 4,
      y: (a.y + b.y + c.y + d.y) / 4,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }

  /** A step: `k` 60ths of a second (at most 2, so a long pause is not a leap). */
  step(k = 1) {
    k = Math.min(2, Math.max(0.2, k));
    const gx = this.gravity.x * k * k, gy = this.gravity.y * k * k;
    for (const p of this.points) {
      if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
      let vx = (p.x - p.px) * this.damping, vy = (p.y - p.py) * this.damping;
      if (p.onFloor) vx *= this.friction;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + gx;
      p.y += vy + gy;
    }
    for (let it = 0; it < this.iterations; it++) {
      for (const s of this.sticks) {
        const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const diff = ((d - s.length) / d) * s.stiffness;
        const wa = s.a.pinned ? 0 : 1, wb = s.b.pinned ? 0 : 1;
        const sum = wa + wb;
        if (!sum) continue;
        const ox = dx * diff, oy = dy * diff;
        s.a.x += (ox * wa) / sum;
        s.a.y += (oy * wa) / sum;
        s.b.x -= (ox * wb) / sum;
        s.b.y -= (oy * wb) / sum;
      }
      this._collide();
    }
  }

  _collide() {
    const { floor, walls } = this;
    for (const p of this.points) {
      p.onFloor = false;
      if (p.pinned) continue;
      if (floor) {
        const f = floor(p.x);
        if (p.y > f) { p.y = f; p.onFloor = true; }
      }
      if (walls) {
        if (p.x < walls.left) p.x = walls.left;
        else if (p.x > walls.right) p.x = walls.right;
      }
    }
    // bodies against one another: a corner of one found inside the other is pushed back out through
    // the nearest side, the other box pushed the other way (boxes stack and lean on one another)
    const B = this.bodies;
    for (let i = 0; i < B.length; i++) {
      for (let j = 0; j < B.length; j++) {
        if (i !== j) this._cornersOut(B[i], B[j]);
      }
    }
  }

  /** Push `a`'s corners out of box `b`. */
  _cornersOut(a, b) {
    const { x: cx, y: cy, angle } = World.pose(b);
    const c = Math.cos(angle), s = Math.sin(angle), hw = b.w / 2, hh = b.h / 2;
    // (a quick look first: too far apart to touch)
    const pa = World.pose(a);
    const reach = (Math.hypot(a.w, a.h) + Math.hypot(b.w, b.h)) / 2;
    if ((pa.x - cx) ** 2 + (pa.y - cy) ** 2 > reach * reach) return;
    const heldA = a.corners.some((p) => p.pinned), heldB = b.corners.some((p) => p.pinned);
    for (const p of a.corners) {
      const dx = p.x - cx, dy = p.y - cy;
      const lx = dx * c + dy * s, ly = -dx * s + dy * c;
      const ox = hw - Math.abs(lx), oy = hh - Math.abs(ly);
      if (ox <= 0 || oy <= 0) continue;
      // out through the nearer side, in the world's frame
      let nx, ny, depth;
      if (ox < oy) { depth = ox; nx = Math.sign(lx) * c; ny = Math.sign(lx) * s; }
      else { depth = oy; nx = -Math.sign(ly) * s; ny = Math.sign(ly) * c; }
      const wa = p.pinned ? 0 : heldB ? 1 : 0.5, wb = heldB ? 0 : heldA || p.pinned ? 1 : 0.5;
      p.x += nx * depth * wa;
      p.y += ny * depth * wa;
      if (wb) for (const q of b.corners) if (!q.pinned) { q.x -= (nx * depth * wb) / 2; q.y -= (ny * depth * wb) / 2; }
      // (resting on it, it holds: no sliding off a level top)
      if (ny < -0.7 && !p.pinned) p.px += (p.x - p.px) * 0.3;
    }
  }

  /** The point nearest (x, y) within `r`, or null. */
  nearest(x, y, r, among = this.points) {
    let best = null, bd = r * r;
    for (const p of among) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  /** The body whose box holds (x, y), or null (the topmost: the last made). */
  bodyAt(x, y, pad = 0) {
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i], { x: cx, y: cy, angle } = World.pose(b);
      const c = Math.cos(-angle), s = Math.sin(-angle);
      const lx = (x - cx) * c - (y - cy) * s, ly = (x - cx) * s + (y - cy) * c;
      if (Math.abs(lx) <= b.w / 2 + pad && Math.abs(ly) <= b.h / 2 + pad) return b;
    }
    return null;
  }

  /** Does anything still move? (to let the frame loop rest) */
  moving(eps = 0.02) {
    for (const p of this.points) if (!p.pinned && (Math.abs(p.x - p.px) > eps || Math.abs(p.y - p.py) > eps)) return true;
    return false;
  }
}

/** A string between two pinned ends, `n` links, hanging a little slack (`sag` of its span). */
export function rope(world, x0, y0, x1, y1, n, sag = 0.12) {
  const pts = [];
  const span = Math.hypot(x1 - x0, y1 - y0);
  const link = (span * (1 + sag)) / n;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(world.point(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * span * sag * 0.5, { pinned: i === 0 || i === n }));
  }
  for (let i = 0; i < n; i++) world.stick(pts[i], pts[i + 1], link, 1);
  return pts;
}

/**
 * The phone's tilt as a sideways pull (and, if wanted, a forward one): listens to the device's
 * orientation and calls back with -1..1 for left-right (gamma) and front-back (beta), smoothed. iOS
 * asks for leave on a first touch (DeviceOrientationEvent.requestPermission). @returns {() => void}
 */
export function onTilt(cb) {
  if (typeof window.DeviceOrientationEvent === 'undefined') return () => {};
  let sx = 0, sy = 0;
  const handler = (e) => {
    if (e.gamma == null) return;
    // the screen's own turn: in landscape, left-right is the device's beta
    const turn = (screen.orientation?.angle ?? window.orientation ?? 0) | 0;
    let x = e.gamma / 45, y = (e.beta - 40) / 45;
    if (turn === 90) { x = e.beta / 45; y = -e.gamma / 45; } else if (turn === -90 || turn === 270) { x = -e.beta / 45; y = e.gamma / 45; }
    sx += (Math.max(-1, Math.min(1, x)) - sx) * 0.25;
    sy += (Math.max(-1, Math.min(1, y)) - sy) * 0.25;
    cb(sx, sy);
  };
  const start = () => window.addEventListener('deviceorientation', handler);
  const ask = DeviceOrientationEvent.requestPermission;
  let asked = false;
  const onTouch = () => {
    if (asked) return;
    asked = true;
    ask.call(DeviceOrientationEvent).then((r) => { if (r === 'granted') start(); }).catch(() => {});
  };
  if (typeof ask === 'function') window.addEventListener('touchend', onTouch, { once: true, passive: true });
  else start();
  return () => {
    window.removeEventListener('deviceorientation', handler);
    window.removeEventListener('touchend', onTouch);
  };
}
