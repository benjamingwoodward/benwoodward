// The table that all lines of the drawing are kept in. It goes to the graphics card as it is (see ribbons.js).
// No three.js in here, because the background worker fills such tables too.

/**
 * One row per straight piece of a line, 12 numbers:
 *   the start (x, y, z) and how many meters along the line it is, the end in the same way,
 *   the length of the whole line, its reach, how it looks, and which way the faces on both sides look (both packed into one number).
 * A stroke of a letter or a tree keeps the point it belongs to instead (x, y, z), then where it starts and ends on the sheet: right, up, right, up, and
 * nothing. A tree is filled. Therefore each of its strokes also knows how high above the foot its middle is, instead of the two faces.
 */
export const ROW = 12;
/** What a line is. Edges and soft edges (rocks, leaves) know their two faces, so outlines can be told from the rest. An axis is dash-dotted, a note belongs to a text. */
export const KIND = { edge: 0, soft: 1, plain: 2, axis: 3, note: 4 };
/** A line is left out where it would be shorter than SHORT on the screen, or closer than CLOSE to a longer one beside it. In thousandths of the picture's height. */
export const SHORT = 16, CLOSE = 10;

const FEW = 9000, SMALL = 40;                          // a table with fewer rows than that, or not so many meters wide, is not divided any more
const SPARSE = 2400, WIDE = 130;                       // but one that is so many meters wide is, as long as it has so many rows: from everywhere on the island one is in the middle of it, and then all of it would be drawn

/** A direction as a number: an octahedron folded flat, 6 bits for each of its two sides. Directions along x, y and z stay exact. */
function fold([x, y, z]) {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / sum, v = z / sum;
  if (y < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)];
  return Math.round(u * 31 + 31) + Math.round(v * 31 + 31) * 64;
}
/** The direction again, from such a number. */
export function unfold(n) {
  const u = (n % 64) / 31 - 1, v = Math.floor(n / 64) / 31 - 1, y = 1 - Math.abs(u) - Math.abs(v), [x, z] = y < 0 ? [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)] : [u, v], l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
}
const seven = value => Math.round(Math.min(Math.max(value, 0), 1) * 127);
const lookOf = (kind, seed, weight, begin) => kind + 8 * (seven(seed) + 128 * (seven(weight) + 128 * seven(begin)));

function lengthOf(points) {
  let sum = 0;
  for (let i = 3; i < points.length; i += 3) sum += Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2], points[i + 2] - points[i - 1]);
  return sum;
}

export class LineTable {
  constructor(room = 1024) { this.rows = 0; this.floats = new Float32Array(room * ROW); }

  /** The rows that are in use, as they came. */
  get filled() { return this.floats.subarray(0, this.rows * ROW); }

  makeRoom(count) {
    if ((this.rows + count) * ROW <= this.floats.length) return;
    const larger = new Float32Array(Math.max(this.floats.length * 2, (this.rows + count) * ROW));
    larger.set(this.filled);
    this.floats = larger;
  }

