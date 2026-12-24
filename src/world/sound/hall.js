// The room everything is heard in: a warm hall of wood.
// Every sound first gets a quick burst of answers from the nearest walls. Then it wanders through eight long echoes that feed each other until nobody can
// tell them apart, and that is the cloud which fades behind it. One long recording of a hall would sound the same, but cost the processor more than twice as much.
import { Filter, dice } from './numbers.js';
import { both, space } from './recording.js';

// Seconds. Echoes that feed each other answer some tones much louder than others. These lengths were searched for: with them, every note of the piece rings alike.
const ECHOES = [.0602, .0655, .0688, .0804, .0914, .0943, .1046, .1123];
const BLOCK = 128, USUAL = 48000;                      // a browser works in blocks of so many samples, and a circle takes one block longer. They were searched for at this rate
const FADE = 2.4;                                      // seconds until the cloud is gone
const CLOUD = .62;                                     // how much of the first answers goes into it
const EMPTY = .3;                                      // seconds until everything old has left the walls and the longest echo

/**
 * Returns { in, out, walls, empty }: whatever is connected to `in` comes back from `out` as the hall, as soon as `walls.buffer` has got the recording of the walls.
 * empty() lets the cloud disappear at once. Whatever sounds from then on makes a new one.
 */
export function makeHall(context) {
  const { sampleRate } = context, many = ECHOES.length, volume = gain => new GainNode(context, { gain });
  const thin = new BiquadFilterNode(context, { type: 'highpass', frequency: 170, Q: .6 }), out = volume(.66), cloud = volume(CLOUD);
  const walls = new ConvolverNode(context, { disableNormalization: true });
  const ears = new ChannelSplitterNode(context, { numberOfOutputs: 2 }), both = new ChannelMergerNode(context, { numberOfInputs: 2 });
  thin.connect(walls).connect(out);
  walls.connect(cloud).connect(ears);
  both.connect(out);

  // Each echo goes on to the next one and, turned around, a quarter of all of them to everybody. That mixes them without making anything louder.
  // It only holds if all of them are equally late. A browser has to cut a circle somewhere to work it out, so they all meet in one place: that is where it cuts.
  const meet = new ChannelMergerNode(context, { numberOfInputs: many }), part = new ChannelSplitterNode(context, { numberOfOutputs: many }), all = volume(-2 / many);
  const sides = [1, 1, -1, -1].map((sign, i) => { const side = volume(sign); side.connect(both, 0, i % 2); return side; });
  const losses = ECHOES.map(seconds => 10 ** (-3 * seconds / FADE)), lets = losses.map(volume);
  const echoes = ECHOES.map(seconds => {
    const delayTime = Math.round((seconds + BLOCK / USUAL) * sampleRate - BLOCK) / sampleRate;     // a whole number of samples: anything else would dull the sound with every round
    return new DelayNode(context, { delayTime, maxDelayTime: .2, channelCount: 1, channelCountMode: 'explicit' });
  });
  meet.connect(part);
  echoes.forEach((echo, i) => {
    const wood = new BiquadFilterNode(context, { type: 'highshelf', frequency: 1800, gain: -3 });                                   // it swallows the high tones first
    ears.connect(echo, i % 2);
    all.connect(echo);
    echo.connect(wood).connect(lets[i]).connect(meet, 0, i);
    part.connect(echoes[(i + 1) % many], i);
    part.connect(all, i);
    part.connect(sides[i % 4], i);
  });
  const empty = (now = context.currentTime) => lets.forEach(({ gain }, i) => { gain.setTargetAtTime(0, now, .01); gain.setTargetAtTime(losses[i], now + EMPTY, .01); });
  return { in: thin, out, walls, empty };
}

/**
 * The recipe for the walls, for a sound system with so many samples per second: the first sixth of a second after a clap. Six single answers in a burst of noise
 * that gets darker as it fades, different for each ear. Noise is louder at some tones than at others. So that every device has the same hall, it is always
 * worked out at the same rate and with the same dice, and then every grain of it falls on the nearest sample.
 */
export function walls(_, rate) {
  const seconds = .17, roll = dice(5), channels = space(seconds, rate, 2);
  both(channels, out => {
    const grains = new Float32Array(Math.round(seconds * USUAL)), dark = new Filter(USUAL, 7000, .6);
    for (let i = 0; i < grains.length; i++) {
      const t = i / USUAL;
      if (i % 32 === 0) dark.tune(1800 + 6200 * Math.exp(-t / .06));
      grains[i] = dark.run((roll() * 2 - 1) * Math.min(1, Math.max(0, (t - .006) / .014)) * Math.exp(-t / .062) * Math.min(1, (seconds - t) / .04)).low;
    }
    for (let k = 0; k < 6; k++) { const at = .009 + .05 * roll(); grains[Math.round(at * USUAL)] += (roll() < .5 ? -1 : 1) * .7 * (1 - at * 12); }
    const power = Math.sqrt(grains.reduce((sum, v) => sum + v * v, 0));
    grains.forEach((v, i) => { out[Math.round(i * rate / USUAL)] += v / power; });
  });
  return { rate, loop: false, channels };
}
