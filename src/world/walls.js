// A large wall hides a lot. In the hall, and between the houses of a city, most of the island stands behind one, and the graphics card would paint all of it for nothing.
// A background worker finds these walls: upright, flat and without a hole. What stands completely behind one of them is left out, see sight.js.

const LEAST = 40;                                      // square meters: a smaller wall hides too little
const LEAN = .06, WAYS = 180, STEP = .5;               // how far it may lean, and how finely walls are told apart: directions all around, and meters
const CELL = .5;                                       // meters: so finely it is searched for holes
const NUMBERS = 6;                                     // per wall: x and z of both ends, and the heights of its foot and its top

/** Calls each(key, area, P, a, b, c) for every upright triangle. All triangles of one wall have the same key, and it tells which way they look. */
function upright(pieces, each) {
  for (const { position: P, index: I } of pieces) for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, long = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (long < .001 || Math.abs(ny) > long * LEAN) continue;
    const way = (Math.round(Math.atan2(nz, nx) / Math.PI / 2 * WAYS) + WAYS) % WAYS, [x, z] = normalOf(way);
    each(way * 4096 + Math.round((P[a] * x + P[a + 2] * z) / STEP) + 2048, long / 2, P, a, b, c);
  }
}
const normalOf = way => [Math.cos(way / WAYS * Math.PI * 2), Math.sin(way / WAYS * Math.PI * 2)];

/** The largest rectangle of ones in a field of n times m cells: { from, to, low, top }, counted in cells. */
function largest(cells, n, m) {
  const high = new Int32Array(n + 1);                  // so many ones lie below each other here. The last column stays empty, so that every rectangle ends
  let best = { size: 0 };
  for (let j = 0; j < m; j++) {
    const open = [];
    for (let i = 0; i < n; i++) high[i] = cells[j * n + i] ? high[i] + 1 : 0;
    for (let i = 0; i <= n; i++) {
      while (open.length && high[open.at(-1)] >= high[i]) {
        const deep = high[open.pop()], from = open.length ? open.at(-1) + 1 : 0, size = deep * (i - from);
        if (size > best.size) best = { size, from, to: i, low: j + 1 - deep, top: j + 1 };
      }
      open.push(i);
    }
  }
  return best;
}

/** pieces: solid shapes that never move, in island coordinates. Returns NUMBERS for every large wall. Who stands before it sees the first end on the left. */
export function findWalls(pieces) {
  const areas = new Map(), shapes = new Map(), walls = [];
  upright(pieces, (key, area) => areas.set(key, (areas.get(key) ?? 0) + area));
  upright(pieces, (key, area, P, ...corners) => {
    if (areas.get(key) < LEAST) return;
    if (!shapes.has(key)) shapes.set(key, { P, at: corners[0], flat: [] });
    const [x, z] = normalOf(key >> 12);
    for (const i of corners) shapes.get(key).flat.push(P[i] * z - P[i + 2] * x, P[i + 1]);       // along the wall to the right, and up
  });
  for (const [key, { P, at, flat }] of shapes) {
    let left = Infinity, right = -Infinity, foot = Infinity, top = -Infinity;
    for (let i = 0; i < flat.length; i += 2) { left = Math.min(left, flat[i]); right = Math.max(right, flat[i]); foot = Math.min(foot, flat[i + 1]); top = Math.max(top, flat[i + 1]); }
    const n = Math.ceil((right - left) / CELL), m = Math.ceil((top - foot) / CELL), cells = new Uint8Array(n * m), cell = (v, from, most) => Math.min(Math.max(Math.floor((v - from) / CELL), 0), most - 1);
    for (let i = 0; i < flat.length; i += 6) {         // a cell is closed if a triangle covers its middle
      const [x1, y1, x2, y2, x3, y3] = flat.slice(i, i + 6), d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
      if (Math.abs(d) < 1e-6) continue;
      for (let v = cell(Math.min(y1, y2, y3), foot, m); v <= cell(Math.max(y1, y2, y3), foot, m); v++) for (let u = cell(Math.min(x1, x2, x3), left, n); u <= cell(Math.max(x1, x2, x3), left, n); u++) {
        const x = left + (u + .5) * CELL - x3, y = foot + (v + .5) * CELL - y3, p = ((y2 - y3) * x + (x3 - x2) * y) / d, q = ((y3 - y1) * x + (x1 - x3) * y) / d;
        if (p > -.01 && q > -.01 && p + q < 1.01) cells[v * n + u] = 1;
      }
    }
    const { size, from, to, low, top: up } = largest(cells, n, m);
    if (size * CELL * CELL < LEAST) continue;
    const [x, z] = normalOf(key >> 12), far = P[at] * x + P[at + 2] * z, ends = [from, to].flatMap(i => { const along = left + i * CELL; return [far * x + along * z, far * z - along * x]; });
    walls.push(...ends, foot + low * CELL, foot + up * CELL);
  }
  return walls;
}

