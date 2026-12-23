// The island around the car: where every sound comes from, how loud it is from here, and the birds that call now and then.
import { Loop } from './desk.js';
import { clamp, mix } from './tools.js';

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Reads a value off a list of [meters along the road, value]. */
const along = (list, s) => { const i = list.findIndex(([at]) => at > s); if (i < 1) return list.at(i)[1]; const [a, from] = list[i - 1], [b, to] = list[i]; return mix(from, to, (s - a) / (b - a)); };

/** The hour and the season along the road, for whatever the caller does not say. */
const NIGHT = s => smooth(285, 308, s) * (1 - smooth(433, 446, s));
const WINTER = s => smooth(186, 198, s) * (1 - smooth(352, 366, s));
const WIND = [[0, .45], [30, .30], [70, .22], [130, .35], [165, .45], [200, .75], [228, .80], [246, .5], [287, .85], [305, .35], [350, .30], [395, .35], [432, .6], [448, 1.1], [1e9, 1.1]];
const LEAVES = [[0, .1], [30, .5], [70, .7], [130, .7], [165, 1], [186, .8], [196, 0], [360, 0], [395, .5], [430, .4], [445, .1], [1e9, .1]];

/** Things that stay where they are. at: names of places. near: this close it does not get louder. far: from here on it cannot be heard. timed: runs with the beat of the music. */
const SOURCES = [
  { name: 'lathe', at: ['shed'], near: 8, far: 40, loud: .085, timed: true },
  { name: 'belt', at: ['redo', 'shop'], near: 8, far: 42, loud: .13, timed: true },
  { name: 'fire', at: ['west', 'sauna'], near: 5, far: 32, loud: .17 },
  { name: 'market', at: ['market'], near: 8, far: 48, loud: .14 },
];
/** Single calls. every: seconds between them. where: tells how much of it there is, 0 to 1. */
const CALLS = [
  { name: 'gull', kinds: 3, every: [6, 15], loud: .040, dull: 2400, away: [25, 60], where: ({ s, night, coast }) => (1 - night) * smooth(26, 8, coast) * along([[0, 1], [30, .5], [60, .25], [220, .1], [250, .3], [285, .3], [1e9, .3]], s) },
  { name: 'bird', kinds: 6, every: [2.5, 8], loud: .016, dull: 5200, away: [8, 30], where: ({ s, night, winter }) => (1 - night) * (1 - winter) * along([[0, .4], [30, 1], [130, .9], [165, .3], [190, 0], [436, 0], [446, .5], [1e9, .5]], s) },
  { name: 'owl', kinds: 2, every: [16, 34], loud: .045, dull: 1500, away: [30, 60], where: ({ s }) => along([[0, 0], [198, 0], [206, 1], [232, 1], [240, 0], [390, 0], [396, .8], [430, .8], [436, 0], [1e9, 0]], s) },
  { name: 'crack', kinds: 3, every: [5, 13], loud: .055, dull: 3000, away: [6, 30], where: ({ frozen }) => smooth(16, 4, frozen) },
];

export class Around {
  /** music: machines keep time with it. info: see settle(). */
  constructor(desk, music, info) {
    this.desk = desk;
    this.settle(info);

    this.quiet = new BiquadFilterNode(desk.context, { type: 'lowpass', frequency: 12000, Q: .5 });                 // snow swallows the high tones
    this.quiet.connect(desk.world);
    const beat = () => { const now = desk.now; return (((music.beat % 8) * .75 - (music.next - now)) % 6 + 6) % 6; };
    const open = (name, hall, options) => new Loop(desk, name, this.quiet, { hall, ease: .5, ...options });
    this.water = { sea: open('sea', .10), river: open('river', .12), brook: open('brook', .14) };
    this.air = { wind: open('wind', .10), leaves: open('leaves', .10) };
    this.things = SOURCES.map(source => ({ ...source, sound: open(source.name, .22, source.timed && { from: beat }) }));
    this.calls = CALLS.map(call => ({ ...call, wait: mix(...call.every, Math.random()) }));
    this.wait = 0;
  }

  static get recordings() { return ['sea', 'gull:0', 'wind', 'bird:0', 'bird:1', 'bird:2', 'leaves', 'gull:1', 'lathe', 'belt', 'river', 'brook', 'fire', 'market']; }

