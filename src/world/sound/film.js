// The film of the first flight, see ../film.js: paint runs over the island, a ship calls on the river, the big clock strikes as the camera passes it, and the morning comes.
// The music knows its part too, see score() in music.js. The picture never waits: what is not ready for its moment is left out, so nothing comes late.
import { clamp, mix } from './numbers.js';
import { BEAT, WAVE } from './song.js';

/** scene: see ../film.js. at: the second of that scene. A cue comes on the beat that is closest to it. join: this one can also be entered in the middle, for so many seconds. */
const CUES = [
  { scene: 'dawn', at: .3, name: 'wave', volume: .22, rise: .3, join: WAVE / 2 },
  { scene: 'dawn', at: 2.3, name: 'riverboat', volume: .15, dull: 2400, pan: .1 },
  { scene: 'home', at: .75, name: 'bigben', volume: .20, dull: 5200, pan: -.3 },
  { scene: 'home', at: 3.7, name: 'dawn', volume: .26 },
];
const CUTS = ['whoosh:0', 'whoosh:1'], STROKE = .16;   // the brush that paints the next scene over the last one, and how loud it is
const WIND = [.6, 1.1], FAST = [12, 125];              // how strong the wind is, and the speeds of the camera in m/s that belong to it
const HOME = 3.4;                                      // the second of the last scene in which the camera has reached the two cars, see ../film.js
const HIGH = [6, 50];                                  // meters above the car where the island begins to sound far away, and where it does completely
const LANDS = 1.6;                                     // seconds from there until it stands behind the car
const SKIP = .06;                                      // seconds, and after four times as many nothing is heard any more
const FAR = 4 / 3;                                     // so far away the car is not heard at all, see ride.js
const OVER = 15;                                       // meters: the ear is so much higher than the camera, then what is on the ground stays in the background
const NOWHERE = { x: 1e4, y: 0, z: 1e4, yaw: 0 };
const share = (v, [from, to]) => clamp((v - from) / (to - from), 0, 1);

export class Film {
  constructor(desk, music) {
    Object.assign(this, { desk, music, picture: null, last: null, cues: [], home: 0, from: 0, cuts: 0 });
    this.out = desk.to(desk.music, 0);
    desk.echo(this.out, .5);
  }

  /** What it needs, in the order it is needed. */
  static recordings(light) { return [...light > 1 ? [] : ['wave'], 'wind', 'riverboat', ...CUTS, 'bigben', 'dawn']; }

  /** In every picture of the film. Whoever stops calling this has ended it. camera: see three.js. */
  show(t, { position: { x, y, z }, matrixWorld: { elements } }, scene) {
    const yaw = Math.atan2(-elements[2], elements[0]);
    if (Number.isFinite(t + x + y + z + yaw)) this.picture = { t, x, y, z, yaw, scene };
  }

  /** In every picture. Returns nothing if no film is running. Otherwise what is different then: where the ear is, how far away the car and the island are, and the wind. */
  play(car) {
    const { desk, picture, last } = this;
    this.picture = null;
    if (!picture) return last && this.end();
    if (!last) this.begin();
    const { t, x, y, z } = this.last = picture, speed = t > last?.t ? Math.hypot(x - last.x, y - last.y, z - last.z) / (t - last.t) : 0;
    if (picture.scene !== last?.scene) { this.from = t; if (last) desk.play(CUTS[++this.cuts % 2], { volume: STROKE, to: this.out }); }
    this.cues = this.cues.filter(cue => cue.scene !== picture.scene || this.waits(cue, t - this.from));
    if (picture.scene === 'home' && t - this.from > HOME) this.home ||= t;
    if (this.home) return { car: FAR * (1 - this.landed) };
    // The sea and the machines are heard from up here. A phone would have to make and to play them for two seconds, so there it is only the wind.
    return { ear: desk.light ? NOWHERE : { ...picture, y: y + OVER }, car: FAR, far: share(y - car.y, HIGH), wind: mix(...WIND, share(speed, FAST)) };
  }

  /** From 0, at the cars, to 1, behind the own one. */
  get landed() { return this.home && share(this.last.t - this.home, [0, LANDS]); }

  begin() {
    this.cues = CUES.filter(({ name }) => Film.recordings(this.desk.light).includes(name));
    this.home = 0;
    this.desk.ease(this.out.gain, 1, .01);
    this.music.score();
  }

  /** Plays a cue when its moment has come. Returns whether it is still to come. */
  waits({ at, join, name, ...how }, t) {
    const { desk, music, out: to } = this, since = t - at;
    if (join) return since < 0 || (since < join && !desk.play(name, { ...how, to, from: since }));
    if (since < -BEAT / 2) return true;
    if (since < 0) desk.play(name, { ...how, to, when: music.next - Math.floor((music.next - desk.now) / BEAT) * BEAT });
    return false;
  }

  /** The last notes fade away by themselves. But whoever has skipped the film does not want to hear any more of it. */
  end() {
    if (this.landed < 1) this.desk.ease(this.out.gain, 0, SKIP);
    this.last = null;
  }
}
