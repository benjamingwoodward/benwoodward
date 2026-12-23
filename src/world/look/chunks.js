// Sorts strokes into chunks. A chunk is a group of neighbors that face the same way: it can be skipped as a whole when it is out of the picture
// or turned away. The strokes that are seen from farthest away come first, so distance only shortens the list. No three.js here.
import { FLOATS, lengthOf, liftByte, widthOf, WORDS } from './pack.js';

/** What is known about a chunk, number by number. first, count: its strokes. x, y, z, step: the corner of its box and how finely it is divided.
    middle, radius: a ball around it. facing, low, limit: they tell whether it is turned away, see `collect` in crowd.js. samples: where it starts in `reach`. */
export const CHUNK = { first: 0, count: 1, x: 2, y: 3, z: 4, step: 5, middle: 6, radius: 9, facing: 10, low: 13, limit: 14, samples: 15, size: 16 };
/** `reach` has one byte for every so many strokes: from how far the next ones can be seen. */
export const SAMPLE = 4;
/** crowd.js draws the strokes in blocks of so many at most. `blocks` has two numbers for each: how wide the widest stroke is, and how long the longest, in meters. */
export const BROAD = 32;

const FEW = 72;                                        // groups smaller than this are put together
const BACK = Math.PI / 2 + .12;                        // a stroke that is turned away farther than this is not drawn
const SIDES = 7;                                       // the six sides of a cube, and one for what is left over

/** Gives every stroke the number of its group: a cell of the box around all, and the side of a cube it faces. */
function groupOf(count, F, cell) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < count; k++) for (let i = 0; i < 3; i++) { const v = F[k * FLOATS + i]; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; }
  const cells = lo.map((v, i) => Math.max(1, Math.round((hi[i] - v) / cell))), size = lo.map((v, i) => (hi[i] - v) / cells[i] * 1.0001 || 1), all = cells[0] * cells[1] * cells[2];
  const group = new Uint32Array(count), many = new Uint32Array(all * SIDES), into = new Uint32Array(all * SIDES);
  for (let k = 0, f = 0; k < count; k++, f += FLOATS) {
    const x = F[f + 3], y = F[f + 4], z = F[f + 5], u = Math.abs(x), v = Math.abs(y), w = Math.abs(z);
    const side = u >= v && u >= w ? (x < 0 ? 0 : 1) : v >= w ? (y < 0 ? 2 : 3) : z < 0 ? 4 : 5;
    const at = (((F[f] - lo[0]) / size[0] | 0) * cells[1] + ((F[f + 1] - lo[1]) / size[1] | 0)) * cells[2] + ((F[f + 2] - lo[2]) / size[2] | 0);
    many[group[k] = at * SIDES + side]++;
  }
  // what is left over in a cell shares one group. If that is still small, it joins the one before
  let last = -1;
  for (let c = 0; c < all * SIDES; c += SIDES) {
    let left = 0;
    for (let s = c; s < c + 6; s++) if (many[s] < FEW) left += many[s];
    const home = left >= FEW || last < 0 ? c + 6 : last;
    for (let s = c; s < c + 6; s++) into[s] = many[s] < FEW ? home : s;
    if (left) last = home;
  }
  for (let k = 0; k < count; k++) group[k] = into[group[k]];
  return { group, groups: all * SIDES };
}

/** The strokes in the order of their groups, those with the longest reach first. Sorted by counting, so it takes no longer than reading them twice. */
function sorted(count, W, group, groups) {
  const start = new Uint32Array(257), byReach = new Uint32Array(count), from = new Uint32Array(groups + 1), order = new Uint32Array(count);
  for (let k = 0; k < count; k++) { start[256 - (W[k * WORDS] >>> 24)]++; from[group[k] + 1]++; }
  for (let i = 0; i < 256; i++) start[i + 1] += start[i];
  for (let i = 0; i < groups; i++) from[i + 1] += from[i];
  for (let k = 0; k < count; k++) byReach[start[255 - (W[k * WORDS] >>> 24)]++] = k;
  const next = from.slice();
  for (let k = 0; k < count; k++) { const s = byReach[k]; order[next[group[s]]++] = s; }
  return { order, from };
}

