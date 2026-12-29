// What is heard up in the mountains: a glacier that moves by the width of a finger, the cable of a lift, and six medals in the wind.
import { TURN, clamp, mix } from './numbers.js';
import { FULL, HALF, THIRD, hit, loop } from './recording.js';
import { push } from './life.js';
import { blow, burst, cracks, ring, slide } from './tools.js';

const arch = (t, much = 1) => Math.sin(Math.PI * clamp(t, 0, 1)) ** much;

export const mountain = {
  /** Rain in the canopy and a few closer drops falling from the branches. */
  downpour: loop(8, THIRD, 2, (sides, rate, roll) => {
    const gust = t => .8 + .11 * Math.sin(t * TURN) + .09 * Math.cos(t * TURN * 3);
    for (const out of sides) {
      blow(out, rate, roll, .7, t => 510 + 510 * gust(t), t => gust(t) * .48, 'low');
      blow(out, rate, roll, 1, () => 1420, t => gust(t) * .085);
      cracks(out, rate, roll, [92, 320, 1150, .015, .032, .24, 2.7]);
      for (let drop = 0; drop < 80; drop++) {
        const hz = mix(560, 1450, roll());
        slide(out, rate, { at: 8 * roll(), from: hz, to: hz * 1.28, glide: .011, fade: .042, loud: .34 * roll() ** 2, loop: true });
      }
    }
  }),

  /** One low crack, the long roll behind it and overlapping returns from the ridge. */
  thunder: hit(5.8, THIRD, .78, (sides, rate, roll) => {
    for (const [ear, out] of sides.entries()) {
      burst(out, rate, roll, { low: 120, high: 1400, rise: .025, fade: .52, loud: .42 });
      burst(out, rate, roll, { low: 48, high: 280, rise: .032, fade: 1.4, loud: 1.5 });
      for (const [at, loud, spread] of [[0, 1, 0], [.22, .86, .06], [.78, .69, -.09], [1.6, .53, .12], [2.16, .32, -.04]]) {
        burst(out, rate, roll, { at: at + ear * spread, low: 28, high: 145 - at * 27, rise: .16 + at * .12, fade: 5.2 - at * .51, loud: 2.1 * loud });
      }
    }
  }, .005, 2),

  /** Far below the ice something gives way. One feels it more than one hears it. */
  glacier: hit(3.6, THIRD, .5, (out, rate, roll) => {
    push(out, rate, roll, { seconds: 3.2, hz: t => mix(24, 13, t), loud: t => arch(t ** .6, 1.6), rough: .3, soft: 500, body: [[52, 3, 1], [96, 4, .8], [171, 4, .5], [310, 3, .22]] });
    slide(out, rate, { at: .1, from: 48, to: 31, glide: 1.1, fade: 3.4, rise: .5, loud: .5 });
    cracks(out, rate, roll, [9, 300, 1500, .01, .05, .28, 2.2], t => arch(t, .7));
  }, .02),

  /** The cable of a ski lift, and the wheels at every mast. */
  lift: loop(6, HALF, 1, ([out], rate, roll) => {
    for (const [hz, much] of [[82, .5], [164, .3], [246, .14]]) { const turns = hz * 6; for (let i = 0; i < out.length; i++) out[i] += much * Math.sin(TURN * turns * i / out.length); }
    blow(out, rate, roll, 1, () => 520, () => .10);
    for (let k = 0; k < 3; k++) {
      ring(out, rate, [[270, .7, .10], [520, .4, .08], [1180, .2, .05]], mix(.7, 1, roll()), 2.2 + k * .17);
      burst(out, rate, roll, { at: 2.2 + k * .17, low: 300, high: 1600, fade: .03, loud: .3 });
    }
  }),

  /** Six medals on their ribbons touch each other. */
  medals: hit(1.7, FULL, .42, (out, rate, roll) => {
    for (let k = 0; k < 9; k++) {
      const at = .9 * (k / 9) ** 1.25 + .03 * roll(), hz = [2093, 2349, 2637, 3136, 3520, 2794][k % 6] * mix(.995, 1.005, roll()), much = mix(.35, 1, roll()) * (1 - k / 13);
      ring(out, rate, [[hz, .5, .5], [hz * 2.41, .24, .22], [hz * 3.9, .1, .09]], much, at);
      burst(out, rate, roll, { at, low: 3000, high: 9000, fade: .004, loud: .3 * much });
    }
  }),
};
