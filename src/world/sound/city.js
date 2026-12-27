// What is heard in the city: relays that switch the lamps on, one note for each day of a week, the rollers under a parcel, and a large shop that opens. And on the summit: the wheels of a dome.
import { Filter, TURN, clamp, hertz, mix } from './numbers.js';
import { FULL, HALF, hit } from './recording.js';
import { burst, ring, slide } from './tools.js';

export const city = {
  /** A relay falls, and a row of lamps comes on: a click in a metal box, and the hum of the first half second. */
  relay: hit(.9, HALF, .5, (out, rate, roll) => {
    ring(out, rate, [[212, .5, .06], [486, .36, .05], [1130, .22, .03], [2350, .09, .015]], 1);
    burst(out, rate, roll, { low: 900, high: 4200, fade: .006, loud: .5 });
    burst(out, rate, roll, { at: .028, low: 400, high: 2200, fade: .012, loud: .25 });
    for (let i = 0, n = out.length; i < n; i++) {
      const t = i / rate, on = clamp(t / .03, 0, 1) * Math.exp(-t * 7);
      out[i] += on * .075 * (Math.sin(TURN * 100 * t) + .5 * Math.sin(TURN * 200 * t) + .22 * Math.sin(TURN * 300 * t));
    }
  }, .004),

  /** One day of the week: a soft mallet on a bar of wood over a tube. */
  weekday: hit(1.7, HALF, .55, (out, rate, roll) => {
    const hz = hertz(74);
    ring(out, rate, [[hz, .62, .95], [hz * 2, .10, .5], [hz * 3.93, .22, .16], [hz * 9.2, .06, .04]], 1);
    ring(out, rate, [[hz / 2, .22, 1.3]], 1, .004);
    burst(out, rate, roll, { low: 250, high: 1900, fade: .012, loud: .22 });
  }),

  /** A parcel runs over rollers, for six seconds: a soft clatter that gets faster and goes on at one pace, and the belt below it. */
  rollers: hit(6.4, HALF, .5, (out, rate, roll) => {
    const belt = new Filter(rate, 340, 1.2);
    for (let i = 0, n = out.length; i < n; i++) { const t = i / rate, on = clamp(t / .5, 0, 1) * clamp((6.2 - t) / .5, 0, 1); out[i] += on * .22 * belt.run(roll() * 2 - 1).band * (1 + .3 * Math.sin(TURN * 8.6 * t)); }
    for (let t = .06, k = 0; t < 5.9; k++) {
      const loud = clamp(t / .4, 0, 1) * clamp((6 - t) / .5, 0, 1) * mix(.55, 1, roll()), up = 1 + .06 * (k % 4) + .05 * roll();
      ring(out, rate, [[236 * up, .30, .05], [417 * up, .34, .035], [905 * up, .12, .02]], loud * .62, t);
      burst(out, rate, roll, { at: t, low: 300, high: 1500, fade: .010, loud: .13 * loud });
      t += mix(.165, .094, clamp(t / 1.2, 0, 1)) * mix(.93, 1.07, roll());
    }
  }, .02),

  /** The large shop opens: a wide chord, low strings first, small bells last, and the bell over its door. */
  storefront: hit(5.6, FULL, .6, (out, rate, roll) => {
    for (const [k, note] of [38, 50, 57, 62, 66, 69].entries()) {
      const hz = hertz(note), late = k * .035;
      for (const off of [-.0022, .0004, .0026]) for (let i = Math.round(late * rate), n = out.length; i < n; i++) {
        const t = i / rate - late, on = clamp(t / .16, 0, 1) * Math.exp(-t * .85) * clamp((5.4 - t) / .6, 0, 1);
        const p = TURN * hz * (1 + off) * t;
        out[i] += on * .058 * (Math.sin(p) + .42 * Math.sin(2 * p) + .2 * Math.sin(3 * p) + .08 * Math.sin(4 * p));
      }
    }
    [74, 78, 81, 86].forEach((note, i) => ring(out, rate, [[hertz(note), .30, 1.5], [hertz(note) * 2.76, .08, .5], [hertz(note) * 5.4, .03, .16]], .55, .05 + i * .085));
    ring(out, rate, [[2637, .16, .5], [3951, .09, .32], [5274, .04, .2]], .55, .46);
    slide(out, rate, { from: 96, to: 73.4, fade: .7, rise: .01, loud: .36 });
    burst(out, rate, roll, { low: 1800, high: 7000, fade: .5, rise: .12, loud: .03 });
  }, .03),

  /** The dome of the observatory turns a little: small wheels on a rail, and the teeth of a crank. */
  turning: hit(2.4, HALF, .5, (out, rate, roll) => {
    const rail = new Filter(rate, 190, 2.4);
    for (let i = 0, n = out.length; i < n; i++) { const t = i / rate, on = clamp(t / .35, 0, 1) * clamp((2.2 - t) / .7, 0, 1); out[i] += on * .75 * rail.run(roll() * 2 - 1).band * (1 + .35 * Math.sin(TURN * 5.2 * t)); }
    for (let t = .12; t < 1.9; t += mix(.13, .24, t / 1.9)) ring(out, rate, [[640, .26, .03], [1480, .22, .02], [2920, .08, .012]], .42 * mix(1, .5, t / 1.9) * mix(.8, 1.1, roll()), t);
  }, .02),
};
