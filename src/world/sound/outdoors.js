// The island itself: water, wind, birds, a fire, people on a market, machines. Quiet things that are only noticed when they are missing.
import { FULL, Filter, HALF, THIRD, TURN, burst, clamp, cracks, endless, hertz, hit, hush, loop, mix, ring, slide, wander, whistle } from './tools.js';

/** Noise through a filter that moves: hz(t) and loud(t) follow the loop, t running from 0 to 1. */
const blow = (out, rate, roll, sharp, hz, loud, part = 'band') => {
  const f = new Filter(rate, 500, sharp), noise = hush(out, roll);
  let now = 0;
  endless(new Float32Array(out.length), i => { if (i % 64 === 0) { const t = i / out.length; f.tune(hz(t)); now += (loud(t) - now) * .3; } return f.run(noise[i])[part] * now; }).forEach((v, i) => { out[i] += v; });
};
/** Bubbles: each one closes, and its note jumps up a little. That is all that running water is. */
const bubbles = (out, rate, roll, often, low, high, loud) => {
  const seconds = out.length / rate;
  for (let i = Math.round(often * seconds); i > 0; i--) { const hz = low * (high / low) ** (roll() ** 1.3); slide(out, rate, { at: roll() * seconds, from: hz, to: hz * mix(1.06, 1.55, roll()), glide: mix(.015, .05, roll()), fade: mix(.025, .09, roll()) * (900 / hz) ** .4, rise: .003, loud: loud * roll() ** 2.2, loop: true }); }
};
/** Shared by both ears, so that the sound is wide but the event is one. */
const both = (sides, make) => sides.forEach((side, i) => make(side, i));

