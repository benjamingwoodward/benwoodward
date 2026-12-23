// The workbench for making sounds from numbers. Nothing here knows about the browser's audio system: arrays in, arrays out.
// Almost everything on the island is one of four things: something struck or plucked that rings (ring), a tone that slides (slide),
// noise through a filter that may move (Filter), or thousands of tiny cracks (cracks).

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
/** The same, spread evenly over octaves instead of hertz. */
const between = (roll, lo, hi) => lo * (hi / lo) ** roll();

/** As much noise as there is room for. */
export function hush({ length }, roll) { const noise = new Float32Array(length); for (let i = 0; i < length; i++) noise[i] = roll() * 2 - 1; return noise; }

/** One filter that gives low, band and high at the same time and may move while it runs. */
export class Filter {
  constructor(rate, hz, sharp = .7) { this.rate = rate; this.a = this.b = this.low = this.band = this.high = 0; this.tune(hz, sharp); }
  tune(hz, sharp = this.sharp) {
    const g = Math.tan(Math.PI * Math.min(hz, this.rate * .47) / this.rate);
    this.sharp = sharp; this.k = 1 / sharp; this.c = 1 / (1 + g * (g + this.k)); this.d = g * this.c; this.e = g * this.d;
  }
  run(x) {
    const v = x - this.b, band = this.c * this.a + this.d * v, low = this.b + this.d * this.a + this.e * v;
    this.a = 2 * band - this.a; this.b = 2 * low - this.b;
    this.low = low; this.band = band * this.k; this.high = x - this.band - low;
    return this;
  }
}

/** Runs step(i) twice over a loop: once to let the filters settle, once for real. So the end flows into the beginning without a click. */
export function endless(out, step) {
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < out.length; i++) out[i] = step(i);
  return out;
}

/** A slow random curve between about -1 and 1 that ends where it began. t runs from 0 to 1 over the loop, `waves` is how busy it is. */
export function wander(roll, waves) {
  const parts = Array.from({ length: 5 }, () => [Math.max(1, Math.round(waves * mix(.4, 1.6, roll()))), roll() * TURN, .5 + roll()]);
  return t => { let v = 0; for (const [n, from, much] of parts) v += Math.sin(TURN * n * t + from) * much; return v / 2.6; };
}

/** Something struck or plucked: tones that start together and fade at their own pace. tones: [hertz, loudness, seconds until 60 dB quieter]. */
export function ring(out, rate, tones, loud = 1, at = 0) {
  const from = Math.round(at * rate);
  for (const [hz, level, fade] of tones) {
    if (hz > rate * .46) continue;
    const keep = 10 ** (-3 / (fade * rate)), k = 2 * keep * Math.cos(TURN * hz / rate), q = keep * keep, end = Math.min(out.length, from + Math.ceil(fade * rate * 1.5));
    let a = 0, b = level * loud * keep * Math.sin(TURN * hz / rate);
    for (let i = from; i < end; i++) { out[i] += a; const c = k * b - q * a; a = b; b = c; }
  }
  return out;
}

/** The overtones of a string. pick: where it is plucked (0..1 of its length). dull: hertz above which it gets quiet. long: seconds its lowest tone rings.
 *  damp: how much faster high tones fade. stiff: steel is a little too sharp at the top. twin: strings swing in two directions, each with its own pitch. */
export function string(hz, { pick = .2, dull = 2000, long = 4, damp = .02, stiff = 0, twin = 0, count = 40 }) {
  const tones = [];
  for (let n = 1; n <= count && n * hz < 9500; n++) {
    const f = hz * n * Math.sqrt(1 + stiff * n * n), loud = Math.abs(Math.sin(Math.PI * n * pick)) / n / (1 + (f / dull) ** 2), fade = long / (1 + damp * (n * n - 1));
    tones.push([f, loud, fade]);
    if (twin) tones.push([f * (1 + twin), loud * .4, fade * 1.15]);
  }
  return tones;
}

