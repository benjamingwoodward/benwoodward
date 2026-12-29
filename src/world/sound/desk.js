// The mixing desk: four groups (ambience, car, world, touch), one hall, one limiter. Everything that is heard goes through here.
import { makeHall } from './hall.js';
import { mix } from './numbers.js';

const EASE = .08;                                      // seconds a changed volume takes to settle, so that nothing clicks
const GROUPS = { ambience: 1, car: .23, world: .32, touch: .28 };              // how loud each of them is
const DEPTH = [.14, .19];                              // how loud the hall is, by day and at night
const LEFT = 30;                                       // seconds after which a sound that goes on, and has gone silent, is far behind
/** The browser throws at a number that is none, and that would stop the picture too. So what has no proper numbers is not heard. */
const sane = (...numbers) => numbers.every(Number.isFinite);

export class Desk {
  loops = new Set();

  /** light: 0 everything, 1 for a weak device, 2 as little as possible. */
  constructor(context, shelf, light = 0) {
    Object.assign(this, { context, shelf, light, night: 0 });

    // everything -> volume -> limiter -> ceiling -> the speakers
    this.volume = new GainNode(context, { gain: 0 });
    const limiter = new DynamicsCompressorNode(context, { threshold: -7, knee: 5, ratio: 12, attack: .003, release: .22 });
    // A browser's limiter also makes everything louder, by an amount that follows from the numbers above. This takes it back.
    const honest = new GainNode(context, { gain: .716 });
    const ceiling = new WaveShaperNode(context, { curve: softCeiling() });
    this.volume.connect(limiter).connect(honest).connect(ceiling).connect(context.destination);
    for (const group in GROUPS) this[group] = this.to(this.volume, GROUPS[group]);

    this.depth = this.to(this.volume, DEPTH[0]);
    if (light < 2) {
      const hall = makeHall(context);
      this.hall = hall.in;
      this.walls = hall.walls;
      this.empty = hall.empty;
      hall.out.connect(this.depth);
    }
  }

  /** The hall needs its walls. And the darker it is, the larger it gets. Once per frame, night: 0 to 1. */
  furnish(night) {
    if (this.walls && !this.walls.buffer) this.walls.buffer = this.shelf.get(`walls:${this.context.sampleRate}`)?.buffer ?? null;
    if (Math.abs(night - this.night) < .02) return;
    this.night = night;
    this.ease(this.depth.gain, mix(...DEPTH, night), 2);
  }

  carPaused = false;
  pauseCar(paused) {
    if (this.carPaused === paused) return;
    this.carPaused = paused;
    this.ease(this.car.gain, paused ? 0 : GROUPS.car, .17);
  }

  get now() { return this.context.currentTime; }

  /** A volume of its own that leads somewhere. */
  to(target, gain = 1) {
    const volume = new GainNode(this.context, { gain });
    volume.connect(target);
    return volume;
  }

  /** How much of a sound is heard from the hall, if there is one. */
  echo(sound, much, hall = this.hall) { if (much && hall) sound.connect(this.to(hall, much)); }
  /** A filter that moves. It looks for its new pitch a few hundred times a second. For every single sample it would cost ten times as much and sound the same. */
  filter(options) {
    const filter = new BiquadFilterNode(this.context, options);
    filter.frequency.automationRate = 'k-rate';
    return filter;
  }

