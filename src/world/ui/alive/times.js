// When everything happens in the opening, in seconds, and how the view flies through it. See index.js.
import { clamp, look, mix, soft } from './pen.js';

export const STANDS = [1.0, 1.55];                     // the machine leaves the paper
export const TOUCHES = 1.55;                           // the wire that the child has left open reaches the machine
export const LIT = [1.6, 2.05];                        // the current runs from the battery through the coil
export const FIRES = 2.3, LANDS = 2.98;                // the bolt leaves the machine, and strikes the next sheet
export const RUNS = [LANDS, 3.95];                     // from there it runs along the road up to the summit
export const ENDS = 4.35;                              // everything lies as it does in the plan

const QUARTER = Math.PI / 2;
/** Goes through all of the keys, each [time, ...values], without a stop in between. Where the time of the next key is the same, it stands still. */
export function along(keys, t) {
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
const { max, min } = Math;

/** The way of the view. place: { wide, high (the part of the window that no words cover), middle, foot (the machine), strike }. Returns a function of the time. */
export function flight({ wide, high, middle, foot, strike }) {
  const m = min(high * .5 / 182, wide * .6 / 215), [x, y] = foot, far = strike[0] - x, upright = high > wide;
  //  time   x, y, z of the point in the middle                      size       turn   down
  const keys = [
    [0, x - 6, y - 150, 0, 4.2 * m, -.62, .5],
    [.5, x - 118, y - 104, 0, 1.75 * m, -.22, .62],
    [1.0, x - 62, y - 30, 0, .92 * m, .16, .74],
    [1.55, x - 40, y + 6, 58, .98 * m, .62, .44],
    [2.05, x - 36, y, 78, 1.12 * m, .88, .3],
    [2.3, x - 30, y, 84, 1.2 * m, .95, .27],
    [2.5, x + far * .2, y, 40, 1.5 * m, 1.24, .22],
    [2.8, x + far * .74, y, 14, 1.7 * m, 1.38, .22],
    [3.02, x + far * .99, y, 4, 1.55 * m, 1.3, .32],
    [3.5, mix(strike[0], middle[0], .62), mix(strike[1], middle[1], .7), 0, mix(1.45 * m, 1, .7), .62, .92],
    [ENDS - .1, ...middle, 0, 1, 0, QUARTER],
  ];
  return t => { const [a, b, c, large, turn, down] = along(keys, t); look(a, b, c, large, turn, min(down, QUARTER)); return { large, turn, down }; };
}
/** How low the eye is, from 0 (straight above) to 1. */
export const lowOf = down => 1 - soft((down - .4) / 1.1);
export const near = (t, at, takes) => clamp(1 - Math.abs(t - at) / takes);
