// What is heard at the market: the slide, the shutters, a counter that rolls over 9,999, the vending machine, the school bell and two vans.
import { TURN, clamp, mix, wander } from './numbers.js';
import { FULL, HALF, hit } from './recording.js';
import { blow, burst, ring, slide } from './tools.js';

const swell = (t, up, down) => clamp(t / up, 0, 1) * clamp((1 - t) / down, 0, 1);

/** One wheel of the counter falls into its next place: a tooth, and a little of the case around it. */
function tooth(out, rate, roll, at, loud = 1, pitch = 1) {
  burst(out, rate, roll, { at, low: 1500, high: 7200, fade: .007, rise: .0002, loud: .55 * loud });
  ring(out, rate, [[640 * pitch, .34, .09], [1130 * pitch, .22, .06], [2480 * pitch, .10, .03]], loud, at);
  slide(out, rate, { at, from: 260 * pitch, to: 150 * pitch, glide: .008, fade: .06, loud: .4 * loud });
}

export const street = {
  /** One wheel, one place further. */
  tally: hit(.2, FULL, .55, (out, rate, roll) => tooth(out, rate, roll, .004, 1, .9)),

  /** From the second parcel to the 9,999th, in a little more than a second: single teeth first, and at the end nobody can count them. */
  counting: hit(1.35, HALF, .5, (out, rate, roll) => {
    for (let i = 0; i < 64; i++) { const t = i / 63; tooth(out, rate, roll, 1.16 * t ** .78 + .004 * roll(), mix(.55, 1, t) * mix(.7, 1, roll()), mix(.85, 1.35, t) * mix(.96, 1.04, roll())); }
  }),

  /** All five wheels at once, 9,999 becomes 10,000: a short rattle, and then the whole case. */
  rollover: hit(2.4, HALF, .62, (out, rate, roll) => {
    for (let i = 0; i < 5; i++) tooth(out, rate, roll, .012 + .026 * i, .5 + .06 * i, 1.05 - .05 * i);
    slide(out, rate, { at: .15, from: 190, to: 57, glide: .028, fade: .75, rise: .001, loud: 1 });
    burst(out, rate, roll, { at: .15, low: 160, high: 1900, fade: .05, loud: .7 });
    ring(out, rate, [[98, .34, 1.9], [147, .20, 1.7], [220, .13, 1.2], [349, .08, .8], [523, .04, .5]], .8, .152);
  }),

  /** A parcel comes down a slide of tin: it hums over it, faster and faster, and bumps against the end. */
  chute: hit(.86, HALF, .45, (out, rate, roll) => {
    const rough = wander(roll, 26);
    blow(out, rate, roll, .9, t => mix(320, 900, t), t => .62 * swell(t, .22, .24) * (1 + .4 * rough(t)));
    blow(out, rate, roll, 2.6, t => mix(140, 250, t), t => .5 * swell(t, .25, .2));
    for (const at of [.18, .36, .5, .6]) ring(out, rate, [[188, .16, .09], [410, .09, .06]], .8, at);
    slide(out, rate, { at: .69, from: 150, to: 74, glide: .015, fade: .13, loud: .75 });
    burst(out, rate, roll, { at: .69, low: 150, high: 1300, fade: .035, loud: .5 });
  }, .02),

  /** A striped front folds up under its roof: slats, and a knock when it is there. Every one is a little different. */
  slats: hit(.72, HALF, .5, (out, rate, roll) => {
    for (let i = 0; i < 9; i++) { const at = .05 + .052 * i + .008 * roll(), loud = mix(.35, .75, i / 8); burst(out, rate, roll, { at, low: 420, high: 3200, fade: .02, loud: .5 * loud }); ring(out, rate, [[mix(300, 420, roll()), .3, .05], [mix(700, 900, roll()), .14, .03]], loud, at); }
    slide(out, rate, { at: .54, from: 210, to: 118, glide: .01, fade: .1, loud: .8 });
    burst(out, rate, roll, { at: .54, low: 260, high: 2600, fade: .03, loud: .7 });
  }),

  /** Three metal gates go up together: chains, tin, and a stop at the top. */
  rollgate: hit(1.15, HALF, .45, (out, rate, roll) => {
    for (let i = 0; i < 30; i++) { const t = i / 29, at = .02 + .72 * t; burst(out, rate, roll, { at: at + .006 * roll(), low: 500, high: 4200, fade: .024, loud: mix(.22, .5, t) * mix(.6, 1, roll()) }); ring(out, rate, [[mix(240, 330, t), .14, .06], [mix(980, 1240, t), .06, .04]], 1, at); }
    blow(out, rate, roll, .8, t => mix(180, 420, t), t => .4 * swell(t, .08, .5));
    slide(out, rate, { at: .78, from: 130, to: 62, glide: .014, fade: .24, loud: .8 });
    ring(out, rate, [[176, .22, .34], [431, .10, .2], [1015, .05, .12]], 1, .78);
  }),

  /** The drawer of an old till, and its bell. Once in a lifetime, for the first dollar. */
  register: hit(1.5, FULL, .42, (out, rate, roll) => {
    burst(out, rate, roll, { at: .0, low: 900, high: 5200, fade: .02, loud: .5 });
    slide(out, rate, { at: .01, from: 240, to: 120, glide: .02, fade: .1, loud: .5 });
    burst(out, rate, roll, { at: .075, low: 600, high: 3800, fade: .03, loud: .35 });
    ring(out, rate, [[1760, .5, 1.05], [3527, .24, .6], [5310, .09, .3], [1767, .22, 1.1]], .9, .085);
  }),

  /** The coil of a vending machine pushes something forward: a small motor, and the wire that runs over tin. */
  coil: hit(1.25, HALF, .4, (out, rate, roll) => {
    const shake = wander(roll, 30);
    for (let i = 0, phase = 0; i < out.length; i++) {
      const t = i / out.length, on = swell(t, .05, .12), hz = 118 * (1 - .25 * Math.exp(-t * 30)) * (1 + .012 * shake(t));
      phase += hz / rate;
      let v = 0;
      for (const [n, much] of [[1, .3], [2, .34], [3, .18], [5, .12], [8, .07], [13, .04]]) v += much * Math.sin(TURN * n * phase + n);
      out[i] += v * on * .7;
    }
    for (let at = .06; at < 1.1; at += .062 + .012 * roll()) burst(out, rate, roll, { at, low: 1400, high: 5200, fade: .012, loud: .16 + .14 * roll() });
  }, .01),

  /** The bell on the wall of a school. Everybody knows what it means. */
  schoolbell: hit(2.3, HALF, .45, (out, rate, roll) => {
    for (let i = 0; i < 30; i++) {
      const at = .01 + i * .054, loud = mix(.75, 1, roll()) * (i < 2 ? .8 : 1);
      ring(out, rate, [[932, .46, .42], [1868, .30, .3], [2790, .20, .2], [4120, .08, .1]], loud * (i % 2 ? .82 : 1), at);
      burst(out, rate, roll, { at, low: 1500, high: 4800, fade: .005, loud: .12 });
    }
  }),

  /** A small van starts and drives off: first gear, second gear, gone around the corner. */
  van: hit(3.6, HALF, .42, (out, rate, roll) => {
    const sway = wander(roll, 12);
    for (let i = 0, phase = 0, low = 0; i < out.length; i++) {
      const t = i / out.length, s = t * 3.6, gear = s < 1.25 ? mix(27, 62, (s / 1.25) ** .8) : mix(41, 60, clamp((s - 1.25) / 1.6, 0, 1)), dip = 1 - .75 * Math.exp(-(((s - 1.25) / .07) ** 2));
      phase += gear * (1 + .01 * sway(t)) / rate;
      const beat = .72 + .28 * Math.sin(TURN * phase * .5);
      let v = 0;
      for (const [n, much] of [[1, .55], [2, .62], [3, .3], [4, .3], [6, .16], [8, .1], [11, .05]]) v += much * Math.sin(TURN * n * phase + n * n);
      low += ((roll() * 2 - 1) - low) * .16;
      out[i] += (v * beat * dip + low * .8 * clamp(s, 0, 1.4)) * swell(t, .03, .62) ** 1.15;
    }
  }, .03),
};
