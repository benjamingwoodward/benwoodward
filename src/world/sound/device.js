// The sound system of the device. A phone takes it away for a call, a locked screen, another app or other headphones, and does not always give it back in one
// piece: it may say that it runs while its clock stands still, or run too fast. So this keeps an eye on that clock, heals what it can, and always knows whether
// something really comes out.

const LOOK = 250;                                      // milliseconds between two looks at the clock
const STANDS = 600;                                    // so long without a tick of it: nothing comes out, whatever it says
const AGAIN = 1000, TRIES = 5;                         // milliseconds between two attempts to wake it up, and how many there are. After that it takes a touch
const HOPELESS = 2500;                                 // milliseconds after a touch that has not helped, another touch asks for a new sound system
const LAP = 3000, SLOW = .95, FAST = 1.07, LAPS = 2;   // for so many milliseconds its clock runs beside ours, and it should take nearly as long. So many bad laps in a row are too many
const HIGHEST = 50000;                                 // samples per second. More than that only costs, nobody can hear it
const TOUCHES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];                    // when a browser may allow sound

const { navigator = {} } = globalThis, apple = /apple/i.test(navigator.vendor);

/** A phone, a tablet, or a computer with few cores. */
export const isWeak = () => !!globalThis.matchMedia?.('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;

/**
 * An iPhone that is switched to silent also silences web pages, and does not tell them. That is right as long as the sound simply comes with the drive.
 * But whoever presses the button wants to hear something: with this it plays nevertheless.
 */
export const insist = yes => { if (navigator.audioSession) navigator.audioSession.type = yes ? 'playback' : 'auto'; };

/**
 * light: half the samples are half the work, and what is missing then are only the highest whispers. Apple's phones are fast enough without, and crackle with it.
 * Whoever pressed Drive before this file had arrived has already opened a sound system inside of that touch, see Hud.astro: Safari insists on it.
 */
function open(light, fallback) {
  const section = document.querySelector('#world'), { voice } = section ?? {};
  if (voice) { section.voice = null; return voice; }
  const wish = { latencyHint: 'balanced', ...light && !apple && { sampleRate: 24000 } };
  // Opening the hardware synchronously can stall the first camera frame.
  // Build the graph inside the tap, then connect to the browser's default
  // output asynchronously where supported. Safari keeps its gesture path.
  const defer = fallback && !apple && typeof AudioContext.prototype.setSinkId === 'function';
  let context;
  try { context = new AudioContext(defer ? { ...wish, sinkId: { type: 'none' } } : wish); }
  catch { return new AudioContext(); }
  if (context.sampleRate > HIGHEST) {
    context.close();
    return new AudioContext({ ...wish, sampleRate: 48000 });
  }
  if (defer && context.sinkId?.type === 'none') {
    Promise.resolve().then(() => context.setSinkId('')).catch(() => fallback(context));
  }
  return context;
}

export class Device {
  /**
   * Create it inside a touch or a key press.
   * light: for a weak device. tick(): called a few times a second while it is awake, and when the page is hidden.
   * wrong(): its clock goes wrong, so it cannot keep up or has got other headphones. lost(): nothing helps. Both times somebody has to open another one.
   */
  constructor({ light, tick, wrong, lost, fallback }) {
    this.context = open(light, fallback);
    Object.assign(this, { tick, wrong, lost, awake: false, clock: 0, ticked: -STANDS });
    this.context.addEventListener('statechange', this.changed);
    document.addEventListener('visibilitychange', tick);
  }

  /** Whether something comes out right now. */
  get runs() {
    const { currentTime, state } = this.context, now = performance.now();
    if (currentTime !== this.clock) { this.clock = currentTime; this.ticked = now; }
    return state === 'running' && now - this.ticked < STANDS;
  }

  wake() {
    if (!this.awake) {
      this.awake = true;
      this.timer = setInterval(this.look, LOOK);
      for (const event of TOUCHES) addEventListener(event, this.touch, { passive: true, capture: true });
    }
    this.tries = this.touched = this.laps = 0;
    this.lap = null;
    this.resume();
  }
  /** From here on nothing runs any more. */
  sleep() {
    this.awake = false;
    clearInterval(this.timer);
    for (const event of TOUCHES) removeEventListener(event, this.touch, { capture: true });
    this.call('suspend');
  }
  close() {
    this.sleep();
    this.context.removeEventListener('statechange', this.changed);
    document.removeEventListener('visibilitychange', this.tick);
    this.call('close');
  }

  /** Some browsers refuse with a broken promise, others throw. In both cases there will be another try. */
  call(what) { try { this.context[what]().catch(() => {}); } catch { /* the same */ } }
  resume() {
    this.tried = performance.now();
    if (this.context.state !== 'running') this.call('resume');
  }
  /** Somebody else has stopped it, or has started it after a call although nobody wants to hear anything. */
  changed = () => {
    const running = this.context.state === 'running';
    if (this.awake && !running) this.resume();
    if (!this.awake && running) this.call('suspend');
  };

  look = () => {
    this.tick();
    if (!this.awake) return;
    const now = performance.now();
    if (this.runs) { this.tries = this.touched = 0; return this.compare(now); }
    this.lap = null;
    if (now - this.tried < AGAIN || this.tries >= TRIES) return;
    this.tries++;
    if (this.context.state !== 'running') return this.resume();
    this.tried = now;                                  // it says that it runs, but it stands. Often it helps to put it to sleep for a moment
    this.call('suspend');
    setTimeout(() => { if (this.awake) this.resume(); }, 200);
  };

  /** The visitor touches the page: now the browser allows everything. If an earlier touch has not helped, it takes a new sound system. */
  touch = () => {
    if (this.runs) return;
    const now = performance.now();
    this.touched ||= now;
    this.resume();
    if (now - this.touched > HOPELESS) this.lost();
  };

  /** Lets both clocks run side by side. */
  compare(now) {
    const { lap, clock } = this;
    if (!lap || now - lap.seen > AGAIN) { this.lap = { from: now, clock, seen: now }; return; }            // the page was busy or asleep for a while, that is no fair race
    lap.seen = now;
    if (now - lap.from < LAP) return;
    const pace = (clock - lap.clock) * 1000 / (now - lap.from);
    this.laps = pace < SLOW || pace > FAST ? this.laps + 1 : 0;
    this.lap = null;
    if (this.laps === LAPS) this.wrong();
  }
}
