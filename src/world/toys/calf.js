// A reindeer calf hitchhikes home. It holds up a sign, runs after the car, gets stuck in the trunk, and then keeps looking at whoever drives, until its mother waits for it at the bridge.
// The car only carries it, nobody is stopped or slowed down. So visitors who let the car drive by itself get just the same.
import * as T from 'three';
import { breeze, makeJump, makeSpring, smooth } from '../places/motion.js';
import { away, between, heading, wrap } from '../places/senses.js';
import { makeSoft } from '../soft.js';
import { clamp, makeWay, mix } from './moves.js';

export const finds = { calf: 'Then a reindeer calf moved into your trunk' };

// Where they stand: the road meter, and meters to the right of its middle.
const START = { s: 195, side: -1.4 }, AGAIN = { s: 206, side: -1.7 };       // the calf, in the lane that nobody needs: the first time, and later, when it knows how it goes
const ALONG = { s: 201.8, side: -2.4 };                                    // its mother, when she would like to come along
const BRIDGE = { s: 277.2, side: 4.8 }, MEETS = { s: 277.9, side: 3.4 };   // where she waits, and where it comes to her
const HOME = { s: 278.4, side: 8.2 }, NOOK = { s: 278, side: 7.2 };         // behind the photos, where they go together: she, and it
const CORNER = { s: 277.6, side: 6.1 };                                    // from there only its head comes out behind them
const NEAR = 42;                                       // meters
const STAYS = [150, 292], LEAVES = [264, 284];         // road meters: between these it stays in the trunk, and here it sees its mother and gets out
const READ = 268.5;                                    // road meters: so far the words of the ring before the bridge can be read, and the camera stays with them
const OPENS = [17, 24];                                // meters: so close to a calf that knows how it goes the trunk opens, and further away it closes again
const ROOM = [1.65, 3.1];                              // meters to the side and to the back of the middle of the car: nobody stands closer
const SLOW = 2;                                        // m/s. It climbs into a car that stands or crawls, and runs after the others
const SEAT = [0, .92, 1.62], SILL = [0, 1.05, 2.2];    // as points of the car: the middle of its body when it looks out of the trunk, and when it is stuck there with its head inside
const DEEP = .95, DOOR = 3.9;                          // how far back it is when it is in the dark, and when it jumps
const HOPS = [0, .48], ROUND = 1.6;                    // seconds: it hops twice, with its sign up, and again after so long
const TIRES = .68, STUCK = 1.1;                        // seconds that it kicks when it is stuck, and until its other half is in the trunk too
const DARK = .32, LIGHT = 1.2;                         // seconds after that: its eyes open, and it finds the switch
const LOOKS = .7, LIFTS = 1.1, THANKS = 1.4, PARTS = 2.9;                   // seconds after they have met: they look at you, it holds up its card, turns it round, and they walk off
const PEEKS = [2.2, 4.4];                              // seconds after that: it comes back to look, and goes after its mother
// The camera next to the car: where it is and what it looks at, both as points of the car, and how much it sees, in degrees.
const WINDOW = [-3.4, 1.9, 5.2, -1, 1.2, .2, 36];      // the calf looks in at the window
const TAIL = [-.5, 2.75, 6.3, .05, 1.25, 1.9, 36];     // it sits in the trunk
const ASIDE = [-4.3, 2, 7.4, .1, 1.45, 2.7, 42];       // its mother comes too, and she is large
const WATCHES = [{ s: 269.8, side: 3.3, up: 1.9 }, { s: 273.3, side: 2.9, up: 1.6 }];      // it stands beside the road to see them meet, and to see them walk off
const LENS = 36, TALL = 47;                            // how much it sees from there, in degrees: up and down, and on an upright screen from side to side
const PAIR = .19, GONE = 21;                           // half of what the two fill of that, in radians, and how many meters away the car is behind the lamps of the bridge
const LOST = .3, WORTH = .9;                           // seconds: so long nobody misses a car that he steers, and so long if the best is just about to come
const CLEAR = 2.4, MOST = 3.9;                         // meters: so far from the middle of the car at least, and from the middle of the road at most. There the photos begin

// ---------- how a deer is made ----------
const JOINTS = {                                       // of a deer that looks to the north, in meters from the middle of its body, or from the joint that they hang on
  neck: [0, .10, -.30], head: [0, .24, -.12], eyes: [0, .095, -.180], ear: [.115, .175, -.02], tongue: [0, -.032, -.312],
  fore: [.105, -.06, -.25], hind: [.11, -.05, .29], knee: [0, -.27, 0], card: [0, .03, -.30], tail: [0, .06, .42], end: [.155, .03, -.07], next: [0, -.155, 0],
};
const EYES = new T.Vector3(0, .44, -.6), LEG = .61;    // meters: where its eyes are, seen from the middle of its body, and from its shoulder to the ground
const POSES = {                                        // radians: shoulder, knee, hip, hock. More is further to the front
  stands: [.02, -.04, .20, -.40], crouches: [.55, -1.15, .75, -1.35], leaps: [1.05, -1.2, -.95, -.15],
  sits: [1.38, -1.2, 1.5, -2.6], climbs: [.62, -.12, -.25, -.45], hangs: [0, 0, .18, -.12],
};
const STRAW = ['#e8bd5a', '#b9853a', '#f6dc96'];
const HOLDS = { tip: 1, shoulder: 2.1, spread: .3, knee: -.15, up: .94, ahead: .27, size: 1.15 };                      // it stands upright and holds its card over its head: how far it tips back, its front legs, and where the card is, in meters from its neck. It covers neither the eyes nor the hooves the word
const CARD = .8;                                       // the size of a card that hangs from a neck
const LICKS = .6;                                      // seconds
const point = new T.Vector3();

