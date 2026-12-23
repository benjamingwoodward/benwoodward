// Roof, gutter, board and snow lie close on top of each other, and each of them has outlines of its own. From the air that is one line, not four.
// So a line is left out where a longer one runs beside it, and the longer one takes the place of the outermost of them, because all the others lie under
// something. It also stays visible from as far away. Plain arrays in, plain arrays out: this runs in the background worker.
import { KIND } from './table.js';

const CLOSE = .27, PARALLEL = .96;                     // meters, and the cosine of the angle between two lines
const STEP = .5;                                       // meters: how fine a line is entered in the list of all places

/** The eye goes around the island at a distance. These are 16 directions that it looks from, as unit vectors toward the eye. */
const VIEWS = [27, 45].flatMap(tilt => Array.from({ length: 8 }, (_, i) => { const t = tilt * Math.PI / 180, a = i * Math.PI / 4; return [Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)]; }));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** From which of these directions a line is seen, one bit for each. An edge needs one face that looks at the eye, and a soft one also a face that does not. */
const seenFrom = ({ kind, left, right }) => VIEWS.reduce((bits, view, i) => { const l = dot(left, view), r = dot(right, view); return Math.max(l, r) > 0 && (kind === KIND.edge || Math.min(l, r) < 0) ? bits | 1 << i : bits; }, 0);

/** The way from a line to a point beside it. */
function away(p, { from, way, long }) {
  const d = [p[0] - from[0], p[1] - from[1], p[2] - from[2]], t = Math.min(Math.max(dot(d, way), 0), long);
  return d.map((v, i) => v - way[i] * t);
}

/** The direction in which there is nothing more: away from both faces of a line, or up from a sheet. */
function outOf({ left, right }) {
  const sum = left.map((v, i) => v + right[i]), long = Math.hypot(...sum);
  return long > .3 ? sum.map(v => v / long) : left[1] < 0 ? right : left;
}

/** lines: [{ from, to, kind, left, right, reach, weight }, ...], the first five as in table.js, with [x, y, z] each. Returns those that are worth drawing, the longest first. */
export function withoutDoubles(lines) {
  const cells = new Map(), kept = [], keyOf = (x, y, z) => (x * 4096 + y) * 4096 + z;
  for (const line of lines) {
    const d = line.to.map((v, i) => v - line.from[i]);
    line.long = Math.hypot(...d);
    line.way = d.map(v => v / line.long);
    line.bits = seenFrom(line);
    line.out = outOf(line);
    line.lift = 0;
  }
  /* a longer line, seen from everywhere where this one is seen, that runs beside it at this point */
  const besideOf = (line, p) => {
    const [x, y, z] = p.map(Math.round);
    for (let k = 0; k < 8; k++) for (const other of cells.get(keyOf(x - (k & 1), y - (k >> 1 & 1), z - (k >> 2))) ?? []) {
      if (!(line.bits & ~other.bits) && Math.abs(dot(line.way, other.way)) > PARALLEL && Math.hypot(...away(p, other)) < CLOSE) return other;
    }
    return null;
  };
  for (const line of lines.filter(({ long, bits }) => long > 0 && bits).sort((a, b) => b.long - a.long)) {
    const at = t => line.from.map((v, i) => v + line.way[i] * line.long * t);
    const points = [at(0), at(.5), at(1)], others = points.map(p => besideOf(line, p));
    if (others.every(Boolean)) {
      others.forEach((other, i) => {
        other.lift = Math.max(other.lift, dot(away(points[i], other), other.out));
        for (const key of ['reach', 'weight']) other[key] = Math.max(other[key], line[key]);
      });
      continue;
    }
    kept.push(line);
    for (let i = 0, n = Math.ceil(line.long / STEP); i <= n; i++) {
      const key = keyOf(...at(i / n).map(Math.floor)), cell = cells.get(key);
      if (!cell) cells.set(key, [line]); else if (cell.at(-1) !== line) cell.push(line);
    }
  }
  for (const line of kept) for (const end of [line.from, line.to]) line.out.forEach((v, i) => { end[i] += v * line.lift; });
  return kept;
}
