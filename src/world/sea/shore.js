// The water around the island: where a boat can go ashore, which way the wind blows to get there, and what is in the way.
import { districts } from '../route.js';
import { outline } from '../solids.js';
import { smooth } from '../places/motion.js';
import { clamp, mix } from './paper.js';

/** The beaches from which a car gets back to the road, as boxes [from x, to x, from z, to z]. Everywhere else the island ends in cliffs, and whoever went ashore there would be stuck. */
const [, , , , , dx, dz] = districts[0];
export const harborPoint = (x, z) => ({ x: x + dx, z: z + dz });
const BEACHES = [[dx - 124, dx - 76, dz - 150, dz - 116], [dx - 126, dx - 96, dz - 106, dz - 60], [-16, 4, -26, 60]];
const CELL = 5;    // meters: the net that is laid over the sea, and how far it reaches from the middle of the island
const DEEP = 1.3, ROOM = 3.6;                          // meters of water below the boat, and around it, where the wind takes it
const AHEAD = 5;                                       // how many knots of the net it looks ahead
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

const inside = ([x0, x1, z0, z1], x, z) => x > x0 && x < x1 && z > z0 && z < z1;
export const isBeach = (x, z) => BEACHES.some(box => inside(box, x, z));

/** ground, solids: see ../ground.js and ../solids.js. */
export function makeShore({ ground, solids }) {
  const HALF = Math.ceil((ground.info.size / 2 + 40) / CELL) * CELL, SIDE = 2 * HALF / CELL;
  const closest = {}, ways = new Map();
  let open = null;

  /** How high the things reach that stand within so many meters of this point, -Infinity: there are none. crowns: how much of the leaves of a tree counts. */
  function tallest(x, z, wide, crowns = 0) {
    let high = -Infinity;
    for (const solid of solids.near(x, z)) if (!solid.off && outline(solid, x, z, closest).gap < wide + solid.crown * crowns) high = Math.max(high, solid.top);
    return high;
  }

  /** How high the camera has to be at [toX, toZ], so that nothing hides what is at [x, y, z]. */
  function lookout([fromX, y, fromZ], [toX, toZ]) {
    let least = 0;
    for (const part of [.3, .5, .7, .85, 1]) {
      const x = mix(fromX, toX, part), z = mix(fromZ, toZ, part), high = Math.max(ground.height(x, z), 0, tallest(x, z, .8, 1));
      least = Math.max(least, y + (high + .8 - y) / part);
    }
    return least;
  }

  /** The net: 1 where a boat has room, 0 where it has not. */
  function net() {
    if (open) return open;
    open = new Uint8Array(SIDE * SIDE);
    for (let i = 0; i < SIDE; i++) for (let j = 0; j < SIDE; j++) {
      const x = i * CELL - HALF, z = j * CELL - HALF;
      if (ground.height(x, z) > -DEEP) continue;
      const free = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => ground.height(x + a, z + b) < -DEEP * .6);
      open[i * SIDE + j] = +(free && tallest(x, z, ROOM) < 0);
    }
    return open;
  }

  /** Is there room for a boat all the way between two points? */
  function clear(fromX, fromZ, toX, toZ) {
    const free = net(), many = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / 2);
    for (let k = 2; k <= many; k++) if (!free[Math.round((mix(fromX, toX, k / many) + HALF) / CELL) * SIDE + Math.round((mix(fromZ, toZ, k / many) + HALF) / CELL)]) return false;
    return true;
  }

  /** How far it is by water from every knot of the net to a point, in meters. */
  function wayTo({ x, z }) {
    const id = `${x} ${z}`;
    if (ways.has(id)) return ways.get(id);
    const free = net(), far = new Float32Array(SIDE * SIDE).fill(Infinity), queue = [];
    const a = Math.round((x + HALF) / CELL), b = Math.round((z + HALF) / CELL);
    // It ends on land, so the first knots are the ones in the water that are closest to it.
    for (let around = 1; around < 6 && !queue.length; around++) for (let i = a - around; i <= a + around; i++) for (let j = b - around; j <= b + around; j++) if (free[i * SIDE + j]) { far[i * SIDE + j] = Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z); queue.push(i * SIDE + j); }
    for (let head = 0; head < queue.length; head++) {
      const at = queue[head], i = Math.floor(at / SIDE), j = at % SIDE;
      for (const [di, dj, long] of NEXT) {
        const k = i + di, l = j + dj, to = k * SIDE + l;
        if (k < 0 || l < 0 || k >= SIDE || l >= SIDE || !free[to] || far[at] + long * CELL >= far[to] - .01) continue;
        far[to] = far[at] + long * CELL;
        queue.push(to);
      }
    }
    ways.set(id, far);
    return far;
  }

  /** The knot around this point from which it is least far, { i, j, far }. */
  function best(far, x, z, reach = 1) {
    const a = Math.round((x + HALF) / CELL), b = Math.round((z + HALF) / CELL), found = { i: a, j: b, far: Infinity };
    for (let i = Math.max(a - reach, 0); i <= Math.min(a + reach, SIDE - 1); i++) for (let j = Math.max(b - reach, 0); j <= Math.min(b + reach, SIDE - 1); j++) {
      const long = far[i * SIDE + j] + Math.hypot(i * CELL - HALF - x, j * CELL - HALF - z) * .5;
      if (long < found.far) Object.assign(found, { i, j, far: long });
    }
    return found;
  }

  return {
    tallest, lookout,
    /** How high something has to be here to fly above the ground, the trees and the houses. */
    above: (x, z) => Math.max(Math.max(ground.height(x, z), 0) + 1.6, tallest(x, z, 2.4, .5) + .6),
    /** The way the wind takes from here to a point: { x, z, far }, where to look next, and how many meters it is altogether. far is Infinity where no water leads there. */
    wind(x, z, goal, out = {}) {
      const far = wayTo(goal), here = best(far, x, z, 2);
      if (here.far < CELL * 4) return Object.assign(out, { x: goal.x, z: goal.z, far: Math.hypot(goal.x - x, goal.z - z) });
      const knot = { ...here };
      Object.assign(out, { x: knot.i * CELL - HALF, z: knot.j * CELL - HALF, far: here.far });
      for (let step = 0; step < AHEAD && far[knot.i * SIDE + knot.j] > CELL; step++) {
        const [di, dj] = NEXT.reduce((a, b) => (far[(knot.i + a[0]) * SIDE + knot.j + a[1]] <= far[(knot.i + b[0]) * SIDE + knot.j + b[1]] ? a : b));
        knot.i += di; knot.j += dj;
        const toX = knot.i * CELL - HALF, toZ = knot.j * CELL - HALF;
        if (step && !clear(x, z, toX, toZ)) break;     // not across a corner
        out.x = toX; out.z = toZ;
      }
      return out;
    },
    /** How many meters it is from here to land, up to `most`, and which way: { far, x, z }. */
    land(x, z, most = 40) {
      for (let far = 4; far < most; far += 4) for (let k = 0; k < 16; k++) {
        const ax = Math.cos(k * Math.PI / 8), az = Math.sin(k * Math.PI / 8);
        if (ground.height(x + ax * far, z + az * far) > -.5) return { far, x: ax, z: az };
      }
      const long = Math.hypot(x, z) || 1;
      return { far: most, x: -x / long, z: -z / long };
    },
  };
}

