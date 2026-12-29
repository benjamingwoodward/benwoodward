// The island is a drawing that gets painted while you drive. This makes both audible: a pencil on paper, and loose brushes on canvas.
import { mix } from './numbers.js';

const LINES = 6, BRUSHES = 8;                          // how many recordings of each there are
const { random } = Math;

export class Paint {
  constructor(desk) {
    Object.assign(this, { desk, fresh: 1, last: -9, rest: 0, drawn: -9, number: 0 });
    this.canvas = desk.to(desk.touch, .65);
  }

  static get recordings() {
    const some = (name, n) => Array.from({ length: n }, (_, i) => `${name}:${i}`);
    return [...some('draw', LINES), ...some('brush', BRUSHES), 'wave'];
  }

  /** A pencil draws long lines, one after the other. amount: from 0, one line far away, to 1, a hand that draws a whole house. */
  draw(amount = .5) {
    const { desk } = this, { now } = desk;
    if (now - this.drawn < .4) return;
    this.drawn = now;
    let when = now, side = random() < .5 ? -1 : 1;
    for (let lines = amount < .3 ? 1 : 1 + Math.round(amount * 3); lines > 0; lines--, side = -side) {
      const line = desk.play(`draw:${Math.floor(random() * LINES)}`, {
        when, volume: mix(.03, .20, amount) * mix(.6, 1, random()), pitch: mix(.85, 1.35, random()), pan: side * mix(.1, .6, random()),
        dull: mix(2200, 7500, amount), hall: mix(.6, .2, amount), to: this.canvas,
      });
      if (!line) return;
      when += line.buffer.duration / line.playbackRate.value + .09;
    }
  }

  /** Paint arrives somewhere. The brush is heard at once. amount: from 0, a touch, to 1, a whole place. */
  paint(amount = .5) {
    const { now } = this.desk, passed = now - this.last;
    if (passed < .6 || (amount < .5 && passed < this.rest)) return;                               // while the car drives, paint arrives all the time. The brush needs a rest
    this.fresh = Math.min(1, this.fresh + passed / 25);                                           // and often in a row it gets quieter, so that nobody gets tired of it
    this.last = now;
    this.rest = mix(2.5, 6, random());
    for (let i = Math.round(amount * 2.4); i >= 0; i--) this.stroke(now + i * mix(.2, .42, random()), mix(.3, 1, amount) * this.fresh);
    this.fresh *= .82;
  }

  /** The camera rises from the summit, and two seconds later the first daylight runs over the sea and the island. */
  dawn() {
    this.desk.play('wave', { volume: .18, hall: .15, to: this.canvas });
  }

  /** One pull of the brush. */
  stroke(when, loud, hall = .3) {
    this.number = (this.number + 1 + Math.floor(random() * (BRUSHES - 1))) % BRUSHES;              // never the same twice in a row
    this.desk.play(`brush:${this.number}`, {
      when, volume: .17 * loud * mix(.7, 1, random()), pitch: mix(.78, 1.22, random()), pan: (random() - .5) * .7, hall, to: this.canvas,
    });
  }
}