/**
 * strokes: a collection from pack.js. cell: the size of a chunk in meters.
 * Returns { count, a, b, rough, chunks, reach, blocks }: four and two words per stroke for the graphics card, one for the processor (x, z, y and the width, 8 bits
 * each), CHUNK.size numbers per chunk, and see SAMPLE and BROAD.
 */
export function makeChunks({ count, floats: F, words: W }, { cell = 7 } = {}) {
  if (!count) return null;
  const { group, groups } = groupOf(count, F, cell), { order, from } = sorted(count, W, group, groups);
  const a = new Uint32Array(count * 4), b = new Uint32Array(count * 2), rough = new Uint32Array(count), rows = [], reach = [], blocks = [];
  for (let g = 0; g < groups; g++) {
    const first = from[g], end = from[g + 1];
    if (first === end) continue;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], facing = [0, 0, 0];
    let low = Infinity, spread = 1, radius = 0;
    for (let k = first; k < end; k++) {
      const f = order[k] * FLOATS;
      for (let i = 0; i < 3; i++) { const v = F[f + i]; if (v < lo[i]) lo[i] = v; if (v > hi[i]) hi[i] = v; facing[i] += F[f + 3 + i]; }
    }
    const step = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], .01) / 4095, middle = lo.map((v, i) => (v + hi[i]) / 2), l = Math.hypot(...facing) || 1, [u, v, w] = facing.map(c => c / l);
    for (let k = first; k < end; k++) {
      const f = order[k] * FLOATS, q = order[k] * WORDS, x = F[f], y = F[f + 1], z = F[f + 2], nx = F[f + 3], ny = F[f + 4], nz = F[f + 5], shape = W[q + 1];
      low = Math.min(low, x * u + y * v + z * w);
      spread = Math.min(spread, nx * u + ny * v + nz * w);
      radius = Math.max(radius, Math.hypot(x - middle[0], y - middle[1], z - middle[2]) + lengthOf(shape) / 2);
      const i = Math.round((x - lo[0]) / step), j = Math.round((y - lo[1]) / step), h = Math.round((z - lo[2]) / step);
      // what rounding moves along the normal goes into the lift, so that strokes keep lying on each other in the right order
      const lift = F[f + 6] + (x - lo[0] - i * step) * nx + (y - lo[1] - j * step) * ny + (z - lo[2] - h * step) * nz;
      a[k * 4] = i | h << 12 | W[q] >>> 24 << 24;
      a[k * 4 + 1] = j | W[q] << 12;
      a[k * 4 + 2] = shape;
      a[k * 4 + 3] = W[q + 2] | liftByte(lift);
      rough[k] = i >> 4 | h >> 4 << 8 | j >> 4 << 16 | shape >>> 18 << 24;
      b[k * 2] = W[q + 3];
      b[k * 2 + 1] = W[q + 4];
    }
    rows.push(first, end - first, ...lo, step, ...middle, radius, u, v, w, low, Math.cos(Math.min(Math.PI, BACK + Math.acos(Math.max(-1, Math.min(1, spread))))), reach.length);
    for (let k = first; k < end; k += BROAD) {
      let wide = 0, long = 0;
      for (let i = k; i < Math.min(end, k + BROAD); i++) { const shape = W[order[i] * WORDS + 1]; wide = Math.max(wide, widthOf(shape)); long = Math.max(long, lengthOf(shape)); }
      blocks.push(wide, long);
      for (let i = k; i < k + BROAD; i += SAMPLE) reach.push(i < end ? W[order[i] * WORDS] >>> 24 : 0);
    }
  }
  return { count, a, b, rough, chunks: new Float32Array(rows), reach: Uint8Array.from(reach), blocks: Float32Array.from(blocks) };
}