export const outdoors = {
  /** Three waves in twelve seconds. Each one gathers, falls, and runs back through the pebbles. */
  sea: loop(12, HALF, 2, (sides, rate, roll) => {
    const waves = [[.10, 1], [.43, .7], [.74, .85]].map(([at, much]) => ({ at: at + (roll() - .5) * .05, much }));
    const since = (t, at) => ((t - at) % 1 + 1) % 1 * 12;
    const fall = t => waves.reduce((v, { at, much }) => { const s = since(t, at); return v + much * (s < .9 ? (s / .9) ** 2 : Math.exp(-(s - .9) / 1.1)); }, 0), run = t => waves.reduce((v, { at, much }) => { const s = since(t, at) - 1.2; return v + (s > 0 ? much * (1 - Math.exp(-s * 2)) * Math.exp(-s / 1.4) : 0); }, 0);
    both(sides, (out, ear) => {
      const lag = ear * .004;
      blow(out, rate, roll, .6, t => 260 + 620 * fall(t + lag), t => .10 + .55 * fall(t + lag));
      blow(out, rate, roll, .6, t => 2100 - 500 * run(t), t => .015 + .13 * run(t + lag));
      cracks(out, rate, roll, [700, 700, 2600, .002, .008, .10, 2.5], t => run(t));
      blow(out, rate, roll, .7, () => 90, t => .25 + .3 * fall(t), 'low');
    });
  }),

  /** Wind: slow gusts over a steady stream, and a tone in it that rises with the force. */
  wind: loop(16, THIRD, 2, (sides, rate, roll) => {
    const gust = wander(roll, 2.5), small = wander(roll, 7);
    both(sides, out => {
      const own = wander(roll, 5), force = t => clamp(.55 + .26 * gust(t) + .10 * small(t) + .06 * own(t), .22, 1);
      blow(out, rate, roll, 1.1, t => 210 + 260 * force(t), t => .6 * force(t) ** 1.4);
      blow(out, rate, roll, 6, t => 400 + 190 * force(t) + 30 * own(t), t => .15 * force(t) ** 2.2);
      blow(out, rate, roll, .6, () => 1300, t => .05 * force(t) ** 1.8);
      blow(out, rate, roll, .7, () => 105, t => .4 * force(t), 'low');
    });
  }),

  /** Leaves and needles in moving air. */
  leaves: loop(11, HALF, 2, (sides, rate, roll) => {
    const gust = wander(roll, 3);
    both(sides, out => { const own = wander(roll, 10), force = t => clamp(.5 + .26 * gust(t) + .14 * own(t), .15, 1); blow(out, rate, roll, .7, t => 850 + 700 * force(t), t => .2 * force(t) ** 1.6); cracks(out, rate, roll, [700, 700, 2300, .003, .009, .20, 2.4], force); });
  }),

  /** The river under the bridge: broad and slow. */
  river: loop(8, THIRD, 2, (sides, rate, roll) => {
    both(sides, out => { const slow = wander(roll, 9); blow(out, rate, roll, .7, t => 420 + 90 * slow(t), t => .34 + .07 * slow(t)); blow(out, rate, roll, .8, () => 130, () => .4, 'low'); bubbles(out, rate, roll, 34, 190, 800, .34); });
  }),

  /** A brook between stones, and the spring at Pureflow. */
  brook: loop(8, HALF, 2, (sides, rate, roll) => {
    both(sides, out => { const slow = wander(roll, 14); bubbles(out, rate, roll, 85, 380, 2300, .42); bubbles(out, rate, roll, 14, 250, 620, .5); blow(out, rate, roll, .6, t => 1150 + 260 * slow(t), t => .055 + .02 * slow(t)); });
  }),

  /** A wood fire. Mostly it breathes, sometimes it cracks. */
  fire: loop(9, HALF, 2, (sides, rate, roll) => {
    const flicker = wander(roll, 30), size = sides[0].length, snaps = Array.from({ length: 26 }, () => [roll(), roll() ** 2.5, 500 * 4.5 ** roll()]);
    both(sides, out => {
      blow(out, rate, roll, .7, t => 260 + 60 * flicker(t), t => .22 * (1 + .45 * flicker(t)));
      blow(out, rate, roll, .7, () => 100, t => .5 * (1 + .4 * flicker(t)), 'low');
      blow(out, rate, roll, .6, () => 1100, t => .025 * (1 + .6 * flicker(t)));
      cracks(out, rate, roll, [60, 600, 2600, .002, .006, .5, 3.2], t => Math.max(.1, .6 + .7 * flicker(t)));
      for (const [at, much, hz] of snaps) {
        const start = Math.floor(at * size), dull = new Filter(rate, 2600, .7);
        for (let i = 0; i < rate * .04; i++) { const t = i / rate; out[(start + i) % size] += much * dull.run((roll() * 2 - 1) * Math.exp(-t / .003) + .8 * Math.sin(TURN * hz * t) * Math.exp(-t / .005)).low; }
      }
    });
  }),

  /** Many people talking on a square, too far away for words: throats with changing vowels, sentences and pauses. */
  market: loop(11, THIRD, 2, (sides, rate, roll) => {
    const vowels = [[640, 1100], [430, 1650], [320, 780], [520, 900], [380, 1900], [560, 1350]], size = sides[0].length, seconds = size / rate;
    for (let person = 0; person < 17; person++) {
      const high = roll() < .5, voice = high ? mix(165, 225, roll()) : mix(88, 128, roll()), pan = roll() * 1.6 - .8, far = mix(.4, 1, roll()) * (high ? .75 : 1), l = Math.sqrt((1 - pan) / 2) * far, r = Math.sqrt((1 + pan) / 2) * far;
      const first = new Filter(rate, 500, 6), second = new Filter(rate, 1200, 7);
      let at = roll() * 1.5, tone = 1;
      while (at < seconds) {
        const count = 3 + Math.floor(roll() * 9), mood = mix(.92, 1.2, roll());
        for (let n = 0; n < count && at < seconds; n++) {                   // one syllable after the other, each on its own pitch, falling toward the end
          const long = mix(.08, .22, roll()), [a, b] = vowels[Math.floor(roll() * vowels.length)], start = Math.floor(at * rate), size1 = Math.floor(long * rate), from = tone, to = tone = mood * mix(.84, 1.22, roll()) * mix(1.05, .86, n / count), stress = mix(.5, 1, roll());
          for (let i = 0, phase = roll(); i < size1; i++) {
            const t = i / size1;
            if (i % 32 === 0) { first.tune(a * (.9 + .2 * t)); second.tune(b * (1.08 - .16 * t)); }
            phase += voice * mix(from, to, Math.min(1, t * 2)) / rate; if (phase > 1) phase -= 1;
            const x = ((1 - phase) ** 3 - .25 + (roll() - .5) * .16) * Math.sin(Math.PI * t) ** .7 * stress, v = first.run(x).band + .32 * second.run(x).band, j = (start + i) % size;
            sides[0][j] += v * l; sides[1][j] += v * r;
          }
          at += long + mix(.01, .06, roll());
        }
        at += mix(.3, 2, roll());
      }
    }
    for (const out of sides) { const far = new Filter(rate, 1500, .5), near = out.slice(); endless(out, i => far.run(near[i]).low); }
  }),

  /** The workshop: a small lathe turns on a D, its belt slaps, and a file goes over wood now and then. Two bars long, so it can keep time with the music. */
  lathe: loop(6, HALF, 2, (sides, rate, roll) => {
    both(sides, (out, ear) => {
      const size = out.length, tone = new Float32Array(size);
      for (const [n, much] of [[1, 1], [2, .6], [3, .22], [4, .16], [6, .04]]) { const turns = Math.round(73.42 * n * 6), from = roll() * TURN; for (let i = 0; i < size; i++) tone[i] += much * .14 * Math.sin(TURN * turns * i / size + from); }
      for (let i = 0; i < size; i++) out[i] += tone[i] * (.75 + .25 * Math.sin(TURN * 40 * i / size + ear)) * (.8 + .2 * Math.sin(TURN * i / size));
      blow(out, rate, roll, 2, () => 294, () => .16); blow(out, rate, roll, .8, () => 760, () => .05);
      for (let i = 0; i < 32; i++) burst(out, rate, roll, { at: i * 6 / 32 + .002, low: 250, high: 1300, fade: .04, rise: .004, loud: i % 2 ? .07 : .12 });
      for (const at of [1.5, 1.875, 2.25, 4.5, 4.875]) burst(out, rate, roll, { at, low: 900, high: 2600, fade: .30, rise: .12, loud: .12 });
    });
  }),

  /** Redo: rollers carry parcels past, a scanner nods, a small arm turns. Two bars, in time and in key with the music. */
  belt: loop(6, HALF, 2, (sides, rate, roll) => {
    const beat = .75, size = sides[0].length;
    both(sides, (out, ear) => {
      blow(out, rate, roll, 2.5, () => 290, () => .16); blow(out, rate, roll, 1, () => 760, () => .04);
      for (let i = 0; i < 48; i++) ring(out, rate, [[430, .05, .05], [690, .03, .035], [1240, .015, .02]], i % 4 ? .5 : 1, i * 6 / 48);
      for (const [at, much, side] of [[0, 1, 0], [2.5, .7, 1], [4, .9, 0], [6.5, .6, 1]]) { const near = side === ear ? 1 : .45; ring(out, rate, [[138, .30, .10], [226, .2, .07], [402, .09, .04]], much * near, at * beat); burst(out, rate, roll, { at: at * beat, low: 200, high: 1200, fade: .04, rise: .002, loud: .14 * much * near }); }
      for (const [at, from, to, long, side] of [[1, 57, 62, .5, 0], [3, 62, 57, .5, 0], [5, 62, 69, .75, 1], [7, 69, 62, .5, 1]]) {      // small motors glide from note to note
        const start = Math.round(at * beat * rate), n = Math.round(long * rate), near = side === ear ? 1 : .4;
        for (let i = 0, phase = 0; i < n; i++) { const t = i / n, glide = t * t * (3 - 2 * t); phase += TURN * hertz(mix(from, to, glide)) / rate; out[(start + i) % size] += .07 * near * Math.sin(Math.PI * t) ** .6 * (Math.sin(phase) + .35 * Math.sin(2 * phase) + .2 * Math.sin(3 * phase)); }
      }
    });
  }),

  // ---------------------------------------------------------------- now and then

  /** A gull, far out: three falling cries, the first one the longest. */
  gull: hit(2.2, HALF, .5, (out, rate, roll) => {
    const base = mix(820, 1050, roll()), cries = 2 + Math.floor(roll() * 3);
    for (let i = 0, at = 0; i < cries; i++) { const long = mix(.24, .42, roll()) * (i ? .8 : 1.15), hz = base * mix(.94, 1.08, roll()); whistle(out, rate, [[at, long * .3, hz * .78, hz * 1.18, .55], [at + long * .25, long, hz * 1.2, hz * .8, .8, 26, .012]], .5); at += long * mix(1.2, 1.7, roll()); }
    for (let i = 0; i < out.length; i++) out[i] *= 1 + .5 * Math.sin(TURN * 71 * i / rate);                   // a rough throat
  }, .01),

  /** Songbirds in the garden: a great tit with its two notes, a finch that ends with a flourish, a blackbird that takes its time. */
  bird: hit(2.4, HALF, .5, (out, rate, roll, number) => {
    const notes = [];
    if (number % 3 === 0) { const a = mix(3300, 3900, roll()), times = 3 + Math.floor(roll() * 3); for (let i = 0; i < times; i++) notes.push([i * .30, .10, a, a * .985, .8], [i * .30 + .13, .13, a * .76, a * .75, .7]); }
    else if (number % 3 === 1) { let at = 0; for (let i = 0; i < 9; i++) { notes.push([at, .055, mix(3900, 4300, roll()) * (1 - i * .04), 2700 * (1 - i * .025), .35 + .05 * i]); at += .14 - i * .007; } notes.push([at + .02, .09, 2400, 3400, .8], [at + .13, .14, 3300, 2300, .8]); }
    else { let at = 0; for (let i = 0; i < 5; i++) { const hz = 1500 * 1.75 ** roll(), long = mix(.12, .32, roll()); notes.push([at, long, hz, hz * mix(.74, 1.32, roll()), .8, roll() < .3 ? 24 : 0, .02]); at += long + mix(.03, .12, roll()); } }
    whistle(out, rate, notes, .03);
  }, .004),

  /** An owl on a winter evening. */
  owl: hit(2.6, HALF, .5, (out, rate, roll) => { const hz = mix(330, 375, roll()); whistle(out, rate, [[0, .34, hz * .93, hz, .7], [.95, .12, hz, hz * .97, .4], [1.16, .95, hz * .97, hz * .92, .9, 6.5, .012]], .10); }, .01),

  /** Ice that settles somewhere under the snow. High tones travel through it faster than low ones, so it goes "piu". */
  crack: hit(1.6, HALF, .5, (out, rate, roll) => {
    const low = mix(160, 260, roll());
    for (const [at, much] of [[0, 1], [.21, .4], [.43, .18]]) { let phase = 0; const start = Math.round(at * rate); for (let i = 0; start + i < out.length; i++) { const t = i / rate; phase += TURN * (low + 2300 * Math.exp(-t / .045)) / rate; out[start + i] += much * Math.sin(phase) * Math.min(1, t / .003) * Math.exp(-t / .16); } }
  }, .001),
};
