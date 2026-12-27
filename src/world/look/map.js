// A small map of one face: which triangle lies under which spot. So a stroke knows where the face ends, what sits in front of it, and what color
// and light it has there. There is only one map at a time, and its memory is used again for the next face.
import { FACE } from './faces.js';
import { FIGURE } from './materials.js';

const CELLS = 160, COARSE = .07, FINE = .016, map = new Int32Array(CELLS * CELLS), TAKEN = -1;
const FRAME = .14;                                     // meters around a window or a picture that stay free, for its frame
/** What `look` finds at a spot. high: where the surface is, along the normal of the face. */
export const spot = { color: new Float64Array(3), sky: new Float64Array(3), lamp: new Float64Array(3), normal: new Float64Array(3), high: 0, gloss: 0, glow: 0 };

let P, I, piece, dx, dy, dz, sx, sy, sz, nx, ny, nz, u0, u1, w0, w1, cell, across, along, plain, one, two;
const U = v => P[v * 3] * dx + P[v * 3 + 1] * dy + P[v * 3 + 2] * dz - u0, W = v => P[v * 3] * sx + P[v * 3 + 1] * sy + P[v * 3 + 2] * sz - w0;

/** Marks every cell under a triangle. ua to wc: its corners on the map, in cells. rim: so many cells more on every side. */
function fill(ua, wa, ub, wb, uc, wc, mark, rim) {
  const D = (wb - wc) * (ua - uc) + (uc - ub) * (wa - wc), i0 = Math.max(0, Math.min(ua, ub, uc) - rim | 0), i1 = Math.min(along - 1, Math.max(ua, ub, uc) + rim | 0), j0 = Math.max(0, Math.min(wa, wb, wc) - rim | 0), j1 = Math.min(across - 1, Math.max(wa, wb, wc) + rim | 0);
  if (i1 < i0 || j1 < j0) return;
  if (Math.abs(D) < .3 && rim) { for (let j = j0; j <= j1; j++) map.fill(mark, j * along + i0, j * along + i1 + 1); return; }       // seen from the side it is only a line
  if (Math.abs(D) < 1e-9) return;
  const size = Math.abs(D), less = -.04, eu = (wb - wc) / D, ew = (uc - ub) / D, fu = (wc - wa) / D, fw = (ua - uc) / D;
  const e0 = less - rim * Math.hypot(wb - wc, uc - ub) / size, f0 = less - rim * Math.hypot(wc - wa, ua - uc) / size, g0 = less - rim * Math.hypot(wa - wb, ub - ua) / size;
  for (let j = j0; j <= j1; j++) {
    const y = j + .5 - wc;
    for (let i = i0; i <= i1; i++) { const x = i + .5 - uc, e = eu * x + ew * y, f = fu * x + fw * y; if (e > e0 && f > f0 && 1 - e - f > g0) map[j * along + i] = mark; }
  }
}

/**
 * Makes the map of face f. shapes: a piece of a model. found: from findFaces.
 * openings: windows and pictures, { at, r, u, w, h }. clutter: what sits close in front of the face, ten numbers for every triangle, see clutter.js.
 */
export function chart(shapes, { faces, start, order }, f, openings, clutter) {
  const q = f * FACE.size, size = start[f + 1] - start[f];
  piece = shapes; P = shapes.position; I = shapes.index;
  nx = faces[q]; ny = faces[q + 1]; nz = faces[q + 2]; dx = faces[q + 3]; dy = faces[q + 4]; dz = faces[q + 5]; sx = faces[q + 6]; sy = faces[q + 7]; sz = faces[q + 8];
  u0 = faces[q + FACE.u]; u1 = faces[q + FACE.u + 1]; w0 = faces[q + FACE.w]; w1 = faces[q + FACE.w + 1];
  const LU = u1 - u0, LW = w1 - w0;
  one = order[start[f]]; two = size > 1 ? order[start[f] + 1] : one;
  const holes = openings.filter(({ at, r, u }) => {
    const x = r[1] * u[2] - r[2] * u[1], y = r[2] * u[0] - r[0] * u[2], z = r[0] * u[1] - r[1] * u[0], v = I[one * 3] * 3;
    return Math.abs(x * nx + y * ny + z * nz) > .9 && Math.abs((at[0] - P[v]) * nx + (at[1] - P[v + 1]) * ny + (at[2] - P[v + 2]) * nz) < .2;
  });
  // a plain rectangle needs no map
  plain = size <= 2 && !holes.length && !clutter.length && faces[q + FACE.area] > LU * LW * .97;
  if (plain) return;

  cell = Math.max(Math.min(LW / 5, LU / 5, faces[q + FACE.material] === FIGURE ? FINE : COARSE), LU / (CELLS - 1), LW / (CELLS - 1));
  along = Math.min(CELLS, Math.ceil(LU / cell)); across = Math.min(CELLS, Math.ceil(LW / cell));
  map.fill(0, 0, along * across);
  for (let k = start[f]; k < start[f + 1]; k++) { const t = order[k], a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2]; fill(U(a) / cell, W(a) / cell, U(b) / cell, W(b) / cell, U(c) / cell, W(c) / cell, t + 1, 0); }
  for (const { at, u: up, w: wide, h: high } of holes) {
    const u = at[0] * dx + at[1] * dy + at[2] * dz - u0, w = at[0] * sx + at[1] * sy + at[2] * sz - w0, upright = Math.abs(up[0] * dx + up[1] * dy + up[2] * dz) > .7, hu = (upright ? high : wide) / 2 + FRAME, hw = (upright ? wide : high) / 2 + FRAME;
    const i0 = Math.max(0, (u - hu) / cell | 0), i1 = Math.min(along - 1, (u + hu) / cell | 0);
    if (i1 >= i0) for (let j = Math.max(0, (w - hw) / cell | 0); j <= Math.min(across - 1, (w + hw) / cell); j++) map.fill(TAKEN, j * along + i0, j * along + i1 + 1);
  }
  for (let k = 0; k < clutter.length; k += 10) {
    const u = c => (clutter[k + c] * dx + clutter[k + c + 1] * dy + clutter[k + c + 2] * dz - u0) / cell, w = c => (clutter[k + c] * sx + clutter[k + c + 1] * sy + clutter[k + c + 2] * sz - w0) / cell;
    fill(u(0), w(0), u(3), w(3), u(6), w(6), TAKEN, clutter[k + 9] / cell);
  }
}

