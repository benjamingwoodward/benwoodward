// What the toys of the island sound like, see ../toys: springs, tin, wood, rubber, paper, tape. Everything is small and made by hand.
// wild.js has the other half: what is blown, what splashes and breaks, and whoever breathes.
import { paper } from './hands.js';
import { push } from './life.js';
import { Filter, TURN, clamp, hertz, mix, wander } from './numbers.js';
import { HALF, THIRD, hit } from './recording.js';
import { PARTS } from './song.js';
import { blow, burst, cracks, ring, slide } from './tools.js';

/** The part between two seconds of a recording, for tools that always fill everything they get. */
export const stretch = (out, rate, from, to) => out.subarray(Math.round(from * rate), Math.round(to * rate));
/** Swells up and away again, while t runs from 0 to 1. top: when it is fullest. */
export const swell = (t, top = .5) => t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI / 2 * (t < top ? t / top : (1 - t) / (1 - top))) ** 2;

/**
 * Something that buzzes, with a mouth that moves: a reed, rubber, a spring, a duck. hz(t) and loud(t), t runs from 0 to 1. dull: how much quieter each overtone is.
 * mouth(t): which overtones it lets through, a list of [hertz, width in hertz, how much]. rough: how unevenly it buzzes. highest: hertz above which there is nothing.
 */
export function reed(out, rate, roll, { at = 0, seconds, hz, loud, dull = 1, mouth, rough = 0, highest = 5000 }) {
  const start = Math.round(at * rate), size = Math.min(Math.round(seconds * rate), out.length - start), step = 32;
  const count = Math.min(40, Math.floor(highest / Math.min(hz(0), hz(.5), hz(1)))), now = new Float32Array(count + 1), move = new Float32Array(count + 1);
  for (let i = 0, phase = 0, turn = 0, off = 0; i < size; i++) {
    if (i % step === 0) {
      const t = i / size, lips = mouth?.(t);
      off += ((roll() * 2 - 1) * rough - off) * .4;
      turn = TURN * hz(t) * (1 + off) / rate;
      for (let n = 1; n <= count; n++) {
        const tone = n * hz(t), open = lips ? lips.reduce((sum, [middle, width, much]) => sum + much / (1 + ((tone - middle) / width) ** 2), 0) : 1;
        move[n] = (loud(t) * open * n ** -dull * clamp((highest - tone) / 800, 0, 1) - now[n]) / step;
      }
    }
    phase += turn;
    const two = 2 * Math.cos(phase);                    // each overtone follows from the two before it, that is much faster than so many sines
    for (let n = 1, a = 0, b = Math.sin(phase); n <= count; n++) { out[start + i] += b * (now[n] += move[n]); const c = two * b - a; a = b; b = c; }
  }
}

const EIGHTH = .12;                                    // seconds. On the tape the tune is three times as fast as on the island, a toy has no time
/**
 * The tune of the island from a tape. from: the eighth to begin with. higher: by so many semitones.
 * speed(t): 1 is right, 2 is twice as fast and an octave higher, less than 0 is backward.
 */
function reel(out, rate, { from, higher = 0, seconds, speed, loud }) {
  const tape = new Float32Array(Math.round(64 * EIGHTH * rate)), size = Math.round(seconds * rate);
  const pluck = (note, eighth, much) => ring(tape, rate, [1, 2, 3].map(n => [hertz(note + higher) * n, much * n ** -2, 1 / n]), 1, eighth * EIGHTH);
  PARTS.A.tune.forEach((bar, i) => { for (const { at, note } of bar) pluck(note, i * 8 + at, 1); });
  for (let i = 0; i < 64; i++) pluck([57, 62, 66, 62][i % 4], i, .4);       // a chord goes along with it, or else every long note would leave a hole
  for (let i = 0, where = from * EIGHTH * rate; i < size; i++) {
    where += speed(i / size);
    const k = Math.floor(where);
    out[i] += loud(i / size) * mix(tape[k], tape[k + 1], where - k);
  }
}
/** The loudspeakers of a stage: the hum of the current and a bit of the tune, both as fast as speed(t) says. Before that, a switch falls. */
function power(out, rate, roll, from, speed, loud) {
  reel(out, rate, { from, higher: 12, seconds: .9, speed, loud });
  reed(out, rate, roll, { seconds: .9, dull: .8, hz: t => hertz(50) * speed(t), loud: t => .5 * loud(t), mouth: t => [[mix(120, 520, speed(t)), 260, 1]] });
  ring(out, rate, [[240, .7, .07], [610, .5, .04], [1450, .3, .02]], .7);
}

