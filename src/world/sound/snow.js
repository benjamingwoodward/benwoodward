// What is heard in the snow: knuckles on a door, a board that turns its lines, ice that sings and never breaks, huskies far away, and snow that lets go of a fir.
import { Filter, TURN, clamp, mix, wander } from './numbers.js';
import { FULL, HALF, THIRD, hit } from './recording.js';
import { blow, burst, ring, slide } from './tools.js';

const swell = (t, up, down) => clamp(t / up, 0, 1) * clamp((1 - t) / down, 0, 1);

export const snow = {
  /** Once, with a glove, on a heavy wooden door. */
  knock: hit(.3, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 260, to: 158, glide: .006, fade: .16, rise: .0008, loud: .9 });
    ring(out, rate, [[212, .5, .26], [388, .28, .16], [655, .12, .09]], 1);
    burst(out, rate, roll, { low: 240, high: 1700, fade: .016, loud: .45 });
  }),

  /** One line of the departure board turns: forty small leaves in half a second, and the last one stays. */
  departures: hit(.62, FULL, .42, (out, rate, roll) => {
    for (let i = 0; i < 34; i++) { const t = i / 33, at = .47 * t ** .92 + .006 * roll(); burst(out, rate, roll, { at, low: 1100, high: 6800, fade: .009, rise: .0002, loud: mix(.4, .8, roll()) * (1 - .3 * t) }); ring(out, rate, [[mix(700, 900, roll()), .12, .02]], 1, at); }
    burst(out, rate, roll, { at: .5, low: 500, high: 4200, fade: .024, loud: .9 }); ring(out, rate, [[430, .3, .05]], 1, .5);
  }),

  /** A crack runs through the ice, from here to the shore: it snaps, and then the whole lake sings, lower and lower. It holds. */
  icesong: hit(3.4, HALF, .5, (out, rate, roll) => {
    for (let i = 0; i < 26; i++) { const t = i / 25, at = .012 + .82 * t ** 1.2; burst(out, rate, roll, { at, low: 900, high: 7500, fade: .01 + .02 * roll(), rise: .0002, loud: .8 * (1 - .72 * t) * mix(.5, 1, roll()) }); }
    for (const [at, from, to, fade, loud] of [[.02, 1900, 118, 1.5, .55], [.16, 2600, 172, 1.1, .32], [.42, 1400, 86, 2.4, .6], [.95, 900, 104, 1.7, .22]]) slide(out, rate, { at, from, to, glide: .085, fade, rise: .004, loud });
    ring(out, rate, [[86, .24, 2.8], [129, .12, 2.2]], 1, .5);
  }),

  /** Two floes touch under the bridge. */
  floe: hit(.9, HALF, .45, (out, rate, roll, kind) => {
    const hz = [196, 247, 165][kind] ?? 196;
    ring(out, rate, [[hz, .6, .34], [hz * 2.32, .32, .2], [hz * 4.1, .16, .1], [hz * 6.3, .08, .05]], 1);
    slide(out, rate, { from: hz * 1.6, to: hz * .6, glide: .02, fade: .22, loud: .5 });
    burst(out, rate, roll, { low: 500, high: 5200, fade: .02, loud: .3 });
    for (let i = 0; i < 5; i++) slide(out, rate, { at: .12 + .5 * roll(), from: 420, to: 900 + 500 * roll(), glide: .02, fade: .05, loud: .1 });
  }),

  /** A husky, somewhere behind the houses: it lifts its head and holds the tone. The second one is older. */
  howl: hit(2.6, THIRD, .42, (out, rate, roll, kind) => {
    const sway = wander(roll, 8), base = kind ? 330 : 415, throat = new Filter(rate, kind ? 760 : 930, 1.6);
    for (let i = 0, phase = 0; i < out.length; i++) {
      const t = i / out.length, up = clamp(t / .2, 0, 1), down = clamp((t - .62) / .38, 0, 1), hz = base * mix(.62, 1, up * (2 - up)) * mix(1, .7, down ** 1.5) * (1 + .012 * Math.sin(TURN * 5.2 * t * 2.6) * up + .01 * sway(t));
      phase += hz / rate;
      let v = 0;
      for (const [n, much] of [[1, .8], [2, .4], [3, .2], [4, .08], [5, .04]]) v += much * Math.sin(TURN * n * phase);
      out[i] += (v * .75 + throat.run(v + .25 * (roll() * 2 - 1)).band * .5) * swell(t, .14, .42) ** 1.2;
    }
  }, .02),

  /** Snow slides from a branch and lands in the snow. */
  flump: hit(.85, HALF, .5, (out, rate, roll) => {
    blow(out, rate, roll, .5, t => mix(3400, 900, t), t => .15 * swell(t, .3, .6));
    burst(out, rate, roll, { at: .34, low: 70, high: 620, fade: .22, rise: .02, loud: 1.4 });
    slide(out, rate, { at: .34, from: 96, to: 48, glide: .04, fade: .2, rise: .012, loud: .6 });
  }, .04),

  /** The horn of the car, as one hears it beside a church: far, short and ashamed of itself. */
  hushed: hit(.36, THIRD, .4, (out, rate) => {
    ring(out, rate, [[311, .5, .3], [392, .42, .28], [622, .1, .12]], 1);
    slide(out, rate, { from: 330, to: 300, glide: .05, fade: .24, rise: .01, loud: .5 });
  }, .012),

  /** The clock of the station: one second. */
  second: hit(.12, FULL, .4, (out, rate, roll, kind) => {
    burst(out, rate, roll, { low: 1800, high: 7600, fade: .006, rise: .0002, loud: .7 });
    ring(out, rate, [[kind ? 1290 : 1520, .3, .03], [kind ? 540 : 610, .25, .035]], 1);
  }),
};
