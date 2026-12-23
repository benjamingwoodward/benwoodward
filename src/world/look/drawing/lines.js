// Chooses the lines an engineer would draw for a model: few, long, and only where they say something.
// Plain arrays in, plain arrays out, because this runs in the background worker right after a piece is unpacked.
import { bigBodies, isRock, steepOnly } from './bodies.js';
import { edgeLines } from './edges.js';
import { faceWidths, markSlim } from './faces.js';
import { topsOf } from './hill.js';
import { Neighbors } from './neighbors.js';
import { findOutlines } from './outlines.js';
import { SNOW } from './snow.js';
import { CLOSE, KIND, LineTable, SHORT } from './table.js';

/** Lines that can only be seen from closer than about 13 meters are not worth keeping: the paint arrives earlier. */
const LEAST = .0125;
/** The edges of a post or a slat are only drawn where the thing itself is about this wide on the screen, in thousandths of the picture's height. */
const SLIM = 2.5;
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

const ease = (from, to, x) => { const t = Math.min(Math.max((x - from) / (to - from), 0), 1); return t * t * (3 - 2 * t); };

/**
 * All lines of an unpacked piece. seed: any number that differs from piece to piece. way: from the painter. The corners of slim faces are marked in it.
 * Returns the rows of tables: near, what is drawn in the landscape, and far, what is drawn from the air. There is more that only the island itself can
 * complete. bodies: see drawFoot in feet.js. tops: see drawHill in hill.js. drift: near lines of snow, and snow: [{ index, foot, rows }], the big bodies
 * of it with their far lines, see snow.js.
 */
export function findLines(piece, seed = 1, way = null) {
  const all = bigBodies(piece), rocks = all.filter(isRock), bodies = all.filter(body => !isRock(body)), { far, snow } = findOutlines(piece, bodies, seed);
  return {
    ...closeLines(piece, seed, way), far, bodies: steepOnly(piece, bodies.filter(({ material }) => material !== SNOW)), tops: topsOf(piece, rocks),
    snow: snow.map(({ body, rows }) => ({ index: body.index, foot: steepOnly(piece, [body])[0], rows })),
  };
}

function closeLines(piece, seed, way) {
  const near = new LineTable(), drift = new LineTable(), neighbors = new Neighbors([LEAST * CLOSE, .3, 1]), circles = [], widthOf = faceWidths(piece);
  if (way) markSlim(way, piece.position.length / 3, widthOf);

  // The best line of every bundle comes first: long, on the outside, between broad faces, and rather on top of things than below them.
  const lines = edgeLines(piece, { shortest: LEAST * SHORT });
  for (const line of lines) {
    const widths = line.corners.map(widthOf);
    line.widest = Math.max(...widths);
    line.broad = ease(.02, .22, Math.min(...widths)) * (line.bulges ? 1 : .5);
    line.score = Math.min(line.length, 6) * (.2 + line.broad) * (1 + .3 * Math.max(line.left[1] + line.right[1], 0));
  }
  lines.sort((p, q) => q.score - p.score).forEach((line, i) => {
    const room = neighbors.room(line);
    if (room < LEAST * CLOSE) return;
    neighbors.remember(line);
    const dice = Math.abs(Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453) % 1, { points, length, left, right, material, broad } = line;
    // Firm lines are the edges of the big shapes, and long lines that stand alone, such as doors and beams. Everything else is drawn lightly.
    const table = material === SNOW ? drift : near, n = points.length, straight = Math.hypot(points[n - 3] - points[0], points[n - 2] - points[1], points[n - 1] - points[2]) / length;
    const weight = .15 + .85 * ease(.4, 3, length) * Math.max(broad, .7 * ease(.45, 1, room) * ease(.985, .998, straight));
    table.add(points, { kind: SOFT.includes(material) ? KIND.soft : KIND.edge, length, left, right, seed: dice, reach: Math.min(length / SHORT, room / CLOSE, (line.widest + length * .015) / SLIM), weight, begin: .25 + .5 * dice });
    const circle = length > 1.2 && length < 40 ? circleOf(line) : null;
    if (!circle || circles.some(({ center, radius }) => Math.hypot(center[0] - circle.center[0], center[1] - circle.center[1], center[2] - circle.center[2]) < radius * .3)) return;
    circles.push(circle);
    for (const axis of axesOf(circle)) table.add(axis, { kind: KIND.axis, weight: .4, seed: dice, begin: .8, reach: circle.radius / SHORT });
  });
  return { near: near.done(), drift: drift.done() };
}
