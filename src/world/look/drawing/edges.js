// Finds the sharp edges of a model and joins them into long lines, the way a hand would draw them.
// Plain arrays in, plain arrays out: this runs in the background worker (see lines.js).

/** How far two faces must turn away from each other to make a line, in degrees. By material number (see art/kit.py): soft or rough things need more. */
const CREASE = { 5: 52, 7: 27, 9: 70 }, NORMAL_CREASE = 34;
const LIMIT = Float32Array.from({ length: 256 }, (_, material) => Math.cos((CREASE[material] ?? NORMAL_CREASE) * Math.PI / 180));
const STRAIGHT = .86, BEND = .60;                      // a line goes on if it turns by less than 30 degrees, or 53 where there is no other way

const powerOfTwo = n => 2 ** Math.ceil(Math.log2(Math.max(n, 2)));
const mixUp = (a, b, c) => Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791);

/** Corners at the same place count as one: gives every corner the number of the first one there. */
function weld(position) {
  const count = position.length / 3, first = new Int32Array(count), grid = new Int32Array(count * 3);
  const mask = powerOfTwo(count * 2) - 1, table = new Int32Array(mask + 1).fill(-1);
  for (let i = 0; i < count * 3; i++) grid[i] = Math.round(position[i] * 1000);
  for (let i = 0; i < count; i++) {
    const x = grid[i * 3], y = grid[i * 3 + 1], z = grid[i * 3 + 2];
    let h = mixUp(x, y, z) & mask, j;
    while ((j = table[h]) >= 0 && (grid[j * 3] !== x || grid[j * 3 + 1] !== y || grid[j * 3 + 2] !== z)) h = (h + 1) & mask;
    if (j < 0) table[h] = j = i;
    first[i] = j;
  }
  return first;
}

/** Which way every triangle faces: three numbers each. */
function facing(position, index) {
  const out = new Float32Array(index.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
    const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, length = Math.sqrt(x * x + y * y + z * z) || 1;
    out[i] = x / length; out[i + 1] = y / length; out[i + 2] = z / length;
  }
  return out;
}

/** The edges worth drawing: their two corners (a, b) and the triangles on both sides (left, right). At an open border both are the same. */
function sharpEdges({ position, index, tint }, corner, normal) {
  const mask = powerOfTwo(index.length) - 1, table = new Int32Array(mask + 1).fill(-1);
  const a = new Int32Array(index.length), b = new Int32Array(index.length), left = new Int32Array(index.length), right = new Int32Array(index.length).fill(-1);
  let all = 0, count = 0;
  for (let i = 0; i < index.length; i++) {
    const face = i - i % 3, s = corner[index[i]], t = corner[index[i % 3 === 2 ? face : i + 1]], low = s < t ? s : t, high = s < t ? t : s;
    if (s === t) continue;
    let h = mixUp(low, high, 0) & mask, e;
    while ((e = table[h]) >= 0 && (a[e] !== low || b[e] !== high)) h = (h + 1) & mask;
    if (e < 0) { table[h] = all; a[all] = low; b[all] = high; left[all++] = face; } else if (right[e] < 0) right[e] = face;
  }
  const long = new Float32Array(all);
  for (let e = 0; e < all; e++) {
    const l = left[e], r = right[e] < 0 ? l : right[e], limit = tint ? Math.min(LIMIT[tint[index[l] * 4 + 3]], LIMIT[tint[index[r] * 4 + 3]]) : LIMIT[0];
    if (l !== r && normal[l] * normal[r] + normal[l + 1] * normal[r + 1] + normal[l + 2] * normal[r + 2] > limit) continue;
    const p = a[e] * 3, q = b[e] * 3, x = position[p] - position[q], y = position[p + 1] - position[q + 1], z = position[p + 2] - position[q + 2];
    a[count] = a[e]; b[count] = b[e]; left[count] = l; right[count] = r;
    long[count++] = Math.sqrt(x * x + y * y + z * z);
  }
  return { a, b, left, right, long, count };
}

/** For every corner the edges that meet there: corner v has edges list[start[v]] to list[start[v + 1] - 1]. */
function meetings({ a, b, count }, corners) {
  const start = new Int32Array(corners + 2), list = new Int32Array(count * 2);
  for (let e = 0; e < count; e++) { start[a[e] + 2]++; start[b[e] + 2]++; }
  for (let v = 2; v < corners + 2; v++) start[v] += start[v - 1];
  for (let e = 0; e < count; e++) { list[start[a[e] + 1]++] = e; list[start[b[e] + 1]++] = e; }
  return { start, list };
}

