// Chooses the lines an engineer would draw for a model: few, long, and only where they say something.
// Plain arrays in, plain arrays out, because this runs in the background worker right after a piece is unpacked.
//
// The result is one table of numbers that goes to the graphics card as it is (see ribbons.js), the farthest visible lines first.
import { edgeLines } from './edges.js';

/** One row per straight piece of a line: 8 numbers for its two ends (x, y, z, meters along the line), the length of the whole line, its reach, and 8 bytes. */
export const ROW = 12;
/** What a line is. An edge knows its two faces, so the outside can be drawn heavier than the inside. */
export const KIND = { edge: 0, plain: 1, axis: 2, note: 3, fine: 4 };
/** A line is left out when it would be shorter than this on the screen, or closer to a longer one beside it. In thousandths of the picture's height. */
const SHORT = 13, CLOSE = 7;

/** Two small numbers for a direction (an octahedron, folded flat). */
function fold([x, y, z]) {
  const sum = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / sum, v = z / sum;
  if (y < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)];
  return [Math.round((u * .5 + .5) * 255), Math.round((v * .5 + .5) * 255)];
}

/** Collects lines and packs them into the table. */
export class LineTable {
  constructor(room = 1024) { this.rows = 0; this.make(room); }

  make(room) {
    const floats = new Float32Array(room * ROW);
    if (this.floats) floats.set(this.floats.subarray(0, this.rows * ROW));
    this.floats = floats; this.bytes = new Uint8Array(floats.buffer); this.room = room;
  }

  /**
   * points: [x, y, z, ...]. weight: 0 to 1, how heavy the line is. begin: 0 to 1, when it is drawn while the island draws itself.
   * reach: the line can be seen from up to (reach * size of one meter on the screen at one meter distance) meters away.
   */
  add(points, { kind = KIND.plain, weight = .5, begin = .5, seed = 0, reach, length, left, right } = {}) {
    if (length === undefined) { length = 0; for (let i = 3; i < points.length; i += 3) length += Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2], points[i + 2] - points[i - 1]); }
    const faces = left ? [...fold(left), ...fold(right)] : [0, 0, 0, 0], look = [kind, Math.round(seed * 255), Math.round(weight * 255), Math.round(begin * 255)];
    for (let i = 3, way = 0; i < points.length; i += 3) {
      if (this.rows === this.room) this.make(this.room * 2);
      const at = this.rows++ * ROW, next = way + Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2], points[i + 2] - points[i - 1]);
      this.floats.set([points[i - 3], points[i - 2], points[i - 1], way, points[i], points[i + 1], points[i + 2], next, length, reach ?? length / SHORT], at);
      this.bytes.set(look, at * 4 + 40);
      this.bytes.set(faces, at * 4 + 44);
      way = next;
    }
    return this;
  }

  /** The finished table, sorted by reach. */
  done() {
    const { floats, rows } = this, order = Array.from({ length: rows }, (_, i) => i).sort((a, b) => floats[b * ROW + 9] - floats[a * ROW + 9] || a - b), out = new Float32Array(rows * ROW);
    order.forEach((from, to) => out.set(floats.subarray(from * ROW, (from + 1) * ROW), to * ROW));
    return out;
  }
}

/** The point halfway (or at another part) along a line, and its direction there. */
function along({ points, length }, part) {
  let rest = length * part, i = 3, l = 0;
  for (; i < points.length; i += 3) {
    l = Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2], points[i + 2] - points[i - 1]);
    if (rest <= l || i === points.length - 3) break;
    rest -= l;
  }
  const t = Math.min(rest / l, 1), mix = k => points[i - 3 + k] + (points[i + k] - points[i - 3 + k]) * t;
  return [mix(0), mix(1), mix(2), (points[i] - points[i - 3]) / l, (points[i + 1] - points[i - 2]) / l, (points[i + 2] - points[i - 1]) / l];
}

/**
 * Remembers lines and tells how close the next one comes to a longer one that runs beside it. Boards, frames and rounded corners give many
 * lines side by side; from far away only the first of them should be left. Three grids, from small cells to large, keep the search short.
 */
class Neighbors {
  constructor() { this.levels = [.08, .28, 1].map(size => ({ size, cells: new Map() })); }

