// One thing on the island as a few clean lines, seen from the side: the pictures inside the stamps of the passport and beside the places on the map. For draw-stamps.mjs.
// The lines are those of the models themselves (src/world/look/drawing), and what lies behind something is left out. Nothing here is drawn by hand.
import { bigBodies } from '../../src/world/look/drawing/bodies.js';
import { crownOf } from '../../src/world/look/drawing/crowns.js';
import { outlinesOf } from '../../src/world/look/drawing/outlines.js';
import { KIND } from '../../src/world/look/drawing/table.js';
import { join, lengthOf, outline, range, simplify } from './paper.mjs';

const SIDE = 1100, MARGIN = 6;                         // pixels: how large the picture is in which we look for what is hidden, and how much stays free around it
const SAMPLE = 1.1, GAP = 7;                           // pixels: how often a line is asked whether it is hidden, and how much of it may be hidden without a break
const FEW = 3;                                         // so many of the 8 pixels around a point have to be free, if the one under it is not
const RAD = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * pieces: of the places that are looked at, [{ position, index, tint }]. plants: from plantsOf. What is asked for:
 *   box: [west, east, low, high, north, south] in meters, what stands with its middle in there. without: boxes of the same kind that are left out again
 *   from, tilt: degrees. The eye stands in the south at 0, in the east at 90, and looks down by so much
 *   narrow, small: which bodies are too fine to be drawn, see bodies.js. least: the shortest line, as a share of the whole picture. slack: how far a line may be off, as well
 *   size: small things are looked at so many times as large, because the drawing leaves out what is finer than a hand. rim: draw around the whole thing once more, in one go
 *   most: no more lines than that. trees: how large a tree has to be, in meters, or none
 * Returns { width, height, outer, inner }: lines of [x, y] from the upper left corner, as large as the picture is wide or high at most, which is 1. outer: the outlines. inner: the folds.
 */
