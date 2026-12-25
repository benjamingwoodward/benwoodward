// The teddy bear who thinks it is driving. At the start it pulls up beside the car like somebody at a traffic light, in a soapbox and with a steering wheel of light, waves, and lets
// its wheels spin. When the car sets off, so does the bear. It looks back at the visitor, and so it sees the bale of hay too late. It flies on alone and comes down on the roof of the
// car. There the camera comes close: the bear sits up and looks for its wheel, until that comes down on its head. From then on it drives: it steers when the visitor steers, leans far
// too much, and answers the horn. At the giant desk, where a photo shows the child with both hands on such a wheel, it climbs down and goes home. The second time its soapbox lies in
// the hay, and it stands at the road like a hitchhiker. The third time it has learned something, and wears a helmet.
//
// The bear has its own plan and its own speed. Only what flies aims at the roof, wherever that is by then. The car is never touched, and whoever drives always sees the road.
import * as T from 'three';
import { makePath, makeSpring, smooth, within, wrap } from '../places/motion.js';
import { clamp, makeWay, mix } from './moves.js';

const { PI, abs, atan2, cos, exp, hypot, max, min, sin, sqrt } = Math;

// Places on the island, most of them as [road meter, meters to the right of the middle].
const TRACK = [[-3.4, -3.3], [0, -2.2], [2.6, -1.6], [6.6, -1.1], [9.6, -.8], [11.4, -.95], [12.5, -1.6], [13, -2.7], [13, -4.1]];         // from behind the camera, past the parked car and over the start line, and off the road
const SHOVES = 3.3;                                    // meters before the end of this track lies the hay, on the road, where everybody sees it coming. The soapbox pushes it so far into the grass that nobody else runs into them
const WAITING = [2.6, -1.6], THUMB = [2.3, -2.5];      // where it waits beside the car, in its soapbox or later as a hitchhiker. Further on the car would hide it from those who hold their phone upright
const HOME = [[47.4, -3.3], [47.8, -4.5]];             // its way from the car to the giant desk
const DESK = [42.75, 2.6, 33.5];                       // x, y, z: the corner of the desk where it sits then
const START = [9, -2], NEAR = 34, FAR = 42;            // the toy is awake so many meters around the start, and is drawn from so far away
const RING = 43, ENDS = 51.5;                          // road meters: where it gets off if the car stands there, and where it has to be on its feet again if not. Behind that the electric machine has something to show
const GROWS = .7;                                      // at that ring the camera looks from far away, so there the bear is so much larger
const AT_START = ['away', 'comes', 'waits', 'races', 'begs'];                       // as long as it does one of these, only a car near the start wakes it
const LOST = 14;                                       // meters: when the car is so far away and nobody looks, the bear is back at the start

const COMES = 4.4, BRAKES = 5;                         // m/s and m/s²: how it pulls up
const SPEEDS_UP = 15, FASTEST = 16, RACES = 2.2;       // m/s² and m/s: how it races, and how many seconds before a car that comes from the other side it has to be off the road
const ALONE = 1.8;                                     // m/s: how fast the soapbox rolls on without the bear
const LATE = 7.5, BEHIND = [-4.6, .4, 9.5];            // road meter: who drives and is further already when the bear wakes up would not see the race any more. The bear comes flying from there, as seen from the car

// Places on the car, in meters from its middle at ground level: to the right, up, to the back.
const NOSE = 3;                                        // so far ahead it touches things
const SEAT = [-.42, 1.815, .02];                       // the front left corner of the roof. From behind it hides as little of the road as anywhere
const ROOF = [-.05, 1.83, .45];                        // where it comes down
const AWAY = [-3, 0, -4.5], JUMPS = .8;                // where it stands when it has jumped off, far enough ahead that the visitor sees it there, and how many seconds that takes
const CLOSE = { at: [1.6, 2.9, 3.4], look: [-.1, 2.05, 0], lens: 40, comes: 1, goes: 1.2 };                // the camera comes over the right shoulder of the car. There the sun falls on the bear's face, and the road is still in the picture
const TAKES = 2.2, KEEPS_OFF = 9.5, ENJOYS = 1.3;      // seconds that this needs at least, meters before and behind the ring where the view of the giant desk begins, and seconds that the camera still watches how the bear drives

// The bear itself, in meters from the seat of its trousers. Its front is +z, and its left is +x.
const NECK = [0, .315, 0], SHOULDER = [.135, .265, .02], HIP = [.085, .075, .03], EAR = [.140, .268, 0], SCARF = [.06, .315, -.09];
const ARM = .262, TALL = .175, BELLY = .25, THIN = .16;                      // how long an arm is, how much higher it is when it stands, the point it tumbles around, and how high that is when it lies there
const WHEEL = [0, .31, .29], TILT = 1.08, RIM = .27;   // where it holds its wheel, how steep, and how far from the middle
const CROWN = .36;                                     // from its neck to the wheel when that lies on its head
const BOX = { seat: [0, .235, -.1], wheel: .176, nose: .64, axle: .4, half: .46 }, BALE = { w: 1.2, d: .62, h: .58 };              // its soapbox, and the hay

