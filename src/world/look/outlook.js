// Where visitors look from. A stroke that nobody can see from the road is never made, and what stands close to the road gets the small ones.
import { heightReader } from '../unpack.js';
import { FADE, FAR, LEAST, rankAt } from './pack.js';

const EYE = 3.6, EVERY = 4;                            // the camera hangs this high over the road. One look every so many meters is enough
const LENS = 1240;                                     // how large one meter is at one meter distance, in thousandths of the picture's height
const FROM_ABOVE = 80, HIDDEN = 160;                  // tops and backs are seen from the air at most, or by somebody who leaves the road
const CLOSE = 7;                                       // the car, the animals and all that has no fixed place: they come this close

/** Strokes for all places together, for computers and for phones. The trees have their own. */
const ROOM = { computer: 700000, phone: 140000 };

/**
 * What the painter has to know about the whole island: { eyes, thin, rooms }. eyes: places to look from, three numbers each.
 * thin: how much larger the smallest stroke is than on a strong computer, see thrift.js. rooms: how many strokes each place may have.
 */
export function islandFacts(info, heights, places, phone) {
  const height = heightReader(info, heights), eyes = [], line = ([x, z], i) => { if (i === 0 || Math.hypot(x - eyes.at(-3), z - eyes.at(-1)) >= EVERY) eyes.push(x, height(x, z) + EYE, z); };
  info.road.forEach(line);
  for (const lane of Object.values(info.lanes)) lane.line.forEach(line);

  // a place gets more, the more there is to see and the closer it stands
  const weights = {};
  let all = 0;
  for (const [name, { big, fine, alone }] of Object.entries(places)) {
    let sum = 0;
    for (const { ni, lo, hi } of [...big?.pieces ?? [], ...fine?.pieces ?? []]) {
      let near = alone ? CLOSE : Infinity;
      if (!alone) for (let i = 0; i < eyes.length; i += 3) near = Math.min(near, Math.hypot(Math.max(lo[0] - eyes[i], 0, eyes[i] - hi[0]), Math.max(lo[2] - eyes[i + 2], 0, eyes[i + 2] - hi[2])));
      const x = hi[0] - lo[0], y = hi[1] - lo[1], z = hi[2] - lo[2];
      sum += (ni / 3 + 12 * Math.min(x * y + y * z + z * x, 400)) * Math.min(1, 25 / (near + 5));
    }
    all += weights[name] = sum;
  }
  const room = phone ? ROOM.phone : ROOM.computer;
  return { eyes: new Float32Array(eyes), thin: phone ? 1.9 : 1, rooms: Object.fromEntries(Object.entries(weights).map(([name, weight]) => [name, Math.round(room * weight / all)])) };
}

/** For a painter who does not know the island: everything is near, and there is room for all of it. */
export const ANYWHERE = { eyes: new Float32Array(0), thin: 1, rooms: {} };

/** From how close something can be seen that faces in direction n. wide: about how large it is. alone: it can be anywhere. */
export function distanceTo({ eyes }, alone, x, y, z, nx, ny, nz, wide) {
  let seen = Infinity, near = Infinity;
  if (alone || !eyes.length) return CLOSE;
  for (let i = 0; i < eyes.length; i += 3) {
    const a = eyes[i] - x, b = eyes[i + 1] - y, c = eyes[i + 2] - z, square = a * a + b * b + c * c;
    if (square < near) near = square;
    if (square >= seen) continue;
    const front = a * nx + b * ny + c * nz + wide * .3;
    if (front > 0 && front * front > square * .008) seen = square;
  }
  const above = Math.max(near, (ny > -.35 ? FROM_ABOVE : HIDDEN) ** 2);
  return Math.max(3, Math.sqrt(Math.min(seen, above)) - wide);
}

/** The highest rank of a stroke that can still be seen from there, 0 to 1. thin: see islandFacts. */
export const capOf = (width, length, distance, thin) => rankAt(width * LENS / (LEAST * thin * distance * (1 + distance / FADE)), width, length, FAR.models);
