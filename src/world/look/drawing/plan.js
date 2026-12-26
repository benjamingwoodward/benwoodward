// The site plan: the lines that lie on the ground and on the water. The road with its middle line and a tick for every ring and every year of
// the story, the lanes, the shore, and around it lines on the water as on old charts.
// The page draws the same lines while the island loads (scripts/draw-island.mjs), so nothing in here needs a browser.
import { story } from '../../story.js';
import { birthdays } from '../air/ages.js';
import { contour } from './contour.js';
import { KIND } from './table.js';

const LIFT = .05;                                      // meters above the ground
const SLACK = .012, SEA_SLACK = .05;                    // a point that changes a line by less than this many meters is left out
const ALWAYS = 1e3;                                    // the reach of lines that are never too small
const GAP = .5;                                        // the points of the road are half a meter apart
const SEA = [4, 9, 15, 22, 30, 39, 49, 60];             // meters from the coast to each line on the water
const CELL = 2, AROUND = 130;                          // how finely distances on the water are measured: a grid of so many meters, with so many meters more than the island on both sides together

/** Leaves out the points of a line that are not needed. points: [x, y, z, ...] */
function simplify(points, slack) {
  const count = points.length / 3, keep = new Uint8Array(count), stack = [[0, count - 1]];
  keep[0] = keep[count - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop(), ax = points[a * 3], ay = points[a * 3 + 1], az = points[a * 3 + 2], dx = points[b * 3] - ax, dy = points[b * 3 + 1] - ay, dz = points[b * 3 + 2] - az, l = dx * dx + dy * dy + dz * dz || 1;
    let most = slack, worst = -1;
    for (let i = a + 1; i < b; i++) {
      const x = points[i * 3] - ax, y = points[i * 3 + 1] - ay, z = points[i * 3 + 2] - az, t = Math.min(Math.max((x * dx + y * dy + z * dz) / l, 0), 1), d = Math.hypot(x - dx * t, y - dy * t, z - dz * t);
      if (d > most) { most = d; worst = i; }
    }
    if (worst < 0) continue;
    keep[worst] = 1;
    stack.push([a, worst], [worst, b]);
  }
  return points.filter((_, i) => keep[i / 3 | 0]);
}

