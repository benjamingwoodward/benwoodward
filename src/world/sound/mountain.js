// What is heard up in the mountains: a glacier that moves by the width of a finger, the cable of a lift, and six medals in the wind.
import { TURN, clamp, mix } from './numbers.js';
import { FULL, HALF, THIRD, hit, loop } from './recording.js';
import { push } from './life.js';
import { blow, burst, cracks, ring, slide } from './tools.js';

const arch = (t, much = 1) => Math.sin(Math.PI * clamp(t, 0, 1)) ** much;

export const mountain = {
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