/** Puts a deer together from the pieces of the pack. card: which one hangs from its neck. legs, face: how much larger these are than those of the calf. floor: what it walks on. */
function makeDeer(take, floor, { card: word, size, legs = 1, face = 1 }) {
  const on = (parent, name, joint, { side = 1, k = 1 } = {}) => {
    const [x, y, z] = JOINTS[joint], child = take(name);
    child.position.set(x * side, y, z); child.scale.setScalar(k); child.rotation.order = 'YXZ'; child.visible = true;
    parent.add(child);
    return child;
  };
  const body = take('body'), neck = on(body, 'neck', 'neck'), head = on(neck, 'head', 'head', { k: face }), card = on(neck, word, 'card', { k: CARD });
  const eyes = on(head, 'eyes', 'eyes'), tongue = on(head, 'tongue', 'tongue'), ears = [-1, 1].map(side => on(head, 'ear', 'ear', { side }));
  const feet = [['fore', -1], ['fore', 1], ['hind', -1], ['hind', 1]].map(([joint, side]) => {
    const thigh = on(body, 'thigh', joint, { side, k: legs });
    return { thigh, shin: on(thigh, 'shin', 'knee'), side, late: side > 0 ? .5 : 0, upper: 0, lower: 0 };
  });
  const tail = on(body, 'tail', 'tail'), scarf = on(neck, 'end', 'end'), fringe = on(scarf, 'end', 'next');
  const turn = makeSpring({ period: .7, calm: .8 }), nod = makeSpring({ period: .7, calm: .8 }), tilt = makeSpring({ period: .9, calm: .7 });
  const swing = makeSpring({ period: .6, calm: .2 }), prick = [0, 1].map(() => makeSpring({ period: .35, calm: .4 })), jump = makeJump(), grip = makeSpring({ period: .42, calm: .6 }), flips = makeSpring({ period: .5, calm: .42 });
  const at = { x: 0, y: 0, z: 0 }, high = (LEG * legs + .06) * size;
  let time = 0, stride = 0, blinks = between(1, 4), licks = between(2, 6);     // stride: where the legs are in a step. The others: seconds until it does that
  let holds = 0, turned = 0, wide = 0;                 // how far it wants to hold up its card, how far that shall be turned round, and how far its hind legs want to be apart
  let apart = 0, wags = 0, blows = 0;                  // how far they are, how its tail wags, and the wind in its scarf
  body.scale.setScalar(size); body.rotation.order = 'YXZ'; card.rotation.order = 'XYZ';

  const deer = {
    body, head, eyes, card, at, high, yaw: 0, speed: 0, glad: 0,               // glad: 0 to 1, how much its tail wags
    /** Somewhere else at once. */
    place({ x, y, z, yaw }) {
      Object.assign(at, { x, y, z }); Object.assign(deer, { yaw, speed: 0, glad: 0 });
      for (const spring of [swing, grip, flips]) spring.set(0);
      holds = turned = apart = wags = blows = 0;
      deer.pose(POSES.stands); deer.put();
    },
    /** Shows it where it is, so many meters above its feet, and tipped like that. While it holds up its card, its hind feet stay where they are. */
    put(up = 0, pitch = 0, roll = 0) {
      const tip = HOLDS.tip * grip.value, stands = Math.sin(tip) * size;
      body.position.set(at.x + .17 * stands * Math.sin(deer.yaw), at.y + high + up + .3 * stands + jump.up, at.z + .17 * stands * Math.cos(deer.yaw));
      body.rotation.set(pitch + tip, deer.yaw, roll);
    },
    turn(dt, yaw, quick = 6) { deer.yaw += wrap(yaw - deer.yaw) * (1 - Math.exp(-quick * dt)); },
    /** The legs take a pose, softly. */
    pose([shoulder, knee, hip, hock], dt = 1) {
      const k = 1 - Math.exp(-16 * dt);
      feet.forEach((foot, i) => {
        foot.upper += ((i < 2 ? shoulder : hip) - foot.upper) * k;
        foot.lower += ((i < 2 ? knee : hock) - foot.lower) * k;
      });
    },
    stand(dt) { deer.speed = 0; deer.pose(POSES.stands, dt); deer.put(); },
    /** It stands up on its hind legs and holds its card over its head. k: 0 on all fours, 1 upright. As soon as nobody asks for it any more, it comes down again. */
    lift(dt, k) { holds = k; deer.stand(dt); },
    /** The card is turned round. */
    flip() { turned = Math.PI; },
    /** Its hind legs run, but there is no ground. They are apart, so that no hoof hides its white tail end. */
    kick(quick) {
      wide = .42;
      feet.slice(2).forEach((foot, i) => {
        const way = time * quick + i * Math.PI;
        foot.upper = -.3 + .55 * Math.sin(way); foot.lower = -.25 - .9 * Math.max(Math.cos(way), 0);
      });
    },
    /** Ready to jump, like a cat: low, and its tail end cannot keep still. k: 0 to 1 */
    crouch(dt, k) {
      deer.pose(POSES.crouches, dt);
      deer.put(-.2 * size * k, -.12 * k);
      body.rotation.y += k * Math.sin(time * 15) * .13;
    },
    /** The legs of a gallop: both in front, then both behind, never quite together. Returns how the body rocks. */
    gallop(dt, speed) {
      stride += Math.min(3 + speed * 1.4, 19) * dt;
      swing.push(Math.sin(stride) * 9 * dt);
      feet.forEach((foot, i) => {
        const way = stride - foot.late + (i < 2 ? 0 : 2.5);
        foot.upper = .1 + .85 * Math.sin(way); foot.lower = -.15 - 1.25 * Math.max(Math.cos(way), 0);
      });
      return { up: .11 * Math.max(Math.sin(stride + .3), 0) * size, pitch: .17 * Math.sin(stride + 1.2), roll: .1 * Math.sin(stride / 2) };
    },
    /** The legs of a walk, crosswise. */
    walk(dt, speed) {
      stride += speed * dt / (.95 * size * legs) * 2 * Math.PI;
      const wide = Math.min(speed / 1.6, 1) ** .5;
      feet.forEach((foot, i) => {
        const way = stride + (i % 3 ? Math.PI : 0);
        foot.upper = (i < 2 ? .02 : .2) + .42 * wide * Math.sin(way); foot.lower = (i < 2 ? -.04 : -.4) - .8 * wide * Math.max(Math.cos(way), 0);
      });
      return { up: .03 * wide * Math.sin(stride * 2) * size, pitch: 0, roll: 0 };
    },
    /** Goes to a point on its own legs, so many meters per second at most. Returns how far it still is. */
    go(dt, goal, most) {
      const far = away(at, goal);
      deer.speed += clamp(Math.min(most, far * 6) - deer.speed, -30 * dt, 16 * dt);
      const part = far > .01 ? Math.min(deer.speed * dt / far, 1) : 1;
      if (far > .3) deer.turn(dt, heading(at, goal), 8);
      at.x += (goal.x - at.x) * part; at.z += (goal.z - at.z) * part;
      at.y += (floor.height(at.x, at.z, at.y + 1) - at.y) * (1 - Math.exp(-14 * dt));
      const { up, pitch, roll } = deer.speed > 3.4 ? deer.gallop(dt, deer.speed) : deer.walk(dt, deer.speed);
      deer.put(up, pitch, roll);
      return far;
    },
    /** Its head turns to a point of the island. lean: how it tilts it. down: 1 lets it hang. */
    gaze(dt, to, lean = 0, down = 0) {
      body.updateWorldMatrix(true, false);
      const { x, y, z } = body.worldToLocal(point.set(to.x, to.y, to.z)).sub(EYES), side = Math.atan2(-x, -z), up = clamp(Math.atan2(y, Math.hypot(x, z)), -1.1, .8);
      const left = turn.step(dt, clamp(side, -1.5, 1.5) * smooth(3.1, 2.6, Math.abs(side))), nods = nod.step(dt, mix(up, -.7, down));  // nobody looks straight behind
      neck.rotation.set(nods * .4, left * .4, 0);
      head.rotation.set(nods * .6, left * .6, tilt.step(dt, lean));
    },
    /** How the ears stand: 0 out to the sides, 1 straight up, less hangs down. */
    hear(dt, left, right = left) {
      [left, right].forEach((goal, i) => { ears[i].rotation.set(0, i ? -.45 : .45, (i ? -1 : 1) * (1.15 - .95 * prick[i].step(dt, goal))); });
    },
    /** How far its eyes are open: 0, 1, and a bit more. Now and then it blinks. */
    open(dt, k = 1) {
      if ((blinks -= dt) < -.13) blinks = between(1.5, 5);
      eyes.scale.set(Math.max(k, 1), Math.max(blinks < 0 ? 0 : k, .1), Math.max(k, 1));
    },
    /** What goes on all the time, after it has been put somewhere. wind: 1 if it runs fast, and -1 if a fast car carries it, because then it looks back. */
    live(dt, wind = 0) {
      time += dt;
      jump.step(dt);
      const up = grip.step(dt, holds), leans = body.rotation.x + neck.rotation.x, c = Math.cos(leans), s = Math.sin(leans);
      apart += (wide - apart) * (1 - Math.exp(-14 * dt));
      feet.forEach(({ thigh, shin, side, upper, lower }, i) => {
        if (i < 2) thigh.rotation.set(mix(upper, HOLDS.shoulder, up), 0, side * HOLDS.spread * up); else thigh.rotation.set(upper - HOLDS.tip * up, 0, side * apart);
        shin.rotation.x = i < 2 ? mix(lower, HOLDS.knee, up) : lower;
      });
      holds = wide = 0;                                // the next frame has to ask again
      // the card hangs straight down, unless the chest is in the way. On its way over the head it goes around the nose, and up there it is larger: one has to read it from the road
      const [, y, z] = JOINTS.card;
      card.scale.setScalar(mix(CARD, HOLDS.size, clamp(up)));
      card.position.set(0, mix(y, HOLDS.up * c - HOLDS.ahead * s, up), mix(z, -HOLDS.up * s - HOLDS.ahead * c, up) - .3 * Math.sin(clamp(up) * Math.PI));
      card.rotation.set(mix(Math.max(-leans, -.12) + .5 * Math.abs(swing.step(dt, 0)), -leans, up), flips.step(dt, turned), .12 * up * Math.sin(time * 7));
      // the end of the scarf hangs down too, or flies in the wind, its lower half a little later than the upper one. In the trunk it flies to the side, where it does not hide a letter
      blows += (wind - blows) * (1 - Math.exp(-7 * dt));
      const waves = Math.abs(blows), aside = Math.max(-blows, 0);
      scarf.rotation.set(-leans - 1.3 * Math.max(blows, 0) + .06 * breeze(time * 2) + .22 * waves * Math.sin(time * 15), 0, .22 + 1.05 * aside + .3 * waves * Math.sin(time * 11));
      fringe.rotation.set(-.2 * blows + .45 * waves * Math.sin(time * 15 - 1.2), 0, .4 * waves * Math.sin(time * 11 - 1.2));
      wags += (deer.glad - wags) * (1 - Math.exp(-8 * dt));
      tail.rotation.set(.3 * wags, .8 * wags * Math.sin(time * 18), 0);
      // the tongue goes over the nose now and then, or it hangs out in the wind
      if ((licks -= dt) < -LICKS) licks = between(5, 9);
      const windy = blows < -.85, out = windy ? .9 + .15 * Math.sin(time * 17) : Math.sin(clamp(-licks / LICKS) * Math.PI), over = windy ? 0 : smooth(.2, .9, out);
      tongue.visible = out > .05;
      tongue.scale.set(1, 1.2 * Math.max(out, .05), 1);
      tongue.position.z = JOINTS.tongue[2] - .055 * over;
      tongue.rotation.set(windy ? -.5 : 1.5 * over, windy ? .2 * Math.sin(time * 13) : 0, 0);
    },
    lick() { licks = 0; },
    /** How far it holds up its card right now: 0 to 1. */
    get holds() { return clamp(grip.value); },
    /** It jumps with fright, fast: meters per second. */
    jump: jump.go,
    get jumps() { return jump.up; },
  };
  return deer;
}

