// The island around the car: where every sound comes from, how loud it is from here, and the birds that call now and then.
import { Loop } from './desk.js';
import { starts, length, original, location } from '../route.js';
import { clamp, mix } from './numbers.js';
import { sources } from './ambience.js';

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Reads a value off a list of [meters along the road, value]. */
function along(list, meters) {
  const s = original(meters);
  const i = list.findIndex(([at]) => at > s);
  if (i < 1) return list[i < 0 ? list.length - 1 : 0][1];
  const [a, from] = list[i - 1], [b, to] = list[i];
  return mix(from, to, (s - a) / (b - a));
}

/** The hour and the season at a point of the road, 0 to 1. The light tells the same story, see ../look/hours.js. */
const NIGHT = [[0, .3], [90, 0], [284, 0], [316, 1], [509, 1], [541, 0], [815, 0], [845, .3], [909, .3], [941, 1], [1235, 1], [1255, .6], [1e9, .6]];
export const winterAt = s => smooth(starts[3]-16, starts[3]+16, s) * (1-smooth(starts[4]-16, starts[4]+16, s));
export const nightAt = s => {
  if (s >= starts[3] - 16 && s < starts[4] + 60) return winterAt(s);
  const dawn = (s - starts[9]) / (length + 16 - starts[9]);
  return along(NIGHT, s) * (1 - smooth(.72, .97, dawn));
};
/** How much of it there is along the road: [meters, 0 to 1]. */
const WIND = [
  [0, .3], [60, .45], [110, .5], [150, .25], [240, .25], [290, .5], [330, .75], [420, .45], [500, .6], [560, .85], [650, .7], [700, .35], [800, .3], [850, .45], [960, .7], [1080, .4], [1160, .45], [1242, .8], [1330, 1.1], [1e9, 1.1],
];
const LEAVES = [[0, .5], [60, .2], [120, .3], [160, .7], [230, .6], [285, .3], [300, 0], [530, 0], [600, .3], [690, .6], [800, .5], [840, .05], [930, .1], [1060, .4], [1160, .3], [1250, .1], [1e9, .1]];
const GULLS = [[0, .5], [60, 1], [120, 1], [170, .3], [250, .3], [300, .1], [1e9, .1]];
const BIRDS = [[0, 1], [70, .3], [150, 1], [240, .8], [290, 0], [566, 0], [586, .5], [700, .9], [800, .8], [840, .2], [930, 0], [1250, 0], [1335, .5], [1e9, .5]];
const OWLS = [[0, 0], [310, 0], [325, 1], [400, 1], [430, .3], [500, .3], [525, 0], [940, 0], [960, .6], [1060, .8], [1150, 0], [1e9, 0]];

/**
 * Things that stay where they are. at: names of places. near: this close it does not get louder. far: from here on it cannot be heard.
 * also: a single sound that comes from there now and then: [name, how many kinds, seconds between them from, to, how loud].
 */
