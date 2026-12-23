// How the car sounds while it drives: the engine with its gears, four tires on whatever is under them, planks, springs and bumps.
import { Loop } from './desk.js';
import { clamp, mix } from './tools.js';
import { FIRES, PACES } from './wheels.js';

const IDLE = FIRES[0];                                 // firings per second while it stands: a low D
const GEARS = [27, 15.5, 10.8, 8.3];                   // firings per meter of road
const SHIFT = [3.6, 6.4, 9.4];                         // m/s at which it takes the next gear with full gas. With a light foot it does so earlier
const SCALE = [-31, -29, -27, -24, -22, -19, -17, -15, -12, -10, -7, -5, -3].map(step => 220 * 2 ** (step / 12));          // D E F# A B, the notes the engine may settle on
const ENGINE = .30, TIRES = .16;                       // how loud they are at a normal pace

/** Which recording a surface uses, how loud it is, and how fast it is played at 9 m/s. */
const SURFACES = {
  snow: ['snow', 1.15, 1], deepsnow: ['snow', 1.2, .72], dirt: ['dirt', .95, 1], rock: ['dirt', 1.1, .7], asphalt: ['asphalt', .85, 1], grass: ['grass', .7, 1], sand: ['sand', .75, 1],
  ice: ['ice', .6, 1], water: ['water', 1.1, .9], wood: ['deck', 1.15, 1],
};
/** What a slide sounds like: how loud, and how high. */
const SLIDES = { snow: [1, 1], deepsnow: [.9, .8], dirt: [.9, .8], rock: [.8, .7], asphalt: [.5, .5], cobble: [.5, .55], grass: [.6, 1.1], sand: [.8, .9], ice: [.4, 1.35], water: [.3, 1], wood: [.4, .6] };
/** What it hits, and how that sounds. */
const HITS = { wood: 'wood', tree: 'wood', stone: 'stone', rock: 'stone', metal: 'metal', snow: 'powder' };
const PROPS = { parcel: 'parcel', crate: 'wood', cone: 'cone', barrel: 'barrel', snowball: 'powder' };

const PLANK = .95, AXLE = 1.275;                       // meters from board to board, and from the middle of the car to an axle
/** Every board has its own number from 0 to 1, always the same. */
const board = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

export class Ride {
  constructor(desk) {
    this.desk = desk;
    this.muffler = new BiquadFilterNode(desk.context, { type: 'lowpass', frequency: 250, Q: .6 });
    this.muffler.connect(desk.car);
    this.motor = FIRES.map((_, i) => new Loop(desk, `motor:${i}`, this.muffler, { ease: .06 }));
    this.stones = PACES.map((_, i) => new Loop(desk, `cobble:${i}`, desk.car));
    this.tires = Object.fromEntries(['dirt', 'asphalt', 'grass', 'snow', 'deck', 'sand', 'ice', 'water'].map(name => [name, new Loop(desk, name, desk.car, { hall: .04 })]));
    this.scrape = new Loop(desk, 'scrape', desk.car, { hall: .05 });
    Object.assign(this, { fires: IDLE, gear: 0, shifting: 0, steady: 0, habit: 0, speed: 0, way: 0, springs: [0, 0, 0, 0], quiet: 0 });
  }

  /** What it needs, the most important first. */
  static get recordings() {
    const some = (name, n) => Array.from({ length: n }, (_, i) => `${name}:${i}`);
    return ['motor:0', 'motor:1', 'motor:2', 'dirt', 'motor:3', 'thump:0', 'thump:1', 'grass', 'wood:0', 'stone:0', 'hop', 'horn', 'asphalt', 'scrape', 'snow', ...some('plank', 5), 'deck', ...some('cobble', 3), 'powder', 'metal', 'parcel', 'cone', 'barrel', 'sand', 'splash', 'water', 'ice'];
  }

