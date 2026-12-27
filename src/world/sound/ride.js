// How the car sounds while it drives: the engine with its gears, four tires on whatever is under them, planks, springs and bumps.
import { Loop } from './desk.js';
import { recorded } from './ensemble.js';
import { clamp, hertz, mix } from './numbers.js';
import { FIRES, PACES } from './wheels.js';

const IDLE = FIRES[0];                                 // firings per second while it stands: a low D
const GEARS = [27, 15.5, 10.8, 8.3];                   // firings per meter of road
const SHIFT = [3.6, 6.4, 9.4];                         // m/s at which it takes the next gear with full gas. With a light foot it does so earlier
const SCALE = [-31, -29, -27, -24, -22, -19, -17, -15, -12, -10, -7, -5, -3].map(step => 220 * 2 ** (step / 12));          // D E F# A B, the notes the engine may settle on
const ENGINE = .30, TIRES = .16;                       // how loud they are at a normal pace

/** Which recording a surface uses, how loud it is, and how fast it is played at 9 m/s. */
const SURFACES = {
  snow: ['snow', 1.15, 1], deepsnow: ['snow', 1.2, .72], dirt: ['dirt', .95, 1], rock: ['dirt', 1.1, .7], asphalt: ['asphalt', .85, 1], cobble: ['cobble', 1.25, 1],
  grass: ['grass', .7, 1], sand: ['sand', .75, 1], ice: ['ice', .6, 1], water: ['water', 1.1, .9], wood: ['deck', 1.15, 1],
};
/** What a slide sounds like: how loud, and how high. */
const SLIDES = {
  snow: [1, 1], deepsnow: [.9, .8], dirt: [.9, .8], rock: [.8, .7], asphalt: [.5, .5], cobble: [.5, .55],
  grass: [.6, 1.1], sand: [.8, .9], ice: [.4, 1.35], water: [.3, 1], wood: [.4, .6],
};
/** What it hits, and how that sounds. */
const HITS = { wood: 'wood:0', tree: 'wood:0', stone: 'stone:0', rock: 'stone:0', metal: 'metal', snow: 'powder' };
const PROPS = { parcel: 'parcel', crate: 'wood:0', cone: 'cone', barrel: 'barrel', snowball: 'powder' };

const PLANK = .95, AXLE = 1.275;                       // meters from board to board, and from the middle of the car to an axle
/** Every board has its own number from 0 to 1, always the same. */
const board = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

export class Ride {
  constructor(desk) {
    this.desk = desk;
    this.muffler = desk.filter({ type: 'lowpass', frequency: 250, Q: .6 });
    this.muffler.connect(desk.car);
    this.motor = FIRES.map((_, i) => new Loop(desk, `motor:${i}`, this.muffler, { ease: .06, keep: true }));
    this.stones = PACES.map((_, i) => new Loop(desk, `cobble:${i}`, desk.car));
    this.tires = ['dirt', 'asphalt', 'grass', 'snow', 'deck', 'sand', 'ice', 'water'].map(name => new Loop(desk, name, desk.car, { hall: .04 }));
    this.scrape = new Loop(desk, 'scrape', desk.car, { hall: .05 });
    Object.assign(this, { fires: IDLE, gear: 0, shifting: 0, steady: 0, lean: 0, habit: 0, speed: 0, way: 0, runs: 1, rests: false, springs: [0, 0, 0, 0], quiet: 0, clock: 0, honked: -1 });
  }

  /** What it needs soon, the most important first. The rest is made when a wheel gets there. */
  static get recordings() {
    const some = (name, n) => Array.from({ length: n }, (_, i) => `${name}:${i}`);
    return [
      ...some('motor', FIRES.length), 'dirt', 'thump:0', 'thump:1', 'wood:0', 'stone:0', 'hop', 'horn', 'asphalt', 'scrape', 'splash', 'snow',
      ...some('plank', 5), 'deck', ...some('cobble', PACES.length), 'powder', 'rustle:0', 'metal', 'parcel', 'cone', 'barrel',
    ];
  }

