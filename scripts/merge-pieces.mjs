// Fewer pieces, fewer calls to the graphics card. Used by pack-world.mjs.
//
// A chapter comes out of art/split.py in pieces of 14 m, and every part that has a name is one more piece. Here everything that never moves becomes a few large pieces.
// A pack is a table with a row per corner, written column by column, see art/split.py: positions in steps, then colors and light, each as the difference from the row before.
import * as T from 'three';

const LARGE = 52, FULL = 34000, WIDE = 125, FEW = 5000; // meters and triangles: a piece is not larger than this, unless it has only a few triangles
const PLAIN = 9;                                       // columns 6 to 14 are single bytes, each as a difference
const unzig = v => (v >>> 1) ^ -(v & 1), zig = v => (v < 0 ? -2 * v - 1 : 2 * v);

/** Every piece as { q: positions in steps, x: 15 bytes for each corner, F: corners of the triangles, lo }. */
function read(bytes, pieces) {
  const rows = pieces.reduce((n, p) => n + p.nv, 0), all = pieces.reduce((n, p) => n + p.ni, 0);
  let row = 0, corner = 0;
  return pieces.map(({ nv, ni, lo }) => {
    const at = k => k * rows + row, q = new Int32Array(nv * 3), x = new Uint8Array(nv * 15), F = new Uint32Array(ni);
    for (let a = 0; a < 3; a++) for (let i = 0, v = 0; i < nv; i++) { v = (v + unzig(bytes[at(a * 2) + i] | bytes[at(a * 2 + 1) + i] << 8)) & 65535; q[i * 3 + a] = v; }
    for (let k = 0; k < 15; k++) for (let i = 0, v = 0, adds = k < PLAIN || k === 9 || k === 12; i < nv; i++) { const b = bytes[at(k + 6) + i]; v = adds ? (v + b) & 255 : b; x[i * 15 + k] = v; }
    for (let i = 0, v = 0, from = rows * 21 + corner; i < ni; i++) { v += unzig(bytes[from + i] | bytes[from + all + i] << 8 | bytes[from + all * 2 + i] << 16); F[i] = v; }
    row += nv; corner += ni;
    return { q, x, F, lo };
  });
}

/** The same the other way: { bytes, pieces }. */
function write(list) {
  const rows = list.reduce((n, p) => n + p.q.length / 3, 0), all = list.reduce((n, p) => n + p.F.length, 0), bytes = new Uint8Array(rows * 21 + all * 3);
  let row = 0, corner = 0;
  const pieces = list.map(({ q, x, F, lo, hi }) => {
    const nv = q.length / 3, ni = F.length, at = k => k * rows + row;
    for (let a = 0; a < 3; a++) for (let i = 0, v = 0; i < nv; i++) { const d = zig((q[i * 3 + a] - v + 32768 & 65535) - 32768); v = q[i * 3 + a]; bytes[at(a * 2) + i] = d; bytes[at(a * 2 + 1) + i] = d >> 8; }
    for (let k = 0; k < 15; k++) for (let i = 0, v = 0, adds = k < PLAIN || k === 9 || k === 12; i < nv; i++) { const b = x[i * 15 + k]; bytes[at(k + 6) + i] = adds ? b - v : b; v = b; }
    for (let i = 0, v = 0, from = rows * 21 + corner; i < ni; i++) { const d = zig(F[i] - v); v = F[i]; bytes[from + i] = d; bytes[from + all + i] = d >> 8; bytes[from + all * 2 + i] = d >> 16; }
    row += nv; corner += ni;
    return { nv, ni, lo, hi };
  });
  return { bytes, pieces };
}

