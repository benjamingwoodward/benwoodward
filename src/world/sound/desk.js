// The mixing desk: four groups (music, car, world, touch), one hall, one limiter. Everything that is heard goes through here.

const EASE = .08;                                      // seconds it takes a changed volume to settle, so that nothing clicks

export class Desk {
  constructor(context, shelf) {
    this.context = context;
    this.shelf = shelf;
    const node = (Kind, options) => new Kind(context, options);

    // out <- ceiling <- limiter <- volume <- everything
    this.volume = node(GainNode, { gain: 0 });
    const limiter = node(DynamicsCompressorNode, { threshold: -9, knee: 6, ratio: 12, attack: .003, release: .22 });
    const honest = node(GainNode, { gain: .585 });     // the browser's limiter makes everything louder by itself. This takes it back
    const ceiling = node(WaveShaperNode, { curve: softCeiling() });
    this.volume.connect(limiter).connect(honest).connect(ceiling).connect(context.destination);

    for (const group of ['music', 'car', 'world', 'touch']) this[group] = this.to(this.volume);

    // The hall: a big wooden room, not a cave. It is loaded once its sound has been worked out.
    this.hall = node(GainNode);
    this.echo = node(ConvolverNode, { disableNormalization: true });
    this.hallVolume = node(GainNode, { gain: 1 });
    this.hall.connect(this.echo).connect(this.hallVolume).connect(this.volume);
    const name = `hall:${context.sampleRate}`;
    shelf.ready([name]).then(() => { this.echo.buffer = shelf.get(name).buffer; });
  }

  get now() { return this.context.currentTime; }

  /** A volume of its own that leads somewhere. */
  to(target, gain = 1) {
    const volume = new GainNode(this.context, { gain });
    volume.connect(target);
    return volume;
  }

  /**
   * Play a recording once, or for `seconds` if it is a loop.
   * at: when. pitch: 1 is as recorded. pan: -1..1. to: a group or voice. hall: how much of it goes to the hall. rise and fall: seconds to swell and to let go.
   */
  play(name, { at = 0, volume = 1, pitch = 1, pan = 0, to = this.touch, hall = 0, rise = 0, fall = .06, seconds } = {}) {
    const sound = this.shelf.get(name);
    if (!sound || volume < .0005) return;
    const { context } = this, start = Math.max(at, context.currentTime);
    const source = new AudioBufferSourceNode(context, { buffer: sound.buffer, playbackRate: pitch, loop: sound.loop });
    const gain = new GainNode(context, { gain: rise ? 0 : volume });
    source.connect(gain);
    let end = gain;
    if (pan) end = gain.connect(new StereoPannerNode(context, { pan }));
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

  /** Change a volume or a pitch without a click. */
  ease(param, value, seconds = EASE) { param.setTargetAtTime(value, this.context.currentTime, seconds); }
}

/** A straight line that bends gently near the top, so that even the loudest moment never cuts off hard. */
function softCeiling() {
  const curve = new Float32Array(2049), knee = .72;
  for (let i = 0; i < curve.length; i++) {
    const x = i / 1024 - 1, over = Math.abs(x) - knee;
    curve[i] = over <= 0 ? x : Math.sign(x) * (knee + (.97 - knee) * Math.tanh(over / (.97 - knee)));
  }
  return curve;
}

/** Something that goes on: an engine, a wind. It runs only while it can be heard. */
export class Loop {
  constructor(desk, name, to, { hall = 0 } = {}) {
    Object.assign(this, { desk, name, to, hall, volume: 0, pitch: 1, quietSince: 0 });
  }
  set(volume, pitch = 1, pan = 0, ease = .08) {
    const { desk } = this;
    if (volume < .0008) volume = 0;
    if (!this.source) {
      const sound = volume && desk.shelf.get(this.name);
      if (!sound) return;
      this.source = new AudioBufferSourceNode(desk.context, { buffer: sound.buffer, loop: true, playbackRate: pitch });
      this.gain = new GainNode(desk.context, { gain: 0 });
      this.panner = new StereoPannerNode(desk.context, { pan });
      this.source.connect(this.gain).connect(this.panner).connect(this.to);
      if (this.hall) this.panner.connect(desk.to(desk.hall, this.hall));
      this.source.start(0, Math.random() * sound.buffer.duration);
      this.volume = 0; this.pitch = pitch; this.pan = pan;
    }
    if (Math.abs(volume - this.volume) > .001 || (!volume && this.volume)) { desk.ease(this.gain.gain, volume, ease); this.volume = volume; }
    if (Math.abs(pitch - this.pitch) > .002) { desk.ease(this.source.playbackRate, pitch, ease); this.pitch = pitch; }
    if (Math.abs(pan - this.pan) > .02) { desk.ease(this.panner.pan, pan, .15); this.pan = pan; }
    if (volume) this.quietSince = 0;
    else if (!this.quietSince) this.quietSince = desk.now;
    else if (desk.now - this.quietSince > ease * 8 + .2) this.stop();
  }
  stop() {
    this.source?.stop();
    this.panner?.disconnect();
    this.source = null;
  }
}
