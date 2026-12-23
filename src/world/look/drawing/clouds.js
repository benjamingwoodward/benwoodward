// Outlines of crowns, the way architects draw them: a leafy tree is a cloud of round arcs, and a pine is a pile of flat cushions.
// They have the size and the shape of the painted tree, as it looks from one side. So the paint later fills its own outline.
import { contour } from './contour.js';

const TURN = Math.PI * 2, SIDES = 8;                   // from so many directions the outline of each individual is found at most
const CELLS = 56, EDGE = 10;                           // the grid for a cloud: cells per height of the plant, and free ones around it
const SOFT = 3, INSIDE = .30;                          // how many cells the shape is blurred, three times in a row, and how much of it a cell needs to belong to the cloud
const SMALL = .08;                                     // a cloud that is so much smaller than the largest one of the same tree is left out
const STEM = .4;                                       // the stem ends at this height in a cloud
const ARC = [.30, .125], BULGE = .24, STEPS = 4;       // the length of an arc: meters, and more per meter of height. How far it swings out, and its straight pieces
const TIER = [.28, .075], THICK = .62, LESS = .6;      // cushions: from one to the next, as in ARC. How much of that is not air, and how far each reaches on its shorter side
const WOOD = 0, SNOW = 3;                              // parts of the dark shape that are no crown, see KIND in ../trees/plant.js

/** The plants whose crowns are found here. All others have lines of their own. */
export const CROWNS = new Set(['pine', 'birch', 'oak', 'bush', 'rose', 'juniper']);
const known = new WeakMap(), find = (plant, kind, side) => (kind === 'pine' ? cushions : clouds)(leavesOf(plant, side / SIDES * TURN), plant.height);

/** Adds the crowns to an individual, see species.js, one for each side: { outlines, free }. For the background worker, because each takes a millisecond or two. */
export const withCrowns = (plant, kind) => (plant.solid && CROWNS.has(kind) ? { ...plant, crowns: Array.from({ length: SIDES }, (_, side) => find(plant, kind, side)) } : plant);

/**
 * The crown of an individual after it has turned by `angle`: { outlines, free }.
 * outlines: closed lines, [[right, up], ...]. free: [[from, to], ...], the heights between which the stem is seen.
 */
export function crownFrom(plant, kind, angle) {
  const side = (Math.round(angle / TURN * SIDES) % SIDES + SIDES) % SIDES;
  if (plant.crowns) return plant.crowns[side];
  if (!known.has(plant)) known.set(plant, []);
  return known.get(plant)[side] ??= find(plant, kind, side);
}

/** The triangles of a crown, seen from the front: [right, up] of three corners each. */
function leavesOf({ solid: { position, tint, shadow } }, angle) {
  const c = Math.cos(angle), s = Math.sin(angle), corners = [];
  for (let i = 0; i < shadow.length; i += 3) {
    const part = tint[shadow[i] * 4 + 2];
    if (part !== WOOD && part !== SNOW) for (const k of [shadow[i], shadow[i + 1], shadow[i + 2]]) corners.push([position[k * 3] * c + position[k * 3 + 2] * s, position[k * 3 + 1]]);
  }
  return corners;
}

/** Joins points with round arcs that swing out to the right of the way. last: where the line ends, if it is not closed. */
const arcs = (knots, last) => knots.flatMap(([x, y], i) => {
  const next = knots[i + 1] ?? last ?? knots[0];
  return Array.from({ length: STEPS }, (_, step) => { const t = step / STEPS, out = 4 * t * (1 - t) * BULGE; return [x + (next[0] - x) * t + (next[1] - y) * out, y + (next[1] - y) * t - (next[0] - x) * out]; });
});