/** Several pieces as one. Each may bring a matrix, and then it goes from its own space into that of the others. */
function join(parts, step) {
  const p = new T.Vector3(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const placed = parts.map(({ q, x, F, lo: from, matrix }) => {
    const P = new Float64Array(q.length), own = matrix ? x.slice() : x, turn = matrix && new T.Matrix3().setFromMatrix4(matrix);
    for (let i = 0; i < q.length; i += 3) {
      p.set(from[0] + q[i] * step, from[1] + q[i + 1] * step, from[2] + q[i + 2] * step);
      if (matrix) p.applyMatrix4(matrix);
      P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z;
      if (matrix) { const k = i * 5 + 2; p.set(...[0, 1, 2].map(a => own[k + a] << 24 >> 24)).applyMatrix3(turn); own[k] = Math.round(p.x); own[k + 1] = Math.round(p.y); own[k + 2] = Math.round(p.z); }
    }
    for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
    return { P, x: own, F };
  });
  const base = lo.map(v => Math.floor(v / step + 1e-6) * step), corners = placed.reduce((n, { P }) => n + P.length / 3, 0), one = { q: new Int32Array(corners * 3), x: new Uint8Array(corners * 15), F: new Uint32Array(placed.reduce((n, { F }) => n + F.length, 0)) };
  let row = 0, at = 0;
  for (const { P, x, F } of placed) {
    for (let i = 0; i < P.length; i++) one.q[row * 3 + i] = Math.max(Math.round((P[i] - base[i % 3]) / step), 0);
    one.x.set(x, row * 15);
    for (const i of F) one.F[at++] = i + row;
    row += P.length / 3;
  }
  const round = v => Math.round(v * 1e4) / 1e4;
  return { ...one, lo: base.map(round), hi: hi.map(round) };
}

/** Pieces that stand close together, as lists: the whole is cut in two until every part is small enough. */
function groups(parts, all) {
  const sizes = [0, 1, 2].map(a => [Math.min(...parts.map(p => p.box.min.getComponent(a))), Math.max(...parts.map(p => p.box.max.getComponent(a)))]), count = parts.reduce((n, p) => n + p.F.length / 3, 0);
  const a = [0, 1, 2].reduce((best, k) => (sizes[k][1] - sizes[k][0] > sizes[best][1] - sizes[best][0] ? k : best), 0);
  if (parts.length === 1 || sizes[a][1] - sizes[a][0] <= (count > FEW ? LARGE : WIDE) && count <= FULL) { all.push(parts); return all; }
  const middle = p => p.box.min.getComponent(a) + p.box.max.getComponent(a), sorted = [...parts].sort((p, q) => middle(p) - middle(q)), half = sorted.length >> 1;
  groups(sorted.slice(0, half), all); groups(sorted.slice(half), all);
  return all;
}

/**
 * entry: a place in places.json, whose nodes already say whether they move, and it is changed. bytes: its big shapes. rest(id): the matrix of a node on the island.
 * Returns the new bytes. A node that does not move keeps its place, its lamps and its name, but no shape. Its windows and boards go with the shape.
 */
export function merge(entry, bytes, rest) {
  const { nodes, big, step } = entry, old = read(bytes, big.pieces), home = rest('static').clone().invert(), still = [], list = [], v = new T.Vector3(), part = {};
  for (const [id, node] of Object.entries(nodes)) {
    if (!node.big) continue;
    if (id !== 'static' && (node.moves || id.startsWith('clear'))) { part[id] = node.big.map(k => { list.push({ ...old[k], hi: big.pieces[k].hi }); return list.length - 1; }); continue; }
    const matrix = id === 'static' ? undefined : home.clone().multiply(rest(id));
    for (const k of node.big) { const { lo, hi } = big.pieces[k], box = new T.Box3(new T.Vector3(...lo), new T.Vector3(...hi)); if (matrix) box.applyMatrix4(matrix); still.push({ ...old[k], matrix, box }); }
    if (!matrix) continue;
    delete node.big;
    const turn = new T.Matrix3().setFromMatrix4(matrix), to = w => { v.set(...w); return v; }, tidy = w => w.toArray().map(n => Math.round(n * 1e4) / 1e4);
    for (const one of [...entry.windows, ...entry.panels]) if (one.node === id) { one.node = 'static'; one.at = tidy(to(one.at).applyMatrix4(matrix)); for (const key of ['r', 'u', 'n']) if (one[key]) one[key] = tidy(to(one[key]).applyMatrix3(turn)); }
  }
  if (still.length) { nodes.static ??= { at: [0, 0, 0], rot: [0, 0, 0] }; nodes.static.big = groups(still, []).map(parts => list.push(parts.length === 1 && !parts[0].matrix ? { ...parts[0], hi: parts[0].box.max.toArray() } : join(parts, step)) - 1); }
  Object.assign(nodes, Object.fromEntries(Object.entries(part).map(([id, numbers]) => [id, { ...nodes[id], big: numbers }])));
  const { bytes: fresh, pieces } = write(list);
  big.pieces = pieces;
  return fresh;
}
