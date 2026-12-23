// Where things meet the ground or the water: the lowest line of every house, stone and pier. No model has it, because it depends on the island.
import { lookOf } from './outlines.js';
import { KIND } from './table.js';

const SHORT = .02;                                     // meters

/** Adds the lines in which a body crosses the ground, as it is seen from the air. position: the corners of its piece, where they are on the island. body: from steepOnly in bodies.js. */
export function drawFoot(table, position, body, ground) {
  const { index } = body, look = { ...lookOf(body), kind: KIND.soft, begin: .6 }, known = new Map();
  /* how far a corner is above the ground, or above the water */
  const above = i => {
    if (!known.has(i)) known.set(i, position[i * 3 + 1] - Math.max(ground.height(position[i * 3], position[i * 3 + 2]), 0) || 1e-6);
    return known.get(i);
  };
  for (let i = 0; i < index.length; i += 3) {
    const corners = [index[i], index[i + 1], index[i + 2]], high = corners.map(above), ends = [];
    for (let k = 0; k < 3; k++) {
      const p = corners[k] * 3, q = corners[(k + 1) % 3] * 3, a = high[k], b = high[(k + 1) % 3], t = a / (a - b);
      if (a > 0 !== b > 0) ends.push([0, 1, 2].map(c => position[p + c] + (position[q + c] - position[p + c]) * t));
    }
    if (!ends.length) continue;
    const [from, to] = ends, dx = to[0] - from[0], dz = to[2] - from[2], long = Math.hypot(dx, dz), side = [dz / long, 0, -dx / long];
    if (long > SHORT) table.add([...from, ...to], { ...look, left: side, right: side.map(v => -v) });          // so it counts as an outline from everywhere
  }
}
