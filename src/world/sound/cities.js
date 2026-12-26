// What is heard in the six cities of the first chapter: the big clock and the telephone in London, a rocket in Florida, a boat on the river in Shanghai, the seaplane and the steam
// clock in Vancouver, the cable car above Santiago. And the camera of the child who stands in all of them.
import { Filter, clamp, hertz, mix, TURN, wander } from './numbers.js';
import { FULL, HALF, THIRD, hit } from './recording.js';
import { blow, burst, ring, slide, whistle } from './tools.js';

/** Swells within `up` of the whole time and dies away in the last `down` of it. t: 0 to 1. */
const swell = (t, up, down) => clamp(t / up, 0, 1) * clamp((1 - t) / down, 0, 1);

/** A brass horn: a buzzing tone with a hall of overtones, a little rough. */
function brass(out, rate, roll, { at, seconds, note, loud, bright = .75 }) {
  const start = Math.round(at * rate), n = Math.min(Math.round(seconds * rate), out.length - start), hz = hertz(note), sway = wander(roll, 5);
  for (let i = 0, phase = roll(); i < n; i++) {
    const t = i / n, level = Math.min(1, i / rate / .035) * clamp((1 - t) * seconds / .09, 0, 1);
    phase += hz * (1 + .003 * sway(t) - .02 * Math.exp(-i / rate / .03)) / rate;
    let v = 0;
    for (let k = 1; k <= 9; k++) v += bright ** k * Math.sin(TURN * k * phase);
    out[start + i] += v * level * loud;
  }
}

