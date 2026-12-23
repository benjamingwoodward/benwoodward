// Loose things to knock over: parcels, crates, cones, barrels, snowballs. They tumble, come to rest, and when nobody looks they quietly go back home.
//
// Every thing is a small rigid body. It touches the ground with a handful of points (the corners of a box, the rims of a barrel). A thing that
// lies still sleeps and costs nothing until something hits it.
import { outline } from './solids.js';

/**
 * size: width, height and depth in meters. mass in kg, the car weighs CAR_MASS. rims: circles as [height, radius], for round things. ball: a radius.
 * middle: height of the center of gravity. The origin of every thing is the middle of its underside, like in the models.
 */
export const KINDS = {
  parcel: { size: [.50, .36, .42], mass: 7, bounce: .25 },
  crate: { size: [.80, .80, .80], mass: 26, bounce: .18 },
  barrel: { size: [.60, .80, .60], mass: 38, bounce: .22, rims: [[0, .25], [.4, .30], [.8, .25]] },
  cone: { size: [.36, .54, .36], mass: 3, bounce: .35, rims: [[0, .18], [.54, .03]], middle: .16 },
  snowball: { size: [.60, .60, .60], mass: 9, bounce: .10, ball: .30 },
};

const CAR_MASS = 2400, GRAVITY = 13, FRICTION = .55;
const TIDY = 14;                                       // seconds a thing lies around before it may go home
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/** solids, floor: from makeSolids and makeFloor. emit(event, ...facts) tells others when the car hits something. */
export function makeProps({ solids, floor, emit }) {
  const list = [];
  let seed = 7, seen = null;
  const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };                // the same tumble every time, on every screen

  /** Puts a thing down. on: another thing to stand on. size scales it. Returns it: { kind, x, y, z, q (quaternion), size, asleep, ... }. */
  function add(kind, x, z, { yaw = 0, on, y = on ? on.y + on.high : floor.height(x, z, Infinity), size = 1 } = {}) {
    const shape = KINDS[kind];
    if (!shape) return null;
    const [w, h, d] = shape.size.map(v => v * size), middle = (shape.middle ?? shape.size[1] / 2) * size, points = [], rims = [];
    if (shape.rims) {
      for (const [height, radius] of shape.rims) {
        rims.push([(height * size) - middle, radius * size]);
        for (let i = 0; i < 6; i++) points.push([Math.cos(i * Math.PI / 3) * radius * size, height * size - middle, Math.sin(i * Math.PI / 3) * radius * size]);
      }
    } else if (!shape.ball) for (const a of [-1, 1]) for (const b of [0, 1]) for (const c of [-1, 1]) points.push([a * w / 2, b * h - middle, c * d / 2]);
    const prop = {
      kind, size, x, y, z, q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], asleep: true, high: h,       // what the picture needs
      mass: shape.mass * size ** 3, bounce: shape.bounce, half: [w / 2, h / 2, d / 2], middle, points, rims, ball: (shape.ball ?? 0) * size,
      reach: Math.hypot(w, h, d) / 2 + Math.abs(h / 2 - middle), inertia: (w * w + h * h + d * d) / 18,  // the same in every direction: close enough, and never unstable
      cx: x, cy: y + middle, cz: z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, turn: new Float64Array(9), still: 0, away: 0, quiet: 0,
    };
    prop.home = { x, y, z, q: [...prop.q] };
    orient(prop);
    list.push(prop);
    return prop;
  }

  /** The turn as three columns: where the thing's own x, y and z point. */
  function orient(p) {
    const [x, y, z, w] = p.q, t = p.turn;
    t[0] = 1 - 2 * (y * y + z * z); t[1] = 2 * (x * y + z * w); t[2] = 2 * (x * z - y * w);
    t[3] = 2 * (x * y - z * w); t[4] = 1 - 2 * (x * x + z * z); t[5] = 2 * (y * z + x * w);
    t[6] = 2 * (x * z + y * w); t[7] = 2 * (y * z - x * w); t[8] = 1 - 2 * (x * x + y * y);
    p.x = p.cx - t[3] * p.middle; p.y = p.cy - t[4] * p.middle; p.z = p.cz - t[5] * p.middle;
  }

  /** Pushes a thing at the point (rx, ry, rz) from its center, along the direction n. push is a change of speed. */
  function strike(p, rx, ry, rz, nx, ny, nz, push) {
    p.vx += nx * push; p.vy += ny * push; p.vz += nz * push;
    p.wx += (ry * nz - rz * ny) * push / p.inertia; p.wy += (rz * nx - rx * nz) * push / p.inertia; p.wz += (rx * ny - ry * nx) * push / p.inertia;
  }

  /** How much harder it is to move a point than the center. */
  const weightAt = (p, rx, ry, rz, nx, ny, nz) => 1 + ((ry * nz - rz * ny) ** 2 + (rz * nx - rx * nz) ** 2 + (rx * ny - ry * nx) ** 2) / p.inertia;

  /** Speed of the point (rx, ry, rz) along n. */
  const speedAt = (p, rx, ry, rz, nx, ny, nz) =>
    (p.vx + p.wy * rz - p.wz * ry) * nx + (p.vy + p.wz * rx - p.wx * rz) * ny + (p.vz + p.wx * ry - p.wy * rx) * nz;

  /** A point of the thing touches something that does not move: it bounces a little and rubs. */
  function rub(p, rx, ry, rz, nx, ny, nz) {
    const into = speedAt(p, rx, ry, rz, nx, ny, nz);
    if (into >= 0) return;
    const push = -into * (into < -1 ? 1 + p.bounce : 1) / weightAt(p, rx, ry, rz, nx, ny, nz);
    strike(p, rx, ry, rz, nx, ny, nz, push);
    let tx = p.vx + p.wy * rz - p.wz * ry, ty = p.vy + p.wz * rx - p.wx * rz, tz = p.vz + p.wx * ry - p.wy * rx;
    const along = tx * nx + ty * ny + tz * nz;
    tx -= along * nx; ty -= along * ny; tz -= along * nz;
    const slide = Math.hypot(tx, ty, tz);
    if (slide < 1e-5) return;
    tx /= -slide; ty /= -slide; tz /= -slide;
    strike(p, rx, ry, rz, tx, ty, tz, Math.min(slide / weightAt(p, rx, ry, rz, tx, ty, tz), push * FRICTION));
  }

  /** Calls visit(rx, ry, rz) for every point that could touch the ground, seen from the center. */
  function eachPoint(p, visit) {
    const t = p.turn;
    if (p.ball) return visit(0, -p.ball, 0);
    for (const [x, y, z] of p.points) visit(t[0] * x + t[3] * y + t[6] * z, t[1] * x + t[4] * y + t[7] * z, t[2] * x + t[5] * y + t[8] * z);
    for (const [height, radius] of p.rims) {           // the lowest point of a tilted rim, so that barrels roll smoothly
      const level = Math.hypot(t[3], t[5]);
      if (level < .05) continue;
      const k = radius * t[4] / level;
      visit(t[3] * height + t[3] * k, t[4] * height - radius * level, t[5] * height + t[5] * k);
    }
  }

  function wake(p) { p.asleep = false; p.still = 0; p.away = 0; }

  /** How far the thing reaches from its center in the level direction (nx, nz). */
  function reachTo(p, nx, nz) {
    if (p.ball) return p.ball;
    const t = p.turn, [w, h, d] = p.half;
    return Math.abs(t[0] * nx + t[2] * nz) * w + Math.abs(t[3] * nx + t[5] * nz) * h + Math.abs(t[6] * nx + t[8] * nz) * d;
  }

  const way = {};

  /** The car runs into a thing. */
  function hitByCar(p, car, slowDown) {
    outline(car, p.cx, p.cz, way);
    const { nx, nz } = way, reach = reachTo(p, nx, nz), deep = car.round + reach - way.gap;
    if (deep <= 0 || p.cy - p.half[1] > car.y + 1.7 || p.cy + p.half[1] < car.y + .1) return;
    const free = Math.min(deep, way.gap < 0 ? .03 : .12);                                                 // things on the hood slide off, they do not jump
    p.cx += nx * free; p.cz += nz * free;
    const rx = -nx * reach, rz = -nz * reach, ry = clamp(car.y + .62 - p.cy, -p.half[1] * .8, p.half[1] * .35);
    const ox = p.cx + rx - car.x, oz = p.cz + rz - car.z, closing = (car.vx + car.turn * oz) * nx + (car.vz - car.turn * ox) * nz - (p.vx * nx + p.vz * nz);
    if (p.asleep && closing < .05) return;
    if (p.asleep) wake(p);
    if (closing <= 0) return;
    const share = CAR_MASS / (CAR_MASS + p.mass), push = closing * share * (closing > 1 ? 1.3 : 1.02) / Math.min(weightAt(p, rx, ry, rz, nx, 0, nz), 1.6);
    strike(p, rx, ry, rz, nx, 0, nz, push);
    if (closing > 1.2) {                               // a hard hit also throws it up a bit, each time a little differently
      p.vy += Math.min(closing * (.16 + .14 * chance()), 3.4);
      p.wx += (chance() - .5) * closing * .7; p.wy += (chance() - .5) * closing * .9; p.wz += (chance() - .5) * closing * .7;
    }
    slowDown(1 - Math.min((1 - share) * 1.3, .1));
    if (closing > .7 && p.quiet <= 0) { p.quiet = .15; emit('prop', p, closing); }
  }

  /** Is the point inside the thing? Then `way` holds the shortest way out and how far it is. */
  function inside(p, x, y, z) {
    const dx = x - p.cx, dy = y - p.cy, dz = z - p.cz, t = p.turn;
    if (p.ball) {
      const l = Math.hypot(dx, dy, dz) || 1e-6;
      way.deep = p.ball - l; way.nx = dx / l; way.ny = dy / l; way.nz = dz / l;
      return way.deep > 0;
    }
    const a = dx * t[0] + dy * t[1] + dz * t[2], b = dx * t[3] + dy * t[4] + dz * t[5] - (p.half[1] - p.middle), c = dx * t[6] + dy * t[7] + dz * t[8];
    const u = p.half[0] - Math.abs(a), v = p.half[1] - Math.abs(b), w = p.half[2] - Math.abs(c);
    if (u <= 0 || v <= 0 || w <= 0) return false;
    const i = v <= u && v <= w ? 3 : u <= w ? 0 : 6, sign = Math.sign(i === 3 ? b : i === 0 ? a : c) || 1;
    way.deep = Math.min(u, v, w); way.nx = t[i] * sign; way.ny = t[i + 1] * sign; way.nz = t[i + 2] * sign;
    return true;
  }

  /** Points of `a` that are inside `b` push the two apart. */
  function between(a, b) {
    const part = b.mass / (a.mass + b.mass);
    let deepest = 0, mx = 0, my = 0, mz = 0;
    const meet = (rx, ry, rz) => {
      if (!inside(b, a.cx + rx, a.cy + ry, a.cz + rz)) return;
      const { nx, ny, nz, deep } = way, sx = a.cx + rx - b.cx, sy = a.cy + ry - b.cy, sz = a.cz + rz - b.cz;
      if (deep > deepest) { deepest = deep; mx = nx; my = ny; mz = nz; }
      const into = speedAt(a, rx, ry, rz, nx, ny, nz) - speedAt(b, sx, sy, sz, nx, ny, nz);
      if (into >= 0) return;
      if (b.asleep && into < -.35) wake(b);
      const other = b.asleep ? 0 : 1, push = -into * (into < -1 ? 1.15 : 1) / (weightAt(a, rx, ry, rz, nx, ny, nz) * (other ? part : 1) + weightAt(b, sx, sy, sz, nx, ny, nz) * other * (1 - part));
      strike(a, rx, ry, rz, nx, ny, nz, push * (other ? part : 1));
      if (other) strike(b, sx, sy, sz, nx, ny, nz, -push * (1 - part));
    };
    if (a.ball) { const l = Math.hypot(b.cx - a.cx, b.cy - a.cy, b.cz - a.cz) || 1; meet((b.cx - a.cx) / l * a.ball, (b.cy - a.cy) / l * a.ball, (b.cz - a.cz) / l * a.ball); } else eachPoint(a, meet);
    if (!deepest) return;
    const free = Math.min(deepest * .5, .04), own = b.asleep ? 1 : part;
    a.cx += mx * free * own; a.cy += my * free * own; a.cz += mz * free * own;
    if (!b.asleep) { b.cx -= mx * free * (1 - own); b.cy -= my * free * (1 - own); b.cz -= mz * free * (1 - own); }
    a.leans = true;
  }

  /** One moment in the life of something that moves. */
  function tumble(p, dt) {
    p.vy -= GRAVITY * dt;
    const wet = floor.water(p.cx, p.cz, p.cy - p.half[1] * .4);
    if (wet > 0) {                                     // things float
      p.vy += (GRAVITY * Math.min(wet / p.half[1], 2) - 3 * p.vy) * dt;
      for (const k of ['vx', 'vz', 'wx', 'wy', 'wz']) p[k] *= 1 - 1.4 * dt;
    }
    p.cx += p.vx * dt; p.cy += p.vy * dt; p.cz += p.vz * dt;
    const { q } = p, [x, y, z, w] = q, h = dt / 2;
    q[0] += (p.wx * w + p.wy * z - p.wz * y) * h; q[1] += (p.wy * w + p.wz * x - p.wx * z) * h; q[2] += (p.wz * w + p.wx * y - p.wy * x) * h; q[3] -= (p.wx * x + p.wy * y + p.wz * z) * h;
    const l = Math.hypot(...q);
    for (let i = 0; i < 4; i++) q[i] /= l;
    orient(p);

    // the ground
    const from = p.cy, e = .2, gx = (floor.height(p.cx + e, p.cz, from) - floor.height(p.cx - e, p.cz, from)) / (2 * e), gz = (floor.height(p.cx, p.cz + e, from) - floor.height(p.cx, p.cz - e, from)) / (2 * e);
    const steep = clamp(1 / Math.hypot(gx, 1, gz), .4, 1), nx = -gx * steep, ny = steep, nz = -gz * steep;
    let deepest = 0;
    eachPoint(p, (rx, ry, rz) => {
      const deep = floor.height(p.cx + rx, p.cz + rz, from) - (p.cy + ry);
      if (deep <= 0) return;
      deepest = Math.max(deepest, deep);
      rub(p, rx, ry, rz, nx, ny, nz);
    });
    if (deepest) { p.cy += Math.min(deepest * .7, .08); const slow = 1 - (p.ball ? .9 : 1.6) * dt; p.wx *= slow; p.wy *= slow; p.wz *= slow; }

    // walls
    for (const solid of solids.near(p.cx, p.cz)) {
      if (solid.off || p.cy > solid.top - .05 || p.cy < solid.bottom) continue;
      outline(solid, p.cx, p.cz, way);
      const reach = reachTo(p, way.nx, way.nz), deep = reach - way.gap;
      if (deep <= 0) continue;
      p.cx += way.nx * Math.min(deep, .1); p.cz += way.nz * Math.min(deep, .1);
      rub(p, -way.nx * reach, 0, -way.nz * reach, way.nx, 0, way.nz);
    }

    const fastest = 16, speed = Math.hypot(p.vx, p.vy, p.vz), spin = Math.hypot(p.wx, p.wy, p.wz);
    if (speed > fastest) { p.vx *= fastest / speed; p.vy *= fastest / speed; p.vz *= fastest / speed; }
    if (spin > 14) { p.wx *= 14 / spin; p.wy *= 14 / spin; p.wz *= 14 / spin; }
    p.still = (deepest || p.leans || wet > 0) && speed * speed + spin * spin * p.inertia < .03 ? p.still + dt : 0;
    p.leans = false;
    if (p.still > .4) { p.asleep = true; p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; }
  }

  /** Something in motion wakes whatever rests on it or next to it. */
  function shake(p) {
    if (Math.hypot(p.vx, p.vy, p.vz) < .5) return;
    for (const o of list) if (o.asleep && Math.abs(o.cx - p.cx) + Math.abs(o.cz - p.cz) < 2 && Math.hypot(o.cx - p.cx, o.cy - p.cy, o.cz - p.cz) < (o.reach + p.reach) * .95 && o.cy > p.cy + .1) wake(o);
  }

  function goHome(p) {
    Object.assign(p, { cx: p.home.x, cy: p.home.y + p.middle, cz: p.home.z, q: [...p.home.q], vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, asleep: true, away: 0 });
    orient(p);
  }

  /** car: its outline as a box, with y, vx, vz and turn. slowDown(factor) is called when a thing costs it speed. */
  function step(dt, car, slowDown) {
    for (const p of list) {
      p.quiet -= dt;
      const near = Math.abs(p.cx - car.x) < 4 && Math.abs(p.cz - car.z) < 4;
      if (near) hitByCar(p, car, slowDown);
      if (p.asleep) {
        const { home } = p;
        if (Math.abs(p.x - home.x) + Math.abs(p.y - home.y) + Math.abs(p.z - home.z) < .05) continue;
        p.away += dt;
        const looked = (x, y, z) => seen ? seen(x, y, z, 1) : Math.hypot(x - car.x, z - car.z) < 45;
        if (p.away > TIDY && Math.hypot(home.x - car.x, home.z - car.z) > 9 && !looked(p.x, p.y, p.z) && !looked(home.x, home.y, home.z)) goHome(p);
        else if (p.away > TIDY) p.away -= .5;          // ask again in half a second
        continue;
      }
      tumble(p, dt);
      shake(p);
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j];
      if (a.asleep && b.asleep) continue;
      const dx = a.cx - b.cx, dz = a.cz - b.cz, dy = a.cy - b.cy, reach = a.reach + b.reach;
      if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
      if (!a.asleep) between(a, b);
      if (!b.asleep) between(b, a);
    }
  }

  return {
    list, add, step,
    /** Everything back in its place, at once. */
    tidy: () => list.forEach(goHome),
    /** seen(x, y, z, radius): is this place in the picture? Then nothing goes home there. The camera has one: chase.sees. */
    set seen(fn) { seen = fn; },
  };
}
