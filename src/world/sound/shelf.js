// Keeps every recording once it is made. Whoever wants to play something asks for it by name. What is missing is made in the background, one after the other,
// by a worker that only exists while there is something to make.

const EASY = 3;                                        // after a recording that has time, the worker rests so many times as long as it took. A phone has other things to do
const LATER = 5000;                                    // milliseconds until the next attempt, if nothing can be made

export class Shelf {
  made = new Map();
  soon = [];                                           // names of recordings that are missing, the next one first
  later = [];                                          // the same for what has time
  open = true;
  light = false;                                       // smaller recordings from now on, for a weak device

  /** For what is heard right away. */
  ask(...names) {
    const { made, soon, now } = this, missing = names.filter(name => name !== now && !made.has(name) && !soon.includes(name));
    if (!missing.length) return;
    soon.push(...missing);
    this.work();
  }
  /** For what is heard later. */
  plan(...names) {
    this.later.push(...names);
    this.work();
  }
  /** The recording, or nothing if it is still being made. */
  get(name) {
    const found = this.made.get(name);
    if (!found) this.ask(name);
    return found;
  }
  /** Nobody has needed it for a while. A weak device is glad about the memory, and makes it again if it has to. */
  forget(name) { if (this.light) this.made.delete(name); }

  /** Nobody listens, so nothing is made. */
  close() {
    this.open = false;
    clearTimeout(this.pause);
    if (!this.now) this.finish();
  }
  /** Somebody listens again. */
  reopen() {
    this.open = true;
    this.work();
  }

  /** On to the next one, unless there is one in the making. */
  work() {
    if (this.now || !this.open) return;
    clearTimeout(this.pause);
    do this.now = this.soon.shift() ?? this.later.shift(); while (this.made.has(this.now));
    if (!this.now) return this.finish();
    this.began = performance.now();
    if (this.alone) return this.workHere();
    try {
      this.worker ??= Object.assign(new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), {
        onmessage: ({ data }) => this.keep(data),
        onerror: () => {
          this.finish();
          if (this.stumbled) return this.workHere();
          this.stumbled = true;                        // WebKit once failed over a recording that it makes well every other time. So a new worker tries it again
          this.soon.unshift(this.now);
          this.now = null;
          this.work();
        },
      });
      this.worker.postMessage({ name: this.now, light: this.light });
    } catch { this.workHere(); }
  }
  /** No worker? Then it has to be done here. */
  async workHere() {
    this.alone = true;
    try {
      const { make } = await import('./make.js');
      if (this.now) this.keep({ name: this.now, ...make(this.now, this.light) });
    } catch {                                          // not even here: the network is gone, or the memory is full. The others first, and then once more from the start
      this.soon.push(this.now);
      Object.assign(this, { now: null, alone: false });
      this.pause = setTimeout(() => this.work(), LATER);
    }
  }

  keep({ name, rate, loop, channels }) {
    const buffer = new AudioBuffer({ length: channels[0].length, numberOfChannels: channels.length, sampleRate: rate });
    channels.forEach((channel, i) => buffer.copyToChannel(channel, i));
    this.made.set(name, { buffer, loop });
    this.now = null;
    if (!this.open) return this.finish();
    if (this.soon.length && !this.alone) this.work(); else this.pause = setTimeout(() => this.work(), Math.max(16, EASY * (performance.now() - this.began)));
  }
  finish() {
    this.worker?.terminate();
    this.worker = null;
  }

  dispose() {
    this.close();
    this.finish();
    this.now = null;
    this.made.clear();
  }
}
