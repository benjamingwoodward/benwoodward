// The road and the side lanes as smooth lines. Whoever needs to know "where is meter 120?" or "how far along am I?" asks here.
//
// Directions are the same everywhere on this site: x east, y up, z south. Something turned by `yaw` looks along (-sin yaw, 0, -cos yaw).
// s is the distance from the start of the line in meters. side is the distance from its middle, positive to the driver's right.

export const GAP = .5;                                 // the points in island.json are half a meter apart
const LOST = 6;                                        // this far from the line, look at the whole line again instead of only nearby

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const mix = (a, b, t) => a + (b - a) * t;

/**
 * One line to drive along. points: [x, z, height, half width] every half meter. kinds: [[s, surface], ...] in order.
 * round: it ends where it begins, and whoever drives on is at its beginning again.
 */
export function makeLine(points, kinds, round = false) {
  const last = points.length - 1, length = last * GAP, turns = (v, whole) => (v % whole + whole) % whole;
  const index = i => (round ? turns(i, last) : clamp(i, 0, last)), within = s => (round ? turns(s, length) : clamp(s, 0, length)), point = i => points[index(i)];

  // Which way the line points, taken over three meters so that it turns evenly, and how sharply it bends.
  const turn = new Float64Array(last + 1), bends = new Float64Array(last + 1);
  for (let i = 0; i <= last; i++) {
    const a = point(i - 3), b = point(i + 3), yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
    turn[i] = i ? yaw + Math.round((turn[i - 1] - yaw) / (2 * Math.PI)) * 2 * Math.PI : yaw;          // no jumps from pi to -pi
  }
  const once = turn[last] - turn[0], turned = i => (round ? turn[index(i)] + Math.floor(i / last) * once : turn[i]);
  for (let i = 0; i <= last; i++) {
    const a = round ? i - 4 : Math.max(i - 4, 0), b = round ? i + 4 : Math.min(i + 4, last);
    bends[i] = (turned(a) - turned(b)) / ((b - a) * GAP);
  }

  /** The two points around s and how far between them it is. */
  const between = s => {
    const u = within(s) / GAP, i = Math.min(Math.floor(u), last - 1);
    return [i, u - i];
  };

  /** The place at s, side meters to the right of the middle. Before the start and after the end the line goes straight on, if it is not round. */
  const at = (s, side = 0) => {
    const [i, t] = between(s), a = points[i], b = points[i + 1], yaw = mix(turn[i], turn[i + 1], t);
    const over = round ? 0 : s - clamp(s, 0, length), right = Math.cos(yaw), ahead = Math.sin(yaw);
    return { x: mix(a[0], b[0], t) + right * side - ahead * over, y: mix(a[2], b[2], t), z: mix(a[1], b[1], t) - ahead * side - right * over, yaw };
  };

  /** How sharply it bends at s: 1 / radius, positive to the right. */
  const bend = s => { const [i, t] = between(s); return mix(bends[i], bends[i + 1], t); };

  const away = (i, x, z) => (points[i][0] - x) ** 2 + (points[i][1] - z) ** 2;

  /** The closest point of the whole line. */
  const searchAll = (x, z, height) => {
    // When a car is placed on a bridge the two levels have identical x,z.
    // A horizontal search alone can silently move it to the valley below.
    const score = i => away(i, x, z) + (height === undefined ? 0 : Math.min(144, (height - points[i][2]) ** 2));
    let best = 0;
    for (let i = 0; i <= last; i += 4) if (score(i) < score(best)) best = i;
    return walk(best, x, z);
  };

  /** Goes from point to point as long as it gets closer. */
  const walk = (i, x, z) => {
    for (const way of [1, -1]) for (let next = index(i + way); away(next, x, z) < away(i, x, z); next = index(i + way)) i = next;
    return i;
  };

  /**
   * Where on the line is the point (x, z)? distance is how far it is from the middle.
   * nearS is where you were a moment ago. It makes the search cheap and keeps you on your own turn of the spiral.
   */
  const nearest = (x, z, nearS, height) => {
    let i = nearS === undefined ? searchAll(x, z, height) : walk(Math.round(within(nearS) / GAP), x, z);
    const wrongLevel = height !== undefined && Math.abs(points[i][2] - height) > LOST;
    if (nearS !== undefined && (wrongLevel || away(i, x, z) > LOST ** 2)) {
      const other = searchAll(x, z, height);
      if (wrongLevel || away(other, x, z) < away(i, x, z) * .6) i = other;
    }
    let s = i * GAP, closest = away(i, x, z);
    for (const one of [i - 1, i]) {                    // the real spot lies between this point and one of its neighbors
      const j = round ? index(one) : one;
      if (j < 0 || j >= last) continue;
      const [ax, az] = points[j], dx = points[j + 1][0] - ax, dz = points[j + 1][1] - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
      if (d < closest) { closest = d; s = (j + t) * GAP; }
    }
    // Between two points the line is straight, but the road turns evenly. Go to where (x, z) lies exactly beside it, or s would jump in curves.
    let foot, side;
    for (let tries = 0; tries < 4; tries++) {
      foot = at(s);
      const sin = Math.sin(foot.yaw), cos = Math.cos(foot.yaw), dx = x - foot.x, dz = z - foot.z, ahead = -dx * sin - dz * cos;
      side = dx * cos - dz * sin;
      s = within(s + clamp(ahead / Math.max(1 - bend(s) * side, .4), -GAP, GAP));
    }
    return { s, side, distance: Math.hypot(x - foot.x, z - foot.z) };
  };

  return {
    length, points, at, nearest, round,
    /** What the line is made of at s. */
    kind: s => { let k = kinds[0][1]; for (const [from, kind] of kinds) if (from <= s) k = kind; return k; },
    /** From edge to edge, in meters. */
    width: s => { const [i, t] = between(s); return 2 * mix(points[i][3], points[i + 1][3], t); },
    bend,
  };
}

const RIGHT = { wallstreet: 1.25 };                    // meters from the middle where whoever does not steer is led to, because somebody comes the other way
const OPEN = { jump: true };                           // this lane does not end where it ends: whoever wants to drives on, over the edge of the cliff
/** The main road, with the side lanes in `lanes`. info is island.json. */
export function makeRoad(info) {
  const road = makeLine(info.road, info.surface), lanes = {};
  const closed = line => line.length > 20 && Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < GAP;
  for (const [name, lane] of Object.entries(info.lanes)) lanes[name] = Object.assign(makeLine(lane.line, [[0, lane.kind]], closed(lane.line)), { right: RIGHT[name], open: OPEN[name] });

  /** The closest of all lines: { line, name, s, side, distance }. The main road is called 'road'. */
  const closest = (x, z, height) => {
    let best = { line: road, name: 'road', ...road.nearest(x, z, undefined, height) };
    for (const [name, line] of Object.entries(lanes)) {
      const spot = line.nearest(x, z);
      if (spot.distance < best.distance && (height === undefined || Math.abs(line.at(spot.s).y - height) < 2.2)) best = { line, name, ...spot };
    }
    return best;
  };

  return Object.assign(road, { lanes, closest });
}
