// What people do on the island: a fire, a market, a lathe in the workshop, a conveyor belt with robot arms.
import { Filter, TURN, endless, hertz, mix, wander } from './numbers.js';
import { HALF, THIRD, both, hit, loop } from './recording.js';
import { blow, burst, cracks, ring } from './tools.js';

const VOWELS = [[640, 1100], [430, 1650], [320, 780], [520, 900], [380, 1900], [560, 1350]];                    // each is made of two pitches of the mouth, in hertz

/** One person says one syllable: a buzzing throat and a mouth that moves. from and to: the melody of it. */
function syllable([left, right], rate, roll, { start, long, hz, from, to, mouth: [a, b], stress, l, r }, [first, second]) {
  const n = Math.floor(long * rate);
  for (let i = 0, phase = roll(); i < n; i++) {
    const t = i / n, j = (start + i) % left.length;
    if (i % 32 === 0) { first.tune(a * (.9 + .2 * t)); second.tune(b * (1.08 - .16 * t)); }
    phase += hz * mix(from, to, Math.min(1, t * 2)) / rate;
    if (phase > 1) phase -= 1;
    const throat = ((1 - phase) ** 3 - .25 + (roll() - .5) * .16) * Math.sin(Math.PI * t) ** .7 * stress, v = first.run(throat).band + .32 * second.run(throat).band;
    left[j] += v * l;
    right[j] += v * r;
  }
}