/** A tone that slides from one pitch to another: drops, thumps, bubbles. glide: how fast it gets there. In loops the tail runs on at the beginning. */
export function slide(out, rate, { at = 0, from, to, glide = .02, fade = .2, rise = .002, loud = 1, loop = false }) {
  const start = Math.round(at * rate), n = Math.min(Math.ceil(fade * rate * 1.4), loop ? out.length : out.length - start), pull = Math.exp(-1 / (glide * rate)), keep = 10 ** (-3 / (fade * rate)), up = rise * rate;
  let phase = 0, bend = from - to, level = loud;
  for (let i = 0; i < n; i++) {
    out[(start + i) % out.length] += Math.sin(phase) * level * (i < up ? i / up : 1);
    phase += TURN * (to + bend) / rate; bend *= pull; level *= keep;
  }
  return out;
}

/** A short burst of noise between two pitches: a fingertip, felt, a click. */
export function burst(out, rate, roll, { at = 0, low = 200, high = 4000, fade = .02, rise = .0005, loud = 1 }) {
  const a = new Filter(rate, low), b = new Filter(rate, high), start = Math.round(at * rate), n = Math.min(Math.ceil(fade * rate * 1.4), out.length - start), keep = 10 ** (-3 / (fade * rate)), up = rise * rate;
  for (let i = 0, level = loud; i < n; i++, level *= keep) out[start + i] += b.run(a.run(roll() * 2 - 1).high).low * level * (i < up ? i / up : 1);
  return out;
}

/** Thousands of tiny cracks scattered over a loop: gravel, snow crystals, burning wood.
 *  each: [per second, hertz from, to, seconds of fading from, to, loudness, how rare the loud ones are]. shape(t) can make them come in clumps. */
export function cracks(out, rate, roll, each, shape = () => 1) {
  const [often, hzLow, hzHigh, fadeLow, fadeHigh, loud, rare] = each, size = out.length;
  for (let left = Math.round(often * size / rate); left > 0; left--) {
    const start = Math.floor(roll() * size), hz = between(roll, hzLow, hzHigh), fade = between(roll, fadeLow, fadeHigh), level = loud * roll() ** rare * shape(start / size) * (roll() < .5 ? -1 : 1);
    const keep = 10 ** (-3 / (fade * rate)), k = 2 * keep * Math.cos(TURN * hz / rate), q = keep * keep, n = Math.min(Math.ceil(fade * rate * 1.3), size);
    let a = 0, b = level * keep * Math.sin(TURN * hz / rate);
    for (let i = 0, j = start; i < n; i++) { out[j] += a; if (++j === size) j = 0; const c = k * b - q * a; a = b; b = c; }
  }
  return out;
}

/** Many players on one note, as an endless loop in stereo. Every player drifts a little in pitch and loudness, which is what makes a group sound warm.
 *  level(n, hz) is the loudness of overtone n. shake: vibrato in cents. spread: how far apart they are tuned, in cents. */
export function players([left, right], rate, roll, hz, { count = 6, spread = 7, shake = 9, width = .8, level }) {
  const size = left.length, seconds = size / rate, wave = new Float32Array(4097), step = 32, cents = 1200 / Math.LN2;
  for (let n = 1; n * hz < Math.min(rate * .42, 7000); n++) { const loud = level(n, n * hz), from = roll() * TURN; if (loud > 1e-4) for (let i = 0; i <= 4096; i++) wave[i] += Math.sin(TURN * n * i / 4096 + from) * loud; }
  for (let p = 0; p < count; p++) {
    const place = count > 1 ? p / (count - 1) * 2 - 1 : 0, turns = Math.round(hz * 2 ** (place * spread / 1200) * seconds);                       // whole turns per loop, so that it closes
    const fast = Math.round(seconds * mix(4.6, 6, roll())), slow = 1 + Math.floor(roll() * 3), a = roll() * TURN, b = roll() * TURN, c = roll() * TURN, pan = clamp((roll() * 2 - 1 + place) * .6 * width, -1, 1), l = Math.sqrt((1 - pan) / 2), r = Math.sqrt((1 + pan) / 2);
    let phase = roll() * 4096;
    for (let i = 0; i < size; i += step) {
      const t = i / size * TURN, bend = Math.cos(fast * t + a) * shake * (.7 + .3 * Math.sin(slow * t + c)) + Math.cos(slow * t + b) * spread * .4, loud = (1 + .22 * Math.sin(slow * t + c) + .06 * Math.sin(fast * t + b)) / Math.sqrt(count);
      const move = turns * 4096 / size * (1 + bend / cents);
      for (let j = i; j < i + step && j < size; j++) { const k = phase | 0, v = (wave[k] + (wave[k + 1] - wave[k]) * (phase - k)) * loud; left[j] += v * l; right[j] += v * r; phase += move; if (phase >= 4096) phase -= 4096; }
    }
  }
}

