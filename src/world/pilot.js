// Flies the camera along a film: a list of keys that it passes one after the other, each at a speed of its own, without a stop and without a jerk.
//
// A key says where the camera is, what it sees there and how fast it is:
//   at: [x, y, z]
//   look: [x, y, z], a point. Or way: [compass, up], a direction in degrees. 90 on the compass is east, and up counts from the horizon
//   lens: how much it sees from top to bottom, in degrees
//   v: meters per second. Or dt: the seconds until the next key
//   then: [x, y, z], for a hidden cut. The camera goes on from this place, so only the sky may be in the picture there
// Whatever else is in a key is for others, who follow the film with the light, for example.
//
// It turns by angles, as a head does. If it went from one point to look at to the next, the picture would race where such a point is near.

const DEGREE = Math.PI / 180;
const SLOWEST = 1;                                     // m/s: it never takes longer than at this speed, not even from a stop to a stop
const LEAN = .1, MOST = .14;                           // how far it leans into a curve: radians for each radian per second that it turns, and at most
const SOFT = .16;                                      // seconds: over about twice this time before and after a key its corner is rounded off
const MOMENT = .05;                                    // seconds: it compares the directions so long before and after now to know how fast it turns
const YAW = 3;                                         // where the direction stands in a row of numbers, see below

/** Every moment is a mean of these moments around it, and that takes the corners off. */
const AROUND = [-1.75, -1.25, -.75, -.25, .25, .75, 1.25, 1.75].map(later => ({ later, counts: Math.exp(-later * later / 2) }));
const ALL = AROUND.reduce((sum, { counts }) => sum + counts, 0);

const ease = t => { t = Math.min(t, 1); return t * t * (3 - 2 * t); };
const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;

/** Where a key looks, in radians: around, counted from north to the west, and up. */
function wayOf({ at: [x, y, z], look, way }) {
  if (way) return [-way[0] * DEGREE, way[1] * DEGREE];
  const [a, b, c] = look;
  return [Math.atan2(x - a, z - c), Math.atan2(b - y, Math.hypot(a - x, c - z))];
}

/** Which of these times was the last one at t. The end does not count, because nothing begins there. */
function lastBefore(times, t) {
  let i = times.length - 2;
  while (i > 0 && times[i] > t) i--;
  return i;
}

/** A soft curve through rows of numbers at these times. It rests at both ends. Returns the row at a moment. */
function makeCurve(times, rows) {
  const end = times.length - 1, seconds = times[end];
  const slopes = rows.map((row, i) => row.map((v, k) => {
    if (i === 0 || i === end) return 0;
    const before = times[i] - times[i - 1], after = times[i + 1] - times[i];
    return ((v - rows[i - 1][k]) / before * after + (rows[i + 1][k] - v) / after * before) / (before + after);
  }));
  const sharp = t => {
    const i = lastBefore(times, t), time = times[i + 1] - times[i], u = (t - times[i]) / time, w = 1 - u;
    return rows[i].map((v, k) => w * w * ((1 + 2 * u) * v + u * time * slopes[i][k]) + u * u * ((1 + 2 * w) * rows[i + 1][k] - w * time * slopes[i + 1][k]));
  };
  return t => {
    const wide = SOFT * ease(t) * ease(seconds - t), sum = rows[0].map(() => 0);                          // closer together near the ends, so that it still begins and ends exactly there and at rest
    for (const { later, counts } of AROUND) sharp(t + later * wide).forEach((v, k) => { sum[k] += v * counts / ALL; });
    return sum;
  };
}

/**
 * keys: the film. view: the driving view where it ends, { at, look, lens, roll }.
 * Returns { seconds, pose(t, view) }. The driving view goes on living while the film runs, so it wants to know the newest one each time.
 * A pose is { at, look, lens, roll, key, scene }. key: the last one that it has passed. scene: how many hidden cuts lie behind it.
 */
export function makePilot(keys, view) {
  const film = [...keys, { ...view, v: 0 }], times = [0], ways = [wayOf(film[0])], gaps = [[0, 0, 0]], scenes = [film[0].then ? 1 : 0];
  /** The way around that is closest to the one before. */
  const follow = ([yaw, up], [before]) => [before + wrap(yaw - before), up];
  for (let i = 1; i < film.length; i++) {
    const last = film[i - 1], key = film[i], from = last.then ?? last.at, far = Math.hypot(...key.at.map((v, k) => v - from[k]));
    times.push(times[i - 1] + (last.dt ?? far / Math.max((last.v + key.v) / 2, SLOWEST)));
    ways.push(follow(wayOf(key), ways[i - 1]));
    gaps.push(gaps[i - 1].map((v, k) => v + last.at[k] - from[k]));          // the curve knows nothing of hidden cuts: it goes on as if there were no gap, and the gap is taken out again afterwards
    scenes.push(scenes[i - 1] + (key.then ? 1 : 0));
  }
  const rowOf = (key, i, way) => [...key.at.map((v, k) => v + gaps[i][k]), ...way, key.lens, key.roll ?? 0];
  const rows = keys.map((key, i) => rowOf(key, i, ways[i])), end = keys.length, seconds = times[end];

  /** The same moment for one before the start or after the end, as in a mirror. */
  const within = t => seconds - Math.abs(seconds - Math.abs(t));

  return {
    seconds,
    pose(t, view) {
      const curve = makeCurve(times, [...rows, rowOf(view, end, follow(wayOf(view), ways[end - 1]))]), i = lastBefore(times, t);
      const [x, y, z, yaw, up, lens, roll] = curve(t), turns = (curve(within(t + MOMENT))[YAW] - curve(within(t - MOMENT))[YAW]) / 2 / MOMENT;
      const at = [x, y, z].map((v, k) => v - gaps[i + 1][k]), far = 20;
      return {
        at, look: [at[0] - Math.sin(yaw) * Math.cos(up) * far, at[1] + Math.sin(up) * far, at[2] - Math.cos(yaw) * Math.cos(up) * far],
        lens, roll: roll + MOST * Math.tanh(turns * LEAN / MOST), key: film[i], scene: scenes[i],
      };
    },
  };
}
