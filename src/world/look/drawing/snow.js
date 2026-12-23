// Snow that lies on the ground has no outline: its border is only where it ends, and drawn it looks like torn paper. Snow on roofs and walls has one.
// The background worker does not know the ground. So it only keeps the lines of snow apart (see lines.js), and here it is decided which of them are drawn.
import { ROW } from './table.js';

export const SNOW = 7;                                 // the number of the material in the models
const HIGH = .55, LONG = 2.2;                          // meters above the ground: snow that is higher on average does not lie on it. And what is shorter than that is not called ground

const above = (ground, x, y, z) => y - Math.max(ground.height(x, z), 0);

/** Does a body lie on the ground? position: the corners of its piece, where they are on the island. index: its triangles, see bigBodies in bodies.js. */
export function liesFlat(position, index, ground) {
  let high = 0, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const i of index) {
    const x = position[i * 3], z = position[i * 3 + 2];
    high += above(ground, x, position[i * 3 + 1], z) / index.length;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  return high < HIGH && Math.max(x1 - x0, z1 - z0) > LONG;
}

/** The rows of a table of lines, without those that are close to the ground from one end to the other. */
export function withoutLow(rows, ground) {
  const out = new Float32Array(rows.length);
  let count = 0;
  for (let i = 0; i < rows.length; i += ROW) {
    if (Math.max(above(ground, rows[i], rows[i + 1], rows[i + 2]), above(ground, rows[i + 4], rows[i + 5], rows[i + 6])) < HIGH) continue;
    out.set(rows.subarray(i, i + ROW), count);
    count += ROW;
  }
  return out.subarray(0, count);
}