export const cities = {
  /** The hour, from the big tower: one stroke. A bell this size hums an octave below its note, and its overtones are not in tune. */
  bigben: hit(5.2, HALF, .5, (out, rate, roll) => {
    const hz = hertz(50);
    ring(out, rate, [[hz * .5, .5, 5], [hz, .75, 4.4], [hz * 1.19, .5, 3.2], [hz * 1.5, .26, 2.4], [hz * 2, .5, 2.6], [hz * 2.51, .2, 1.4], [hz * 2.98, .18, 1.1], [hz * 4.1, .12, .7], [hz * 5.4, .07, .4]], .5);
    burst(out, rate, roll, { low: 300, high: 2600, fade: .03, loud: .3 });
  }),

  /** An English telephone: two short rings, and a pause that is as long as both. */
  phone: hit(1.5, HALF, .5, (out, rate, roll) => {
    for (const at of [0, .6]) {
      for (let i = 0; i < 10; i++) {
        const late = at + i * .04, loud = mix(.7, 1, roll());
        ring(out, rate, [[1180, .5, .16], [1415, .42, .15], [2390, .22, .09], [3170, .12, .05]], loud * (i % 2 ? .8 : 1), late);
        burst(out, rate, roll, { at: late, low: 1800, high: 5200, fade: .004, loud: .10 });
      }
    }
  }),

  /** The horn of a red double-decker: two short ones. */
  omnibus: hit(.85, HALF, .5, (out, rate, roll) => {
    for (const [at, seconds] of [[0, .2], [.31, .34]]) for (const [note, loud] of [[57, .5], [61, .42]]) brass(out, rate, roll, { at, seconds, note, loud });
  }, .003),

  /** A rocket, some hundred meters away: it catches fire, it pushes, and it is gone behind the clouds. */
  rocket: hit(6.5, THIRD, .55, (out, rate, roll) => {
    const rough = wander(roll, 40), rolls = wander(roll, 9);
    blow(out, rate, roll, .7, t => mix(150, 420, Math.min(1, t * 4)) * (1 + .25 * rolls(t)) * mix(1, .4, t), t => .95 * swell(t, .09, .72) ** 1.2 * (1 + .45 * rough(t)));
    blow(out, rate, roll, 1.1, t => mix(900, 1500, Math.min(1, t * 5)) * mix(1, .35, t), t => .34 * swell(t, .06, .85) ** 1.6 * (1 + .6 * rough(t)));
    for (let i = 0; i < 46; i++) { const at = .25 + 4.4 * roll() ** 1.3; burst(out, rate, roll, { at, low: 70, high: 460, fade: .05 + .06 * roll(), rise: .003, loud: .7 * (1 - at / 6.5) * roll() }); }
  }, .06),

  /** A string of firecrackers at the gate: it burns up from below, faster and faster, and the last ones are the big ones. */
  crackers: hit(1.7, HALF, .55, (out, rate, roll) => {
    for (let i = 0; i < 42; i++) {
      const t = i / 41, at = 1.45 * t ** .8 + .012 * roll(), big = i > 36 ? 1 : mix(.35, .75, roll());
      burst(out, rate, roll, { at, low: 500, high: 9000, fade: .012 + .02 * roll(), rise: .0002, loud: .85 * big });
      burst(out, rate, roll, { at, low: 90, high: 700, fade: .05 + .04 * big, rise: .0006, loud: .55 * big });
    }
  }),

  /** A seaplane goes past: one round engine, and a propeller that slaps the air. It comes nearer, and then it is lower than before. */
  seaplane: hit(6, THIRD, .5, (out, rate, roll) => {
    const air = new Filter(rate, 700, .8), sway = wander(roll, 7);
    for (let i = 0, phase = 0; i < out.length; i++) {
      const t = i / out.length, past = 1 / (1 + Math.exp((t - .47) * 14)), hz = mix(62, 71, past) * (1 + .008 * sway(t)), near = Math.exp(-(((t - .45) / .24) ** 2)) * swell(t, .12, .2);
      phase += hz / rate;
      const slap = (.5 + .5 * Math.sin(TURN * phase)) ** 5;
      let v = 0;
      for (const [n, much] of [[1, .55], [2, .5], [3, .34], [4, .26], [5, .13], [6, .09], [8, .05]]) v += much * Math.sin(TURN * n * phase + n);
      out[i] += (v * (.55 + .5 * slap) + air.run(roll() * 2 - 1).band * .8 * slap) * near;
    }
  }, .05),

  /** The steam clock has five small whistles. They play the first notes of the hour. */
  steamclock: hit(3.4, HALF, .5, (out, rate, roll) => {
    const notes = [[0, 78], [.42, 74], [.84, 76], [1.26, 69]];
    for (const [at, note] of notes) {
      const seconds = note === 69 ? 1.5 : .4, hz = hertz(note);
      whistle(out, rate, [[at, seconds, hz * .985, hz, .55, 7, .004], [at + .01, seconds, hz * 1.5, hz * 1.503, .10]], .2);
    }
    blow(out, rate, roll, 1.4, t => 2300 + 900 * Math.sin(TURN * t * 2), t => .13 * swell(t, .03, .3) * (notes.some(([at]) => Math.abs(t * 3.4 - at) < .02) ? 1.6 : 1));
  }, .02),

  /** A cable car goes over a support: the rope hums, and four wheels knock. */
  cablecar: hit(2.6, HALF, .5, (out, rate, roll) => {
    blow(out, rate, roll, 6, t => 210 + 24 * Math.sin(TURN * t), t => .5 * swell(t, .3, .4));
    blow(out, rate, roll, 9, t => 640 + 50 * Math.sin(TURN * t * 1.5), t => .16 * swell(t, .35, .4));
    for (const [at, k] of [[.95, 1], [1.08, 1.06], [1.36, .97], [1.49, 1.03]]) {
      ring(out, rate, [[212 * k, .6, .13], [530 * k, .35, .08], [1190 * k, .16, .04]], .8, at);
      burst(out, rate, roll, { at, low: 300, high: 1900, fade: .012, loud: .3 });
    }
  }, .02),

  /** An old camera: the mirror goes up, the curtain runs, the mirror comes down. Then the flash sings. */
  shutter: hit(.62, FULL, .5, (out, rate, roll) => {
    for (const [at, loud, k] of [[0, .8, 1], [.028, .4, 1.5], [.075, 1, .86]]) {
      burst(out, rate, roll, { at, low: 900 * k, high: 5200, fade: .011, loud: .55 * loud });
      ring(out, rate, [[1480 * k, .3, .02], [2630 * k, .22, .014], [620 * k, .25, .024]], loud, at);
    }
    burst(out, rate, roll, { at: .004, low: 2400, high: 7000, fade: .06, loud: .22 });
    whistle(out, rate, [[.1, .5, 5200, 6900, .022]], .02);
  }),

  /** The engine of the small ship on the river: three slow knocks of a diesel, and its horn. */
  riverboat: hit(2.6, THIRD, .5, (out, rate, roll) => {
    for (let i = 0; i < 9; i++) slide(out, rate, { at: i * .26, from: 120, to: 58, glide: .02, fade: .15, loud: .30 * mix(.8, 1, roll()) });
    brass(out, rate, roll, { at: .18, seconds: 1.5, note: 45, loud: .36, bright: .7 });
    brass(out, rate, roll, { at: .18, seconds: 1.5, note: 52, loud: .26, bright: .66 });
  }, .01),

  /** The trampoline: a mat, springs, and a child that lands on it. */
  trampoline: hit(.8, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 150, to: 88, glide: .04, fade: .32, loud: .7 });
    for (const [hz, late] of [[410, .01], [540, .03], [655, .045]]) ring(out, rate, [[hz, .16, .3], [hz * 2.4, .06, .12]], 1, late);
    burst(out, rate, roll, { low: 120, high: 900, fade: .05, rise: .004, loud: .24 });
  }),
};