const WORTH = .015;                                    // only walls that fill enough of the picture count
const EDGE = .3, CORNER = 2.5;                         // meters: a wall hides nothing along its edges, because it was not measured more finely. But where another one begins so close, both reach to the corner
const GROUND = 2;                                      // meters: only a wall whose foot is no higher above the ground than this counts. Nobody looks through below that
const ROUND = 360, TURN = Math.PI * 2, DOWN = .8;      // directions all around the eye. And from here on it looks down so steeply that they mean nothing
const PART = 5, SLIT = .02;                            // numbers for a direction that a wall fills only partly: which one, from where to where, how far away and how high. And what may be left open between two of them

/**
 * What stands behind these walls? For each direction around the eye it knows how far away a wall is there, and how high it reaches. So several walls hide together what none of them hides alone.
 * ground: as in ground.js. ahead: what a camera sees is looked at once in this many frames, so everything has to be hidden from where the eye will be then, too.
 */
export function makeWalls(ground, ahead = 0) {
  const all = [], best = [], parts = [], looks = [0, 1].map(() => ({ x: 0, y: 0, z: 0, far: new Float32Array(ROUND), high: new Float32Array(ROUND) }));       // from here now, and from there soon. high: how steeply one would have to look up to see over it
  const corners = new Float64Array(24), before = new Float64Array(12);      // which way the four corners of the picture are: now, then where they will be soon. And where they were in the last frame
  let first = 0, last = -1;                            // the directions that are in the picture

  /** Finds out where a camera looks from and which way, now and by the time everything has been looked at once more. jumps: it was somewhere else before. */
  const follow = ({ matrixWorld: { elements: m }, projectionMatrix: { elements: p } }, jumps) => {
    const [now, soon] = looks, more = jumps ? 0 : ahead, x = m[12], y = m[13], z = m[14], middle = Math.atan2(-m[8], -m[10]);
    soon.x = x + (x - now.x) * more; soon.y = y + (y - now.y) * more; soon.z = z + (z - now.z) * more;
    now.x = x; now.y = y; now.z = z;
    let low = 0, high = 0;
    for (let c = 0; c < 4; c++) {
      const right = ((c & 1 ? 1 : -1) + p[8]) / p[0], up = ((c & 2 ? 1 : -1) + p[9]) / p[5], long = Math.hypot(right, up, 1);
      for (let i = 0; i < 3; i++) { const k = c * 3 + i, is = corners[k] = (m[i] * right + m[4 + i] * up - m[8 + i]) / long; corners[12 + k] = is + (is - before[k]) * more; before[k] = is; }
    }
    for (let k = 0; k < 24; k += 3) { const turn = turned(Math.atan2(corners[k], corners[k + 2]) - middle); low = Math.min(low, turn); high = Math.max(high, turn); }
    first = Math.floor((middle + low) / TURN * ROUND) - 1; last = Math.floor((middle + high) / TURN * ROUND) + 1;
    if (Math.abs(m[9]) > DOWN || last - first > ROUND / 2) last = first - 1;
  };
  const turned = angle => angle - Math.round(angle / TURN) * TURN;
  const place = i => (i % ROUND + ROUND) % ROUND;

  /** Enters a wall in all directions that it fills. `parts` gets those that it does not fill completely. */
  const enter = ({ far, high, x, y, z }, { ax, az, bx, bz, top, nx, nz }) => {
    const off = (x - ax) * nx + (z - az) * nz, facing = Math.atan2(-nx, -nz), a = (facing + turned(Math.atan2(ax - x, az - z) - facing)) / TURN * ROUND, b = (facing + turned(Math.atan2(bx - x, bz - z) - facing)) / TURN * ROUND;
    const from = Math.min(a, b), to = Math.max(a, b);
    for (let i = Math.floor(from); i < to; i++) {
      const low = Math.max(from, i), up = Math.min(to, i + 1), one = off / Math.cos(low / ROUND * TURN - facing), other = off / Math.cos(up / ROUND * TURN - facing);
      const distance = Math.max(one, other), steep = Math.min((top - y) / one, (top - y) / other), k = place(i);
      if (low > i || up < i + 1) parts.push(k, low - i, up - i, distance, steep); else if (far[k] === Infinity || steep > high[k]) { far[k] = distance; high[k] = steep; }
    }
  };
  /** Where two walls meet, each of them fills a part of the same direction. */
  const join = ({ far, high }) => {
    for (let i = 0; i < parts.length; i += PART) for (let j = 0; j < parts.length; j += PART) {
      const k = parts[i], steep = Math.min(parts[i + 4], parts[j + 4]);
      if (k !== parts[j] || parts[i + 1] > 0 || parts[j + 2] < 1 || parts[i + 2] < parts[j + 1] - SLIT || far[k] < Infinity && steep <= high[k]) continue;
      far[k] = Math.max(parts[i + 3], parts[j + 3]); high[k] = steep;
    }
    parts.length = 0;
  };

  /** Is everything hidden that lies between two directions, is no closer than `close` and no higher than `steep`? */
  const covers = ({ far, high }, low, up, close, steep) => {
    const middle = (first + last) / 2 / ROUND * TURN, shift = turned((low + up) / 2 - middle) + middle - (low + up) / 2;          // the same directions, but counted like those in the picture
    const from = Math.max(Math.floor((low + shift) / TURN * ROUND), first), to = Math.min(Math.floor((up + shift) / TURN * ROUND), last);
    if (from > to) return false;                       // it is not in the picture, so somebody else leaves it out
    for (let i = from; i <= to; i++) { const k = place(i); if (far[k] > close || high[k] < steep) return false; }
    return true;
  };

  return {
    /** numbers: from findWalls. */
    add(numbers) {
      const fresh = [];
      for (let i = 0; i < numbers.length; i += NUMBERS) {
        const [ax, az, bx, bz, foot, top] = numbers.slice(i, i + NUMBERS), long = Math.hypot(bx - ax, bz - az), height = Math.min(top - foot, 9);
        if ([0, .5, 1].every(t => foot < ground.height(ax + (bx - ax) * t, az + (bz - az) * t) + GROUND)) fresh.push({ ax, az, bx, bz, foot, top: top - EDGE, long, height, x: (ax + bx) / 2, y: top - height / 2, z: (az + bz) / 2, nx: (az - bz) / long, nz: (bx - ax) / long, worth: 0 });
      }
      const before = ({ ax, az, nx, nz }, x, z) => (x - ax) * nx + (z - az) * nz;
      for (const one of fresh) for (const other of fresh) {                 // the right end of one and the left end of another: a corner of a room, or of a house
        if (Math.hypot(one.bx - other.ax, one.bz - other.az) > CORNER || before(one, other.bx, other.bz) > 0 !== before(other, one.ax, one.az) > 0) continue;
        const slant = one.nx * other.nz - one.nz * other.nx, p = one.nx * one.ax + one.nz * one.az, q = other.nx * other.ax + other.nz * other.az;
        if (Math.abs(slant) < .1) continue;
        const x = (p * other.nz - q * one.nz) / slant, z = (q * one.nx - p * other.nx) / slant;
        if (Math.hypot(x - one.bx, z - one.bz) > CORNER || Math.hypot(x - other.ax, z - other.az) > CORNER) continue;
        one.bx = other.ax = x; one.bz = other.az = z;
        one.goesRight = other.goesLeft = true;
      }
      for (const one of fresh) {
        const dx = (one.bx - one.ax) / one.long * EDGE, dz = (one.bz - one.az) / one.long * EDGE;
        if (!one.goesLeft) { one.ax += dx; one.az += dz; }
        if (!one.goesRight) { one.bx -= dx; one.bz -= dz; }
      }
      all.push(...fresh);
    },
    /** Call once per frame. jumps: the camera was somewhere else before. */
    from(camera, jumps) {
      const [now, soon] = looks;
      follow(camera, jumps);
      best.length = 0;
      if (last > first) for (const wall of all) {
        const off = Math.min((now.x - wall.x) * wall.nx + (now.z - wall.z) * wall.nz, (soon.x - wall.x) * wall.nx + (soon.z - wall.z) * wall.nz);
        if (off < EDGE) continue;                      // from behind nobody can see it, but maybe what stands before it
        wall.worth = wall.long * wall.height * off / Math.hypot(now.x - wall.x, now.y - wall.y, now.z - wall.z) ** 3;
        if (wall.worth > WORTH) best.push(wall);
      }
      for (const look of looks) if (best.length) { look.far.fill(Infinity); for (const wall of best) enter(look, wall); join(look); }
    },
    /** Is this box completely behind them, as far as it is in the picture? */
    hide({ min, max }) {
      if (!best.length) return false;
      for (const look of looks) {
        const { x, y, z } = look, dx = Math.max(min.x - x, x - max.x, 0), dz = Math.max(min.z - z, z - max.z, 0), close = Math.hypot(dx, dz), up = max.y - y;
        if (close < EDGE) return false;
        const middle = Math.atan2((min.x + max.x) / 2 - x, (min.z + max.z) / 2 - z);
        let low = 0, high = 0, far = 0;
        for (let c = 0; c < 4; c++) { const px = (c & 1 ? min.x : max.x) - x, pz = (c & 2 ? min.z : max.z) - z, turn = turned(Math.atan2(px, pz) - middle); low = Math.min(low, turn); high = Math.max(high, turn); far = Math.max(far, px * px + pz * pz); }
        if (!covers(look, middle + low, middle + high, close, up > 0 ? up / close : up / Math.sqrt(far))) return false;
      }
      return true;
    },
    /** The same for a ball, as it is seen right now: its middle and its radius, four numbers from `at` on. */
    hideBall(balls, at) {
      if (!best.length) return false;
      const [look] = looks, x = balls[at] - look.x, z = balls[at + 2] - look.z, radius = balls[at + 3], away = Math.hypot(x, z), up = balls[at + 1] + radius - look.y;
      if (away < radius + EDGE) return false;
      const middle = Math.atan2(x, z), wide = Math.asin(radius / away);
      return covers(look, middle - wide, middle + wide, away - radius, up / (up > 0 ? away - radius : away + radius));
    },
  };
}
