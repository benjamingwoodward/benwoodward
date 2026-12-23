// The tightest box around points that lie in a plane. One of its sides always lies on an edge of the hull, so only those few edges have to be tried.

const MOST = 64;                                       // with more points than this, only the outermost in 32 stripes are looked at
const X = new Float64Array(MOST + 8), Y = new Float64Array(MOST + 8), hull = new Int32Array(2 * MOST + 16);
const low = new Float64Array(32), high = new Float64Array(32), lowAt = new Float64Array(32), highAt = new Float64Array(32);
const box = { x: 1, y: 0, z: 0, long: 0, short: 0 };

let points = 0;
/** Keeps the points sorted from left to right while they come in. */
function insert(x, y) {
  let i = points++;
  for (; i > 0 && (X[i - 1] > x || X[i - 1] === x && Y[i - 1] > y); i--) { X[i] = X[i - 1]; Y[i] = Y[i - 1]; }
  X[i] = x; Y[i] = y;
}

/** From very many points, only those that can be corners of the hull: per stripe the lowest and the highest, and the two ends. */
function thinOut(P, corner, count, ax, ay, az, bx, by, bz) {
  let x0 = Infinity, x1 = -Infinity;
  for (let k = 0; k < count; k++) { const v = corner[k] * 3, x = P[v] * ax + P[v + 1] * ay + P[v + 2] * az; if (x < x0) x0 = x; if (x > x1) x1 = x; }
  const scale = 31.999 / (x1 - x0 || 1);
  let l0 = Infinity, l1 = -Infinity, r0 = Infinity, r1 = -Infinity;
  low.fill(Infinity); high.fill(-Infinity);
  for (let k = 0; k < count; k++) {
    const v = corner[k] * 3, x = P[v] * ax + P[v + 1] * ay + P[v + 2] * az, y = P[v] * bx + P[v + 1] * by + P[v + 2] * bz, i = (x - x0) * scale | 0;
    if (y < low[i]) { low[i] = y; lowAt[i] = x; }
    if (y > high[i]) { high[i] = y; highAt[i] = x; }
    if (x < x0 + 1e-4) { if (y < l0) l0 = y; if (y > l1) l1 = y; }
    if (x > x1 - 1e-4) { if (y < r0) r0 = y; if (y > r1) r1 = y; }
  }
  for (let i = 0; i < 32; i++) if (low[i] < Infinity) { insert(lowAt[i], low[i]); insert(highAt[i], high[i]); }
  insert(x0, l0); insert(x0, l1); insert(x1, r0); insert(x1, r1);
}

/**
 * P: places. corner: the numbers of the first `count` corners that matter. n: the direction the plane faces.
 * Returns the direction of the long side, and how long both sides are. The object is used again by the next call.
 */
export function tightest(P, corner, count, nx, ny, nz) {
  // a level direction in the plane, and one straight up it. In a level plane: east and south
  let ax = 1, ay = 0, az = 0;
  const flat = Math.sqrt(nx * nx + nz * nz);
  if (flat > .05) { ax = -nz / flat; az = nx / flat; } else { const m = Math.sqrt(1 - nx * nx); ax = m; ay = -nx * ny / m; az = -nx * nz / m; }
  const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax;
  points = 0;
  if (count > MOST) thinOut(P, corner, count, ax, ay, az, bx, by, bz);
  else for (let k = 0; k < count; k++) { const v = corner[k] * 3; insert(P[v] * ax + P[v + 1] * ay + P[v + 2] * az, P[v] * bx + P[v + 1] * by + P[v + 2] * bz); }

  let size = 0;
  const turn = i => { const o = hull[size - 2], a = hull[size - 1]; return (X[a] - X[o]) * (Y[i] - Y[o]) - (Y[a] - Y[o]) * (X[i] - X[o]); };
  for (let i = 0; i < points; i++) { while (size > 1 && turn(i) <= 0) size--; hull[size++] = i; }
  for (let i = points - 2, floor = size + 1; i >= 0; i--) { while (size >= floor && turn(i) <= 0) size--; hull[size++] = i; }

  let best = Infinity, bc = 1, bs = 0;
  const step = Math.max(1, size / 24 | 0);
  for (let i = -1; i < size - 1; i += i < 0 ? 1 : step) {
    // the first try is the level direction itself, because of two boxes that are equally good the upright one looks better
    let c = 1, s = 0;
    if (i >= 0) { c = X[hull[i + 1]] - X[hull[i]]; s = Y[hull[i + 1]] - Y[hull[i]]; const m = Math.sqrt(c * c + s * s); if (m < 1e-4) continue; c /= m; s /= m; }
    let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (let k = 0; k < size; k++) { const x = X[hull[k]], y = Y[hull[k]], u = x * c + y * s, w = y * c - x * s; if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w; }
    const area = (u1 - u0 + .001) * (w1 - w0 + .001);
    if (area >= best * .985) continue;
    best = area;
    if (u1 - u0 >= w1 - w0) { bc = c; bs = s; box.long = u1 - u0; box.short = w1 - w0; } else { bc = -s; bs = c; box.long = w1 - w0; box.short = u1 - u0; }
  }
  box.x = ax * bc + bx * bs; box.y = ay * bc + by * bs; box.z = az * bc + bz * bs;
  return box;
}
