// Several things of the island in one drawing: each has its place and its width, and what stands in front leaves out the lines behind it. For draw-stamps.mjs and draw-plates.mjs.
import { districts } from '../../src/world/route.js';
import { lengthOf, simplify } from './paper.mjs';
import { drawSubject } from './subject.mjs';

/** Everything that a place has, in meters. */
export const ALL = [-300, 300, -20, 100, -300, 300];
// The plates and postmarks are cropped in the model maker's coordinates.
const sets = { london: 'harbor', shanghai: 'harbor', vancouver: 'harbor', snowtown: 'arctic', newyork: 'crossroads' };
function translated(model, how) {
  const name = model?.replace(/^ch_/, ''), area = districts.find(([id]) => id === (sets[name] ?? name));
  if (!area) return;
  const [, , , , , dx, dz] = area;
  const shift = ([a, b, c, d, e, f]) => [a + dx, b + dx, c, d, e + dz, f + dz];
  if (how.box) how.box = shift(how.box);
  if (how.without) how.without = how.without.map(shift);
}
const CRUMB = 22;                            // pixels: how long the way around something has to be that stands alone

/** The lines of all parts, in pixels: [{ kind, lines }], from back to front. load: see models.mjs. What a nearer part covers is left out of those behind it. most: no more than so many lines of each part. */
export async function picture(parts, most, load) {
  const drawn = [];
  for (const { of, nodes, tree, foot: [fx, fy], fills, until = Infinity, ...how } of parts) {
    translated(of, how);
    const { parts: all, plants } = of ? await load(of) : { parts: [], plants: [] }, isOne = node => !nodes || nodes.some(name => name.endsWith('*') ? node.startsWith(name.slice(0, -1)) : node === name);
    const spruces = tree === undefined ? plants : [plants.filter(({ kind }) => kind === 'spruce').sort((a, b) => b.high - a.high)[tree]];
    const subject = tree !== undefined ? drawSubject([], spruces, { box: ALL, from: 0, tilt: 8, trees: 0 }) : drawSubject(all.filter(({ node }) => isOne(node)), plants, { ...how, most: Math.min(most, how.most ?? 120) }), scale = fills / subject.width, left = fx - fills / 2, top = fy - subject.height * scale;
    const covers = ([x, y]) => [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([dx, dy]) => subject.covers((x + dx - left) / scale, (y + dy - top) / scale)) && y < until;
    const cut = (line, gone) => {
      const pieces = [];
      let piece = null;
      line.forEach((p, i) => {
        const q = line[i + 1], count = q ? Math.max(Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .5), 1) : 1;
        for (let k = 0; k < count; k++) { const now = q ? p.map((v, n) => v + (q[n] - v) * k / count) : p; if (gone(now)) piece = null; else if (piece) piece.push(now); else pieces.push(piece = [now]); }
      });
      return pieces.filter(one => lengthOf(one) > 2.4).map(one => simplify(one, .25));
    };
    for (const each of drawn) each.lines = each.lines.flatMap(line => cut(line, covers));
    for (const kind of ['rim', 'outer', 'inner']) drawn.push({ kind, lines: (subject[kind] ?? []).map(line => line.map(([x, y]) => [left + x * scale, top + y * scale])).filter(line => kind !== 'rim' || lengthOf(line) > CRUMB).flatMap(line => until < Infinity ? cut(line, ([, y]) => y > until) : [line]) });
  }
  return drawn;
}

/** Path data, from point to point, in halves of a pixel or of a meter: so all numbers are whole ones. fine: how many parts of one instead of two, and then with so many digits. */
export function path(lines, fine = 2, digits = 0) {
  const number = v => +(v * fine).toFixed(digits);
  return lines.map(line => {
    const [first, ...rest] = line.map(p => p.map(number));
    let [x, y] = first;
    return `M${first.join(' ')}l${rest.map(([a, b]) => { const step = [a - x, b - y].map(v => +v.toFixed(digits)); [x, y] = [a, b]; return step.join(' '); }).join(' ')}`.replaceAll(' -', '-');
  }).join('');
}
