// The car: a big, lazy six-cylinder petrol engine, tires on everything the island is made of, and what happens when it bumps into something.
import { Filter, HALF, TURN, burst, clamp, cracks, endless, hit, hush, level, loop, mix, ring, slide, space, wander } from './tools.js';

/** Engine recordings by the number of firings per second. They are notes of the music: D, B, A and F sharp. */
export const FIRES = [36.71, 61.74, 110, 185];
/** Cobbles recorded at these speeds, in m/s. */
export const PACES = [2.5, 5, 9];

/** Noise through a filter, as an endless layer. shape(t) makes it swell, t running from 0 to 1 over the loop. */
const breeze = (out, rate, roll, hz, sharp, loud, shape = () => 1) => {
  const f = new Filter(rate, hz, sharp), noise = hush(out, roll), swell = Float32Array.from({ length: 1025 }, (_, i) => shape(i / 1024) * loud);
  endless(new Float32Array(out.length), i => f.run(noise[i]).band).forEach((v, i) => { const t = i / out.length * 1024, k = t | 0; out[i] += v * mix(swell[k], swell[k + 1], t - k); });
};
/** The weight under everything that rolls. */
const rumble = (out, rate, roll, hz, loud) => {
  const f = new Filter(rate, hz, .8), g = new Filter(rate, 28), noise = hush(out, roll);
  endless(new Float32Array(out.length), i => g.run(f.run(noise[i]).low).high).forEach((v, i) => { out[i] += v * loud; });
};
/** A push that comes at once and lets go slowly, with a little air in it. It goes on at the beginning if it does not fit at the end. */
const shove = (push, roll, start, long, loud, air) => {
  for (let i = 0; i < long * 5; i++) push[(start + i + push.length) % push.length] += loud * (Math.exp(-i / long) - Math.exp(-4 * i / long)) * (1 + air * (roll() * 2 - 1));
};
/** What a body with these tones [hertz, sharpness, loudness] makes of the pushes. */
const body = (out, rate, push, tones) => {
  const filters = tones.map(([hz, sharp, loud]) => [new Filter(rate, hz, sharp), loud]), floor = new Filter(rate, 26);
  return endless(out, i => { const x = floor.run(push[i]).high; let v = 0; for (const [f, loud] of filters) v += f.run(x).band * loud; return v; });
};

/** A knock with a body: tones of the thing that was hit, and the noise of the touch. */
const knock = (tones, [low, high, fade, loud], thud, heavy = .8) => (out, rate, roll) => {
  const k = mix(.92, 1.09, roll());
  ring(out, rate, tones.map(([hz, much, seconds]) => [hz * k * mix(.985, 1.015, roll()), much * mix(.7, 1.2, roll()), seconds]));
  burst(out, rate, roll, { low, high, fade, rise: .001, loud });
  if (thud) slide(out, rate, { from: thud * 1.9, to: thud, glide: .018, fade: .2, rise: .003, loud: heavy });
};