/** Whatever an act says nothing about: it sits there and holds its wheel. Angles are radians. */
const SITS = {
  bends: 0, leans: 0, turns: 0,                        // its body: forward, to its right, around to its left
  nods: 0, tips: 0, looks: 0,                          // its head, the same way
  stands: 0, up: 0, lies: 0,                           // 1: it is on its feet. Meters above that. 1: it lies on its belly
  legs: [0, 0], apart: .34,                            // how far each leg hangs down, and how far they spread
  paws: [null, null], grips: 0,                        // where they are, seen from its body, the left one first. null: at the wheel. grips: how far both are on their way there
  holds: WHEEL, tilt: TILT, steers: 0, crown: 0,       // its wheel: where, how steep, and how far it is turned to the right. crown: 1: it lies on its head
  wind: 0,                                             // what blows its ears and its scarf back
};

/** While it waits it turns round to the visitor and waves, lets its wheels spin, and hops in its seat: what are you waiting for? */
const WAITS = makeWay([{ t: 0, back: 0, revs: 0, hops: 0 }, { t: .35, back: 1 }, { t: 1.6, back: 1 }, { t: 1.95, back: 0, revs: 0 }, { t: 2.15, revs: 1 }, { t: 3.1, revs: 1, hops: 0 }, { t: 3.2, revs: 0, hops: 1 }, { t: 3.9, hops: 1 }, { t: 4, hops: 0 }, { t: 4.4 }]), ROUND = 4.4, REVS = 1.95, CALMLY = { back: 1, revs: 0, hops: 0 };
/** After the first flight. It lies there, shakes its head, sits up, looks for its wheel on one side and on the other, and asks the visitor. */
const WAKES = makeWay([{ t: 0, lies: 1, lifts: 0, dizzy: 0, seeks: 0, asks: 0 }, { t: .24, lifts: 0 }, { t: .34, lifts: 1, dizzy: 1 }, { t: .48, lies: 1, dizzy: .8 }, { t: .65, lies: 0, dizzy: 0, seeks: 0 }, { t: .75, seeks: 1 }, { t: .84, seeks: 1 },
  { t: .96, seeks: -1 }, { t: 1.05, seeks: -1, asks: 0 }, { t: 1.15, seeks: 0, asks: 1 }]);
/** Now the wheel lies on its head. It takes a moment until the bear has understood that. */
const FINDS = makeWay([{ t: 0, asks: 1, peeks: 0, grips: 0, crown: 1 }, { t: .42, asks: 1, peeks: 0 }, { t: .54, peeks: 1, grips: 0 }, { t: .66, asks: 0, grips: 1, crown: 1, peeks: 1 }, { t: .86, crown: 0, peeks: 0 }]), FOUND = .88;
/** How the hitchhiker rides. proud: it looks at the visitor. trips: it falls on its bottom. */
const SURFS = makeWay([{ t: 0, proud: 0 }, { t: .4, proud: 0 }, { t: .58, proud: 1, trips: 0 }, { t: 1, trips: 0 }, { t: 1.22, trips: 1 }]), TRIPPED = 1.22;
/** With a helmet everything works. It sits there like somebody who gets ten points for that. */
const SHINES = makeWay([{ t: 0, cheers: 1 }, { t: .5, cheers: 1 }, { t: .66, cheers: 0 }]);
/** How it leaves the car at the ring: down the windshield, and a bow on the hood. turns: 1 is toward the visitor. lifts: its wheel over its head. */
const LEAVES = makeWay([{ t: 0, x: SEAT[0], y: SEAT[1], z: SEAT[2], turns: 0, bends: 0, stands: 0, lifts: 0, bows: 0 }, { t: .3, z: -.14, bends: .3 }, { t: .45, y: 1.77, z: -.26, bends: -.4, lifts: 1 }, { t: .9, y: 1.25, z: -.98, bends: -.45 },
  { t: 1.05, y: 1.22, z: -1.22, bends: .35 }, { t: 1.4, z: -1.4, bends: 0, stands: 1, lifts: 0 }, { t: 1.75, turns: 1, bows: 0 }, { t: 2.2, bows: 1 }, { t: 2.55, bows: 1 }, { t: 2.95, bows: 0 }, { t: 3.2 }]), LEFT = 3.2, SLIDES = .35;