  /**
   * points: [x, y, z, ...]. weight: 0 to 1, how heavy the line is. begin: 0 to 1, when it is drawn while the island draws itself. seed: 0 to 1.
   * reach: the line can be seen while reach * (size of one meter on the screen) > 1. left, right: where the faces beside an edge look.
   */
  add(points, { kind = KIND.plain, weight = .5, begin = .5, seed = 0, length = lengthOf(points), reach = length / SHORT, left, right } = {}) {
    const look = lookOf(kind, seed, weight, begin), faces = left ? fold(left) + 4096 * fold(right) : 0;
    this.makeRoom(points.length / 3);
    for (let i = 3, way = 0; i < points.length; i += 3) {
      const next = way + Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2], points[i + 2] - points[i - 1]);
      this.floats.set([points[i - 3], points[i - 2], points[i - 1], way, points[i], points[i + 1], points[i + 2], next, length, reach, look, faces], this.rows++ * ROW);
      way = next;
    }
    return this;
  }

  /** One straight stroke of a text at the point [x, y, z]. from, to: [right, up], in meters on the sheet. The text always faces the reader. middle: only for trees. */
  stroke(point, from, to, { weight = .5, begin = .9, reach, middle = 0 }) {
    this.makeRoom(1);
    this.floats.set([...point, ...from, ...to, 0, Math.hypot(to[0] - from[0], to[1] - from[1]), reach, lookOf(KIND.note, 0, weight, begin), middle], this.rows++ * ROW);
  }

  /** Adds the rows of another table. */
  append(rows) {
    this.makeRoom(rows.length / ROW);
    this.floats.set(rows, this.rows * ROW);
    this.rows += rows.length / ROW;
    return this;
  }

  /** The same with the lines of something that stands elsewhere. The matrix moves and turns them: 16 numbers, column by column. No strokes. */
  appendAt(rows, [a, b, c, , d, e, f, , g, h, i, , x, y, z]) {
    const from = this.rows * ROW, { floats } = this.append(rows), turn = ([u, v, w]) => [a * u + d * v + g * w, b * u + e * v + h * w, c * u + f * v + i * w];
    for (let row = from; row < this.rows * ROW; row += ROW) {
      for (const end of [row, row + 4]) floats.set(turn(floats.subarray(end, end + 3)).map((v, k) => v + [x, y, z][k]), end);
      const faces = floats[row + 11];
      if (floats[row + 10] % 8 < KIND.plain) floats[row + 11] = fold(turn(unfold(faces % 4096))) + 4096 * fold(turn(unfold(Math.floor(faces / 4096))));
    }
    return this;
  }

  /** The finished table, or only these rows of it. What can be seen from farthest away comes first, so that distance only shortens the list. */
  done(some = this.numbers()) {
    const { floats } = this, out = new Float32Array(some.length * ROW), MANY = 1 << 20;
    const order = Float64Array.from(some, i => -Math.round(Math.min(floats[i * ROW + 9], 400) * 1e4) * MANY + i).sort();      // reach and row in one number: sorting numbers is fast
    for (let i = 0; i < order.length; i++) for (let from = ((order[i] % MANY + MANY) % MANY) * ROW, k = 0; k < ROW; k++) out[i * ROW + k] = floats[from + k];
    return out;
  }

  /** The numbers of all rows. */
  numbers() { return Uint32Array.from({ length: this.rows }, (_, i) => i); }

  /** Divides these rows into two groups, each for its own part of the island. Returns nothing if they are few enough, or close together. */
  halves(some, sparse = SPARSE, broad = WIDE) {
    const { floats } = this, { length } = some;
    if (length < sparse) return null;
    // plain loops: for...of and filter() take four times as long on a fresh page, and there are a hundred thousand rows
    const [x, z] = [0, 2].map(k => {
      let low = Infinity, high = -Infinity, sum = 0;
      for (let n = 0; n < length; n++) { const v = floats[some[n] * ROW + k]; low = Math.min(low, v); high = Math.max(high, v); sum += v; }
      return { k, wide: high - low, middle: sum / length };
    }), { k, wide, middle } = x.wide > z.wide ? x : z;
    if (wide < (length < FEW ? broad : SMALL)) return null;
    const less = new Uint32Array(length), more = new Uint32Array(length);
    let l = 0, m = 0;
    for (let n = 0; n < length; n++) if (floats[some[n] * ROW + k] < middle) less[l++] = some[n]; else more[m++] = some[n];
    return [less.subarray(0, l), more.subarray(0, m)];
  }
  /** The numbers of all rows in groups. None of them has more than twice `sparse` rows, or it is less than `broad` meters wide. */
  parts(sparse, broad, some = this.numbers()) { return this.halves(some, sparse, broad)?.flatMap(half => this.parts(sparse, broad, half)) ?? [some]; }
}
