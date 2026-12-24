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
const ROUNDS = 6;                                      // of pushing where things touch. More: stacks stand quieter, and it takes longer
const TIDY = 14;                                       // seconds a thing lies around before it may go home
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/** solids, floor: from makeSolids and makeFloor. emit(event, ...facts) tells others when the car hits something. */
export function makeProps({ solids, floor, emit }) {
  const list = [], order = [];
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
    } else if (!shape.ball) {                          // the corners and the middles of the edges: two equal boxes on top of each other may only meet there
      for (const a of [-1, 0, 1]) for (const b of [0, .5, 1]) for (const c of [-1, 0, 1]) {
        if ((a === 0) + (b === .5) + (c === 0) < 2) points.push([a * w / 2, b * h - middle, c * d / 2]);
      }
    }
    const prop = {
      kind, size, x, y, z, q: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], asleep: true, high: h,       // what the picture needs
      mass: shape.mass * size ** 3, bounce: shape.bounce, half: [w / 2, h / 2, d / 2], middle, points, rims, ball: (shape.ball ?? 0) * size,
      reach: Math.hypot(w, h, d) / 2 + Math.abs(h / 2 - middle),
      inertia: (w * w + h * h + d * d) / 18,           // the same in every direction: close enough, and never unstable
      cx: x, cy: y + middle, cz: z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, turn: new Float64Array(9), still: 0, away: 0, quiet: 0, firm: true, leans: false,
    };
    prop.home = { x, y, z, q: [...prop.q] };
    orient(prop);
    list.push(prop);
    order.push(prop);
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

  /** A push at the point `at` along the direction n. */
  function strike(p, at, n, push) {
    const x = at.x - p.cx, y = at.y - p.cy, z = at.z - p.cz, turn = push / p.inertia;
    p.vx += n.x * push; p.vy += n.y * push; p.vz += n.z * push;
    p.wx += (y * n.z - z * n.y) * turn; p.wy += (z * n.x - x * n.z) * turn; p.wz += (x * n.y - y * n.x) * turn;
  }

  /** How much more a push at a point moves that point than a push at the center would, because the thing also turns. */
  function weightAt(p, at, n) {
    const x = at.x - p.cx, y = at.y - p.cy, z = at.z - p.cz;
    return 1 + ((y * n.z - z * n.y) ** 2 + (z * n.x - x * n.z) ** 2 + (x * n.y - y * n.x) ** 2) / p.inertia;
  }

  /** How fast the point moves. Fills and returns `out`. */
  function speedAt(p, at, out) {
    const x = at.x - p.cx, y = at.y - p.cy, z = at.z - p.cz;
    out.x = p.vx + p.wy * z - p.wz * y; out.y = p.vy + p.wz * x - p.wx * z; out.z = p.vz + p.wx * y - p.wy * x;
    return out;
  }

  const rock = { cx: 0, cy: 0, cz: 0, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, inertia: 1 };             // the ground and the walls: nothing moves them
  const n = { x: 0, y: 0, z: 0 }, slide = { x: 0, y: 0, z: 0 }, one = { x: 0, y: 0, z: 0 }, two = { x: 0, y: 0, z: 0 };

  /** How fast a's point moves, seen from b. Fills slide, and returns how fast it moves along n. */
  function between(a, b, at) {
    speedAt(a, at, one); speedAt(b, at, two);
    slide.x = one.x - two.x; slide.y = one.y - two.y; slide.z = one.z - two.z;
    return slide.x * n.x + slide.y * n.y + slide.z * n.z;
  }

  // The points where two things touch. leave: how fast they shall part there. push: how hard they press, and x, y, z of rub: how hard they rub, so far.
  const touch = Array.from({ length: 40 }, () => ({ x: 0, y: 0, z: 0, leave: 0, push: 0, rub: { x: 0, y: 0, z: 0 } }));
  let touches = 0;
  const note = (x, y, z) => { const at = touch[touches++]; at.x = x; at.y = y; at.z = z; };

  /** At the point `at` a and b stop getting closer. */
  function press(a, b, forA, at) {
    const forB = 1 - forA, need = (at.leave - between(a, b, at)) / (weightAt(a, at, n) * forA + weightAt(b, at, n) * forB);
    const push = Math.max(at.push + need, 0), more = push - at.push;
    at.push = push;
    strike(a, at, n, more * forA);
    strike(b, at, n, -more * forB);
  }

  /** At the point `at` they stop sliding along each other, as far as they are pressed together there. */
  function rub(a, b, forA, at) {
    const forB = 1 - forA, along = between(a, b, at), { rub } = at;
    slide.x -= along * n.x; slide.y -= along * n.y; slide.z -= along * n.z;
    const fast = Math.hypot(slide.x, slide.y, slide.z);
    if (fast < 1e-6) return;
    slide.x /= fast; slide.y /= fast; slide.z /= fast;
    const hold = fast / (weightAt(a, at, slide) * forA + weightAt(b, at, slide) * forB);
    const x = rub.x - slide.x * hold, y = rub.y - slide.y * hold, z = rub.z - slide.z * hold;
    const part = Math.min(at.push * FRICTION / Math.max(Math.hypot(x, y, z), 1e-9), 1);
    slide.x = x * part - rub.x; slide.y = y * part - rub.y; slide.z = z * part - rub.z;
    rub.x = x * part; rub.y = y * part; rub.z = z * part;
    strike(a, at, slide, forA);
    strike(b, at, slide, -forB);
  }

  /**
   * Keeps a and b apart at all points where they touch. n leads out of b, forA is the part of every push that a gets. They bounce if they were fast.
   * What one corner does changes what the others need. So this goes around a few times, back and forth, and a corner can also give back what was too much.
   */
  function pressAll(a, b, forA, bounce) {
    for (let i = 0; i < touches; i++) {
      const at = touch[i], into = -between(a, b, at);
      at.leave = into > 1 ? into * bounce : 0;
      at.push = at.rub.x = at.rub.y = at.rub.z = 0;
    }
    for (let round = 0; round < ROUNDS; round++) {
      for (let k = 0; k < touches; k++) {
        const at = touch[round % 2 ? touches - 1 - k : k];
        press(a, b, forA, at);
        rub(a, b, forA, at);
      }
    }
  }

  /** Calls visit(x, y, z) for the points a thing can stand on, on ground that faces n. */
  function eachFoot(p, visit) {
    const t = p.turn, upright = t[3] * n.x + t[4] * n.y + t[5] * n.z, tilt = Math.sqrt(Math.max(1 - upright * upright, 0));
    if (p.ball) return visit(p.cx - n.x * p.ball, p.cy - n.y * p.ball, p.cz - n.z * p.ball);
    if (!p.rims.length || tilt < .05) return eachPoint(p, visit, true);
    for (const [height, radius] of p.rims) {           // a tilted barrel touches with the lowest point of its rims, so it rolls smoothly
      const out = radius / tilt, along = height + upright * out;
      visit(p.cx + t[3] * along - n.x * out, p.cy + t[4] * along - n.y * out, p.cz + t[5] * along - n.z * out);
    }
  }

  /** The same for all its points, or only for those below its center. */
  function eachPoint(p, visit, below) {
    const t = p.turn;
    for (const [x, y, z] of p.points) {
      const up = t[1] * x + t[4] * y + t[7] * z;
      if (!below || up < 0) visit(p.cx + t[0] * x + t[3] * y + t[6] * z, p.cy + up, p.cz + t[2] * x + t[5] * y + t[8] * z);
    }
  }

  /** Wakes a thing, and whatever rests on it. */
  function wake(p) {
    p.asleep = false;
    p.still = p.away = 0;
    for (const o of list) if (o.asleep && o.cy > p.cy + .05 && Math.hypot(o.cx - p.cx, o.cy - p.cy, o.cz - p.cz) < o.reach + p.reach) wake(o);
  }

  /** How far the thing reaches from its center in the level direction (nx, nz). */
  function reachTo(p, nx, nz) {
    if (p.ball) return p.ball;
    const t = p.turn, [w, h, d] = p.half;
    return Math.abs(t[0] * nx + t[2] * nz) * w + Math.abs(t[3] * nx + t[5] * nz) * h + Math.abs(t[6] * nx + t[8] * nz) * d;
  }

  const way = {}, spot = { x: 0, y: 0, z: 0 };

  /** The car runs into a thing. */
  function hitByCar(p, car, slowDown) {
    outline(car, p.cx, p.cz, way);
    const { nx, nz } = way, reach = reachTo(p, nx, nz), deep = car.round + reach - way.gap;
    if (deep <= 0 || p.cy - p.half[1] > car.y + 1.7 || p.cy + p.half[1] < car.y + .1) return;
    const free = Math.min(deep, way.gap < 0 ? .03 : .12);                                                 // things on the hood slide off, they do not jump
    p.cx += nx * free; p.cz += nz * free;
    spot.x = p.cx - nx * reach; spot.z = p.cz - nz * reach; spot.y = p.cy + clamp(car.y + .62 - p.cy, -p.half[1] * .8, p.half[1] * .35);
    const closing = (car.vx + car.turn * (spot.z - car.z)) * nx + (car.vz - car.turn * (spot.x - car.x)) * nz - (p.vx * nx + p.vz * nz);
    if (p.asleep && closing < .05) return;
    if (p.asleep) wake(p);
    if (closing <= 0) return;
    n.x = nx; n.y = 0; n.z = nz;
    const heavy = CAR_MASS * (car.heavy ?? 1), push = closing * heavy / (heavy + p.mass) * (closing > 1 ? 1.3 : 1.02) / Math.min(weightAt(p, spot, n), 1.6);
    strike(p, spot, n, push);
    if (closing > 1.2) {                               // a hard hit also throws it up a bit, each time a little differently
      p.vy += Math.min(closing * (.16 + .14 * chance()), 3.4);
      p.wx += (chance() - .5) * closing * .7; p.wy += (chance() - .5) * closing * .9; p.wz += (chance() - .5) * closing * .7;
    }
    slowDown(1 - Math.min(2 * push * p.mass / heavy / Math.max(Math.hypot(car.vx, car.vz), 1), .1));   // twice of what is true, or nobody would feel it
    if (closing > .7 && p.quiet <= 0) { p.quiet = .15; emit('prop', p, closing); }
  }

  const face = { axis: 0, sign: 1 };
  const ROOM = .06;                                    // the center of a cone is not in its middle, hence some room

  /** Finds the side of b that faces a: the way with the least overlap. Sets n and face, and returns the gap between the two. Less than 0: they overlap. */
  function facing(a, b) {
    const dx = a.cx - b.cx, dy = a.cy - b.cy, dz = a.cz - b.cz, t = b.turn, u = a.turn;
    if (b.ball) {
      const l = Math.hypot(dx, dy, dz) || 1e-6;
      n.x = dx / l; n.y = dy / l; n.z = dz / l;
      return l - b.ball - a.reach;
    }
    let least = -Infinity;
    for (let i = 0; i < 9; i += 3) {
      const x = t[i], y = t[i + 1], z = t[i + 2], along = dx * x + dy * y + dz * z;
      const reach = a.ball || Math.abs(u[0] * x + u[1] * y + u[2] * z) * a.half[0]
        + Math.abs(u[3] * x + u[4] * y + u[5] * z) * a.half[1] + Math.abs(u[6] * x + u[7] * y + u[8] * z) * a.half[2];
      const gap = Math.abs(along) - b.half[i / 3] - reach;
      if (gap > least) { least = gap; face.axis = i; face.sign = along < 0 ? -1 : 1; }
    }
    const { axis, sign } = face;
    n.x = t[axis] * sign; n.y = t[axis + 1] * sign; n.z = t[axis + 2] * sign;
    return least;
  }

  /** The same way apart, seen from a: its side that looks against n. */
  function turnFace(a) {
    let most = 0;
    for (let i = 0; i < 9; i += 3) {
      const along = a.turn[i] * n.x + a.turn[i + 1] * n.y + a.turn[i + 2] * n.z;
      if (Math.abs(along) > most) { most = Math.abs(along); face.axis = i; face.sign = along < 0 ? 1 : -1; }
    }
  }

  /** How deep a point is inside b, measured from the side that faces the other thing. Zero or less if it is outside. */
  function depthIn(b, x, y, z) {
    const dx = x - b.cx, dy = y - b.cy, dz = z - b.cz, t = b.turn;
    if (b.ball) return b.ball - Math.hypot(dx, dy, dz);
    let deep = 0;
    for (let i = 0; i < 9; i += 3) {
      const half = b.half[i / 3], along = dx * t[i] + dy * t[i + 1] + dz * t[i + 2] - (i === 3 ? b.half[1] - b.middle : 0);
      if (Math.abs(along) > half) return 0;
      if (i === face.axis) deep = half - along * face.sign;
    }
    return deep;
  }

  let deepest = 0, host = null;
  const probe = (x, y, z) => { const deep = depthIn(host, x, y, z); if (deep > 0) { deepest = Math.max(deepest, deep); note(x, y, z); } };

  /**
   * Two things that overlap push each other apart. All points of one inside the other count together and share one way apart: that of the side with
   * the least overlap, if in doubt the lower one's. Point after point, each in its own direction, they would rock each other and never fall asleep.
   */
  function meet(low, high) {
    const fromLow = facing(high, low), fromHigh = facing(low, high), lower = fromLow > fromHigh - .01, [a, b] = lower ? [high, low] : [low, high];
    if (Math.max(fromLow, fromHigh) > ROOM) return;
    if (lower) facing(a, b);
    deepest = touches = 0;
    host = b;
    if (a.ball) probe(a.cx - n.x * a.ball, a.cy - n.y * a.ball, a.cz - n.z * a.ball);
    else eachPoint(a, probe);
    if (!a.ball && !b.ball) {
      turnFace(a);
      host = a;
      eachPoint(b, probe);
    }
    if (!deepest) return;

    const hard = (a.vx - b.vx) * n.x + (a.vy - b.vy) * n.y + (a.vz - b.vz) * n.z < -.3;
    if (hard) { if (a.asleep) wake(a); if (b.asleep) wake(b); }
    // Who gives way? What sleeps, and what stands firmly on something, does not, unless it is hit hard. That is why stacks stand still.
    const onB = !hard && b.firm && n.y > .7, onA = !hard && a.firm && n.y < -.7;
    const forA = a.asleep || onA ? 0 : b.asleep || onB ? 1 : b.mass / (a.mass + b.mass), free = Math.min(Math.max(deepest - .002, 0) * .4, .04);
    if (onB) a.firm = true;
    if (onA) b.firm = true;
    pressAll(a, b, forA, .15);
    a.cx += n.x * free * forA; a.cy += n.y * free * forA; a.cz += n.z * free * forA;
    b.cx -= n.x * free * (1 - forA); b.cy -= n.y * free * (1 - forA); b.cz -= n.z * free * (1 - forA);
    a.leans = b.leans = true;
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
    q[0] += (p.wx * w + p.wy * z - p.wz * y) * h;
    q[1] += (p.wy * w + p.wz * x - p.wx * z) * h;
    q[2] += (p.wz * w + p.wx * y - p.wy * x) * h;
    q[3] -= (p.wx * x + p.wy * y + p.wz * z) * h;
    const l = Math.hypot(...q);
    for (let i = 0; i < 4; i++) q[i] /= l;
    orient(p);

    // the ground
    const from = p.cy, e = .2;
    const gx = (floor.height(p.cx + e, p.cz, from) - floor.height(p.cx - e, p.cz, from)) / (2 * e);
    const gz = (floor.height(p.cx, p.cz + e, from) - floor.height(p.cx, p.cz - e, from)) / (2 * e);
    const steep = clamp(1 / Math.hypot(gx, 1, gz), .4, 1);
    n.x = -gx * steep; n.y = steep; n.z = -gz * steep;
    deepest = touches = 0;
    eachFoot(p, (fx, fy, fz) => { const deep = floor.height(fx, fz, from) - fy; if (deep > 0) { deepest = Math.max(deepest, deep); note(fx, fy, fz); } });
    if (deepest) {
      pressAll(p, rock, 1, p.bounce);
      p.cy += Math.min(deepest * .7, .08);
    }
    if (deepest || p.leans) {                          // whatever lies on the ground or on something else loses its swing, boxes sooner than round things
      const slow = 1 - (p.ball ? .9 : 1.5 + .6 * Math.hypot(p.wx, p.wy, p.wz) * !p.rims.length) * dt;
      p.wx *= slow; p.wy *= slow; p.wz *= slow;
    }
    p.firm = deepest > 0;

    // walls
    for (const solid of solids.near(p.cx, p.cz)) {
      if (solid.off || p.cy > solid.top - .05 || p.cy < solid.bottom) continue;
      outline(solid, p.cx, p.cz, way);
      const reach = reachTo(p, way.nx, way.nz), deep = reach - way.gap;
      if (deep <= 0) continue;
      n.x = way.nx; n.y = 0; n.z = way.nz;
      p.cx += n.x * Math.min(deep, .1); p.cz += n.z * Math.min(deep, .1);
      touches = 0;
      note(p.cx - n.x * reach, p.cy, p.cz - n.z * reach);
      pressAll(p, rock, 1, p.bounce);
    }

    const fastest = 16, speed = Math.hypot(p.vx, p.vy, p.vz), spin = Math.hypot(p.wx, p.wy, p.wz);
    if (speed > fastest) { p.vx *= fastest / speed; p.vy *= fastest / speed; p.vz *= fastest / speed; }
    if (spin > 14) { p.wx *= 14 / spin; p.wy *= 14 / spin; p.wz *= 14 / spin; }
    p.still = (deepest || p.leans || wet > 0) && speed * speed + spin * spin * p.inertia < .03 ? p.still + dt : 0;
    p.leans = false;
    if (p.still > .4) { p.asleep = true; p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0; }
  }

  /** Somebody pushes a thing with a finger. x, z: which way, together one meter long. What floats in the water stays there. */
  function push(p, x, z) {
    if (floor.water(p.cx, p.cz, p.cy) > 0) return;
    const hard = 9 / p.mass ** .3;                     // m/s: a cone flies, a crate only jumps
    wake(p);
    p.vx = x * hard; p.vz = z * hard; p.vy = hard * .8;                         // set, not added, so ten quick clicks are no rocket
    p.wx = z * hard * .7 + (chance() - .5) * hard; p.wz = -x * hard * .7 + (chance() - .5) * hard;
    if (p.quiet <= 0) { p.quiet = .15; emit('prop', p, hard); }
  }

  function goHome(p) {
    Object.assign(p, { cx: p.home.x, cy: p.home.y + p.middle, cz: p.home.z, q: [...p.home.q], asleep: true, firm: true, away: 0 });
    p.vx = p.vy = p.vz = p.wx = p.wy = p.wz = 0;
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
    }
    // From the lowest to the highest, so that everything in a stack knows whether it stands on something firm.
    for (let i = 1; i < order.length; i++) {           // they hardly ever change places, so this has next to nothing to do
      const p = order[i];
      let k = i;
      while (k && order[k - 1].cy > p.cy) order[k] = order[--k];
      order[k] = p;
    }
    for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) {
      const a = order[i], b = order[j], reach = a.reach + b.reach;
      if ((a.asleep && b.asleep) || Math.abs(a.cx - b.cx) > reach || Math.abs(a.cz - b.cz) > reach || b.cy - a.cy > reach) continue;
      meet(a, b);
    }
  }

  return {
    list, add, step, push,
    /** seen(x, y, z, radius): is this place in the picture? Then nothing goes home there. The camera has one: chase.sees. */
    set seen(fn) { seen = fn; },
  };
}
