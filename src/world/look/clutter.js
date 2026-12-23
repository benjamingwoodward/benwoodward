// What sits close in front of a wall: signs, window frames, lamps, shelves. The strokes of the wall stay off it. Plain arrays only.
import { FACE } from './faces.js';
import { SIGN } from './materials.js';

const FINEST = 1.5, MOST = 48, SHELVES = 1 << 14;       // meters of a cell in the grid, cells along its longest side, and lists
const CLOSE = .13;                                     // meters. What stands farther off hides the strokes behind it without help
const RIM = .035, LETTERS = .16;                       // meters that stay free around a thing, and around letters
const BOX = 9;                                         // numbers per thing: its lowest and highest corner, and the way it faces

const shelf = (i, j, k) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & SHELVES - 1;

/** The box around face f of a piece, written into `box` at `at`. */
function boxAround({ position: P, index: I }, { start, order }, f, box, at) {
  for (let i = 0; i < 3; i++) { box[at + i] = Infinity; box[at + 3 + i] = -Infinity; }
  for (let k = start[f]; k < start[f + 1]; k++) for (let c = order[k] * 3, end = c + 3; c < end; c++) for (let i = 0, v = I[c] * 3; i < 3; i++) {
    const x = P[v + i];
    if (x < box[at + i]) box[at + i] = x;
    if (x > box[at + 3 + i]) box[at + 3 + i] = x;
  }
}

/**
 * pieces: all that belong to the same node, as [{ piece, found }], found: from findFaces.
 * Returns before(piece, found, f): the triangles in front of a face. Ten numbers each: three corners, and how many meters around them stay free.
 */
export function makeClutter(pieces) {
  const all = pieces.reduce((n, { found }) => n + found.count, 0), boxes = new Float32Array(all * BOX), owner = new Uint16Array(all), face = new Uint32Array(all), seen = new Uint32Array(all);
  const head = new Int32Array(SHELVES).fill(-1), mine = Float64Array.of(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity);
  let next = new Int32Array(all * 4 + 64), what = new Int32Array(next.length), used = 0, n = 0, round = 0, size = FINEST;
  for (const { piece: { position: P } } of pieces) for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mine[k] = Math.min(mine[k], P[i + k]); mine[k + 3] = Math.max(mine[k + 3], P[i + k]); }
  size = Math.max(FINEST, (mine[3] - mine[0]) / MOST, (mine[4] - mine[1]) / MOST, (mine[5] - mine[2]) / MOST);
  const cell = v => Math.floor(v / size);
  pieces.forEach(({ piece, found }, p) => {
    for (let f = 0; f < found.count; f++, n++) {
      const b = n * BOX;
      boxAround(piece, found, f, boxes, b);
      owner[n] = p; face[n] = f;
      for (let i = 0; i < 3; i++) boxes[b + 6 + i] = found.faces[f * FACE.size + i];
      for (let i = cell(boxes[b]); i <= cell(boxes[b + 3]); i++) for (let j = cell(boxes[b + 1]); j <= cell(boxes[b + 4]); j++) for (let k = cell(boxes[b + 2]); k <= cell(boxes[b + 5]); k++) {
        if (used === next.length) { const a = new Int32Array(used * 2), c = new Int32Array(used * 2); a.set(next); c.set(what); next = a; what = c; }
        const s = shelf(i, j, k);
        next[used] = head[s]; what[used] = n; head[s] = used++;
      }
    }
  });

  return (piece, found, f) => {
    const { position: P, index: I } = piece, { faces, start, order } = found, at = f * FACE.size, nx = faces[at], ny = faces[at + 1], nz = faces[at + 2], out = [];
    if (faces[at + FACE.bent] > .004) return out;      // rocks and snow have nothing in front of them
    const v = I[order[start[f]] * 3] * 3, plane = P[v] * nx + P[v + 1] * ny + P[v + 2] * nz;
    boxAround(piece, found, f, mine, 0);
    for (let i = 0; i < 3; i++) { mine[i] -= CLOSE; mine[i + 3] += CLOSE; }
    round++;
    for (let i = cell(mine[0]); i <= cell(mine[3]); i++) for (let j = cell(mine[1]); j <= cell(mine[4]); j++) for (let k = cell(mine[2]); k <= cell(mine[5]); k++) for (let e = head[shelf(i, j, k)]; e >= 0; e = next[e]) {
      const t = what[e], b = t * BOX;
      if (seen[t] === round) continue;
      seen[t] = round;
      if (boxes[b + 6] * nx + boxes[b + 7] * ny + boxes[b + 8] * nz < .15) continue;       // its front is enough, its sides and its back add nothing
      if (boxes[b] > mine[3] || boxes[b + 1] > mine[4] || boxes[b + 2] > mine[5] || boxes[b + 3] < mine[0] || boxes[b + 4] < mine[1] || boxes[b + 5] < mine[2]) continue;
      const middle = ((boxes[b] + boxes[b + 3]) * nx + (boxes[b + 1] + boxes[b + 4]) * ny + (boxes[b + 2] + boxes[b + 5]) * nz) / 2 - plane, half = ((boxes[b + 3] - boxes[b]) * Math.abs(nx) + (boxes[b + 4] - boxes[b + 1]) * Math.abs(ny) + (boxes[b + 5] - boxes[b + 2]) * Math.abs(nz)) / 2;
      if (middle + half < .002 || middle - half > CLOSE) continue;
      const other = pieces[owner[t]], Q = other.piece.position, J = other.piece.index, list = other.found.order, rim = other.found.faces[face[t] * FACE.size + FACE.material] === SIGN ? LETTERS : RIM;
      for (let q = other.found.start[face[t]]; q < other.found.start[face[t] + 1]; q++) {
        const c = list[q] * 3, x = J[c] * 3, y = J[c + 1] * 3, z = J[c + 2] * 3, d = Q[x] * nx + Q[x + 1] * ny + Q[x + 2] * nz - plane, g = Q[y] * nx + Q[y + 1] * ny + Q[y + 2] * nz - plane, h = Q[z] * nx + Q[z + 1] * ny + Q[z + 2] * nz - plane;
        const most = Math.max(d, g, h), least = Math.min(d, g, h);
        if (most > .002 && least < CLOSE && least > -.05 && most < .4) out.push(Q[x], Q[x + 1], Q[x + 2], Q[y], Q[y + 1], Q[y + 2], Q[z], Q[z + 1], Q[z + 2], rim);
      }
    }
    return out;
  };
}
