// The car while it drives: a big, lazy six-cylinder petrol engine, and tires on everything the island is made of.
import { Filter, endless, hush, mix, wander } from './numbers.js';
import { HALF, QUARTER, THIRD, endlessly, loop, space } from './recording.js';
import { blow, cracks, slide } from './tools.js';

/** Engine recordings by the number of firings per second. */
export const FIRES = [36.71, 61.74, 110, 185];
/** Cobbles recorded at these speeds, in m/s. */
export const PACES = [2.5, 5, 9];

/** The weight under everything that rolls. */
function rumble(out, rate, roll, hz, loud) {
  const f = new Filter(rate, hz, .8), g = new Filter(rate, 28), noise = hush(out, roll);
  const deep = endless(new Float32Array(out.length), i => g.run(f.run(noise[i]).low).high);
  for (let i = 0; i < out.length; i++) out[i] += deep[i] * loud;
}
/** A push that comes at once and lets go slowly, with a little air in it. It goes on at the beginning if it does not fit at the end. */
function shove(push, roll, start, long, loud, air) {
  for (let i = 0; i < long * 5; i++) {
    push[(start + i + push.length) % push.length] += loud * (Math.exp(-i / long) - Math.exp(-4 * i / long)) * (1 + air * (roll() * 2 - 1));
  }
}
/** What a body with these tones [hertz, sharpness, loudness] makes of the pushes. */
function body(out, rate, push, tones) {
  const filters = tones.map(([hz, sharp, loud]) => [new Filter(rate, hz, sharp), loud]), floor = new Filter(rate, 26);
  return endless(out, i => {
    const x = floor.run(push[i]).high;
    let v = 0;
    for (const [f, loud] of filters) v += f.run(x).band * loud;
    return v;
  });
}
/** Hear the contact patch through the wheel arch. Bake the roll-off into
 * each side once, warming up the filter across the seam of the loop. */
const tire = (rate, fill, seconds = 5) => loop(seconds, rate, 2, (sides, rate, roll) => {
  for (const out of sides) {
    fill(out, rate, roll);
    const arch = new Filter(rate, 1300);
    for (let i = 0; i < out.length; i++) arch.run(out[i]);
    for (let i = 0; i < out.length; i++) out[i] = arch.run(out[i]).low;
  }
});

