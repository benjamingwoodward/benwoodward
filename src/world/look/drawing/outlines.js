// The lines of a model as it is seen from the air: closed outlines of its big bodies and the folds between their broad faces.
// Plain arrays in, plain arrays out, because this runs in the background worker right after a piece is unpacked.
import { STONE } from './bodies.js';
import { withoutDoubles } from './doubles.js';
import { SNOW } from './snow.js';
import { KIND, LineTable } from './table.js';

/** Stone, snow and leaves have no real edges, so they are made simpler and only their outline is drawn. The steps of shingles are not worth a line either. Material numbers. */
const [LEAF, SHINGLE] = [9, 12];
/** Corners closer than this become one, in meters. So a rounded edge is a single line again, and it knows the two broad faces beside it. */
const NEAR = .22, SHARE = .28, FAR = 1.1;             // for soft things a share of their size, but not more than FAR
const ACROSS = .15, GAP = .3;                          // meters: how far beside a border we look for the next part of a sheet, and how much higher or lower it may lie
const FOLD = Math.cos(33 * Math.PI / 180), FLAT = Math.cos(4 * Math.PI / 180);      // faces that turn more make a line, and those that turn less than FLAT are one face

/** Gives each corner of a body the number of the first one within `near` meters. */
function simplify(position, index, near) {
  const cells = new Map(), to = new Map(), size = near * 2, keyOf = (x, y, z) => (x * 4096 + y) * 4096 + z;
  for (const i of index) {
    if (to.has(i)) continue;
    const x = position[i * 3] / size, y = position[i * 3 + 1] / size, z = position[i * 3 + 2] / size, a = Math.round(x), b = Math.round(y), c = Math.round(z);
    let best = -1, away = near * near;
    for (let k = 0; k < 8; k++) for (const j of cells.get(keyOf(a - (k & 1), b - (k >> 1 & 1), c - (k >> 2))) ?? []) {
      const dx = position[j * 3] - position[i * 3], dy = position[j * 3 + 1] - position[i * 3 + 1], dz = position[j * 3 + 2] - position[i * 3 + 2], d = dx * dx + dy * dy + dz * dz;
      if (d < away) { away = d; best = j; }
    }
    if (best < 0) {
      const key = keyOf(Math.floor(x), Math.floor(y), Math.floor(z));
      if (cells.has(key)) cells.get(key).push(i); else cells.set(key, [i]);
      best = i;
    }
    to.set(i, best);
  }
  return to;
}

/** The simple faces of a body: [{ corners, normal }], and every edge with the faces that meet there: [{ a, b, faces }]. */
function shapeOf(position, index, to) {
  const edges = new Map(), all = [];
  for (let i = 0; i < index.length; i += 3) {
    const corners = [to.get(index[i]), to.get(index[i + 1]), to.get(index[i + 2])], [a, b, c] = corners.map(v => v * 3);
    if (a === b || b === c || c === a) continue;
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2], vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], size = Math.hypot(...n);
    if (size < 1e-5) continue;
    const face = { corners, normal: n.map(v => v / size) };
    all.push(face);
    for (let k = 0; k < 3; k++) {
      const p = corners[k], q = corners[(k + 1) % 3], low = Math.min(p, q), high = Math.max(p, q), key = low * 1e6 + high, edge = edges.get(key);
      if (edge) edge.faces.push(face); else edges.set(key, { a: low, b: high, faces: [face] });
    }
  }
  return { faces: all, edges: [...edges.values()] };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** The directions of the two faces that an edge lies between, or null in the middle of a flat one. A thin sheet has become two faces at the same place, so there can be four. */
function sidesOf(faces) {
  const [first, ...rest] = faces.map(face => face.normal), others = rest.filter(normal => dot(normal, first) < FLAT);
  if (!rest.length) return [first, first.map(v => -v)];                                    // an open border
  if (!others.length || (rest.length > 1 && others.length > 1 && others.length < rest.length)) return null;
  return [first, others.reduce((a, b) => (dot(a, first) < dot(b, first) ? a : b))];
}

/** A roof of shingles is a sheet of many small parts, and so it has borders in its middle. True if the sheet goes on beyond this one. */
function goesOn({ a, b, faces: [{ corners, normal }] }, all, at) {
  const from = at(a), to = at(b), middle = from.map((v, i) => (v + to[i]) / 2), side = cross(minus(to, from), normal), long = Math.hypot(...side);
  const outward = dot(side, minus(at(corners.find(c => c !== a && c !== b)), middle)) > 0 ? -ACROSS / long : ACROSS / long, p = middle.map((v, i) => v + side[i] * outward);
  return all.some(({ corners: [i, j, k], normal: n }) => {
    if (Math.abs(dot(n, normal)) < .9 || Math.abs(dot(n, minus(p, at(i)))) > GAP) return false;
    return [[i, j], [j, k], [k, i]].every(([q, r]) => dot(cross(minus(at(r), at(q)), minus(p, at(q))), n) >= 0);
  });
}

/** How firm the lines of a body are, and from how far they are seen. Stones are only a hint. */
export const lookOf = ({ wide, material }) => ({ weight: material === STONE ? 0 : 1, reach: wide / 8 });

/**
 * All lines of an unpacked piece that are seen from the air: [{ body, from, to, kind, left, right, weight, reach, begin }]. bodies: see bodies.js. seed: any
 * number that differs from piece to piece. A body is there as a whole or not at all, because all of its lines have the same reach.
 */
export function outlinesOf({ position }, bodies, seed = 1) {
  const lines = [], at = i => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
  for (const body of bodies) {
    const { index, wide, material } = body, soft = [STONE, SNOW, LEAF].includes(material), folds = !soft && material !== SHINGLE, look = { ...lookOf(body), begin: Math.abs(Math.sin(seed * 78.233 + index[0])) * .7 };
    const { faces, edges } = shapeOf(position, index, simplify(position, index, soft ? Math.min(Math.max(wide * SHARE, NEAR), FAR) : NEAR));
    for (const edge of edges) {
      const sides = sidesOf(edge.faces);
      if (!sides || (dot(...sides) < -.8 && goesOn(edge, faces, at))) continue;
      lines.push({ ...look, body, from: at(edge.a), to: at(edge.b), kind: folds && dot(...sides) < FOLD ? KIND.edge : KIND.soft, left: sides[0], right: sides[1] });
    }
  }
  return withoutDoubles(lines);
}

/** The same as rows of tables: { far, snow }. snow: [{ body, rows }], the lines of each body of snow, because not all of them are drawn (see snow.js). */
export function findOutlines(piece, bodies, seed) {
  const table = new LineTable(), snow = new Map(bodies.filter(({ material }) => material === SNOW).map(body => [body, new LineTable()]));
  for (const line of outlinesOf(piece, bodies, seed)) (snow.get(line.body) ?? table).add([...line.from, ...line.to], line);
  return { far: table.done(), snow: [...snow].map(([body, lines]) => ({ body, rows: lines.done() })) };
}
