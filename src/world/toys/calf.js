// A reindeer calf hitchhikes home. It runs after the car, jumps into the trunk and keeps looking at whoever drives, until its mother waits for it at the bridge.
// The car only carries it, nobody is stopped or slowed down. So visitors who let the car drive by itself get just the same.
import * as T from 'three';
import { breeze, makeJump, makeSpring, smooth } from '../places/motion.js';
import { away, between, heading, wrap } from '../places/senses.js';
import { makeSoft } from '../soft.js';
import { clamp, makeWay, mix } from './moves.js';

export const finds = { calf: 'Then a reindeer calf moved into your trunk' };

// Where they stand: the road meter, and meters to the right of its middle.
const START = { s: 197, side: -1.3 }, AGAIN = { s: 206, side: -1.7 };       // the calf, in the lane that nobody needs: the first time, and later, when it knows how it goes
const ALONG = { s: 201.8, side: -2.4 };                                    // its mother, when she would like to come along
const BRIDGE = { s: 277.2, side: 4.8 }, MEETS = { s: 277.9, side: 3.4 };   // where she waits, and where it comes to her
const HOME = { s: 278.4, side: 8.2 }, NOOK = { s: 278, side: 7.2 };         // behind the photos, where they go together: she, and it
const CORNER = { s: 277.6, side: 6.1 };                                    // from there only its head comes out behind them
const NEAR = 42;                                       // meters
const STAYS = [150, 292], LEAVES = [266, 284];         // road meters: between these it stays in the trunk, and here it sees its mother and gets out
const OPENS = [17, 24];                                // meters: so close to a calf that knows how it goes the trunk opens, and further away it closes again
const ROOM = [1.65, 3.1];                              // meters to the side and to the back of the middle of the car: nobody stands closer
const SLOW = 2;                                        // m/s. It climbs into a car that stands or crawls, and runs after the others
const SEAT = [0, .92, 1.62], DEEP = .95, DOOR = 3.9;   // as points of the car: the middle of its body when it looks out of the trunk, how far back when it is in the dark, and when it jumps
const DARK = .42, LIGHT = 1.35;                        // seconds after it has jumped in: its eyes open, and it finds the switch
const PEEKS = [2.2, 4.4];                              // seconds after they have walked off: it comes back to look, and goes after its mother
// The camera next to the car: where it is and what it looks at, both as points of the car, and how much it sees, in degrees.
const WINDOW = [-3.4, 1.9, 5.2, -1, 1.2, .2, 36];      // the calf looks in at the window
const TAIL = [-.5, 2.75, 6.3, .05, 1.25, 1.9, 36];     // it sits in the trunk
const ASIDE = [-4.3, 2, 7.4, .1, 1.45, 2.7, 42];       // its mother comes too, and she is large
const WATCHES = [{ s: 269.8, side: 3.3, up: 1.9 }, { s: 273.3, side: 2.9, up: 1.6 }];      // it stands beside the road to see them meet, and to see them walk off
const CLEAR = 2.4, MOST = 3.9;                         // meters: so far from the middle of the car at least, and from the middle of the road at most. There the photos begin

