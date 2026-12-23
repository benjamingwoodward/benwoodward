// From a recipe to a finished recording: { rate, loop, channels }.

/** Samples per second. The duller a sound, the fewer it needs. */
export const FULL = 48000, HALF = 24000, THIRD = 16000, QUARTER = 12000;
const SILENT = .003;                                   // compared to the loudest point

/** Empty channels. Their length is a round number, so that the slow curves in a loop close. */
export const space = (seconds, rate, channels = 1) => Array.from({ length: channels }, () => new Float32Array(Math.round(seconds * rate / 32) * 32));
/** The same for both ears, but with different noise, so that the sound is wide and the event is one. */
export const both = (sides, make) => sides.forEach((side, i) => make(side, i));

/** Fades the very beginning in and the very end out, so that nothing clicks. */
export function edges(out, rate, rise = .002, fall = .05) {
  const a = Math.ceil(rise * rate), b = Math.min(Math.ceil(fall * rate), out.length);
  for (let i = 0; i < a; i++) out[i] *= .5 - .5 * Math.cos(Math.PI * i / a);
  for (let i = 0; i < b; i++) out[out.length - 1 - i] *= i / b;
  return out;
}

function peak(channels) {
  let most = 0;
  for (const channel of channels) for (const v of channel) most = Math.max(most, Math.abs(v));
  return most;
}
function average(channels) {
  let sum = 0;
  for (const channel of channels) for (const v of channel) sum += v * v;
  return Math.sqrt(sum / (channels.length * channels[0].length));
}
/** Makes all recordings equally loud. now: how loud this one is, by its highest point or by its average. */
function level(channels, wanted, now) {
  const k = wanted / (now || 1);
  for (const channel of channels) for (let i = 0; i < channel.length; i++) channel[i] *= k;
  return channels;
}

/** For something that goes on forever. */
export const endlessly = (rate, sides) => ({ rate, loop: true, channels: level(sides, .1, average(sides)) });

/** A recipe for something that goes on forever. fill(sides, rate, roll, value) gets a list with one array per channel. */
export const loop = (seconds, rate, channels, fill) => (roll, value) => {
  const sides = space(seconds, rate, channels);
  fill(sides, rate, roll, value);
  return endlessly(rate, sides);
};

/** A recipe for something that sounds once. fill(out, rate, roll, value) writes into one channel, or into a list if there are several. */
export const hit = (seconds, rate, loud, fill, rise = .0004, channels = 1) => (roll, value) => {
  let sides = space(seconds, rate, channels);
  fill(channels === 1 ? sides[0] : sides, rate, roll, value);
  const floor = peak(sides) * SILENT;                  // what nobody hears only takes up memory
  const end = Math.max(...sides.map(side => side.findLastIndex(v => Math.abs(v) > floor))) + 1;
  sides = sides.map(side => edges(side.slice(0, end), rate, rise, Math.min(.12, end / rate / 4)));
  return { rate, loop: false, channels: level(sides, loud, peak(sides)) };
};
