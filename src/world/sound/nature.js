// The island itself: water, wind, leaves, birds, ice. Quiet things that are only noticed when they are missing,
// and what answers when somebody touches a tree or the water.
import { TURN, clamp, mix, wander } from './numbers.js';
import { HALF, QUARTER, THIRD, both, hit, loop } from './recording.js';
import { blow, burst, cracks, slide, whistle } from './tools.js';

/** Bubbles: each one closes, and its note jumps up a little. That is all that running water is. */
function bubbles(out, rate, roll, often, low, high, loud) {
  const seconds = out.length / rate;
  for (let i = Math.round(often * seconds); i > 0; i--) {
    const hz = low * (high / low) ** (roll() ** 1.3);
    slide(out, rate, {
      at: roll() * seconds, from: hz, to: hz * mix(1.06, 1.55, roll()), glide: mix(.015, .05, roll()),
      fade: mix(.025, .09, roll()) * (900 / hz) ** .4, rise: .003, loud: loud * roll() ** 2.2, loop: true,
    });
  }
}

/** The notes of a songbird, see whistle. */
const songs = [
  /** A great tit has two of them. */
  function tit(roll) {
    const notes = [], high = mix(3300, 3900, roll()), times = 3 + Math.floor(roll() * 3);
    for (let i = 0; i < times; i++) notes.push([i * .30, .10, high, high * .985, .8], [i * .30 + .13, .13, high * .76, high * .75, .7]);
    return notes;
  },
  /** A finch ends with a flourish. */
  function finch(roll) {
    const notes = [];
    let at = 0;
    for (let i = 0; i < 9; i++) {
      notes.push([at, .055, mix(3900, 4300, roll()) * (1 - i * .04), 2700 * (1 - i * .025), .35 + .05 * i]);
      at += .14 - i * .007;
    }
    return [...notes, [at + .02, .09, 2400, 3400, .8], [at + .13, .14, 3300, 2300, .8]];
  },
  /** A blackbird takes its time. */
  function blackbird(roll) {
    const notes = [];
    for (let i = 0, at = 0; i < 5; i++) {
      const hz = 1500 * 1.75 ** roll(), long = mix(.12, .32, roll());
      notes.push([at, long, hz, hz * mix(.74, 1.32, roll()), .8, roll() < .3 ? 24 : 0, .02]);
      at += long + mix(.03, .12, roll());
    }
    return notes;
  },
];

