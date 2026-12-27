// What happens in the places, heard from where it happens. The modules in ../places and ../toys play these by name: play('ding', { at, volume, pitch }).
import { Loop } from './desk.js';
import { recorded } from './ensemble.js';
import { clamp, hertz, mix } from './numbers.js';
import { ANYWHERE, STEP } from './song.js';
import { VOICES } from './voices.js';

/**
 * loud: how loud it is right here. far: after how many meters half of that is left. hall: how much the hall answers.
 * kinds: how many recordings there are of it, one of them is picked. loose: a little higher or lower every time. The others are in tune with the music.
 * timed: it is a note of the music, and waits for the next sixteenth.
 * box: it has no recording of its own, it is played on the music box: a list of [note, how many sixteenths later].
 */
const PLACES = {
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
/** The same for the six cities of the first chapter. */
const CITIES = {
  shutter: { loud: .26, far: 8, hall: .15 },
  phone: { loud: .15, far: 12, hall: .3 },
  omnibus: { loud: .19, far: 16, hall: .35 },
  bigben: { loud: .34, far: 40, hall: .7 },
  rocket: { loud: .42, far: 40, hall: .45 },
  crackers: { loud: .32, far: 18, hall: .4 },
  riverboat: { loud: .20, far: 34, hall: .6 },
  steamclock: { loud: .16, far: 26, hall: .45 },
  seaplane: { loud: .17, far: 40, hall: .35 },
  cablecar: { loud: .20, far: 24, hall: .3 },
  trampoline: { loud: .30, far: 10, hall: .15, loose: true },
};
/** The same for the market: a counter, shutters, a slide of tin. And for the snow, where nothing is loud. voice: who plays the notes of the box, if it is not the music box. */
const STREET = {
  tally: { loud: .26, far: 18, hall: .25 },
  counting: { loud: .22, far: 18, hall: .25 },
  rollover: { loud: .42, far: 26, hall: .4 },
  chute: { loud: .30, far: 14, hall: .2 },
  slats: { loud: .27, far: 12, hall: .2, loose: true },
  rollgate: { loud: .24, far: 14, hall: .3 },
  register: { loud: .17, far: 14, hall: .35 },
  coil: { loud: .17, far: 9, hall: .15 },
  schoolbell: { loud: .15, far: 20, hall: .35 },
  van: { loud: .22, far: 14, hall: .2, loose: true },
};
const SNOW = {
  knock: { loud: .36, far: 11, hall: .2, loose: true },
  leaves: { loud: .30, far: 10, hall: .25 },
  icesong: { loud: .26, far: 24, hall: .6 },
  floe: { loud: .20, far: 10, hall: .4, loose: true, kinds: 3 },
  howl: { loud: .16, far: 60, hall: .85, loose: true, kinds: 2 },
  flump: { loud: .36, far: 12, hall: .2, loose: true },
  hushed: { loud: .15, far: 12, hall: .5 },
  second: { loud: .10, far: 6, hall: .3, kinds: 2 },
  light: { loud: .22, far: 30, hall: .6, box: [[69, 0]], voice: 'kantele' },
  lights: { loud: .15, far: 60, hall: .7, box: [[69, 0], [74, 3], [76, 6], [78, 9], [81, 14]], voice: 'kantele' },
};
/** The same for the mountains, where the rock says everything once more, and for the city behind them. */
const HEIGHTS = {
  glacier: { loud: .34, far: 60, hall: .6, loose: true },
  echo: { loud: .22, far: 60, hall: .95, recording: 'horn' },
  medals: { loud: .15, far: 12, hall: .3, loose: true },
  closing: { loud: .36, far: 60, hall: .5 },
  honk: { loud: .17, far: 26, hall: .45, kinds: 2 },
  cabdoor: { loud: .32, far: 16, hall: .3 },
  pull: { loud: .26, far: 24, hall: .3 },
  steam: { loud: .17, far: 12, hall: .25, loose: true },
  pages: { loud: .20, far: 12, hall: .2, loose: true },
};
/** The same for everything to play with. Nobody meets it before the camera has landed behind the car, so it is recorded after all the rest. */
const TOYS = {
  boing: { loud: .39, far: 10, hall: .2, loose: true, kinds: 2 },
  whoosh: { loud: .26, far: 14, hall: .25, loose: true, kinds: 2 },
  squeak: { loud: .105, far: 8, hall: .2, loose: true, kinds: 3 },
  ratchet: { loud: .37, far: 10, hall: .2, recording: 'winch' },
  toot: { loud: .11, far: 10, hall: .3 },
  thud: { loud: .41, far: 14, hall: .3, loose: true, kinds: 2 },
  slideup: { loud: .075, far: 8, hall: .3 },
  slidedown: { loud: .07, far: 8, hall: .3 },
  note: { loud: .17, far: 10, hall: .35, box: [[74, 0]] },
  claps: { loud: .31, far: 12, hall: .35, loose: true },
  zip: { loud: .30, far: 8, hall: .15, loose: true },
  bubble: { loud: .23, far: 8, hall: .3, loose: true, kinds: 3 },
  whirr: { loud: .145, far: 8, hall: .15 },
  crunch: { loud: .30, far: 10, hall: .15, loose: true, kinds: 3 },
  quack: { loud: .16, far: 8, hall: .25, loose: true, kinds: 2 },
  gust: { loud: .21, far: 14, hall: .2, loose: true },
  clack: { loud: .46, far: 8, hall: .15, loose: true, kinds: 3 },
  plink: { loud: .45, far: 8, hall: .25, loose: true },
  tape: { loud: .41, far: 8, hall: .15, loose: true, kinds: 2 },
  fold: { loud: .22, far: 10, hall: .2, loose: true },
  rip: { loud: .30, far: 8, hall: .15, loose: true, kinds: 2 },
  fump: { loud: .39, far: 12, hall: .2, loose: true },
  rub: { loud: .165, far: 8, hall: .12, kinds: 2 },
  pencil: { loud: .14, far: 8, hall: .12, loose: true, kinds: 3 },
  hammer: { loud: .50, far: 10, hall: .25, loose: true, kinds: 3 },
  tick: { loud: .32, far: 8, hall: .3, recording: 'clock' },
  rumble: { loud: .36, far: 14, hall: .25, loose: true },
  step: { loud: .23, far: 6, hall: .1, loose: true, kinds: 3 },
  bicycle: { loud: .14, far: 10, hall: .35 },
  purr: { loud: .18, far: 5, hall: .08 },
  snore: { loud: .24, far: 7, hall: .15 },
  sneeze: { loud: .37, far: 8, hall: .2, loose: true },
  splash: { loud: .33, far: 14, hall: .3, loose: true, recording: 'plunge', kinds: 2 },
  rewind: { loud: .165, far: 14, hall: .15 },
  powerdown: { loud: .175, far: 16, hall: .3 },
  powerup: { loud: .20, far: 16, hall: .3 },
  ice: { loud: .10, far: 25, hall: .9, loose: true, recording: 'pond' },
  twinkle: { loud: .09, far: 14, hall: .5, box: [[81, 0], [86, .5], [90, 1.5]], timed: true },
};
/** The city and the summit behind it. A day of the week and the shop are notes of the music. */
const CITY = {
  relay: { loud: .20, far: 16, hall: .35, loose: true },
  weekday: { loud: .26, far: 22, hall: .5 },
  rollers: { loud: .20, far: 14, hall: .25 },
  storefront: { loud: .50, far: 34, hall: .6 },
  turning: { loud: .24, far: 12, hall: .3 },
};
/** The street in Texas. The phones, the board and the small bells are notes of the music, the voice of the machine is one recording for each of its lines, see speech.js. */
const TEXAS = {
  rap: { loud: .34, far: 13, hall: .22, loose: true, kinds: 3 },
  porch: { loud: .20, far: 26, hall: .5, box: [[62, 0]], voice: 'kantele' },
  rings: { loud: .10, far: 13, hall: .3, kinds: 3, timed: true },
  street: { loud: .30, far: 34, hall: .4, timed: true },
  million: { loud: .46, far: 34, hall: .4 },
  runs: { loud: .13, far: 30, hall: .5, timed: true },
  tank: { loud: .34, far: 26, hall: .5, loose: true },
  sheet: { loud: .30, far: 14, hall: .35, loose: true, kinds: 3 },
  hello: { loud: .30, far: 12, hall: .12 }, no: { loud: .30, far: 12, hall: .12 }, goodbye: { loud: .30, far: 12, hall: .12 }, tuesday: { loud: .30, far: 12, hall: .12 }, ants: { loud: .30, far: 10, hall: .12 },
};
/** The hall beside the road, its power, and the billboard before it. */
const HALL = {
  goesout: { loud: .17, far: 22, hall: .3 },
  blackout: { loud: .54, far: 60, hall: .5 },
  asks: { loud: .15, far: 14, hall: .5 },
  comesback: { loud: .20, far: 22, hall: .35 },
  presents: { loud: .26, far: 40, hall: .5 },
  booked: { loud: .13, far: 34, hall: .5 },
  trophy: { loud: .20, far: 26, hall: .45 },
  floodlight: { loud: .42, far: 60, hall: .5 },
  applause: { loud: .60, far: 40, hall: .4 },
  key: { loud: .26, far: 8, hall: .15, loose: true, kinds: 3 },
  lamp: { loud: .20, far: 26, hall: .35, kinds: 5 },
  brakes: { loud: .16, far: 14, hall: .2 },
};
const THINGS = { ...PLACES, ...CITIES, ...STREET, ...SNOW, ...HEIGHTS, ...TEXAS, ...HALL, ...CITY, ...TOYS };
/** Up to which meter of the road one hears what. */
const ALONG = [[132, CITIES], [210, PLACES], [300, STREET], [525, SNOW], [828, HEIGHTS], [925, TEXAS], [1160, HALL], [Infinity, CITY]];
/** The names of all recordings in a table. */
const needed = things => Object.entries(things).flatMap(([name, { recording = name, kinds, box }]) => {
  if (box) return [];
  return kinds ? Array.from({ length: kinds }, (_, i) => `${recording}:${i}`) : recording;
});
const MORE = ['pop', 'finish', 'roll'];                // these are more than one recording, each has its own method below
const BLINK = .08;                                     // seconds. The same thing twice in a blink is one thing

export class Spots {
  constructor(desk, music, around) {
    Object.assign(this, { desk, music, around, last: {} });
    this.track = new Loop(desk, 'track', desk.world, { hall: .15, ease: .2 });
  }

  static get names() { return [...Object.keys(THINGS), ...MORE]; }
  static get recordings() { return [...needed(PLACES), 'track', ...needed(CITIES), ...needed(STREET), ...needed(SNOW), ...needed(HEIGHTS), ...needed(TEXAS), ...needed(HALL), ...needed(CITY), ...needed(TOYS)]; }

  /**
   * The car is at road meter s. The recordings are made in the order of the road and take their time, so who jumps ahead on the map would hear nothing there.
   * What belongs to a new part of the road is made before everything else.
   */
  near(s) {
    const [, things] = ALONG.find(([to]) => s < to);
    if (this.here && this.here !== things) this.desk.shelf.ask(...needed(things));
    this.here = things;
  }

  /** at: a point { x, y, z }, without one it is right here, and pan tells the side. volume and pitch: 1 is as it was meant. seconds: only for what rolls. */
  play(name, { at, volume = 1, pitch = 1, pan, seconds } = {}) {
    const { desk, last, music } = this, { now } = desk, thing = name === 'note' ? name + Math.round(12 * Math.log2(pitch)) : name;             // different notes are a chord
    if (now - last[thing] < BLINK) return;
    last[thing] = now;
    if (MORE.includes(name)) this[name](at, volume, seconds);
    if (!THINGS[name]) return;
    const { loud, far, hall, recording = name, kinds, loose, timed, box, voice } = THINGS[name];
    if (loose) pitch *= mix(.94, 1.07, Math.random());
    if (name === 'check') pitch *= hertz(ANYWHERE[Math.floor(Math.random() * ANYWHERE.length)]) / 1760;                        // the bell is an A
    const how = { ...this.heard(at, far, volume * loud, pan), pitch, hall, when: timed ? music.soon : now };
    if (box) for (const [note, late] of box) this.pluck(note, { ...how, when: how.when + late * STEP }, voice);
    else desk.play(kinds ? `${recording}:${Math.floor(Math.random() * kinds)}` : recording, how);
  }

  /** One note of the music box, or of another voice, from the recordings that the music has of it. What is higher or lower than those is played faster or slower. */
  pluck(note, how, voice = 'toy') {
    const { desk } = this, own = note + 12 * Math.log2(clamp(how.pitch, .25, 4)), from = recorded(clamp(Math.round(own), ...VOICES[voice].range), desk.light);
    desk.play(`${voice}:${from}`, { ...how, pitch: 2 ** ((own - from) / 12) });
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