/** A whistle with a shape: birds and gulls. notes: [start, seconds, hertz from, to, loudness, trill per second, trill depth]. rough adds overtones. */
export function whistle(out, rate, notes, rough = .06) {
  for (const [at, seconds, from, to, loud, trill = 0, depth = 0] of notes) {
    const start = Math.round(at * rate), n = Math.min(Math.round(seconds * rate), out.length - start);
    for (let i = 0, phase = 0; i < n; i++) {
      const t = i / n, hz = from * (to / from) ** t * (1 + depth * Math.sin(TURN * trill * i / rate)), swell = Math.min(t * 6, 1, (1 - t) * 3) ;
      phase += TURN * hz / rate;
      out[start + i] += loud * swell * swell * (Math.sin(phase) + rough * Math.sin(phase * 2) + rough * .7 * Math.sin(phase * 3));
    }
  }
  return out;
}

/** Fade the very beginning in and the very end out, so that nothing clicks. */
export function edges(out, rate, rise = .002, fall = .05) {
  const a = Math.ceil(rise * rate), b = Math.min(Math.ceil(fall * rate), out.length);
  for (let i = 0; i < a; i++) out[i] *= .5 - .5 * Math.cos(Math.PI * i / a);
  for (let i = 0; i < b; i++) out[out.length - 1 - i] *= i / b;
  return out;
}

/** Bring one or more channels to the same loudness, by their highest point or by their average. */
export function level(channels, to, average = false) {
  let most = 0, sum = 0, n = 0;
  for (const c of channels) for (const v of c) { most = Math.max(most, Math.abs(v)); sum += v * v; n++; }
  const k = to / ((average ? Math.sqrt(sum / n) : most) || 1);
  for (const c of channels) for (let i = 0; i < c.length; i++) c[i] *= k;
  return channels;
}

// ---------------------------------------------------------------- recordings

/** Samples per second. Dull sounds need only half of them, or a third. */
export const FULL = 48000, HALF = 24000, THIRD = 16000;
const SILENT = .0007;                                  // compared to the loudest point
/** Empty channels. Their length is a round number, so that the slow curves in a loop close. */
export const space = (seconds, rate, channels = 1) => Array.from({ length: channels }, () => new Float32Array(Math.round(seconds * rate / 32) * 32));

/** A recipe for something that sounds once. fill(out, rate, roll, value) writes into one channel, or into a list if there are several. */
export const hit = (seconds, rate, loud, fill, rise = .0004, channels = 1) => (roll, value) => {
  let out = space(seconds, rate, channels);
  fill(channels === 1 ? out[0] : out, rate, roll, value);
  let most = 0; for (const channel of out) for (const v of channel) most = Math.max(most, Math.abs(v));
  const end = Math.max(...out.map(channel => channel.findLastIndex(v => Math.abs(v) > most * SILENT))) + 1;                     // what nobody hears only takes up memory
  out = out.map(channel => edges(channel.slice(0, end), rate, rise, Math.min(.05, end / rate / 4)));
  return { rate, loop: false, channels: level(out, loud) };
};
/** A recipe for something that goes on forever. fill gets a list with one array per channel. */
export const loop = (seconds, rate, channels, fill, loud = .1) => (roll, value) => {
  const out = space(seconds, rate, channels);
  fill(out, rate, roll, value);
  return { rate, loop: true, channels: level(out, loud, true) };
};
