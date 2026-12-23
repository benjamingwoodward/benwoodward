// How every instrument of the music is built. Each recipe gives one note.
import { Filter, endless, mix } from './numbers.js';
import { FULL, HALF, QUARTER, THIRD, edges, hit, loop } from './recording.js';
import { burst, players, ring, slide, string } from './tools.js';

/** Bars, bells and glasses do not have even overtones like a string. tones: [times the base pitch, loudness, seconds]. */
const bar = (hz, tones, long = 1) => tones.map(([k, loud, fade]) => [hz * k, loud, fade * long]);
/** What a wooden box makes louder. peaks: [hertz, width, how much]. */
const wood = peaks => f => peaks.reduce((sum, [hz, width, much]) => sum + much / (1 + ((f - hz) / width) ** 2), 1);

export const instruments = {
  /** A piano with a strip of felt between hammers and strings: hardly any overtones, and you hear the wood of the key. */
  piano: hit(4.6, THIRD, .5, (out, rate, roll, hz) => {
    const long = 7 * (220 / hz) ** .35;
    for (let n = 1; n <= 14 && n * hz < 4200; n++) {
      const f = n * hz * Math.sqrt(1 + .0004 * n * n), uneven = mix(.55, 1.45, roll()), fade = long * mix(.75, 1.25, roll());        // no two strings are alike
      const felt = Math.exp(-.5 * (n - 1) * (hz / 440) ** .6), hammer = .35 + Math.abs(Math.sin(Math.PI * n / 7.6));
      const loud = uneven * felt * hammer / (1 + (f / 700) ** 1.5) * f * f / (f * f + 6400);
      ring(out, rate, [[f, loud * .7, fade / (3.2 + n * .7)], [f * 1.0007, loud * .3, fade / (1 + n * .22)], [f * .9995, loud * .18, fade / (1.3 + n * .3)]]);
    }
    edges(out, rate, .007);
    ring(out, rate, [[92, .10, .09], [171, .07, .07], [263, .04, .05]]);
    burst(out, rate, roll, { low: 180, high: 900, fade: .05, rise: .006, loud: .10 });
  }),

  /** Little steel rods under a wooden lid, never quite in tune with each other. */
  toy: hit(1.7, HALF, .5, (out, rate, roll, hz) => {
    const off = 1 + (roll() - .5) * .006, tones = [[1, 1, 1.2], [1.0023, .4, 1.5], [2.005, .17, .7], [2.76, .11, .36]];
    ring(out, rate, bar(hz * off, [...tones, [5.4, .08, .18], [6.27, .15, .15], [11.3, .05, .06], [17.5, .02, .03]], (587 / hz) ** .4));
    ring(out, rate, [[410, .12, .035], [930, .07, .022], [1580, .04, .014]]);
  }, .0012),

  /** A rosewood bar over a tube, hit with yarn: the second tone sits two octaves up and is gone at once. */
  mallet: hit(2, HALF, .5, (out, rate, roll, hz) => {
    ring(out, rate, bar(hz, [[1, 1, 1.7], [1.001, .25, 2.1], [2.02, .035, .5], [3.93, .14, .28], [6.8, .03, .09], [9.5, .035, .06]], (220 / hz) ** .6));
    ring(out, rate, [[178, .09, .06], [312, .06, .04]]);
    burst(out, rate, roll, { low: 250, high: 1400, fade: .02, rise: .002, loud: .10 });
  }, .003),

  /** A gut string on something big, played with the soft side of the finger. */
  bass: hit(3, QUARTER, .5, (out, rate, roll, hz) => {
    const tones = [1, .62, .34, .2, .1, .06, .03].map((loud, i) => [hz * (i + 1) * (1 + .00012 * i * i), loud / (1 + (hz * (i + 1) / 520) ** 2), 2.9 / (1 + i * .55)]);
    ring(out, rate, tones);
    burst(out, rate, roll, { low: 90, high: 600, fade: .04, rise: .004, loud: .10 });
  }, .009),

  /** One string, stopped with the palm. */
  pulse: hit(.5, HALF, .5, (out, rate, roll, hz) => {
    ring(out, rate, string(hz, { pick: .13, dull: 1100, long: .34, damp: .05 }));
    ring(out, rate, [[205, .10, .04]]);
  }, .0015),

  /** The Finnish zither: thin steel strings on a hollow alder box. Each string is tied in a knot, so it swings with two slightly different lengths and shimmers. */
  kantele: hit(5, HALF, .5, (out, rate, roll, hz) => {
    const alder = wood([[265, 60, .9], [540, 90, .6], [1250, 300, .35]]);
    const tones = string(hz, { pick: .23, dull: 3400, long: 5 * (294 / hz) ** .45, damp: .034, stiff: .00006, twin: .0011 });
    ring(out, rate, tones.map(([f, loud, fade]) => [f, loud * alder(f), fade]));
    ring(out, rate, [[2 * hz * 1.0004, .10, 1.6], [208, .035, .11], [342, .03, .08]]);
    burst(out, rate, roll, { low: 1500, high: 6500, fade: .012, loud: .05 });
  }, .0006),

  /** A church bell. The third tone is a minor third, so in this key a bell may only be an E, an F sharp or a B. */
  bell: hit(9, THIRD, .5, (out, rate, roll, hz) => {
    const tones = [
      [.5, .55, 11], [1, .42, 6], [1.2, .5, 4.6], [1.5, .13, 2.6], [2, .6, 3.4],
      [2.52, .16, 1.7], [2.67, .14, 1.5], [3.01, .20, 1.2], [4.02, .10, .8], [5.3, .04, .5],
    ];
    for (const [k, loud, fade] of tones) ring(out, rate, [[hz * k, loud * .6, fade], [hz * k * (1 + .0009 / k), loud * .4, fade * .9]]);
  }, .004),

  /** The rim of a wine glass, touched rather than struck. */
  glass: hit(5, HALF, .5, (out, rate, roll, hz) => {
    ring(out, rate, bar(hz, [[1, 1, 4.6], [1.0014, .55, 5], [2.32, .10, 1.9], [4.25, .025, .8]], (880 / hz) ** .5));
    edges(out, rate, .07);
    ring(out, rate, [[hz, .10, .5], [hz * 2.32, .05, .3], [hz * 4.25, .02, .12]]);
  }, .001),

  /** A short synthetic note. A filter in ensemble.js opens and closes over it. */
  arp: hit(1.1, HALF, .5, (out, rate, roll, hz) => {
    ring(out, rate, Array.from({ length: 18 }, (_, i) => [hz * (i + 1), 1 / (i + 1) ** 1.1 * (i % 2 ? .6 : 1), 1 / (1 + i * .16)]));
  }, .003),

  /** A water drop that lands on its note: the bubble under it closes and the pitch jumps up. */
  drop: hit(.6, FULL, .5, (out, rate, roll, hz) => {
    slide(out, rate, { from: hz * .62, to: hz, glide: .011, fade: .26, rise: .003 });
    slide(out, rate, { at: .045, from: hz * 1.2, to: hz * 1.5, glide: .008, fade: .09, loud: .22 });
    burst(out, rate, roll, { low: 2500, high: 7000, fade: .006, loud: .05 });
  }),

  /** A dozen strings with mutes on, bows near the fingerboard: mostly breath and warmth. */
  strings: loop(4.4, THIRD, 2, (sides, rate, roll, hz) => {
    const spruce = wood([[290, 70, .8], [470, 80, .6], [1050, 260, .35]]);
    players(sides, rate, roll, hz, { count: 9, spread: 11, shake: 10, level: (n, f) => spruce(f) / n ** 1.15 / (1 + (f / 1500) ** 2) });
    for (const side of sides) {
      const bow = new Filter(rate, 1900, .8), noise = side.map(() => roll() * 2 - 1), breath = endless(new Float32Array(side.length), i => bow.run(noise[i]).band);
      for (let i = 0; i < side.length; i++) side[i] += breath[i] * .035;
    }
  }),

  /** Wide, slow and soft. */
  pad: loop(5.2, THIRD, 2, (sides, rate, roll, hz) => {
    players(sides, rate, roll, hz, { count: 7, spread: 16, shake: 3, width: 1, level: (n, f) => (n % 2 ? 1 : .5) / n ** 1.5 / (1 + (f / 900) ** 2) });
  }),
};
