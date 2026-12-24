// Life in the places: small things that happen once when the car comes by. spots.js plays them.
import { paper } from './hands.js';
import { Filter, TURN, clamp, hertz, mix, wander } from './numbers.js';
import { HALF, THIRD, hit, loop } from './recording.js';
import { STEP } from './song.js';
import { blow, burst, ring, slide } from './tools.js';

/**
 * Something that is pushed again and again, and a body that answers: a motor in its case, a board under load, a throat.
 * hz(t): how often in a second. loud(t). t runs from 0 to 1. rough: how irregular. soft: hertz above which a push has little left. body: [hertz, how sharp, how loud].
 */
export function push(out, rate, roll, { at = 0, seconds, hz, loud, rough, soft = 1500, body }) {
  const hand = new Filter(rate, soft, .6), parts = body.map(([f, sharp, much]) => [new Filter(rate, f, sharp), much]);
  const start = Math.round(at * rate), n = Math.min(Math.round(seconds * rate), out.length - start);
  for (let i = 0, next = 0; i < n; i++) {
    const t = i / n;
    let now = 0;
    if (i >= next) { now = 20 * loud(t) * mix(1 - rough * 2, 1, roll()); next += rate / (hz(t) * mix(1 - rough, 1 + rough, roll())); }
    hand.run(now);
    for (const [filter, much] of parts) out[start + i] += filter.run(hand.low).band * much;
  }
}
const arch = (t, much = 1) => Math.sin(Math.PI * t) ** much;

/** A small printer pushes its paper out, one line on every sixteenth, and cuts it. */
const printer = rows => hit(rows * STEP + .3, HALF, .5, (out, rate, roll) => {
  for (let row = 0; row < rows; row++) {
    const at = row * STEP, tone = hertz(row % 5 === 3 ? 57 : 62);
    push(out, rate, roll, {
      at, seconds: .12, hz: t => tone * mix(.6, 1, Math.min(1, t * 5)), loud: t => arch(t, .4), rough: .02, body: [[460, 2, 1], [1250, 3, .7], [2100, 3, .2]],
    });
    paper(out, rate, roll, { at, seconds: .14, from: 1200, to: 1700, loud: .8 });
  }
  burst(out, rate, roll, { at: rows * STEP, low: 900, high: 3000, fade: .08, rise: .01, loud: .6 });
}, .004);

