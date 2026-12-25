// The workbench for making sounds from numbers. Almost everything on the island is one of four things: something struck or plucked that rings (ring),
// a tone that slides (slide), noise through a filter that moves (blow), or thousands of tiny cracks (cracks).
import { Filter, TURN, clamp, endless, hush, mix } from './numbers.js';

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

/**
 * The overtones of a string. pick: where it is plucked (0..1 of its length). dull: hertz above which it gets quiet. long: seconds its lowest tone rings.
 * damp: how much faster high tones fade. stiff: steel is a little too sharp at the top. twin: strings swing in two directions, each with its own pitch.
 */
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
  const start = Math.round(at * rate), n = Math.min(Math.ceil(fade * rate * 1.4), loop ? out.length : out.length - start);
  const pull = Math.exp(-1 / (glide * rate)), keep = 10 ** (-3 / (fade * rate)), up = rise * rate;
  let phase = 0, bend = from - to, level = loud;
  for (let i = 0; i < n; i++) {
    out[(start + i) % out.length] += Math.sin(phase) * level * (i < up ? i / up : 1);
    phase += TURN * (to + bend) / rate;
    bend *= pull;
    level *= keep;
  }
  return out;
}

/** A short burst of noise between two pitches: a fingertip, felt, a click. */
export function burst(out, rate, roll, { at = 0, low = 200, high = 4000, fade = .02, rise = .0005, loud = 1 }) {
  const a = new Filter(rate, low), b = new Filter(rate, high), start = Math.round(at * rate), n = Math.min(Math.ceil(fade * rate * 1.4), out.length - start);
  const keep = 10 ** (-3 / (fade * rate)), up = rise * rate;
  for (let i = 0, level = loud; i < n; i++, level *= keep) out[start + i] += b.run(a.run(roll() * 2 - 1).high).low * level * (i < up ? i / up : 1);
  return out;
}

/** Noise through a filter that moves, added to a loop: hz(t) and loud(t) follow it, t running from 0 to 1. part: which side of the filter. */
export function blow(out, rate, roll, sharp, hz, loud, part = 'band') {
  const f = new Filter(rate, 500, sharp), noise = hush(out, roll);
  let now = 0;
  const air = endless(new Float32Array(out.length), i => {
    if (i % 64 === 0) { const t = i / out.length; f.tune(hz(t)); now += (loud(t) - now) * .3; }
    return f.run(noise[i])[part] * now;
  });
  for (let i = 0; i < out.length; i++) out[i] += air[i];
}

/** Spread evenly over octaves instead of hertz. */
const between = (roll, lo, hi) => lo * (hi / lo) ** roll();
/**
 * Thousands of tiny cracks scattered over a loop: gravel, snow crystals, burning wood.
 * each: [per second, hertz from, to, seconds of fading from, to, loudness, how rare the loud ones are]. shape(t) can make them come in clumps.
 */
export function cracks(out, rate, roll, [often, hzLow, hzHigh, fadeLow, fadeHigh, loud, rare], shape = () => 1) {
  const size = out.length;
  for (let left = Math.round(often * size / rate); left > 0; left--) {
    const start = Math.floor(roll() * size), hz = between(roll, hzLow, hzHigh), fade = between(roll, fadeLow, fadeHigh);
    const level = loud * roll() ** rare * shape(start / size) * (roll() < .5 ? -1 : 1);
    const keep = 10 ** (-3 / (fade * rate)), k = 2 * keep * Math.cos(TURN * hz / rate), q = keep * keep, n = Math.min(Math.ceil(fade * rate * 1.3), size);
    let a = 0, b = level * keep * Math.sin(TURN * hz / rate);
    for (let i = 0, j = start; i < n; i++) { out[j] += a; if (++j === size) j = 0; const c = k * b - q * a; a = b; b = c; }
  }
  return out;
}

/**
 * Many players on one note, as an endless loop in stereo. Every player drifts a little in pitch and loudness, which is what makes a group sound warm.
 * level(n, hz) is the loudness of overtone n. shake: vibrato in cents. spread: how far apart they are tuned, in cents.
 */
export function players([left, right], rate, roll, hz, { count = 6, spread = 7, shake = 9, width = .8, level }) {
  const size = left.length, seconds = size / rate, wave = new Float32Array(4097), step = 32, cents = 1200 / Math.LN2;
  for (let n = 1; n * hz < Math.min(rate * .42, 7000); n++) {
    const loud = level(n, n * hz), from = roll() * TURN;
    if (loud > 1e-4) for (let i = 0; i <= 4096; i++) wave[i] += Math.sin(TURN * n * i / 4096 + from) * loud;
  }
  for (let p = 0; p < count; p++) {
    const place = p / (count - 1) * 2 - 1, turns = Math.round(hz * 2 ** (place * spread / 1200) * seconds);                       // whole turns per loop, so that it closes
    const fast = Math.round(seconds * mix(4.6, 6, roll())), slow = 1 + Math.floor(roll() * 3), a = roll() * TURN, b = roll() * TURN, c = roll() * TURN;
    const pan = clamp((roll() * 2 - 1 + place) * .6 * width, -1, 1), l = Math.sqrt((1 - pan) / 2), r = Math.sqrt((1 + pan) / 2);
    let phase = roll() * 4096;
    for (let i = 0; i < size; i += step) {
      const t = i / size * TURN, bend = Math.cos(fast * t + a) * shake * (.7 + .3 * Math.sin(slow * t + c)) + Math.cos(slow * t + b) * spread * .4;
      const loud = (1 + .22 * Math.sin(slow * t + c) + .06 * Math.sin(fast * t + b)) / Math.sqrt(count), move = turns * 4096 / size * (1 + bend / cents);
      for (let j = i; j < i + step && j < size; j++) {
        const k = phase | 0, v = (wave[k] + (wave[k + 1] - wave[k]) * (phase - k)) * loud;
        left[j] += v * l;
        right[j] += v * r;
        phase += move;
        if (phase >= 4096) phase -= 4096;
      }
    }
  }
}

/** A whistle with a shape: birds and gulls. notes: [start, seconds, hertz from, to, loudness, trill per second, trill depth]. rough adds overtones. */
export function whistle(out, rate, notes, rough = .06) {
  for (const note of notes) {                          // no pattern with defaults here: Safari's compiler now and then trips over one in a busy loop
    const from = note[2], to = note[3], loud = note[4], trill = note[5] ?? 0, depth = note[6] ?? 0;
    const start = Math.round(note[0] * rate), n = Math.min(Math.round(note[1] * rate), out.length - start);
    for (let i = 0, phase = 0; i < n; i++) {
      const t = i / n, hz = from * (to / from) ** t * (1 + depth * Math.sin(TURN * trill * i / rate)), swell = Math.min(t * 6, 1, (1 - t) * 3);
      phase += TURN * hz / rate;
      out[start + i] += loud * swell * swell * (Math.sin(phase) + rough * Math.sin(phase * 2) + rough * .7 * Math.sin(phase * 3));
    }
  }
  return out;
}