  /** car: see drive.js. far: 0 behind the car, 1 high above the island. */
  update(dt, car, far = 0) {
    const v = Math.abs(car.speed), standing = v < .3, near = 1 - .75 * far, change = Math.abs(v - this.speed) / Math.max(dt, .001);
    this.speed = v;
    this.habit = clamp(this.habit + (change < 1.2 ? dt / 12 : -dt / 2), 0, 1);                                // after a while of the same it steps back
    this.engine(dt, car, v, near * mix(1, standing ? .6 : .72, this.habit));
    this.roll(car, v, near * mix(1, .8, this.habit));
    if (!car.carried) { this.boards(dt, car, v, near); this.bounce(dt, car, near); }
  }

  engine(dt, { throttle = 0, air = 0, carried }, v, near) {
    const foot = carried ? 0 : throttle, light = mix(.68, 1, foot);
    if (this.shifting > 0) this.shifting -= dt;
    else if (this.gear < SHIFT.length && v > SHIFT[this.gear] * light) { this.gear++; this.shifting = .26; }
    else if (this.gear > 0 && v < SHIFT[this.gear - 1] * light * .72) { this.gear--; this.shifting = .16; }
    let wanted = Math.max(IDLE, v * GEARS[this.gear]) * (1 + .28 * foot * Math.exp(-v / 2.5)) + (v < 2 ? foot * 16 : 0);
    if (air > .12) wanted = Math.min(wanted * 1.35 + 20 * foot, 190);
    const before = this.fires;
    this.fires += (wanted - before) * (1 - Math.exp(-dt * (this.shifting > 0 ? 9 : 5)));
    this.steady = clamp(this.steady + (Math.abs(this.fires - before) / before < .06 * dt ? dt / 1.4 : -dt * 4), 0, 1);

    const note = SCALE.reduce((a, b) => Math.abs(Math.log(b / this.fires)) < Math.abs(Math.log(a / this.fires)) ? b : a), hum = this.fires * (note / this.fires) ** (this.steady * .9);
    const push = this.shifting > 0 ? .25 : foot, loud = ENGINE * near * mix(.62, 1, clamp(v / 8, 0, 1)) * mix(.78, 1.35, push);
    this.desk.ease(this.muffler.frequency, (190 + 5.5 * hum ** .9) * mix(.8, 2.1, push), .09);
    crossfade(this.motor, FIRES, hum, loud);
  }

  /** Four tires, each on its own ground. What is only under the right ones is heard on the right. */
  roll(car, v, near) {
    const { wheels } = car, flying = car.air > .04 || car.carried, pace = clamp(v / 9, 0, 1.5), loud = flying ? 0 : TIRES * near * pace ** 1.05, on = {};
    wheels.forEach(({ surface }, i) => { const share = on[surface] ??= [0, 0]; share[i % 2] += .25; });
    const heard = {};
    for (const [surface, [left, right]] of Object.entries(on)) {
      const [name, much, speed] = SURFACES[surface] ?? (surface === 'cobble' ? ['cobble', 1.25, 1] : SURFACES.dirt), one = heard[name] ??= [0, 0, 0, speed];
      one[0] += (left + right) * much; one[1] += left; one[2] += right;
    }
    const side = ([, left, right]) => .5 * (right - left) / (left + right);
    for (const [name, tire] of Object.entries(this.tires)) { const one = heard[name]; tire.set(one ? loud * one[0] ** .8 : 0, one ? one[3] * (.55 + .47 * pace) : tire.pitch, one ? side(one) : 0); }
    crossfade(this.stones, PACES, clamp(v, 1.2, 13), heard.cobble ? loud * heard.cobble[0] ** .8 : 0);

    const slip = Math.abs(car.slip ?? 0), [much, high] = SLIDES[car.surface] ?? SLIDES.dirt;
    this.scrape.set(flying ? 0 : .15 * near * much * clamp((slip - .5) / 3, 0, 1) ** .8, high * mix(.85, 1.1, clamp(slip / 4, 0, 1)));
  }