export function drawSubject(pieces, plants, { box, without = [], from, tilt, narrow = .35, small = 1.5, size: grown = 1, rim = true, least = .02, slack = .0022, most = 120, trees = Infinity }) {
  const [a, e] = [from * RAD, tilt * RAD], toEye = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], right = [Math.cos(a), 0, -Math.sin(a)], up = [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)];
  const inside = (p, [x0, x1, y0, y1, z0, z1]) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && p[2] >= z0 && p[2] <= z1, wanted = p => inside(p, box) && !without.some(other => inside(p, other));
  const flat = p => [dot(p, right), -dot(p, up), -dot(p, toEye)];                      // to the right, down, and away from the eye

  const faces = [], lines = [];
  pieces.forEach((model, n) => {
    const position = grown === 1 ? model.position : model.position.map(v => v * grown), piece = { ...model, position }, at = i => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
    const bodies = bigBodies(piece, { narrow, small }).filter(({ index }) => {
      const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
      for (const i of index) at(i).forEach((v, k) => { low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); });
      return wanted(low.map((v, k) => (v + high[k]) / 2 / grown));
    });
    for (const { index } of bodies) for (let i = 0; i < index.length; i += 3) faces.push([0, 1, 2].map(k => flat(at(index[i + k]))));
    for (const { from: p, to: q, kind, left, right: other } of outlinesOf(piece, bodies, n + 1)) {
      const sides = [dot(left, toEye), dot(other, toEye)], outer = Math.min(...sides) <= 1e-3;
      if (Math.max(...sides) <= 0 || kind === KIND.soft && !outer) continue;
      lines.push({ outer, points: [flat(p), flat(q)] });
    }
  });
  for (const plant of plants) {
    if (plant.high < trees || !wanted([plant.x, plant.y + plant.high / 2, plant.z])) continue;
    const crown = crownOf(plant), [x, y, far] = flat([plant.x, plant.y, plant.z]);
    if (!crown) continue;
    const ring = crown.map(([r, h]) => [x + r, y - h * Math.cos(e) / .89, far]), middle = [x, y - plant.high * .45 * Math.cos(e), far];
    ring.forEach((p, i) => faces.push([middle, ring.at(i - 1), p]));
    lines.push({ outer: true, points: [...ring, ring[0]], closer: .4 });
  }

  // ---- how far away everything is
  const all = faces.flat(), [left, top] = [0, 1].map(k => all.reduce((v, p) => Math.min(v, p[k]), Infinity)), [end, bottom] = [0, 1].map(k => all.reduce((v, p) => Math.max(v, p[k]), -Infinity)), size = Math.max(end - left, bottom - top);
  const fine = (SIDE - 2 * MARGIN) / size, put = ([x, y, far]) => [(x - left) * fine + MARGIN, (y - top) * fine + MARGIN, far], depth = new Float32Array(SIDE * SIDE).fill(Infinity);
  for (const face of faces) {
    const [[ax, ay, af], [bx, by, bf], [cx, cy, cf]] = face.map(put), area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!area) continue;
    for (let y = Math.max(Math.floor(Math.min(ay, by, cy)), 0); y <= Math.min(Math.ceil(Math.max(ay, by, cy)), SIDE - 1); y++) for (let x = Math.max(Math.floor(Math.min(ax, bx, cx)), 0); x <= Math.min(Math.ceil(Math.max(ax, bx, cx)), SIDE - 1); x++) {
      const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
      if (u < -.01 || v < -.01 || u + v > 1.01) continue;
      const far = u * af + v * bf + (1 - u - v) * cf, i = y * SIDE + x;
      if (far < depth[i]) depth[i] = far;
    }
  }
  /** Is something in front of this point? closer: how many meters it is moved toward the eye, so that a line lies on top of its own surface. */
  function hidden([x, y, far], closer) {
    const column = Math.round(x), row = Math.round(y), free = i => far - closer <= depth[row * SIDE + column + i];
    return !free(0) && [-SIDE - 1, -SIDE, -SIDE + 1, -1, 1, SIDE - 1, SIDE, SIDE + 1].filter(free).length < FEW;
  }
  /** The parts of a line that can be seen. */
  function visible(points, closer) {
    const parts = [];
    let part = null, lost = [];
    points.forEach((p, i) => {
      const q = points[i + 1], count = q ? Math.max(Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / SAMPLE), 1) : 1;
      for (let k = 0; k < count; k++) {
        const now = q ? p.map((v, n) => mix(v, q[n], k / count)) : p;
        if (hidden(now, closer)) { lost.push(now); if (lost.length * SAMPLE > GAP) part = null; continue; }
        if (part) part.push(...lost, now); else parts.push(part = [now]);
        lost = [];
      }
    });
    return parts.filter(({ length }) => length > 1);
  }

  const seen = { outer: [], inner: [] };
  for (const { outer, points, closer = .12 } of lines) seen[outer ? 'outer' : 'inner'].push(...visible(points.map(put), closer));
  const whole = SIDE - 2 * MARGIN, done = Object.fromEntries(Object.entries(seen).map(([kind, parts]) => [kind, join(parts.map(line => line.map(([x, y]) => [(x - MARGIN) / whole, (y - MARGIN) / whole])), .004).filter(line => lengthOf(line) > least).map(line => simplify(line, slack))]));
  /** Is there something of it at this point? So that what stands behind it can leave its lines out. */
  const covers = (x, y) => { const column = Math.round(x * whole + MARGIN), row = Math.round(y * whole + MARGIN); return column >= 0 && row >= 0 && column < SIDE && row < SIDE && depth[row * SIDE + column] < Infinity; };
  if (rim) {                                           // the pen goes around it once, and lines that only repeat that are not needed
    const rings = outline(i => depth[i] < Infinity, SIDE, SIDE, slack * whole, 900).map(ring => ring.map(([x, y]) => [(x - MARGIN) / whole, (y - MARGIN) / whole])), near = 5;
    const isRim = (x, y) => { const column = Math.round(x * whole + MARGIN), row = Math.round(y * whole + MARGIN); return [[near, 0], [-near, 0], [0, near], [0, -near]].some(([dx, dy]) => { const c = column + dx, r = row + dy; return c < 0 || r < 0 || c >= SIDE || r >= SIDE || depth[r * SIDE + c] === Infinity; }); };
    for (const kind of ['outer', 'inner']) done[kind] = done[kind].flatMap(line => {
      const parts = [];
      let part = null;
      line.forEach((p, i) => {
        const q = line[i + 1], count = q ? Math.max(Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 250), 1) : 1;
        for (let k = 0; k < count; k++) { const now = q ? [mix(p[0], q[0], k / count), mix(p[1], q[1], k / count)] : p; if (isRim(...now)) part = null; else if (part) part.push(now); else parts.push(part = [now]); }
      });
      return parts.filter(all => all.length > 1 && lengthOf(all) > least).map(all => simplify(all, slack));
    });
    done.rim = rings;
  } else done.rim = [];
  const longest = [...done.rim.map(line => [Infinity, line]), ...done.outer.map(line => [lengthOf(line) * 1.6, line]), ...done.inner.map(line => [lengthOf(line), line])].sort(([p], [q]) => q - p).slice(0, most).map(([, line]) => line), kept = new Set(longest);
  return { width: (end - left) / size, height: (bottom - top) / size, meters: size, covers, ...Object.fromEntries(Object.entries(done).map(([kind, all]) => [kind, all.filter(line => kept.has(line))])) };
}
