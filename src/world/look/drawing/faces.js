// Finds the faces of a model: triangles that share their corners belong to one smooth face. A line between two broad faces says something
// about the shape of a house, and one beside a slim face is only the edge of a board.

/** Returns a function: how wide is the face that corner i belongs to, in meters? */
export function faceWidths({ position, index }) {
  const count = position.length / 3, owner = new Int32Array(count), area = new Float32Array(count), low = new Float32Array(count * 3).fill(Infinity), high = new Float32Array(count * 3).fill(-Infinity);
  for (let i = 0; i < count; i++) owner[i] = i;
  const find = i => { while (owner[i] !== i) i = owner[i] = owner[owner[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) {
    const face = find(index[i]);
    owner[find(index[i + 1])] = face;
    owner[find(index[i + 2])] = face;
  }
  for (let i = 0; i < count; i++) for (let k = 0, o = find(i) * 3; k < 3; k++) {
    const v = position[i * 3 + k];
    if (v < low[o + k]) low[o + k] = v;
    if (v > high[o + k]) high[o + k] = v;
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2], vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    area[find(index[i])] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  }
  return i => { const o = find(i); return area[o] / Math.hypot(high[o * 3] - low[o * 3], high[o * 3 + 1] - low[o * 3 + 1], high[o * 3 + 2] - low[o * 3 + 2]); };
}

/** Marks the corners of slim faces in the free fourth number of `way`, so that the paper does not shade the sides of single boards. */
export function markSlim(way, count, widthOf) {
  for (let i = 0; i < count; i++) way[i * 4 + 3] = Math.min(Math.max((.09 - widthOf(i)) / .05, 0), 1) * 127;
}
