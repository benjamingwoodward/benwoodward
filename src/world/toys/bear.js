// The teddy bear who thinks it is driving. It pulls up at the start line beside the car, in a soapbox and with a steering wheel of light. When the car sets off, so does the bear,
// faster and faster, into a bale of hay. It flies on alone and comes down on the roof of the car. Its wheel comes a little later, and from there on it drives: it steers when the
// visitor steers, leans far too much, and answers the horn. At the giant desk, where a photo shows the child with both hands on such a wheel, it climbs down and goes home.
// The second time its soapbox lies in the hay, and it stands at the road like a hitchhiker. The third time it has learned something, and wears a helmet.
//
// The bear has its own plan and its own speed. Only what flies aims at the roof, wherever that is by then. The car is never touched.
import * as T from 'three';
import { makePath, makeSpring, smooth, within, wrap } from '../places/motion.js';
import { clamp, makeWay, mix } from './moves.js';

const { PI, abs, atan2, cos, exp, hypot, max, min, sin, sqrt } = Math;

// Places on the island, most of them as [road meter, meters to the right of the middle].
const TRACK = [[-3.4, -3.4], [0, -2.4], [3.6, -1.5], [6.6, -1.35], [8.8, -1.05], [10.7, -1.6], [12, -2.65], [12.95, -3.2]];                         // from behind the camera to the start line, and on into the hay
const WAITING = [2.2, -1.85], THUMB = [2.3, -2.5];      // where it waits beside the car, in its soapbox or later as a hitchhiker. Further on the car would hide it from those who hold their phone upright
const HOME = [[47.4, -3.3], [47.8, -4.5]];             // its way from the car to the giant desk
const DESK = [42.75, 2.6, 33.5];                       // x, y, z: the corner of the desk where it sits then
const START = [9, -2], NEAR = 34, FAR = 42;            // the toy is awake so many meters around the start, and is drawn from so far away
const RING = 43, ENDS = 50;                            // road meters: where it gets off if the car stands there, and where it jumps off if not
const GROWS = .4;                                      // at that ring the camera looks from far away, so there the bear is so much larger
const AT_START = ['away', 'comes', 'waits', 'races', 'begs'];                       // as long as it does one of these, only a car near the start wakes it
const LOST = 24;                                       // meters: when the car is so far away and nobody looks, the bear is back at the start

const COMES = 4.4, BRAKES = 5;                         // m/s and m/s²: how it pulls up
const SPEEDS_UP = 11, FASTEST = 14, RACES = 1.9;       // m/s² and m/s: how it races, and how many seconds before a car that comes from the other side it has to be off the road
const LATE = 7.5, BEHIND = [-4.6, .4, 9.5];              // road meter: who drives and is further already when the bear wakes up would not see the race any more. The bear comes flying from there, as seen from the car

// Places on the car, in meters from its middle at ground level: to the right, up, to the back.
const SEAT = [-.42, 1.815, .02];                       // the front left corner of the roof. From behind it hides as little of the road as anywhere
const ROOF = [-.05, 1.83, .45];                        // where it comes down

// The bear itself, in meters from the seat of its trousers. Its front is +z, and its left is +x.
const NECK = [0, .315, 0], SHOULDER = [.135, .265, .02], HIP = [.085, .075, .03], EAR = [.140, .268, 0], SCARF = [.06, .315, -.09];
const ARM = .262, TALL = .175, BELLY = .25, THIN = .16;                      // how long an arm is, how much higher it is when it stands, the point it tumbles around, and how high that is when it lies there
const WHEEL = [0, .31, .29], TILT = 1.08, RIM = .27;   // where it holds its wheel, how steep, and how far from the middle
const BOX = { seat: [0, .235, -.1], wheel: .176, nose: .64, axle: .4, half: .46 };                         // its soapbox

/** Whatever an act says nothing about: it sits there and holds its wheel. Angles are radians. */
const SITS = {
  bends: 0, leans: 0, turns: 0,                        // its body: forward, to its right, around to its left
  nods: 0, tips: 0, looks: 0,                          // its head, the same way
  stands: 0, up: 0, lies: 0,                           // 1: it is on its feet. Meters above that. 1: it lies on its belly
  legs: [0, 0], apart: .34,                            // how far each leg hangs down, and how far they spread
  paws: [null, null],                                  // where they are, seen from its body, the left one first. null: at the wheel
  holds: WHEEL, tilt: TILT, steers: 0,                 // its wheel: where, how steep, and how far it is turned to the right
  wind: 0,                                             // what blows its ears and its scarf back
};

/** While it waits it looks over to the car, nods, and lets its engine roar. */
const WAITS = makeWay([{ t: 0, eyes: 0, nods: 0, revs: 0 }, { t: .3, eyes: 1 }, { t: .8, nods: 0 }, { t: .95, nods: .4 }, { t: 1.1, nods: 0 }, { t: 1.25, nods: .4 }, { t: 1.4, nods: 0 }, { t: 1.9, eyes: 1 }, { t: 2.2, eyes: 0, revs: 0 },
  { t: 2.6, revs: 1 }, { t: 3.5, revs: 1 }, { t: 3.7, revs: 0 }, { t: 4.8 }]), ROUND = 4.8;
