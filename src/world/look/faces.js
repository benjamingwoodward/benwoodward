// Finds the faces of a model: triangles that lie in about one plane and hang together, such as one side of a house or one strip of a round pole.
// For every face it decides which way a painter would pull the brush over it. Plain arrays only, because this runs in the background worker.
import { tightest } from './hull.js';
import { howOf, PLACES } from './materials.js';

const FLAT = .84;                                      // a neighbor belongs to a face if it bends less than about 33 degrees from the first triangle
const TINY = .0012;                                    // square meters. Too small for a stroke of its own

/** What is known about a face, number by number. normal, along, across: three directions that stand upright on each other, strokes run along.
    u, w: how far the face reaches along and across, from and to. bent: 0 for a plane. slim: 1 for frames, rails and poles. */
export const FACE = { normal: 0, along: 3, across: 6, u: 9, w: 11, area: 13, bent: 14, slim: 15, material: 16, size: 17 };

/** Direction (three numbers) and area of every triangle. */
function flatten(P, I) {
  const flat = new Float32Array(I.length / 3 * 4);
  for (let i = 0, k = 0; i < I.length; i += 3, k += 4) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z);
    if (l < 2e-12) continue;
    flat[k] = x / l; flat[k + 1] = y / l; flat[k + 2] = z / l; flat[k + 3] = l / 2;
  }
  return flat;
}

/** The triangles around every corner: those of corner v are touch[from[v]] to touch[from[v + 1] - 1]. */
function neighbors(corners, I) {
  const from = new Uint32Array(corners + 2), touch = new Uint32Array(I.length);
  for (let i = 0; i < I.length; i++) from[I[i] + 2]++;
  for (let v = 2; v <= corners + 1; v++) from[v] += from[v - 1];
  for (let i = 0; i < I.length; i++) touch[from[I[i] + 1]++] = i / 3 | 0;
  return { from, touch };
}

/**
 * piece: see unpack.js. table: how each material is painted, see materials.js.
 * Returns { count, faces, start, order, way, coat }. faces: FACE.size numbers per face. Its triangles are order[start[f]] to order[start[f + 1] - 1].
 * way and coat belong to the underpainting: which way strokes run at every corner (4 bytes), and how far it is along and across them (see PLACES).
 * home: the face of every triangle, or -1. flat, from, touch: see `flatten` and `neighbors`.
 * exact: faces with fewer square meters than this only get a rough box and direction, which is much faster.
 */
export function findFaces({ position: P, index: I, tint: C }, table, exact = TINY) {
  const corners = P.length / 3, triangles = I.length / 3, flat = flatten(P, I), { from, touch } = neighbors(corners, I);
  const home = new Int32Array(triangles).fill(-1), done = new Uint8Array(triangles), order = new Uint32Array(triangles), start = [0], seen = new Int32Array(corners), corner = new Uint32Array(corners), owner = new Float32Array(corners);
  const way = new Int8Array(corners * 4), coat = new Int16Array(corners * 2), F = FACE;
  let faces = new Float32Array(1024 * F.size), count = 0, end = 0;
  for (let first = 0; first < triangles; first++) {
    if (done[first] || !(flat[first * 4 + 3] > 1e-7)) continue;

    // grow: every corner that is reached offers all triangles around it
    const nx = flat[first * 4], ny = flat[first * 4 + 1], nz = flat[first * 4 + 2], begin = end, mark = first + 1;
    let area = 0, mx = 0, my = 0, mz = 0, known = 0;
    order[end++] = first; done[first] = 1;
    for (let head = begin; head < end; head++) {
      const t = order[head], w = flat[t * 4 + 3];
      area += w; mx += flat[t * 4] * w; my += flat[t * 4 + 1] * w; mz += flat[t * 4 + 2] * w;
      for (let c = t * 3; c < t * 3 + 3; c++) {
        const v = I[c];
        if (seen[v] === mark) continue;
        seen[v] = mark; corner[known++] = v;
        for (let k = from[v]; k < from[v + 1]; k++) {
          const u = touch[k];
          if (!done[u] && flat[u * 4] * nx + flat[u * 4 + 1] * ny + flat[u * 4 + 2] * nz > FLAT) { done[u] = 1; order[end++] = u; }
        }
      }
    }
    const l = Math.sqrt(mx * mx + my * my + mz * mz), material = C[I[first * 3] * 4 + 3], how = howOf(table, material, area, my / l);
    mx /= l; my /= l; mz /= l;

    // the tightest box says which side is long. Strokes follow it, or the slope, or lie level
    const box = tightest(P, corner, area < exact ? Math.min(known, 3) : known, mx, my, mz), slim = box.long > box.short * 2.6 && box.short < .34;
    let { x: dx, y: dy, z: dz } = box;
    if (how.up !== undefined && Math.abs(mz) < .95) { const m = Math.sqrt(1 - mz * mz); dx = -mz * mx / m; dy = -mz * my / m; dz = m; }       // along the car
    if (!slim && Math.abs(my) < .94 && how.along !== 'long') {
      const m = Math.sqrt(1 - my * my);
      if (how.along === 'level') { dx = -mz / m; dy = 0; dz = mx / m; } else { dx = my * mx / m; dy = (my * my - 1) / m; dz = my * mz / m; }
    }
    const sx = my * dz - mz * dy, sy = mz * dx - mx * dz, sz = mx * dy - my * dx;
    let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (let k = 0; k < known; k++) {
      const v = corner[k], x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], u = x * dx + y * dy + z * dz, w = x * sx + y * sy + z * sz;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w;
      if (area < owner[v]) continue;                   // a corner that several faces share belongs to the largest
      owner[v] = area; coat[v * 2] = Math.round(u * PLACES); coat[v * 2 + 1] = Math.round(w * PLACES); way[v * 4] = dx * 127; way[v * 4 + 1] = dy * 127; way[v * 4 + 2] = dz * 127;
    }
    if (area < TINY || u1 - u0 < .012 || w1 - w0 < .012) { end = begin; continue; }      // it keeps its place in the underpainting, but nobody paints it
    if ((count + 1) * F.size > faces.length) { const more = new Float32Array(faces.length * 2); more.set(faces); faces = more; }
    const f = count++ * F.size;
    faces[f] = mx; faces[f + 1] = my; faces[f + 2] = mz; faces[f + 3] = dx; faces[f + 4] = dy; faces[f + 5] = dz; faces[f + 6] = sx; faces[f + 7] = sy; faces[f + 8] = sz;
    faces[f + F.u] = u0; faces[f + F.u + 1] = u1; faces[f + F.w] = w0; faces[f + F.w + 1] = w1;
    faces[f + F.area] = area; faces[f + F.bent] = 1 - l / area; faces[f + F.slim] = slim ? 1 : 0; faces[f + F.material] = material;
    start.push(end);
    for (let k = begin; k < end; k++) home[order[k]] = count - 1;
  }
  return { count, faces: faces.slice(0, count * F.size), start: Uint32Array.from(start), order: order.slice(0, end), way, coat, home, flat, from, touch };
}
