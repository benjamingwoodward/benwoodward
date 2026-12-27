// The way of this visit, as it stands on the last page of the passport: a line over the island, and one sentence about it. It is what trip.js has noted anyway.
import { pointsOf } from '../../lib/way.ts';

const BESIDE = 6;                                      // meters from the middle of the road: farther away the car is off it
const LEAP = 3, FAR = 12;                              // so many times farther than usual from one point to the next, and at least so many meters: the car was put there, for example from the map
const SHORT = 60, NEAR = 100;                          // seconds and meters: before that there is nothing to tell
const SHARES = [[.05, 'all of it on the road'], [.2, 'a little of it off the road'], [.4, 'a good part of it off the road'], [.55, 'nearly half of it off the road'], [2, 'most of it off the road']];

/** How far a point is from the middle of the road. */
function besides(road, x, z) {
  let best = Infinity;
  for (let i = 1; i < road.length; i++) {
    const [ax, az] = road[i - 1], [bx, bz] = road[i], dx = bx - ax, dz = bz - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
const many = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const long = meters => meters < 1000 ? `${Math.round(meters / 10) * 10} meters` : `${(meters / 1000).toFixed(1)} kilometers`;
function lasting(seconds) {
  const minutes = Math.round(seconds / 60), hours = Math.floor(minutes / 60);
  return hours ? `${many(hours, 'hour')}${minutes % 60 ? ` and ${many(minutes % 60, 'minute')}` : ''}` : many(minutes, 'minute');
}

/** trip: what trip.js tells. road: its middle line, [[x, z], ...] in meters. Returns { lines, words }: the way, in as many parts as the car was put somewhere else, and a sentence, or null if there is not much to tell. */
export function journeyOf(trip, road) {
  const points = pointsOf(trip?.way), steps = points.slice(1).map(({ x, z }, i) => Math.hypot(x - points[i].x, z - points[i].z)), usual = [...steps].sort((a, b) => a - b)[Math.floor(steps.length * .6)] ?? 0;
  const lines = [];
  let line = null, seconds = 0, all = 0, off = 0;
  points.forEach(({ x, z, t }, i) => {
    const step = steps[i - 1];
    seconds += t;
    if (!line || step > Math.max(usual * LEAP, FAR)) lines.push(line = []);
    else { all += step; if (besides(road, (x + points[i - 1].x) / 2, (z + points[i - 1].z) / 2) > BESIDE) off += step; }
    line.push([x, z]);
  });
  const meters = (trip?.driven ?? 0) + (trip?.self ?? 0) || all;
  if (seconds < SHORT || meters < NEAR) return { lines, words: null };
  return { lines, words: `${long(meters)} in ${lasting(seconds)}, ${SHARES.find(([most]) => off / all <= most)[1]}.` };
}