/** After the first flight. It lies there, shakes its head, sits up, shows its empty paws, and looks up: there it comes. */
const WAKES = makeWay([{ t: 0, lies: 1, lifts: 0, dizzy: 0, shows: 0, looks: 0 }, { t: .34, lifts: 0 }, { t: .44, lifts: 1, dizzy: 1 }, { t: .72, lies: 1, dizzy: .8 }, { t: .92, lies: 0, dizzy: 0 }, { t: .95, shows: 0 }, { t: 1.05, shows: 1 }, { t: 1.22, looks: 0 }, { t: 1.32, looks: 1 }]);
/** With a helmet everything works. It sits there like somebody who gets ten points for that. */
const SHINES = makeWay([{ t: 0, cheers: 1 }, { t: .5, cheers: 1 }, { t: .66, cheers: 0 }]);
/** How it leaves the car at the ring: down the windshield, and a bow on the hood. turns: 1 is toward the visitor. lifts: its wheel over its head. */
const LEAVES = makeWay([{ t: 0, x: SEAT[0], y: SEAT[1], z: SEAT[2], turns: 0, bends: 0, stands: 0, lifts: 0, bows: 0 }, { t: .3, z: -.14, bends: .3 }, { t: .45, y: 1.77, z: -.26, bends: -.4, lifts: 1 }, { t: .9, y: 1.25, z: -.98, bends: -.45 },
  { t: 1.05, y: 1.22, z: -1.22, bends: .35 }, { t: 1.4, z: -1.4, bends: 0, stands: 1, lifts: 0 }, { t: 1.75, turns: 1, bows: 0 }, { t: 2.2, bows: 1 }, { t: 2.55, bows: 1 }, { t: 2.95, bows: 0 }, { t: 3.2 }]), LEFT = 3.2, SLIDES = .35;

/**
 * How it gets on the car. seconds: in the air. high: meters above both ends. spins: somersaults. looks: which way in the end, 0 is toward the visitor. grows: how much larger it is up there, because the visitor
 * should see its face. drops: its wheel is thrown higher, and comes so many seconds after it. next: what it does there.
 */
const FLIGHTS = {
  first: { seconds: 1.4, high: 2.7, spins: 1, lands: ROOF, looks: 0, flat: true, grows: .55, drops: 1.4, next: 'wakes' },
  leap: { seconds: .9, high: 1.2, spins: 0, lands: ROOF, looks: PI, grows: .2, next: 'surfs' },
  third: { seconds: 1.4, high: 3.1, spins: 2, lands: ROOF, looks: 0, grows: .55, drops: .95, next: 'shines' },
  calm: { seconds: 1.3, high: .9, spins: 0, lands: SEAT, looks: PI, grows: 0, next: 'drives' },
};
const HAY = ['#e0b04c', '#f0cc74', '#cf9a3c'];

export const finds = { bear: 'Then you gave a bear a lift' };

