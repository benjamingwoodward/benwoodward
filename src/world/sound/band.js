// The players: how every instrument of the music is built. Each recipe gives one note or one beat.
import { FULL, Filter, HALF, THIRD, burst, edges, endless, hit, loop, mix, players, ring, slide, string } from './tools.js';
import { paper } from './hands.js';

// ---------------------------------------------------------------- instruments

/** Bars, bells and glasses do not have even overtones like a string. tones: [times the base pitch, loudness, seconds]. */
const bar = (hz, tones, long = 1) => tones.map(([k, loud, fade]) => [hz * k, loud, fade * long]);

export const instruments = {
  /** A piano with a strip of felt between hammers and strings: hardly any overtones, and you hear the wood of the key. */
  piano: hit(4.6, HALF, .5, (out, rate, roll, hz) => {
    const long = 7 * (220 / hz) ** .35;
    for (let n = 1; n <= 14 && n * hz < 4200; n++) {
      const f = n * hz * Math.sqrt(1 + .0004 * n * n), uneven = mix(.55, 1.45, roll()), fade = long * mix(.75, 1.25, roll());        // no two strings are alike
      const felt = Math.exp(-.5 * (n - 1) * (hz / 440) ** .6), loud = uneven * felt * (.35 + Math.abs(Math.sin(Math.PI * n / 7.6))) / (1 + (f / 700) ** 1.5) * f * f / (f * f + 6400);
      ring(out, rate, [[f, loud * .7, fade / (3.2 + n * .7)], [f * 1.0007, loud * .3, fade / (1 + n * .22)], [f * .9995, loud * .18, fade / (1.3 + n * .3)]]);
    }
    edges(out, rate, .007);
    ring(out, rate, [[92, .10, .09], [171, .07, .07], [263, .04, .05]]);
    burst(out, rate, roll, { low: 180, high: 900, fade: .05, rise: .006, loud: .10 });
  }),

  /** Little steel rods under a wooden lid, never quite in tune with each other. */
  toy: hit(1.7, HALF, .5, (out, rate, roll, hz) => {
    const off = 1 + (roll() - .5) * .006;
    ring(out, rate, bar(hz * off, [[1, 1, 1.2], [1.0023, .4, 1.5], [2.005, .17, .7], [2.76, .11, .36], [5.4, .08, .18], [6.27, .15, .15], [11.3, .05, .06], [17.5, .02, .03]], (587 / hz) ** .4));
    ring(out, rate, [[410, .12, .035], [930, .07, .022], [1580, .04, .014]]);
  }, .0012),

  /** A rosewood bar over a tube, hit with yarn: the second tone sits two octaves up and is gone at once. */
  mallet: hit(2, HALF, .5, (out, rate, roll, hz) => {
    ring(out, rate, bar(hz, [[1, 1, 1.7], [1.001, .25, 2.1], [2.02, .035, .5], [3.93, .14, .28], [6.8, .03, .09], [9.5, .035, .06]], (220 / hz) ** .6));
    ring(out, rate, [[178, .09, .06], [312, .06, .04]]);
    burst(out, rate, roll, { low: 250, high: 1400, fade: .02, rise: .002, loud: .10 });
  }, .003),

  /** A gut string on something big, played with the soft side of the finger. */
  bass: hit(3, HALF, .5, (out, rate, roll, hz) => {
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
    const box = f => 1 + .9 / (1 + ((f - 265) / 60) ** 2) + .6 / (1 + ((f - 540) / 90) ** 2) + .35 / (1 + ((f - 1250) / 300) ** 2);
    const tones = string(hz, { pick: .23, dull: 3400, long: 5 * (294 / hz) ** .45, damp: .034, stiff: .00006, twin: .0011 });
    ring(out, rate, tones.map(([f, loud, fade]) => [f, loud * box(f), fade]));
    ring(out, rate, [[2 * hz * 1.0004, .10, 1.6], [208, .035, .11], [342, .03, .08]]);
    burst(out, rate, roll, { low: 1500, high: 6500, fade: .012, loud: .05 });
  }, .0006),

  /** A church bell. The third tone is a minor third, so in this key a bell may only be an E, an F sharp or a B. */
  bell: hit(9, HALF, .5, (out, rate, roll, hz) => {
    const tones = [[.5, .55, 11], [1, .42, 6], [1.2, .5, 4.6], [1.5, .13, 2.6], [2, .6, 3.4], [2.52, .16, 1.7], [2.67, .14, 1.5], [3.01, .20, 1.2], [4.02, .10, .8], [5.3, .04, .5]];
    for (const [k, loud, fade] of tones) ring(out, rate, [[hz * k, loud * .6, fade], [hz * k * (1 + .0009 / k), loud * .4, fade * .9]]);
  }, .004),

  /** The rim of a wine glass, touched rather than struck. */
  glass: hit(5, HALF, .5, (out, rate, roll, hz) => {
    ring(out, rate, bar(hz, [[1, 1, 4.6], [1.0014, .55, 5], [2.32, .10, 1.9], [4.25, .025, .8]], (880 / hz) ** .5));
    edges(out, rate, .07);
    ring(out, rate, [[hz, .10, .5], [hz * 2.32, .05, .3], [hz * 4.25, .02, .12]]);
  }, .001),

  /** A short synthetic note. A filter in music.js opens and closes over it. */
  arp: hit(1.1, HALF, .5, (out, rate, roll, hz) => ring(out, rate, Array.from({ length: 18 }, (_, i) => [hz * (i + 1), 1 / (i + 1) ** 1.1 * (i % 2 ? .6 : 1), 1 / (1 + i * .16)])), .003),

  /** A water drop that lands on its note: the bubble under it closes and the pitch jumps up. */
  drop: hit(.6, FULL, .5, (out, rate, roll, hz) => {
    slide(out, rate, { from: hz * .62, to: hz, glide: .011, fade: .26, rise: .003 });
    slide(out, rate, { at: .045, from: hz * 1.2, to: hz * 1.5, glide: .008, fade: .09, loud: .22 });
    burst(out, rate, roll, { low: 2500, high: 7000, fade: .006, loud: .05 });
  }),

  /** A dozen strings with mutes on, bows near the fingerboard: mostly breath and warmth. */
  strings: loop(4.4, THIRD, 2, (out, rate, roll, hz) => {
    const wood = f => 1 + .8 / (1 + ((f - 290) / 70) ** 2) + .6 / (1 + ((f - 470) / 80) ** 2) + .35 / (1 + ((f - 1050) / 260) ** 2);
    players(out, rate, roll, hz, { count: 9, spread: 11, shake: 10, level: (n, f) => wood(f) / n ** 1.15 / (1 + (f / 1500) ** 2) });
    for (const side of out) { const air = new Filter(rate, 1900, .8), noise = side.map(() => roll() * 2 - 1); let i = 0; const breath = endless(new Float32Array(side.length), () => air.run(noise[i++ % noise.length]).band); for (let j = 0; j < side.length; j++) side[j] += breath[j] * .035; }
  }),

  /** Wide, slow and soft. */
  pad: loop(5.2, THIRD, 2, (out, rate, roll, hz) => players(out, rate, roll, hz, { count: 7, spread: 16, shake: 3, width: 1, level: (n, f) => (n % 2 ? 1 : .5) / n ** 1.5 / (1 + (f / 900) ** 2) })),
};