/** Leaves out points that a straight line would pass anyway, up to `slack` meters. path: corner numbers. */
function straighten(path, position, slack) {
  const last = path.length - 1, keep = new Uint8Array(last + 1);
  const split = (from, to) => {
    if (to - from < 2) return;
    const p = path[from] * 3, q = path[to] * 3, x = position[p], y = position[p + 1], z = position[p + 2], dx = position[q] - x, dy = position[q + 1] - y, dz = position[q + 2] - z, whole = dx * dx + dy * dy + dz * dz || 1e-9;
    let far = slack * slack, middle = -1;
    for (let i = from + 1; i < to; i++) {
      const o = path[i] * 3, px = position[o] - x, py = position[o + 1] - y, pz = position[o + 2] - z, t = Math.min(Math.max((px * dx + py * dy + pz * dz) / whole, 0), 1);
      const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t, away = ex * ex + ey * ey + ez * ez;
      if (away > far) { far = away; middle = i; }
    }
    if (middle > 0) { keep[middle] = 1; split(from, middle); split(middle, to); }
  };
  keep[0] = keep[last] = 1;
  if (path[0] === path[last] && last > 2) { keep[last >> 1] = 1; split(0, last >> 1); split(last >> 1, last); } else split(0, last);
  return path.filter((_, i) => keep[i]);
}

/**
 * All lines of a model that are at least `shortest` meters long: [{ points: [x, y, z, ...], length, left, right, corners, bulges, closed, material }].
 * left and right are the directions in which the faces on both sides look, and corners one corner of each of them. bulges: an outer edge, not an
 * inner one. closed: the line ends where it started. material: the number in the model.
 */
export function edgeLines(piece, { shortest = .15, slack = .012 } = {}) {
  const { position, index, tint } = piece, corner = weld(position), normal = facing(position, index), edges = sharpEdges(piece, corner, normal);
  const { a, b, left, right, long, count } = edges, { start, list } = meetings(edges, position.length / 3), used = new Uint8Array(count);

  /** Follows edges from corner v, in direction (dx, dy, dz) and turning with them. Adds the corners on the way to `path`. Returns how far it got. */
  const follow = (v, dx, dy, dz, path) => {
    for (let way = 0; ;) {
      const from = start[v], to = start[v + 1], p = v * 3;
      let best = -1, score = to - from === 2 ? BEND : STRAIGHT, next = 0, nx = 0, ny = 0, nz = 0;
      for (let i = from; i < to; i++) {
        const e = list[i];
        if (used[e]) continue;
        const o = a[e] === v ? b[e] : a[e], l = long[e] || 1, x = (position[o * 3] - position[p]) / l, y = (position[o * 3 + 1] - position[p + 1]) / l, z = (position[o * 3 + 2] - position[p + 2]) / l, s = x * dx + y * dy + z * dz;
        if (s > score) { score = s; best = e; next = o; nx = x; ny = y; nz = z; }
      }
      if (best < 0) return way;
      used[best] = 1;
      way += long[best];
      path.push(v = next);
      dx = nx; dy = ny; dz = nz;
    }
  };

  // the longest edges start, the short ones join them. Sorting one number that holds both length and edge is much faster than sorting pairs
  const order = new Float64Array(count), lines = [];
  for (let e = 0; e < count; e++) order[e] = -Math.round(long[e] * 1000) * 4194304 + e;
  order.sort();
  for (const mixed of order) {
    const e = ((mixed % 4194304) + 4194304) % 4194304;
    if (used[e] || long[e] < .01) continue;
    used[e] = 1;
    const p = a[e] * 3, q = b[e] * 3, l = long[e], x = (position[q] - position[p]) / l, y = (position[q + 1] - position[p + 1]) / l, z = (position[q + 2] - position[p + 2]) / l, before = [], after = [];
    const length = l + follow(a[e], -x, -y, -z, before) + follow(b[e], x, y, z, after);
    if (length < shortest) continue;
    const path = straighten([...before.reverse(), a[e], b[e], ...after], position, slack), points = new Float32Array(path.length * 3);
    path.forEach((v, i) => { for (let k = 0; k < 3; k++) points[i * 3 + k] = position[v * 3 + k]; });
    const f = left[e], g = right[e];
    let away = 0;                                      // how far the right face lies above the left one
    for (let k = 0; k < 3; k++) away += ((position[index[g] * 3 + k] + position[index[g + 1] * 3 + k] + position[index[g + 2] * 3 + k]) / 3 - position[p + k]) * normal[f + k];
    lines.push({
      points, length, left: normal.subarray(f, f + 3), right: normal.subarray(g, g + 3), corners: [index[f], index[g]], bulges: away < 1e-4,
      closed: path[0] === path.at(-1), material: tint ? tint[index[f] * 4 + 3] : 0,
    });
  }
  return lines;
}