export const nature = {
  /** Three waves in twelve seconds. Each one gathers, falls, and runs back through the pebbles. */
  sea: loop(12, THIRD, 2, (sides, rate, roll) => {
    const waves = [[.10, 1], [.43, .7], [.74, .85]].map(([at, much]) => ({ at: at + (roll() - .5) * .05, much }));
    const sum = (t, shape) => waves.reduce((v, { at, much }) => v + much * shape((((t - at) % 1 + 1) % 1) * 12), 0);
    const fall = t => sum(t, s => s < .9 ? (s / .9) ** 2 : Math.exp(-(s - .9) / 1.1));
    const run = t => sum(t, s => s > 1.2 ? (1 - Math.exp(-(s - 1.2) * 2)) * Math.exp(-(s - 1.2) / 1.4) : 0);
    both(sides, (out, ear) => {
      const lag = ear * .004;
      blow(out, rate, roll, .6, t => 260 + 620 * fall(t + lag), t => .10 + .55 * fall(t + lag));
      blow(out, rate, roll, .6, t => 2100 - 500 * run(t), t => .015 + .13 * run(t + lag));
      cracks(out, rate, roll, [700, 700, 2600, .002, .008, .10, 2.5], t => run(t));
      blow(out, rate, roll, .7, () => 90, t => .25 + .3 * fall(t), 'low');
    });
  }, true),

  /** Wind: slow gusts over a steady stream, and a tone in it that rises with the force. */
  wind: loop(16, QUARTER, 2, (sides, rate, roll) => {
    const gust = wander(roll, 2.5), small = wander(roll, 7);
    both(sides, out => {
      const own = wander(roll, 5), force = t => clamp(.55 + .26 * gust(t) + .10 * small(t) + .06 * own(t), .22, 1);
      blow(out, rate, roll, 1.1, t => 210 + 260 * force(t), t => .6 * force(t) ** 1.4);
      blow(out, rate, roll, 6, t => 400 + 190 * force(t) + 30 * own(t), t => .15 * force(t) ** 2.2);
      blow(out, rate, roll, .6, () => 1300, t => .05 * force(t) ** 1.8);
      blow(out, rate, roll, .7, () => 105, t => .4 * force(t), 'low');
    });
  }, true),

  /** Leaves and needles in moving air. */
  leaves: loop(11, THIRD, 2, (sides, rate, roll) => {
    const gust = wander(roll, 3);
    both(sides, out => {
      const own = wander(roll, 10), force = t => clamp(.5 + .26 * gust(t) + .14 * own(t), .15, 1);
      blow(out, rate, roll, .7, t => 850 + 700 * force(t), t => .2 * force(t) ** 1.6);
      cracks(out, rate, roll, [700, 700, 2300, .003, .009, .20, 2.4], force);
    });
  }, true),

  /** A tree is shaken once: its leaves swish to and fro a few times, and come to rest. */
  rustle: hit(.8, HALF, .5, (out, rate, roll) => {
    const shakes = [0, .12, .23, .36, .51].map((at, i) => [at * mix(.88, 1.12, roll()), .64 ** i * mix(.8, 1.2, roll())]);                // seconds, how strong
    const swish = x => x > 0 ? x * Math.exp(1 - x) : 0, force = t => shakes.reduce((sum, [at, much]) => sum + much * swish((t * .8 - at) / .035), 0);
    blow(out, rate, roll, .8, t => 1000 + 700 * force(t), t => .14 * force(t));
    cracks(out, rate, roll, [2600, 900, 3600, .002, .009, .5, 2], force);
  }, .006),
  /** Something small falls into the water. The hole it makes closes with a deep note that rises, and the drops it threw up fall back. */
  plop: hit(.9, HALF, .5, (out, rate, roll) => {
    burst(out, rate, roll, { low: 500, high: 2400, fade: .20, rise: .004, loud: 1.6 });
    slide(out, rate, { at: .02, from: 150, to: 330, glide: .05, fade: .28, rise: .012 });
    for (let i = 0; i < 26; i++) {
      const hz = 420 * 3.4 ** roll(), late = roll() ** 1.7;
      slide(out, rate, { at: mix(.03, .66, late), from: hz, to: hz * mix(1.2, 1.7, roll()), glide: .016, fade: mix(.04, .10, roll()), rise: .003, loud: .32 * roll() ** 1.4 * (1 - .5 * late) });
    }
  }),

  /** The river under the bridge: broad and slow. */
  river: loop(8, QUARTER, 2, (sides, rate, roll) => {
    both(sides, out => {
      const slow = wander(roll, 9);
      blow(out, rate, roll, .7, t => 420 + 90 * slow(t), t => .34 + .07 * slow(t));
      blow(out, rate, roll, .8, () => 130, () => .4, 'low');
      bubbles(out, rate, roll, 34, 190, 800, .34);
    });
  }),

  /** A brook between stones, and the spring at Pureflow. */
  brook: loop(8, HALF, 2, (sides, rate, roll) => {
    both(sides, out => {
      const slow = wander(roll, 14);
      bubbles(out, rate, roll, 85, 380, 2300, .42);
      bubbles(out, rate, roll, 14, 250, 620, .5);
      blow(out, rate, roll, .6, t => 1150 + 260 * slow(t), t => .055 + .02 * slow(t));
    });
  }),

  // ---------------------------------------------------------------- now and then

  /** A gull, far out: a few falling cries, the first one the longest. */
  gull: hit(2.2, HALF, .5, (out, rate, roll) => {
    const base = mix(820, 1050, roll()), cries = 2 + Math.floor(roll() * 3);
    for (let i = 0, at = 0; i < cries; i++) {
      const long = mix(.24, .42, roll()) * (i ? .8 : 1.15), hz = base * mix(.94, 1.08, roll());
      whistle(out, rate, [[at, long * .3, hz * .78, hz * 1.18, .55], [at + long * .25, long, hz * 1.2, hz * .8, .8, 26, .012]], .5);
      at += long * mix(1.2, 1.7, roll());
    }
    for (let i = 0; i < out.length; i++) out[i] *= 1 + .5 * Math.sin(TURN * 71 * i / rate);                   // a rough throat
  }, .01),

  /** Songbirds in the garden. */
  bird: hit(2.4, HALF, .5, (out, rate, roll, number) => { whistle(out, rate, songs[number % 3](roll), .03); }, .004),

  /** An owl on a winter evening. */
  owl: hit(2.6, HALF, .5, (out, rate, roll) => {
    const hz = mix(330, 375, roll());
    whistle(out, rate, [[0, .34, hz * .93, hz, .7], [.95, .12, hz, hz * .97, .4], [1.16, .95, hz * .97, hz * .92, .9, 6.5, .012]], .10);
  }, .01),

  /** Ice that settles somewhere under the snow. High tones travel through it faster than low ones, so it goes "piu". */
  crack: hit(1.6, HALF, .5, (out, rate, roll) => {
    const low = mix(160, 260, roll());
    for (const [at, much] of [[0, 1], [.21, .4], [.43, .18]]) {
      const start = Math.round(at * rate);
      for (let i = 0, phase = 0; start + i < out.length; i++) {
        const t = i / rate;
        phase += TURN * (low + 2300 * Math.exp(-t / .045)) / rate;
        out[start + i] += much * Math.sin(phase) * Math.min(1, t / .003) * Math.exp(-t / .16);
      }
    }
  }, .001),
};