  key(x, y, z) { return (x + 8192) * 67108864 + (y + 512) * 16384 + z + 8192; }

  remember(line) {
    for (const { size, cells } of this.levels) for (let n = Math.min(Math.ceil(line.length / size), 160), i = 0; i <= n; i++) {
      const spot = along(line, i / n), key = this.key(Math.floor(spot[0] / size), Math.floor(spot[1] / size), Math.floor(spot[2] / size)), cell = cells.get(key);
      if (cell) cell.push(spot); else cells.set(key, [spot]);
    }
  }

  /** Meters to the closest line beside this one, or 1 if there is none within a meter. */
  gap(line) {
    let widest = 0;
    for (const part of [.2, .5, .8]) {
      const [x, y, z, dx, dy, dz] = along(line, part);
      let closest = 1;
      for (const { size, cells } of this.levels) {
        const i = Math.floor(x / size), j = Math.floor(y / size), k = Math.floor(z / size);
        for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (let c = k - 1; c <= k + 1; c++) for (const s of cells.get(this.key(a, b, c)) ?? []) {
          if (Math.abs(dx * s[3] + dy * s[4] + dz * s[5]) < .95) continue;
          const px = s[0] - x, py = s[1] - y, pz = s[2] - z, ahead = px * dx + py * dy + pz * dz;
          if (Math.abs(ahead) < size) closest = Math.min(closest, Math.hypot(px - dx * ahead, py - dy * ahead, pz - dz * ahead));
        }
        if (closest < size) break;
      }
      widest = Math.max(widest, closest);
    }
    return widest;
  }
}

/** If a closed line is a circle: { center, normal, radius }. */
export function circleOf({ points, closed }) {
  const n = points.length / 3 - 1, center = [0, 0, 0], normal = [0, 0, 0];
  if (!closed || n < 7) return null;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) center[k] += points[i * 3 + k] / n;
  const from = (i, k) => points[i * 3 + k] - center[k];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const p = (k + 1) % 3, q = (k + 2) % 3; normal[k] += from(i, p) * from(i + 1, q) - from(i, q) * from(i + 1, p); }
  const size = Math.hypot(...normal), radii = Array.from({ length: n }, (_, i) => Math.hypot(from(i, 0), from(i, 1), from(i, 2))), radius = radii.reduce((a, b) => a + b) / n;
  const flat = Array.from({ length: n }, (_, i) => Math.abs(from(i, 0) * normal[0] + from(i, 1) * normal[1] + from(i, 2) * normal[2]) / size);
  return radii.every(r => Math.abs(r - radius) < radius * .06) && flat.every(d => d < radius * .06) ? { center, normal: normal.map(v => v / size), radius } : null;
}

/** Two dash-dotted lines through a circle, as every engineer draws them. */
function axes({ center, normal, radius }) {
  const [x, y, z] = normal, level = Math.hypot(x, z) > .3 ? [z, 0, -x] : [1, 0, 0], size = Math.hypot(...level), u = level.map(v => v / size);
  const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]], out = radius * 1.28 + .08;
  return [u, v].map(d => [-1, 1].flatMap(s => center.map((c, k) => c + d[k] * out * s)));
}

/** All lines of an unpacked piece, as a table (see ROW). seed: a number that differs from piece to piece. */
export function findLines(piece, seed = 1) {
  const table = new LineTable(), neighbors = new Neighbors(), circles = [], lines = edgeLines(piece);
  lines.forEach((line, i) => {
    const gap = neighbors.gap(line), reach = Math.min(line.length / SHORT, gap / CLOSE), dice = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1;
    if (gap < .015) return;                            // the same line twice
    neighbors.remember(line);
    table.add(line.points, { ...line, kind: KIND.edge, reach, seed: dice, weight: Math.min(.35 + line.length * .14, 1), begin: .25 + .5 * dice });
    const circle = line.length > 1.2 && line.length < 40 ? circleOf(line) : null;
    if (!circle || circles.some(({ center }) => Math.hypot(...center.map((c, k) => c - circle.center[k])) < circle.radius * .3)) return;
    circles.push(circle);
    for (const points of axes(circle)) table.add(points, { kind: KIND.axis, weight: .4, seed: dice, begin: .8, reach: circle.radius / SHORT });
  });
  return table.done();
}
