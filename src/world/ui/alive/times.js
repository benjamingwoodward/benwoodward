// When everything happens in the opening, in seconds, and how the view flies through it. See index.js.
import { clamp, look, mix, rough, soft } from './pen.js';

export const STANDS = [1.0, 1.55];                     // the machine leaves the paper
export const TOUCHES = 1.6;                            // the wire that the child has left open reaches the machine
export const FLOWS = [1.62, 1.92];                     // the current runs from the battery up to the coil
export const LIGHTS = 1.86, EACH = .05;                // there the first ring lights up, and then one after another
export const HOLDS = 2.14;                             // all of it glows and nothing else happens
export const FIRES = 2.36, LANDS = 2.98;               // the bolt leaves the machine, and strikes the next sheet
export const RUNS = [LANDS, 3.86];                     // from there it runs along the road up to the summit
export const LIES = [3.72, 4.26];                      // the island, which has risen around the road, becomes flat again
export const ENDS = 4.35;                              // everything lies as it does in the plan

const { exp, max, min } = Math, QUARTER = Math.PI / 2;
/** Goes through all of the keys, each [time, ...values], without a stop in between. */
function along(keys, t) {
  let i = keys.findIndex(([at]) => at > t);
  if (i === 0) return keys[0].slice(1);
  if (i < 0) return keys[keys.length - 1].slice(1);
  const a = keys[i - 1], b = keys[i], z = keys[max(i - 2, 0)], c = keys[min(i + 1, keys.length - 1)], d = b[0] - a[0], u = (t - a[0]) / d, u2 = u * u, u3 = u2 * u;
  return a.slice(1).map((v, k) => {
    k++;
    const from = i > 1 ? (b[k] - z[k]) / (b[0] - z[0]) : 0, to = i < keys.length - 1 ? (c[k] - a[k]) / (c[0] - a[0]) : 0;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * d * from + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * d * to;
  });
}

/** The way of the view. wide, high: the part of the window that no words cover, middle: of that. foot: the machine. Returns a function of the time. */
export function flight({ wide, high, middle, foot, strike }) {
  const m = min(high * .5 / 182, wide * .6 / 215), [x, y] = foot, far = strike[0] - x, upright = high > wide * .8;
  //  time   x, y, z of the point in the middle                      size       turn   down
  const keys = [
    [0, x - 10, y - 152, 0, 4.4 * m, -.66, .5],
    [.5, x - 104, y - 100, 0, 1.8 * m, -.24, .62],
    [1.0, x - (upright ? 40 : 58), y - 26, 0, (upright ? .8 : .94) * m, .16, .74],
    [1.55, x - 36, y + 4, 60, 1.02 * m, .6, .42],
    [2.05, x - 34, y, 80, 1.2 * m, .86, .28],
    [2.36, x - 30, y, 86, 1.3 * m, .93, .25],
    [2.53, x + far * .2, y, 42, 1.5 * m, 1.2, .2],
    [2.8, x + far * .74, y, 16, 1.75 * m, 1.36, .2],
    [3.02, x + far * .985, y, 6, 1.6 * m, 1.28, .3],
    [3.4, mix(strike[0], middle[0], .8), mix(strike[1], middle[1], .8), 0, 1.04, .78, .58],
    [3.8, ...middle, 0, .95, .3, .92],
    [ENDS - .08, ...middle, 0, 1, 0, QUARTER],
  ];
  return t => {
    const [a, b, c, large, turn, down] = along(keys, t), shakes = [[FIRES, 5], [LANDS, 9]].reduce((sum, [at, strong]) => sum + (t > at ? strong * exp((at - t) * 9) : 0), 0) / large;
    look(a + shakes * rough(t * 31, 3), b + shakes * rough(t * 27, 5), c + shakes * rough(t * 37, 7), large, turn, min(down, QUARTER));
    return { x: a, y: b, large, down };
  };
}
/** How low the eye is, from 0 (straight above) to 1. */
export const lowOf = down => 1 - soft((down - .4) / 1.1);
/** From 0 to 1 and back, around a moment. */
export const near = (t, at, takes) => clamp(1 - Math.abs(t - at) / takes);
