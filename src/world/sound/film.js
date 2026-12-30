// A single chime over the London reveal, followed by the sounds of the road.
import { OPENING_SECONDS } from '../film.js';
import { clamp, mix } from './numbers.js';

/** scene: see ../film.js. at: the second of that scene. */
const CUES = [
  { scene: 'home', at: .37, name: 'bigben', volume: .105, dull: 3100, pan: -.16 },
];
const WIND = [.17, .33], FAST = [12, 125];              // how strong the wind is, and the speeds of the camera in m/s that belong to it
const HIGH = [6, 50];                                  // meters above the car where the island begins to sound far away, and where it does completely
const LANDS = 1.6;                                     // seconds from there until it stands behind the car
const SKIP = .06;                                      // seconds, and after four times as many nothing is heard any more
const FAR = 4 / 3;                                     // so far away the car is not heard at all, see ride.js
const OVER = 15;                                       // meters: the ear is so much higher than the camera, then what is on the ground stays in the background
const share = (v, [from, to]) => clamp((v - from) / (to - from), 0, 1);

export class Film {
  constructor(desk) {
    Object.assign(this, { desk, picture: null, last: null, cues: [], home: 0, from: 0 });
    this.out = desk.to(desk.world, 0);
    desk.echo(this.out, .5);
  }

  /** What it needs, in the order it is needed. */
  static get recordings() { return ['wind', 'bigben']; }

  /** In every picture of the film. Whoever stops calling this has ended it. camera: see three.js. */
  show(t, { position: { x, y, z }, matrixWorld: { elements } }, scene) {
    const yaw = Math.atan2(-elements[2], elements[0]);
    if (Number.isFinite(t + x + y + z + yaw)) this.picture = { t, x, y, z, yaw, scene };
  }

  /** In every picture. Returns nothing if no film is running. Otherwise what is different then: where the ear is, how far away the car and the island are, and the wind. */
  play(car) {
    const { picture, last } = this;
    this.picture = null;
    if (!picture) return last && this.end();
    if (!last) this.begin();
    const { t, x, y, z } = this.last = picture, speed = last?.scene === picture.scene && t > last.t ? Math.hypot(x - last.x, y - last.y, z - last.z) / (t - last.t) : 0;
    if (picture.scene !== last?.scene) this.from = t;
    this.cues = this.cues.filter(cue => cue.scene !== picture.scene || this.waits(cue, t - this.from));
    if (picture.scene === 'home' && t > OPENING_SECONDS - LANDS - .14) this.home ||= t;
    if (this.home) return { car: FAR * (1 - this.landed) };
    return { ear: { ...picture, y: y + OVER }, car: FAR, far: share(y - car.y, HIGH), wind: mix(...WIND, share(speed, FAST)) };
  }

  /** From 0, at the cars, to 1, behind the own one. */
  get landed() { return this.home && share(this.last.t - this.home, [0, LANDS]); }

  begin() {
    this.cues = CUES;
    this.home = 0;
    this.desk.ease(this.out.gain, 1, .01);
  }

  /** Plays a cue when its moment has come. Returns whether it is still to come. */
  waits({ at, name, ...how }, t) {
    const { desk, out: to } = this, since = t - at;
    if (since < 0) return true;
    if (since < .25) desk.play(name, { ...how, to });
    return false;
  }

  /** Let the last sound fade away. But whoever has skipped the film does not want to hear any more of it. */
  end() {
    if (this.landed < 1) this.desk.ease(this.out.gain, 0, SKIP);
    this.last = null;
  }
}