// ---------------------------------------------------------------- the small things that keep time

export const beats = {
  /** A pencil: a tap on the table, and a line drawn on paper. */
  tap: hit(.12, FULL, .5, (out, rate, roll) => { const k = mix(.93, 1.08, roll()); ring(out, rate, [[640 * k, .7, .045], [1130 * k, .45, .03], [2210 * k, .2, .014], [310, .35, .05]]); burst(out, rate, roll, { low: 900, high: 4000, fade: .006, loud: .25 }); }),
  line: hit(.2, FULL, .5, (out, rate, roll) => paper(out, rate, roll, { seconds: mix(.12, .17, roll()), from: 2600, to: 3700 })),
  dash: hit(.09, FULL, .5, (out, rate, roll) => paper(out, rate, roll, { seconds: .06, from: 3400, to: 2700 })),

  /** Clockwork: tick, tock, and a ratchet. */
  tick: hit(.06, FULL, .5, (out, rate, roll) => { ring(out, rate, [[2350, .8, .012], [3720, .5, .008], [1180, .5, .02]]); burst(out, rate, roll, { low: 2000, high: 8000, fade: .003, loud: .3 }); }),
  tock: hit(.07, FULL, .5, (out, rate, roll) => { ring(out, rate, [[1760, .8, .014], [2900, .4, .009], [880, .6, .024]]); burst(out, rate, roll, { low: 1500, high: 7000, fade: .003, loud: .3 }); }),
  ratchet: hit(.3, FULL, .5, (out, rate, roll) => { for (let i = 0; i < 6; i++) ring(out, rate, [[1900 + i * 60, .5, .010], [3100, .3, .007], [950, .4, .016]], .5 + i * .1, i * .036); }),

  /** Keys of a good keyboard: a soft thock, not a click. The space bar is deeper. */
  key: hit(.1, FULL, .5, (out, rate, roll) => { const k = mix(.88, 1.16, roll()); ring(out, rate, [[285 * k, .8, .05], [560 * k, .5, .03], [1420 * k, .35, .014], [2650 * k, .15, .008]]); burst(out, rate, roll, { at: .001, low: 700, high: 3500, fade: .010, loud: .3 }); }),
  space: hit(.14, FULL, .5, (out, rate, roll) => { ring(out, rate, [[172, .9, .07], [343, .5, .045], [830, .3, .02], [1900, .12, .01]]); burst(out, rate, roll, { low: 400, high: 2600, fade: .014, loud: .3 }); }),

  /** A heart, or a big drum with a blanket over it. */
  heart: hit(.7, HALF, .6, (out, rate, roll) => { slide(out, rate, { from: 88, to: 49, glide: .028, fade: .42, rise: .006 }); slide(out, rate, { from: 150, to: 98, glide: .02, fade: .13, rise: .004, loud: .3 }); burst(out, rate, roll, { low: 60, high: 420, fade: .05, rise: .003, loud: .25 }); }),
  beat: hit(.5, HALF, .6, (out, rate, roll) => { slide(out, rate, { from: 92, to: 58, glide: .02, fade: .24, rise: .005 }); slide(out, rate, { from: 170, to: 118, glide: .015, fade: .09, rise: .004, loud: .3 }); burst(out, rate, roll, { low: 80, high: 500, fade: .035, rise: .003, loud: .22 }); }),
};
