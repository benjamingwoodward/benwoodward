// From afar a place is one single shape instead of many pieces. The background worker puts it together: whatever can move is at rest, and
// corners that lie close together, face the same way and have the same color become one. So a whole place costs one call to the
// graphics card, and nobody can see from there that its boards have lost their rounded edges.
// Plain arrays, no three.js.
import { findWalls } from './walls.js';

/** Which kind of number each list holds, and how many of them belong to a corner. */
const LISTS = { position: [Float32Array, 3], normal: [Int8Array, 4], tint: [Uint8Array, 4], sky: [Uint8Array, 4], lamp: [Uint8Array, 4], way: [Int8Array, 4], coat: [Int16Array, 2] };
const DIRECTIONS = ['normal', 'way'];
const SIGN = 16, LETTERS = .08;                        // the material of letters, see materials.js. Nobody could read them any more if larger cells than this swallowed them

/** All pieces in one list of corners and triangles, each where it rests. A piece can be there several times. facts: see factsOf in place.js. */
function gather(pieces, facts) {
  const chosen = pieces.flatMap((piece, i) => facts[i].rests.map(matrix => ({ piece, matrix, count: piece.position.length / 3 })));
  const corners = chosen.reduce((n, { count }) => n + count, 0), all = { starts: [0] };
  for (const [name, [List, size]] of Object.entries(LISTS)) if (chosen.every(({ piece }) => piece[name])) all[name] = new List(corners * size);
  pieces.forEach(({ index }, i) => all.starts.push(all.starts[i] + index.length * facts[i].rests.length));
  all.index = new Uint32Array(all.starts.at(-1));
  let corner = 0, at = 0;
  for (const { piece, matrix, count } of chosen) {
    for (const name in LISTS) all[name]?.set(piece[name], corner * LISTS[name][1]);
    move(all, corner, count, matrix);
    for (let i = 0; i < piece.index.length; i++) all.index[at++] = piece.index[i] + corner;
    corner += count;
  }
  return all;
}

/** Moves some of the corners from their own space to where they rest on the island. m: 16 numbers, column by column. */
function move(all, from, count, m) {
  const { position: p } = all, size = Math.hypot(m[0], m[1], m[2]) || 1;
  for (let k = from * 3; k < (from + count) * 3; k += 3) {
    const x = p[k], y = p[k + 1], z = p[k + 2];
    for (let a = 0; a < 3; a++) p[k + a] = m[a] * x + m[4 + a] * y + m[8 + a] * z + m[12 + a];
  }
  for (const name of DIRECTIONS) if (all[name]) for (let d = all[name], k = from * 4; k < (from + count) * 4; k += 4) {
    const x = d[k], y = d[k + 1], z = d[k + 2];
    for (let a = 0; a < 3; a++) d[k + a] = Math.round((m[a] * x + m[4 + a] * y + m[8 + a] * z) / size);
  }
}

/** The way a corner faces, as a small number: one of 26 ways, or only one of six if edges do not matter any more. */
const facing = (x, y, z, six) => {
  if (!six) return Math.round(x / 127) + 1 | Math.round(y / 127) + 1 << 2 | Math.round(z / 127) + 1 << 4;
  const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z);
  return b >= a && b >= c ? +(y > 0) : a >= c ? 2 + (x > 0) : 4 + (z > 0);
};
/**
 * For every corner the first one that is like it: in the same cell of space, facing the same way, with the same color and material.
 * letters: the largest cells for the corners of letters. six: look at the way it faces only roughly.
 */
function twinsOf({ position, normal, tint }, cell, { letters = cell, six = false } = {}) {
  const count = position.length / 3, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < count * 3; i++) { low[i % 3] = Math.min(low[i % 3], position[i]); high[i % 3] = Math.max(high[i % 3], position[i]); }
  const least = Math.max(...high.map((h, a) => (h - low[a]) / 1023)), size = Math.max(cell, least), small = Math.max(Math.min(cell, letters), least);              // ten bits per axis have to be enough
  const step = (i, a) => (position[i * 3 + a] - low[a]) / (tint[i * 4 + 3] === SIGN ? small : size) | 0;
  const cells = new Int32Array(count), kinds = new Int32Array(count), first = new Uint32Array(count);
  for (let i = 0, k = 0; i < count; i++, k += 4) {
    cells[i] = step(i, 0) | step(i, 1) << 10 | step(i, 2) << 20;
    kinds[i] = facing(normal[k], normal[k + 1], normal[k + 2], six) | tint[k] >> 5 << 6 | tint[k + 1] >> 5 << 9 | tint[k + 2] >> 5 << 12 | tint[k + 3] << 15;
  }
  const bits = Math.ceil(Math.log2(count + 1)) + 1, slots = new Int32Array(1 << bits).fill(-1);
  for (let i = 0; i < count; i++) {                    // a hash table
    let at = Math.imul(Math.imul(cells[i], 0x9E3779B1) ^ kinds[i], 0x85EBCA6B) >>> 32 - bits;
    while (slots[at] >= 0 && (cells[slots[at]] !== cells[i] || kinds[slots[at]] !== kinds[i])) at = at + 1 & slots.length - 1;
    if (slots[at] < 0) slots[at] = i;
    first[i] = slots[at];
  }
  return first;
}

/** The triangles that are left when twins become one. starts: where each piece begins in the list, and where the last one ends. */
function thin({ index, starts = [0, index.length] }, first) {
  const left = new Uint32Array(index.length), moved = [0];
  let n = 0, i = 0;
  for (const end of starts.slice(1)) {
    for (; i < end; i += 3) {
      const a = first[index[i]], b = first[index[i + 1]], c = first[index[i + 2]];
      if (a !== b && b !== c && c !== a) { left[n++] = a; left[n++] = b; left[n++] = c; }
    }
    moved.push(n);
  }
  return { index: left.subarray(0, n), starts: moved };
}

