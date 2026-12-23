// Chooses the lines an engineer would draw for a model: few, long, and only where they say something.
// Plain arrays in, plain arrays out, because this runs in the background worker right after a piece is unpacked.
import { edgeLines } from './edges.js';
import { Neighbors } from './neighbors.js';
import { CLOSE, KIND, LineTable, SHORT } from './table.js';

/** Lines that can only be seen from closer than about 13 meters are not worth keeping: the paint arrives earlier. */
const LEAST = .0125;
/** Stone and leaves: material numbers of things without real edges. Only their outline is drawn. */
const SOFT = [5, 9];

/** If a closed line is a circle: { center, normal, radius }. */
function circleOf({ points, closed }) {
  const n = points.length / 3 - 1, center = [0, 0, 0], normal = [0, 0, 0];
  if (!closed || n < 7) return null;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) center[k] += points[i * 3 + k] / n;
  const from = (i, k) => points[i * 3 + k] - center[k];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const p = (k + 1) % 3, q = (k + 2) % 3; normal[k] += from(i, p) * from(i + 1, q) - from(i, q) * from(i + 1, p); }
  const size = Math.hypot(...normal), radii = Array.from({ length: n }, (_, i) => Math.hypot(from(i, 0), from(i, 1), from(i, 2))), radius = radii.reduce((a, b) => a + b) / n;
  const round = radii.every((r, i) => Math.abs(r - radius) < radius * .06 && Math.abs(from(i, 0) * normal[0] + from(i, 1) * normal[1] + from(i, 2) * normal[2]) / size < radius * .06);
  return round ? { center, normal: normal.map(v => v / size), radius } : null;
}

/** The two dash-dotted lines that every engineer draws through a circle. */
function axesOf({ center, normal: [x, y, z], radius }) {
  const level = Math.hypot(x, z) > .3 ? [z, 0, -x] : [1, 0, 0], size = Math.hypot(...level), u = level.map(v => v / size), v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
  return [u, v].map(d => [-1, 1].flatMap(side => center.map((c, k) => c + d[k] * side * (radius * 1.28 + .08))));
}

/** How heavy a line is drawn: walls and roofs firmly, frames lightly, and the second line of a board lighter than the first. room: meters to a longer line beside it. */
function weightOf(length, room) {
  const t = Math.min(Math.max((length - .5) / 4, 0), 1);
  return (.22 + .78 * t * t * (3 - 2 * t)) * (.45 + .55 * Math.min(room, 1));
}

/** All lines of an unpacked piece as rows of a LineTable. seed: any number that differs from piece to piece. */
export function findLines(piece, seed = 1) {
  const table = new LineTable(), neighbors = new Neighbors([LEAST * CLOSE, .3, 1]), circles = [];
  edgeLines(piece, { shortest: LEAST * SHORT }).forEach((line, i) => {
    const room = neighbors.room(line);
    if (room < LEAST * CLOSE) return;
    neighbors.remember(line);
    const dice = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1, { points, length, left, right, material } = line;
    table.add(points, { kind: SOFT.includes(material) ? KIND.soft : KIND.edge, length, left, right, seed: dice, reach: Math.min(length / SHORT, room / CLOSE), weight: weightOf(length, room), begin: .25 + .5 * dice });
    const circle = length > 1.2 && length < 40 ? circleOf(line) : null;
    if (!circle || circles.some(({ center, radius }) => Math.hypot(center[0] - circle.center[0], center[1] - circle.center[1], center[2] - circle.center[2]) < radius * .3)) return;
    circles.push(circle);
    for (const axis of axesOf(circle)) table.add(axis, { kind: KIND.axis, weight: .4, seed: dice, begin: .8, reach: circle.radius / SHORT });
  });
  return table.done();
}
