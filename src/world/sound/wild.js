// The other half of what the toys need, see toys.js: what is blown, what splashes and breaks, and whoever breathes.
import { push } from './life.js';
import { TURN, clamp, hertz, mix, wander } from './numbers.js';
import { HALF, QUARTER, THIRD, hit } from './recording.js';
import { blow, burst, cracks, ring, slide } from './tools.js';
import { reed, stretch, swell } from './toys.js';

/** A little flute with a piston in it, which makes its tone slide. way(t): 1 is a D, 2 an octave higher. At the end the hand trembles. */
const flute = way => hit(.62, HALF, .5, (out, rate, roll) => {
  const hz = t => hertz(74) * way(t) * (1 + .010 * t * Math.sin(TURN * 3.6 * t)), loud = t => Math.min(1, t / .07) * clamp((1 - t) / .16, 0, 1);
  reed(out, rate, roll, { seconds: .6, dull: 2.6, rough: .003, hz, loud });
  blow(stretch(out, rate, 0, .6), rate, roll, 14, hz, t => .9 * loud(t));
}, .01);
const glide = t => 2 ** (t * t * (3 - 2 * t));

export const wild = {
  // ---------------------------------------------------------------- air

  /** Something as large as a car flies past: the air it pushes gets higher as it comes, and lower as it goes. */
  whoosh: hit(.66, THIRD, .5, (out, rate, roll) => {
    const middle = mix(.34, .50, roll()), near = t => swell(t, middle), way = t => mix(1, .5, clamp((t - middle) / .4, 0, 1));
    blow(out, rate, roll, 2.4, t => (220 + 780 * near(t)) * way(t), t => 1.5 * near(t) ** 1.2);
    blow(out, rate, roll, 1, t => (95 + 60 * near(t)) * way(t), t => .8 * near(t), 'low');
    blow(out, rate, roll, .9, t => (900 + 1700 * near(t)) * way(t), t => .3 * near(t) ** 2);
  }, .01),

  /** A breath of wind. It finds a gap and whistles in it. */
  gust: hit(1.05, QUARTER, .5, (out, rate, roll) => {
    const sway = wander(roll, 4), force = t => swell(t, .42) * (1 + .15 * sway(t));
    blow(out, rate, roll, 1.4, t => 180 + 520 * force(t), t => force(t) ** 1.2);
    blow(out, rate, roll, 14, t => 360 + 480 * force(t), t => 1.3 * force(t) ** 2);
    blow(out, rate, roll, .7, t => 1200 + 1100 * force(t), t => .16 * force(t) ** 2);
  }, .02),

  /** Something heavy and soft comes down. Most of it is the air that has to get out of the way. */
  thud: hit(.75, THIRD, .5, (out, rate, roll) => {
    slide(out, rate, { from: 104, to: 50, glide: .04, fade: .42, rise: .010, loud: .8 });
    burst(out, rate, roll, { low: 130, high: 700, fade: .5, rise: .014, loud: 3 });
    burst(out, rate, roll, { at: .015, low: 500, high: 2600, fade: .7, rise: .05, loud: 1.1 });
    burst(out, rate, roll, { at: mix(.11, .20, roll()), low: 150, high: 900, fade: .3, rise: .015, loud: mix(.8, 1.4, roll()) });                   // it settles
  }, .004),

  /** A large umbrella opens: a push of air, and the cloth is as taut as a drum and flutters a little. */
  fump: hit(.6, THIRD, .5, (out, rate, roll) => {
    slide(out, rate, { from: 135, to: 62, glide: .03, fade: .3, rise: .014, loud: .9 });
    burst(out, rate, roll, { low: 150, high: 1000, fade: .30, rise: .018, loud: 3 });
    ring(out, rate, [[168, .5, .30], [262, .4, .24], [391, .26, .16], [540, .16, .1]], 1, .03);
    ring(out, rate, [[1320, .2, .03], [2480, .12, .02]], 1, .035);          // the catch
    for (let i = 0; i < 4; i++) burst(out, rate, roll, { at: .10 + i * .055, low: 300, high: 1600, fade: .10, rise: .014, loud: 1.1 * .6 ** i });
  }, .004),

  /** The horn of a toy car: a small tin funnel and a rubber ball. It needs a moment to find its tone, a D, and sinks when the ball is empty. */
  toot: hit(.38, HALF, .5, (out, rate, roll) => {
    reed(out, rate, roll, {
      seconds: .36, dull: .75, rough: .006,
      hz: t => hertz(74) * (1 - .16 * Math.exp(-t / .10) - .14 * clamp((t - .74) / .26, 0, 1) ** 1.5),
      loud: t => Math.min(1, t / .045) * clamp((1 - t) / .28, 0, 1) ** 1.2,
      mouth: t => [[mix(700, 1300, swell(t, .35)), 380, 1], [2700, 450, .4]],
    });
    burst(out, rate, roll, { low: 700, high: 2600, fade: .05, rise: .004, loud: .14 });
  }, .003),

  /** A slide whistle goes up an octave, or down. */
  slideup: flute(glide),
  slidedown: flute(t => glide(1 - t)),

  // ---------------------------------------------------------------- water, snow and ice

  /** Two or three round bubbles rise, the smaller ones later and higher. */
  bubble: hit(.6, HALF, .5, (out, rate, roll, number) => {
    for (let i = 0, at = 0, hz = mix(270, 340, roll()); i < 2 + number % 2; i++) {
      slide(out, rate, { at, from: hz, to: hz * mix(1.7, 2.4, roll()), glide: .06, fade: mix(.13, .2, roll()), rise: .012, loud: mix(.6, 1, roll()) });
      at += mix(.08, .19, roll());
      hz *= mix(1.1, 1.5, roll());
    }
  }, .004),

  /** Something as large as a car falls into the water, which makes way, closes over it, and comes down again as drops. */
  plunge: hit(1.2, THIRD, .5, (out, rate, roll) => {
    slide(out, rate, { from: 150, to: 54, glide: .05, fade: .40, rise: .012, loud: .8 });
    burst(out, rate, roll, { low: 160, high: 1100, fade: .8, rise: .02, loud: 2.8 });
    burst(out, rate, roll, { at: .03, low: 900, high: 5000, fade: 1.2, rise: .09, loud: 1.5 });
    slide(out, rate, { at: .20, from: 105, to: 210, glide: .06, fade: .30, rise: .03, loud: .6 });
    for (let i = 0; i < 80; i++) {
      const hz = 330 * 5 ** roll(), at = .16 + .9 * roll() ** 1.2;
      slide(out, rate, { at, from: hz, to: hz * mix(1.15, 1.7, roll()), glide: .02, fade: mix(.04, .10, roll()), rise: .003, loud: .35 * (1 - at / 1.2) * roll() });
    }
  }, .006),

  /** Wet snow or dough lands on glass, spreads, and sticks. */
  splat: hit(.42, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 230, to: 105, glide: .018, fade: .13, rise: .002, loud: .7 });
    burst(out, rate, roll, { low: 300, high: 3400, fade: .11, rise: .001, loud: 1.8 });
    blow(stretch(out, rate, .01, .26), rate, roll, 1.6, t => 1900 * .3 ** t, t => 1.1 * swell(t, .12) ** 2);
    for (let i = 0; i < 16; i++) {
      const hz = 500 * 3.4 ** roll();
      slide(out, rate, { at: mix(.02, .26, roll() ** 1.4), from: hz, to: hz * mix(.55, .8, roll()), glide: .012, fade: mix(.03, .07, roll()), loud: .4 * roll() });
    }
    ring(out, rate, [[236, .2, .2], [715, .16, .2], [1690, .08, .12]]);     // the pane
  }),

  /** Snow or thin ice breaks under something: it gives way three times, and never quite in the same way. */
  crunch: hit(.4, HALF, .5, (out, rate, roll) => {
    const pace = mix(.17, .29, roll()), [first, second, third] = [1, .75, .5].map(much => much * mix(.7, 1.3, roll())), all = stretch(out, rate, 0, .38);
    const force = t => .22 * swell(t, .2) + first * swell(t / .3, .3) + second * swell((t - pace) / .3, .3) + third * swell((t - 2 * pace) / .45, .25);
    cracks(all, rate, roll, [3200, 500, 3200, .003, .011, .5, 2.2], force);
    cracks(all, rate, roll, [220, 800, 2800, .008, .025, 1, 1.6], force);
    blow(all, rate, roll, 1, t => 480 - 160 * t, t => .5 * force(t));
    slide(out, rate, { from: 150, to: 84, fade: .12, rise: .006, loud: .4 });
  }, .003),

  /** A slab of snow slides off a roof. For half a second it only slides, then it lands, soft and heavy, and crumbs come after it. */
  rumble: hit(1.45, THIRD, .5, (out, rate, roll) => {
    const all = stretch(out, rate, 0, .5), way = t => t ** 1.1 * clamp((1 - t) * 8, 0, 1);
    blow(all, rate, roll, 1, t => 230 + 480 * t, t => 1.4 * way(t));
    cracks(all, rate, roll, [2200, 350, 1900, .004, .014, .9, 2.2], way);
    slide(out, rate, { at: .5, from: 98, to: 46, glide: .05, fade: .5, rise: .010, loud: .9 });
    burst(out, rate, roll, { at: .5, low: 110, high: 640, fade: .55, rise: .012, loud: 3.2 });
    burst(out, rate, roll, { at: .52, low: 500, high: 2800, fade: .9, rise: .06, loud: 1.2 });
    cracks(stretch(out, rate, .55, 1.4), rate, roll, [500, 400, 2000, .004, .014, .6, 2.5], t => (1 - t) ** 2.2);
  }, .02),

  /** The ice of a pond sings, far away. High tones run through it faster than low ones, so one crack on the other side arrives as one long falling tone. */
  pond: hit(1.7, THIRD, .5, (out, rate, roll) => {
    const low = mix(140, 175, roll());
    for (const [at, much, far] of [[0, 1, .60], [.20, .22, .70]]) {
      const start = Math.round(at * rate);
      for (let i = 0, phase = 0; start + i < out.length; i++) {
        const t = i / rate;
        phase += TURN * (low + 1350 * (far / (t + far)) ** 3) / rate;
        out[start + i] += much * swell(Math.min(.5, t / .12)) * Math.exp(-t / .5) * (Math.sin(phase) + .4 * Math.sin(phase * 1.004) + .12 * Math.sin(phase * 2));
      }
    }
  }, .01),

  // ---------------------------------------------------------------- people

  /** A few people clap, everybody at their own pace, with their own hands. */
  claps: hit(1.3, HALF, .5, (out, rate, roll) => {
    for (let person = 0; person < 7; person++) {
      const hands = mix(560, 1250, roll()), pace = mix(.20, .27, roll()), near = mix(.45, 1, roll()), end = mix(1, 1.2, roll());
      for (let at = pace * (person + roll() * .5) / 7; at < end; at += pace * mix(.93, 1.07, roll())) {
        const loud = near * mix(.7, 1, roll());
        burst(out, rate, roll, { at, low: hands * .7, high: hands * 1.9, fade: .055, rise: .001, loud: 1.4 * loud });
        burst(out, rate, roll, { at, low: 1800, high: 5000, fade: .014, loud: .5 * loud });
      }
    }
  }),

  /** One running step on cobbles, in soft shoes: the heel, and the sole that rolls after it. */
  step: hit(.16, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 250, to: 140, glide: .012, fade: .08, rise: .003, loud: mix(.35, .6, roll()) });
    burst(out, rate, roll, { low: 320, high: 1700, fade: .06, rise: .002, loud: 1.6 });
    burst(out, rate, roll, { at: mix(.034, .056, roll()), low: 700, high: 2800, fade: .07, rise: .012, loud: mix(.6, 1.2, roll()) });
  }, .002),

  // ---------------------------------------------------------------- animals, and a car that has become one

  /** A rubber duck is pressed, for longer or for shorter: "quack". And it breathes in again. */
  quack: hit(.36, HALF, .5, (out, rate, roll, number) => {
    const hz = mix(285, 320, roll()), seconds = number % 2 ? .14 : .2;
    reed(out, rate, roll, {
      seconds, dull: .15, rough: .03, hz: t => hz * (.94 + .20 * Math.sin(Math.PI * t ** .7) - .20 * t), loud: t => Math.min(1, t / .07) * clamp((1 - t) / .28, 0, 1),
      mouth: t => [[mix(720, 1350, swell(t, .38)), 140, 1], [mix(2150, 2650, swell(t, .38)), 240, .6]],
    });
    reed(out, rate, roll, { at: seconds + .025, seconds: .11, dull: .6, rough: .03, hz: t => hz * mix(2.1, 2.7, t), loud: t => .25 * swell(t), mouth: () => [[1500, 500, 1]] });
    blow(stretch(out, rate, seconds + .01, seconds + .145), rate, roll, 2, () => 1800, t => .12 * swell(t));
  }, .003),

  /** A reindeer calf says hello, deep in its nose. */
  grunt: hit(.36, THIRD, .5, (out, rate, roll, number) => {
    const way = [t => .92 + .3 * Math.sin(Math.PI * t) - .1 * t, t => 1.2 - .32 * t, t => .9 + .38 * t ** 1.5][number % 3];
    const hz = mix(104, 126, roll()), seconds = mix(.24, .33, roll()), force = t => swell(t, .35) ** .7;
    push(out, rate, roll, { seconds, hz: t => hz * way(t), loud: force, rough: .05, soft: 900, body: [[285, 3.5, 1], [610, 4, .5], [1080, 5, .25], [2150, 5, .12]] });
    blow(stretch(out, rate, 0, seconds), rate, roll, 3, () => 700, t => .05 * force(t));
  }, .006),

  /** A cat purrs: out and in again, twenty-five little pushes a second. */
  purr: hit(1.6, QUARTER, .5, (out, rate, roll) => {
    for (const [from, seconds, hz, loud, bright] of [[0, .82, 26, 1, 1], [.86, .72, 24, .7, 1.25]]) {
      for (let at = 0; at < seconds; at += mix(.96, 1.04, roll()) / hz) {
        const much = loud * swell(at / seconds, .4) ** .6 * mix(.8, 1.1, roll());
        burst(out, rate, roll, { at: from + at, low: 190 * bright, high: 620 * bright, fade: .050, rise: .006, loud: 2 * much });
        slide(out, rate, { at: from + at, from: 118, to: 82, glide: .008, fade: .045, rise: .004, loud: .3 * much });
      }
    }
  }, .01),

  /** A big machine sleeps. It breathes in through a long pipe that rattles, and out again with a tiny whistle. */
  snore: hit(1.8, THIRD, .5, (out, rate, roll) => {
    const pipe = [[165, 3, 1], [330, 4, .7], [500, 4, .4], [840, 4, .15]];
    push(out, rate, roll, { seconds: .8, hz: t => mix(24, 33, t), loud: t => swell(t, .65), rough: .10, soft: 600, body: pipe });
    blow(stretch(out, rate, 0, .8), rate, roll, 2, t => 330 + 170 * t, t => .5 * swell(t, .65));
    blow(stretch(out, rate, .88, 1.78), rate, roll, 1.2, t => 520 - 160 * t, t => .45 * swell(t, .3));
    reed(out, rate, roll, { at: .92, seconds: .72, dull: 2.6, hz: t => 1240 * (1 - .22 * t) * (1 + .012 * Math.sin(TURN * 5 * t)), loud: t => .07 * swell(t, .4) });
  }, .02),

  /** An exhaust pipe sneezes: a short breath in, a moment of nothing, a puff, and it sputters. */
  sneeze: hit(.72, THIRD, .5, (out, rate, roll) => {
    blow(stretch(out, rate, 0, .20), rate, roll, 3, t => 360 + 640 * t, t => 2.4 * t ** 1.2 * clamp((1 - t) * 8, 0, 1));
    slide(out, rate, { at: .24, from: 190, to: 62, glide: .03, fade: .2, rise: .003, loud: .7 });
    burst(out, rate, roll, { at: .24, low: 280, high: 3000, fade: .36, rise: .004, loud: 2.6 });
    ring(out, rate, [[121, .4, .2], [243, .45, .17], [362, .3, .12], [486, .2, .08]], 1, .243);
    for (const [at, loud] of [[.385, .5], [.46, .3], [.55, .16]]) {
      slide(out, rate, { at, from: 170, to: 90, glide: .015, fade: .08, rise: .003, loud: .8 * loud });
      burst(out, rate, roll, { at, low: 260, high: 1700, fade: .08, rise: .003, loud: 2 * loud });
    }
  }, .004),
};
