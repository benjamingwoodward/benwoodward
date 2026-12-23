// The outline of a face: corners of houses, ridges, eaves, edges of rocks. A few long strokes along them give a thing its form. Plain arrays only.
import { FACE } from './faces.js';

const STRAIGHT = .966;                                 // a side goes on as long as it turns by less than 15 degrees
const SOFT = .82;                                      // where the next face bends away by less than 35 degrees there is no edge that one could see

let next = new Int32Array(0), before = new Int32Array(0);

/**
 * The straight sides of face f that are at least `shortest` meters long. found: from findFaces.
 * Returns eight numbers for each: where it starts and ends (three each), and which way the face lies from there, as a direction in the face (along, across).
 */
export function sidesOf({ position: P, index: I }, { faces, start, order, home, flat, from, touch }, f, shortest) {
  const at = f * FACE.size, nx = faces[at], ny = faces[at + 1], nz = faces[at + 2], corners = P.length / 3, sides = [], starts = [];
  if (next.length < corners) { next = new Int32Array(corners).fill(-1); before = new Int32Array(corners).fill(-1); }
  for (let k = start[f]; k < start[f + 1]; k++) {
    const t = order[k];
    for (let c = 0; c < 3; c++) {
      const a = I[t * 3 + c], b = I[t * 3 + (c + 1) % 3];
      let open = true;
      for (let i = from[a]; i < from[a + 1] && open; i++) {
        const u = touch[i];
        if (u === t || I[u * 3] !== b && I[u * 3 + 1] !== b && I[u * 3 + 2] !== b) continue;
        open = home[u] !== f && flat[u * 4] * flat[t * 4] + flat[u * 4 + 1] * flat[t * 4 + 1] + flat[u * 4 + 2] * flat[t * 4 + 2] < SOFT;
      }
      if (open) { next[a] = b; before[b] = a; starts.push(a); }
    }
  }
  const way = (a, b) => { const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; };
  const straight = (d, e) => d[0] * e[0] + d[1] * e[1] + d[2] * e[2] > STRAIGHT;
  for (const first of starts) {
    if (next[first] < 0) continue;
    // back to where this side starts, then along it to its end
    let a = first;
    const d = way(a, next[a]);
    for (let i = 0; i < starts.length && before[a] >= 0 && next[before[a]] === a && straight(d, way(before[a], a)); i++) a = before[a];
    let b = a;
    while (next[b] >= 0 && straight(d, way(b, next[b]))) { const c = next[b]; next[b] = -1; b = c; }
    if (b === a) { next[first] = -1; continue; }
    const [x, y, z] = way(a, b), length = Math.hypot(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]);
    if (length < shortest) continue;
    const ix = ny * z - nz * y, iy = nz * x - nx * z, iz = nx * y - ny * x;
    sides.push(P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2], ix * faces[at + 3] + iy * faces[at + 4] + iz * faces[at + 5], ix * faces[at + 6] + iy * faces[at + 7] + iz * faces[at + 8]);
  }
  for (const a of starts) { next[a] = -1; }
  for (let k = start[f] * 3; k < start[f + 1] * 3; k++) before[I[order[k / 3 | 0] * 3 + k % 3]] = -1;
  return sides;
}