/** Where a road is at point i, `side` meters to the right of its middle. line: [[x, z, height, half width], ...] */
export function beside(line, i, side, { height }) {
  const p = line[i], a = line[Math.max(i - 1, 0)], b = line[Math.min(i + 1, line.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = p[0] - (b[1] - a[1]) / l * side, z = p[1] + (b[0] - a[0]) / l * side;
  return [x, Math.max(p[2], height(x, z)) + LIFT, z];
}

/** The road meters of all ticks: [[s, is it a ring?], ...], one for every ring and one for every birthday. The first birthday is the first ring. */
const ticks = () => [...story.map(({ s }) => [s, true]), ...birthdays().slice(1).map(({ s }) => [s, false])];

/** The shore of the island and of the river, as lists of [x, z]: where the ground meets the water. Single stones in the water are left out. */
function shores({ info: { n, size }, heights }) {
  const STEP = 2, NEAR = 6, meter = size / n, place = ([i, j]) => [(i * STEP + .5) * meter - size / 2, size / 2 - (j * STEP + .5) * meter];
  return contour((i, j) => heights[j * STEP * n + i * STEP], n / STEP, n / STEP, 0).map(line => line.map(place)).filter(line => line.length * STEP * meter > NEAR);
}

/** How far every point of a grid is from the coast, and less than 0 on land. Each point asks its neighbors which piece of the coast is closest to them. */
function toCoast(coast, SIDE) {
  const middle = (SIDE - 1) / 2, near = new Int32Array(SIDE * SIDE).fill(-1), far = new Float32Array(SIDE * SIDE).fill(Infinity), place = k => (k - middle) * CELL, index = v => Math.round(v / CELL + middle);
  const offer = (i, j, c) => { const x = coast[c][0] - place(i), z = coast[c][1] - place(j), d = x * x + z * z, k = j * SIDE + i; if (d < far[k]) { far[k] = d; near[k] = c; } };
  const ask = (i, j, p, q) => { if (p >= 0 && q >= 0 && p < SIDE && q < SIDE && near[q * SIDE + p] >= 0) offer(i, j, near[q * SIDE + p]); };
  coast.forEach(([x, z], c) => offer(index(x), index(z), c));
  for (const side of [1, -1, 1, -1]) for (let b = 0; b < SIDE; b++) for (let a = 0; a < SIDE; a++) {
    const i = side > 0 ? a : SIDE - 1 - a, j = side > 0 ? b : SIDE - 1 - b;
    ask(i, j, i - side, j);
    ask(i, j, i, j - side);
    ask(i, j, i - side, j - side);
    ask(i, j, i + side, j - side);
  }
  for (let j = 0; j < SIDE; j++) {                     // from west to east, the coast is crossed first onto the land and then off it
    const z = place(j) + 1e-4, crossings = coast.flatMap(([x, y], c) => { const [p, q] = coast[(c + 1) % coast.length]; return y > z === q > z ? [] : [x + (z - y) / (q - y) * (p - x)]; }).sort((a, b) => a - b);
    for (let i = 0, passed = 0; i < SIDE; i++) {
      while (crossings[passed] < place(i)) passed++;
      far[j * SIDE + i] = Math.sqrt(far[j * SIDE + i]) * (passed % 2 ? -1 : 1);
    }
  }
  return { at: (i, j) => far[j * SIDE + i], place };
}

/** Rounds the corners of a line of [x, z]: every point moves toward its neighbors. The ends stay where they are, unless the line is closed. */
function soften(line, rounds) {
  const last = line.length - 1, closed = Math.hypot(line[0][0] - line[last][0], line[0][1] - line[last][1]) < 1e-3;
  for (; rounds > 0; rounds--) line = line.map((p, i) => { const a = line[i - 1] ?? (closed && line[last - 1]), b = line[i + 1] ?? (closed && line[1]); return a && b ? [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] : p; });
  return line;
}

/** Lines on the water, each of them equally far from the coast everywhere, and rounder the further out: for every distance a list of lines of [x, z]. */
function chartLines({ info: { coast, size } }) {
  const SIDE = (size + AROUND) / CELL | 1, { at, place } = toCoast(coast, SIDE);
  return SEA.map(away => contour(at, SIDE, SIDE, away).filter(line => line.length > 5).map(line => soften(line.map(p => p.map(place)), 4 + away * 1.2)));
}

/**
 * Draws all of it. table: a LineTable, or anything else with add(points, look). ground: { info, height, heights } from the stage.
 * look.part says what a line is: 'road', 'middle', 'tick', 'lane', 'coast' or 'sea'. The rest of the look is explained in table.js.
 */
export function planOf(table, ground) {
  const { info: { road, lanes } } = ground;
  const draw = (part, points, weight, begin, more) => table.add(simplify(points, part === 'sea' ? SEA_SLACK : SLACK), { part, weight, begin, reach: ALWAYS, ...more });
  const edges = (part, line, weight, begin) => { for (const side of [1, -1]) draw(part, line.flatMap((p, i) => beside(line, i, side * p[3], ground)), weight, begin); };
  const level = (part, lines, weight, begin) => lines.forEach(line => draw(part, line.flatMap(([x, z]) => [x, LIFT, z]), weight, begin));
  edges('road', road, 1, 0);
  draw('middle', road.flatMap((_, i) => beside(road, i, 0, ground)), .28, .1, { kind: KIND.axis });
  for (const [s, ring] of ticks()) {
    const i = Math.round(s / GAP), half = road[i][3], out = ring ? 1.1 : .5;
    for (const side of [1, -1]) table.add([...beside(road, i, side * (half - .25), ground), ...beside(road, i, side * (half + out), ground)], { part: 'tick', weight: ring ? 1 : .5, begin: .2, reach: ring ? ALWAYS : 6 });
  }
  for (const { line } of Object.values(lanes)) edges('lane', line, .30, .3);
  level('coast', shores(ground), 1, .1);
  chartLines(ground).forEach((lines, i) => level('sea', lines, i < 3 ? .30 : i < 6 ? .22 : .14, .2 + i * .05));
  return table;
}