export const wheels = {
  /** Every firing pushes on the exhaust pipe, and the pipe answers with its own low tones. No two cylinders are quite alike, that is the purr. */
  motor: (roll, number) => {
    const fires = FIRES[number], rate = HALF, count = Math.round(2.8 * fires / 6) * 6, [out] = space(count / fires, rate), push = new Float32Array(out.length), cylinder = Array.from({ length: 6 }, (_, i) => 1 + (i % 2 ? .05 : -.05) + (roll() - .5) * .14);
    for (let k = 0; k < count; k++) shove(push, roll, Math.round((k + (roll() - .5) * .035) / count * out.length), rate * Math.min(.0028, .22 / fires), cylinder[k % 6] * mix(.93, 1.07, roll()), .5);
    body(out, rate, push, [[58, 1.6, 1], [116, 2.4, .75], [205, 2.4, .5], [360, 2, .34], [640, 1.8, .20], [1150, 1.5, .09]]);
    return { rate, loop: true, channels: level([out], .1, true) };
  },

  // ---------------------------------------------------------------- tires

  /** Cold, dry snow: crystals break by the thousand, now and then a lump gives way, and the tread squeaks. */
  snow: loop(5, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) {
      const lumps = wander(roll, 46);
      cracks(out, rate, roll, [2300, 500, 2600, .002, .008, .30, 2.5], t => .35 + Math.max(0, lumps(t)));
      cracks(out, rate, roll, [420, 260, 900, .006, .020, .55, 2.5], t => Math.max(0, lumps(t)) ** 1.5);
      for (let i = 0; i < 34; i++) { const hz = 620 * 2.8 ** roll(); slide(out, rate, { at: roll() * 5, from: hz, to: hz * mix(1.03, 1.16, roll()), glide: .03, fade: mix(.03, .09, roll()), rise: .008, loud: mix(.06, .20, roll()), loop: true }); }
      breeze(out, rate, roll, 520, .8, .10);
      rumble(out, rate, roll, 130, .30);
    }
  }),

  /** A dirt road: little stones, some of them jump. */
  dirt: loop(5, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) {
      const patches = wander(roll, 22);
      cracks(out, rate, roll, [900, 700, 3000, .002, .007, .34, 3], t => .6 + .5 * patches(t));
      cracks(out, rate, roll, [60, 380, 1500, .006, .018, .8, 2.5]);
      breeze(out, rate, roll, 340, .9, .16, t => 1 + .4 * patches(t));
      rumble(out, rate, roll, 120, .55);
    }
  }),

  /** Asphalt: the coarse tread hums, softly. */
  asphalt: loop(5, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) { const slow = wander(roll, 7); breeze(out, rate, roll, 185, 3, .34, t => 1 + .2 * slow(t)); breeze(out, rate, roll, 380, 1.6, .16); breeze(out, rate, roll, 950, .8, .06, t => 1 + .3 * slow(t)); rumble(out, rate, roll, 95, .4); }
  }),

  /** Cobbles: a tire that falls from stone to stone, and a whole car that rattles along. Recorded at three speeds, because the stones keep their size. */
  cobble: (roll, number) => {
    const speed = PACES[number], stones = Math.round(4.4 * speed / .155), rate = HALF, sides = space(stones * .155 / speed, rate, 2);
    for (const out of sides) {
      const push = new Float32Array(out.length);
      for (const [axle, much] of [[0, 1], [.62, .7]]) for (let k = 0; k < stones; k++) shove(push, roll, Math.round((k + axle + (roll() - .5) * .24) / stones * out.length), rate * .0016, much * mix(.5, 1.1, roll()), .6);
      body(out, rate, push, [[74, 2.2, .8], [138, 2.6, .8], [255, 2.6, .55], [470, 2.2, .40], [900, 1.6, .22], [1700, 1.4, .08]]);
    }
    return { rate, loop: true, channels: level(sides, .1, true) };
  },

  /** Grass brushes along the sills. */
  grass: loop(5, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) { const tufts = wander(roll, 34); breeze(out, rate, roll, 1700, .7, .15, t => Math.max(.1, .5 + .8 * tufts(t))); cracks(out, rate, roll, [260, 700, 2800, .003, .010, .22, 2.5], t => Math.max(.1, .5 + .8 * tufts(t))); rumble(out, rate, roll, 110, .6); }
  }),

  /** Sand only sighs. */
  sand: loop(5, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) { const slow = wander(roll, 12); breeze(out, rate, roll, 820, .7, .20, t => 1 + .35 * slow(t)); breeze(out, rate, roll, 330, 1, .16); rumble(out, rate, roll, 100, .4); }
  }),

  /** Ice: hardly anything, a thin hiss over deep water. */
  ice: loop(5, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) { const slow = wander(roll, 9); breeze(out, rate, roll, 1500, .8, .07, t => 1 + .4 * slow(t)); cracks(out, rate, roll, [120, 900, 3000, .002, .006, .16, 3]); breeze(out, rate, roll, 210, 4, .30, t => 1 + .3 * slow(t)); rumble(out, rate, roll, 80, .35); }
  }),

  /** Wading: water that is pushed aside, and the bubbles behind it. */
  water: loop(5, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) {
      const waves = wander(roll, 16);
      breeze(out, rate, roll, 700, .7, .20, t => Math.max(.2, 1 + .6 * waves(t)));
      for (let i = 0; i < 380; i++) { const hz = 260 * 5.5 ** roll(); slide(out, rate, { at: roll() * 5, from: hz, to: hz * mix(1.1, 1.7, roll()), glide: .03, fade: mix(.02, .07, roll()) * (900 / hz) ** .3, rise: .003, loud: .18 * roll() ** 2, loop: true }); }
      rumble(out, rate, roll, 140, .25);
    }
  }),

  /** The hollow space under the planks of a bridge. */
  deck: loop(4, HALF, 2, (sides, rate, roll) => { for (const out of sides) { breeze(out, rate, roll, 118, 3.5, .5); breeze(out, rate, roll, 235, 3, .22); breeze(out, rate, roll, 520, 1.5, .05); } }),

  /** Tires that go sideways over something loose. */
  scrape: loop(4, HALF, 2, (sides, rate, roll) => {
    for (const out of sides) { const slow = wander(roll, 24); breeze(out, rate, roll, 800, .8, .22, t => 1 + .4 * slow(t)); cracks(out, rate, roll, [900, 500, 2400, .003, .010, .25, 2.5], t => 1 + .5 * slow(t)); }
  }),

  // ---------------------------------------------------------------- knocks

  plank: hit(.4, HALF, .5, knock([[132, 1, .13], [208, .7, .10], [347, .5, .07], [610, .25, .04], [1080, .1, .02]], [200, 1800, .015, .25])),
  /** The springs meet the rubber stops. */
  thump: hit(.5, HALF, .5, knock([[96, .5, .12], [310, .10, .05], [780, .03, .03]], [80, 500, .05, .3], 47)),
  wood: hit(.6, HALF, .5, knock([[164, 1, .16], [286, .75, .11], [452, .5, .08], [830, .3, .05], [1420, .12, .025]], [200, 2600, .02, .35], 62)),
  stone: hit(.5, HALF, .5, knock([[118, .6, .10], [540, .35, .05], [1240, .28, .035], [2150, .14, .02]], [500, 4200, .025, .45], 58, .4)),
  metal: hit(.9, HALF, .5, knock([[212, .8, .35], [347, .6, .5], [571, .45, .4], [903, .28, .3], [1490, .14, .18]], [400, 3500, .02, .3], 60)),
  /** Cardboard with something light in it. */
  parcel: hit(.4, HALF, .5, knock([[142, .8, .07], [236, .6, .05], [415, .3, .03]], [250, 1900, .035, .5])),
  cone: hit(.4, HALF, .5, knock([[208, .9, .09], [420, .5, .05], [690, .2, .03]], [300, 1500, .02, .3])),
  barrel: hit(.9, HALF, .5, knock([[98, 1, .30], [187, .7, .26], [291, .4, .2], [512, .16, .12]], [150, 1600, .02, .3])),
  /** Snow that takes the bump, and falls. */
  powder: hit(.9, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 110, to: 52, glide: .02, fade: .2, rise: .005, loud: .9 });
    const falling = new Float32Array(out.length); cracks(falling, rate, roll, [2600, 500, 2600, .003, .010, .5, 2.2], t => t < .02 ? t * 50 : Math.exp(-4.5 * t));
    for (let i = 0; i < out.length; i++) out[i] += falling[i];
    burst(out, rate, roll, { low: 200, high: 1400, fade: .22, rise: .008, loud: .4 });
  }),

  splash: hit(1.4, HALF, .5, (out, rate, roll) => {
    burst(out, rate, roll, { low: 180, high: 1500, fade: .5, rise: .03, loud: .8 }); burst(out, rate, roll, { at: .05, low: 900, high: 4500, fade: .7, rise: .05, loud: .35 });
    for (let i = 0; i < 60; i++) { const hz = 320 * 5 ** roll(), at = .06 + 1.1 * roll() ** 1.6; slide(out, rate, { at, from: hz, to: hz * mix(1.15, 1.8, roll()), glide: .025, fade: mix(.03, .08, roll()), rise: .003, loud: .16 * (1 - at / 1.4) ** 2.5 }); }
  }, .01),

  /** The springs push the car up: a short, round "hup". */
  hop: hit(.5, HALF, .5, (out, rate, roll) => { slide(out, rate, { from: 82, to: 156, glide: .07, fade: .32, rise: .02 }); slide(out, rate, { from: 164, to: 312, glide: .07, fade: .2, rise: .02, loud: .25 }); burst(out, rate, roll, { low: 300, high: 1500, fade: .12, rise: .015, loud: .12 }); }, .004),

  /** Two trumpets with a friendly third between them, F sharp and A: a short toot and a longer one. */
  horn: hit(.95, HALF, .5, (out, rate) => {
    for (const [at, seconds] of [[0, .13], [.22, .46]]) for (const hz of [369.99, 440]) {
      const start = Math.round(at * rate), n = Math.round((seconds + .09) * rate);
      for (let i = 0; i < n; i++) {
        const t = i / rate, swell = Math.min(1, t / .018) * clamp((seconds + .09 - t) / .09, 0, 1) ** 1.5, bend = hz * (1 - .012 * Math.exp(-t / .02)), bright = .55 + .45 * Math.min(1, t / .05);
        let v = 0;
        for (let k = 1; k <= 9; k++) v += Math.sin(TURN * bend * k * t + k) * bright ** (k - 1) / k ** .8 / (1 + (hz * k / 1300) ** 2.4);
        out[start + i] += v * swell;
      }
    }
  }, .002),
};
