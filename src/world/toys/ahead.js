// The road to the next island is not built yet. It is drawn in the air behind the barrier at the summit, see ../look/drawing/next.js. This reads where it runs, for those who go on even so.
import { clamp, mix } from './moves.js';

const ROAD = .3;                                       // the lines that a pen begins before this share of its time are the road, those after it the island, see SHARE in art/places/next.py

/**
 * next: the mesh called `next island`, as soon as it has its lines. Every row of its list is one piece of a line: both ends, each with the meters along the line, and then its weight,
 * when it begins, how long it takes and how long the line is (less than 0: its twin on the water). The road comes first, and its first two lines are its edges.
 */
export function readRoad(next) {
  const { array } = next.geometry.attributes.from.data, lines = [];
  let row = 0;
  for (; array[row * 12 + 9] < ROAD; row++) {
    const [x, y, z, meters, a, b, c, , weight, , , whole] = array.subarray(row * 12, row * 12 + 12);
    if (whole < 0) continue;
    if (!meters) lines.push({ weight, points: [[x, y, z]] });
    lines.at(-1).points.push([a, b, c]);
  }
  const [left, right] = lines.map(({ points }) => points), way = [0, 0, 0], across = [0, 0, 0];
  return {
    lines, rows: row,
    /** How many points it has, see `at`. */
    long: left.length - 1,
    /** A point of the road: the s-th from the barrier, they are a bit more than a meter apart, `side` meters to the right of the middle, and so high above it. */
    at(s, side = 0, up = 0) {
      const i = clamp(Math.floor(s), 0, left.length - 2), f = s - i;
      for (let k = 0; k < 3; k++) { const l = mix(left[i][k], left[i + 1][k], f), r = mix(right[i][k], right[i + 1][k], f); way[k] = (l + r) / 2; across[k] = r - l; }
      const wide = Math.hypot(...across);
      return [way[0] + across[0] / wide * side, way[1] + up, way[2] + across[2] / wide * side];
    },
  };
}
