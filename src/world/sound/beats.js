// The small things that keep time in the music: a pencil, clockwork, a keyboard, a heart.
import { mix } from './numbers.js';
import { FULL, HALF, hit } from './recording.js';
import { paper } from './hands.js';
import { burst, ring, slide } from './tools.js';

/** Something small and hard: its tones, and the noise of the touch. uneven: how different one is from the next. */
const click = (seconds, tones, noise, uneven = 0) => hit(seconds, FULL, .5, (out, rate, roll) => {
  const k = uneven ? mix(1 - uneven, 1 + uneven, roll()) : 1;
  ring(out, rate, tones.map(([hz, loud, fade]) => [hz * k, loud, fade]));
  burst(out, rate, roll, noise);
});
/** A drum that is mostly felt: a deep tone, a second one above it, and air. */
const thud = (seconds, deep, high, noise) => hit(seconds, HALF, .6, (out, rate, roll) => {
  slide(out, rate, deep);
  slide(out, rate, high);
  burst(out, rate, roll, noise);
});

export const beats = {
  /** A pencil taps on the table, draws a line on paper, and a short one. */
  tap: click(.12, [[640, .7, .045], [1130, .45, .03], [2210, .2, .014], [320, .35, .05]], { low: 900, high: 4000, fade: .006, loud: .25 }, .075),
  line: hit(.2, FULL, .5, (out, rate, roll) => paper(out, rate, roll, { seconds: mix(.12, .17, roll()), from: 2600, to: 3700 })),
  dash: hit(.09, FULL, .5, (out, rate, roll) => paper(out, rate, roll, { seconds: .06, from: 3400, to: 2700 })),

  /** Clockwork. */
  tick: click(.06, [[2350, .8, .012], [3720, .5, .008], [1180, .5, .02]], { low: 2000, high: 8000, fade: .003, loud: .3 }),
  tock: click(.07, [[1760, .8, .014], [2900, .4, .009], [880, .6, .024]], { low: 1500, high: 7000, fade: .003, loud: .3 }),
  ratchet: hit(.3, FULL, .5, (out, rate) => {
    for (let i = 0; i < 6; i++) ring(out, rate, [[1900 + i * 60, .5, .010], [3100, .3, .007], [950, .4, .016]], .5 + i * .1, i * .036);
  }),

  /** Keys of a good keyboard: a soft thock, not a click. The space bar is deeper. */
  key: click(.1, [[285, .8, .05], [560, .5, .03], [1420, .35, .014], [2650, .15, .008]], { at: .001, low: 700, high: 3500, fade: .010, loud: .3 }, .14),
  space: click(.14, [[172, .9, .07], [343, .5, .045], [830, .3, .02], [1900, .12, .01]], { low: 400, high: 2600, fade: .014, loud: .3 }),

  /** A heart, or a big drum with a blanket over it. */
  heart: thud(.7, { from: 88, to: 49, glide: .028, fade: .42, rise: .006 }, { from: 150, to: 98, glide: .02, fade: .13, rise: .004, loud: .3 },
    { low: 60, high: 420, fade: .05, rise: .003, loud: .25 }),
  beat: thud(.5, { from: 92, to: 58, glide: .02, fade: .24, rise: .005 }, { from: 170, to: 118, glide: .015, fade: .09, rise: .004, loud: .3 },
    { low: 80, high: 500, fade: .035, rise: .003, loud: .22 }),
};
