// The island around the car: where every sound comes from, how loud it is from here, and the birds that call now and then.
import { Loop } from './desk.js';
import { clamp, mix } from './numbers.js';
import { BEAT } from './song.js';

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Reads a value off a list of [meters along the road, value]. */
function along(list, s) {
  const i = list.findIndex(([at]) => at > s);
  if (i < 1) return list[i < 0 ? list.length - 1 : 0][1];
  const [a, from] = list[i - 1], [b, to] = list[i];
  return mix(from, to, (s - a) / (b - a));
}

/** The hour and the season at a point of the road, 0 to 1. The light tells the same story, see light.js. */
export const nightAt = s => smooth(285, 308, s) * (1 - smooth(433, 446, s));
export const winterAt = s => smooth(186, 198, s) * (1 - smooth(352, 366, s));
/** How much of it there is along the road: [meters, 0 to 1]. */
const WIND = [
  [0, .45], [30, .30], [70, .22], [130, .35], [165, .45], [200, .75], [228, .80], [246, .5], [287, .85], [305, .35], [350, .30], [395, .35], [432, .6], [448, 1.1], [1e9, 1.1],
];
const LEAVES = [[0, .1], [30, .5], [70, .7], [130, .7], [165, 1], [186, .8], [196, 0], [360, 0], [395, .5], [430, .4], [445, .1], [1e9, .1]];
const GULLS = [[0, 1], [30, .5], [60, .25], [220, .1], [250, .3], [285, .3], [1e9, .3]];
const BIRDS = [[0, .4], [30, 1], [130, .9], [165, .3], [190, 0], [436, 0], [446, .5], [1e9, .5]];
const OWLS = [[0, 0], [198, 0], [206, 1], [232, 1], [240, 0], [390, 0], [396, .8], [430, .8], [436, 0], [1e9, 0]];

/**
 * Things that stay where they are. at: names of places. near: this close it does not get louder. far: from here on it cannot be heard. timed: runs with the beat of the music.
 * also: a single sound that comes from there now and then: [name, how many kinds, seconds between them from, to, how loud].
 */
const SOURCES = [
  { name: 'lathe', at: ['shed'], near: 8, far: 40, loud: .10, timed: true, also: ['file', 3, 4, 10, .10] },
  { name: 'belt', at: ['redo', 'shop'], near: 8, far: 42, loud: .15, timed: true },
  { name: 'fire', at: ['west', 'sauna'], near: 5, far: 32, loud: .19, also: ['snap', 5, .3, 2.4, .16] },
  { name: 'market', at: ['market'], near: 8, far: 48, loud: .17 },
];
/** Single calls. every: seconds between them. away: meters. where: tells how much of it there is, 0 to 1. */
const CALLS = [
  { name: 'gull', kinds: 3, every: [6, 15], loud: .040, dull: 2400, away: [25, 60], where: ({ s, night, coast }) => (1 - night) * smooth(26, 8, coast) * along(GULLS, s) },
  { name: 'bird', kinds: 6, every: [2.5, 8], loud: .016, dull: 5200, away: [8, 30], where: ({ s, night, winter }) => (1 - night) * (1 - winter) * along(BIRDS, s) },
  { name: 'owl', kinds: 2, every: [16, 34], loud: .045, dull: 1500, away: [30, 60], where: ({ s }) => along(OWLS, s) },
  { name: 'crack', kinds: 3, every: [5, 13], loud: .055, dull: 3000, away: [6, 30], where: ({ frozen }) => smooth(16, 4, frozen) },
];

export class Around {
  /** music: machines keep time with it. info: see settle(). */
  constructor(desk, music, info) {
    this.desk = desk;
    this.music = music;
    this.ear = { x: 0, y: 0, z: 0, yaw: 0 };                       // the car, as soon as there is one
    this.settle(info);

    this.quiet = desk.filter({ type: 'lowpass', frequency: 12000, Q: .5 });                                       // snow swallows the high tones
    this.quiet.connect(desk.world);
    const long = 8 * BEAT, inTime = () => ((music.beat % 8 * BEAT - (music.next - desk.now)) % long + long) % long;                   // machines run in loops of two bars
    const open = (name, hall, options) => new Loop(desk, name, this.quiet, { hall, ease: .5, ...options });
    this.water = { sea: open('sea', .10), surf: open('sea', .10), river: open('river', .12), brook: open('brook', .14) };
    this.air = { wind: open('wind', .10), leaves: open('leaves', .10) };
    this.things = SOURCES.map(source => ({ ...source, sound: open(source.name, .22, source.timed && { from: inTime }), wait: 2, much: 0, side: 0 }));
    this.calls = CALLS.map(call => ({ ...call, wait: mix(...call.every, Math.random()) }));
    this.wait = 0;
  }

  /** What it needs at the start of the road. The rest is made when the car comes near. */
  static get recordings() { return ['sea', 'wind', 'gull:0', 'bird:0', 'bird:1', 'bird:2', 'leaves', 'gull:1', 'gull:2']; }