  /** info: island.json, for the places, the coast and the stream. */
  settle(info) {
    this.places = info?.places ?? {};
    // The arm of the sea in the west lies still under its bridge, waves only break on the outside.
    const calm = ([x, z]) => x > -62 && x < -36 && z > -24 && z < 36, coast = (info?.coast ?? []).filter((_, i) => i % 2 === 0), stream = info?.stream ?? [];
    this.shores = { sea: coast.filter(point => !calm(point)), river: coast.filter(calm), brook: stream.filter(([x]) => x > -16), ice: stream.filter(([x]) => x < -16) };
  }

  /** Direction and distance of a point, for somebody who sits in the car: [meters, -1 left to 1 right]. */
  bearing(x, z, y = this.ear.y) {
    const { ear } = this, dx = x - ear.x, dz = z - ear.z, flat = Math.hypot(dx, dz);
    return [Math.hypot(flat, y - ear.y), flat < .5 ? 0 : (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / flat * Math.min(1, flat / 6) * .85];
  }
  /** The nearest bit of a shore, and from which side most of it is heard. */
  shore(points) {
    let nearest = 1e9, side = 0, sum = 0;
    for (const [x, z] of points) { const [d, pan] = this.bearing(x, z), much = 1 / (d * d + 9); nearest = Math.min(nearest, d); side += pan * much; sum += much; }
    return [nearest, sum ? side / sum : 0];
  }

  /** car: see drive.js. where: { s, night, winter, wind, far }, everything but s may be left out. */
  update(dt, car, where) {
    this.ear = car;
    this.wait -= dt;
    if (this.wait < 0) { this.wait = .12; this.listen(where); }
    for (const call of this.calls) if ((call.wait -= dt * (call.much ?? 0)) < 0) { call.wait = mix(...call.every, Math.random()); this.call(call); }
  }

  listen({ s, night = NIGHT(s), winter = WINTER(s), wind = along(WIND, s), far = 0 }) {
    const { desk, water, air, shores } = this, { y } = this.ear, fade = (d, near, end) => (near / Math.max(d, near)) ** .9 * (1 - smooth(near, end, d));
    const [coast, seaSide] = this.shore(shores.sea), [channel, riverSide] = this.shore(shores.river), [stream, brookSide] = this.shore(shores.brook), [frozen] = this.shore(shores.ice);
    const below = Math.hypot(coast, 3 * Math.max(0, y - 1.5));                                    // from high up the waves are far away
    water.sea.set(mix(.17, .09, smooth(20, 45, s)) * fade(below, 13, 60) + .05 * far, 1, seaSide * .6);
    water.river.set(.10 * fade(channel, 5, 26), 1, riverSide * .7);
    water.brook.set(.15 * fade(stream, 4, 30), 1, brookSide * .8);

    const gust = clamp(wind, 0, 1.4);
    air.wind.set(.15 * gust + .06 * far, mix(.86, 1.12, gust / 1.4), .12 * Math.sin(s / 9));
    air.leaves.set(.05 * along(LEAVES, s) * (1 - winter), .92, -.2 * Math.sin(s / 11));
    desk.ease(this.quiet.frequency, mix(12000, 3400, winter * .8), .8);

    for (const { sound, at, near, far: end, loud } of this.things) {
      let most = 0, side = 0;
      for (const name of at) { const place = this.places[name]; if (!place) continue; const [d, pan] = this.bearing(place.at[0], place.at[1], place.h), much = fade(d, near, end); if (much > most) { most = much; side = pan; } }
      sound.set(loud * most * (1 - .6 * far), 1, side);
    }
    for (const call of this.calls) call.much = call.where({ s, night, winter, coast: below, frozen });
  }

  call({ name, kinds, loud, dull, away }) {
    const far = Math.random(), d = mix(...away, far);
    this.desk.play(`${name}:${Math.floor(Math.random() * kinds)}`, { volume: loud * mix(1, .45, far) * mix(.7, 1.1, Math.random()), pitch: mix(.93, 1.08, Math.random()), pan: Math.random() * 1.5 - .75, dull: dull * mix(1.2, .8, far), hall: mix(.35, .9, d / 60), to: this.quiet });
  }
}