/** Is the spot on the face, and free? 0, or the number of the triangle there plus 1. */
export function hit(u, w) {
  if (!(u >= u0 && w >= w0 && u <= u1 && w <= w1)) return 0;
  if (!plain) return Math.max(0, cellAt(u, w));
  if (one === two) return one + 1;
  weigh(u - u0, w - w0, one);
  return (e > -1e-4 && f > -1e-4 && g > -1e-4 ? one : two) + 1;
}
const cellAt = (u, w) => { const i = Math.floor((u - u0) / cell), j = Math.floor((w - w0) / cell); return i >= 0 && j >= 0 && i < along && j < across ? map[j * along + i] : 0; };

/** How far a stroke can go from a spot in direction (du, dw), but not more than `most`. over: so far it may reach past the end of the face. Not where something sits in front. */
export function room(u, w, du, dw, most, over) {
  let way;
  if (plain) way = Math.max(0, Math.min(du > 1e-6 ? (u1 - u) / du : du < -1e-6 ? (u0 - u) / du : 1e9, dw > 1e-6 ? (w1 - w) / dw : dw < -1e-6 ? (w0 - w) / dw : 1e9));
  else {
    let there = 1;
    for (way = cell; way < most + cell && (there = cellAt(u + du * way, w + dw * way)) > 0; way += cell);
    way -= cell * .5;
    if (there === TAKEN) over = 0;
  }
  return Math.min(most, way + over);
}

let e = 0, f = 0, g = 0;
/** How much each corner of a triangle counts at a spot. */
function weigh(u, w, t) {
  const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], uc = U(c), wc = W(c), ua = U(a) - uc, wa = W(a) - wc, ub = U(b) - uc, wb = W(b) - wc, x = u - uc, y = w - wc, D = wb * ua - ub * wa || 1e-12;
  e = (wb * x - ub * y) / D; f = (ua * y - wa * x) / D; g = 1 - e - f;
}

/** Reads color, normal and baked light of triangle t at a spot. */
export function look(u, w, t) {
  weigh(u - u0, w - w0, t);
  e = e < 0 ? 0 : e > 1 ? 1 : e; f = f < 0 ? 0 : f > 1 - e ? 1 - e : f; g = 1 - e - f;
  const { tint: C, normal: N, sky: S, lamp: L } = piece, a = I[t * 3] * 4, b = I[t * 3 + 1] * 4, c = I[t * 3 + 2] * 4, { color, sky, lamp, normal } = spot;
  for (let k = 0; k < 3; k++) {
    color[k] = C[a + k] * e + C[b + k] * f + C[c + k] * g; sky[k] = S[a + k] * e + S[b + k] * f + S[c + k] * g;
    lamp[k] = L[a + k] * e + L[b + k] * f + L[c + k] * g; normal[k] = N[a + k] * e + N[b + k] * f + N[c + k] * g;
  }
  const l = Math.sqrt(normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]) || 1;
  normal[0] /= l; normal[1] /= l; normal[2] /= l;
  spot.gloss = S[a + 3] * e + S[b + 3] * f + S[c + 3] * g; spot.glow = L[a + 3] * e + L[b + 3] * f + L[c + 3] * g;
  const p = a / 4 * 3, q = b / 4 * 3, r = c / 4 * 3;
  spot.high = (P[p] * nx + P[p + 1] * ny + P[p + 2] * nz) * e + (P[q] * nx + P[q + 1] * ny + P[q + 2] * nz) * f + (P[r] * nx + P[r + 1] * ny + P[r + 2] * nz) * g;
}