/**
 * How it gets on the car. seconds: in the air. high: meters above both ends. spins: somersaults. looks: which way in the end, 0 is straight back, PI is ahead, and what lies between them is to the right. flat: it comes down on its
 * belly. grows: how much larger it is up there, because the visitor should see its face. drops: its wheel is thrown higher, and comes so many seconds after it. next: what it does there.
 */
const FLIGHTS = {
  first: { seconds: 1.2, high: 2.7, spins: 1, lands: ROOF, looks: .4, flat: true, grows: .55, drops: 1.55, next: 'wakes' },
  leap: { seconds: .9, high: 1.2, spins: 0, lands: ROOF, looks: 1.75, grows: .2, next: 'surfs' },
  third: { seconds: 1.3, high: 2.6, spins: 2, lands: ROOF, looks: .4, grows: .55, drops: .95, next: 'shines' },
  calm: { seconds: 1.3, high: .9, spins: 0, lands: SEAT, looks: PI, grows: 0, next: 'drives' },
};
const HANGS = .42;                                     // the part of a flight from which on the camera comes close
const HAY = ['#e0b04c', '#f0cc74', '#cf9a3c'];

export const finds = { bear: 'Then you gave a bear a lift' };

export function create(world) {
  const { car, road, ground, solids, stage, look, play, shake, later, found, calm } = world;
  const v = new T.Vector3(), there = new T.Vector3(), m = new T.Matrix4(), n = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ');
  const body = new T.Vector3(), p = new T.Vector3(), from = new T.Vector3(), goal = new T.Vector3();                      // on the island: its middle, where it flies, where that began, where a jump ends. On the car `from` is where it came down
  const held = new T.Vector3(), plane = new T.Quaternion(), AHEAD = new T.Vector3(0, 0, 1), UP = new T.Vector3(0, 1, 0), HELD = new T.Quaternion().setFromEuler(new T.Euler(-TILT, 0, 0));         // where its wheel is, and how that is turned. HELD: in its paws
  const spot = ([s, side]) => { const { x, z } = road.at(s, side); return new T.Vector3(x, ground.height(x, z), z); };
  const start = spot(START), along = spot([START[0] + 1, START[1]]).sub(start).setY(0).normalize();

  let bear = null, cart = null, bale = null, path = null;                                          // as soon as the pack is there
  let line = 0, hay = 0, pushed = 0, wreck = null, stack = null;                                    // meters on its path to where it waits and to where it runs into the hay, and how far that has been pushed. For the car to bump into: the soapbox and the hay
  let act = 'away', time = 0, clock = 0, rides = 0;    // rides: how often it has been on the car
  let way = 0, speed = 0, spun = 0, puffs = 0;         // the soapbox: meters from the beginning of its path, m/s, meters that its rear wheels have spun, and seconds until the next puff of dust
  let takeOff = null, flight = null, thrown = null;    // what takes it off the car, how it flies, and how its wheel does
  let close = null;                                    // sends the camera back
  let faces = 0, next = '';                            // which way it looks on the island, and what it does after a jump
  let trip = null, gone = 0;                           // its way home, in meters
  let large = 0;                                       // 1: as large as it is at the ring
  let was = 0, push = 0, rises = 0, stood = 0, glance = 0, asks = 0, flash = 0, dips = 0, hits = false;  // on the car: what it feels, and what it is about to do

  const felt = { yaw: 0, y: 0 };                       // the car as the close camera feels it, which does not go along with every shake
  const spring = (period, calms) => makeSpring({ period, calm: calms });
  const soft = {
    bends: spring(.46, .42), leans: spring(.56, .40), turns: spring(.45, .7), nods: spring(.42, .34), tips: spring(.42, .34), looks: spring(.34, .62), steers: spring(.34, .5), stands: spring(.3, .7),
    flops: spring(.25, .17), flaps: spring(.25, .17), squash: spring(.3, .28), rocks: spring(.24, .16), nose: spring(.5, .2), sways: spring(.36, .3), hay: spring(.4, .25),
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
    hay = path.length - (calm ? 0 : SHOVES);                                                     // the empty soapbox of the calm version takes its time, and until then nothing may lie on the road
    path.at(path.length, there);
    stack = solids.add({ at: there.toArray(), ...BALE });
    wreck = solids.add({ at: there.toArray(), ax: placeHay(path.length), w: .8, d: 1.2, h: .42 });
    wakeUp();
  });

  // ---------------------------------------------------------------- where it is

  /** Where a point of the car is on the island right now. */
  function onCar([x, y, z], out) {
    out.set(x, y, z).multiplyScalar(car.size).applyMatrix4(m.makeRotationFromEuler(e.set(car.pitch, car.yaw, car.roll)));
    out.x += car.x; out.y += car.y; out.z += car.z;
    return out;
  }

  /** The hay lies in front of the soapbox when that is so far on its path. Returns the direction in which it is wide. */
  function placeHay(meters) {
    pushed = meters;
    path.at(meters, bale.position);
    const ahead = v.copy(bale.position).sub(path.at(meters - .2, there)).setY(0).normalize(), turned = atan2(ahead.x, ahead.z);
    bale.position.addScaledVector(ahead, BOX.nose + BALE.d / 2).y -= .03;
    bale.rotation.y = turned;
    solids.move(stack, bale.position.x, bale.position.z, turned);
    return [cos(turned), 0, -sin(turned)];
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
    flight = thrown = trip = null;
    way = meters;
    speed = 0;
  }

  /** Everything is as it was, at once. The next time is a little different. */
  function restart() {
    close?.();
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
    restart();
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
    if (abs(car.speed) < .35 && !world.hands.gas && !world.hands.brake || abs(side) > 9) return false;
    return ahead < 1 ? hypot(car.x - cart.position.x, car.z - cart.position.z) < (calm ? 6 : 10) : ahead < NOSE + comes * RACES;
  }

  // ---------------------------------------------------------------- the camera

  /** A point that goes along with the car. */
  const beside = ([x, y, z]) => [car.x + cos(felt.yaw) * x + sin(felt.yaw) * z, felt.y + y, car.z - sin(felt.yaw) * x + cos(felt.yaw) * z];

  /** The camera comes close, if there is time for that before the next view. Not for those who drive backward: they look at the car from the front. */
  function comeClose() {
    if (calm || car.speed < -1 || abs(world.here.s - RING) < KEEPS_OFF + abs(car.speed) * TAKES) return;
    const done = world.begin(() => close?.(), true);
    if (!done) return;
    felt.yaw = car.yaw; felt.y = car.y;
    const goes = world.watch({ ...CLOSE, at: () => beside(CLOSE.at), look: () => beside(CLOSE.look) });
    close = () => { close = null; goes?.(); done(); };
    if (!goes) close();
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
    const { wheel, head } = bear, { seconds, high, lands, looks, drops, flat } = how;
    free();
    flight = { how, step: toss(p, seconds, high, out => onCar(lands, out), true), yaw: faces, turns: faces + wrap(car.yaw + looks - faces) - car.yaw, hangs: false };
    if (drops) {
      wheel.updateWorldMatrix(true, false);
      wheel.matrixWorld.decompose(wheel.position, wheel.quaternion, wheel.scale);
      wheel.removeFromParent();
      thrown = { flat, step: toss(wheel.position, seconds + drops, 8.5, out => (flat ? head.localToWorld(out.set(0, CROWN, 0)) : bear.root.localToWorld(out.set(...WHEEL))), true) };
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
    close?.();
    found('bear');
    onCar(AWAY, from);
    from.x += car.vx * JUMPS; from.z += car.vz * JUMPS;
    from.y = ground.height(from.x, from.z);
    jump(from, .9, JUMPS, 'stays');
  }

  // ---------------------------------------------------------------- what it does

  /** Nobody would notice if something came or went there. */
  const unseen = at => { const far = hypot(at.x - car.x, at.z - car.z); return far > FAR || far > LOST && !world.sees(at, 6); };
  /** Which way something is, seen from the bear when it looks to `yaw`: 0 is ahead, more is further to its left. */
  const toward = ({ x, z }, yaw) => { bear.root.getWorldPosition(v); return wrap(atan2(x - v.x, z - v.z) - yaw); };
  const toVisitor = yaw => toward(stage.camera.position, yaw);
  /** It turns to look at something: first with its head, then with its whole body. much: 0 to 1 */
  const eyes = (angle, much = 1) => { const body = within(angle * .36, .9); return { turns: body * much, looks: within(angle - body, 1.75) * much }; };
  /** On the island it turns around on its feet. */
  const turnTo = (yaw, dt) => { faces += wrap(yaw - faces) * min(dt * 8, 1); bear.root.rotation.set(0, faces, 0); };
  const toot = () => { flash = 1; soft.bends.push(4); play('toot', { at: body }); };
  /** Its right paw goes to and fro beside its head, across the line to the visitor. Otherwise nobody would see it. angle: where the visitor is, seen from its body. */
  const waving = angle => { const a = .95 + sin(clock * (calm ? 5 : 13)) * .45, out = sin(a) * .4; return [-SHOULDER[0] - cos(angle) * out + sin(angle) * .08, SHOULDER[1] + cos(a) * .4, SHOULDER[2] + sin(angle) * out + cos(angle) * .08]; };
  /** Both paws are empty, and it shows them: where is it? */
  const asking = much => ({ tips: .28 * much, paws: [1, -1].map(k => [k * mix(.2, .42, much), mix(.2, .38, much), .2]) });

  const acts = {
    /** It rolls up next to the car. */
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
      const angle = toVisitor(cart.rotation.y), round = time % ROUND, { back, revs, hops } = calm ? CALMLY : WAITS(round), shakes = sin(clock * 30) * revs, looks = eyes(angle, back);
      if (revs) spin(revs, dt);
      if (!calm && round > REVS && round - dt <= REVS) play('whirr', { at: body, pitch: 1.4, volume: .5 });
      soft.sways.push(shakes * dt * 9);
      sit({ ...looks, paws: [null, back > .6 ? waving(angle - looks.turns) : null], steers: shakes * .8, bends: revs * .22, leans: shakes * .1, up: abs(sin(clock * 11)) * .06 * hops });
    },

    /** Faster and faster. It looks back and waves, and when it looks ahead again it is too late. */
    races(dt) {
      const wild = clamp((way - line) / (hay - line)), proud = smooth(.08, .2, wild) * (1 - smooth(.6, .68, wild)), oh = smooth(.62, .74, wild), up = k => [k * .26, .56 + sin(clock * 40) * .04, .1];
      const angle = toVisitor(cart.rotation.y), looks = eyes(angle, proud);
      if (time < .3) spin(1, dt);
      speed = min(speed + SPEEDS_UP * dt, FASTEST);
      way += speed * dt;
      soft.sways.push(sin(clock * 27) * dt * 26 * wild);
      sit({
        ...looks, bends: -.3 + .1 * wild - .25 * oh, steers: sin(clock * 12) * (.5 + wild), leans: sin(clock * 9) * .3 * wild, up: abs(sin(clock * 14)) * .05 * wild,
        paws: oh > .5 ? [up(1), up(-1)] : [null, proud > .5 ? waving(angle - looks.turns) : null], wind: 1,
      });
      if (way < hay) return;
      way = hay;
      speed = 0;
      soft.nose.push(9.5);
      soft.hay.push(-7);
      const { x, y, z } = bale.position, few = world.weak ? .4 : 1;
      look.burst?.('dust', 16 * few, { x, y: y + .3, z }, { wide: .4, out: 1.8, up: 1.6, colors: HAY });
      look.burst?.('leaf', 52 * few, { x, y: y + .4, z }, { wide: .4, out: 3.4, up: 4.6, colors: HAY });
      play('thud', { at: bale.position });
      launch(rides ? FLIGHTS.third : FLIGHTS.first);
    },

    /** The second time. It holds its arm out over the road, hops when it sees a car, and looks at who drives it: the visitor. */
    begs() {
      const { root } = bear, { x, z } = root.position, far = hypot(car.x - x, car.z - z), hops = far < 24 && !calm ? max(sin(clock * 2.2), 0) * abs(sin(clock * 9)) : 0;
      root.rotation.set(0, atan2(stage.camera.position.x - x, stage.camera.position.z - z), 0);
      const k = toward(road.at(THUMB[0]), root.rotation.y) > 0 ? 1 : -1, thumb = [k * .42, .33 + hops * .2, .1], other = [-k * .32, .37, .1];
      sit({ stands: 1, up: hops * .13, paws: k > 0 ? [thumb, other] : [other, thumb], holds: [-k * .36, RIM - hops * .13, .1], tilt: PI / 2, tips: -k * .16, nods: -.12 });
      if (far < 6.5 && abs(car.speed) > .35) launch(calm ? FLIGHTS.calm : FLIGHTS.leap);
    },

    /** Head over heels, and then it hangs in the air, looks at the visitor, and down. */
    flies(dt) {
      const { root } = bear, { how, yaw, turns } = flight, { spins, flat, grows } = how, part = flight.step(dt), falls = smooth(.72, .97, part), open = smooth(.36, .5, part), air = sin(part * PI);
      if (part > HANGS && !flight.hangs) { flight.hangs = true; comeClose(); }
      root.scale.setScalar(1 + grows * smooth(.05, .45, part) * (1 - smooth(.72, 1, part)));
      tumble(p, mix(BELLY, flat ? THIN : BELLY, falls), 2 * PI * spins * smooth(0, .5, part) + (flat ? PI / 2 * falls : 0), mix(yaw, car.yaw + turns, smooth(.05, .5, part)), spins ? sin(clock * 7) * .12 * open : 0);
      const swims = sin(clock * 24) * .35 * open * (1 - falls), legs = mix(.2, 1.35, open);
      if (spins) sit({ legs: [legs + swims, legs - swims], apart: mix(.2, .65, open), nods: (.75 * smooth(.6, .66, part) - 1.1 * falls * (flat ? 1 : .4)) * open, paws: [[mix(.2, .40, open), mix(.2, .42, open) + swims * .2, .1], [-mix(.2, .40, open), mix(.2, .42, open) - swims * .2, .1]], wind: open });
      else if (how === FLIGHTS.leap) sit({ stands: 1, legs: [-air * .7, air * .7], apart: .6, holds: [0, .72, .16], tilt: .35, wind: 1 });
      else sit({ legs: [air * .5, air * .5] });
      if (part < 1) return;
      board(how);
      go(how.next);
      if (calm) return;
      soft.squash.set(flat ? -.5 : -.3);
      dips = spins ? 1 : .6;
      shake(.35 * dips);
      play('thud', { at: p, pitch: .8 });
      play('squeak', { at: p, pitch: 1.3, volume: .7 });
      if (flat) later(how.drops - .62, () => { if (thrown) play('slidedown', { at: body }); });                   // so long is a slide whistle
      if (spins) look.burst?.('leaf', 10, { x: p.x, y: p.y + .1, z: p.z }, { wide: .3, out: 1.8, up: 1.8, vx: car.vx, vz: car.vz, colors: HAY });
    },

    /** It has no idea where it is, nor where its wheel is. */
    wakes() {
      const { lies, lifts, dizzy, seeks, asks } = WAKES(time), shakes = sin(time * 33) * dizzy, { tips, paws } = asking(asks);
      tumble(p.set(...ROOF), mix(BELLY, THIN, lies) + sin(lies * PI) * .12, lies * PI / 2, faces);
      sit({
        lies, legs: [lies * 1.5, lies * 1.5], apart: mix(.34, .6, lies), nods: -1.15 * lifts * lies + .4 * abs(seeks), turns: .45 * seeks, looks: shakes * .75 + .9 * seeks, tips: shakes * .2 + tips,
        paws: paws.map(([x, y, z], i) => [mix(x, i ? -.42 : .42, lies), mix(y, .36, lies), mix(z, .06, lies)]), wind: .6 * lies,
      });
    },

    /** Here it is. */
    finds() {
      const { asks, peeks, grips, crown } = FINDS(time);
      sit({ ...asking(asks), nods: -.5 * peeks, grips, crown });
      if (time < FOUND) return;
      toot();
      go('drives');
    },

    /** The hitchhiker rides standing, sideways like a surfer. It looks ahead, then at the visitor, and that is one thing too many. */
    surfs() {
      const { root } = bear, { proud, trips } = SURFS(time), tips = sin(time * 11) * (.35 + .65 * proud);
      root.position.set(...ROOF); root.rotation.set(0, faces, 0);
      sit({
        stands: 1 - trips, up: sin(trips * PI) * .12, leans: tips * .4, bends: .1 + .15 * tips, apart: .6, legs: [.1 - tips * .2 + trips, .1 + tips * .2 + trips], looks: mix(1.2, -1.1, proud),
        paws: [[.35, .34 - tips * .14, .1], [-.38, .36 + tips * .16, .05]], holds: [.60, .36 - tips * .16, .1], tilt: PI / 2, wind: 1,
      });
      if (time < TRIPPED) return;
      soft.squash.push(-6);
      play('thud', { at: p, pitch: 1.2, volume: .7 });
      toot();
      go('drives');
    },

    shines() {
      const { cheers } = SHINES(time);
      bear.root.position.set(...ROOF); bear.root.rotation.set(0, faces, 0);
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
      // Once, on a quiet stretch, it looks back at the visitor and waves. Oh! The road! If the car stands for a while it looks back too, and toots: go on!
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
        paws: [null, peeks > .4 && !backs ? waving(toVisitor(car.yaw + PI) + .75 * peeks) : null], nods: -.18 * flash, wind: clamp(abs(car.speed) / 6),
      });
      if (push < -7 && !hits && !calm) { hits = true; toot(); }                                      // its nose presses the horn
      if (push > -2) hits = false;
      if (time > ENJOYS) close?.();
      if (stood > 1.5 && abs(here.s - RING) < 3) go('leaves');
      else if (here.s - AWAY[2] + car.speed * JUMPS > ENDS) hopOff();
    },

    leaves() {
      const { root } = bear, { x, y, z, turns, bends, stands, lifts, bows } = LEAVES(time);
      if (abs(car.speed) > .6) { if (time < SLIDES) { from.set(...SEAT); faces = PI; go('drives'); } else hopOff(); return; }
      root.position.set(x, y, z);
      root.rotation.set(0, PI + wrap(toVisitor(car.yaw) - PI) * turns, 0);
      sit({ bends: bends + bows * 1.05, nods: bows * .5, stands, holds: [mix(0, -.3, bows), mix(WHEEL[1], .72, lifts) + stands * .12, mix(WHEEL[2], .1, lifts)], tilt: mix(TILT, .3, lifts), paws: [bows > .2 ? [.12, .2, .2] : null, null], legs: [lifts * -.2, lifts * -.2], wind: lifts });
      if (time < LEFT) return;
      found('bear');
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
      const waves = time > .8 && time < 2.6, angle = waves ? toVisitor(faces) : toward(car, faces), looks = eyes(angle, waves ? 1 : .6);
      turnTo(.45, dt);
      sit({ ...looks, legs: [.9 + sin(clock * 2.3) * .25, .9 + sin(clock * 2.3 + 2) * .25], steers: waves ? 0 : sin(clock * 1.3) * .7, paws: [null, waves ? waving(angle - looks.turns) : null] });
    },

    /** The car has driven on. It waves, and goes home if that is not far. */
    stays(dt) {
      const { x, z } = bear.root.position, { x: ex, z: ez } = stage.camera.position;
      turnTo(atan2(ex - x, ez - z), dt);
      sit({ stands: 1, holds: [.05, WHEEL[1] + .17, .29], paws: [null, waving(0)] });
      if (time > 2 && hypot(x - DESK[0], z - DESK[2]) < 16) go('walks');
    },
  };

  /** The rear wheels of its soapbox spin on the spot, in a cloud of dust. much: 0 to 1 */
  function spin(much, dt) {
    spun += much * 9 * dt;
    if ((puffs -= much * dt) > 0) return;
    puffs = world.weak ? .2 : .07;
    const { y } = cart.rotation, back = { vx: -sin(y) * 2.2, vz: -cos(y) * 2.2 };
    for (const side of [-1, 1]) look.burst?.('dust', 1, cart.localToWorld(v.set(side * BOX.half, .06, -BOX.axle - .2)), { wide: .05, out: .4, up: .4, ...back });
  }

  // ---------------------------------------------------------------- how it looks

  function drawCart(dt) {
    // Without the bear it goes on alone: slowly as far as the hay, and then it shoves that aside
    if (bear.root.parent !== cart && way < path.length) {
      const reaches = way < hay;
      way = min(way + (reaches ? ALONE : max((path.length - way) * 7, .2)) * dt, path.length);
      if (reaches && way >= hay) soft.hay.push(-2);
    }
    const lies = max(way, hay);
    if (lies !== pushed) placeHay(lies);
    const starts = act === 'races' ? .2 * smooth(0, .1, time) * (1 - smooth(.22, .5, time)) : 0;
    let tip = soft.nose.step(dt, 0);
    if (tip < 0) { const { speed } = soft.nose; tip = 0; soft.nose.set(0); soft.nose.push(-speed * .3); }                       // its rear wheels come down again
    tip -= starts;
    path.carry({ object: cart }, way);
    cart.rotateX(tip); cart.rotateZ(soft.sways.step(dt, 0));
    cart.position.y += abs(sin(tip)) * BOX.axle;
    cart.tires.forEach((tire, i) => { tire.rotation.x = (i % 2 ? 1 : -1) * (way + (i < 2 ? 0 : spun)) / BOX.wheel; });
    bale.scale.z = 1 + within(soft.hay.step(dt, 0), .4);
    wreck.off = way < path.length;
  }

  /** Bends everything soft, and puts its paws and its wheel where they belong. */
  function draw(dt) {
    const { root, hips, belly, head, ears, arms, legs, scarf, wheel } = bear, { up, lies, apart, paws, grips, holds, tilt, crown, wind } = pose;
    const bend = soft.bends.step(dt, pose.bends), lean = soft.leans.step(dt, pose.leans), turn = soft.turns.step(dt, pose.turns), nod = soft.nods.step(dt, bend * .35 + pose.nods), tip = soft.tips.step(dt, lean * .45 + pose.tips);
    const flop = soft.flops.step(dt, nod) - nod, flap = soft.flaps.step(dt, tip) - tip;                            // its ears come after its head
    const long = 1 + soft.squash.step(dt, 0), wide = 1 / sqrt(long), steer = soft.steers.step(dt, pose.steers), tall = soft.stands.step(dt, pose.stands), rocks = soft.rocks.step(dt, 0);
    hips.position.set(0, tall * TALL + up, 0);
    hips.scale.set(wide, lies > .5 ? wide : long, lies > .5 ? long : wide);
    belly.rotation.set(bend, turn, lean, 'YXZ');
    head.rotation.set(nod - bend, soft.looks.step(dt, pose.looks), tip - lean, 'YXZ');
    ears.forEach((ear, i) => { const side = i ? -1 : 1; ear.rotation.set(flop * 1.5 - .3 * wind, side * .25, -side * .62 + flap * 1.4, 'YXZ'); });
    legs.forEach((leg, i) => leg.rotation.set(tall * PI / 2 + pose.legs[i], (i ? -1 : 1) * apart * (1 - tall * .75), 0));
    for (const part of [hips, belly, head]) part.updateMatrix();
    m.multiplyMatrices(hips.matrix, belly.matrix);
    held.set(...holds);
    plane.setFromEuler(e.set(-tilt, 0, 0));
    if (crown) {                                       // on its way down from its head the wheel makes a bow around its nose
      held.lerp(v.set(0, CROWN, 0).applyMatrix4(n.multiplyMatrices(m, head.matrix)), crown).z += sin(crown * PI) * .25;
      plane.slerp(q.setFromEuler(e.set(rocks, 0, rocks * .6)).premultiply(head.quaternion).premultiply(belly.quaternion), crown);
    }
    if (wheel.parent === root) {
      wheel.position.copy(held);
      wheel.quaternion.copy(plane).multiply(q.setFromAxisAngle(UP, -steer));
      wheel.scale.setScalar(1 + flash * .3);
    }
    m.invert();
    arms.forEach((arm, i) => {
      const side = i ? -1 : 1, turned = -within(steer, 1.15);
      v.set(side * RIM * cos(turned), 0, -side * RIM * sin(turned)).applyQuaternion(plane).add(held).applyMatrix4(m);
      if (paws[i]) v.lerp(there.set(...paws[i]), 1 - grips);
      const reach = v.sub(arm.position).length();
      arm.quaternion.setFromUnitVectors(AHEAD, v.divideScalar(reach));
      arm.scale.z = clamp(reach / ARM, .7, 1.6);
    });
    const flutters = sin(clock * 18) * wind;
    scarf[0].rotation.set(mix(-1.25 - bend, .05, wind) + flutters * .16, .35 + flutters * .35, 0, 'YXZ');
    scarf[1].rotation.set(mix(-.1, 0, wind) + sin(clock * 18 - 1.7) * .4 * wind, sin(clock * 18 - 1.4) * .5 * wind, 0, 'YXZ');
  }

  /** Its wheel is still in the air when the bear has landed already. It comes down flat on its head, or right in its paws. */
  function drawThrown(dt) {
    const { root, head, wheel } = bear, { flat, step } = thrown, part = step(dt);
    wheel.rotation.set(clock * 7, 0, clock * 1.7);
    wheel.quaternion.slerp(flat ? head.getWorldQuaternion(q) : root.getWorldQuaternion(q).multiply(HELD), smooth(.93, 1, part));
    wheel.scale.setScalar(1 + .4 * smooth(0, .2, part) * (1 - smooth(.85, 1, part)));
    if (part < 1) return;
    thrown = null;
    root.add(wheel);
    if (!takeOff) return;
    if (flat) {
      soft.squash.push(-7);
      soft.rocks.push(9);
      play('boing', { at: body, pitch: 1.7, volume: .5 });
      go('finds');
    } else {
      soft.squash.push(-3);
      toot();
      go('drives');
    }
  }

  return {
    at: start,
    get r() { return AT_START.includes(act) ? NEAR : Infinity; },
    /** A finger lets it toot, or calls the hitchhiker. No chalk around it while it rides (first: false): it is always in the middle of the picture, and nothing beside the road would ever be circled. */
    get things() { return bear ? [{ at: body, r: .9, stays: true, first: takeOff ? false : undefined, touch() { if (!thrown && !comesAlong()) toot(); } }] : []; },
    tick(dt) {
      if (!bear) return;
      time += dt;
      clock += dt;
      if ((act === 'comes' || act === 'waits') && starts()) { if (calm) launch(FLIGHTS.calm); else go('races'); }
      acts[act](dt);
      if (close) {
        felt.yaw += wrap(car.yaw - felt.yaw) * min(dt * 5, 1);
        felt.y += (car.y - felt.y) * min(dt * 12, 1);
        if (abs(world.here.s - RING) < KEEPS_OFF) close();
      }
      flash *= exp(-dt * 5);
      if (dips > 0) {                                  // the car dips when it lands
        dips = max(dips - dt / .55, 0);
        const k = sin((1 - dips) * PI * 2.5) * dips;
        stage.carModel.shape(1 + k * .03, 1 - k * .1, 1);
      }
      drawCart(dt);
      if (thrown) drawThrown(dt);
      draw(dt);
      bear.belly.getWorldPosition(body).y += .3;
      if ((act === 'rests' || act === 'stays') && unseen(body) && unseen(start)) restart();
    },
    honk(distance, rhythm) {
      if (!['waits', 'begs', 'drives', 'rests'].includes(act) || comesAlong()) return;
      if (rhythm) for (const beat of [2, 3]) later(beat * rhythm.beat, toot);                        // two bits
      else later(.1, toot);
    },
    rest() { if (bear) restart(); },
  };
}
