// From a recipe to a finished recording: { rate, loop, channels }.

/** Samples per second. The duller a sound, the fewer it needs. */
export const FULL = 48000, HALF = 24000, THIRD = 16000, QUARTER = 12000;
/** Compared to the loudest point. What nobody hears only takes up memory, and the time to play it. A weak device lets go a little earlier. */
const SILENT = .003, FAINT = .010;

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
/** How many samples it takes until nobody hears anything any more. */
function lasts(channels, floor) {
  let end = channels[0].length;
  while (end && channels.every(channel => Math.abs(channel[end - 1]) <= floor)) end--;
  return end;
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

/** Both sides in one, for a weak device: half the memory, just as loud from the middle, and the hall still makes it wide. */
function narrow(sides) {
  if (sides.length === 1) return sides;
  const one = [sides[0].map((v, i) => v + sides[1][i])];
  return level(one, average(sides) * Math.SQRT2, average(one));
}

/** For something that goes on forever. light: for a weak device. */
export const endlessly = (rate, sides, light) => {
  const channels = level(sides, .1, average(sides));
  return { rate, loop: true, channels: light ? narrow(channels) : channels };
};

/** A recipe for something that goes on forever. fill(sides, rate, roll, value) gets a list with one array per channel. wide: also on a weak device. */
export const loop = (seconds, rate, channels, fill, wide = false) => (roll, value, light) => {
  const sides = space(seconds, rate, channels);
  fill(sides, rate, roll, value);
  return endlessly(rate, sides, light && !wide);
};

/** A recipe for something that sounds once. fill(out, rate, roll, value) writes into one channel, or into a list if there are several. light: for a weak device. */
export const hit = (seconds, best, loud, fill, rise = .0004, channels = 1) => (roll, value, light) => {
  const rate = light ? Math.min(best, HALF) : best;    // there the whole sound system has no more, see device.js
  let sides = space(seconds, rate, channels);
  fill(channels === 1 ? sides[0] : sides, rate, roll, value);
  const end = lasts(sides, peak(sides) * (light ? FAINT : SILENT));
  sides = sides.map(side => edges(side.slice(0, end), rate, rise, Math.min(.12, end / rate / 4)));
  level(sides, loud, peak(sides));
  return { rate, loop: false, channels: light ? narrow(sides) : sides };
};
