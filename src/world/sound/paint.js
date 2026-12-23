// The island is a drawing that gets painted while you drive. This makes both audible: a pencil on paper, and loose brushes on canvas, always in the key of the music.
import { hertz, mix } from './numbers.js';
import { BEAT, STEP } from './song.js';

const LINES = 6, BRUSHES = 8;                          // how many recordings of each there are
const LIFT = [1, 3, 2, 1];                              // strokes on every beat of the lift: the brush is dipped, then the paint runs away from the car
const NOTES = [59, 62, 65, 68, 71, 74, 77, 80];        // the breath is recorded on these, everything in between is played a little faster or slower
const { random } = Math;

export class Paint {
  constructor(desk, music) {
    Object.assign(this, { desk, music, fresh: 1, last: -9, rest: 0, drawn: -9, waiting: 0, number: 0, finished: false });
    this.canvas = desk.to(desk.music, 1);
    music.hear = beat => this.beat(beat);
  }

  static get recordings() {
    const some = (name, n) => Array.from({ length: n }, (_, i) => `${name}:${i}`);
    return [...some('draw', LINES), ...some('brush', BRUSHES), ...NOTES.map(note => `breath:${note}`), 'wave', 'dawn'];
  }

  /** A pencil draws long lines, one after the other. amount: from 0, one line far away, to 1, a hand that draws a whole house. */
  draw(amount = .5) {
    const { desk, music } = this, { now } = desk;
    if (now - this.drawn < .4) return;
    this.drawn = now;
    let when = music.soon, side = random() < .5 ? -1 : 1;
    for (let lines = amount < .3 ? 1 : 1 + Math.round(amount * 3); lines > 0; lines--, side = -side) {
      const line = desk.play(`draw:${Math.floor(random() * LINES)}`, {
        when, volume: mix(.03, .20, amount) * mix(.6, 1, random()), pitch: mix(.85, 1.35, random()), pan: side * mix(.1, .6, random()),
        dull: mix(2200, 7500, amount), hall: mix(.6, .2, amount), to: this.canvas,
      });
      if (!line) return;
      when += STEP * Math.ceil(line.buffer.duration / line.playbackRate.value / STEP);            // the hand sets off again on the next sixteenth
    }
  }

  /** Paint arrives somewhere. The brush is heard at once, the notes swell up and are fullest on the next beat. amount: from 0, a touch, to 1, a whole place. */
  paint(amount = .5) {
    const { now } = this.desk, passed = now - this.last;
    if (passed < .6 || (amount < .5 && passed < this.rest)) return;                               // while the car drives, paint arrives all the time. The brush needs a rest
    this.fresh = Math.min(1, this.fresh + passed / 25);                                           // and often in a row it gets quieter, so that nobody gets tired of it
    this.last = now;
    this.rest = mix(2.5, 6, random());
    for (let i = Math.round(amount * 2.4); i >= 0; i--) this.stroke(now + i * mix(.2, .42, random()), mix(.3, 1, amount) * this.fresh);
    this.waiting = Math.max(this.waiting, amount * this.fresh);
    this.fresh *= .82;
  }

  /** The camera rises from the summit, and two seconds later the first daylight runs over the sea and the island. */
  dawn() {
    const { desk, music } = this, at = music.next + Math.round((desk.now + 2.1 - music.next) / BEAT) * BEAT;
    desk.play('dawn', { when: at, volume: .36, hall: .5, to: this.canvas });
  }

  /** One pull of the brush. */
  stroke(when, loud, hall = .3) {
    this.number = (this.number + 1 + Math.floor(random() * (BRUSHES - 1))) % BRUSHES;              // never the same twice in a row
    this.desk.play(`brush:${this.number}`, {
      when, volume: .17 * loud * mix(.7, 1, random()), pitch: mix(.78, 1.22, random()), pan: (random() - .5) * .7, hall, to: this.canvas,
    });
  }

  /** The music tells every beat that it is about to play. climb: 0 to 1 while everything rises to the summit, otherwise nothing. */
  beat({ at, chord, climb }) {
    const { desk } = this;
    if (climb !== undefined) {                                                                    // the whole island is being painted, all the way to the horizon. That happens only once
      const strokes = this.finished ? 0 : LIFT[climb * 4];
      for (let i = 0; i < strokes; i++) this.stroke(Math.max(at - .3 + i * BEAT / strokes, desk.now), climb ? 1.3 - climb : .5, mix(.2, 1, climb));
      if (!climb && !this.finished) desk.play('wave', { when: at + BEAT, volume: .24, hall: .3, to: this.canvas });
      this.finished ||= climb === .75;
      this.waiting = mix(.45, 1.1, climb);
    }
    if (!this.waiting) return;
    const tones = chord.top.map(note => note - (random() < .35 ? 12 : 24)).sort(() => random() - .5).slice(0, 1 + Math.round(this.waiting * 2.4));
    for (const tone of tones) {
      const from = NOTES.reduce((a, b) => Math.abs(b - tone) < Math.abs(a - tone) ? b : a);
      desk.play(`breath:${from}`, {
        when: Math.max(at - BEAT + random() * .04, desk.now), volume: .055 * mix(.5, 1.1, this.waiting) * mix(.8, 1, random()),
        pitch: hertz(tone) / hertz(from), hall: .5, to: this.canvas,
      });
    }
    this.waiting = 0;
  }
}