export const toys = {
  // ---------------------------------------------------------------- springs and metal

  /** A coil spring under a heavy car. It swings two or three times, each time slower, and the tone bends with it and opens and closes like a mouth: "b-oi-oi-oing". */
  boing: hit(.62, THIRD, .5, (out, rate, roll, number) => {
    const low = mix(92, 108, roll()), pace = number % 2 ? 7 : 9.5, turns = s => pace * s / (1 + 1.17 * s), calm = s => Math.exp(-s / .34);
    reed(out, rate, roll, {
      seconds: .6, dull: .35, rough: .01, highest: 3200,
      hz: t => low * 2 ** (.38 * calm(t * .6) * Math.sin(TURN * turns(t * .6))),
      loud: t => Math.min(1, t / .01) * Math.exp(-t * .6 / .2) * (1 - t) ** .7,
      mouth: t => { const open = .5 - .5 * Math.cos(TURN * turns(t * .6)); return [[mix(380, 1500, open * mix(.5, 1, calm(t * .6))), 170, 1], [240, 90, .5]]; },
    });
    ring(out, rate, [[655, .5, .30], [1130, .35, .22], [1810, .2, .15]]);
    slide(out, rate, { from: 130, to: 60, glide: .02, fade: .14, loud: .5 });
  }, .001),

  /** A small winch: a pawl falls from tooth to tooth, fifteen in a second. The next one would come right after the end, so it can go on. */
  winch: hit(.6, HALF, .5, (out, rate, roll) => {
    for (let i = 0; i < 9; i++) {
      const at = i / 15, k = i % 2 ? 1.06 : 1, loud = mix(.8, 1, roll());
      ring(out, rate, [[318, .5, .06], [842, .6, .035], [1490, .5, .025], [2620, .25, .012]].map(([hz, much, fade]) => [hz * k, much, fade]), loud, at);
      burst(out, rate, roll, { at, low: 900, high: 4200, fade: .008, loud: .6 * loud });
      ring(out, rate, [[560, .25, .02], [1980, .16, .010]], loud, at + .022);                                    // it swings back and touches once more
    }
  }),

  /** Two metal parts snap together: they touch, they are in, and what is loose shakes once more. */
  clack: hit(.4, HALF, .5, (out, rate, roll) => {
    const late = mix(.022, .050, roll()), metal = tones => tones.map(([hz, much, fade]) => [hz, much * mix(.5, 1.3, roll()), fade]);
    ring(out, rate, metal([[1240, .35, .03], [2350, .3, .02], [3600, .15, .012]]));
    burst(out, rate, roll, { low: 1200, high: 5000, fade: .010, loud: .4 });
    ring(out, rate, metal([[212, .6, .16], [438, .7, .20], [884, .6, .17], [1530, .45, .14], [2460, .28, .09], [3820, .12, .05]]), 1, late);
    slide(out, rate, { at: late, from: 150, to: 86, glide: .015, fade: .13, rise: .001, loud: .6 });
    burst(out, rate, roll, { at: late, low: 400, high: 4000, fade: .018, loud: .9 });
    ring(out, rate, metal([[884, .10, .05], [1530, .14, .05], [2460, .10, .04]]), 1, late + mix(.040, .070, roll()));
  }),

  /** One small screw falls on wood and jumps three times, each time lower. Then it rolls out on its thread. */
  plink: hit(1.1, HALF, .5, (out, rate, roll) => {
    const steel = [[2730, .5, .10], [4390, .4, .07], [6900, .2, .04]], wood = [[410, .6, .05], [790, .5, .035], [1340, .3, .02]];
    const screw = (at, loud, k = 1) => {
      ring(out, rate, steel.map(([hz, much, fade]) => [hz * k * mix(.985, 1.015, roll()), much * mix(.6, 1.1, roll()), fade]), loud, at);
      ring(out, rate, wood, loud, at);
    };
    let at = 0;
    for (const [gap, loud] of [[.25, 1], [.16, .62], [.10, .4], [.07, .26]]) { screw(at, loud); at += gap; }
    for (let i = 0; at < 1.02; i++) { screw(at, .18 * (1 - (at - .55) / .6), i % 2 ? .97 : 1.03); at += mix(.026, .052, (at - .55) / .5); }
  }),

  /** One blow on a nail in a board: the board booms, and the nail sings for a moment. The deeper it is in the board, the higher. */
  hammer: hit(.4, HALF, .5, (out, rate, roll, number) => {
    const deep = 1 + .13 * (number % 3);
    ring(out, rate, [[176, .8, .20], [302, .6, .16], [471, .45, .11], [790, .3, .07]].map(([hz, much, fade]) => [hz, much * mix(.5, 1.3, roll()), fade]));
    ring(out, rate, [[1130, .3, .10], [2080, .42, .20], [3260, .26, .14], [4880, .12, .07]].map(([hz, much, fade]) => [hz * deep, much, fade]));
    slide(out, rate, { from: 170, to: 88, glide: .012, fade: .12, loud: .5 });
    burst(out, rate, roll, { low: 600, high: 5000, fade: .014, loud: 1.1 });
  }),

  /** An old bicycle bell, ring-ring: a thumb pushes the lever twice, and little weights fly around under the dome and knock on it. */
  bicycle: hit(1.3, HALF, .5, (out, rate, roll) => {
    for (const from of [0, .43]) for (let i = 0; i < 9; i++) {
      const at = from + i * .037 + mix(0, .004, roll()), loud = mix(.6, 1, roll()) * (i > 6 ? .6 : 1);
      ring(out, rate, [[1480, .42, .75], [1487, .2, .65], [4060, .22, .28], [7600, .07, .09]], loud, at);
      burst(out, rate, roll, { at, low: 1800, high: 5000, fade: .008, loud: .22 * loud });
    }
  }, .001),

  // ---------------------------------------------------------------- wood and small machines

  /** A large wooden clock: the wheel comes free, and falls into the anchor. */
  clock: hit(.4, HALF, .5, (out, rate, roll) => {
    ring(out, rate, [[1650, .3, .025], [2700, .2, .015]]);
    ring(out, rate, [[131, .35, .22], [198, .5, .24], [416, .8, .16], [742, .75, .11], [1290, .5, .06], [2130, .3, .03]], 1, .022);
    burst(out, rate, roll, { at: .022, low: 500, high: 3200, fade: .012, loud: .6 });
  }),

  /** A small electric motor speeds up, hums on an A, and runs down. */
  whirr: hit(.82, HALF, .5, (out, rate, roll) => {
    const air = new Filter(rate, 1500, 1.4), size = Math.round(.8 * rate), top = 1 - Math.exp(-.62 / .085);
    for (let i = 0, phase = 0; i < size; i++) {
      const t = i / size, speed = t < .62 ? 1 - Math.exp(-t / .085) : top * (1 - (t - .62) / .38) ** .8;
      if (i % 32 === 0) air.tune(500 + 1700 * speed);
      phase += TURN * hertz(57) * speed / rate;
      const teeth = air.run(roll() * 2 - 1).band * (1 + .8 * Math.cos(phase / 4)), tones = [[1, .16], [2, .34], [4, .24], [6, .16], [9, .06]];
      out[i] = speed ** 1.4 * Math.min(1, (1 - t) * 12) * tones.reduce((sum, [n, much]) => sum + much * Math.sin(n * phase), .55 * teeth);
    }
  }, .01),

  // ---------------------------------------------------------------- rubber, rope, tape

  /** Rubber rubs on something: it sticks and slips a thousand times a second, and trembles before it runs. */
  squeak: hit(.34, HALF, .5, (out, rate, roll, number) => {
    const ways = [[.26, t => 1 + .42 * t ** .4 + .16 * t ** 4], [.18, t => 1.15 + .5 * t ** .7], [.30, t => 1.42 - .4 * Math.sin(Math.PI * t) ** 2 + .25 * t ** 3]];
    const low = mix(620, 720, roll()), [seconds, way] = ways[number % 3];
    const shake = t => 1 - .4 * Math.exp(-t * 5) * (1 + Math.sin(TURN * 62 * seconds * t));
    reed(out, rate, roll, {
      seconds, dull: .5, rough: .02, highest: 5500, hz: t => low * way(t), loud: t => shake(t) * Math.min(1, t / .06) * clamp((1 - t) / .15, 0, 1),
      mouth: () => [[1350, 420, 1], [2600, 600, .4]],
    });
    blow(stretch(out, rate, 0, seconds), rate, roll, 2, t => 2 * low * way(t), t => .3 * swell(t));
  }, .004),

  /** A rope runs through a ring, or a tape measure back into its box, faster and faster. */
  zip: hit(.44, HALF, .5, (out, rate, roll) => {
    const loud = t => Math.min(1, t * 9) * mix(.4, 1, t);
    push(out, rate, roll, { seconds: .37, hz: t => 70 + 210 * t ** 1.5, loud, rough: .10, soft: 2600, body: [[1050, 1.6, .8], [1900, 2, 1], [3100, 2.4, .5]] });
    blow(stretch(out, rate, 0, .37), rate, roll, 1.2, t => 1300 + 1700 * t, t => .7 * loud(t));
    ring(out, rate, [[330, .8, .06], [640, 1, .04], [1420, .8, .025], [2500, .5, .015]], 1, .37);                // and the end of it knocks
  }, .004),

  /** Packing tape is pulled off its roll, in one go or in two. The glue holds and lets go some hundred times a second, never evenly. */
  tape: hit(.5, HALF, .5, (out, rate, roll, number) => {
    const uneven = wander(roll, 9), rest = t => number % 2 ? .85 * swell((t - .34) / .22) : 0;
    const pull = t => Math.min(1, t * 14) * mix(.7, 1, t) * Math.max(.3, 1 + .4 * uneven(t)) * (1 - rest(t));
    push(out, rate, roll, { seconds: .46, hz: t => 190 + 150 * t, loud: pull, rough: .42, soft: 3600, body: [[820, 1.2, .8], [1750, 1.3, 1], [3100, 1.6, .7]] });
    blow(stretch(out, rate, 0, .46), rate, roll, .7, t => 1600 + 900 * t, t => 1.2 * pull(t));
    ring(out, rate, [[520, 1, .03], [1250, .8, .018]], 1, .46);                                                  // cut off
  }, .003),

  // ---------------------------------------------------------------- paper

  /** A very large sheet is folded once: it swings over, wobbling, and a hand runs along the crease. */
  fold: hit(.46, HALF, .5, (out, rate, roll) => {
    blow(stretch(out, rate, 0, .22), rate, roll, 1.1, t => 330 + 700 * swell(t, .6), t => 1.3 * swell(t, .4) * (1 + .5 * Math.sin(TURN * 6 * t)));
    slide(out, rate, { at: .02, from: 150, to: 92, fade: .2, rise: .02, loud: .5 });
    paper(out, rate, roll, { at: .19, seconds: .22, from: 1200, to: 2700, sharp: 1, grain: 1.4 });
    cracks(stretch(out, rate, .18, .42), rate, roll, [900, 900, 3600, .002, .007, .5, 2], t => swell(t));
  }, .006),

  /** Paper tears, thread by thread. What is still to be torn gets shorter, so it gets higher. */
  rip: hit(.32, HALF, .5, (out, rate, roll) => {
    const uneven = wander(roll, 14), force = t => Math.min(1, t * 10) * (1 - t ** 6) * Math.max(.2, 1 + .5 * uneven(t)), all = stretch(out, rate, 0, .3);
    push(out, rate, roll, { seconds: .3, hz: t => 95 + 95 * t, loud: t => .3 * force(t), rough: .35, soft: 4000, body: [[1150, 1, .8], [2300, 1.1, 1], [4100, 1.4, .5]] });
    blow(all, rate, roll, .9, t => 1200 * 2.4 ** t, t => 1.6 * force(t));
    cracks(all, rate, roll, [4200, 900, 4600, .001, .005, .9, 2], force);
  }, .002),

  /** An eraser rubs over paper, there and back. After half a second it may start again: the last bit of it is meant to lie under the next one. */
  rub: hit(.56, HALF, .5, (out, rate, roll) => {
    for (const [at, high, seconds] of [[0, 1, .25], [.25, .86, .31]]) {
      paper(out, rate, roll, { at, seconds, from: 820 * high, to: 1050 * high, sharp: 1, grain: .8 });
      paper(out, rate, roll, { at, seconds, from: 2300 * high, to: 2700 * high, sharp: .9, grain: 1, loud: .4 });
    }
  }, .01),

  /** A pencil draws a quick firm line. It touches down, runs over the grain of the paper with the table humming along, and is lifted. */
  pencil: hit(.5, HALF, .5, (out, rate, roll) => {
    const seconds = mix(.36, .48, roll()), early = mix(.2, .6, roll()), speed = t => swell(t, early) ** .5, all = stretch(out, rate, 0, seconds);
    blow(all, rate, roll, 1.2, t => 1100 + 1400 * speed(t), speed);
    blow(all, rate, roll, 2, () => 450, t => .6 * speed(t));
    cracks(all, rate, roll, [900, 1100, 4200, .002, .007, .6, 2.2], speed);
    ring(out, rate, [[640, .6, .05], [1130, .45, .03], [310, .4, .06]], .8);
  }),

  // ---------------------------------------------------------------- electricity

  /** A tape runs backward, faster and faster, until the button jumps out. */
  rewind: hit(1.5, HALF, .5, (out, rate, roll) => {
    reel(out, rate, { from: 34, seconds: 1.34, speed: t => -.9 - 4 * t ** 1.4, loud: t => Math.min(1, t * 20) * clamp((1 - t) * 14, 0, 1) });
    ring(out, rate, [[190, .8, .09], [420, .6, .07], [980, .4, .035], [1900, .2, .02]], 1, 1.35);
    burst(out, rate, roll, { at: 1.35, low: 300, high: 2200, fade: .03, loud: .5 });
  }, .01),

  /** A stage loses its electricity: hum and music sink away. */
  powerdown: hit(.92, THIRD, .5, (out, rate, roll) => power(out, rate, roll, 3.8, t => mix(.07, 1, (1 - t) ** 1.6), t => clamp((1 - t) * 1.15, 0, 1) ** 1.6), .004),
  /** And it comes back. */
  powerup: hit(.92, THIRD, .5, (out, rate, roll) => power(out, rate, roll, 29.6, t => mix(1, .03, (1 - t) ** 2.6), t => Math.min(1, t * 5) * clamp((1 - t) * 4, 0, 1)), .004),
};
