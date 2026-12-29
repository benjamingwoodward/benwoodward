// The pencil on the opening drawing and the wave at dawn.
import { mix } from './numbers.js';

const LINES = 6;
const { random } = Math;

export class Paint {
  constructor(desk) {
    this.desk = desk;
    this.drawn = -9;
    this.canvas = desk.to(desk.touch, .65);
  }

  static get recordings() {
    return [...Array.from({ length: LINES }, (_, i) => 'draw:' + i), 'wave'];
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

  /** The camera rises from the summit, and two seconds later the first daylight runs over the sea and the island. */
  dawn() {
    this.desk.play('wave', { volume: .18, hall: .15, to: this.canvas });
  }
}