// ---------- the story ----------
/** The way of the calf behind the car: how much of the room there it leaves between them, and meters to the side. It falls behind, comes closer, falls behind, and is there. */
const RUNS = makeWay([
  { t: 0, far: .2, side: 2.4 }, { t: .65, far: 1, side: 2.3 }, { t: 1.1, far: .3, side: 2.1 }, { t: 1.4, far: .5, side: 1.6 }, { t: 1.75, far: 0, side: .4 },
]);

export function create(world) {
  const { car, drive, road, look, play, floor, ground, calm, stage: { camera, carModel } } = world;
  const [start, again, along, bridge, meeting, home, nook, corner] = [START, AGAIN, ALONG, BRIDGE, MEETS, HOME, NOOK, CORNER].map(({ s, side }) => {
    const { x, z, yaw } = road.at(s, side);
    return { x, y: ground.height(x, z), z, yaw: yaw + Math.PI };
  });
  const seat = new T.Object3D(), door = makeSpring({ period: .5, calm: .55 }), slide = makeSpring({ period: 1.1, calm: .3 }), duck = makeSpring({ period: .4, calm: .6 });
  const glide = TAIL.slice(0, 6).map(value => makeSoft(value)), leans = makeSoft(), pans = makeSoft();
  let calf = null, mother = null, thanks = null, den = null, gleam = null;             // thanks: what is on the back of its card. den: the inside of the trunk. gleam: its eyes, when there is nothing else to see
  let trips = 0;                                       // how often it has come home
  let act = waits, t = 0, hers = watches, since = 0;   // what it does, what its mother does, and for how many seconds
  let from = null, hersFrom = null, off = null;        // where a run or a leap began, and hers, and what takes it out of the trunk
  let knows = false, arrived = false, watched = false;                         // it does not run after the car, it is ready to jump. It has got out because its mother is there. And the camera has stayed at the bridge for that
  let open = false, shut = true, lit = false;          // the trunk shall be open, it is closed, and there is light in it
  let scene = null, view = TAIL;                       // the camera looks from aside: what ends that. And from which of the places next to the car
  let stands = 0, flies = 0, hides = 0, alarm = 0;     // seconds: the car stands, the car is in the air, it ducks. And how frightened it is, 0 to 1
  let calls = 0, asks = 0, was = 0;                    // seconds until it calls, and until its mother does. And where the car looked before
  const sight = { x: 0, y: 0, z: 0, you: true, left: 0, lean: 0 };                     // what it looks at from the trunk, and for how long: `you`, or a point
  const answers = [];                                  // both answer a finger

  world.bring('toys_calf', { body: 2, tail: 2, neck: 2, end: 4, head: 2, eyes: 3, ear: 4, tongue: 2, thigh: 8, shin: 8, mom: 1, thx: 1, kid: 1, antlers: 1, den: 1 }).then(all => {
    const used = {}, take = name => all[name][used[name] = (used[name] ?? -1) + 1];
    calf = makeDeer(take, floor, { card: 'mom', size: 1.25, face: 1.08 });
    mother = makeDeer(take, floor, { card: 'kid', size: 1.6, legs: 1.2, face: .88 });
    calf.card.add(thanks = take('thx'));
    const antlers = take('antlers');
    antlers.visible = true;
    mother.head.add(antlers);
    carModel.group.add(den = take('den'));
    gleam = take('eyes');
    const touches = (deer, pitch) => () => { deer.lick(); play('grunt', { at: deer.at, pitch }); if (deer === calf) startles(.4); };
    for (const [deer, pitch] of [[calf, 1.25], [mother, .6]]) answers.push({
      stays: true, touch: touches(deer, pitch),
      get at() { const at = deer.head.getWorldPosition(new T.Vector3()); at.y += .35 * deer.holds; return at; },
      get r() { return .8 + .3 * deer.holds; },
      get first() { return off ? false : undefined; },
    });
    rest();
  });

  const go = next => { act = next; t = 0; };
  /** Is it so many seconds since the act has begun, right now? */
  const now = (when, dt, clock = t) => clock >= when && clock - dt < when;
  const letHer = next => { hers = next; since = 0; hersFrom = { ...mother.at, yaw: mother.yaw }; };
  const comesAlong = () => trips % 2 === 1, pace = () => Math.hypot(car.vx, car.vz);
  /** Whoever drives on wants to see the road again soon. Whoever stops for them sees them off. */
  const drivesOn = () => world.hands.gas > 0 || scene?.byItself || pace() > 3;
  /** Where a point is, seen from the car: meters to the right and to the back of its middle. */
  function fromCar({ x, z }) {
    const dx = x - car.x, dz = z - car.z, c = Math.cos(car.yaw), s = Math.sin(car.yaw);
    return { right: c * dx - s * dz, back: s * dx + c * dz };
  }
  /** A point beside the car, as if it stood level. */
  function beside(right, up, back) {
    const c = Math.cos(car.yaw), s = Math.sin(car.yaw);
    return { x: car.x + c * right + s * back, y: car.y + up, z: car.z - s * right + c * back };
  }
  /** A point beside the way that the car has taken: so many meters behind its middle, and to the right. */
  function track(back, right) {
    const p = world.behind(back);
    p.x += Math.cos(p.yaw) * right; p.z -= Math.sin(p.yaw) * right;
    p.y = floor.height(p.x, p.z, p.y + 1);
    return p;
  }
  /** Nobody gets hurt: whoever is in the way of the car hops aside in time, and nobody walks through it. */
  function makesRoom(dt, deer) {
    const { right, back } = fromCar(deer.at), v = pace(), lacks = ROOM[0] - Math.abs(right), { at, body: { position } } = deer;
    if (lacks < 0 || back > ROOM[1] || -back > ROOM[1] + v * .7) return;
    const far = Math.min(lacks, 7 * dt) * (Math.sign(right) || -1), x = Math.cos(car.yaw) * far, z = -Math.sin(car.yaw) * far;
    at.x += x; at.z += z;
    position.x += x; position.z += z;
    if (v > 1 && !calm) deer.jump(1.6);
  }

  // ---------- the camera, and the trunk ----------
  /** follow(dt): moves the camera. Whoever prefers less motion sees it from behind the car, but the words of the place make room for it all the same. Returns false if this is no moment for it. */
  function show(shot, follow) {
    const byItself = world.rides, done = scene ? null : world.begin(() => { scene?.end(); scene = null; }, true);
    if (!done) return false;
    const end = calm ? () => {} : world.watch({ goes: 1, seconds: 14, ...shot });
    if (end) scene = { end, done, byItself, follow }; else done(0);
    return !!end;
  }
  /** It comes closer to the car, and glides from one of its places there to the next. */
  function closer(next) {
    view = next;
    if (!scene) glide.forEach((soft, i) => { soft.set(next[i]); });
    const place = i => () => { const { x, y, z } = beside(...glide.slice(i, i + 3).map(({ value }) => value)); return [x, y, z]; };
    show({ at: place(0), look: place(3), lens: next[6], comes: .9 }, dt => { glide.forEach((soft, i) => { soft.follow(view[i], 1.2, dt); }); });
  }
  /**
   * It stays at the bridge for a moment. The two are on the right, so that the car is in the picture too until it is on the bridge.
   * If it leaves the picture, the camera turns to the two, or after the car, if somebody steers it. When they walk off, it leans after them. Returns false if it cannot stay there now.
   */
  function stays() {
    const least = world.here.side + CLEAR;
    if (least > MOST) return false;
    const places = WATCHES.map(({ s, side, up }) => { const { x, z } = road.at(s, Math.max(side, least)); return [x, ground.height(x, z) + up, z]; });
    const sights = [[mix(meeting.x, bridge.x, .5), bridge.y + 1.15, mix(meeting.z, bridge.z, .5)], [mix(corner.x, bridge.x, .5), corner.y + 1.3, mix(corner.z, bridge.z, .5)]];
    const leaning = ([a, b]) => () => a.map((value, i) => mix(value, b[i], leans.value)), at = leaning(places), to = leaning(sights);
    const look = () => {
      const [x, , z] = at(), [a, y, b] = to(), c = Math.cos(pans.value), s = Math.sin(pans.value);
      return [x + c * (a - x) + s * (b - z), y, z + c * (b - z) - s * (a - x)];
    };
    const lens = camera.aspect < 1 ? TALL : LENS;
    let lost = -1;                                     // as long as it is still on its way there, the car may be anywhere
    leans.set(0); pans.set(0);
    return show({ at, look, lens, comes: 1 }, dt => {
      const half = Math.atan(Math.tan(lens * Math.PI / 360) * Math.max(camera.aspect, 1)), most = half - PAIR, [x, , z] = at(), [a, , b] = to();
      const left = wrap(heading({ x, z }, car) - heading({ x, z }, { x: a, z: b })), seen = left < half + most && away({ x, z }, car) < GONE;
      leans.follow(act === walks ? 1 : 0, 1.6, dt); pans.follow(seen ? clamp(left / 2, 0, most) : 0, 1, dt);
      lost = seen ? Math.min(lost + dt, 0) : lost + dt;
      if (lost > (act === meets && t < THANKS + .6 ? WORTH : LOST) && drivesOn() && !scene.byItself) cut();
    });
  }
  function cut() {
    if (!scene) return;
    const { end, done } = scene;
    scene = null;
    end();
    done(0);
  }

  function gate(yes) {
    if (yes && !open) { shut = false; play('latch', { at: car }); }
    open = yes;
  }

  // ---------- the calf, one act after the other ----------
  /**
   * It stands on the road, holds up its card and hops. When it knows how it goes, the trunk opens for it, and it gets ready to jump.
   * For a car from the other side too: that one is at the next ring before a run would be over.
   */
  function waits(dt) {
    const { right, back } = fromCar(calf.at), v = pace(), far = Math.hypot(right, back), eager = smooth(34, 29, far);
    knows = trips > 0 || Math.cos(car.yaw - start.yaw) > 0;
    calf.turn(dt, heading(calf.at, car)); calf.glad = .6 * eager;
    calf.gaze(dt, beside(0, 1.6, 0), .16 * Math.sin(t * 1.3)); calf.hear(dt, (open ? .85 : .5 - .4 * eager) + .1 * breeze(t * 2)); calf.open(dt, 1 + .3 * alarm);
    gate(knows && far < OPENS[open ? 1 : 0]);
    lit = knows;
    if (open) calf.crouch(dt, smooth(OPENS[1], OPENS[0] - 4, far)); else calf.lift(dt, eager);
    if (eager === 1 && !open && !calm && HOPS.some(when => now(when, dt, t % ROUND))) { calf.jump(1.9); look.burst?.('powder', 3, calf.at, { wide: .3, out: .6, up: .9 }); }
    stands = v < SLOW && far < 10 ? stands + dt : 0;
    if (v > SLOW && back > (knows ? 1.6 : .8) && back < 9 && far < 12) { play('grunt', { at: calf.at }); setsOff(knows ? dives : runs); } else if (stands > .8) setsOff(visits);
  }
  /** Something begins where it is right now. */
  function setsOff(next) {
    from = { ...calf.at, yaw: calf.yaw, side: act === waits ? Math.sign(fromCar(calf.at).right) || 1 : from.side };
    go(next);
    if (next === runs) cut();
    if (next === visits) closer(WINDOW.map((value, i) => (i === 0 || i === 3 ? -from.side * value : value)));
    if (next === dives) closer(comesAlong() ? ASIDE : TAIL);
    if (next !== visits && comesAlong() && hers !== follows) letHer(follows);
  }

  /** It runs after the car, and slips once. */
  function runs(dt) {
    const { far, side } = RUNS(t), v = pace(), p = track(4 + clamp(v * .45 - 1.4, .4, 2.6) * far, from.side * side), { at } = calf, { up, pitch, roll } = calf.gallop(dt, v);
    const into = smooth(.05, .6, t), slips = calm ? 0 : Math.sin(smooth(.6, 1.15, t) * 2 * Math.PI);
    calf.speed = v;
    at.x = mix(from.x, p.x, into); at.y = mix(from.y, p.y, into) + (calm ? .1 : .6) * Math.sin(into * Math.PI); at.z = mix(from.z, p.z, into);
    calf.yaw = from.yaw + wrap(p.yaw - from.yaw) * smooth(0, .5, t);
    if (calm) calf.put(); else calf.put(up, pitch, roll + slips * .2);
    calf.body.rotation.y += slips * .4;
    calf.gaze(dt, beside(0, 1.6, 0)); calf.hear(dt, .1 + .5 * Math.sin(t * 16)); calf.open(dt, 1.15);
    if (into > .9 && !world.weak && Math.random() < dt * 16) look.burst?.('powder', 3, at, { wide: .3, out: .8, up: 1.1, vx: car.vx * .4, vz: car.vz * .4 });
    if (t > 1.1) gate(true);
    if (t > 1.4) closer(TAIL);
    if (t > 1.75) setsOff(dives);
  }

  /** The car stands there, so it goes up to it and looks in at the window. */
  function visits(dt) {
    const there = goesTo(dt, 1.75, -.1);
    calf.gaze(dt, beside(0, 1.4 + .3 * Math.sin(t * 5), -.2), .3 * Math.sin(t * 3));
    if (there) { calf.turn(dt, heading(calf.at, car)); calf.stand(dt); }
    if (t > 1.5) { play('grunt', { at: calf.at, pitch: 1.1 }); go(rounds); closer(TAIL); }
  }
  /** Nobody opens the door, but the trunk opens. */
  function rounds(dt) {
    const there = goesTo(dt, 1.7, 2.9);
    calf.gaze(dt, beside(0, 1.4, 2));
    if (there) { gate(true); go(readies); }
  }
  function readies(dt) {
    const there = goesTo(dt, .3, 4.3);
    calf.gaze(dt, beside(0, 1.2, 1.5));
    if (there) { calf.turn(dt, car.yaw); calf.crouch(dt, smooth(0, .3, t)); }
    if (t > .9) setsOff(dives);
  }
  /** It goes to a place beside the car: so many meters to its own side, and to the back. The clock only runs when it is there. If the car drives off, it has to run after it. */
  function goesTo(dt, right, back) {
    const v = pace(), there = calf.go(dt, beside(from.side * right, 0, back), 3 + v) < .3 + v * .3;
    calf.hear(dt, .8 + .15 * breeze(since * 4)); calf.open(dt);
    if (!there) t = 0;
    if (v < SLOW + .6) return there;
    setsOff(runs);
    return false;
  }

  /** Into the trunk. The first time it gets stuck in there, head first. Later it turns in the air and sits down at once. */
  function dives(dt) {
    const k = clamp(t / (knows ? .66 : .38)), e = smooth(0, .8, k), [x, y, z] = knows ? SEAT : SILL, p = drive.point([x, y - calf.high, mix(DOOR, z, smooth(.25, 1, k))]), { at } = calf;
    at.x = mix(from.x, p.x, e); at.y = mix(from.y, p.y, e) + Math.sin(k * Math.PI) * (knows ? .8 : .55) * (calm ? .5 : 1); at.z = mix(from.z, p.z, e);
    calf.yaw = from.yaw + wrap(car.yaw - from.yaw) * k + (knows ? Math.PI * smooth(.1, .95, k) : 0);
    calf.put(0, mix(.45, knows ? -.2 : -.3, k)); calf.pose(knows && k > .6 ? POSES.sits : POSES.leaps, dt);
    calf.hear(dt, -.2); calf.open(dt, 1.2);
    if (!knows) calf.gaze(dt, beside(0, 0, -2), 0, 1);           // under the edge of the roof
    if (k < 1) return;
    off = world.wear('trunk', seat, { loose: 0, ends: leaps });
    seat.add(calf.body);
    lit = knows;
    if (!calm) drive.push({ y: -.8, pitch: .45 });
    play('thud', { at }); play('rustle', { at });
    was = car.yaw; stands = flies = hides = alarm = 0; calls = .5;
    slide.set(0);
    Object.assign(sight, { you: true, left: 3, lean: .3 });
    go(knows ? rides : wriggles);
  }

  /** Its head has arrived. The rest of it kicks, gives up, and only then slips in too. */
  function wriggles(dt) {
    const [x, y, z] = SILL, rests = smooth(TIRES, TIRES + .12, t), goes = smooth(STUCK - .14, STUCK, t), kicks = (calm ? .35 : 1) * (1 - rests), sways = kicks * Math.sin(t * 13);
    seat.position.set(x, mix(y - .06 * rests, SEAT[1], goes), mix(z - .2 * Math.min(t, TIRES), DEEP, goes)); seat.rotation.set(0, 0, 0);
    calf.body.position.set(0, 0, 0); calf.body.rotation.set((-.3 + .14 * rests) * (1 - goes) + .06 * kicks * Math.sin(t * 26), .14 * sways, .2 * sways);
    if (rests < 1) calf.kick(calm ? 12 : 26); else calf.pose(POSES.hangs, dt);
    calf.glad = 1 - rests;
    if (!calm) drive.push({ roll: 5 * sways * dt });
    if (now(.25, dt)) play('squeak', { at: car, pitch: .7, volume: .6 });
    if (now(TIRES, dt)) play('grunt', { at: car, pitch: .9, volume: .6 });
    if (t < STUCK) return;
    if (!calm) drive.push({ y: -.5, pitch: -.25 });
    play('plop', { at: car }); play('thud', { at: car, volume: .6, pitch: .8 });
    look.burst?.('needle', world.weak ? 5 : 14, drive.point([0, 1.1, 2.3]), { wide: .3, out: 1, up: 1.8, vx: car.vx * .7, vz: car.vz * .7, colors: STRAW });
    was = car.yaw;
    go(wakes);
  }

  /** How it sits there, and what the bends do to it. They do it a little late. */
  function sits(dt) {
    const [x, y, z] = SEAT, v = pace(), bend = slide.step(dt, clamp(wrap(car.yaw - was) / dt * v * .022, -.24, .24)), low = duck.step(dt, hides > 0 ? 1 : 0);
    was = car.yaw;
    Object.assign(calf.at, { x: car.x, y: car.y, z: car.z });
    seat.position.set(x + bend, y - low * .3 + calf.jumps + .0014 * v * Math.sin(t * 31), z - low * .12);
    seat.rotation.set(0, 0, -bend * 1.1);
    calf.body.position.set(0, 0, 0); calf.body.rotation.set(0, Math.PI, 0);
    calf.pose(POSES.sits);
  }
  /** Nothing to see for a moment. Then two eyes. Then it finds the switch. */
  function wakes(dt) {
    sits(dt);
    calf.gaze(dt, camera.position); calf.hear(dt, .5); calf.eyes.scale.setScalar(1);
    calf.eyes.updateWorldMatrix(true, false);
    calf.eyes.matrixWorld.decompose(gleam.position, gleam.quaternion, gleam.scale);
    gleam.scale.y *= Math.max(smooth(DARK, DARK + .1, t) * (1 - smooth(.76, .8, t) + smooth(.86, .92, t)), .08);
    if (t < LIGHT) return;
    lit = true;
    alarm = .5;                                                  // caught
    play('clack', { at: car });
    go(rides);
  }

  /** It lives there. Most of the time it looks at whoever drives. */
  function rides(dt) {
    const v = pace(), tired = smooth(5, 8, stands), blows = smooth(5, 11, v);
    flies = car.air ? flies + dt : 0;
    if (car.held || flies > .55 || Math.cos(car.roll) < .3) alarm = 1;
    if (v < .4) stands += world.free ? dt : 0;                   // nobody falls asleep while there is a view to look at
    else { if (tired > .4) startles(); stands = 0; }
    if ((sight.left -= dt) < 0) looksAround(v);
    sits(dt);
    const low = Math.max(duck.value, 0), ear = i => .55 + .5 * alarm - .5 * tired - .8 * low + blows * (.35 * Math.sin(t * (21 + i * 3)) - .3) + .1 * breeze(t * 2, i * 2);
    calf.gaze(dt, sight.you ? camera.position : sight, sight.lean * (1 - tired), Math.max(tired * (.6 + .06 * Math.sin(t * 1.6)), low * .5));
    calf.hear(dt, ear(0), ear(1)); calf.open(dt, (1 + .3 * alarm) * (1 - .93 * tired));
    if ((calls -= dt) < 0) {
      calls = between(8, 15);
      if (tired < .4) play('grunt', { at: car, pitch: between(.95, 1.1) }); else play('snore', { at: car, pitch: 1.6, volume: .5 });
    }
    if (t > (hers === follows ? 3 : 1.75)) cut();
    if (arrives()) leaps();
  }
  /** What it looks at next: at you, or now and then after something beside the road that has just passed. */
  function looksAround(v) {
    const side = Math.random() < .5 ? -1 : 1;
    if (sight.you && v > 3 && Math.random() < .6) Object.assign(sight, beside(side * between(4, 7), 1.2, -1), { you: false, left: between(1.1, 1.7), lean: 0 });
    else Object.assign(sight, { you: true, left: between(2.6, 5), lean: between(.15, .4) * side });
  }
  /** It gets a fright, or a small one. */
  function startles(k = 1) {
    alarm = Math.max(alarm, k);
    stands = 0;
    if (!calm) calf.jump(off ? 1.4 * k : 2.4 * k);               // there is a roof over the trunk
    Object.assign(sight, { you: true, left: 2, lean: 0 });
  }
  /** Does it get out here? Its mother is there, or the car goes somewhere else. */
  function arrives() {
    const { s } = world.here;
    return s > LEAVES[0] && s < LEAVES[1] || s < STAYS[0] || s > STAYS[1] || s > LEAVES[0] - 12 && stands > 3;
  }

  /** Out again. */
  function leaps() {
    cut();
    off?.();
    off = null;
    calf.body.removeFromParent();
    calf.speed = Math.max(pace(), 3);
    from = { yaw: car.yaw + Math.PI };
    arrived = world.here.s > (STAYS[0] + STAYS[1]) / 2; watched = false;
    play('rustle', { at: car });
    if (arrived) {
      trips++;
      play('grunt', { at: car, pitch: 1.25 });
      if (hers === follows) { mother.place(bridge); letHer(watches); }
    }
    go(lands);
  }
  /** It turns in the air and comes down beside the car. */
  function lands(dt) {
    const k = clamp(t / .5), arc = Math.sin(k * Math.PI) * (calm ? .5 : 1), [x, y, z] = SEAT;
    const p = drive.point([mix(x, 1.55, smooth(.1, 1, k)), mix(y - calf.high, 0, smooth(.2, 1, k)) + arc * .75, z + arc * 1.5 + k * .7]);
    Object.assign(calf.at, { x: p.x, y: p.y, z: p.z });
    calf.yaw = from.yaw - Math.PI * smooth(.1, .9, k);
    calf.put(0, mix(.3, -.25, k)); calf.pose(POSES.leaps, dt); calf.hear(dt, -.3); calf.open(dt, 1.2);
    if (k < 1) return;
    play('crunch', { at: calf.at });
    look.burst?.('powder', world.weak ? 4 : 10, calf.at, { wide: .5, out: 1.4, up: 1.6 });
    if (!arrived) world.found('calf');
    go(arrived ? hurries : returns);
  }
  /** The car does not go to its mother. So it goes back and waits for the next one. */
  function returns(dt) {
    const spot = trips ? again : start;
    if (t > .4) gate(false);
    calf.gaze(dt, spot); calf.hear(dt, 0); calf.open(dt);
    if (calf.go(dt, spot, 9) < .4 || t > 12) go(waits);
  }
  function hurries(dt) {
    if (t > .4) gate(false);
    calf.gaze(dt, { ...mother.at, y: mother.at.y + 2 }); calf.hear(dt, .1 + .5 * Math.sin(t * 16)); calf.open(dt, 1.15); calf.glad = 1;
    if (!watched && world.here.s > READ && away(car, bridge) < 20) watched = stays();
    if (calf.go(dt, meeting, Math.max(pace() + 4, 12)) > .35 && t < 6) return;
    play('grunt', { at: meeting, pitch: 1.15 });
    world.later(.45, () => play('grunt', { at: bridge, pitch: .6 }));
    go(meets);
  }
  /** Nose to nose. Then both look at whoever has brought it, and there is something on the other side of its card. */
  function meets(dt) {
    const close = t < LOOKS, eye = camera.position, nods = Math.sin(clamp((t - THANKS - .35) / .6) * Math.PI);
    calf.turn(dt, heading(calf.at, close ? mother.at : eye), 9); calf.lift(dt, t > LIFTS ? 1 : 0);
    calf.gaze(dt, close ? { ...mother.at, y: mother.at.y + 1.8 } : eye, close ? 0 : .3 * smooth(LOOKS, LIFTS, t));
    mother.turn(dt, heading(mother.at, close ? calf.at : eye), 6); mother.stand(dt);
    mother.gaze(dt, close ? { ...calf.at, y: calf.at.y + 1 } : eye, 0, .7 * nods);
    for (const deer of [calf, mother]) { deer.hear(dt, close || deer === calf && t > LIFTS ? .15 : .8); deer.open(dt, close && t > .2 ? 0 : 1); deer.glad = 1; }
    if (now(THANKS, dt)) { thanks.visible = true; calf.flip(); play('fold', { at: calf.at }); play('grunt', { at: calf.at, pitch: 1.25 }); world.found('calf'); }
    if (now(THANKS + .55, dt) && !calm) calf.jump(1.7);
    if (t > PARTS) go(walks);
  }
  /** Off they go, behind the photos. Nothing for a moment. Then it has to look at you once more, until its mother calls. */
  function walks(dt) {
    const peeks = t > PEEKS[0] && t < PEEKS[1], eye = camera.position;
    calf.glad = mother.glad = .3;
    if (mother.go(dt, home, 2) < .2) mother.stand(dt);
    mother.gaze(dt, { ...home, y: home.y + 1 }); mother.hear(dt, .6 + .2 * breeze(t * 2)); mother.open(dt);
    if (calf.go(dt, peeks ? corner : nook, 2.4) < .2) { calf.stand(dt); if (peeks) calf.turn(dt, corner.yaw - Math.PI / 2, 8); }
    calf.gaze(dt, peeks ? eye : { ...nook, y: nook.y + 1 }, peeks ? .45 : 0); calf.hear(dt, peeks ? .95 : .5); calf.open(dt, peeks ? 1.15 : 1);
    if (now(PEEKS[1] - .25, dt)) play('grunt', { at: home, pitch: .6 });
    if (t > PEEKS[1] + .5 || t > .4 && drivesOn()) cut();
    if (away(car, home) > NEAR - 6) rest();
  }

  // ---------- its mother, as long as she is alone ----------
  /** She waits at the bridge and looks down the road. She knows who sits in the trunk long before the car is there. */
  function watches(dt) {
    const far = away(mother.at, car), sees = off && far < 36;
    if (sees && (asks -= dt) < 0) {
      asks = between(2, 3.2); alarm = .6;
      play('grunt', { at: mother.at, pitch: .6 });
      Object.assign(sight, mother.at, { you: false, left: .9, lean: 0 });
    }
    if (away(car, bridge) < ROOM[1] || mother.go(dt, bridge, 4) < .2) {
      mother.turn(dt, bridge.yaw - .25, 3); mother.pose(POSES.stands, dt);
      mother.put(sees && !calm ? .08 * Math.max(Math.sin(since * 8), 0) : 0);
    }
    mother.gaze(dt, far < 26 ? beside(0, 1.6, 0) : road.at(262), .08 * breeze(since, 3)); mother.hear(dt, sees ? 1 : .5 + .2 * breeze(since * 2, 1)); mother.open(dt);
  }
  /** She stands behind it and would like to come along. */
  function hopes(dt) {
    mother.turn(dt, heading(mother.at, car)); mother.stand(dt);
    mother.gaze(dt, beside(0, 1.6, 0)); mother.hear(dt, .8); mother.open(dt);
  }
  /**
   * She runs after the car too, and puts her front hooves into the trunk. The car goes down on its knees behind, and she skis along. She thinks better of it.
   * Then she takes a way that nobody knows, and is at the bridge before the car.
   */
  function follows(dt) {
    const { at } = mother, lets = smooth(2.3, 2.5, since), hangs = smooth(.9, 1.15, since) * (1 - lets), v = pace(), tries = since < 3;
    mother.gaze(dt, beside(0, 1.4, tries ? 1.6 : 0), tries ? 0 : .35); mother.hear(dt, tries ? 0 : .2); mother.open(dt, 1 + .1 * hangs);
    if (since > 3.1) {
      mother.go(dt, car, 0);
      if (since > 4 && !world.sees(at, 2)) { mother.place(home); letHer(watches); }
      return;
    }
    const p = track(3.5 + 2 * smooth(2.4, 3.1, since), 0), into = smooth(0, .9, since), { up, pitch } = mother.gallop(dt, v);
    at.x = mix(hersFrom.x, p.x, into); at.y = mix(hersFrom.y, p.y, into); at.z = mix(hersFrom.z, p.z, into);
    mother.yaw = hersFrom.yaw + wrap(p.yaw - hersFrom.yaw) * into; mother.speed = v;
    mother.put(mix(up, .1, hangs), mix(pitch, .5, hangs));
    if (hangs > .1) mother.pose(POSES.climbs, dt);
    if (!calm) drive.push({ pitch: 7 * hangs * dt });
    if (now(1, dt, since)) { play('thud', { at }); play('boing', { at, pitch: .6 }); }
    if (hangs > .5 && !world.weak && Math.random() < dt * 20) look.burst?.('powder', 3, at, { wide: .4, out: 1, up: 1.2, vx: car.vx * .5, vz: car.vz * .5 });
  }

  /** Everything from the beginning, at once. */
  function rest() {
    if (!calf) return;
    cut();
    if (off) world.found('calf');                                // whoever flies on from here has met it all the same
    off?.();
    off = null;
    calf.body.removeFromParent();
    if (!shut) carModel.gate(0);
    door.set(0); duck.set(0);
    open = lit = thanks.visible = den.visible = gleam.visible = calf.body.visible = mother.body.visible = false;
    shut = true;
    stands = alarm = hides = 0;
    calf.place(trips ? again : start); mother.place(comesAlong() ? along : bridge);
    go(waits); letHer(comesAlong() ? hopes : watches);
  }

  return {
    get at() { return away(car, start) < away(car, bridge) ? start : bridge; },
    /** Wherever the car goes while it is on its way with it, or on its own way home. */
    get r() { return act === waits ? NEAR : Infinity; },
    /** Only while it can be seen and has nothing more important to do. */
    get things() { return [waits, rides, walks].includes(act) ? answers : []; },
    rest, leave: rest,
    tick(dt) {
      if (!calf) return;
      t += dt; since += dt; hides -= dt;
      alarm = Math.max(alarm - dt * 1.3, 0);
      act(dt);
      scene?.follow(dt);
      if (act !== meets && act !== walks) hers(dt);
      if (!off && ![runs, readies, dives, lands].includes(act)) makesRoom(dt, calf);
      if (hers !== follows || since > 3.1) makesRoom(dt, mother);
      calf.live(dt, off ? -smooth(3, 10, pace()) : smooth(1, 7, calf.speed)); mother.live(dt, smooth(1, 7, mother.speed));
      calf.body.visible = act !== wakes && (!!off || away(car, calf.at) < NEAR + 4);
      mother.body.visible = away(car, mother.at) < NEAR + 4;
      gleam.visible = act === wakes && t > DARK;
      if (shut) return;
      const wide = door.step(dt, open ? 1 : 0);
      if (!open && wide < 0) { door.set(0); shut = true; play('thud', { at: car, volume: .6, pitch: 1.4 }); play('clack', { at: car, pitch: .8 }); }
      den.visible = lit && wide > .3;
      carModel.gate(shut ? 0 : Math.min(wide, 1.15));
    },
    honk() {
      if (!calf) return;
      startles();
      world.later(.5, () => play('grunt', { at: calf.at, pitch: 1.2 }));
    },
    hop() { hides = .9; },
  };
}