const SOURCES = [
  { name: 'lathe', at: ['workshop'], near: 8, far: 40, loud: .10 },
  { name: 'belt', at: ['city', 'market'], near: 8, far: 42, loud: .15 },
  { name: 'fire', at: ['sauna', 'campfire'], near: 5, far: 32, loud: .19, also: ['snap', 5, .3, 2.4, .16] },
  { name: 'market', at: ['town'], near: 8, far: 48, loud: .17 },
  { name: 'lift', at: ['lift'], near: 7, far: 52, loud: .075 },
  { name: 'avenue', at: ['avenue', 'exchange'], near: 13, far: 74, loud: .15 },
  { name: 'ticker', at: ['exchange'], near: 6, far: 30, loud: .05 },
  { name: 'crane', at: ['crane'], near: 9, far: 46, loud: .055 },
  { name: 'insects', at: ['texas', 'shed'], near: 14, far: 46, loud: .020 },
  { name: 'insects', at: ['cove'], near: 8, far: 25, loud: .014 },
  { name: 'sprinkler', at: ['sprinkler'], near: 5, far: 26, loud: .05 },
  { name: 'nods', at: ['pump'], near: 6, far: 34, loud: .11 },
  { name: 'room', at: ['hackathon'], near: 14, far: 58, loud: .15 },
  { name: 'fan', at: ['fan'], near: 7, far: 26, loud: .055 },
];
/** Points that are no places of their own: the valley station of the lift, the middle of New York, the steps of its exchange, and the crane beside it. The street in Texas, the grass around its warehouse, a sprinkler and an oil pump. One laptop in front of a hall. The fire in the cove, and the crickets at the foot of its cliff. */
const SPOTS = { campfire: { at: [-121.7, -53.2], h: 2 }, cove: { at: [-112.5, -57], h: 3 }, lift: { at: [66, -3.5], h: 13 }, avenue: { at: [-82, 104], h: 24 }, exchange: { at: [-50, 94], h: 24 }, crane: { at: [-21.6, 137.6], h: 30 },
  texas: { at: [56, 117], h: 23 }, shed: { at: [112, 106], h: 22 }, sprinkler: { at: [44.7, 112.4], h: 22 }, pump: { at: [116, 89], h: 29 }, fan: { at: [96.5, -61.7], h: 30.8 } };
/** Single calls. every: seconds between them. away: meters. where: tells how much of it there is, 0 to 1. */
// Directional sources follow the same rigid streets as the moving models.
const moved = (district, [x,z]) => {
  const [east, , south] = location(district, [x,0,z]);
  return [east, south];
};
for (const [name, anchor] of Object.entries({
  campfire:103, cove:103, lift:571, avenue:718, exchange:718, crane:718,
  texas:872, shed:872, sprinkler:872, pump:872, fan:1084,
})) SPOTS[name].at = moved(anchor, SPOTS[name].at);
const CALLS = [
  { name: 'gull', kinds: 3, every: [6, 15], loud: .040, dull: 2400, away: [25, 60], where: ({ s, night, coast }) => (1 - night) * smooth(26, 8, coast) * along(GULLS, s) },
  { name: 'bird', kinds: 6, every: [2.5, 8], loud: .016, dull: 5200, away: [8, 30], where: ({ s, night, winter }) => (1 - night) * (1 - winter) * along(BIRDS, s) },
  { name: 'owl', kinds: 2, every: [16, 34], loud: .045, dull: 1500, away: [30, 60], where: ({ s }) => along(OWLS, s) },
  { name: 'crack', kinds: 3, every: [5, 13], loud: .055, dull: 3000, away: [6, 30], where: ({ frozen }) => smooth(16, 4, frozen) },
];

/**
 * Beside the road the next bit of the road is not what one hears. near: this close to a point it all sounds like here. far: from there on like the road again. Then what counts here instead,
 * by the names of the calls and of the lists above.
 */
const CORNERS = [
  // Gulls gather around the old harbour market as well as the outer coast.
  { at: moved(60, [-53.5, -131.8]), h: 4.6, near: 22, far: 45, sea: .05, gull: .8 },
  { at: moved(103, [-118, -50.5]), h: 2, near: 14, far: 36, sea: .078, wind: .3, leaves: .4, gull: .1, bird: 0, owl: .35 },                 // the hidden beach: it is evening there, whatever the road says. The road to the summit passes high above
  { at: moved(718, [-114, 39]), h: 18, near: 9, far: 34, wind: 1.05, leaves: .1, gull: .9, bird: .1 },                          // the edge of the cliff: nothing stands between it and the sea
];
/** Out on the water, from where the car swims. */
const AFLOAT = { sea: .115, leaves: 0, bird: 0 };

/** Where water falls down the rock beside the road, see art/chapters/places/between.py. It sounds like a river. */
const FALLS = [moved(174, [-43.2, -94.8])];