  /** car: see drive.js. far: 0 behind the car, 1 high above the island. */
  update(dt, car, far = 0) {
    const v = Math.abs(car.speed), standing = v < .3, near = 1 - .75 * far, change = Math.abs(v - this.speed) / Math.max(dt, .001);
    this.speed = v;
    this.habit = clamp(this.habit + (change < 1.2 ? dt / 12 : -dt / 2), 0, 1);                                // after a while of the same it steps back
    this.runs = clamp(this.runs + (this.rests && standing && !car.throttle ? -dt / 1.2 : dt / .3), 0, 1);        // at a quiet place somebody turns the key, see rest in ../sound.js
    this.engine(dt, car, v, near * mix(1, standing ? .6 : .72, this.habit) * this.runs);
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
    this.clock += dt;
    wanted *= 1 + .007 * Math.sin(this.clock * 2.3) * Math.sin(this.clock * .71 + 1);                         // no engine runs perfectly even
    const before = this.fires;
    this.fires += (wanted - before) * (1 - Math.exp(-dt * (this.shifting > 0 ? 9 : 5)));
    this.steady = clamp(this.steady + (Math.abs(this.fires - before) / before < .06 * dt ? dt / 1.4 : -dt * 4), 0, 1);

    // At a steady pace the engine leans over to the nearest note of the music, slowly enough that nobody notices.
    const away = SCALE.map(note => Math.log2(note / this.fires)).reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a);
    this.lean += (away * this.steady * .9 - this.lean) * (1 - Math.exp(-dt / .5));
    const hum = this.fires * 2 ** this.lean;
    const push = this.shifting > 0 ? .25 : foot, loud = ENGINE * near * mix(.62, 1, clamp(v / 8, 0, 1)) * mix(.78, 1.35, push);
    this.desk.ease(this.muffler.frequency, (190 + 5.5 * hum ** .9) * mix(.8, 2.1, push), .09);
    crossfade(this.motor, FIRES, hum, loud);
  }

  /** Four tires, each on its own ground. What is only under the right ones is heard on the right. */
  roll(car, v, near) {
    const flying = car.air > .04 || car.carried, pace = clamp(v / 9, 0, 1.5), loud = flying ? 0 : TIRES * near * pace ** 1.05, heard = {};
    car.wheels.forEach(({ surface }, i) => {
      const [name, much, speed] = SURFACES[surface] ?? SURFACES.dirt, one = heard[name] ??= { much: 0, side: 0, wheels: 0, speed };
      one.much += .25 * much;
      one.side += i % 2 ? 1 : -1;
      one.wheels++;
    });
    for (const tire of this.tires) {
      const one = heard[tire.name];
      if (one) tire.set(loud * one.much ** .8, one.speed * (.55 + .47 * pace), .5 * one.side / one.wheels); else tire.set(0, tire.pitch);
    }
    crossfade(this.stones, PACES, clamp(v, 1.2, 13), heard.cobble ? loud * heard.cobble.much ** .8 : 0);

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
      this.desk.play(`plank:${n % 5}`, {
        when: this.desk.now + (n * PLANK - axle - from) / v, volume: near * .34 * loose * clamp(v / 6, .3, 1),
        pitch: .84 + .4 * board(n + 50), pan: (board(n + 9) - .5) * .7, to: this.desk.car, hall: .16,
      });
    }
  }

  /** The springs: a soft thump when a wheel is pushed up quickly. */
  bounce(dt, { wheels }, near) {
    this.quiet -= dt;
    let most = 0, where = 0;
    wheels.forEach(({ y }, i) => {
      const up = (y - this.springs[i]) / Math.max(dt, .008);
      this.springs[i] = y;
      if (up > most) { most = up; where = i; }
    });
    if (most < .8 || this.quiet > 0) return;
    this.quiet = .17;
    this.desk.play(`thump:${where % 2}`, {
      volume: near * .30 * clamp((most - .7) / 2.4, .06, 1), pitch: mix(.92, 1.12, Math.random()), pan: where % 2 ? .25 : -.25, to: this.desk.car, hall: .05,
    });
  }

  // ---------------------------------------------------------------- single events. Speeds in m/s

  land(falling) {
    this.say('thump:0', clamp(falling / 6, .15, 1) * .6, .9);
    if (falling > 2.5) this.say('wood:0', clamp((falling - 2) / 6, 0, 1) * .18, .7);
  }
  hit(speed, solid) {
    const loud = clamp(speed / 7, .12, 1);
    this.say(HITS[solid?.m] ?? 'wood:0', loud * .55, mix(1.1, .92, loud));
    if (solid?.m === 'tree') {
      this.say('powder', loud * .3, 1.2);
      this.say('rustle:0', loud * .3);
    }
    if (speed > 3) this.say('thump:1', loud * .4);
  }
  prop({ kind }, speed) { this.say(PROPS[kind] ?? 'parcel', clamp(speed / 6, .1, 1) * .45); }
  hop() { this.say('hop', .22); }
  splash(strength) { this.say('splash', .12 + .35 * strength, mix(1.1, .85, strength)); }
  /** The car was stuck and is lifted back onto the road: five strings, D F# A D F#. */
  rescue() {
    [62, 66, 69, 74, 78].forEach((note, i) => {
      const from = recorded(note, this.desk.light);
      this.desk.play(`kantele:${from}`, { when: this.desk.now + i * .11, volume: .07, pitch: hertz(note) / hertz(from), hall: .5, to: this.desk.car });
    });
    this.say('brush:0', .07, 1.1, .3);
  }
  /** However fast somebody presses, one horn after the other. */
  horn() {
    const { now } = this.desk;
    if (now - this.honked < .5) return;
    this.honked = now;
    this.say('horn', .16, 1, .22);
  }
  /** pitch: around this, never quite the same. The horn stays in tune. */
  say(name, volume, pitch = 1, hall = .12) {
    this.desk.play(name, { volume, pitch: name === 'horn' ? pitch : pitch * mix(.94, 1.07, Math.random()), to: this.desk.car, hall });
  }
}

/** Recordings of the same thing at different speeds: plays the two nearest, each at the right pitch, and fades between them. */
function crossfade(loops, speeds, wanted, loud) {
  const i = clamp(speeds.filter(speed => speed <= wanted).length - 1, 0, speeds.length - 2), t = clamp(Math.log(wanted / speeds[i]) / Math.log(speeds[i + 1] / speeds[i]), 0, 1);
  loops.forEach((loop, k) => loop.set(loud * (k === i ? Math.cos(t * Math.PI / 2) : k === i + 1 ? Math.sin(t * Math.PI / 2) : 0), wanted / speeds[k]));
}
