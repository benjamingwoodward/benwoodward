// What is heard in Texas: knuckles on front doors, one phone, and then every phone in the street, a board that counts to a million, and a machine that says hello. Around it insects, a sprinkler, an oil pump
// and a loose sheet of metal.
import { Filter, TURN, clamp, hertz, mix, wander } from './numbers.js';
import { FULL, HALF, THIRD, hit, loop } from './recording.js';
import { blow, burst, ring, slide } from './tools.js';
import { STEP } from './song.js';
import { LINES, lasts } from './speech.js';

/** Two small bells and a hammer between them, the way phones once rang. */
function bells(out, rate, roll, at, seconds, note, loud) {
  const hz = hertz(note);
  for (let t = at, k = 0; t < at + seconds; t += 1 / 23, k++) {
    const high = k % 2 ? 1.19 : 1;
    ring(out, rate, [[hz * high, .5, .16], [hz * high * 2.74, .22, .07], [hz * high * 5.2, .07, .03]], loud * mix(.85, 1.05, roll()), t);
    burst(out, rate, roll, { at: t, low: 2200, high: 6500, fade: .003, loud: .05 * loud });
  }
}
/** Five phones, one after the other from the garage down the street, each in a rhythm of its own on the sixteenths of the music. Together they are the drums. */
const STREET = [['rr......rr......', 81], ['....rr......rr..', 86], ['..rr......rr....', 78], ['......rr......rr', 90], ['rr..rr..rr..rr..', 74]];
const VOWELS = { a: [760, 1240], e: [520, 1780], i: [330, 2250], o: [480, 900], u: [350, 860] };

const says = name => hit(lasts(name) + .3, HALF, .5, (out, rate, roll) => {
  for (const [at, long, vowel, up, begins] of LINES[name]) {
    const [low, high] = VOWELS[vowel], one = new Filter(rate, low, 5), two = new Filter(rate, high, 7), line = new Filter(rate, 2900, .7), hz = 146.83 * 2 ** (up / 12);
    for (let i = 0, from = Math.round(at * rate), n = Math.round((long + .05) * rate); i < n; i++) {
      const t = i / rate, on = clamp(t / .02, 0, 1) * clamp((long + .05 - t) / .06, 0, 1);
      let x = 0;
      for (let k = 1; k < 13; k++) x += Math.sin(TURN * hz * k * t) / k ** .5;                         // a dull buzz, always on a note: nobody will take it for a person
      const v = on * x * (.8 + .2 * Math.sin(TURN * 55 * t));
      out[from + i] += line.run(.55 * one.run(v).band + .42 * two.run(v).band + .03 * v).low;
    }
    if (begins === 's') burst(out, rate, roll, { at: Math.max(at - .03, 0), low: 3000, high: 7000, fade: .03, rise: .012, loud: .16 });
    if (begins === 't') burst(out, rate, roll, { at: Math.max(at - .01, 0), low: 1500, high: 5000, fade: .006, loud: .22 });
  }
  burst(out, rate, roll, { at: lasts(name) + .1, low: 500, high: 2500, fade: .008, loud: .10 });
}, .004);