export class Around {
  /** info: see settle(). still: names of places whose machines do not run yet. */
  constructor(desk, ambience, info, still = new Set()) {
    this.desk = desk;
    this.ambience = ambience;
    this.still = still;
    this.ear = { x: 0, y: 0, z: 0, yaw: 0 };                       // the car, as soon as there is one
    this.settle(info);

    this.quiet = desk.filter({ type: 'lowpass', frequency: 12000, Q: .5 });                                       // snow swallows the high tones
    this.quiet.connect(desk.world);
    const open = (name, hall, options) => new Loop(desk, name, this.quiet, { hall, ease: .5, ...options });
    this.water = { sea: open('sea', .10), surf: open('sea', .10), river: open('river', .12) };
    this.air = { wind: open('wind', .10), leaves: open('leaves', .10) };
    this.rain = open('downpour', .08, { ease: .18 });
    this.things = SOURCES.map(source => ({ ...source, sound: open(source.name, .22), wait: 2, much: 0, side: 0 }));
    this.calls = CALLS.map(call => ({ ...call, wait: mix(...call.every, Math.random()) }));
    this.wait = 0;
    this.nextListen = 0;
  }

  /** What it needs at the start of the road. The rest is made when the car comes near. */
  static get recordings() { return ['sea', 'wind', 'gull:0', 'bird:0', 'bird:1', 'bird:2', 'leaves', 'gull:1', 'gull:2']; }