const SLICES = 8, THICK = 1500, STEPS = 1024;          // a list with so many triangles is cut into slices, and its triangles are sorted this finely
/**
 * Sorts a list of triangles from one end of the shape to the other and cuts it into slices with as many triangles each. A shape can be as large as half a village, and the car stands in
 * the middle of it. So the slices beside the picture can be left out. Returns nothing, or { starts, boxes }: where each slice begins, and between which corners it lies, six numbers each.
 */
function slice(index, position, phone) {
  const many = index.length / 3, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  if (many < THICK) return null;
  for (let i = 0; i < index.length; i++) for (let k = 0; k < 3; k++) { const v = position[index[i] * 3 + k]; if (v < low[k]) low[k] = v; if (v > high[k]) high[k] = v; }
  const k = high[0] - low[0] > high[2] - low[2] ? 0 : 2, steps = new Uint16Array(many), from = new Uint32Array(STEPS + 1), sorted = new index.constructor(index.length);
  for (let t = 0; t < many; t++) {
    const middle = (position[index[t * 3] * 3 + k] + position[index[t * 3 + 1] * 3 + k] + position[index[t * 3 + 2] * 3 + k]) / 3;
    steps[t] = Math.min(STEPS - 1, (middle - low[k]) / (high[k] - low[k]) * STEPS);
    from[steps[t] + 1]++;
  }
  for (let i = 0; i < STEPS; i++) from[i + 1] += from[i];
  for (let t = 0; t < many; t++) { const to = from[steps[t]]++ * 3; for (let c = 0; c < 3; c++) sorted[to + c] = index[t * 3 + c]; }
  index.set(sorted);
  function bounds(n, finer) {
    const starts = Array.from({ length: n + 1 }, (_, i) => Math.round(many * i / n) * 3), boxes = new Float32Array(n * 6);
    for (let s = 0; s < n; s++) {
      const box = boxes.subarray(s * 6, s * 6 + 6).fill(Infinity, 0, 3).fill(-Infinity, 3);
      if (finer) {
        // Combine four consecutive boxes instead of reading every corner twice.
        for (let i = 4 * s; i < 4 * (s + 1); i++) for (let c = 0; c < 3; c++) {
          box[c] = Math.min(box[c], finer.boxes[i * 6 + c]);
          box[c + 3] = Math.max(box[c + 3], finer.boxes[i * 6 + c + 3]);
        }
      } else {
        for (let i = starts[s]; i < starts[s + 1]; i++) for (let c = 0; c < 3; c++) { const v = position[index[i] * 3 + c]; if (v < box[c]) box[c] = v; if (v > box[c + 3]) box[c + 3] = v; }
      }
    }
    return { starts, boxes, finer };
  }
  // On a narrow screen a whole street can stand beside the picture.
  // If even a single slice is large, keep finer bounds on the same indices.
  const finer = phone && many >= SLICES * THICK ? bounds(SLICES * 4) : undefined;
  return bounds(SLICES, finer);
}

/** The same piece with shorter lists of triangles behind the first one, one for each of these cells. `lists` is how many numbers each of them has. still: it never moves, so its lists come in slices. */
export function lighten(piece, cells, still, phone = false) {
  const lists = [piece.index];
  for (const cell of cells) lists.push(thin({ index: lists.at(-1) }, twinsOf(piece, cell, { letters: LETTERS })).index);
  const slices = still ? lists.map(list => slice(list, piece.position, phone)) : null;
  const lengths = lists.map(({ length }) => length), index = new piece.index.constructor(lengths.reduce((sum, n) => sum + n));
  let at = 0;
  for (const list of lists) { index.set(list, at); at += list.length; }
  return { ...piece, index, lists: lengths, slices };
}

/**
 * pieces: from unpackPieces, with what drawPiece in painter.js adds. facts: see factsOf in place.js.
 * cells: sizes in meters, from small to large. Corners this close become one: with the first size for a place across the valley, with the second for the view from the air and for mirrors, with the third for the far side of the island.
 * Returns a shape like the pieces, in island coordinates. Its triangles for the first size come first; `whole` is how many numbers they have.
 * starts: for every size where each piece begins, so that nobody has to draw a whole place who sees only a part of it. walls: see findWalls in walls.js.
 */
export function joinPieces(pieces, facts, cells) {
  const all = gather(pieces, facts), lists = [];
  cells.forEach((cell, i) => lists.push(thin(lists.at(-1) ?? all, twinsOf(all, cell, { six: i > 1 }))));
  const whole = lists[0].index.length, length = lists.reduce((sum, { index }) => sum + index.length, 0);

  // keep only the corners that are still in use
  const place = new Int32Array(all.position.length / 3).fill(-1), kept = [];
  for (const { index } of lists) for (const i of index) if (place[i] < 0) { place[i] = kept.length; kept.push(i); }
  const joined = { whole, starts: [], walls: findWalls(pieces.filter((_, i) => facts[i].node === 'static')), index: new (kept.length > 65535 ? Uint32Array : Uint16Array)(length) };
  let from = 0;
  for (const { index, starts } of lists) {
    joined.starts.push(starts.map(at => from + at));
    index.forEach((i, k) => { joined.index[from + k] = place[i]; });
    from += index.length;
  }
  for (const name in LISTS) {
    if (!all[name]) continue;
    const [List, size] = LISTS[name], old = all[name], to = joined[name] = new List(kept.length * size);
    kept.forEach((i, n) => { for (let k = 0; k < size; k++) to[n * size + k] = old[i * size + k]; });
  }
  return joined;
}
