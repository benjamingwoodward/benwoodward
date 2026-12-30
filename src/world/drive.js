// The car: a heavy off-roader on soft springs that someone who has never played a game can drive.
//
// It is two simple machines in one. Seen from above it is a bicycle: the front wheel steers, the rear wheel follows, and tires only push
// sideways as hard as the surface lets them, so it slides a little on snow and ice. Seen from the side it is a box on four springs that
// leans, squats and dives with every push the tires give it. It always takes steps of 1/120 second, so it drives the same on every screen.
import { makeProps } from './props.js';
import { makeForks } from './forks.js';
import { makeFloor, makeSolids, outline, touching } from './solids.js';

export const CAR = { length: 4.35, width: 1.88, height: 1.86, base: 2.55, track: 1.55, wheel: .42 };

/**
 * How each surface drives.
 *   grip  how hard the tires can push, in m/s2        hold   how quickly a slide is caught, per second
 *   top   speed with full gas, in m/s                 rough  how high its bumps are, and size how far apart, in meters
 */
export const SURFACES = {
  asphalt: { grip: 11.0, hold: 11, top: 14, rough: .003, size: .8 },
  cobble: { grip: 9.5, hold: 10, top: 12, rough: .012, size: .45 },
  wood: { grip: 9.5, hold: 10, top: 12, rough: .007, size: .3 },
  dirt: { grip: 8.8, hold: 8, top: 12.5, rough: .016, size: 1.3 },
  rock: { grip: 8.5, hold: 8, top: 8.5, rough: .035, size: .9 },
  grass: { grip: 7.8, hold: 7, top: 10.5, rough: .024, size: 1.5 },
  sand: { grip: 6.8, hold: 6, top: 8.5, rough: .012, size: 1.8 },
  water: { grip: 6.5, hold: 6, top: 8, rough: .010, size: 1.2 },
  snow: { grip: 6.4, hold: 4.6, top: 12, rough: .007, size: 1.2 },
  deepsnow: { grip: 5.6, hold: 4.2, top: 9, rough: .016, size: 1.6 },
  ice: { grip: 2.6, hold: 1.5, top: 11, rough: 0, size: 1 },
};

const STEP = 1 / 120, GRAVITY = 13;                    // stronger than real: the world is small, and its jumps should feel heavy
const LOCK = .64;                                      // how far the front wheels turn, in radians
const HOP = 3.6;                                       // m/s upward
const EASES = 1.8, STOPS = 2.4;                        // m/s2: how calmly it slows down before a ring where it is going to stop, and how it brakes on the last meters
const LEANS = 1;                                       // m/s: with the foot down the car goes about this much faster than the help would like
const CLOSE = 9, ROLLS = 2;                            // meters and m/s: who lets go so close before a ring still rolls on to it, at least this fast
const SETTLES = 4;                                     // m/s2: at most this hard it brakes by itself for somebody who lets go to read
const SLIDE = 6;                                       // m/s: how fast it slides off something that it has come down on
const LIFTED = 1.6, CLOSE_BY = 7;                      // meters: how high a rescue lifts the car, and how far it carries it over
const MOUTH = 8;                                       // meters: so close to its end a side lane has reached the main road
const WANTS = .7, STILL = 6, TOO_HIGH = 3.2;           // seconds of a pressed pedal after which whoever holds the car gives it back, so many times longer if it was pressed before that, and from this many meters above the ground not just by letting go
const REACH = { near: 3.2, far: .7 };                  // how far ahead the help looks where it steers: so many meters, and so many more for every m/s
const PLAIN = { grip: 1, gravity: 1, power: 1, bounce: 1, size: 1, brisk: 1 }, MOODS = Object.keys(PLAIN);           // how the car and its world are as long as nothing else is said, see mood

// Four springs carry a body that weighs 1. It sinks SAG into them when it stands still, and wobbles about 1.35 times per second.
const SPRING = 18, SAG = GRAVITY / 4 / SPRING, DAMP_IN = .95, DAMP_OUT = 1.35;
const HANG = .20, STOP = .12, END = .22;               // a free wheel hangs down this far; pressed this far it meets the rubber stop, and then the end
const PITCH_WEIGHT = 1.5, ROLL_WEIGHT = .6, YAW_WEIGHT = 1.7;                                             // how hard it is to turn the body, for a car that weighs 1
const NOD = .95, LEAN = .72;                           // how much gas and brakes nod the body, and how much curves lean it

const EASY = .7, CLIFF = 1.05, WALL = 1.7;             // slopes: up to 35 degrees it hardly slows down, from 46 it loses its grip, 60 is a wall
const WADING = .08, FLOATING = .7;                     // meters of water

// Front left, front right, rear left, rear right: x to the right, z to the back.
const WHEELS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([side, end]) => ({ x: side * CAR.track / 2, z: end * CAR.base / 2 }));
// A tire is round: this far from its middle it is this much higher.
const TIRE = [-.28, -.14, .14, .28].map(reach => [reach, CAR.wheel - Math.sqrt(CAR.wheel ** 2 - reach ** 2)]);
// Points under the body: x to the right, y up, z to the back.
const BELLY = [
  [-.8, .40, -2.05], [.8, .40, -2.05], [-.8, .42, 2.05], [.8, .42, 2.05],
  [0, .44, -1.2], [0, .44, 0], [0, .44, 1.2], [-.75, .38, 0], [.75, .38, 0],
];
const EDGES = [[-.75, -1.8], [.75, -1.8], [-.75, 1.8], [.75, 1.8]];              // the corners that a steep bank stops, in the same way: to the right, and to the back

const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI;
const toward = rate => 1 - Math.exp(-rate * STEP);     // the part of the way to go in one step, for something that settles `rate` times per second

/** Soft bumps between -1 and 1, always the same at the same place. */
const lump = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return (n - Math.floor(n)) * 2 - 1; };
function bumps(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return mix(mix(lump(i, j), lump(i + 1, j), u), mix(lump(i, j + 1), lump(i + 1, j + 1), u), v);
}

/**
 * ground: from makeGround. road: from makeRoad. surface: (x, z) -> name, from loadSurface.
 * returnAt(): the point to rescue a driver to during a narrated detour, or null.
 * solids, floors, loose: from collect. solids may also be a finished makeSolids, to share it with the camera.
 */