export const texas = {
  /** Knuckles on a front door: three times, three times with the last one a little late, or twice. */
  rap: hit(.9, HALF, .55, (out, rate, roll, kind) => {
    const k = [1, .94, 1.07][kind % 3];
    for (const [at, much] of [[[0, 1], [.150, .85], [.300, 1.05]], [[0, 1], [.150, .85], [.375, 1.1]], [[0, 1], [.1875, 1.05]]][kind % 3]) {
      ring(out, rate, [[172 * k, .55, .10], [318 * k, .75, .075], [542 * k, .50, .05], [905 * k, .28, .03], [1630 * k, .10, .015]], much, at);
      burst(out, rate, roll, { at, low: 500, high: 3000, fade: .006, loud: .45 * much });
    }
  }),

  /** One phone, twice. */
  rings: hit(1.7, HALF, .5, (out, rate, roll, kind) => { const note = [81, 78, 86][kind % 3]; bells(out, rate, roll, 0, .36, note, .5); bells(out, rate, roll, STEP * 4, .36, note, .5); }),

  /** All the phones in the street. It is cut off in the middle of it, because the board begins to count. */
  street: hit(3.2, HALF, .6, (out, rate, roll) => {
    for (const [i, [pattern, note]] of STREET.entries()) for (let k = i; k < 15; k++) {
      const on = pattern[k % 16] === 'r', first = on && (k === i || pattern[(k + 15) % 16] !== 'r');
      if (first || k === i) bells(out, rate, roll, k * STEP, pattern[(k + 1) % 16] === 'r' ? STEP * 2 - .03 : STEP - .03, note, mix(.42, .30, i / 4));
    }
  }),

  /** A board that counts from nothing to $1,040,000 in 2.3 seconds: flaps, faster than one can read, a heavy last one, and a chord that is as wide as the street. */
  million: hit(5.2, FULL, .6, (out, rate, roll) => {
    const pace = u => mix(13, 30, Math.sin(Math.PI * clamp(u * 1.15, 0, 1)));
    for (let t = 0, k = 0; t < 2.26; t += 1 / pace(t / 2.3), k++) {
      const up = mix(1, 1.5, t / 2.3);
      ring(out, rate, [[620 * up, .20, .018], [1480 * up, .16, .010], [2650 * up, .07, .006]], mix(.55, 1, roll()), t);
      burst(out, rate, roll, { at: t, low: 900, high: 5200, fade: .005, loud: .20 });
    }
    slide(out, rate, { at: 2.3, from: 96, to: 41, glide: .05, fade: .45, rise: .002, loud: 1.5 });
    burst(out, rate, roll, { at: 2.3, low: 140, high: 1800, fade: .05, loud: 1.1 });
    ring(out, rate, [[212, .5, .12], [395, .35, .08], [730, .2, .05]], 1, 2.3);
    for (const [i, note] of [50, 57, 62, 66, 69, 74, 78, 81].entries()) for (const off of [-.9, .9]) ring(out, rate, [[hertz(note) + off * .4, .30 / (1 + i * .16), 2.6 - i * .16], [2 * hertz(note) + off, .10 / (1 + i * .2), 1.3], [3 * hertz(note) + off, .04, .6]], 1, 2.32 + i * .012);
  }),

  /** The orange light sets out: small bells that run up and away. */
  runs: hit(3.4, HALF, .4, (out, rate, roll) => { for (const [i, note] of [74, 78, 81, 83, 86, 88, 90, 93, 95, 98].entries()) ring(out, rate, [[hertz(note), .5, .5], [hertz(note) * 2.76, .12, .16], [hertz(note) * 5.4, .04, .05]], .9 * (1 - i / 11) ** .8 * mix(.9, 1, roll()), i * STEP); }),

  /** A lot of water in a round tank of steel, and somebody knocks on it. */
  tank: hit(4, HALF, .5, (out, rate, roll) => { ring(out, rate, [[61, .7, 1.7], [97, .55, 1.5], [152, .45, 1.2], [233, .3, .8], [371, .22, .5], [604, .12, .25], [1010, .06, .1]], 1); burst(out, rate, roll, { low: 200, high: 1500, fade: .02, loud: .5 }); }),

  /** A loose sheet of metal hits the wall it hangs on. */
  sheet: hit(1.6, HALF, .5, (out, rate, roll, kind) => {
    const k = [1, 1.09, .92][kind % 3];
    ring(out, rate, [[88, .5, .28], [143, .6, .35], [221, .55, .4], [362, .4, .3], [587, .3, .22], [941, .2, .14], [1530, .1, .08], [2470, .05, .04]].map(([hz, much, fade]) => [hz * k * mix(.98, 1.02, roll()), much, fade]), 1);
    burst(out, rate, roll, { low: 300, high: 5000, fade: .035, loud: .8 });
    for (let i = 1; i < 6; i++) burst(out, rate, roll, { at: .05 + i * .045 + roll() * .02, low: 700, high: 4500, fade: .012, loud: .32 * .7 ** i });
    blow(out, rate, roll, 2, t => mix(900, 260, t), t => .10 * (1 - t) ** 3);
  }),

  hello: says('hello'), no: says('no'), goodbye: says('goodbye'), tuesday: says('tuesday'), ants: says('ants'),

  /** Insects in dry grass, on a warm evening. They swell and fade, and never stop. */
  insects: loop(12, HALF, 2, (sides, rate, roll) => {
    for (const [hz, beat, pan, much, waves] of [[4300, 41, -.6, 1, 3], [5150, 53, .5, .9, 4], [6100, 37, .1, .6, 5], [3650, 61, -.1, .4, 3]]) {
      const swell = wander(roll, waves), one = new Filter(rate, hz, 9), two = new Filter(rate, hz * 1.13, 12), size = sides[0].length, n = Math.round(beat * size / rate);
      for (let i = 0; i < size; i++) {
        const t = i / size, x = roll() * 2 - 1, up = clamp(.45 + .55 * swell(t), 0, 1) ** 2, chop = (.5 + .5 * Math.sin(TURN * n * t)) ** 3, v = much * up * chop * (one.run(x).band + .6 * two.run(x).band);
        sides[0][i] += v * Math.sqrt((1 - pan) / 2); sides[1][i] += v * Math.sqrt((1 + pan) / 2);
      }
    }
  }),

  /** A sprinkler on a lawn. It keeps time: twelve sixteenths one way, and four to come back. */
  sprinkler: loop(STEP * 32, HALF, 1, ([out], rate, roll) => {
    for (let bar = 0; bar < 2; bar++) for (let k = 0; k < 16; k++) {
      const at = (bar * 16 + k) * STEP;
      if (k < 12) { burst(out, rate, roll, { at, low: 2600, high: 9000, fade: .045, rise: .006, loud: .7 }); ring(out, rate, [[1900, .10, .008], [820, .12, .012]], 1, at); }
      else for (let j = 0; j < 4; j++) burst(out, rate, roll, { at: at + j * STEP / 4, low: 2200, high: 8000, fade: .02, loud: .28 });
    }
    blow(out, rate, roll, .6, () => 5200, () => .035);
  }),

  /** An oil pump that nods: a small engine that pops, and iron that complains twice in each turn, once going up and once going down. */
  nods: loop(4.8, THIRD, 1, ([out], rate, roll) => {
    for (let k = 0; k < 8; k++) { const at = k * .6 + roll() * .012; slide(out, rate, { at, from: 120, to: 62, glide: .03, fade: .09, loud: .7 }); burst(out, rate, roll, { at, low: 120, high: 900, fade: .02, loud: .35 }); }
    for (const [at, long, from, to] of [[.7, .9, 410, 560], [3.1, 1.0, 520, 380]]) {
      const iron = new Filter(rate, 1500, 1.2), grain = wander(roll, 17);
      let turn = 0;
      for (let i = 0, start = Math.round(at * rate), n = Math.round(long * rate); i < n; i++) {
        const u = i / n; turn += mix(from, to, u) * (1 + .03 * grain(u)) / rate;
        const saw = 2 * (turn % 1) - 1;
        out[start + i] += .5 * Math.sin(Math.PI * u) ** 1.5 * (.6 + .4 * grain(u)) * iron.run(saw).band;
      }
    }
  }),
};
