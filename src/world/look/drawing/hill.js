// The hill is a pile of hundreds of rocks, and no pen could follow all their edges. From the air it gets what the ground has as well: a long line
// for every 2.5 meters of height. For that, the background worker measures how high the rocks reach, and the lines are laid over all of them at once.
import { contour } from './contour.js';
import { KIND } from './table.js';

const STEP = 2.5;                                      // meters from line to line, the same as in sheet.js
const SHORTEST = 6;                                    // points. What is shorter does not say anything about the shape
const LOOK = { kind: KIND.plain, weight: .225, reach: 1e3, begin: .4 };

/** For every square meter that these rocks cover, how high they are there: { x, z, columns, highs }, where x, z is the first of them. Null without rocks. */
export function topsOf({ position }, rocks) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const { index } of rocks) for (const i of index) {
    const x = position[i * 3], z = position[i * 3 + 2];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  if (x0 > x1) return null;
  const x = Math.floor(x0), z = Math.floor(z0), columns = Math.ceil(x1) - x + 1, highs = new Float32Array(columns * (Math.ceil(z1) - z + 1)).fill(-1e3);
  for (const { index } of rocks) for (let t = 0; t < index.length; t += 3) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [0, 1, 2].flatMap(k => { const i = index[t + k] * 3; return [position[i] - x, position[i + 1], position[i + 2] - z]; }), area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(area) < 1e-6) continue;
    for (let j = Math.ceil(Math.min(az, bz, cz)); j <= Math.max(az, bz, cz); j++) for (let i = Math.ceil(Math.min(ax, bx, cx)); i <= Math.max(ax, bx, cx); i++) {
      const v = ((i - ax) * (cz - az) - (cx - ax) * (j - az)) / area, w = ((bx - ax) * (j - az) - (i - ax) * (bz - az)) / area;
      if (v < 0 || w < 0 || v + w > 1) continue;
      const y = ay + (by - ay) * v + (cy - ay) * w, at = j * columns + i;
      if (y > highs[at]) highs[at] = y;
    }
  }
  return { x, z, columns, highs };
}

/** Rounds the corners of a line: each point moves toward its neighbors. */
const soften = line => line.map((p, i) => (line[i - 1] && line[i + 1] ? p.map((v, k) => (line[i - 1][k] + 2 * v + line[i + 1][k]) / 4) : p));

/** Adds the height lines of all rocks to a LineTable. tops: from topsOf. They end where the ground comes out, because it has lines of its own there (see sheet.js). */
export function drawHill(table, tops, ground) {
  if (!tops.length) return;
  const x = Math.min(...tops.map(t => t.x)) - 2, z = Math.min(...tops.map(t => t.z)) - 2, columns = Math.max(...tops.map(t => t.x + t.columns)) - x + 2, rows = Math.max(...tops.map(t => t.z + t.highs.length / t.columns)) - z + 2;
  const bare = Float32Array.from({ length: columns * rows }, (_, k) => ground.height(x + k % columns, z + Math.floor(k / columns))), high = bare.slice();
  for (const t of tops) t.highs.forEach((y, k) => { const at = (t.z - z + Math.floor(k / t.columns)) * columns + t.x - x + k % t.columns; if (y > high[at]) high[at] = y; });
  /* a little smoother than the rocks are */
  const at = (i, j) => { let sum = 0, all = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const y = high[(j + b) * columns + i + a], w = (2 - Math.abs(a)) * (2 - Math.abs(b)); if (y !== undefined) { sum += y * w; all += w; } } return sum / all; };
  const smooth = Float32Array.from({ length: columns * rows }, (_, k) => at(k % columns, Math.floor(k / columns))), isRock = ([i, j]) => { const k = Math.round(j) * columns + Math.round(i); return high[k] > bare[k] + .15; };
  const top = smooth.reduce((a, b) => Math.max(a, b));
  for (let level = STEP; level < top; level += STEP) for (const line of contour((i, j) => smooth[j * columns + i], columns, rows, level)) {
    let part = [];
    const draw = () => {
      for (let n = 0; n < 3; n++) part = soften(part);
      if (part.length > SHORTEST) table.add(part.flatMap(([i, j]) => [x + i, level, z + j]), LOOK);
      part = [];
    };
    for (const p of line) if (isRock(p)) part.push(p); else draw();
    draw();
  }
}
