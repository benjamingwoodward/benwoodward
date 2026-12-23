// The mixing desk: four groups (music, car, world, touch), one hall, one limiter. Everything that is heard goes through here.
import { makeHall } from './hall.js';

const EASE = .08;                                      // seconds a changed volume takes to settle, so that nothing clicks

export class Desk {
  constructor(context, shelf) {
    this.context = context;
    this.shelf = shelf;

    // everything -> volume -> limiter -> ceiling -> the speakers
    this.volume = new GainNode(context, { gain: 0 });
    const limiter = new DynamicsCompressorNode(context, { threshold: -9, knee: 6, ratio: 12, attack: .003, release: .22 });
    const honest = new GainNode(context, { gain: .585 });                   // the browser's limiter makes everything louder on its own. This takes it back
    const ceiling = new WaveShaperNode(context, { curve: softCeiling() });
    this.volume.connect(limiter).connect(honest).connect(ceiling).connect(context.destination);
    for (const group of ['music', 'car', 'world', 'touch']) this[group] = this.to(this.volume);

    const hall = makeHall(context);
    this.hall = hall.in;
    this.depth = this.to(this.volume);
    hall.out.connect(this.depth);
  }

  get now() { return this.context.currentTime; }

  /** A volume of its own that leads somewhere. */
  to(target, gain = 1) {
    const volume = new GainNode(this.context, { gain });
    volume.connect(target);
    return volume;
  }

  /**
   * Plays a recording once, or for `seconds` if it goes on forever.
   * when: the time of the audio clock. pitch: 1 is as recorded. pan: -1 to 1. to: a group or a voice. hall: how much of it is heard from the hall.
   * dull: hertz above which it is taken away, for things far off. rise and fall: seconds to swell and to let go.
   */
  play(name, { when = 0, volume = 1, pitch = 1, pan = 0, to = this.touch, hall = 0, dull, rise = 0, fall = .06, seconds } = {}) {
    const sound = this.shelf.get(name);
    if (!sound || volume < .0005) return;
    const { context } = this, start = Math.max(when, context.currentTime), gain = new GainNode(context, { gain: rise ? 0 : volume });
    const source = new AudioBufferSourceNode(context, { buffer: sound.buffer, playbackRate: pitch, loop: sound.loop });
    let end = source.connect(gain);
    if (dull) end = end.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: dull, Q: .5 }));
    if (pan) end = end.connect(new StereoPannerNode(context, { pan }));
    end.connect(to);
    if (hall) end.connect(this.to(this.hall, hall));
    if (rise) gain.gain.setTargetAtTime(volume, start, rise / 3);
    source.start(start, sound.loop ? Math.random() * sound.buffer.duration : 0);
    if (seconds !== undefined) {
      gain.gain.setTargetAtTime(0, start + seconds, fall / 4);
      source.stop(start + seconds + fall * 1.8);
    }
    return source;
  }

  /** Changes a volume or a pitch without a click. */
  ease(param, value, seconds = EASE) { param.setTargetAtTime(value, this.context.currentTime, seconds); }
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
  /** from: tells the second of the recording to begin with, for loops that keep time. */
  constructor(desk, name, to, { hall = 0, ease = EASE, from } = {}) { Object.assign(this, { desk, name, to, hall, from, slow: ease, volume: 0, pitch: 1, pan: 0, silent: 0 }); }

  /** Call as often as you like. */
  set(volume, pitch = 1, pan = 0) {
    const { desk, slow } = this;
    if (volume < .0008) volume = 0;
    if (!this.source && !(volume && this.start(pitch, pan))) return;
    if (Math.abs(volume - this.volume) > .001 + volume * .02 || (!volume && this.volume)) { desk.ease(this.gain.gain, volume, slow); this.volume = volume; }
    if (Math.abs(pitch - this.pitch) > .002) { desk.ease(this.source.playbackRate, pitch, .05); this.pitch = pitch; }
    if (Math.abs(pan - this.pan) > .02) { desk.ease(this.panner.pan, pan, .12); this.pan = pan; }
    if (volume) this.silent = 0;
    else if (!this.silent) this.silent = desk.now;
    else if (desk.now - this.silent > slow * 8 + .2) this.stop();
  }
  start(pitch, pan) {
    const { desk, hall } = this, { context } = desk, sound = desk.shelf.get(this.name);
    if (!sound) return false;
    this.source = new AudioBufferSourceNode(context, { buffer: sound.buffer, loop: true, playbackRate: pitch });
    this.gain = new GainNode(context, { gain: 0 });
    this.panner = new StereoPannerNode(context, { pan });
    this.source.connect(this.gain).connect(this.panner).connect(this.to);
    if (hall) this.panner.connect(desk.to(desk.hall, hall));
    this.source.start(0, this.from?.() ?? Math.random() * sound.buffer.duration);
    Object.assign(this, { volume: 0, pitch, pan });
    return true;
  }
  stop() {
    this.source?.stop();
    this.panner?.disconnect();
    this.source = null;
  }
}
