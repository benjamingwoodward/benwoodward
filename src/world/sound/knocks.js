// Everything the car bumps into, and what else happens to it once: springs, a hop, a splash, the horn.
import { TURN, clamp, mix } from './numbers.js';
import { HALF, hit } from './recording.js';
import { burst, cracks, ring, slide } from './tools.js';

/** A knock with a body: tones of the thing that was hit [hertz, loudness, seconds], the noise of the touch, and a thud that ends at this many hertz. */
const knock = (seconds, tones, [low, high, fade, loud], thud, heavy = .8) => hit(seconds, HALF, .5, (out, rate, roll) => {
  const k = mix(.92, 1.09, roll());
  ring(out, rate, tones.map(([hz, much, seconds]) => [hz * k * mix(.985, 1.015, roll()), much * mix(.7, 1.2, roll()), seconds]));
  burst(out, rate, roll, { low, high, fade, rise: .001, loud });
  if (thud) slide(out, rate, { from: thud * 1.9, to: thud, glide: .018, fade: .2, rise: .003, loud: heavy });
});

export const knocks = {
  /** A loose board of a bridge. */
  plank: knock(.4, [[132, 1, .13], [208, .7, .10], [347, .5, .07], [610, .25, .04], [1080, .1, .02]], [200, 1800, .015, .25]),
  /** The springs meet the rubber stops. */
  thump: knock(.5, [[96, .5, .12], [310, .10, .05], [780, .03, .03]], [80, 500, .05, .3], 47),
  wood: knock(.6, [[164, 1, .16], [286, .75, .11], [452, .5, .08], [830, .3, .05], [1420, .12, .025]], [200, 2600, .02, .35], 62),
  stone: knock(.5, [[118, .6, .10], [540, .35, .05], [1240, .28, .035], [2150, .14, .02]], [500, 4200, .025, .45], 58, .4),
  metal: knock(.9, [[212, .8, .35], [347, .6, .5], [571, .45, .4], [903, .28, .3], [1490, .14, .18]], [400, 3500, .02, .3], 60),
  /** Cardboard with something light in it. */
  parcel: knock(.4, [[142, .8, .07], [236, .6, .05], [415, .3, .03]], [250, 1900, .035, .5]),
  cone: knock(.4, [[208, .9, .09], [420, .5, .05], [690, .2, .03]], [300, 1500, .02, .3]),
  barrel: knock(.9, [[98, 1, .30], [187, .7, .26], [291, .4, .2], [512, .16, .12]], [150, 1600, .02, .3]),

  /** Snow that takes the bump, and falls. */
  powder: hit(.9, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 110, to: 52, glide: .02, fade: .2, rise: .005, loud: .9 });
    cracks(out, rate, roll, [2600, 500, 2600, .003, .010, .5, 2.2], t => t < .02 ? t * 50 : Math.exp(-4.5 * t));
    burst(out, rate, roll, { low: 200, high: 1400, fade: .22, rise: .008, loud: .4 });
  }),

  splash: hit(1.4, HALF, .5, (out, rate, roll) => {
    burst(out, rate, roll, { low: 180, high: 1500, fade: .5, rise: .03, loud: .8 });
    burst(out, rate, roll, { at: .05, low: 900, high: 4500, fade: .7, rise: .05, loud: .35 });
    for (let i = 0; i < 60; i++) {
      const hz = 320 * 5 ** roll(), at = .06 + 1.1 * roll() ** 1.6;
      slide(out, rate, { at, from: hz, to: hz * mix(1.15, 1.8, roll()), glide: .025, fade: mix(.03, .08, roll()), rise: .003, loud: .16 * (1 - at / 1.4) ** 2.5 });
    }
  }, .01),

  /** The springs push the car up: a short, round "hup". */
  hop: hit(.5, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 82, to: 156, glide: .07, fade: .32, rise: .02 });
    slide(out, rate, { from: 164, to: 312, glide: .07, fade: .2, rise: .02, loud: .25 });
    burst(out, rate, roll, { low: 300, high: 1500, fade: .12, rise: .015, loud: .12 });
  }, .004),

  /** Two trumpets with a friendly third between them, F sharp and A: a short toot and a longer one. */
  horn: hit(.95, HALF, .5, (out, rate) => {
    for (const [at, seconds] of [[0, .13], [.22, .46]]) for (const hz of [369.99, 440]) {
      const start = Math.round(at * rate), n = Math.round((seconds + .09) * rate);
      for (let i = 0; i < n; i++) {
        const t = i / rate, swell = Math.min(1, t / .018) * clamp((seconds + .09 - t) / .09, 0, 1) ** 1.5;
        const bend = hz * (1 - .012 * Math.exp(-t / .02)), bright = .55 + .45 * Math.min(1, t / .05);
        let v = 0;
        for (let k = 1; k <= 9; k++) v += Math.sin(TURN * bend * k * t + k) * bright ** (k - 1) / k ** .8 / (1 + (hz * k / 1300) ** 2.4);
        out[start + i] += v * swell;
      }
    }
  }, .002),
};