// ---------- how a deer is made ----------
const JOINTS = {                                       // of a deer that looks to the north, in meters from the middle of its body, or from the joint that they hang on
  neck: [0, .10, -.30], head: [0, .24, -.12], eyes: [0, .095, -.180], ear: [.115, .175, -.02], tongue: [0, -.032, -.312],
  fore: [.105, -.06, -.25], hind: [.11, -.05, .29], knee: [0, -.27, 0], card: [0, .03, -.30],
};
const EYES = new T.Vector3(0, .44, -.6), LEG = .61;    // meters: where its eyes are, seen from the middle of its body, and from its shoulder to the ground
const POSES = {                                        // radians: shoulder, knee, hip, hock. More is further to the front
  stands: [.02, -.04, .20, -.40], crouches: [.55, -1.15, .75, -1.35], leaps: [1.05, -1.2, -.95, -.15],
  sits: [1.38, -1.2, 1.5, -2.6], climbs: [.62, -.12, -.25, -.45],
};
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
  const body = take('body'), neck = on(body, 'neck', 'neck'), head = on(neck, 'head', 'head', { k: face }), card = on(neck, word, 'card', { k: .8 });
  const eyes = on(head, 'eyes', 'eyes'), tongue = on(head, 'tongue', 'tongue'), ears = [-1, 1].map(side => on(head, 'ear', 'ear', { side }));
  const feet = [['fore', -1], ['fore', 1], ['hind', -1], ['hind', 1]].map(([joint, side]) => {
    const thigh = on(body, 'thigh', joint, { side, k: legs });
    return { thigh, shin: on(thigh, 'shin', 'knee'), late: side > 0 ? .5 : 0 };
  });
  const turn = makeSpring({ period: .7, calm: .8 }), nod = makeSpring({ period: .7, calm: .8 }), tilt = makeSpring({ period: .9, calm: .7 });
  const swing = makeSpring({ period: .6, calm: .2 }), prick = [0, 1].map(() => makeSpring({ period: .35, calm: .4 })), jump = makeJump();
  const at = { x: 0, y: 0, z: 0 }, high = (LEG * legs + .06) * size;
  let time = 0, stride = 0, blinks = between(1, 4), licks = between(2, 6);     // stride: where the legs are in a step. The others: seconds until it does that
  body.scale.setScalar(size); body.rotation.order = 'YXZ';

  const deer = {
    body, head, eyes, card, at, high, yaw: 0, speed: 0,
    /** Somewhere else at once. */
    place({ x, y, z, yaw }) { Object.assign(at, { x, y, z }); deer.yaw = yaw; deer.speed = 0; swing.set(0); card.rotation.set(0, 0, 0); deer.pose(POSES.stands); deer.put(); },
    /** Shows it where it is, so many meters above its feet, and tipped like that. */
    put(up = 0, pitch = 0, roll = 0) { body.position.set(at.x, at.y + high + up + jump.up, at.z); body.rotation.set(pitch, deer.yaw, roll); },
    turn(dt, yaw, quick = 6) { deer.yaw += wrap(yaw - deer.yaw) * (1 - Math.exp(-quick * dt)); },
    /** The legs take a pose, softly. */
    pose([shoulder, knee, hip, hock], dt = 1) {
      const k = 1 - Math.exp(-16 * dt);
      feet.forEach(({ thigh, shin }, i) => {
        thigh.rotation.x += ((i < 2 ? shoulder : hip) - thigh.rotation.x) * k;
        shin.rotation.x += ((i < 2 ? knee : hock) - shin.rotation.x) * k;
      });
    },
    stand(dt) { deer.speed = 0; deer.pose(POSES.stands, dt); deer.put(); },
    /** It rises on its hind legs and waves with the others. k: 0 on all fours, 1 upright. */
    wave(dt, k) {
      const tip = .95 * k;
      deer.pose([0, 0, .2 - tip, -.4], dt);
      feet.slice(0, 2).forEach(({ thigh, shin }, i) => {
        const way = Math.sin(time * 13 + i * 2.6);
        thigh.rotation.x = mix(.02, 1.1 + .45 * way, k); shin.rotation.x = mix(-.04, -1.1 - .4 * way, k);
      });
      deer.put(.3 * size * Math.sin(tip), tip);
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
      feet.forEach(({ thigh, shin, late }, i) => {
        const way = stride - late + (i < 2 ? 0 : 2.5);
        thigh.rotation.x = .1 + .85 * Math.sin(way); shin.rotation.x = -.15 - 1.25 * Math.max(Math.cos(way), 0);
      });
      return { up: .11 * Math.max(Math.sin(stride + .3), 0) * size, pitch: .17 * Math.sin(stride + 1.2), roll: .1 * Math.sin(stride / 2) };
    },
    /** The legs of a walk, crosswise. */
    walk(dt, speed) {
      stride += speed * dt / (.95 * size * legs) * 2 * Math.PI;
      const wide = Math.min(speed / 1.6, 1) ** .5;
      feet.forEach(({ thigh, shin }, i) => {
        const way = stride + (i % 3 ? Math.PI : 0);
        thigh.rotation.x = (i < 2 ? .02 : .2) + .42 * wide * Math.sin(way); shin.rotation.x = (i < 2 ? -.04 : -.4) - .8 * wide * Math.max(Math.cos(way), 0);
      });
      return { up: .03 * wide * Math.sin(stride * 2) * size, pitch: 0, roll: 0 };
    },
    /** Goes to a point on its own legs, so many meters per second at most. Returns how far it still is. */
    go(dt, goal, most) {
      const far = away(at, goal);
      deer.speed += clamp(Math.min(most, far * 4) - deer.speed, -30 * dt, 14 * dt);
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
      const { x, y, z } = body.worldToLocal(point.set(to.x, to.y, to.z)).sub(EYES), side = Math.atan2(-x, -z), up = clamp(Math.atan2(y, Math.hypot(x, z)), -.8, .8);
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
    /** What goes on all the time. The card hangs straight down, unless the chest is in the way. The tongue goes over the nose now and then, or it hangs out in the wind. */
    live(dt, windy = false) {
      time += dt;
      jump.step(dt);
      card.rotation.x = Math.max(-body.rotation.x - neck.rotation.x, -.12) + .5 * Math.abs(swing.step(dt, 0));
      if ((licks -= dt) < -LICKS) licks = between(5, 9);
      const out = windy ? .9 + .15 * Math.sin(time * 17) : Math.sin(clamp(-licks / LICKS) * Math.PI), over = windy ? 0 : smooth(.2, .9, out);
      tongue.visible = out > .05;
      tongue.scale.set(1, 1.2 * Math.max(out, .05), 1);
      tongue.position.z = JOINTS.tongue[2] - .055 * over;
      tongue.rotation.set(windy ? -.5 : 1.5 * over, windy ? .2 * Math.sin(time * 13) : 0, 0);
    },
    lick() { licks = 0; },
    /** It jumps with fright, fast: meters per second. */
    jump: jump.go,
    get jumps() { return jump.up; },
  };
  return deer;
}