  /** On a bridge some boards are loose. Every loose one knocks twice, once for each axle. */
  boards(dt, car, v, near) {
    const from = this.way, to = this.way += v * dt;
    if (car.surface !== 'wood' || v < .4 || car.air > .04) return;
    for (const axle of [AXLE, -AXLE]) for (let n = Math.ceil((from + axle) / PLANK); n * PLANK < to + axle; n++) {
      const loose = board(n);
      if (loose < .42) continue;
      this.desk.play(`plank:${n % 5}`, { when: this.desk.now + (n * PLANK - axle - from) / v, volume: near * .34 * loose * clamp(v / 6, .3, 1), pitch: .84 + .4 * board(n + 50), pan: (board(n + 9) - .5) * .7, to: this.desk.car, hall: .16 });
    }
  }

  /** The springs: a soft thump when a wheel is pushed up quickly. */
  bounce(dt, { wheels }, near) {
    this.quiet -= dt;
    let most = 0, where = 0;
    wheels.forEach(({ y }, i) => { const up = (y - this.springs[i]) / Math.max(dt, .008); this.springs[i] = y; if (up > most) { most = up; where = i; } });
    if (most < .8 || this.quiet > 0) return;
    this.quiet = .17;
    this.desk.play(`thump:${where % 2}`, { volume: near * .30 * clamp((most - .7) / 2.4, .06, 1), pitch: mix(.92, 1.12, Math.random()), pan: where % 2 ? .25 : -.25, to: this.desk.car, hall: .05 });
  }

  // ---------------------------------------------------------------- single events. Speeds in m/s

  land(falling) {
    this.say('thump:0', clamp(falling / 6, .15, 1) * .6, .9);
    if (falling > 2.5) this.say('wood:0', clamp((falling - 2) / 6, 0, 1) * .18, .7);
  }
  hit(speed, solid) {
    const loud = clamp(speed / 7, .12, 1);
    this.say(HITS[solid?.m] ? `${HITS[solid.m]}:0` : 'wood:0', loud * .55, mix(1.1, .92, loud));
    if (solid?.m === 'tree') this.say('powder', loud * .3, 1.2);
    if (speed > 3) this.say('thump:1', loud * .4);
  }
  prop({ kind }, speed) { this.say(PROPS[kind] === 'wood' ? 'wood:0' : PROPS[kind] ?? 'parcel', clamp(speed / 6, .1, 1) * .45); }
  hop() { this.say('hop', .22); }
  splash(strength) { this.say('splash', .12 + .35 * strength, mix(1.1, .85, strength)); }
  /** The car was stuck and is lifted back onto the road. */
  rescue() { for (let i = 0; i < 5; i++) this.desk.play(`kantele:${[62, 65, 68, 74, 77][i]}`, { when: this.desk.now + i * .11, volume: .11, pitch: 2 ** ([0, 1, 1, 0, 1][i] / 12), hall: .5, to: this.desk.car }); this.say('brush:0', .10, 1.1, .3); }
  horn() { this.say('horn', .16, 1, .22); }
  /** pitch: around this, never quite the same. The horn stays in tune. */
  say(name, volume, pitch = 1, hall = .12) { this.desk.play(name, { volume, pitch: name === 'horn' ? pitch : pitch * mix(.94, 1.07, Math.random()), to: this.desk.car, hall }); }
}

/** Recordings of the same thing at different speeds: plays the two nearest, each at the right pitch, and fades between them. */
function crossfade(loops, speeds, wanted, loud) {
  const last = speeds.length - 1, i = Math.max(0, Math.min(speeds.findLastIndex(speed => speed <= wanted), last - 1)), t = clamp(Math.log(wanted / speeds[i]) / Math.log(speeds[i + 1] / speeds[i]), 0, 1);
  loops.forEach((loop, k) => loop.set(loud && (k === i ? Math.cos(t * Math.PI / 2) : k === i + 1 ? Math.sin(t * Math.PI / 2) : 0) * loud, wanted / speeds[k]));
}