export function makeDrive({ ground, road, surface, returnAt = () => null, solids: list = [], floors = [], loose = [] }) {
  const solids = list.near ? list : makeSolids(list, ground), floor = makeFloor({ ground, solids, floors });

  // ---------- moods ----------
  const moods = new Set(), mood = { ...PLAIN }, grows = { speed: 0 };
  let big = 1, plain = true;                           // the size of the car: 1 as usual. plain: there is no mood, and the last one has faded away
  const feet4 = WHEELS.map(at => ({ ...at })), made = {};

  /** Everything that depends on how big the car is. A small one has short springs that are hard for its size, so it is as quick on them as a toy. */
  function grow(to) {
    big = to;
    feet4.forEach((foot, i) => { foot.x = WHEELS[i].x * to; foot.z = WHEELS[i].z * to; });
    Object.assign(made, {
      base: CAR.base * to, track: CAR.track * to, width: CAR.width * to, height: CAR.height * to, spring: SPRING / to, sag: SAG * to, hang: HANG * to, stop: STOP * to, end: END * to,
      damp: 1 / Math.sqrt(to), pitch: PITCH_WEIGHT * to * to, roll: ROLL_WEIGHT * to * to, yaw: YAW_WEIGHT * to * to, wading: WADING * to, floating: FLOATING * to,
    });
    box.round = .34 * to; box.half[0] = (CAR.width / 2 - .34) * to; box.half[1] = (CAR.length / 2 - .34) * to; box.heavy = to ** 3;
  }

  /** Lets all moods fade in and out softly. The size overshoots a little, like something made of rubber. */
  function feel() {
    if (plain && !moods.size) return;
    for (const one of moods) if ((one.left -= STEP) <= 0) moods.delete(one);
    let rests = !moods.size;
    for (const key of MOODS) {
      let goal = 1;
      for (const one of moods) goal *= one.change[key] ?? 1;
      if (key === 'size') {
        grows.speed += ((goal - big) * 130 - 13 * grows.speed) * STEP;
        const next = Math.max(big + grows.speed * STEP, .1);
        if (rests && Math.abs(next - 1) + Math.abs(grows.speed) * .1 < 1e-3) { grows.speed = 0; grow(1); } else { grow(next); if (next !== goal) rests = false; }
      } else {
        mood[key] += (goal - mood[key]) * toward(5);
        if (rests && Math.abs(mood[key] - 1) < 1e-3) mood[key] = 1; else rests = rests && mood[key] === 1;
      }
    }
    plain = rests;
  }

  // ---------- what others see ----------
  const wheel = () => ({ y: 0, spin: 0, x: 0, z: 0, ground: 0, surface: 'dirt', load: 1 });
  const car = {
    // The middle of the car at ground level. pitch > 0: nose up. roll > 0: right side up. yaw counts on after a full turn.
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0,
    // speed: along the nose, negative in reverse. slip: of the rear wheels, to the right. turn: to the left, in radians per second.
    vx: 0, vy: 0, vz: 0, speed: 0, slip: 0, turn: 0,
    // steer: the angle of the front wheels in radians, right is positive. lock: how far they can turn at this speed.
    steer: 0, lock: LOCK, throttle: 0, brake: 0,
    // Front left, front right, rear left, rear right. y: how far a wheel is pressed up into the body.
    wheels: [wheel(), wheel(), wheel(), wheel()],
    // Where it is on the road, or on the side lane it took. line is that road or lane.
    surface: 'dirt', line: road, s: 0, side: 0,
    // The fork it is going to take, see forks.js, or null. Its indicator blinks on that side.
    fork: null,
    // Seconds since it left the ground, how rough it feels (0 to 1), and how deep it stands in water (meters).
    air: 0, bump: 0, wet: 0,
    // carried: somebody holds it. held: that is a toy, and not the hand that brings it back to the road. lifted: how many meters that hand holds it up. cuts: how
    // often it was put somewhere else at once.
    carried: false, held: false, lifted: 0, cuts: 0,
    // size: 1 as usual. flips: how far it has turned over in the air, forward and to the right, in radians. That is only to be seen, for the springs it stays upright.
    size: 1, flips: { pitch: 0, roll: 0 },
  };
  const listeners = {};
  /** Calls fn when something happens: land, hit, hop, splash, prop, surface, rescue. Returns a function that ends it. */
  const on = (event, fn) => { (listeners[event] ??= new Set()).add(fn); return () => listeners[event].delete(fn); };
  const emit = (event, ...facts) => listeners[event]?.forEach(fn => fn(...facts));

  // ---------- the car itself ----------
  const now = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, travel: [0, 0, 0, 0], spin: [0, 0, 0, 0] }, before = structuredClone(now);
  const speed = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };                                          // how fast each of them changes, per second
  const nose = { x: 0, z: -1 }, right = { x: 1, z: 0 };                                                   // where the nose points, and where its right side is
  const under = { grip: 9, hold: 9, top: 12 }, feet = [0, 0, 0, 0], feetBefore = [0, 0, 0, 0];            // what the four wheels stand on
  const passing = new Set();                           // what the car is just above or just below
  const box = { x: 0, z: 0, ux: 1, uz: 0, round: .34, half: [CAR.width / 2 - .34, CAR.length / 2 - .34], radius: 0, y: 0, vx: 0, vz: 0, turn: 0, heavy: 1 }, contact = {};
  const input = { steer: 0, gas: 0, brake: 0, exact: false }, hint = { share: 0, steer: 0, ease: 0, halt: 0, ring: null };     // what the driver wants, and the help they get
  let steer = 0, lock = LOCK, throttle = 0, braking = 0, pause = 0, pushAhead = 0, pushRight = 0, climb = 0, tilt = 0, slip = 0, bump = 0;
  let air = 0, wet = 0, kind = 'dirt', hopWanted = 0, hopAgain = 0, hitAgain = 0, held = 0, heldTo = 0, outward = 0, leaves = 0, owed = 0, help = .8, calm = false;
  let storySpeed = null, recentTurn = 0;
  let rings = [], places = [], stop = null, line = road, spot = { s: 0, side: 0, distance: 0 }, home = { line: road, s: 0 }, carry = null, thrown = false, soaked = 0, stuck = 0;
  let flip = null, wants = 0, anew = false;            // the car turns over in the air; for how long somebody has pressed a pedal although a toy holds the car; and have they let go of it since then
  const tail = { x: 0, z: 0 }, circle = { x: 0, z: 0, time: 0 };

  function aim() {
    nose.x = -Math.sin(now.yaw); nose.z = -Math.cos(now.yaw);
    right.x = -nose.z; right.z = nose.x;
    box.x = now.x; box.z = now.z; box.ux = right.x; box.uz = right.z;
  }

  // ---------- springs ----------
  /** Where a wheel would be with its spring at rest. */
  const height = i => now.y + feet4[i].x * Math.sin(now.roll) - feet4[i].z * Math.sin(now.pitch);

  /** The height a round tire gets from the ground: it meets a step before its middle does. Leaves the surface in the middle in floor.kind. */
  function tread(x, z, from) {
    let h = floor.height(x, z, from);
    const middle = floor.kind;
    for (const [reach, higher] of TIRE) h = Math.max(h, floor.height(x + nose.x * reach * big, z + nose.z * reach * big, from) - higher * big);
    floor.kind = middle;
    return h;
  }

  /** The ground pushes the body up by `depth` at a point (x to the right, z to the back). rise: how fast the ground itself comes up there. */
  function lift(x, z, depth, rise) {
    const heavy = 1 + z * z / made.pitch + x * x / made.roll, up = depth / heavy, sinking = rise - (speed.y - speed.pitch * z + speed.roll * x);
    now.y += up; now.pitch -= up * z / made.pitch; now.roll += up * x / made.roll;
    if (sinking <= 0) return;
    const push = sinking / heavy;
    speed.y += push; speed.pitch -= push * z / made.pitch; speed.roll += push * x / made.roll;
  }

  /** Moves the body up and down on its springs. Returns how much of its weight the tires carry, 1 when it stands still. */
  function springs(v) {
    const falling = -speed.y, busy = clamp(Math.abs(v) / 4), pulls = GRAVITY * mood.gravity, damp = made.damp / mood.bounce;                    // busy: bumps are only felt while it rolls
    let push = 0, nod = 0, lean = 0, standing = 0, grip = 0, hold = 0, top = 0, rough = 0;
    for (let i = 0; i < 4; i++) {
      const { x, z } = feet4[i], wheel = car.wheels[i], was = now.travel[i], at = height(i);
      wheel.x = now.x + right.x * x - nose.x * z; wheel.z = now.z + right.z * x - nose.z * z;
      wheel.ground = tread(wheel.x, wheel.z, at + Math.max(was, 0));
      wheel.surface = floor.kind ?? (wet > made.wading ? 'water' : surface(wheel.x, wheel.z));
      const ways = SURFACES[wheel.surface] ?? SURFACES.dirt, px = wheel.x / ways.size, pz = wheel.z / ways.size;
      feet[i] = wheel.ground + ways.rough * busy * (bumps(px, pz) + .8 * bumps(px / 4.3 + 7, pz / 4.3));
      const gap = Math.min(feet[i] - at, 2 * made.end), travel = Math.max(gap, was - 4 * STEP, -made.hang), rate = clamp((travel - was) / STEP, -5, 5);
      now.travel[i] = travel;
      let force = 0;
      if (gap >= travel) {                             // it stands on something and does not hang free
        standing++;
        force = Math.max(made.spring * (travel + made.sag + 14 * Math.max(travel - made.stop, 0)) + rate * (rate > 0 ? DAMP_IN : DAMP_OUT) * damp, 0);
      }
      push += force; nod -= force * z; lean += force * x;
      wheel.load = force * 4 / pulls;
      grip += ways.grip; hold += ways.hold; top += ways.top; rough += ways.rough;
    }
    under.grip = grip / 4 * mood.grip; under.hold = hold / 4 * mood.grip; under.top = top / 4 * (.4 + .6 * mood.power);
    speed.y += (push - pulls) * STEP;
    speed.pitch += (nod + pushAhead * NOD * big) / made.pitch * STEP;
    speed.roll += (lean + pushRight * LEAN * big) / made.roll * STEP;
    if (!standing) glide(v);
    now.y += speed.y * STEP; now.pitch += speed.pitch * STEP; now.roll += speed.roll * STEP;

    for (let i = 0; i < 4; i++) {                      // springs at their end push the body along
      const deep = feet[i] - height(i) - made.end;
      if (deep > 0) { lift(feet4[i].x, feet4[i].z, deep, clamp((feet[i] - feetBefore[i]) / STEP, -4, 4)); now.travel[i] = made.end; }
      feetBefore[i] = feet[i];
    }
    for (const [a, b, c] of BELLY) {
      const x = a * big, y = b * big, z = c * big, at = now.y + y + x * Math.sin(now.roll) - z * Math.sin(now.pitch);
      const deep = floor.height(now.x + right.x * x - nose.x * z, now.z + right.z * x - nose.z * z, at - .4) - at;
      if (deep > 0) lift(x, z, Math.min(deep, .08), 0);
    }
    stayUpright();

    if (standing) thrown = false;
    if (standing && air > .16 && falling > .8) { emit('land', falling); bump = Math.max(bump, clamp(falling / 7)); }
    air = standing || wet > made.floating ? 0 : air + STEP;
    bump += (clamp(rough * 6.5 * busy + Math.abs(speed.roll) * .12 + Math.abs(speed.y - climb * v) * .1) - bump) * toward(5);
    return standing ? Math.min(push / pulls, 1.4) : 0;
  }

  /** In the air the nose slowly follows the arc of the jump, so that it lands on its wheels. */
  function glide(v) {
    const arc = clamp(Math.atan2(speed.y, Math.max(Math.abs(v), 3)) * .55 * (v < 0 ? -1 : 1), -.45, .3);
    speed.pitch += (9 * (arc - now.pitch) - 3.2 * speed.pitch) * STEP;
    speed.roll += (-9 * now.roll - 3.2 * speed.roll) * STEP;
  }

  /** It never rolls over: beyond 40 degrees something pushes it back, and at 55 it ends. */
  function stayUpright() {
    speed.pitch -= 90 * (now.pitch - clamp(now.pitch, -.7, .7)) * STEP;
    speed.roll -= 90 * (now.roll - clamp(now.roll, -.6, .6)) * STEP;
    if (Math.abs(now.pitch) > .95) { now.pitch = clamp(now.pitch, -.95, .95); speed.pitch = 0; }
    if (Math.abs(now.roll) > .85) { now.roll = clamp(now.roll, -.85, .85); speed.roll = 0; }
  }

  /** How steep it stands: climb along the nose, tilt to the right. */
  function slopes(weight) {
    const foot = i => height(i) + now.travel[i], slope = (a, b, c, d, apart) => weight ? clamp((foot(a) + foot(b) - foot(c) - foot(d)) / 2 / apart, -3, 3) : 0;
    climb += (slope(0, 1, 2, 3, made.base) - climb) * toward(18);
    tilt += (slope(1, 3, 0, 2, made.track) - tilt) * toward(18);
  }

  // ---------- a helping hand ----------
  /** How many meters it is to the next ring where the car is going to stop. */
  const toRing = (s, way) => rings.reduce((least, ring) => { const ahead = (ring - s) * way; return ahead > 0 && ahead < least ? ahead : least; }, Infinity);

  /**
   * Nobody should need practice to stay on the road. As long as the visitor leaves the wheel alone, the car keeps to the lane it is in, and it
   * eases off before sharp bends and before a ring where it is going to stop. A short press moves it over a little. Only who keeps steering away from
   * the middle of the road wants to turn off, and then this lets go. It also lets go beside the road, and when the car points away from it.
   * In reverse gear all of this is the same, because the camera looks to where the car goes then too.
   * Fills hint: share is how much of the steering it does (0 to 1), steer where it wants the wheels, and ease how much gas it takes away. When nobody touches
   * the pedals: halt is how hard it brakes, and ring the road meter of a ring that it rolls on to.
   */
  function guide(speed) {
    const back = speed < 0, v = Math.abs(speed), steers = back ? -input.steer : input.steer, turned = Math.abs(steers) > .04 ? Math.sign(steers) : 0;
    held = turned && turned === heldTo ? held + STEP : 0;
    heldTo = turned;
    hint.share = hint.ease = hint.halt = 0;
    hint.ring = null;
    if (!help || input.exact) { recentTurn = 0; leaves = 1; forks.forget(); return; }

    // Everything seen in the direction the car goes along the road: how far right of the middle it is, and how far to the left it points.
    const half = line.width(spot.s) / 2, off = wrap(now.yaw + (back ? Math.PI : 0) - line.at(spot.s).yaw), way = Math.abs(off) > Math.PI / 2 ? -1 : 1;
    const aside = way * spot.side, askew = way > 0 ? off : wrap(off + Math.PI), comesBack = askew * aside > 0;
    const intoBend = turned * way * line.bend(spot.s + way * v * .5) > .015;                              // who steers into a bend wants to follow it
    const fork = forks.choose({ line, s: spot.s, way, steers, bends: intoBend && v > 1, dt: STEP }), toFork = fork ? forks.left(fork, spot.s) : Infinity;
    if (v < (storySpeed === null ? 1 : .15) || line.open && line.length - spot.s < 4) { leaves = 1; return; }
    const close = fork ? 1 : 1 - smooth(half + .1, half + (comesBack ? 4 : 1.5), spot.distance), along = fork ? 1 : 1 - smooth(.5, 1, Math.abs(askew));
    const trust = (storySpeed === null ? smooth(1.2, 3.5, v) : smooth(.18, .85, v)) * close * along * (1 - clamp((back ? input.gas : input.brake) * 4));
    if (!trust) { leaves = 1; return; }

    outward = turned * aside > -.2 * half && turned ? outward + STEP : 0;
    const patience = (intoBend ? 1.1 : .35) * smooth(2, 8, v);
    if (fork) leaves = 0; else leaves += clamp(smooth(patience, patience + .5, outward) * smooth(.3, .7, Math.abs(steers)) - leaves, -STEP / .3, STEP / .1);

    // Slower before bends, before the end of the line and before a ring, as slow as passengers would like it.
    const limit = Math.min(7 * help, under.grip * .62 * mood.brisk), left = line.round || line.open && way > 0 ? Infinity : way > 0 ? line.length - spot.s : spot.s;
    let bend = .002;
    for (let d = 2; d < 4 + v * 1.2; d += 2) bend = Math.max(bend, Math.abs(line.bend(spot.s + way * d)));
    const nextRing = line === road && storySpeed === null ? toRing(spot.s, way) : Infinity, ahead = nextRing > toFork ? Infinity : nextRing;
    const pace = Math.min(Math.sqrt(limit / bend), 3.5 + left * .5, Math.sqrt(2 * EASES * ahead) - LEANS, fork ? forks.pace(fork, toFork, REACH, limit, EASES) : Infinity);
    if (ahead < CLOSE && close * along > .5) hint.ring = spot.s + way * ahead;

    // Steer at a point ahead in the lane, in reverse gear with the rear axle, because that goes first. If it takes a sharper curve than the tires can do,
    // slow down too.
    // Recenter between bends so a driver holding just the accelerator
    // stays on the road. Ease that pull briefly after a correction.
    const sharing = storySpeed !== null && line === road && !fork && !back;
    const pressure = sharing ? smooth(.04, .72, Math.abs(steers)) : 0;
    recentTurn += (pressure - recentTurn) * toward(pressure ? 11 : 1.8);
    const center = storySpeed !== null && line === road && !turned && !fork;
    const keeps = mix(aside, center ? 0 : (line.right ?? aside), center && sharing ? .5 - .22 * recentTurn : .5);
    const reach = REACH.near + v * REACH.far, room = Math.max(half - made.width / 2 - .25, 0), axle = back ? made.base / 2 : 0, over = reach - toFork;
    const goal = over > 0 ? fork.lane.at(fork.end + fork.into * over) : line.at(spot.s + way * reach, way * clamp(keeps + steers * reach * .22, -room, room)), dx = goal.x - now.x + nose.x * axle, dz = goal.z - now.z + nose.z * axle;
    const wanted = Math.atan(2 * made.base * (dx * right.x + dz * right.z) / (dx * dx + dz * dz));
    const most = Math.atan(made.base * under.grip * .85 / Math.max(v * v, 9));
    hint.steer = clamp(wanted, -most, most);
    hint.ease = trust * help * Math.max(smooth(-.4, 1.6, v - pace), smooth(1, 1.8, Math.abs(wanted) / most));
    // A light touch steers right away. A sustained turn progressively
    // releases the wheel, leaving chosen forks and reversing alone.
    const override = sharing ? pressure * mix(.11, 1, smooth(.20, .86, held)) :
      storySpeed !== null && !fork ? smooth(.28, .9, held) * smooth(.3, .75, Math.abs(steers)) : 0;
    hint.share = trust * Math.min(help * 1.5, 1) * (1 - leaves) * (1 - override);

    // Who lets go where there is something to read wants to stay. The car comes to rest before the end of that place.
    const here = line === road && !fork && places.find(({ from, to }) => spot.s > from && spot.s < to);
    if (here) hint.halt = trust * Math.min(v * v / 2 / (way > 0 ? here.to - spot.s : spot.s - here.from), SETTLES);
  }

  // ---------- wheels on the road ----------
  /** How hard the engine pulls at speed v: strong from standstill, gentle beyond cruising speed. */
  const pull = (v, top) => mix(6.8, 2.3, smooth(1.5, 9.5, v)) * (1 - smooth(top - 3, top + .4, v));

  /**
   * The front wheels. When it goes fast they only turn as far as the tires can use, on snow a little further, which starts a gentle slide.
   * Someone with keys can only steer fully or not at all, so at speed the first moment of a press is softer.
   */
  function steering(v) {
    lock = Math.min(LOCK, Math.atan(made.base * Math.min(under.grip * 1.12, 8.4) / Math.max(v * v, 1)));
    const firmly = input.exact ? 1 : 1 - .45 * smooth(4, 9, Math.abs(v)) * (1 - smooth(.1, .6, held));
    const wanted = mix(input.steer * lock * firmly, hint.steer, hint.share);
    steer += clamp((wanted - steer) * toward(15), -2.6 * STEP, 2.6 * STEP);
  }

  /** The push of the engine and the brakes, in m/s2. The brake pedal becomes reverse gear when the car has stood still for a moment. */
  function pedals(v, firm) {
    throttle += (input.gas * (1 - hint.ease) - throttle) * toward(input.gas > throttle ? 11 : 18);
    braking += (input.brake - braking) * toward(18);
    const strong = Math.min(under.grip / 7, 1) * firm;
    let push = 0;
    if (throttle > .02) {
      const top = under.top * (1 - .6 * smooth(.1, .8, wet)) * (.3 + .7 * throttle);
      push = v < -.3 ? Math.min(under.grip, 9) * throttle : (pull(v, top) * mood.power * (.35 + .65 * throttle) + (v < 3 ? 2 * Math.max(climb, 0) : 0)) * strong;
    }
    if (braking < .02) pause = 0;
    else if (v > .3) { push -= Math.min(under.grip * .95, 9.5) * braking; pause = .25; }
    else if ((pause -= STEP) <= 0) push -= 4.2 * braking * (1 - hint.ease) * (1 - smooth(3.4, 4.8, -v)) * strong;
    return push;
  }

  /** The car comes to a ring and stands there. Returns how much faster it has to get for that along the nose, in m/s2, or null when it is there. */
  function comeTo(ring, v) {
    const { s } = line === road ? spot : road.nearest(now.x, now.z, ring), nose = Math.cos(now.yaw - road.at(s).yaw) < 0 ? -1 : 1, way = v < 0 ? -1 : 1;
    const left = (ring - s) * nose * way, fast = Math.abs(v), most = Math.sqrt(2 * STOPS * Math.max(left, 0));
    if (left < .03) return null;
    return way * (fast > most ? -fast * fast / 2 / left : Math.min((Math.min(most, Math.max(fast, ROLLS)) - fast) * 4, 1.5));
  }

  /** Everything the ground does to the car in this step: it drives, brakes, holds it in the curve or lets it slide. */
  function tires(v, weight) {
    const fast = Math.abs(v), steep = Math.hypot(climb, tilt), idle = input.gas < .02 && input.brake < .02, rests = Math.min(weight, 1);
    const push = pedals(v, 1 - smooth(CLIFF, WALL, steep)), ring = stop ?? (idle ? hint.ring : null), comes = ring === null ? null : comeTo(ring, v);
    const parked = !thrown && comes === null && steep < 1 && (stop !== null || fast < .35 && (idle || pause > 0));   // it holds itself, even on a hill

    const heavy = GRAVITY * mood.gravity * mix(.42, 1, smooth(EASY, 1.25, steep)) / (1 + steep * steep) * rests;         // slopes pull it down, but gently. Only on cliffs they win
    const rolling = mix(idle ? Math.max(1.5 + .17 * fast, hint.halt) : .05 * fast, 3.5 + .1 * fast, hint.ease) + 1.5 * Math.max(fast - (v > 0 ? under.top * 1.08 : 5.2), 0);
    const scrub = .55 * Math.abs(speed.yaw * v * Math.sin(steer)), wading = wet > made.wading / 2 ? (.35 + 2.1 * wet) * fast : 0;
    const drag = Math.min((rolling + scrub + wading) * rests, fast / STEP);
    let ahead = parked ? -v * toward(14) / STEP : comes !== null ? clamp(comes, -under.grip * .8, under.grip * .8) * rests : push * weight - climb * heavy - Math.sign(v) * drag;

    // A held accelerator follows the reading pace. This governor can only
    // ease the forward motion. Brake, reverse and side roads stay physical.
    if (storySpeed !== null && line === road && v >= 0 && input.gas && !input.brake && !parked)
      ahead = Math.min(ahead, Math.max(-4.2 * rests, (storySpeed - v) * 6));

    // Sideways, tires resist up to their grip. Gas and brakes use some of it up. Beyond that the car slides.
    const aside = speed.x * right.x + speed.z * right.z, slide = aside + speed.yaw * made.base / 2;        // of the whole car, and of its rear wheels
    const reserve = under.grip * weight * Math.sqrt(1 - Math.min(.6 * Math.abs(push) / under.grip, .8) ** 2);
    const across = parked ? -aside * toward(14) / STEP : clamp(-slide * toward(under.hold) / STEP, -reserve, reserve) - tilt * heavy * (steep < 1 ? .25 : 1);

    if (weight) {
      const most = under.grip * 1.18 / Math.max(fast, 2), angle = Math.atan2(slide, Math.max(fast, 2.5));
      const straighten = (angle - clamp(angle, -.16, .16)) * 2.6 * clamp(v / 2, -1, 1);                   // a long slide ends by itself
      speed.yaw += (clamp(-v * Math.tan(steer) / made.base, -most, most) - straighten - speed.yaw) * toward((under.hold + 2.5) * rests);
    }
    speed.x += (nose.x * ahead + right.x * across) * STEP;
    speed.z += (nose.z * ahead + right.z * across) * STEP;
    pushAhead += (ahead + climb * heavy - pushAhead) * toward(20);
    pushRight += (across + tilt * heavy - pushRight) * toward(20);
    slip = slide;

    // Wheels turn a little faster than the car moves where they spin, and slower where they lock.
    const loose = 1 - Math.min(under.grip / 8, 1), onGround = v + loose * (throttle * 6 * (1 - smooth(2, 9, fast)) - braking * v * .8);
    const rate = weight ? onGround : Math.max(v, throttle * 9);
    for (let i = 0; i < 4; i++) now.spin[i] += rate / (CAR.wheel * big) * STEP;
  }

  /** Water slows it down, and where it is deep the car floats a little. */
  function water() {
    const deep = floor.water(now.x, now.z, now.y), fast = Math.hypot(speed.x, speed.y, speed.z);
    if (deep > made.wading && wet <= made.wading && fast > 1.5) emit('splash', clamp(fast / 9));
    wet = deep;
    if (wet < made.floating) return;
    speed.y += (GRAVITY * 1.5 * smooth(made.floating, made.floating + .35, wet) - 2.4 * speed.y) * STEP;
    speed.x *= 1 - 1.2 * STEP; speed.z *= 1 - 1.2 * STEP;
  }

  // ---------- walls ----------
  function hit(hard, solid) {
    if (hitAgain > 0) return;
    hitAgain = .18;
    bump = Math.max(bump, clamp(hard / 8));
    emit('hit', hard, solid);
  }

  /**
   * Something at (x, z) holds the car up. n: the way back out. part: how much of its speed into the thing it loses. More than 1: it bounces. comes: how fast
   * the thing itself moves that way. Returns the speed with which they have met.
   */
  function knock(x, z, nx, nz, part, comes = 0) {
    const armX = x - now.x, armZ = z - now.z, arm = armZ * nx - armX * nz, closing = comes - (speed.x * nx + speed.z * nz + speed.yaw * arm);
    if (closing <= 0) return 0;
    const push = closing * part / (1 + arm * arm / made.yaw), ahead = nx * nose.x + nz * nose.z, beside = nx * right.x + nz * right.z;
    speed.x += nx * push; speed.z += nz * push; speed.yaw += push * arm / made.yaw;
    speed.pitch += push * ahead * .25; speed.roll += push * beside * .45;                                 // the body keeps going for a moment
    if (input.gas > .1 && ahead < -.05) {              // still on the gas: the nose turns along the wall, or around the tree
      const way = clamp(beside * 3 - (armX * right.x + armZ * right.z) * 1.5 + input.steer, -1, 1);
      speed.yaw += way * ahead * input.gas * 22 * STEP;
    }
    return closing;
  }

  /** Pushes the car out of everything it touches. It bounces softly off and slides along. If it comes down on top of a rock, it slides down from it. */
  function walls() {
    let hardest = 0, what = null, touched = true;
    for (let round = 0; touched && round < 4; round++) {
      touched = false;
      for (const solid of solids.near(now.x, now.z)) {
        const apart = Math.max(now.y + .22 * big - solid.top, solid.bottom - now.y - made.height + .1);          // more than 0: it is below the car, or above it
        if (solid.off || apart > .5 || !touching(box, solid, contact)) { passing.delete(solid); continue; }
        if (apart > 0) { passing.add(solid); continue; }
        const slides = passing.has(solid);
        if (slides && round) continue;
        const { nx, nz, depth, x, z } = contact, comes = solid.vx * nx + solid.vz * nz, hard = comes - (speed.x * nx + speed.z * nz), out = slides ? Math.min(depth, SLIDE * STEP) : depth;
        touched ||= !slides;
        box.x = now.x += nx * out; box.z = now.z += nz * out;
        knock(x, z, nx, nz, hard > 1.5 ? 1 + .2 * mood.bounce : 1, comes);
        if (hard > hardest) { hardest = hard; what = solid; }
      }
    }
    if (hardest > .9) hit(hardest, what);
  }

  /** Ground that is too steep to drive on stops each corner of the car like a wall. */
  function banks() {
    const e = .35;
    for (const [a, b] of EDGES) {
      const side = a * big, end = b * big, x = now.x + right.x * side - nose.x * end, z = now.z + right.z * side - nose.z * end;
      const gx = (ground.height(x + e, z) - ground.height(x - e, z)) / (2 * e), gz = (ground.height(x, z + e) - ground.height(x, z - e)) / (2 * e);
      const steep = Math.hypot(gx, gz);
      if (steep < CLIFF) continue;
      const nx = -gx / steep, nz = -gz / steep, top = ground.height(x - nx * .6, z - nz * .6), level = now.y + side * Math.sin(now.roll) - end * Math.sin(now.pitch);
      if (top < level + .5) continue;                  // downhill it may do what it likes, and an edge that ends below the car is no wall
      const hard = knock(x, z, nx, nz, .5 * smooth(CLIFF, WALL, steep));
      if (hard > 3 && steep > WALL) hit(hard, { m: 'stone' });
    }
  }

  // ---------- one step ----------
  function tick() {
    copy(before, now);
    hopWanted -= STEP; hopAgain -= STEP; hitAgain -= STEP;
    feel();
    if (flip) turnOver();
    if (carry && !carry.where) return hang();
    if (carry && follow()) return;
    aim();
    const v = speed.x * nose.x + speed.z * nose.z, weight = springs(v);
    if (hopWanted > 0 && air < .1 && hopAgain <= 0) {
      speed.y = Math.max(speed.y, 0) + HOP * mood.bounce ** .4 * (1 - .6 * smooth(.3, .9, wet));
      hopWanted = 0; hopAgain = .3;
      emit('hop');
    }
    slopes(weight);
    guide(v);
    steering(v);
    tires(v, weight);
    if (weight) banks();
    water();

    const fast = Math.hypot(speed.x, speed.z) || 1, grade = ((speed.x * nose.x + speed.z * nose.z) * climb + (speed.x * right.x + speed.z * right.z) * tilt) / fast;
    const level = STEP / Math.hypot(1, grade);         // on a slope, a part of the way goes up or down
    now.x += speed.x * level; now.z += speed.z * level; now.yaw += speed.yaw * STEP;
    aim();
    walls();
    whereabouts();
    trouble();
    box.y = now.y; box.vx = speed.x; box.vz = speed.z; box.turn = speed.yaw;
    props.step(STEP, box, slower);
  }

  const slower = factor => { speed.x *= factor; speed.z *= factor; };

  /** Keeps track of the road and the surface. */
  function whereabouts() {
    spot = line.nearest(now.x, now.z, spot.s);
    if (forks.taken) turnsOff(forks.taken);
    else if (spot.distance > line.width(spot.s) / 2 + .6) { // maybe it took a side lane, or came back from one
      const other = road.closest(now.x, now.z, now.y);
      if (other.line !== line && other.distance < other.line.width(other.s) / 2 + .2) { line = other.line; spot = other; }
    } else if (!air && wet < .2) { home.line = line; home.s = spot.s; }
    const [, , left, right] = car.wheels, below = wet > made.wading ? 'water' : left.surface === right.surface ? left.surface : kind;
    if (below !== kind) { kind = below; emit('surface', kind); }
  }

  /** The car is in the turn at a fork. As soon as it is in the lane and looks along it, it is on that. */
  function turnsOff(fork) {
    const { lane, end, into } = fork, next = lane.nearest(now.x, now.z, end), inside = forks.inside(fork, next.s), off = Math.abs(wrap(now.yaw + (into < 0 ? Math.PI : 0) - lane.at(next.s).yaw)), back = Math.PI - off;
    if (next.distance > lane.width(next.s) / 2 + .6 || inside < 1 || Math.min(off, back) > .4 && inside < MOUTH) return;
    line = lane; spot = next;
    forks.forget();
  }

  const forks = makeForks(road, (at, tight) => isFree(at, tight));

  // ---------- out of trouble ----------
  /** Notices when the car cannot get on by itself, and brings it back to the road. */
  function trouble() {
    const trying = input.gas > .2 && (storySpeed === null || storySpeed > .75) || input.brake > .2, lost = Math.max(Math.abs(now.x), Math.abs(now.z)) > ground.info.size / 2 - 1;
    const dx = now.x - tail.x, dz = now.z - tail.z, gap = Math.hypot(dx, dz), follow = Math.max(1 - .5 / gap, toward(2));
    tail.x += dx * follow; tail.z += dz * follow;      // like something on a short string. When it catches up, the car gets nowhere, even if it shakes
    soaked = wet > made.floating || lost ? soaked + STEP : 0;
    stuck = trying && gap < .3 ? stuck + STEP : 0;
    if (!trying || Math.hypot(now.x - circle.x, now.z - circle.z) > 3) Object.assign(circle, { x: now.x, z: now.z, time: 0 });
    circle.time += STEP;                               // this grows when it is trapped between things: always driving, getting nowhere
    if (soaked > 1.4 || stuck > 1.4 || circle.time > 9) rescue();
  }

  /** Is there room for the car here? tight: so many meters may be missing. */
  function isFree({ x, y, z, yaw }, tight = 0) {
    const there = { ...box, x, z, ux: Math.cos(yaw), uz: -Math.sin(yaw) }, atItsHeight = solid => solid.top > y + .22 * big && solid.bottom < y + made.height;
    return !solids.near(x, z).some(solid => !solid.off && atItsHeight(solid) && touching(there, solid, contact) && contact.depth > tight);
  }

  /** Where the end of a side lane that is near s meets the main road, as a road meter. Null if the lane just ends there, like the one to the chapel. */
  function meets(lane, s) {
    const end = lane.at(s < lane.length / 2 ? 0 : lane.length), spot = road.nearest(end.x, end.z);
    return spot.distance < road.width(spot.s) / 2 + lane.width(s) / 2 && Math.abs(road.at(spot.s).y - end.y) < 2 ? spot.s : null;
  }

  /** The closest place to s where the car has room on this road. */
  const roomOn = (line, s) => [0, 3, -3, 6, -6, 9, -9, 14].map(d => clamp(s + d, 3, line.length - 4)).find(s => isFree(line.at(s))) ?? s;

  /** Where the hand holds the car at t, from 0 to 1. over: how much of the way to the road is behind it. */
  function inHand({ from, to, leaps }, t) {
    const over = leaps ? +(t >= .5) : smooth(.12, .92, t), up = LIFTED * (1 - (2 * t - 1) ** 2);
    return { over, up, x: mix(from.x, to.x, over), y: mix(from.y, to.y + .45, over) + up, z: mix(from.z, to.z, over) };
  }

  /** Would the hand carry the car through a hill, a wall or a tree? */
  function isBlocked(trip) {
    for (let t = .1; t < .95; t += .05) {
      const { x, y, z } = inHand(trip, t);
      if (ground.height(x, z) > y) return true;
      if (solids.near(x, z).some(solid => !solid.off && solid.top > y && solid.bottom < y + made.height && outline(solid, x, z, contact).gap < 1.2)) return true;
    }
    return false;
  }

  /**
   * The way a hand picks up a toy car: up, over to the road, and gently down. If the road is not close by, or if something is in between, there
   * is a cut: the car goes up here and comes down there. Flying over roofs, with a camera that tries to follow, would only make people dizzy.
   * to: a meter of the main road, for whoever does not want to go back to where the car was on a road or lane last.
   */
  function rescue(to = null) {
    to ??= returnAt();
    const held = !!carry?.where;
    if (held) letGo('freed');                          // whoever holds the car gives it back
    if (carry && !(held && to !== null)) return;       // from out at sea that has already sent it on its way, but to the shore it came from, and somebody may want it elsewhere
    let { line: way, s } = to === null ? home : { line: road, s: to }, p = way.at(s);
    if (to === null && Math.hypot(p.x - now.x, p.z - now.z) > 24) ({ line: way, s } = road.closest(now.x, now.z, now.y));
    // At the end of a side lane it goes on to the main road. A fence may stand in between, and back on the lane it would only meet it again. If the lane just ends there, the car looks back to where it came from.
    const ends = way !== road && !way.round && Math.min(s, way.length - s) < MOUTH, main = ends ? meets(way, s) : null;
    if (main !== null) { way = road; s = main; }
    p = way.at(s = roomOn(way, s));
    const back = way !== road && (ends ? s > way.length / 2 : Math.abs(wrap(now.yaw - p.yaw)) > 2), turn = wrap(p.yaw + (back ? Math.PI : 0) - now.yaw);
    carry = { t: 0, up: 0, time: calm ? STEP : 1.3, from: { ...now }, to: { ...p, yaw: now.yaw + turn } };
    carry.leaps = calm || Math.hypot(p.x - now.x, p.z - now.z) > CLOSE_BY || Math.abs(turn) > 1.6 || isBlocked(carry);
    home = { line: way, s };
    slower(0);
    forks.forget();
    speed.y = speed.yaw = stuck = soaked = circle.time = 0;
    emit('rescue');
  }

  /** One step in the hand. The car swings a little, like something held from above. */
  function hang() {
    const { from, to, leaps, time } = carry, t = Math.min(carry.t + STEP / time, 1), { over, up, x, y, z } = inHand(carry, t);
    const cut = leaps && t >= .5 && carry.t < .5;
    const ax = leaps ? 0 : (x - now.x) / STEP - speed.x, az = leaps ? 0 : (z - now.z) / STEP - speed.z;
    carry.t = t; carry.up = up;
    speed.x += ax; speed.z += az;
    now.x = x; now.y = y; now.z = z; now.yaw = mix(from.yaw, to.yaw, over);
    if (over > .5) { ({ line } = home); spot = line.nearest(x, z, home.s); }
    if (cut) { copy(before, now); car.cuts++; }
    aim();
    speed.pitch += (clamp((ax * nose.x + az * nose.z) * -1.4, -14, 14) - 26 * now.pitch - 4 * speed.pitch) * STEP;
    speed.roll += (clamp((ax * right.x + az * right.z) * 1.4, -14, 14) - 26 * now.roll - 4 * speed.roll) * STEP;
    now.pitch += speed.pitch * STEP; now.roll += speed.roll * STEP;
    for (let i = 0; i < 4; i++) now.travel[i] = Math.max(now.travel[i] - 3 * STEP, -made.hang);
    air += STEP; wet = throttle = braking = slip = climb = tilt = pushAhead = pushRight = 0; steer *= 1 - 8 * STEP;
    if (t < 1) return;
    slower(0);
    speed.y = -1.2; speed.yaw = 0;
    tail.x = circle.x = now.x; tail.z = circle.z = now.z;
    carry = null;
  }

  // ---------- in the hands of somebody else ----------
  /** Where the point `by` of the car is, seen from its middle, when it is held like this. */
  function armTo([x, y, z], { yaw, pitch, roll }, out) {
    const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
    const a = x * cr - y * sr, b = x * sr + y * cr, c = b * cp - z * sp, d = b * sp + z * cp;             // first it rolls, then it pitches, then it turns, as in car.js
    out.x = a * cy + d * sy; out.y = c; out.z = d * cy - a * sy;
    return out;
  }
  const arm = { x: 0, y: 0, z: 0 }, hand = { x: 0, z: 0, vx: 0, vz: 0 };

  /** One step in the claw, on the hook or on the belt of a toy, see hold. Returns false as soon as the car is free. */
  function follow() {
    const { by, loose } = carry, at = carry.where(carry.t += STEP, STEP);
    const pressed = input.gas > .3 || input.brake > .3;
    anew ||= !pressed;
    wants = pressed ? wants + STEP / (anew ? 1 : STILL) : 0;
    if (!at || wants > (typeof carry.keeps === 'function' ? carry.keeps(carry.t) : carry.keeps)) { letGo(at ? 'freed' : 'dropped'); return !!carry; }
    const { pitch = 0, roll = 0, yaw = now.yaw, stands = carry.stands } = at, { x, y, z } = now, starts = carry.t < STEP * 1.5, stiff = 26 + 340 * (1 - loose) ** 2, calms = 4 + 32 * (1 - loose);
    if (starts) Object.assign(hand, { x: at.x, z: at.z, vx: 0, vz: 0 });
    const vx = (at.x - hand.x) / STEP, vz = (at.z - hand.z) / STEP, ax = vx - hand.vx, az = vz - hand.vz;
    Object.assign(hand, { x: at.x, z: at.z, vx, vz });
    speed.yaw = clamp(wrap(yaw - now.yaw) / STEP, -9, 9);
    now.yaw += wrap(yaw - now.yaw);
    armTo(by.map(v => v * big), now, arm);
    now.x = at.x - arm.x; now.y = at.y - arm.y; now.z = at.z - arm.z;
    if (!starts) { speed.x = (now.x - x) / STEP; speed.y = (now.y - y) / STEP; speed.z = (now.z - z) / STEP; }
    aim();                                             // now it lags behind the hand, like everything that hangs
    speed.pitch -= clamp((ax * nose.x + az * nose.z) * 1.4, -.5, .5) * loose + (stiff * (now.pitch - pitch) + calms * speed.pitch) * STEP;
    speed.roll -= clamp((ax * right.x + az * right.z) * 1.4, -.5, .5) * loose + (stiff * (now.roll - roll) + calms * speed.roll) * STEP;
    now.pitch += speed.pitch * STEP; now.roll += speed.roll * STEP;
    for (let i = 0; i < 4; i++) {
      now.travel[i] = stands ? now.travel[i] * (1 - 8 * STEP) : Math.max(now.travel[i] - 3 * STEP, -made.hang);
      now.spin[i] += (at.rolls ?? 0) / (CAR.wheel * big) * STEP;
      const { x: a, z: b } = feet4[i], wheel = car.wheels[i];                                            // others want to know where the wheels are, for tracks and sounds
      wheel.x = now.x + right.x * a - nose.x * b; wheel.z = now.z + right.z * a - nose.z * b; wheel.load = 0;
    }
    air = stands ? 0 : air + STEP; bump *= 1 - 5 * STEP; wet = throttle = braking = slip = climb = tilt = pushAhead = pushRight = 0; steer *= 1 - 8 * STEP;
    ({ line, ...spot } = road.closest(now.x, now.z, now.y));
    box.y = now.y; box.vx = speed.x; box.vz = speed.z; box.turn = speed.yaw;
    props.step(STEP, box, slower);                     // what it swings into falls over
    return true;
  }

  /** The car is free again. It keeps the speed that it had, so whoever swings it can throw it. how: 'dropped', 'freed' or 'taken', see hold. */
  function letGo(how) {
    const { ends } = carry, deep = now.y - floor.height(now.x, now.z, now.y + .3);
    carry = null;
    wants = 0;
    thrown = true;
    WHEELS.forEach((w, i) => { feetBefore[i] = height(i); });
    tail.x = circle.x = now.x; tail.z = circle.z = now.z;
    circle.time = stuck = soaked = 0;
    if (how === 'freed') { slower(.3); speed.y = Math.min(speed.y, 0); speed.yaw *= .3; }
    ends?.(how);
    if (how === 'freed' && !carry && (deep > TOO_HIGH || deep < -.3 || !isFree(now, .2))) rescue();
  }

  /** The car turns over in the air. Whoever comes down sooner than they thought is upright in a moment. */
  function turnOver() {
    const lands = !air && !carry && flip.t > .12;
    flip.t = Math.min(flip.t + STEP * (lands ? 5 : 1), flip.time);
    if (flip.t >= flip.time) flip = null;
  }

  // ---------- for everybody else ----------
  function copy(a, b) {
    a.x = b.x; a.y = b.y; a.z = b.z; a.yaw = b.yaw; a.pitch = b.pitch; a.roll = b.roll;
    for (let i = 0; i < 4; i++) { a.travel[i] = b.travel[i]; a.spin[i] = b.spin[i]; }
  }

  /** Writes what others see. Screens rarely draw exactly on a step, so this shows the car between the last two. */
  function show(t) {
    for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'roll']) car[key] = mix(before[key], now[key], t);
    for (let i = 0; i < 4; i++) { car.wheels[i].y = mix(before.travel[i], now.travel[i], t); car.wheels[i].spin = mix(before.spin[i], now.spin[i], t); }
    car.vx = speed.x; car.vy = speed.y; car.vz = speed.z; car.speed = carry ? 0 : speed.x * nose.x + speed.z * nose.z; car.slip = slip; car.turn = speed.yaw;
    car.steer = steer; car.lock = lock; car.throttle = throttle; car.brake = braking; car.surface = kind; car.line = line; car.s = spot.s; car.side = spot.side; car.fork = forks.taken;
    car.air = air; car.bump = bump; car.wet = wet; car.carried = !!carry; car.held = !!carry?.where; car.lifted = carry?.up ?? 0; car.size = big;
    const over = flip ? smooth(0, 1, flip.t / flip.time) * 2 * Math.PI : 0;
    car.flips.pitch = over && over * flip.pitch; car.flips.roll = over && over * flip.roll;
  }

  /** Puts the car somewhere, at rest. y is needed only where there is more than one floor. If a house stands there by now, it goes to the road. */
  function put(x, z, yaw, y) {
    if (carry?.where) { const { ends } = carry; carry = null; ends?.('taken'); }
    flip = null;
    forks.forget();
    ({ line, ...spot } = road.closest(x, z, y));
    let from = y ?? Math.max(ground.height(x, z), spot.distance < 4 ? line.at(spot.s).y : -Infinity);
    if (!isFree({ x, y: from, z, yaw }, .3)) {
      ({ x, y: from, z, yaw } = line.at(roomOn(line, spot.s)));
      spot = line.nearest(x, z, spot.s);
    }
    Object.assign(now, { x, y: from, z, yaw, pitch: 0, roll: 0 });
    for (const key in speed) speed[key] = 0;
    steer = throttle = braking = pause = pushAhead = pushRight = climb = tilt = slip = bump = air = wet = soaked = stuck = held = outward = leaves = recentTurn = 0;
    carry = null;
    aim();
    feet4.forEach((w, i) => { feetBefore[i] = tread(x + right.x * w.x - nose.x * w.z, z + right.z * w.x - nose.z * w.z, from + .3); now.travel[i] = 0; });
    const [fl, fr, rl, rr] = feetBefore;
    now.y = (fl + fr + rl + rr) / 4;
    now.pitch = Math.asin(clamp((fl + fr - rl - rr) / 2 / made.base, -.8, .8)); now.roll = Math.asin(clamp((fr + rr - fl - rl) / 2 / made.track, -.7, .7));
    Object.assign(tail, { x, z }); Object.assign(circle, { x, z, time: 0 });
    home = { line, s: spot.s };
    copy(before, now);
    car.cuts++;
    show(1);
  }

  grow(1);
  const props = makeProps({ solids, floor, emit });
  for (const { kind, x, z, ...rest } of loose) props.add(kind, x, z, rest);

  return {
    car, props, solids, floor, on, rescue, put, forks,

    // ---------- for toys ----------
    /** Gives the car a push, at once: so many m/s more to the east (x), up (y) and to the south (z), and so many radians per second more around its axes. Not while somebody holds it. */
    push({ x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0 }) {
      if (carry) return false;
      speed.x += x; speed.z += z; speed.yaw += yaw; speed.pitch += pitch; speed.roll += roll;
      speed.y = y > 0 ? Math.max(speed.y, 0) + y : speed.y + y;
      return thrown = true;
    },
    /**
     * Throws the car on a bow, so that it comes down there after so many seconds: { x, z } on the ground, or { x, y, z }, and with yaw it turns on the way to look in that
     * direction. Unlike push this forgets how fast it was. Not while somebody holds it.
     */
    send({ x, z, y = floor.height(x, z, now.y + 1), yaw = now.yaw }, seconds) {
      if (carry) return false;
      speed.x = (x - now.x) / seconds; speed.z = (z - now.z) / seconds; speed.y = (y - now.y) / seconds + GRAVITY * mood.gravity * seconds / 2;
      speed.yaw = wrap(yaw - now.yaw) / seconds;
      return thrown = true;
    },
    /**
     * Somebody takes the car: a claw, a hook, a belt, balloons.
     *   where(t, dt)  is asked 120 times per second where the point `by` of the car is now: { x, y, z, yaw }, and if it is held at an angle also pitch and roll. t: seconds
     *                 since then. rolls: m/s, if its wheels turn meanwhile. Without an answer it lets go, and the car flies on as fast as it was moved
     *   by            that point, in meters from its middle at ground level: to the right, up, to the back. Its roof is [0, 1.86, .3]
     *   loose         1 swings like a toy on a string, 0 is held firmly
     *   stands        it stands on something instead of hanging in the air. where() may say it too, if that changes
     *   keeps         seconds that somebody has to press a pedal until they have the car back, or a function of t that tells them. Whoever comes with a pressed pedal has not seen yet what holds
     *                 them, so that takes longer
     *   ends(how)     it is over: 'dropped' it has let go, 'freed' the visitor wants to drive, 'taken' the car is somewhere else now
     * Returns false if somebody holds it already.
     */
    hold(where, { by = [0, 0, 0], loose = 1, stands = false, keeps = WANTS, ends } = {}) {
      if (carry) return false;
      carry = { where, by, loose, stands, keeps, ends, t: 0, up: 0 };
      wants = held = 0;
      anew = false;
      return true;
    },
    /** Where a point of the car is now, given as for hold: { x, y, z }. */
    point(by) {
      const at = armTo(by.map(v => v * big), now, {});
      return { x: now.x + at.x, y: now.y + at.y, z: now.z + at.z };
    },
    /** Takes the car out of the hands of whoever holds it. */
    free() { if (carry?.where) letGo('freed'); },
    /** Lets the car turn over in the air, only to be seen: so many full turns backward (or, with a minus, forward) and to the left (or to the right), within so many seconds. */
    flip({ pitch = 0, roll = 0, seconds = 1 }) { flip = { pitch, roll, time: seconds, t: 0 }; },
    /**
     * For a while the car or its world is different: { grip, gravity, power, bounce, size, brisk }, each as a part of what is usual. { gravity: .2 } is the moon, { size: .4 } a toy car.
     * brisk: how much sideways push the help allows in a bend.
     * Several at once count together. Returns a function that ends it.
     */
    mood(change, seconds = Infinity) { const one = { change, left: seconds }; moods.add(one); return () => { moods.delete(one); }; },
    /**
     * A timed pass along a surveyed line. Same tyres, surface samples and
     * suspension stance as a landing. Keep the physics state in sync so a
     * driver can take the wheel at any frame, even halfway through a bend.
     */
    followLine(path, s, side, velocity, dt) {
      line = path;
      spot = { s, side, distance: Math.abs(side) };
      const p = line.at(s, side);
      now.x = p.x; now.z = p.z; now.yaw = p.yaw;
      aim();
      const bend = line.bend(s);
      speed.x = velocity * nose.x; speed.z = velocity * nose.z; speed.yaw = -bend * velocity;
      steer = Math.atan(made.base * bend);
      braking = Math.abs(car.speed) > Math.abs(velocity) + .01 ? .6 : 0;
      throttle = Math.min(.5, Math.abs(velocity) * .085);
      feet4.forEach(({ x, z }, i) => {
        const wheel = car.wheels[i];
        wheel.x = now.x + right.x*x - nose.x*z;
        wheel.z = now.z + right.z*x - nose.z*z;
        feetBefore[i] = wheel.ground = tread(wheel.x, wheel.z, p.y + .4);
        wheel.surface = floor.kind ?? surface(wheel.x, wheel.z);
        wheel.load = 1;
        now.spin[i] += velocity * dt / (CAR.wheel * big);
        now.travel[i] = 0;
      });
      kind = car.wheels[2].surface;
      const [fl,fr,rl,rr] = feetBefore;
      now.y = (fl+fr+rl+rr)/4;
      now.pitch = Math.asin(clamp((fl+fr-rl-rr)/2/made.base,-.8,.8));
      now.roll = Math.asin(clamp((fr+rr-fl-rl)/2/made.track,-.7,.7)) - clamp(bend*velocity*velocity*.006,-.04,.04);
      home = { line, s };
      copy(before,now);
      show(1);
    },
    /** Puts the car on the road at s, side meters to the right of the middle. Without yaw it looks along the road. */
    place(s, side = 0, yaw) { const p = road.at(s, side); put(p.x, p.z, yaw ?? p.yaw, p.y); },
    /**
     * Moves everything on by dt seconds, with what makeInput().read() returns: steer from -1 to 1, gas and brake from 0 to 1, hop once.
     * exact: no help with the steering, for a driver that knows the road.
     */
    step(dt, { steer = 0, gas = 0, brake = 0, hop = false, exact = false } = {}) {
      input.steer = clamp(steer || 0, -1, 1); input.gas = clamp(gas || 0); input.brake = clamp(brake || 0); input.exact = exact;
      if (hop) hopWanted = .14;
      owed += dt > 0 ? Math.min(dt, .1) / STEP : 0;
      while (owed >= 1 - 1e-6) { tick(); owed--; }
      show(clamp(owed));
    },
    /** The rings where the car is going to stop, in meters along the main road. It eases down before them, from both sides, and who lets go shortly before one rolls on to it. */
    get storySpeed() { return storySpeed; },
    set storySpeed(mps) { storySpeed = mps; },
    set rings(list) { rings = list; },
    /** The car drives by itself to this meter of the main road, which is not far away any more, and stands there. Null: it is free again. */
    set stop(s) { stop = s; },
    /** Where along the main road there is something to read: [{ from, to }]. Who lets go there comes to rest before the end of it. */
    set places(list) { places = list; },
    /** How much the car helps to follow the road, 0 to 1. */
    get help() { return help; }, set help(v) { help = clamp(v); },
    /** For visitors who prefer less motion: the way back to the road is a plain cut. */
    get calm() { return calm; }, set calm(v) { calm = v; },
  };
}