export function create(world) {
  const { car, road, ground, solids, stage, look, play, shake, later, found, calm } = world;
  const v = new T.Vector3(), there = new T.Vector3(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ');
  const body = new T.Vector3(), p = new T.Vector3(), from = new T.Vector3(), goal = new T.Vector3();                      // on the island: its middle, where it flies, where that began, where a jump ends. On the car `from` is where it came down
  const AHEAD = new T.Vector3(0, 0, 1), HELD = new T.Quaternion().setFromEuler(new T.Euler(-TILT, 0, 0));                 // HELD: how its wheel is turned in its paws when it looks back at the visitor
  const spot = ([s, side]) => { const { x, z } = road.at(s, side); return new T.Vector3(x, ground.height(x, z), z); };
  const start = spot(START), along = spot([START[0] + 1, START[1]]).sub(start).setY(0).normalize();

  let bear = null, cart = null, bale = null, wreck = null, path = null, line = 0;                         // as soon as the pack is there. line: meters on its path to where it waits
  let act = 'away', time = 0, clock = 0, rides = 0;    // rides: how often it has been on the car
  let way = 0, speed = 0;                              // the soapbox: meters from the beginning of its path, m/s
  let takeOff = null, flight = null, ring = null;      // what takes it off the car, how it flies, and how its wheel does
  let faces = 0, next = '';                            // which way it looks on the island, and what it does after a jump
  let trip = null, gone = 0;                           // its way home, in meters
  let large = 0;                                       // 1: as large as it is at the ring
  let was = 0, push = 0, rises = 0, stood = 0, glance = 0, asks = 0, flash = 0, dips = 0, hits = false;  // on the car: what it feels, and what it is about to do

  const spring = (period, calms) => makeSpring({ period, calm: calms });
  const soft = {
    bends: spring(.46, .42), leans: spring(.56, .40), turns: spring(.45, .7), nods: spring(.42, .34), tips: spring(.42, .34), looks: spring(.34, .62), steers: spring(.34, .5), stands: spring(.3, .7),
    flops: spring(.25, .17), flaps: spring(.25, .17), squash: spring(.3, .28), nose: spring(.5, .2), sways: spring(.36, .3), hay: spring(.4, .25),
  };
  const pose = { ...SITS };
  const sit = changes => { Object.assign(pose, SITS, changes); };
  const go = to => { act = to; time = 0; };

  world.bring('toys_bear', { body: 1, head: 1, ear: 2, arm: 2, leg: 2, scarf: 2, wheel: 1, helmet: 1, cart: 1, tire: 4, bale: 1 }).then(pack => {
    const root = new T.Object3D(), hips = new T.Object3D(), { body: [belly], head: [head], ear: ears, arm: arms, leg: legs, scarf, wheel: [wheel], helmet: [helmet], tire: tires } = pack;
    root.rotation.order = 'YXZ';
    root.add(hips, wheel);
    hips.add(belly, ...legs);
    belly.add(head, ...arms, scarf[0]);
    head.add(...ears, helmet);
    scarf[0].add(scarf[1]);
    head.position.set(...NECK);
    scarf[0].position.set(...SCARF);
    scarf[1].position.z = -.16;
    [[ears, EAR], [arms, SHOULDER], [legs, HIP]].forEach(([pair, [x, y, z]]) => pair.forEach((one, i) => one.position.set(i ? -x : x, y, z)));
    [cart] = pack.cart;
    [bale] = pack.bale;
    cart.tires = tires;
    tires.forEach((tire, i) => { cart.add(tire); tire.position.set(i % 2 ? BOX.half : -BOX.half, BOX.wheel, i < 2 ? BOX.axle : -BOX.axle); tire.rotation.y = i % 2 ? 0 : PI; });
    for (const one of Object.values(pack).flat()) Object.assign(one, { visible: true, far: FAR });
    bear = { root, hips, belly, head, ears, arms, legs, scarf, wheel, helmet };

    path = makePath(TRACK.map(spot));
    line = path.find(spot(WAITING));
    const { x, y, z } = path.at(path.length, new T.Vector3()), ends = v.set(x, y, z).sub(path.at(path.length - .2, there)).setY(0).normalize(), yaw = atan2(ends.x, ends.z), ax = [cos(yaw), 0, -sin(yaw)];
    bale.position.set(x, y - .03, z).addScaledVector(ends, BOX.nose + .25);
    bale.rotation.y = yaw;
    solids.add({ at: bale.position.toArray(), ax, w: .96, d: .5, h: .46 });
    wreck = solids.add({ at: [x, y, z], ax, w: .8, d: 1.2, h: .42 });
    window.__bear = { bear, cart, bale, get act() { return act; }, get time() { return time; } };
    wakeUp();
  });

  // ---------------------------------------------------------------- where it is

  /** Where a point of the car is on the island right now. */
  function onCar([x, y, z], out) {
    out.set(x, y, z).multiplyScalar(car.size).applyMatrix4(m.makeRotationFromEuler(e.set(car.pitch, car.yaw, car.roll)));
    out.x += car.x; out.y += car.y; out.z += car.z;
    return out;
  }

  /** Takes it out of its soapbox or off the car. It stays where it is. */
  function free() {
    const { root } = bear;
    if (takeOff) { const off = takeOff; takeOff = null; off(); }
    if (root.parent) { root.updateWorldMatrix(true, false); root.matrixWorld.decompose(root.position, root.quaternion, root.scale); root.removeFromParent(); }
    p.copy(root.position);
    faces = root.rotation.y;
  }

  /** It is on the car from now on. */
  function board({ lands, looks }) {
    takeOff = world.wear('roof', bear.root, { at: lands, yaw: looks, loose: 0, ends() { takeOff = null; hopOff(); } });
    from.set(...lands);
    faces = looks;
    rides++;
    was = car.speed;
    push = rises = stood = large = 0;
    glance = 1;
    asks = 2;
  }

  /** Puts the soapbox so many meters down its path, with the bear in it. */
  function load(meters) {
    const { root, wheel } = bear;
    free();
    cart.add(root);
    root.position.set(...BOX.seat); root.rotation.set(0, 0, 0); root.scale.setScalar(1);
    root.add(wheel);
    flight = ring = trip = null;
    way = meters;
    speed = 0;
  }

  /** Everything is as it was, at once. The next time is a little different. */
  function begin() {
    Object.values(soft).forEach(one => one.set(0));
    dips = flash = 0;
    bear.helmet.visible = rides > 1;
    load(line);
    go('waits');
    if (rides % 2) {
      free();
      way = path.length;
      bear.root.position.copy(spot(THUMB));
      go('begs');
    }
  }

  /** The first time it comes from behind the visitor. Who has set off already is overtaken, or gets the bear from the air. */
  function wakeUp() {
    const { s } = world.here, goes = car.speed > 1;
    begin();
    if (goes && !calm && s > LATE) {
      if (s > RING - 7) return;
      free();
      onCar(BEHIND, bear.root.position);
      launch(FLIGHTS.first);
    } else if (s < TRACK.at(-1)[0]) {
      load(0);
      speed = goes ? FASTEST : COMES;
      go(goes && !calm ? 'races' : 'comes');
    }
  }

  /** Does the car set off beside it, or come so close that the bear had better go now? */
  function starts() {
    const { s, side } = world.here, ahead = s - TRACK.at(-1)[0], comes = -(car.vx * along.x + car.vz * along.z);                                    // meters from the hay to the car, and how fast that gets less
    if (abs(car.speed) < .35 || abs(side) > 9) return false;
    return ahead < 1 ? hypot(car.x - cart.position.x, car.z - cart.position.z) < (calm ? 6 : 10) : ahead < comes * RACES;
  }

  // ---------------------------------------------------------------- through the air

  /**
   * Throws something from `at`, so that it comes down after so many seconds exactly where to(out) is by then. high: meters above the two ends. rides: that point is on the car, however it drives.
   * Returns a function that moves `at` on by dt seconds, and tells which part of the flight is over.
   */
  function toss(at, seconds, high, to, rides) {
    const { y } = at;
    let t = 0;
    return dt => {
      t = min(t + dt, seconds);
      const left = seconds - t, part = t / seconds, closer = dt / (left + dt), end = to(there);
      at.x = mix(at.x, end.x + (rides ? car.vx * left : 0), closer);
      at.z = mix(at.z, end.z + (rides ? car.vz * left : 0), closer);
      at.y = mix(y, end.y, part) + high * (1 - abs(2 * part - 1) ** 2.5);                          // it hangs in the air for a moment, as in every good film
      return part;
    };
  }

  /** Turns it around its belly, and puts that so many meters above a point. */
  function tumble({ x, y, z }, up, pitch, yaw, roll = 0) {
    const { root } = bear;
    root.rotation.set(pitch, yaw, roll);
    v.set(0, BELLY * root.scale.x, 0).applyEuler(root.rotation);
    root.position.set(x - v.x, y + up - v.y, z - v.z);
  }

  /** It flies up to the roof, and its wheel even higher. how: see FLIGHTS */
  function launch(how) {
    const { wheel } = bear, { seconds, high, lands, looks, drops } = how;
    free();
    flight = { how, step: toss(p, seconds, high, out => onCar(lands, out), true), yaw: faces, turns: faces + wrap(car.yaw + looks - faces) - car.yaw };
    if (drops) {
      wheel.updateWorldMatrix(true, false);
      wheel.matrixWorld.decompose(wheel.position, wheel.quaternion, wheel.scale);
      wheel.removeFromParent();
      ring = toss(wheel.position, seconds + drops, 8.5, out => onCar([lands[0], lands[1] + WHEEL[1], lands[2] + WHEEL[2]], out), true);
    }
    play(calm ? 'whoosh' : 'boing', { at: p, pitch: calm ? 1.6 : .8, volume: calm ? .5 : 1 });
    go('flies');
  }

  /** It jumps to a point of the island, and does something else there. */
  function jump(to, high, seconds, then) {
    free();
    goal.copy(to);
    flight = { step: toss(p, seconds, high, out => out.copy(goal), false) };
    next = then;
    go('jumps');
  }

  /** The hitchhiker gets on, if that is not too far. */
  function comesAlong() {
    const { x, z } = bear.root.position;
    if (act !== 'begs' || hypot(car.x - x, car.z - z) > 9) return false;
    launch(calm ? FLIGHTS.calm : FLIGHTS.leap);
    return true;
  }

  /** It gets off while the car drives on. */
  function hopOff() {
    onCar([-2.9, 0, -.3], from);
    from.x += car.vx * .4; from.z += car.vz * .4;
    from.y = ground.height(from.x, from.z);
    jump(from, .7, .7, 'stays');
  }

  // ---------------------------------------------------------------- what it does

  /** Which way something is, seen from the bear when it looks to `yaw`: 0 is ahead, more is further to its left. */
  const toward = ({ x, z }, yaw) => { bear.root.getWorldPosition(v); return wrap(atan2(x - v.x, z - v.z) - yaw); };
  /** It turns to look at something: first with its head, then with its whole body. much: 0 to 1 */
  const eyes = (angle, much = 1) => { const body = within(angle * .36, .9); return { turns: body * much, looks: within(angle - body, 1.75) * much }; };
  /** On the island it turns around on its feet. */
  const turnTo = (yaw, dt) => { faces += wrap(yaw - faces) * min(dt * 8, 1); bear.root.rotation.set(0, faces, 0); };
  const toot = () => { flash = 1; soft.bends.push(4); play('toot', { at: body }); };
  const waving = () => [-.36, .52 + sin(clock * (calm ? 6 : 15)) * .07, .05];

  const acts = {
    /** It rolls up to the start line, next to the car, like somebody at a traffic light. */
    comes(dt) {
      const left = line - way;
      speed = min(COMES, sqrt(2 * BRAKES * max(left, 0)) + .05);
      way = min(way + speed * dt, line);
      sit({ steers: sin(clock * 5) * .7, bends: -.06, leans: sin(clock * 5) * .08 });
      if (left > .02) return;
      soft.nose.push(1.9);
      soft.bends.push(4);
      play('squeak', { at: body, pitch: .7, volume: .6 });
      go('waits');
    },

    waits(dt) {
      const angle = toward(car, cart.rotation.y);
      if (calm) return sit({ ...eyes(angle), paws: [null, waving()] });
      const { eyes: much, nods, revs } = WAITS(time % ROUND), shakes = sin(clock * 30) * revs;
      sit({ ...eyes(angle, much), nods: nods - .1 * much, steers: shakes * .8, bends: revs * .22, leans: shakes * .1 });
      if (revs > .5) soft.nose.push(sin(clock * 22) * dt * 22);
    },

    races(dt) {
      const wild = clamp((way - line) / (path.length - line));
      speed = min(speed + SPEEDS_UP * dt, FASTEST);
      way += speed * dt;
      soft.sways.push(sin(clock * 27) * dt * 26 * wild);
      sit({ bends: -.3 + .35 * wild, steers: sin(clock * 12) * (.5 + wild), leans: sin(clock * 9) * .35 * wild, up: abs(sin(clock * 14)) * .05 * wild, wind: 1 });
      if (way < path.length) return;
      way = path.length;
      speed = 0;
      soft.nose.push(9.5);
      soft.hay.push(-7);
      const { x, y, z } = bale.position;
      look.burst?.('dust', 16, { x, y: y + .3, z }, { wide: .4, out: 1.8, up: 1.6, colors: HAY });
      look.burst?.('leaf', 52, { x, y: y + .4, z }, { wide: .4, out: 3.4, up: 4.6, colors: HAY });
      play('thud', { at: bale.position });
      launch(rides ? FLIGHTS.third : FLIGHTS.first);
    },

    /** The second time. It holds its arm out over the road, and hops when it sees a car. */
    begs() {
      const { root } = bear, { x, z } = root.position, far = hypot(car.x - x, car.z - z), hops = far < 24 && !calm ? max(sin(clock * 2.2), 0) * abs(sin(clock * 9)) : 0;
      root.rotation.set(0, atan2(car.x - x, car.z - z), 0);
      const k = toward(road.at(THUMB[0]), root.rotation.y) > 0 ? 1 : -1, thumb = [k * .42, .33 + hops * .2, .1], other = [-k * .32, .37, .1];
      sit({ stands: 1, up: hops * .13, paws: k > 0 ? [thumb, other] : [other, thumb], holds: [-k * .36, RIM - hops * .13, .1], tilt: PI / 2, tips: -k * .16, nods: -.12 });
      if (far < 6.5 && abs(car.speed) > .35) launch(calm ? FLIGHTS.calm : FLIGHTS.leap);
    },

    /** Head over heels, and then it hangs in the air, looks at the visitor, and down. */
    flies(dt) {
      const { root } = bear, { how, yaw, turns } = flight, { spins, flat, grows } = how, part = flight.step(dt), falls = smooth(.72, .97, part), open = smooth(.36, .5, part), air = sin(part * PI);
      root.scale.setScalar(1 + grows * smooth(.05, .45, part) * (1 - smooth(.72, 1, part)));
      tumble(p, mix(BELLY, flat ? THIN : BELLY, falls), 2 * PI * spins * smooth(0, .5, part) + (flat ? PI / 2 * falls : 0), mix(yaw, car.yaw + turns, smooth(.05, .5, part)), spins ? sin(clock * 7) * .12 * open : 0);
      const swims = sin(clock * 24) * .35 * open * (1 - falls), legs = mix(.2, 1.35, open);
      if (spins) sit({ legs: [legs + swims, legs - swims], apart: mix(.2, .65, open), nods: (.75 * smooth(.6, .66, part) - 1.1 * falls * (flat ? 1 : .4)) * open, paws: [[mix(.2, .40, open), mix(.2, .42, open) + swims * .2, .1], [-mix(.2, .40, open), mix(.2, .42, open) - swims * .2, .1]], wind: open });
      else if (how === FLIGHTS.leap) sit({ stands: 1, legs: [-air * .7, air * .7], apart: .6, holds: [0, .72, .16], tilt: .35, wind: 1 });
      else sit({ legs: [air * .5, air * .5] });
      if (part < 1) return;
      board(how);
      go(how.next);
      if (calm) { found('bear'); return; }
      soft.squash.set(flat ? -.5 : -.3);
      dips = spins ? 1 : .6;
      shake(.35 * dips);
      play('thud', { at: p, pitch: .8 });
      play('squeak', { at: p, pitch: 1.3, volume: .7 });
      if (spins) look.burst?.('leaf', 10, { x: p.x, y: p.y + .1, z: p.z }, { wide: .3, out: 1.8, up: 1.8, vx: car.vx, vz: car.vz, colors: HAY });
    },

    /** It has no idea where it is, nor where its wheel is. */
    wakes() {
      const { lies, lifts, dizzy, shows, looks } = WAKES(time), shakes = sin(time * 33) * dizzy;
      tumble(p.set(...ROOF), mix(BELLY, THIN, lies) + sin(lies * PI) * .12, lies * PI / 2, 0);
      sit({ lies, legs: [lies * 1.5, lies * 1.5], apart: mix(.34, .6, lies), nods: -1.15 * lifts * lies - .95 * looks, looks: shakes * .75, tips: shakes * .2 + .3 * shows * (1 - looks),
        paws: [1, -1].map(k => [k * mix(mix(.16, .42, shows), .42, lies), mix(mix(.2, .36, shows), .36, lies), mix(.2, .06, lies)]), wind: .6 * lies });
    },

    /** The hitchhiker rides standing, until it finds that this is not so easy. */
    surfs() {
      const { root } = bear, tips = sin(time * 10) * smooth(0, .5, time);
      root.position.set(...ROOF); root.rotation.set(0, PI, 0);
      sit({ stands: 1, leans: tips * .45, bends: -.12, apart: .6, legs: [.1 - tips * .2, .1 + tips * .2], paws: [[.35, .34 - tips * .14, .1], [-.38, .34 + tips * .16, 0]], holds: [.60, .36 - tips * .16, .1], tilt: PI / 2, wind: 1 });
      if (time < 1.15) return;
      soft.squash.push(-3);
      toot();
      found('bear');
      go('drives');
    },

    shines() {
      const { cheers } = SHINES(time);
      bear.root.position.set(...ROOF); bear.root.rotation.set(0, 0, 0);
      sit({ nods: -.12 * cheers, bends: -.12 * cheers, paws: [1, -1].map(k => [k * mix(.2, .34, cheers), mix(.3, .62, cheers), mix(.26, .02, cheers)]) });
    },

    /** You steer left, it steers left, and so on. It believes every bit of it. */
    drives(dt) {
      const { root } = bear, { hands, here } = world, much = calm ? .5 : 1, sets = smooth(0, .34, time);
      const wish = clamp(hands.steer * .9 + car.steer * 7, -1, 1), idles = 1 - abs(wish), rolls = clamp(abs(car.speed) / 3);
      const plays = idles * rolls * (.6 * sin(clock * 5.2) + .3 * sin(clock * 3.1));               // also on a straight road there is always something to do for somebody who drives
      push += (clamp((car.speed - was) / max(dt, .004), -14, 14) - push) * min(dt * 9, 1);
      was = car.speed;
      // It floats while the car is in the air, and holds on to its wheel.
      rises += (car.air ? (.36 - pose.up) * 70 - rises * 7 : -9) * dt;
      const up = time > .34 ? max(pose.up + rises * dt * much, 0) : 0;
      if (!up && rises < 0) { if (rises < -.8) { soft.squash.push(rises * 2.2); soft.nods.push(2); } rises = 0; }
      // Once, on a quiet stretch, it looks back at the visitor and waves. Oh! The road! And if nothing goes on for a while it asks the visitor to, with a toot.
      stood = abs(car.speed) < .15 ? stood + dt : 0;
      if (stood > 3 && asks > 0) { asks--; stood = -9; glance = 1; }
      if (idles > .5 && glance > 0 && time > .7) { glance -= dt; if (glance <= 0) { if (stood) toot(); else { soft.steers.push(-16); soft.leans.push(3); } } }
      const backs = smooth(-.4, -.9, car.speed), peeks = max(smooth(1, .85, glance) * smooth(0, .15, glance), backs);               // who drives backward looks over a shoulder
      large += ((abs(here.s - RING) < 3 && abs(car.speed) < 3 ? 1 : 0) - large) * min(dt * 2.5, 1);
      root.scale.setScalar(1 + GROWS * large);
      root.position.set(mix(from.x, SEAT[0], sets), mix(from.y, SEAT[1], sets) + sin(sets * PI) * .16, mix(from.z, SEAT[2], sets));
      root.rotation.set(0, mix(faces, PI, sets), 0);
      sit({
        steers: wish * 2.1 + plays, leans: (wish * .82 + plays * .2) * much, turns: -.75 * peeks, looks: -wish * .5 - 1.6 * peeks, tips: wish * .2 * much, bends: clamp(-push * .075, -.42, .85) * much + up * 1.6, up, legs: [up * 3, up * 3 + abs(wish) * .3],
        paws: [null, peeks > .4 && !backs ? [-.36, .50 + sin(clock * 16) * .07, .20] : null], nods: -.18 * flash, wind: clamp(abs(car.speed) / 6),
      });
      if (push < -7 && !hits && !calm) { hits = true; toot(); }                                      // its nose presses the horn
      if (push > -2) hits = false;
      if (stood > .9 && abs(here.s - RING) < 3) go('leaves');
      else if (here.s > ENDS) hopOff();
    },

    leaves() {
      const { root } = bear, { x, y, z, turns, bends, stands, lifts, bows } = LEAVES(time);
      if (abs(car.speed) > .6) { if (time < SLIDES) { from.set(...SEAT); faces = PI; go('drives'); } else hopOff(); return; }
      root.position.set(x, y, z);
      root.rotation.set(0, PI + wrap(toward(stage.camera.position, car.yaw) - PI) * turns, 0);
      sit({ bends: bends + bows * 1.05, nods: bows * .5, stands, holds: [mix(0, -.3, bows), mix(WHEEL[1], .72, lifts) + stands * .12, mix(WHEEL[2], .1, lifts)], tilt: mix(TILT, .3, lifts), paws: [bows > .2 ? [.12, .2, .2] : null, null], legs: [lifts * -.2, lifts * -.2], wind: lifts });
      if (time < LEFT) return;
      onCar([-2.2, 0, -3.8], from);
      from.y = ground.height(from.x, from.z);
      jump(from, .5, .55, 'walks');
    },

    jumps(dt) {
      const part = flight.step(dt), dx = goal.x - p.x, dz = goal.z - p.z, air = sin(part * PI);
      bear.root.position.copy(p);
      turnTo(dx * dx + dz * dz > .01 ? atan2(dx, dz) : faces, dt);
      sit({ stands: 1, legs: [-air * .8, air * .5], holds: [0, WHEEL[1] + .3, .2], tilt: .5, bends: .1 });
      if (part < 1) return;
      soft.squash.push(-5);
      play('plop', { at: p });
      go(next);
    },

    /** Home on foot, and still at the wheel. */
    walks(dt) {
      const { root } = bear;
      if (!trip) { trip = makePath([root.position.clone(), ...HOME.map(spot)]); gone = 0; }
      gone += 1.4 * dt;
      trip.at(gone, root.position);
      trip.at(gone + .1, v);
      turnTo(atan2(v.x - root.position.x, v.z - root.position.z), dt);
      const step = sin(gone * 13);
      sit({ stands: 1, legs: [step * .55, -step * .55], leans: step * .13, up: abs(step) * .03, holds: [0, WHEEL[1] + .17, .29], steers: sin(clock * 4) * .8 });
      if (gone >= trip.length) { trip = null; jump(from.set(...DESK), .45, .5, 'rests'); }
    },

    /** It sits on the giant desk, among the drawings, and waves once more. */
    rests(dt) {
      const waves = time > .8 && time < 2.6;
      turnTo(.45, dt);
      sit({ ...eyes(toward(waves ? stage.camera.position : car, faces), waves ? 1 : .6), legs: [.9 + sin(clock * 2.3) * .25, .9 + sin(clock * 2.3 + 2) * .25], steers: waves ? 0 : sin(clock * 1.3) * .7, paws: [null, waves ? waving() : null] });
    },

    /** The car has driven on. It waves, and goes home if that is not far. */
    stays(dt) {
      const { x, z } = bear.root.position, { x: ex, z: ez } = stage.camera.position;
      turnTo(atan2(ex - x, ez - z), dt);
      sit({ stands: 1, holds: [.05, WHEEL[1] + .17, .29], paws: [null, waving()] });
      if (time > 2 && hypot(x - DESK[0], z - DESK[2]) < 16) go('walks');
    },
  };

  // ---------------------------------------------------------------- how it looks

  function drawCart(dt) {
    // With less motion nothing crashes. The bear hops off at the start line, and the soapbox rolls on alone and stops in the hay.
    if (calm && takeOff && way < path.length) { way = min(way + 1.8 * dt, path.length); if (way === path.length) soft.hay.push(-2); }
    const starts = act === 'races' ? .2 * smooth(0, .1, time) * (1 - smooth(.22, .5, time)) : 0;
    let tip = soft.nose.step(dt, 0);
    if (tip < 0) { const { speed } = soft.nose; tip = 0; soft.nose.set(0); soft.nose.push(-speed * .3); }                       // its rear wheels come down again
    tip -= starts;
    path.carry({ object: cart }, way);
    cart.rotateX(tip); cart.rotateZ(soft.sways.step(dt, 0));
    cart.position.y += abs(sin(tip)) * BOX.axle;
    for (const tire of cart.tires) tire.rotation.x = (tire.rotation.y ? -1 : 1) * way / BOX.wheel;
    bale.scale.z = 1 + within(soft.hay.step(dt, 0), .4);
    wreck.off = way < path.length;
  }

  /** Bends everything soft, and puts its paws where they belong. */
  function draw(dt) {
    const { root, hips, belly, head, ears, arms, legs, scarf, wheel } = bear, { up, lies, apart, paws, holds, tilt, wind } = pose;
    const bend = soft.bends.step(dt, pose.bends), lean = soft.leans.step(dt, pose.leans), turn = soft.turns.step(dt, pose.turns), nod = soft.nods.step(dt, bend * .35 + pose.nods), tip = soft.tips.step(dt, lean * .45 + pose.tips);
    const flop = soft.flops.step(dt, nod) - nod, flap = soft.flaps.step(dt, tip) - tip;                            // its ears come after its head
    const long = 1 + soft.squash.step(dt, 0), wide = 1 / sqrt(long), steer = soft.steers.step(dt, pose.steers), tall = soft.stands.step(dt, pose.stands);
    hips.position.set(0, tall * TALL + up, 0);
    hips.scale.set(wide, lies > .5 ? wide : long, lies > .5 ? long : wide);
    belly.rotation.set(bend, turn, lean, 'YXZ');
    head.rotation.set(nod - bend, soft.looks.step(dt, pose.looks), tip - lean, 'YXZ');
    ears.forEach((ear, i) => { const side = i ? -1 : 1; ear.rotation.set(flop * 1.5 - .3 * wind, side * .25, -side * .62 + flap * 1.4, 'YXZ'); });
    legs.forEach((leg, i) => leg.rotation.set(tall * PI / 2 + pose.legs[i], (i ? -1 : 1) * apart * (1 - tall * .75), 0));
    if (wheel.parent === root) {
      wheel.position.set(...holds);
      wheel.rotation.set(-tilt, -steer, 0);
      wheel.scale.setScalar(1 + flash * .3);
    }
    hips.updateMatrix();
    belly.updateMatrix();
    m.multiplyMatrices(hips.matrix, belly.matrix).invert();
    arms.forEach((arm, i) => {
      const side = i ? -1 : 1, turned = -within(steer, 1.15);
      if (paws[i]) v.set(...paws[i]); else v.set(side * RIM * cos(turned), 0, -side * RIM * sin(turned)).applyEuler(e.set(-tilt, 0, 0)).add(there.set(...holds)).applyMatrix4(m);
      const reach = v.sub(arm.position).length();
      arm.quaternion.setFromUnitVectors(AHEAD, v.divideScalar(reach));
      arm.scale.z = clamp(reach / ARM, .7, 1.6);
    });
    const flutters = sin(clock * 18) * wind;
    scarf[0].rotation.set(mix(-1.25 - bend, .05, wind) + flutters * .16, .35 + flutters * .35, 0, 'YXZ');
    scarf[1].rotation.set(mix(-.1, 0, wind) + sin(clock * 18 - 1.7) * .4 * wind, sin(clock * 18 - 1.4) * .5 * wind, 0, 'YXZ');
  }

  /** Its wheel is still in the air when the bear has landed already. */
  function drawRing(dt) {
    const { root, wheel } = bear, part = ring(dt);
    wheel.rotation.set(clock * 7, 0, clock * 1.7);
    wheel.quaternion.slerp(q.setFromEuler(e.set(car.pitch, car.yaw, car.roll)).multiply(HELD), smooth(.93, 1, part));
    wheel.scale.setScalar(1 + .4 * smooth(0, .2, part) * (1 - smooth(.85, 1, part)));
    if (part < 1) return;
    ring = null;
    root.add(wheel);
    if (!takeOff) return;
    toot();
    soft.squash.push(-3);
    found('bear');
    go('drives');
  }

  return {
    at: start,
    get r() { return AT_START.includes(act) ? NEAR : Infinity; },
    things: [{ at: body, r: .9, stays: true, touch() { if (!ring && !comesAlong()) toot(); } }],
    tick(dt) {
      if (!bear) return;
      time += dt;
      clock += dt;
      if ((act === 'comes' || act === 'waits') && starts()) { if (calm) launch(FLIGHTS.calm); else go('races'); }
      acts[act](dt);
      flash *= exp(-dt * 5);
      if (dips > 0) {                                  // the car dips when it lands
        dips = max(dips - dt / .55, 0);
        const k = sin((1 - dips) * PI * 2.5) * dips;
        stage.carModel.shape(1 + k * .03, 1 - k * .1, 1);
      }
      drawCart(dt);
      if (ring) drawRing(dt);
      draw(dt);
      bear.belly.getWorldPosition(body).y += .3;
      if ((act === 'rests' || act === 'stays') && hypot(body.x - car.x, body.z - car.z) > LOST && !world.sees(body, .8)) begin();
    },
    honk(distance, rhythm) {
      if (!['waits', 'begs', 'drives', 'rests'].includes(act) || comesAlong()) return;
      later(.1, toot);
      if (rhythm) for (const beat of [2, 3]) later(beat * rhythm.beat, toot);
    },
    rest() { if (bear) begin(); },
  };
}