export const wheels = {
  /** Every firing pushes on the exhaust pipe, and the pipe answers with its own low tones. No two cylinders are quite alike, that is the purr. */
  motor: (roll, number) => {
    const fires = FIRES[number], rate = HALF, count = Math.round(2.8 * fires / 6) * 6, [out] = space(count / fires, rate), push = new Float32Array(out.length);
    const cylinder = Array.from({ length: 6 }, (_, i) => 1 + (i % 2 ? .05 : -.05) + (roll() - .5) * .14), long = rate * Math.min(.0028, .22 / fires);
    for (let k = 0; k < count; k++) {
      const at = (k + (roll() - .5) * .035) / count;
      shove(push, roll, Math.round(at * out.length), long, cylinder[k % 6] * mix(.93, 1.07, roll()), .5);
    }
    body(out, rate, push, [[58, 1.6, 1], [116, 2.4, .75], [205, 2.4, .5], [360, 2, .34], [640, 1.8, .20], [1150, 1.5, .09]]);
    return endlessly(rate, [out]);
  },

  /** Cobbles: a tire that falls from stone to stone, and a whole car that rattles along. Recorded at three speeds, because the stones keep their size. */
  cobble: (roll, number, light) => {
    const speed = PACES[number], stones = Math.round(4.4 * speed / .155), rate = HALF, sides = space(stones * .155 / speed, rate, 2);
    for (const out of sides) {
      const push = new Float32Array(out.length);
      for (const [axle, much] of [[0, 1], [.62, .7]]) for (let k = 0; k < stones; k++) {
        shove(push, roll, Math.round((k + axle + (roll() - .5) * .24) / stones * out.length), rate * .0016, much * mix(.5, 1.1, roll()), .6);
      }
      body(out, rate, push, [[74, 2.2, .8], [138, 2.6, .8], [255, 2.6, .55], [470, 2.2, .40], [900, 1.6, .22], [1700, 1.4, .08]]);
    }
    return endlessly(rate, sides, light);
  },

  /** Packed snow compresses under the tread. A brittle patch gives way now and then. */
  snow: tire(HALF, (out, rate, roll) => {
    const lumps = wander(roll, 23);
    cracks(out, rate, roll, [650, 380, 1450, .004, .012, .13, 2.5], t => .25 + Math.max(0, lumps(t)));
    cracks(out, rate, roll, [220, 185, 620, .009, .027, .26, 2.5], t => Math.max(0, lumps(t)) ** 1.5);
    for (let i = 0; i < 9; i++) {
      const hz = 510 * 1.9 ** roll();
      slide(out, rate, {
        at: roll() * 5, from: hz, to: hz * mix(1.03, 1.16, roll()), glide: .03, fade: mix(.03, .09, roll()), rise: .008, loud: mix(.02, .06, roll()), loop: true,
      });
    }
    blow(out, rate, roll, .9, () => 305, t => .14 + .05 * lumps(t));
    rumble(out, rate, roll, 135, .52);
  }),

  /** A dirt road: little stones, some of them jump. */
  dirt: tire(HALF, (out, rate, roll) => {
    const patches = wander(roll, 22);
    cracks(out, rate, roll, [900, 700, 3000, .002, .007, .34, 3], t => .6 + .5 * patches(t));
    cracks(out, rate, roll, [60, 380, 1500, .006, .018, .8, 2.5]);
    blow(out, rate, roll, .9, () => 340, t => .16 + .064 * patches(t));
    rumble(out, rate, roll, 120, .55);
  }),

  /** Asphalt: the coarse tread hums, softly. */
  asphalt: tire(THIRD, (out, rate, roll) => {
    const slow = wander(roll, 7);
    blow(out, rate, roll, 3, () => 185, t => .34 + .07 * slow(t));
    blow(out, rate, roll, 1.6, () => 340, () => .13);
    blow(out, rate, roll, .8, () => 690, t => .034 + .012 * slow(t));
    rumble(out, rate, roll, 95, .4);
  }),

  /** Grass brushes along the sills. */
  grass: tire(HALF, (out, rate, roll) => {
    const tufts = wander(roll, 34), thick = t => Math.max(.1, .5 + .8 * tufts(t));
    blow(out, rate, roll, .7, () => 1700, t => .15 * thick(t));
    cracks(out, rate, roll, [260, 700, 2800, .003, .010, .22, 2.5], thick);
    rumble(out, rate, roll, 110, .6);
  }),

  /** Sand only sighs. */
  sand: tire(HALF, (out, rate, roll) => {
    const slow = wander(roll, 12);
    blow(out, rate, roll, .7, () => 820, t => .20 + .07 * slow(t));
    blow(out, rate, roll, 1, () => 330, () => .16);
    rumble(out, rate, roll, 100, .4);
  }),

  /** Ice: hardly anything, a thin hiss over deep water. */
  ice: tire(HALF, (out, rate, roll) => {
    const slow = wander(roll, 9);
    blow(out, rate, roll, .8, () => 1500, t => .07 + .028 * slow(t));
    cracks(out, rate, roll, [120, 900, 3000, .002, .006, .16, 3]);
    blow(out, rate, roll, 4, () => 210, t => .30 + .09 * slow(t));
    rumble(out, rate, roll, 80, .35);
  }),

  /** Wading: water that is pushed aside, and the bubbles behind it. */
  water: tire(HALF, (out, rate, roll) => {
    const waves = wander(roll, 16);
    blow(out, rate, roll, .7, () => 700, t => .20 * Math.max(.2, 1 + .6 * waves(t)));
    for (let i = 0; i < 380; i++) {
      const hz = 260 * 5.5 ** roll();
      slide(out, rate, {
        at: roll() * 5, from: hz, to: hz * mix(1.1, 1.7, roll()), glide: .03, fade: mix(.02, .07, roll()) * (900 / hz) ** .3, rise: .003, loud: .18 * roll() ** 2, loop: true,
      });
    }
    rumble(out, rate, roll, 140, .25);
  }),

  /** The hollow space under the planks of a bridge. */
  deck: tire(QUARTER, (out, rate, roll) => {
    blow(out, rate, roll, 3.5, () => 118, () => .5);
    blow(out, rate, roll, 3, () => 235, () => .22);
    blow(out, rate, roll, 1.5, () => 520, () => .05);
  }, 4),

  /** Tires that go sideways over something loose. */
  scrape: tire(HALF, (out, rate, roll) => {
    const slow = wander(roll, 24);
    blow(out, rate, roll, .8, () => 800, t => .22 + .088 * slow(t));
    cracks(out, rate, roll, [900, 500, 2400, .003, .010, .25, 2.5], t => 1 + .5 * slow(t));
  }, 4),
};