  /**
   * Plays a recording once, or for `seconds` if it goes on forever.
   * when: the time of the audio clock. pitch: 1 is as recorded. pan: -1 to 1. to: a group or a voice. hall: how much of it is heard from the hall.
   * dull: hertz above which it is taken away, for things far off. rise and fall: seconds to swell and to let go. from: the second of the recording to begin with.
   */
  play(name, { when = 0, volume = 1, pitch = 1, pan = 0, to = this.touch, hall = 0, dull, rise = 0, fall = .06, seconds, from = 0 } = {}) {
    const sound = this.shelf.get(name);
    if (!sound || !sane(when, volume, pitch, pan) || volume < .0005) return;
    const { context } = this, start = Math.max(when, context.currentTime), gain = new GainNode(context, { gain: rise ? 0 : volume });
    const source = new AudioBufferSourceNode(context, { buffer: sound.buffer, playbackRate: pitch, loop: sound.loop });
    let end = source.connect(gain);
    if (dull) end = end.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: dull, Q: .5 }));
    if (pan) end = end.connect(new StereoPannerNode(context, { pan }));
    end.connect(to);
    this.echo(end, hall);
    if (rise) gain.gain.setTargetAtTime(volume, start, rise / 3);
    source.start(start, sound.loop ? Math.random() * sound.buffer.duration : from);
    if (seconds !== undefined) {
      gain.gain.setTargetAtTime(0, start + seconds, fall / 4);
      source.stop(start + seconds + fall * 1.8);
    }
    return source;
  }

  /** Changes a volume or a pitch without a click. */
  ease(param, value, seconds = EASE) { if (sane(value)) param.setTargetAtTime(value, this.context.currentTime, seconds); }
}

/** A straight line that bends gently near the top, so that even the loudest moment is never cut off hard. */
function softCeiling() {
  const curve = new Float32Array(2049), knee = .72;
  for (let i = 0; i < curve.length; i++) {
    const x = i / 1024 - 1, over = Math.abs(x) - knee;
    curve[i] = over <= 0 ? x : Math.sign(x) * (knee + (.97 - knee) * Math.tanh(over / (.97 - knee)));
  }
  return curve;
}

/** Something that goes on: an engine, a wind. It only runs while it can be heard. */
export class Loop {
  /** from: tells the second of the recording to begin with, for loops that keep time. keep: the recording has to stay at hand. */
  constructor(desk, name, to, { hall = 0, ease = EASE, from, keep = false, shelf = desk.shelf } = {}) {
    Object.assign(this, { desk, name, to, hall, from, keep, shelf, slow: ease, volume: 0, pitch: 1, pan: 0, silent: 0 });
  }

  /** Call as often as you like. */
  set(volume, pitch = 1, pan = 0) {
    const { desk, slow } = this;
    if (!sane(volume, pitch, pan)) [volume, pitch, pan] = [0, this.pitch, this.pan];              // it fades out, and comes back with the next good number
    if (volume < .0008) volume = 0;
    if (!this.source && !(volume && this.start(pitch, pan))) {
      if (this.silent && !this.keep && desk.now - this.silent > LEFT) { this.shelf.forget(this.name); this.silent = 0; }
      return;
    }
    if (Math.abs(volume - this.volume) > .001 + volume * .02 || (!volume && this.volume)) { desk.ease(this.gain.gain, volume, slow); this.volume = volume; }
    if (Math.abs(pitch - this.pitch) > .002) { desk.ease(this.source.playbackRate, pitch, .05); this.pitch = pitch; }
    if (Math.abs(pan - this.pan) > .02) { desk.ease(this.panner.pan, pan, .12); this.pan = pan; }
    if (volume) this.silent = 0;
    else if (!this.silent) this.silent = desk.now;
    else if (desk.now - this.silent > slow * 8 + .2) this.stop();
  }
  start(pitch, pan) {
    const { desk, hall } = this, { context } = desk, sound = this.shelf.get(this.name);
    if (!sound) return false;
    this.source = new AudioBufferSourceNode(context, { buffer: sound.buffer, loop: true, playbackRate: pitch });
    this.gain = new GainNode(context, { gain: 0 });
    this.panner = new StereoPannerNode(context, { pan });
    this.panner.pan.automationRate = 'k-rate';         // see Desk.filter
    this.source.connect(this.gain).connect(this.panner).connect(this.to);
    desk.echo(this.panner, hall);
    this.source.start(0, this.from?.() ?? Math.random() * sound.buffer.duration);
    Object.assign(this, { volume: 0, pitch, pan });
    desk.loops.add(this);
    return true;
  }
  /** Fade in place. A quick unmute can pick up the same recording without a cut. */
  release(seconds) {
    this.desk.ease(this.gain.gain, 0, Math.min(seconds, this.slow));
    this.volume = 0;
    this.silent ||= this.desk.now;
  }
  stop() {
    this.desk.loops.delete(this);
    this.source?.stop();
    this.panner?.disconnect();
    this.source = null;
  }
}