  /** info: island.json, for the places, the coast and the stream. */
  settle(info) {
    this.places = info?.places ?? {};
    // The arm of the sea in the west lies still under its bridge, waves only break on the outside.
    const calm = ([x, z]) => x > -62 && x < -36 && z > -24 && z < 36, coast = (info?.coast ?? []).filter((_, i) => i % 2 === 0), stream = info?.stream ?? [];
    this.shores = {
      sea: coast.filter(point => !calm(point)), river: coast.filter(calm),
      brook: stream.filter(([x]) => x > -16), ice: stream.filter(([x]) => x < -16),                // higher up it is frozen
    };
  }

  /** Direction and distance of a point, for somebody who sits in the car: [meters, -1 left to 1 right]. */
  bearing(x, z, y = this.ear.y) {
    const { ear } = this, dx = x - ear.x, dz = z - ear.z, flat = Math.hypot(dx, dz);
    return [Math.hypot(flat, y - ear.y), .85 * (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / Math.max(flat, 6)];
  }
  /** The nearest bit of a shore, and from which side most of it is heard. As above, but for hundreds of points several times a second, so it saves every step. */
  shore(points) {
    const { x, z, yaw } = this.ear, right = Math.cos(yaw), ahead = Math.sin(yaw);
    let nearest = 1e18, side = 0, sum = 0;
    for (const point of points) {
      const dx = point[0] - x, dz = point[1] - z, square = dx * dx + dz * dz, much = 1 / (square + 9);
      if (square < nearest) nearest = square;
      side += (dx * right - dz * ahead) / Math.max(Math.sqrt(square), 6) * much;
      sum += much;
    }
    return [Math.sqrt(nearest), sum ? .85 * side / sum : 0];
  }

  /** car: see drive.js. where: { s, night, winter, far, wind }, the last two may be left out. */
  update(dt, car, where) {
    this.ear = car;
    this.wait -= dt;
    if (this.wait < 0) { this.wait = .12; this.listen(where); }
    for (const thing of this.things) if (thing.also && thing.much > .04 && (thing.wait -= dt) < 0) this.also(thing);
    for (const call of this.calls) if ((call.wait -= dt * (call.much ?? 0)) < 0) this.call(call);
  }

  listen({ s, night, winter, wind = along(WIND, s), far = 0 }) {
    const { desk, water, air, shores } = this, { y } = this.ear, fade = (d, near, end) => (near / Math.max(d, near)) ** .9 * (1 - smooth(near, end, d));
    const [coast, seaSide] = this.shore(shores.sea), [channel, riverSide] = this.shore(shores.river);
    const [stream, brookSide] = this.shore(shores.brook), [frozen] = this.shore(shores.ice);
    const below = Math.hypot(coast, 3 * Math.max(0, y - 1.5));                                    // from high up the waves are far away
    const sea = mix(.15, .08, smooth(20, 45, s)) * fade(below, 13, 60) + .045 * far;
    water.sea.set(sea, 1, seaSide * .6);
    water.surf.set(sea * .7, .81, seaSide * .6 - .3);                                             // the same waves once more, slower: together they take minutes to repeat
    water.river.set(.10 * fade(channel, 5, 26), 1, riverSide * .7);
    water.brook.set(.15 * fade(stream, 4, 30), 1, brookSide * .8);

    const gust = clamp(wind * (1 + .35 * Math.sin(desk.now * .13) * Math.sin(desk.now * .047 + 1)), 0, 1.4);
    air.wind.set(.15 * gust + .06 * far, mix(.86, 1.12, gust / 1.4), .12 * Math.sin(s / 9));
    air.leaves.set(.05 * along(LEAVES, s) * (1 - winter), .92, -.2 * Math.sin(s / 11));
    desk.ease(this.quiet.frequency, mix(12000, 3400, winter * .8), .8);

    for (const thing of this.things) {
      thing.much = 0;
      for (const { at: [x, z], h } of thing.at.map(name => this.places[name]).filter(Boolean)) {
        const [d, side] = this.bearing(x, z, h), much = fade(d, thing.near, thing.far) * (1 - .6 * far);
        if (much > thing.much) Object.assign(thing, { much, side });
      }
      thing.sound.set(thing.loud * thing.much, 1, thing.side);
    }
    for (const call of this.calls) call.much = call.where({ s, night, winter, coast: below, frozen });
  }

  /** A crack in the fire, a stroke of the file. The workshop waits for the beat. */
  also(thing) {
    const [name, kinds, soon, late, loud] = thing.also;
    thing.wait = mix(soon, late, Math.random());
    this.desk.play(`${name}:${Math.floor(Math.random() * kinds)}`, {
      when: thing.timed ? this.music.soon : 0, volume: loud * thing.much * mix(.4, 1, Math.random()),
      pan: clamp(thing.side + (Math.random() - .5) * .5, -1, 1), hall: .25, to: this.quiet,
    });
  }

  /** An animal, somewhere out there. The further away, the duller, and the more of the hall. */
  call(call) {
    const { name, kinds, every, loud, dull, away } = call;
    call.wait = mix(...every, Math.random());
    const far = Math.random();
    this.desk.play(`${name}:${Math.floor(Math.random() * kinds)}`, {
      volume: loud * mix(1, .45, far) * mix(.7, 1.1, Math.random()), pitch: mix(.93, 1.08, Math.random()), pan: Math.random() * 1.5 - .75,
      dull: dull * mix(1.2, .8, far), hall: mix(.35, .9, mix(...away, far) / 60), to: this.quiet,
    });
  }
}