export const life = {
  // ---------------------------------------------------------------- animals

  /** A reindeer trots off through deep snow, further and further away. The sinews in its feet click, they really do. */
  hooves: hit(1.5, HALF, .5, (out, rate, roll) => {
    for (let i = 0; i < 7; i++) {
      const at = i * .175 + (i % 2) * .025, loud = .82 ** i * mix(.75, 1.1, roll());
      slide(out, rate, { at, from: 125, to: 70, fade: .11, rise: .012, loud: .22 * loud });
      burst(out, rate, roll, { at, low: 240, high: 1300, fade: .15, rise: .022, loud: 1.2 * loud });
      burst(out, rate, roll, { at: at + .06, low: 600, high: 2400, fade: .11, rise: .025, loud: .45 * loud });
      ring(out, rate, [[1480, .07, .014], [2350, .035, .008]], loud, at + .03);
    }
  }, .003),

  /** A small bird flies up: a flutter that gets faster and is gone. */
  wings: hit(.6, HALF, .5, (out, rate, roll) => {
    for (let at = 0; at < .45; at += mix(.056, .040, at / .45)) {
      const t = at / .45;
      burst(out, rate, roll, { at, low: 420, high: mix(1300, 2300, t), fade: .055, rise: .012, loud: Math.min(1, .5 + t * 3) * (1 - t) ** .7 });
    }
  }, .004),

  /** A hen that has to get out of the way: one to three short complaints and a long one. */
  cluck: hit(1, HALF, .5, (out, rate, roll, number) => {
    const body = [[820, 3, 1], [1450, 5, .7], [2500, 5, .16]], hz = mix(330, 400, roll()), seconds = mix(.2, .36, roll());
    let at = 0;
    for (let i = number % 3; i >= 0; i--) {
      push(out, rate, roll, { at, seconds: .08, hz: t => hz * mix(1.1, .85, t), loud: t => .5 * arch(t, .7), rough: .04, body });
      at += mix(.12, .19, roll());
    }
    push(out, rate, roll, { at, seconds, hz: t => hz * mix(1.1, 1.75, arch(t ** .7)), loud: t => arch(t ** .6), rough: .05, body });
  }, .003),

  // ---------------------------------------------------------------- water, wood, cloth, metal

  /** A metal probe dips into water: a plop, and the drop that falls off it. */
  drip: hit(.7, HALF, .5, (out, rate, roll) => {
    burst(out, rate, roll, { low: 500, high: 2200, fade: .05, rise: .004, loud: .14 });
    slide(out, rate, { from: 300, to: 590, glide: .030, fade: .16, rise: .005 });
    slide(out, rate, { at: .36, from: 880, to: 1400, glide: .012, fade: .09, loud: .4 });
    ring(out, rate, [[1175, .05, .30], [2010, .025, .18]]);
  }),

  /** Water rises in a glass tube. The air above it sings, higher and higher, and comes to rest on a D. */
  fill: hit(2.1, HALF, .5, (out, rate, roll) => {
    const air = new Filter(rate, 400, 30), top = new Filter(rate, 1200, 24);
    for (let i = 0, phase = 0; i < out.length; i++) {
      const t = i / rate, hz = hertz(74) * (1 - .3 * Math.max(0, 1 - t / 1.15) ** 1.5), x = roll() * 2 - 1;
      if (i % 32 === 0) { air.tune(hz); top.tune(hz * 3); }                 // a tube that is closed at one end has no even overtones
      phase += TURN * hz / rate;
      out[i] = Math.min(1, t / .3) * clamp((2.1 - t) / .9, 0, 1) ** 1.5 * (1.6 * air.run(x).band + .35 * top.run(x).band + .22 * Math.sin(phase));
    }
    for (let i = 0; i < 26; i++) { const hz = 500 * 3 ** roll(); slide(out, rate, { at: 1.15 * roll(), from: hz, to: hz * 1.4, fade: .05, rise: .003, loud: .10 * roll() }); }
  }, .01),

  /** Wood or rope under load: it holds, gives a little, holds. */
  creak: hit(1.5, HALF, .5, (out, rate, roll) => {
    const size = mix(.78, 1.25, roll()), fast = mix(55, 110, roll()), seconds = mix(.6, 1.5, roll());
    const body = [[290 * size, 7, 1], [540 * size, 8, .7], [910 * size, 8, .4], [1450 * size, 7, .15]];
    push(out, rate, roll, { seconds, hz: t => mix(22, fast, arch(t ** .7)), loud: t => arch(t, 1.5), rough: .14, body });
  }, .01),

  /** A big umbrella opens: the cloth rushes up, and stands. */
  cloth: hit(.9, HALF, .5, (out, rate, roll) => {
    paper(out, rate, roll, { seconds: .34, from: 260, to: 900, sharp: .8, grain: .4, loud: 1.4 });
    slide(out, rate, { at: .27, from: 150, to: 74, fade: .20, rise: .008, loud: .6 });
    burst(out, rate, roll, { at: .27, low: 160, high: 1100, fade: .22, rise: .006, loud: 1.1 });
    ring(out, rate, [[1320, .12, .02], [2480, .06, .012]], 1, .33);         // the catch
  }, .01),

  /** The small door of a metal letter box opens and falls against its stop. */
  latch: hit(.7, HALF, .5, (out, rate, roll) => {
    burst(out, rate, roll, { low: 900, high: 3000, fade: .012, loud: .35 });
    ring(out, rate, [[523, .30, .20], [884, .36, .28], [1391, .22, .20], [2130, .10, .12]]);
    ring(out, rate, [[196, .42, .08], [523, .26, .24], [884, .30, .34], [1391, .10, .2]], .8, .11);
    burst(out, rate, roll, { at: .11, low: 300, high: 1800, fade: .02, loud: .3 });
  }, .001),

  /** A wooden soapbox car on a track of boards: small hard wheels that rumble. At every joint the front ones knock, then the back ones. */
  track: loop(2.4, HALF, 1, ([out], rate, roll) => {
    const uneven = wander(roll, 9);
    blow(out, rate, roll, 1.5, t => 170 + 25 * uneven(t), t => .30 * (1 + .3 * uneven(t)));
    blow(out, rate, roll, 2.5, t => 430 + 40 * uneven(t), t => .16 * (1 + .4 * uneven(t)));
    blow(out, rate, roll, 1.5, () => 980, () => .035);
    for (let board = 0; board < 12; board++) {
      const tone = mix(.88, 1.14, roll());
      for (const [late, loud] of [[0, 1], [.078, .7]]) {
        ring(out, rate, [[178, .5, .07], [402, .34, .05], [735, .16, .03]].map(([hz, much, fade]) => [hz * tone, much, fade]), loud * mix(.6, 1, roll()), board * .2 + late);
      }
    }
  }),

  // ---------------------------------------------------------------- machines

  /** The big ship in the harbor answers the horn: a low D from two long pipes. They need a moment until they speak, and are never quite in tune with each other. */
  ship: hit(2.4, THIRD, .5, (out, rate, roll) => {
    const mouth = new Filter(rate, 300, .8), air = new Filter(rate, 420, 1), swell = t => Math.min(1, t / .22) ** 1.5 * clamp((2 - t) / .4, 0, 1) ** 1.3;
    for (const own of [1, 1.0045]) {
      for (let i = 0, phase = roll(); i < out.length; i++) {
        phase += hertz(38) * own * (1 - .045 * Math.exp(-i / rate / .07)) / rate;
        for (let n = 1; n <= 14; n++) out[i] += n ** -.7 * Math.sin(TURN * n * phase);
      }
    }
    for (let i = 0; i < out.length; i++) {
      const loud = swell(i / rate);
      if (i % 32 === 0) mouth.tune(mix(150, 620, loud));                    // the louder, the brighter, like everything that is blown
      out[i] = mouth.run(out[i] + 1.5 * air.run(roll() * 2 - 1).band).low * loud;
    }
  }, .01),

  printer: printer(10),
  print: printer(4),

  /** A claw made of plastic snaps, twice. */
  claw: hit(.5, HALF, .5, (out, rate, roll) => {
    for (const [at, k, loud] of [[0, 1, .85], [.19, 1.07, 1]]) {
      ring(out, rate, [[410, .7, .06], [760, .8, .045], [1350, .4, .03], [2240, .15, .015]].map(([hz, much, fade]) => [hz * k, much, fade]), loud, at);
      burst(out, rate, roll, { at, low: 400, high: 2400, fade: .014, loud: .35 * loud });
    }
  }),

  /** A small electric arc, shorter or longer. It breaks off and starts again a hundred times a second, as the current turns. */
  crackle: hit(.24, HALF, .5, (out, rate, roll) => {
    const seconds = mix(.10, .24, roll()), high = mix(1100, 1700, roll());
    push(out, rate, roll, { seconds, hz: () => 100, loud: t => arch(t, .7), rough: .16, soft: 1100, body: [[560, 1.2, 1], [high, 1.5, .9]] });
    for (let i = 0; i < 9; i++) ring(out, rate, [[mix(600, 1900, roll()), .4 * roll(), .006]], 1, seconds * mix(.1, .8, roll()));
  }, .01),

  /** Four small rotors speed up, lift something, and fly away with it. */
  drone: hit(3, HALF, .5, (out, rate, roll) => {
    const far = new Filter(rate, 2000, .6), air = new Filter(rate, 900, .8);
    for (let rotor = 0; rotor < 4; rotor++) {
      const own = mix(.985, 1.015, roll()), sway = wander(roll, 5);
      for (let i = 0, phase = roll(); i < out.length; i++) {
        const t = i / out.length;
        phase += hertz(57) * own * (.6 + .4 * Math.min(1, t * 4) ** .5) * (1 + .012 * sway(t)) / rate;
        for (const [n, much] of [[1, .2], [2, .12], [3, .07], [4, .04]]) out[i] += much * Math.sin(TURN * n * phase);
      }
    }
    for (let i = 0; i < out.length; i++) {
      const t = i / out.length;
      if (i % 64 === 0) far.tune(mix(2600, 380, t ** .7));
      out[i] = far.run(out[i] + .5 * air.run(roll() * 2 - 1).band).low * Math.min(1, t * 9) * (1 - t) ** 1.6;
    }
  }, .02),

  /** A small robot says hello, in one of three ways. */
  chirp: hit(.8, HALF, .5, (out, rate, roll, number) => {
    const word = [[74, 78, 81], [81, 78, 86], [78, 83]][number % 3];
    word.forEach((note, k) => {
      const start = Math.round(k * STEP * .75 * rate), n = Math.round((k === word.length - 1 ? .26 : .13) * rate), to = hertz(note), from = hertz(word[Math.max(0, k - 1)]);
      for (let i = 0, phase = 0; i < n; i++) {
        phase += TURN * (to + (from - to) * Math.exp(-i / rate / .012)) / rate;
        out[start + i] += Math.min(1, i / n * 8) * (1 - i / n) ** .7 * (Math.sin(phase) + .22 * Math.sin(2 * phase) + .10 * Math.sin(3 * phase));
      }
    });
  }, .004),

  /** The little bell of a shop: an A, high up. */
  ding: hit(1.1, HALF, .5, (out, rate) => ring(out, rate, [[1760, 1, .8], [1763, .4, .9], [4860, .14, .25], [9500, .04, .10], [620, .10, .03]]), .001),
};
