// What is heard in New York, and around the desk and the building site beside it: the closing bell of an exchange, cabs, a ticker, pages, a crane.
import { Filter, TURN, clamp, mix, wander } from './numbers.js';
import { FULL, HALF, THIRD, both, hit, loop } from './recording.js';
import { paper } from './hands.js';
import { push } from './life.js';
import { blow, burst, ring, slide } from './tools.js';

const arch = (t, much = 1) => Math.sin(Math.PI * clamp(t, 0, 1)) ** much;

export const newyork = {
  /** The closing bell: brass, struck by a hammer that runs on electricity, twelve times in a bit more than a second. It is tuned to a D, like the song. */
  closing: hit(5, FULL, .6, (out, rate, roll) => {
    const brass = [[293.66, .30, 4.2], [587.33, .85, 3.4], [590.1, .30, 3.0], [881.6, .22, 1.9], [1177, .52, 1.6], [1484, .24, 1.0], [1771, .34, .75], [2367, .20, .45], [3190, .11, .25], [4310, .05, .12]];
    for (let k = 0; k < 12; k++) {
      const at = Math.max(k * .104 + (roll() - .5) * .006, 0), loud = (k ? .46 : .62) * mix(.86, 1.05, roll());
      ring(out, rate, brass, loud, at);
      burst(out, rate, roll, { at, low: 1800, high: 6200, fade: .005, loud: .16 });
    }
  }, .001),

  /** The horn of a yellow cab, two notes at once, F sharp and A. The first one is short, the second one short and long. */
  honk: hit(1.0, HALF, .5, (out, rate, _, kind) => {
    const shut = new Filter(rate, 1500, .7), throat = new Filter(rate, 720, 1.6), buzz = (hz, t) => { let v = 0; for (let k = 1; k < 7; k++) v += Math.sin(TURN * hz * k * t + k) / k ** .9; return v; };
    for (const [at, long] of kind % 2 ? [[0, .11], [.19, .34]] : [[0, .17]]) for (let i = 0, from = Math.round(at * rate), n = Math.round((long + .05) * rate); i < n; i++) {
      const t = i / rate, on = clamp(t / .012, 0, 1) * clamp((long + .05 - t) / .05, 0, 1), x = on * Math.tanh(.8 * (buzz(370, t) + .9 * buzz(440.6, t)));
      out[from + i] += .7 * shut.run(x).low + .5 * throat.run(x).band;
    }
  }, .003),

  /** The door of a big old car: the latch, the thud of a lot of steel, and the window that shivers in it. */
  cabdoor: hit(.8, HALF, .55, (out, rate, roll) => {
    burst(out, rate, roll, { low: 700, high: 2800, fade: .008, loud: .5 });
    slide(out, rate, { at: .02, from: 138, to: 58, glide: .03, fade: .20, rise: .002, loud: 1 });
    burst(out, rate, roll, { at: .02, low: 140, high: 1100, fade: .05, loud: 1.1 });
    ring(out, rate, [[186, .55, .13], [322, .45, .10], [611, .28, .07], [1240, .10, .04]], 1, .02);
    for (let k = 0; k < 4; k++) ring(out, rate, [[2150 + 130 * k, .10, .02]], .8 ** k, .06 + k * .022);
  }),

  /** An old cab pulls away: a big slow engine takes a breath, and goes up a gear in the distance. */
  pull: hit(4, HALF, .5, (out, rate, roll) => {
    push(out, rate, roll, {
      seconds: 3.9, hz: t => (t < .5 ? mix(34, 92, (t / .5) ** .8) : mix(58, 84, (t - .5) / .5)), loud: t => clamp(t / .06, 0, 1) * (1 - t) ** .8 * (t > .47 && t < .53 ? .35 : 1),
      rough: .035, soft: 700, body: [[96, 2, 1.2], [210, 2.4, .9], [430, 3, .4], [900, 3, .14]],
    });
    blow(out, rate, roll, 1.1, t => mix(300, 900, t), t => .05 * arch(t, .5));
  }, .02),

  /** Steam comes out of the street. */
  steam: hit(2.4, HALF, .4, (out, rate, roll) => {
    blow(out, rate, roll, .6, t => mix(2600, 4200, arch(t)), t => .5 * clamp(t / .16, 0, 1) * (1 - t) ** 1.5);
    blow(out, rate, roll, 1.2, t => mix(500, 300, t), t => .2 * arch(t ** .6));
  }, .03),

  /** The street canyon: many motors far below, a bus that breathes, and now and then a train under the ground. */
  avenue: loop(16, THIRD, 2, (sides, rate, roll) => {
    const low = wander(roll, 7), high = wander(roll, 9), size = sides[0].length;
    both(sides, out => { blow(out, rate, roll, .8, () => 130, t => .9 + .35 * low(t)); blow(out, rate, roll, .9, () => 420, t => .30 + .16 * high(t)); blow(out, rate, roll, .8, () => 1300, () => .05); });
    for (let k = 0; k < 6; k++) {                      // six cars that drive by
      const at = (k + .15 + .6 * roll()) / 6, pan = roll() * 1.6 - .8, long = mix(.10, .20, roll()), hz = mix(260, 520, roll()), much = mix(.5, 1, roll()), f = [new Filter(rate, hz, 1), new Filter(rate, hz, 1)];
      for (let i = 0; i < size; i++) {
        const t = (i / size - at + 1.5) % 1 - .5, v = Math.exp(-((t / (long / 2.2)) ** 2));
        if (v < .01) continue;
        const x = roll() * 2 - 1;
        sides[0][i] += much * v * f[0].run(x).band * Math.sqrt((1 - pan) / 2);
        sides[1][i] += much * v * f[1].run(x).band * Math.sqrt((1 + pan) / 2);
      }
    }
    for (let i = Math.ceil(size * .52); i < size * .82; i++) {
      const v = .34 * arch((i / size - .52) / .30, 1.5) * (Math.sin(TURN * 41 * i / rate) + .6 * Math.sin(TURN * 55 * i / rate + 1)) * (.7 + .3 * Math.sin(TURN * 6.5 * i / rate));
      sides[0][i] += v; sides[1][i] += v;
    }
  }),

  /** A ticker: a little machine that types prices, a few signs at a time. */
  ticker: loop(6, HALF, 1, ([out], rate, roll) => {
    for (let t = .1; t < 5.6; t += mix(.18, .55, roll())) for (let k = 3 + Math.floor(roll() * 6); k > 0 && t < 5.8; k--, t += .066) {
      ring(out, rate, [[mix(1500, 1750, roll()), .5, .018], [2900, .2, .008], [640, .3, .02]], mix(.6, 1, roll()), t);
      burst(out, rate, roll, { at: t, low: 1500, high: 5000, fade: .003, loud: .3 });
    }
  }),

  /** Somebody turns a page. */
  pages: hit(.6, HALF, .4, (out, rate, roll) => {
    paper(out, rate, roll, { seconds: mix(.24, .34, roll()), from: 700, to: 1500, sharp: .8, grain: .9 });
    paper(out, rate, roll, { at: mix(.24, .3, roll()), seconds: .15, from: 1600, to: 900, loud: .5 });
    burst(out, rate, roll, { at: .38, low: 160, high: 900, fade: .03, loud: .35 });
  }, .01),

  /** The motor of a crane, and its small wheels on the rail. */
  crane: loop(6, HALF, 1, ([out], rate, roll) => {
    const load = wander(roll, 5);
    for (const [n, much] of [[1, .5], [2, .34], [3, .16], [5, .07]]) for (let i = 0; i < out.length; i++) out[i] += much * Math.sin(TURN * 360 * n * i / out.length + n) * (.8 + .3 * load(i / out.length));
    blow(out, rate, roll, 1.4, () => 480, () => .16);
    for (let k = 0; k < 84; k++) { const hz = mix(720, 1250, roll()); ring(out, rate, [[hz, .16, .04], [hz * 1.62, .08, .025], [hz * 2.4, .03, .014]], mix(.4, 1, roll()), k / 14 + roll() * .02); }
  }),
};
