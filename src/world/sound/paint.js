// The island is a drawing that gets painted while you drive. This makes both audible: a pencil on paper, and loose brushes on canvas, always in the key of the music.
import { hertz, mix } from './tools.js';

const STEP = .1875;                                    // a sixteenth
const LINES = 6, BRUSHES = 8;                          // how many recordings of each there are
const NOTES = [59, 62, 65, 68, 71, 74, 77, 80];        // the breath is recorded on these, everything in between is played a little faster or slower

export class Paint {
  constructor(desk, music) {
    Object.assign(this, { desk, music, fresh: 1, last: -9, drawn: -9, waiting: 0, number: 0 });
    this.canvas = desk.to(desk.music, 1);
    music.hear = beat => this.beat(beat);
  }

  static get recordings() { return [...Array.from({ length: LINES }, (_, i) => `draw:${i}`), ...Array.from({ length: BRUSHES }, (_, i) => `brush:${i}`), ...NOTES.map(note => `breath:${note}`)]; }

  /** A pencil draws long lines. amount: from 0, one line far away, to 1, a hand that draws a whole house. */
  draw(amount = .5) {
    const { desk, music } = this, { now } = desk;
    if (now - this.drawn < .4) return;
    this.drawn = now;
    let when = music.soon, side = Math.random() < .5 ? -1 : 1;
    for (let lines = amount < .3 ? 1 : 1 + Math.round(amount * 4); lines > 0; lines--, side = -side) {
      desk.play(`draw:${Math.floor(Math.random() * LINES)}`, { when, volume: mix(.03, .15, amount) * mix(.6, 1, Math.random()), pitch: mix(.8, 1.2, Math.random()), pan: side * mix(.1, .65, Math.random()), dull: mix(2200, 7500, amount), hall: mix(.6, .2, amount), to: this.canvas });
      when += STEP * (Math.random() < .4 ? 2 : 3);
    }
  }

  /** Paint arrives somewhere. The brush is heard at once, the notes swell up and are fullest on the next beat. amount: from 0, a touch, to 1, a whole place. */
  paint(amount = .5) {
    const { now } = this.desk;
    this.fresh = Math.min(1, this.fresh + (now - this.last) / 25);                                // often in a row it gets quieter, so that nobody gets tired of it
    if (now - this.last < .6) { this.waiting = Math.max(this.waiting, amount * this.fresh * .5); return; }
    this.last = now;
    for (let i = Math.round(amount * 2.4); i >= 0; i--) this.stroke(now + i * mix(.2, .42, Math.random()), mix(.3, 1, amount) * this.fresh);
    this.waiting = Math.max(this.waiting, amount * this.fresh);
    this.fresh *= .82;
  }

  /** One pull of the brush. */
  stroke(when, loud) {
    this.number = (this.number + 1 + Math.floor(Math.random() * (BRUSHES - 1))) % BRUSHES;         // never the same twice in a row
    this.desk.play(`brush:${this.number}`, { when, volume: .17 * loud * mix(.7, 1, Math.random()), pitch: mix(.78, 1.22, Math.random()), pan: (Math.random() - .5) * .7, hall: .3, to: this.canvas });
  }

  /** The music tells every beat that it is about to play. climb: 0 to 1 while everything rises to the summit, otherwise nothing. */
  beat({ at, chord, climb }) {
    if (climb !== undefined) {                                                                    // the whole island is being painted: more and more brushes, on every beat
      for (let i = 0; i <= climb * 2.2; i++) this.stroke(Math.max(at - .5 + i * .23, this.desk.now), mix(.35, 1.1, climb));
      this.waiting = mix(.45, 1.1, climb);
    }
    if (!this.waiting) return;
    const { desk } = this, tones = chord.top.map(note => note - (Math.random() < .35 ? 12 : 24)).sort(() => Math.random() - .5).slice(0, 1 + Math.round(this.waiting * 2.4));
    for (const tone of tones) {
      const from = NOTES.reduce((a, b) => Math.abs(b - tone) < Math.abs(a - tone) ? b : a);
      desk.play(`breath:${from}`, { when: Math.max(at - .75 + Math.random() * .04, desk.now), volume: .055 * mix(.5, 1.1, this.waiting) * mix(.8, 1, Math.random()), pitch: hertz(tone) / hertz(from), hall: .5, to: this.canvas });
    }
    this.waiting = 0;
  }
}