/** One cushion for every layer of the crown: arcs above, a flat bow below, and more of it on one side of the stem than on the other. */
function cushions(corners, height) {
  const ups = corners.map(([, up]) => up), low = Math.min(...ups), high = Math.max(...ups), count = Math.max(2, Math.round((high - low) / (TIER[0] + TIER[1] * height))), step = (high - low) / count;
  const outlines = [], free = [];
  let below = 0;
  for (let i = 0; i < count; i++) {
    const bottom = low + step * i, thick = step * THICK, wide = corners.filter(([, up]) => up >= bottom && up <= bottom + step).map(([right]) => right);
    if (!wide.length) continue;
    const left = Math.min(...wide) * (i % 2 ? 1 : LESS), right = Math.max(...wide) * (i % 2 && i < count - 1 ? LESS : 1), middle = (left + right) / 2, half = (right - left) / 2;
    const n = Math.min(Math.max(Math.round(half * 2 / (ARC[0] + ARC[1] * height)), 3), 5), knots = [];
    for (let k = 0; k < n; k++) { const a = (k + .12 * Math.sin(k * 2.4 + i)) / n * Math.PI; knots.push([middle + half * Math.cos(a), bottom + thick * (.25 + .75 * Math.sin(a))]); }
    const end = [left, bottom + thick * .25];
    outlines.push([...arcs(knots, end), end, [middle - half * .6, bottom + thick * .06], [middle, bottom], [middle + half * .6, bottom + thick * .06]]);
    free.push([below, bottom]);
    below = bottom + thick;
  }
  return { outlines, free };
}

/** A cloud around everything that hangs together. */
function clouds(corners, height) {
  const cell = height / CELLS, half = Math.ceil(Math.max(...corners.map(([right]) => Math.abs(right))) / cell + EDGE), W = half * 2, H = Math.ceil(height * 1.1 / cell) + EDGE * 2, field = new Float32Array(W * H);
  const place = ([right, up]) => [right / cell + half, up / cell + EDGE];
  for (let i = 0; i < corners.length; i += 3) fill(field, W, place(corners[i]), place(corners[i + 1]), place(corners[i + 2]));
  for (let k = 0; k < 3; k++) { blur(field, H, W, W, 1); blur(field, W, H, 1, W); }
  const shapes = contour((i, j) => field[j * W + i], W, H, INSIDE).map(line => {
    const shape = line.map(([i, j]) => [(i - half) * cell, (j - EDGE) * cell]), area = shape.reduce((sum, [x, y], i) => { const [p, q] = shape[(i + 1) % shape.length]; return sum + x * q - y * p; }, 0) / 2;
    return { shape: area > 0 ? shape : shape.reverse(), size: Math.abs(area) };                                       // all of them run counterclockwise
  }), most = Math.max(...shapes.map(({ size }) => size)), outlines = shapes.filter(({ size }) => size > most * SMALL).map(({ shape }) => cloud(shape, height));
  const ups = outlines.flat().map(([, up]) => up), low = Math.min(...ups);
  return { outlines, free: [[0, low + (Math.max(...ups) - low) * STEM]] };
}

/** Lays arcs along a closed line. No two of them are quite as long. */
function cloud(shape, height) {
  const ends = [0];
  shape.forEach(([x, y], i) => { const [p, q] = shape[(i + 1) % shape.length]; ends.push(ends[i] + Math.hypot(p - x, q - y)); });
  const long = ends.at(-1), count = Math.max(5, Math.round(long / (ARC[0] + ARC[1] * height)));
  let k = 0;
  return arcs(Array.from({ length: count }, (_, i) => {
    const way = (i + .24 + .22 * Math.sin(i * 2.4)) / count * long;
    while (k < shape.length - 1 && ends[k + 1] < way) k++;
    const [x, y] = shape[k], [p, q] = shape[(k + 1) % shape.length], t = (way - ends[k]) / (ends[k + 1] - ends[k] || 1);
    return [x + (p - x) * t, y + (q - y) * t];
  }));
}

/** Marks the cells of a grid that lie in a triangle. */
function fill(field, W, [ax, ay], [bx, by], [cx, cy]) {
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 1e-3) return;
  for (let y = Math.ceil(Math.min(ay, by, cy)); y <= Math.max(ay, by, cy); y++) for (let x = Math.ceil(Math.min(ax, bx, cx)); x <= Math.max(ax, bx, cx); x++) {
    const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area, v = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
    if (u >= 0 && v >= 0 && u + v <= 1 && y >= 0) field[y * W + x] = 1;
  }
}

/** Blurs a grid in one direction: `count` lines with `long` cells each. next, step: from one line to the next, and from one cell to the next. */
function blur(field, count, long, next, step) {
  const line = new Float32Array(long);
  for (let a = 0; a < count; a++) {
    let sum = 0;
    for (let b = 0; b < long; b++) line[b] = field[a * next + b * step];
    for (let b = 0; b < SOFT; b++) sum += line[b];
    for (let b = 0; b < long; b++) {
      sum += (b + SOFT < long ? line[b + SOFT] : 0) - (b > SOFT ? line[b - SOFT - 1] : 0);
      field[a * next + b * step] = sum / (SOFT * 2 + 1);
    }
  }
}
