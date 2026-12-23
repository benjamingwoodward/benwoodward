// Keeps every recording once it is made. Whoever wants to play something asks for it by name; what is missing is made in the background.

export class Shelf {
  constructor() {
    this.made = new Map();
    this.asked = new Set();
    this.waiting = new Map();
    try {
      this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => this.keep(data);
      this.worker.onerror = () => this.workHere();
    } catch { this.workHere(); }
  }

  /** Ask for recordings before they are needed. */
  ask(...names) {
    for (const name of names) {
      if (this.asked.has(name)) continue;
      this.asked.add(name);
      if (this.worker) this.worker.postMessage(name);
      else this.todo.push(name);
    }
    if (!this.worker) this.nextHere();
  }

  /** The recording, or nothing if it is still being made. */
  get(name) {
    const found = this.made.get(name);
    if (!found) this.ask(name);
    return found;
  }

  /** Resolves when all of them are there. */
  ready(names) {
    this.ask(...names);
    return Promise.all(names.map(name => this.made.has(name) || new Promise(done => this.waiting.set(name, [...this.waiting.get(name) ?? [], done]))));
  }

  keep({ name, rate, loop, channels }) {
    const buffer = new AudioBuffer({ length: channels[0].length, numberOfChannels: channels.length, sampleRate: rate });
    channels.forEach((channel, i) => buffer.copyToChannel(channel, i));
    this.made.set(name, { buffer, loop });
    for (const done of this.waiting.get(name) ?? []) done(true);
    this.waiting.delete(name);
  }

  /** No worker? Then do it here, one recording at a time with a pause after each. */
  workHere() {
    this.worker = null;
    this.todo = [...this.asked].filter(name => !this.made.has(name));
    this.nextHere();
  }
  nextHere() {
    if (this.busy || !this.todo?.length) return;
    this.busy = true;
    import('./make.js').then(({ make }) => {
      const step = () => {
        const name = this.todo.shift();
        if (name) this.keep({ name, ...make(name) });
        if (this.todo.length) setTimeout(step, 16); else this.busy = false;
      };
      step();
    });
  }

  dispose() { this.worker?.terminate(); this.made.clear(); }
}