  /** info: island.json, for the places, the coast and the lakes. */
  settle(info) {
    if (this.ambience) this.ambience.points = sources(info);
    this.places = { ...SPOTS, ...info?.places };
    // The arm of the sea at the arctic town lies still under its bridge, like the lakes, and waves only break on the outside. The lake in the forest is frozen.
    const calm = ([x, z]) => x > -5 && x < 21 && z > -12 && z < 49, coast = (info?.coast ?? []).filter((_, i) => i % 2 === 0), lakes = info?.lakes ?? [];
    const around = ({ at: [x, z], rx }) => [0, 1, 2, 3].map(i => [x + Math.cos(i * Math.PI / 2) * rx * .7, z + Math.sin(i * Math.PI / 2) * rx * .5]);
    // The inner basin and the quay sit within the outer coastline.
    const basin = [[-144,-201], [-127,-201], [-110,-196], [-92,-191]];
    const [from, to] = info?.bridges?.[0] ?? [0, 0];
    const quay = (info?.road ?? []).slice(2 * from, 2 * to).filter((_, i) => i % 12 === 0);
    this.shores = { sea: [...coast.filter(point => !calm(point)), ...basin, ...quay], river: [...coast.filter(calm), ...FALLS, ...lakes.filter(({ frozen }) => !frozen).flatMap(around)], ice: lakes.filter(({ frozen }) => frozen).flatMap(around) };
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

  /** car: see drive.js. where: { s, night, winter, far, wind, sheltered, afloat }, the last four may be left out. afloat: 1 while the sea carries the car. */
  update(dt, car, where) {
    this.ear = car;
    this.wait -= dt;
    // Keep the faster cadence in fast-forward. A paused seek still needs
    // the audio clock to fade the old place and pick up decoded loops.
    if (this.wait <= 0 || this.desk.now >= this.nextListen || !!where.storm !== !!this.raining || !!where.wake !== !!this.wake) {
      this.wait = .12;
      this.nextListen = this.desk.now + this.wait;
      this.raining = !!where.storm;
      this.wake = !!where.wake;
      this.listen(where);
    }
    for (const thing of this.things) if (thing.also && thing.much > .04 && (thing.wait -= dt) < 0) this.also(thing);
    for (const call of this.calls) if ((call.wait -= dt * (call.much ?? 0)) < 0) this.call(call);
  }

  /** How much there is of something where the car is: here(name, value) with the value of the road. */
  corner(afloat) {
    const { x, y, z } = this.ear;
    let corner = {}, share = 0;
    for (const one of CORNERS) { const much = 1 - smooth(one.near, one.far, Math.hypot(one.at[0] - x, one.at[1] - z, one.h - y)); if (much > share) [corner, share] = [one, much]; }
    return (name, value) => mix(mix(value, corner[name] ?? value, share), AFLOAT[name] ?? value, AFLOAT[name] === undefined ? 0 : afloat);
  }

  listen({ s, night, winter, airborne = false, wind = along(WIND, s), sheltered = 1, far = 0, afloat = 0, storm, wake }) {
    const here = this.corner(afloat);
    const { desk, water, air, shores } = this, { y } = this.ear, fade = (d, near, end) => (near / Math.max(d, near)) ** .9 * (1 - smooth(near, end, d));
    const [coast, seaSide] = this.shore(shores.sea), [channel, riverSide] = this.shore(shores.river);
    const [frozen] = this.shore(shores.ice);
    const below = Math.hypot(coast, 3 * Math.max(0, y - 1.5));                                    // from high up the waves are far away
    // At the snow line the surf retreats with the recorded shoreline.
    // A little water is still moving under the ice at the bridge.
    const sea = airborne ? 0 : here('sea', .055 * fade(below, 9, 36)) * (1 - winter);
    this.ambience?.listen(this.ear, { coast: below, seaSide, far, airborne, winter, night, sheltered, afloat, storm, wake });
    water.sea.set(sea, 1, seaSide * .6);
    water.surf.set(sea * .7, .81, seaSide * .6 - .3);                                             // the same waves once more, slower: together they take minutes to repeat
    water.river.set(airborne ? 0 : mix(.10, .018, winter) * fade(channel, 5, 26), mix(1, .78, winter), riverSide * .7);

    const gust = clamp(here('wind', wind) * sheltered * (1 + .35 * Math.sin(desk.now * .13) * Math.sin(desk.now * .047 + 1)), 0, 1.4);
    air.wind.set((airborne ? .095 : mix(.072, .048, winter)) * gust, mix(.86, 1.12, gust / 1.4), .12 * Math.sin(s / 9));
    const leaves = here('leaves', along(LEAVES, s)) * (1 - winter) * sheltered;
    air.leaves.set(airborne ? 0 : .020 * leaves * (1 - .68 * far), .92, -.2 * Math.sin(s / 11));
    if (storm) {
      const { rain, age, second } = storm;
      if (!this.rain.source) desk.shelf.ask('downpour', 'thunder');
      this.rain.set(.047 * rain * (1 - .7 * far), 1 + .03 * Math.sin(desk.now));
      // The second flash is farther up the valley. Let its answer arrive later.
      const lag = age - (second ? 1.36 : .79);
      if (lag < 0) this.answered = false;
      if (!this.answered && lag >= 0 && lag < .8 && desk.shelf.get('thunder')) {
        this.answered = true;
        desk.play('thunder', { to: desk.world, volume: (second ? .22 : .33) * rain, pan: second ? .25 : -.23, pitch: second ? .82 : 1, hall: .25 });
      }
    } else {
      this.answered = false;
      this.rain.set(0);
    }
    desk.ease(this.quiet.frequency, airborne ? 1450 : mix(12000, 3400, winter * .8), .8);

    for (const thing of this.things) {
      thing.much = 0;
      for (const { at: [x, z], h } of thing.at.filter(name => !this.still.has(name)).map(name => this.places[name]).filter(Boolean)) {
        const [d, side] = this.bearing(x, z, h), much = fade(d, thing.near, thing.far) * (1 - .6 * far);
        if (much > thing.much) Object.assign(thing, { much, side });
      }
      thing.sound.set(thing.loud * thing.much * (airborne ? .16 : 1), 1, thing.side);
    }
    for (const call of this.calls) call.much = here(call.name, call.where({ s, night, winter, coast: below, frozen }));
  }

  /** A crack in the fire. */
  also(thing) {
    const [name, kinds, soon, late, loud] = thing.also;
    thing.wait = mix(soon, late, Math.random());
    this.desk.play(`${name}:${Math.floor(Math.random() * kinds)}`, {
      volume: loud * thing.much * mix(.4, 1, Math.random()),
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
