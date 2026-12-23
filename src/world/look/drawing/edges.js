// Finds the sharp edges of a model and joins them into long lines, the way a hand would draw them.
// Plain arrays in, plain arrays out: this runs in the background worker (see lines.js).

/** How far two faces must turn away from each other to make a line, in degrees. By material number (see art/kit.py): soft or rough things need more. */
const CREASE = { 5: 52, 7: 58, 9: 70 }, NORMAL_CREASE = 34;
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
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, length = Math.hypot(x, y, z) || 1;
    out[i] = x / length; out[i + 1] = y / length; out[i + 2] = z / length;
  }
  return out;
}

/** The edges worth drawing: pairs of corners (a, b) and the triangles on both sides (left, right). At an open border both are the same. */
function sharpEdges({ position, index, tint }, corner, normal) {
  const mask = powerOfTwo(index.length * 1.4) - 1, table = new Int32Array(mask + 1).fill(-1);
  const a = new Int32Array(index.length), b = new Int32Array(index.length), left = new Int32Array(index.length), right = new Int32Array(index.length).fill(-1);
  let count = 0;
  for (let i = 0; i < index.length; i++) {
    const face = i - i % 3, s = corner[index[i]], t = corner[index[i % 3 === 2 ? face : i + 1]], low = Math.min(s, t), high = Math.max(s, t);
    if (s === t) continue;
    let h = mixUp(low, high, 0) & mask, e;
    while ((e = table[h]) >= 0 && (a[e] !== low || b[e] !== high)) h = (h + 1) & mask;
    if (e < 0) { table[h] = count; a[count] = low; b[count] = high; left[count++] = face; } else if (right[e] < 0) right[e] = face;
  }
  const limit = face => Math.cos((CREASE[tint?.[index[face] * 4 + 3]] ?? NORMAL_CREASE) * Math.PI / 180), keep = [];
  for (let e = 0; e < count; e++) {
    const l = left[e], r = right[e];
    if (r < 0) right[e] = l;
    else if (normal[l] * normal[r] + normal[l + 1] * normal[r + 1] + normal[l + 2] * normal[r + 2] > Math.min(limit(l), limit(r))) continue;
    keep.push(e);
  }
  return { a, b, left, right, keep };
}

/** Leaves out points that a straight line would pass anyway, up to `slack` meters. path: corner numbers. */
function straighten(path, position, slack) {
  const keep = new Uint8Array(path.length), at = (i, k) => position[path[i] * 3 + k];
  const split = (from, to) => {
    const x = at(from, 0), y = at(from, 1), z = at(from, 2), dx = at(to, 0) - x, dy = at(to, 1) - y, dz = at(to, 2) - z, whole = dx * dx + dy * dy + dz * dz || 1e-9;
    let far = slack, middle = -1;
    for (let i = from + 1; i < to; i++) {
      const px = at(i, 0) - x, py = at(i, 1) - y, pz = at(i, 2) - z, t = Math.min(Math.max((px * dx + py * dy + pz * dz) / whole, 0), 1);
      const away = Math.hypot(px - dx * t, py - dy * t, pz - dz * t);
      if (away > far) { far = away; middle = i; }
    }
    if (middle > 0) { keep[middle] = 1; split(from, middle); split(middle, to); }
  };
  const last = path.length - 1, half = last >> 1;
  keep[0] = keep[last] = 1;
  if (path[0] === path[last] && last > 2) { keep[half] = 1; split(0, half); split(half, last); } else split(0, last);
  return path.filter((_, i) => keep[i]);
}

/**
 * All lines of a model: [{ points: [x, y, z, ...], length, left: [x, y, z], right: [x, y, z], closed }], longest first.
 * left and right say where the faces on both sides look.
 */
export function edgeLines(piece, { shortest = .12, slack = .012 } = {}) {
  const { position, index } = piece, corner = weld(position), normal = facing(position, index), { a, b, left, right, keep } = sharpEdges(piece, corner, normal);
  const long = e => Math.hypot(position[a[e] * 3] - position[b[e] * 3], position[a[e] * 3 + 1] - position[b[e] * 3 + 1], position[a[e] * 3 + 2] - position[b[e] * 3 + 2]);

  // which edges meet at each corner
  const meets = new Map(), used = new Uint8Array(a.length);
  for (const e of keep) for (const v of [a[e], b[e]]) { const list = meets.get(v); if (list) list.push(e); else meets.set(v, [e]); }

  /** Follows edges from corner v in direction d (which it turns along) and collects the corners on the way. */
  const follow = (v, d) => {
    const path = [];
    for (;;) {
      const around = meets.get(v);
      let best = -1, score = around.length === 2 ? BEND : STRAIGHT, next = 0, nx = 0, ny = 0, nz = 0;
      for (const e of around) {
        if (used[e]) continue;
        const o = a[e] === v ? b[e] : a[e], x = position[o * 3] - position[v * 3], y = position[o * 3 + 1] - position[v * 3 + 1], z = position[o * 3 + 2] - position[v * 3 + 2], l = Math.hypot(x, y, z);
        const s = (x * d[0] + y * d[1] + z * d[2]) / l;
        if (s > score) { score = s; best = e; next = o; nx = x / l; ny = y / l; nz = z / l; }
      }
      if (best < 0) return path;
      used[best] = 1;
      path.push(v = next);
      d = [nx, ny, nz];
    }
  };

  const lines = [], order = keep.map(e => [long(e), e]).sort((p, q) => q[0] - p[0]);
  for (const [l, e] of order) {
    if (used[e] || l < .01) continue;
    used[e] = 1;
    const from = a[e], to = b[e], d = [0, 1, 2].map(k => (position[to * 3 + k] - position[from * 3 + k]) / l);
    const path = straighten([...follow(from, d.map(v => -v)).reverse(), from, to, ...follow(to, d)], position, slack), points = path.flatMap(v => [position[v * 3], position[v * 3 + 1], position[v * 3 + 2]]);
    let length = 0;
    for (let i = 3; i < points.length; i += 3) length += Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2], points[i + 2] - points[i - 1]);
    if (length < shortest) continue;
    lines.push({ points, length, left: Array.from(normal.subarray(left[e], left[e] + 3)), right: Array.from(normal.subarray(right[e], right[e] + 3)), closed: path[0] === path.at(-1) });
  }
  return lines.sort((p, q) => q.length - p.length);
}
