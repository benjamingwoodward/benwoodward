// What happens in the places, heard from where it happens. The modules in ../places play these by name: play('ding', { at, volume, pitch }).
import { Loop } from './desk.js';
import { clamp, hertz, mix } from './numbers.js';
import { ANYWHERE } from './song.js';

/**
 * loud: how loud it is right here. far: after how many meters half of that is left. hall: how much the hall answers.
 * kinds: how many recordings there are of it, one of them is picked. loose: a little higher or lower every time. The others are in tune with the music.
 * timed: it is a note of the music, and waits for the next sixteenth.
 */
const THINGS = {
  bell: { loud: .30, far: 14, hall: .8, recording: 'bell:59' },
  ship: { loud: .26, far: 25, hall: .8, timed: true },
  hooves: { loud: .46, far: 8, hall: .15, loose: true, kinds: 2 },
  wings: { loud: .34, far: 8, hall: .2, loose: true },
  cluck: { loud: .19, far: 8, hall: .15, loose: true, kinds: 3 },
  drip: { loud: .29, far: 8, hall: .5, loose: true },
  fill: { loud: .11, far: 8, hall: .5 },
  creak: { loud: .30, far: 8, hall: .2, loose: true, kinds: 3 },
  cloth: { loud: .25, far: 8, hall: .2, loose: true },
  latch: { loud: .36, far: 8, hall: .25, loose: true },
  rustle: { loud: .40, far: 14, hall: .2, loose: true, kinds: 3 },
  plop: { loud: .32, far: 14, hall: .4, loose: true, kinds: 3 },
  parcel: { loud: .46, far: 8, hall: .2, loose: true },
  stamp: { loud: .28, far: 8, hall: .15 },
  servo: { loud: .09, far: 8, hall: .2, kinds: 7 },
  claw: { loud: .60, far: 10, hall: .25, loose: true },
  printer: { loud: .21, far: 8, hall: .15 },
  print: { loud: .22, far: 8, hall: .15 },
  crackle: { loud: .34, far: 7, hall: .15, loose: true, kinds: 4 },
  drone: { loud: .125, far: 9, hall: .2 },
  chirp: { loud: .095, far: 8, hall: .35, kinds: 3, timed: true },
  ding: { loud: .105, far: 9, hall: .4, timed: true },
  check: { loud: .065, far: 8, hall: .6, recording: 'ding', timed: true },
};
const MORE = ['pop', 'finish', 'roll'];                // these are more than one recording, each has its own method below
const BLINK = .08;                                     // seconds. The same thing twice in a blink is one thing

export class Spots {
  constructor(desk, music, around) {
    Object.assign(this, { desk, music, around, last: {} });
    this.track = new Loop(desk, 'track', desk.world, { hall: .15, ease: .2 });
  }

  static get names() { return [...Object.keys(THINGS), ...MORE]; }
  static get recordings() {
    const names = Object.entries(THINGS).flatMap(([name, { recording = name, kinds }]) => kinds ? Array.from({ length: kinds }, (_, i) => `${name}:${i}`) : recording);
    return [...names, 'track'];
  }

  /** at: a point { x, y, z }, without one it is right here, and pan tells the side. volume and pitch: 1 is as it was meant. seconds: only for what rolls. */
  play(name, { at, volume = 1, pitch = 1, pan, seconds } = {}) {
    const { desk, last, music } = this, { now } = desk;
    if (now - last[name] < BLINK) return;
    last[name] = now;
    if (MORE.includes(name)) this[name](at, volume, seconds);
    if (!THINGS[name]) return;
    const { loud, far, hall, recording = name, kinds, loose, timed } = THINGS[name];
    if (loose) pitch *= mix(.94, 1.07, Math.random());
    if (name === 'check') pitch *= hertz(ANYWHERE[Math.floor(Math.random() * ANYWHERE.length)]) / 1760;                        // the bell is an A
    desk.play(kinds ? `${name}:${Math.floor(Math.random() * kinds)}` : recording, { ...this.heard(at, far, volume * loud, pan), pitch, hall, when: timed ? music.soon : now });
  }

  /** Further away means quieter and duller. */
  heard(at, far, volume, side = 0) {
    const [distance, pan] = at ? this.around.bearing(at.x, at.z, at.y) : [0, side];
    return { to: this.desk.world, volume: volume / (1 + distance / far), pan, dull: 9000 / (1 + distance / 16) };
  }

  /** A cannon full of paper. late: in seconds. side: further left or right. */
  pop(at, volume, late = 0, side = 0) {
    const { desk } = this, heard = this.heard(at, 14, volume), when = desk.now + late;
    desk.play('parcel', { ...heard, when, volume: .30 * heard.volume, pitch: 1.7 + late, pan: clamp(heard.pan + side, -1, 1), hall: .3 });
    desk.play(`rustle:${Math.floor(Math.random() * 3)}`, { ...heard, when: when + .04, volume: .26 * heard.volume, pitch: 1.15, hall: .3 });
  }
  /** The finish line: paper from all sides, and the people cheer. */
  finish(at, volume) {
    const { desk } = this;
    for (const [late, side] of [[0, -.6], [.09, 0], [.31, .6]]) this.pop(at, volume, late, side);
    desk.play('market', { ...this.heard(at, 14, .38 * volume), when: desk.now + .1, pitch: 1.3, hall: .3, rise: .5, fall: 2.2, seconds: 1.7 });
  }

  /** A soapbox car rolls down its track. Give it the point that moves: it is heard from there, as fast as it goes, for so many seconds at most. */
  roll(at, volume, seconds = 10) { if (at) this.rolling = { at, volume, until: this.desk.now + seconds, last: { ...at }, speed: 0 }; }
  /** Call in every frame, for what rolls. */
  update(dt) {
    const { rolling, track, desk } = this;
    if (!rolling) return;
    const { at, last, volume, until } = rolling, { x, y, z } = at, over = desk.now > until;
    const moved = Math.hypot(x - last.x, y - last.y, z - last.z) || 0;                              // 0 also for a point that is nowhere
    const speed = rolling.speed += (Math.min(moved / Math.max(dt, .001), 14) - rolling.speed) * Math.min(1, dt * 8);
    rolling.last = { x, y, z };
    const { volume: loud, pan } = this.heard(at, 8, .20 * volume);
    track.set(over ? 0 : loud * Math.min(1, speed / 4), clamp(speed / 5, .55, 1.8), pan);          // the boards are a meter long, and were recorded at 5 meters per second
    if (over && !track.source) this.rolling = null;
  }
}
