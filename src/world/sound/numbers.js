// Numbers, dice and filters: what everything else is made with. Nothing here or in tools.js knows about the browser's audio system: arrays in, arrays out.

// Fixed intervals for the animation cues, including the telephone rings
// in Texas and the final paint wash. They run on the picture's clock.
export const STEP = .1875, BEAT = 4 * STEP, WAVE = 3 * BEAT;
export const TURN = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export const mix = (a, b, t) => a + (b - a) * t;
/** A note number (60 is the middle C) as hertz. */
export const hertz = note => 440 * 2 ** ((note - 69) / 12);

/** Random numbers from 0 to 1 that come out the same on every visit. */
export function dice(seed) {
  let s = Math.imul(seed + 1, 2654435761) | 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

/** As much noise as there is room for. */
export function hush({ length }, roll) {
  const noise = new Float32Array(length);
  for (let i = 0; i < length; i++) noise[i] = roll() * 2 - 1;
  return noise;
}

/** A slow random curve between about -1 and 1 that ends where it began. t runs from 0 to 1 over the loop, `waves` is how busy it is. */
export function wander(roll, waves) {
  const parts = Array.from({ length: 5 }, () => [Math.max(1, Math.round(waves * mix(.4, 1.6, roll()))), roll() * TURN, .5 + roll()]);
  return t => {
    let v = 0;
    for (const [n, from, much] of parts) v += Math.sin(TURN * n * t + from) * much;
    return v / 2.6;
  };
}

/** One filter that gives low, band and high at the same time and may move while it runs. */
export class Filter {
  constructor(rate, hz, sharp = .7) {
    this.rate = rate;
    this.a = this.b = this.low = this.band = this.high = 0;
    this.tune(hz, sharp);
  }
  tune(hz, sharp = this.sharp) {
    const g = Math.tan(Math.PI * Math.min(hz, this.rate * .47) / this.rate);
    this.sharp = sharp;
    this.k = 1 / sharp;
    this.c = 1 / (1 + g * (g + this.k));
    this.d = g * this.c;
    this.e = g * this.d;
  }
  run(x) {
    const v = x - this.b, band = this.c * this.a + this.d * v, low = this.b + this.d * this.a + this.e * v;
    this.a = 2 * band - this.a;
    this.b = 2 * low - this.b;
    this.low = low;
    this.band = band * this.k;
    this.high = x - this.band - low;
    return this;
  }
}

/** Runs step(i) twice over a loop: once to let the filters settle, once for real. So the end flows into the beginning without a click. */
export function endless(out, step) {
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < out.length; i++) out[i] = step(i);
  return out;
}