// ---------- the story ----------
/** The way of the calf behind the car: how much of the room there it leaves between them, and meters to the side. It falls behind, comes closer, falls behind, and is there. */
const RUNS = makeWay([
  { t: 0, far: .2, side: 2.4 }, { t: .85, far: 1, side: 2.3 }, { t: 1.4, far: .3, side: 2.1 }, { t: 1.75, far: .55, side: 1.6 }, { t: 2.1, far: 0, side: .4 },
]);

export function create(world) {
  const { car, drive, road, look, play, floor, ground, calm, stage: { camera, carModel } } = world;
  const [start, again, along, bridge, meeting, home, nook, corner] = [START, AGAIN, ALONG, BRIDGE, MEETS, HOME, NOOK, CORNER].map(({ s, side }) => {
    const { x, z, yaw } = road.at(s, side);
    return { x, y: ground.height(x, z), z, yaw: yaw + Math.PI };
  });
  const seat = new T.Object3D(), door = makeSpring({ period: .5, calm: .55 }), slide = makeSpring({ period: 1.1, calm: .3 }), duck = makeSpring({ period: .4, calm: .6 });
  const glide = TAIL.slice(0, 6).map(value => makeSoft(value)), leans = makeSoft();
  let calf = null, mother = null, thanks = null, den = null, gleam = null;             // thanks: what is on the back of its card. den: the inside of the trunk. gleam: its eyes, when there is nothing else to see
  let trips = 0;                                       // how often it has come home
  let act = waits, t = 0, hers = watches, since = 0;   // what it does, what its mother does, and for how many seconds
  let from = null, hersFrom = null, off = null;        // where a run or a leap began, and hers, and what takes it out of the trunk
  let knows = false, arrived = false;                  // it does not run after the car, it is ready to jump. And it has got out because its mother is there
  let open = false, shut = true, lit = false;          // the trunk shall be open, it is closed, and there is light in it
  let scene = null, view = TAIL;                       // the camera looks from aside: what ends that. And from which of the places next to the car
  let stands = 0, flies = 0, hides = 0, alarm = 0;     // seconds: the car stands, the car is in the air, it ducks. And how frightened it is, 0 to 1
  let calls = 0, asks = 0, was = 0;                    // seconds until it calls, and until its mother does. And where the car looked before
  const sight = { x: 0, y: 0, z: 0, you: true, left: 0, lean: 0 };                     // what it looks at from the trunk, and for how long: `you`, or a point
  const answers = [];                                  // both answer a finger

  world.bring('toys_calf', { body: 2, neck: 2, head: 2, eyes: 3, ear: 4, tongue: 2, thigh: 8, shin: 8, mom: 1, thx: 1, kid: 1, antlers: 1, den: 1 }).then(all => {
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
    for (const [deer, pitch] of [[calf, 1.25], [mother, .6]]) answers.push({ r: .8, stays: true, get at() { return deer.head.getWorldPosition(new T.Vector3()); }, touch: touches(deer, pitch) });
    rest();
  });

  const go = next => { act = next; t = 0; };
  const letHer = next => { hers = next; since = 0; hersFrom = { ...mother.at, yaw: mother.yaw }; };
  const comesAlong = () => trips % 3 === 2, pace = () => Math.hypot(car.vx, car.vz);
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
  /** Whoever prefers less motion sees it from behind the car, but the words of the place make room for it all the same. */
  function show(shot) {
    const byItself = world.rides, done = scene ? null : world.begin(() => { scene?.end(); scene = null; }, true);
    if (!done) return;
    const end = calm ? () => {} : world.watch({ goes: 1, seconds: 14, ...shot });
    if (end) scene = { end, done, byItself }; else done(0);
  }
  /** It comes closer to the car, and glides from one of its places there to the next. */
  function closer(next) {
    view = next;
    if (!scene) glide.forEach((soft, i) => { soft.set(next[i]); });
    const place = i => () => { const { x, y, z } = beside(...glide.slice(i, i + 3).map(({ value }) => value)); return [x, y, z]; };
    show({ at: place(0), look: place(3), lens: next[6], comes: .9 });
  }
  /** It stays at the bridge for a moment, beside the car. When they walk off, it leans after them. */
  function stays() {
    const least = world.here.side + CLEAR;
    if (least > MOST) return;
    const places = WATCHES.map(({ s, side, up }) => { const { x, z } = road.at(s, Math.max(side, least)); return [x, ground.height(x, z) + up, z]; });
    const sights = [[mix(meeting.x, bridge.x, .5), bridge.y + 1.15, mix(meeting.z, bridge.z, .5)], [mix(corner.x, bridge.x, .5), corner.y + 1.3, mix(corner.z, bridge.z, .5)]];
    const leaning = ([a, b]) => () => a.map((value, i) => mix(value, b[i], leans.value));
    leans.set(0);
    show({ at: leaning(places), look: leaning(sights), lens: 33, comes: 1 });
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
   * It stands on the road with its card and waves. When it knows how it goes, it is ready to jump, and the trunk opens for it.
   * For a car from the other side too: that one is at the next ring before a run would be over.
   */
  function waits(dt) {
    const { right, back } = fromCar(calf.at), v = pace(), far = Math.hypot(right, back), eager = smooth(34, 24, far), beat = t % 2.2;
    knows = trips > 0 || Math.cos(car.yaw - start.yaw) > 0;
    calf.turn(dt, heading(calf.at, car));
    calf.gaze(dt, beside(0, 1.6, 0), .16 * Math.sin(t * 1.3)); calf.hear(dt, .5 + .35 * eager + .1 * breeze(t * 2)); calf.open(dt, 1 + .3 * alarm);
    gate(knows && far < OPENS[open ? 1 : 0]);
    lit = knows;
    if (knows) calf.crouch(dt, eager); else calf.wave(dt, calm ? 0 : eager * smooth(0, .3, beat) * smooth(1.7, 1.4, beat));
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
    const into = smooth(.1, .7, t), slips = calm ? 0 : Math.sin(smooth(.75, 1.35, t) * 2 * Math.PI);
    at.x = mix(from.x, p.x, into); at.y = mix(from.y, p.y, into) + (calm ? .1 : .6) * Math.sin(into * Math.PI); at.z = mix(from.z, p.z, into);
    calf.yaw = from.yaw + wrap(p.yaw - from.yaw) * smooth(0, .5, t);
    if (calm) calf.put(); else calf.put(up, pitch, roll + slips * .2);
    calf.body.rotation.y += slips * .4;
    calf.gaze(dt, beside(0, 1.6, 0)); calf.hear(dt, .1 + .5 * Math.sin(t * 16)); calf.open(dt, 1.15);
    if (into > .9 && !world.weak && Math.random() < dt * 16) look.burst?.('powder', 3, at, { wide: .3, out: .8, up: 1.1, vx: car.vx * .4, vz: car.vz * .4 });
    if (t > 1.35) gate(true);
    if (t > 1.75) closer(TAIL);
    if (t > 2.1) setsOff(dives);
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

  /** Head first into the dark. Later it turns in the air and sits down at once. */
  function dives(dt) {
    const k = clamp(t / (knows ? .66 : DARK)), e = smooth(0, .8, k), [x, y, z] = SEAT, p = drive.point([x, y - calf.high, mix(DOOR, knows ? z : DEEP, smooth(.25, 1, k))]), { at } = calf;
    at.x = mix(from.x, p.x, e); at.y = mix(from.y, p.y, e) + Math.sin(k * Math.PI) * (knows ? .8 : .45) * (calm ? .5 : 1); at.z = mix(from.z, p.z, e);
    calf.yaw = from.yaw + wrap(car.yaw - from.yaw) * k + (knows ? Math.PI * smooth(.1, .95, k) : 0);
    calf.put(0, mix(.45, -.2, k)); calf.pose(knows && k > .6 ? POSES.sits : POSES.leaps, dt);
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
    go(knows ? rides : wakes);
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
    gleam.scale.y *= Math.max(smooth(DARK, .52, t) * (1 - smooth(.86, .9, t) + smooth(.96, 1.02, t)), .08);
    if (t < LIGHT) return;
    lit = true;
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
    if (t > (hers === follows ? 3 : 1.8)) { cut(); world.found('calf'); }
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
    arrived = world.here.s > (STAYS[0] + STAYS[1]) / 2;
    play('rustle', { at: car });
    if (arrived) {
      trips++;
      thanks.visible = true;
      play('grunt', { at: car, pitch: 1.25 });
      if (hers === follows) { mother.place(bridge); letHer(watches); }
    }
    go(lands);
  }
  /** It turns in the air and comes down beside the car. Its card turns too, and there is something on the other side. */
  function lands(dt) {
    const k = clamp(t / .5), arc = Math.sin(k * Math.PI) * (calm ? .5 : 1), [x, y, z] = SEAT;
    const p = drive.point([mix(x, 1.55, smooth(.1, 1, k)), mix(y - calf.high, 0, smooth(.2, 1, k)) + arc * .75, z + arc * 1.5 + k * .7]);
    Object.assign(calf.at, { x: p.x, y: p.y, z: p.z });
    calf.yaw = from.yaw - Math.PI * smooth(.1, .9, k);
    calf.put(0, mix(.3, -.25, k)); calf.pose(POSES.leaps, dt); calf.hear(dt, -.3); calf.open(dt, 1.2);
    if (arrived) calf.card.rotation.y = Math.PI * smooth(.2, 1, k);
    if (k < 1) return;
    play('crunch', { at: calf.at });
    look.burst?.('powder', world.weak ? 4 : 10, calf.at, { wide: .5, out: 1.4, up: 1.6 });
    if (arrived && away(car, bridge) < 20) stays();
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
    calf.gaze(dt, { ...mother.at, y: mother.at.y + 2 }); calf.hear(dt, .1 + .5 * Math.sin(t * 16)); calf.open(dt, 1.15);
    if (calf.go(dt, meeting, Math.max(pace() + 1.5, 8)) > .35 && t < 6) return;
    play('grunt', { at: meeting, pitch: 1.15 });
    world.later(.45, () => play('grunt', { at: bridge, pitch: .6 }));
    go(meets);
  }
  /** Nose to nose. Then both look at whoever has brought it. */
  function meets(dt) {
    const close = t < .85, eye = camera.position;
    calf.turn(dt, heading(calf.at, close ? mother.at : eye), 9); calf.stand(dt);
    calf.gaze(dt, close ? { ...mother.at, y: mother.at.y + 1.8 } : eye, close ? 0 : .35 * smooth(1.2, 1.6, t));
    mother.turn(dt, heading(mother.at, close ? calf.at : eye), 5); mother.stand(dt);
    mother.gaze(dt, close ? { ...calf.at, y: calf.at.y + 1 } : eye);
    for (const deer of [calf, mother]) { deer.hear(dt, close ? .2 : .8); deer.open(dt, close && t > .2 ? 0 : 1); }
    if (drivesOn() && (t > 2.6 || t > 1.6 && !scene?.byItself && away(car, bridge) > 16)) cut();
    if (t > 2.8) go(walks);
  }
  /** Off they go, behind the photos. Nothing for a moment. Then it has to look at you once more, until its mother calls. */
  function walks(dt) {
    const peeks = t > PEEKS[0] && t < PEEKS[1], eye = camera.position;
    if (mother.go(dt, home, 2) < .2) mother.stand(dt);
    mother.gaze(dt, { ...home, y: home.y + 1 }); mother.hear(dt, .6 + .2 * breeze(t * 2)); mother.open(dt);
    if (calf.go(dt, peeks ? corner : nook, 2.4) < .2) { calf.stand(dt); if (peeks) calf.turn(dt, corner.yaw - Math.PI / 2, 8); }
    calf.gaze(dt, peeks ? eye : { ...nook, y: nook.y + 1 }, peeks ? .45 : 0); calf.hear(dt, peeks ? .95 : .5); calf.open(dt, peeks ? 1.15 : 1);
    if (t >= PEEKS[1] - .25 && t - dt < PEEKS[1] - .25) play('grunt', { at: home, pitch: .6 });
    if (t > PEEKS[1] + .5 || drivesOn()) cut();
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
    if (since - dt < 1 && since >= 1) { play('thud', { at }); play('boing', { at, pitch: .6 }); }
    if (hangs > .5 && !world.weak && Math.random() < dt * 20) look.burst?.('powder', 3, at, { wide: .4, out: 1, up: 1.2, vx: car.vx * .5, vz: car.vz * .5 });
  }

  /** Everything from the beginning, at once. */
  function rest() {
    if (!calf) return;
    cut();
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
    /** Not while they run: the chalk that is drawn around such things stays where it is. */
    get things() { return [waits, rides, walks].includes(act) ? answers : []; },
    rest, leave: rest,
    tick(dt) {
      if (!calf) return;
      t += dt; since += dt; hides -= dt;
      alarm = Math.max(alarm - dt * 1.3, 0);
      act(dt);
      if (scene) { glide.forEach((soft, i) => { soft.follow(view[i], 1.2, dt); }); leans.follow(act === walks ? 1 : 0, 1.6, dt); }
      if (act !== meets && act !== walks) hers(dt);
      if (!off && ![runs, readies, dives, lands].includes(act)) makesRoom(dt, calf);
      if (hers !== follows || since > 3.1) makesRoom(dt, mother);
      calf.live(dt, off && pace() > 9); mother.live(dt);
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