/** The ways of something that flies straight on, or in bends of so many meters, from one place and heading to another. Each has three pieces: [1 to the right, -1 to the left or 0, how many meters]. */
export function* bows(a, b, bend) {
  const round = angle => angle - Math.floor(angle / 2 / Math.PI) * 2 * Math.PI;
  for (const p of [-1, 1]) for (const q of [-1, 1]) {
    const x = b.x - a.x + (q * Math.cos(b.yaw) - p * Math.cos(a.yaw)) * bend, z = b.z - a.z - (q * Math.sin(b.yaw) - p * Math.sin(a.yaw)) * bend, far = Math.hypot(x, z);
    if (p !== q && far < 2 * bend) continue;
    const yaw = Math.atan2(-x, -z) - (p === q ? 0 : p * Math.asin(2 * bend / far));
    yield [[p, round(p * (a.yaw - yaw)) * bend], [0, p === q ? far : Math.sqrt(far * far - 4 * bend * bend)], [q, round(q * (yaw - b.yaw)) * bend]];
  }
}

/** How high somebody is at each of these points who has to be at least as high as `least` there, and climbs and sinks only so many meters with every meter of the way. */
export function gently(points, least, climbs, sinks) {
  const high = [...least], long = i => points[i].far - points[i - 1].far;
  for (let i = high.length - 1; i > 0; i--) high[i - 1] = Math.max(high[i - 1], high[i] - climbs * long(i));
  for (let i = 1; i < high.length; i++) high[i] = Math.max(high[i], high[i - 1] - sinks * long(i));
  return high;
}

export { clamp, mix, smooth };