export const people = {
  /** Many people talking on a square, too far away for words: throats with changing vowels, sentences and pauses. */
  market: loop(11, THIRD, 2, (sides, rate, roll) => {
    const seconds = sides[0].length / rate;
    for (let person = 0; person < 17; person++) {
      const high = roll() < .5, hz = high ? mix(165, 225, roll()) : mix(88, 128, roll()), pan = roll() * 1.6 - .8, far = mix(.4, 1, roll()) * (high ? .75 : 1);
      const l = Math.sqrt((1 - pan) / 2) * far, r = Math.sqrt((1 + pan) / 2) * far, mouth = [new Filter(rate, 500, 6), new Filter(rate, 1200, 7)];
      let at = roll() * 1.5, tone = 1;
      while (at < seconds) {
        const count = 3 + Math.floor(roll() * 9), mood = mix(.92, 1.2, roll());
        for (let n = 0; n < count && at < seconds; n++) {                   // one syllable after the other, each on its own pitch, falling toward the end
          const long = mix(.08, .22, roll()), vowel = VOWELS[Math.floor(roll() * VOWELS.length)], from = tone;
          tone = mood * mix(.84, 1.22, roll()) * mix(1.05, .86, n / count);
          syllable(sides, rate, roll, { start: Math.floor(at * rate), long, hz, from, to: tone, mouth: vowel, stress: mix(.5, 1, roll()), l, r }, mouth);
          at += long + mix(.01, .06, roll());
        }
        at += mix(.3, 2, roll());
      }
    }
    for (const out of sides) { const far = new Filter(rate, 1500, .5), near = out.slice(); endless(out, i => far.run(near[i]).low); }
  }),

  /** A wood fire breathes. The big cracks are single sounds, see snap. */
  fire: loop(9, HALF, 2, (sides, rate, roll) => {
    const flicker = wander(roll, 30);
    both(sides, out => {
      blow(out, rate, roll, .7, t => 260 + 60 * flicker(t), t => .22 * (1 + .45 * flicker(t)));
      blow(out, rate, roll, .7, () => 100, t => .5 * (1 + .4 * flicker(t)), 'low');
      blow(out, rate, roll, .6, () => 1100, t => .025 * (1 + .6 * flicker(t)));
      cracks(out, rate, roll, [60, 600, 2600, .002, .006, .5, 3.2], t => Math.max(.1, .6 + .7 * flicker(t)));
    });
  }),

  /** Wood that cracks in the fire, once or a few times in a row. */
  snap: hit(.25, HALF, .5, (out, rate, roll) => {
    const hz = 480 * 4 ** roll(), many = 1 + Math.floor(roll() * 3);
    for (let i = 0; i < many; i++) {
      const at = i * mix(.02, .06, roll()), loud = i ? .4 : 1;
      ring(out, rate, [[hz, .8, .022], [hz * 1.7, .3, .012], [hz * .4, .4, .03]], loud, at);
      burst(out, rate, roll, { at, low: 500, high: 2600, fade: .012, loud: .8 * loud });
    }
  }),

  /** The workshop: a small lathe turns on a D and its belt slaps. Two bars long, so it can keep time with the music. */
  lathe: loop(6, THIRD, 2, (sides, rate, roll) => {
    const load = wander(roll, 5);
    both(sides, (out, ear) => {
      const size = out.length, tone = new Float32Array(size);
      for (const [n, much] of [[1, 1], [2, .6], [3, .22], [4, .16], [6, .04]]) {
        const turns = Math.round(73.42 * n * 6), from = roll() * TURN;
        for (let i = 0; i < size; i++) tone[i] += much * .09 * Math.sin(TURN * turns * i / size + from);
      }
      for (let i = 0; i < size; i++) out[i] += tone[i] * (.75 + .25 * Math.sin(TURN * 40 * i / size + ear)) * (.8 + .35 * load(i / size));
      blow(out, rate, roll, 2, t => 294 + 20 * load(t), t => .16 + .05 * load(t));
      blow(out, rate, roll, .8, () => 760, t => .05 + .03 * load(t));
      for (let i = 0; i < 32; i++) {
        burst(out, rate, roll, { at: i * 6 / 32 + .002, low: 250, high: 1300, fade: .04, rise: .004, loud: (i % 2 ? .07 : .12) * mix(.6, 1.3, roll()) });
      }
    });
  }),

  /** A file goes over wood, two or three times. */
  file: hit(1.4, HALF, .5, (out, rate, roll) => {
    for (let i = 0, n = 2 + Math.floor(roll() * 2); i < n; i++) {
      burst(out, rate, roll, { at: i * .375, low: mix(700, 900, roll()), high: 2300, fade: .55, rise: .16, loud: mix(.7, 1, roll()) });
    }
  }, .01),

  /** Redo: rollers carry parcels past. Two bars, in time with the music. */
  belt: loop(6, THIRD, 2, (sides, rate, roll) => {
    both(sides, (out, ear) => {
      blow(out, rate, roll, 2.5, () => 290, () => .16);
      blow(out, rate, roll, 1, () => 760, () => .04);
      for (let i = 0; i < 48; i++) ring(out, rate, [[430, .05, .05], [690, .03, .035], [1240, .015, .02]], (i % 4 ? .5 : 1) * mix(.6, 1.2, roll()), i * 6 / 48);
      for (const [beat, much, side] of [[0, 1, 0], [2.5, .7, 1], [4, .9, 0], [6.5, .6, 1]]) {
        const near = side === ear ? 1 : .45, at = beat * .75;
        ring(out, rate, [[138, .10, .10], [226, .08, .07], [402, .04, .04]], much * near, at);
        burst(out, rate, roll, { at, low: 200, high: 1200, fade: .04, rise: .002, loud: .08 * much * near });
      }
    });
  }),

  /** The motor of a robot arm glides from one note of the music to another. */
  servo: hit(.8, HALF, .5, (out, rate, roll, number) => {
    const [from, to, seconds] = [[57, 62, .5], [62, 57, .5], [62, 69, .7], [69, 62, .6], [57, 64, .6], [66, 62, .4], [62, 66, .35]][number % 7], n = Math.round(seconds * rate);
    for (let i = 0, phase = 0; i < n; i++) {
      const t = i / n, glide = t * t * (3 - 2 * t);
      phase += TURN * hertz(mix(from, to, glide)) / rate;
      out[i] += Math.sin(Math.PI * t) ** .6 * (Math.sin(phase) + .35 * Math.sin(2 * phase) + .2 * Math.sin(3 * phase));
    }
    ring(out, rate, [[310, .4, .03], [720, .2, .015]], 1, seconds);
  }, .01),
};
