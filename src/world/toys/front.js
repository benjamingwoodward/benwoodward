// The oldest joke of the silent films. Beside the road stands a house that is only a front. A small robot holds it up from behind, with two slats and some tape, and before it lies a
// cross like the mark of an actor. Whoever stops there has the house fall around them: the car stands exactly where its open window comes down.
// Whoever only drives past sees it sway, and the robot catch it. For passengers it falls around nobody.
import * as T from 'three';
import { breeze, makeSpring, smooth, wrap } from '../places/motion.js';
import { clamp, makeWay, mix } from './moves.js';

const DEGREE = Math.PI / 180;
const FOOT = { x: 28.7, y: 4.4, z: -32.15 }, FALLS = 50 * DEGREE;                      // the middle of its lower edge, and which way it falls from there, from north to the east
const HALF = 3.5, GAP = 2.7, SILL = .8, HEAD = 3.78, RAISED = .05;                     // meters: the house and its window, as in art/places/toys_front.py, and its lower edge above the stage
const BACK = -2, EDGE = 4.45;                          // from its foot: how far the stage goes behind it and before it
const MARK = 2.25;                                     // from its foot to the cross
const TAKES = 4.3, TAKES_FAST = 3.4, FAST = 6;         // from how far the car rolls onto the cross by itself, and for whom it is less (m/s): who hurries along the road does not want to stop
const AWAY = 6.6;                                      // farther than this from the cross, the car has left
const METER = 139;                                     // of the road, beside the cross
const LAMP = { u: 4.75, v: .4 };                       // where the lamp stands that shines on the cross. For u and v see at()
// The camera across the road, and how close it comes when the robot understands. u, up, v
const WIDE_SHOT = { at: [5.4, 5.3, 11.6], look: [.45, 1.3, 1.1] }, CLOSE_SHOT = { at: [4.5, 3.9, 8.3], look: [.75, 1.25, .2] };
const LEANS = .15, RIPS = .42;                         // radians: how far it leans over before it falls, and when the tape gives way
const HELD = 2.6, FREE = 8.5;                          // how strongly it falls as long as the tape holds, and afterwards, in 1/s²
const ROBOT = { u: 1.05, v: -1.5 }, SHOULDER = { x: .42, y: 1.015 }, BONE = .725, NECK = 1.23, EYES = .39;           // where it stands, and its measures
const BEAM = 3.9, WIDE = 1.35, LONG = 2.6, PIECES = 4; // the slats: how high and how far apart they hold the house, how long they are, and out of how many pieces each of them is bent
const FLOOR = [{ from: [-.1, .06, -1.2], way: [-1, .01, .03] }, { from: [1.9, .06, -1.15], way: [1, .13, -.12] }];   // where each of them ends up: its lower end, and where it points
const TOPPLES = .55;                                   // seconds that a slat takes to fall over
const PULLS = 7, EACH = .36;                           // the robot winds the house up again with so many pulls, and so many seconds for each
const RIM = [                                          // where dust comes out from below the house: u, v
  [-HALF, .3], [-HALF, 1.4], [-HALF, 2.5], [-HALF, 3.6], [-2.6, 4.3], [-1.3, 4.9], [0, 5.3], [1.3, 4.9], [2.6, 4.3], [HALF, 3.6], [HALF, 2.5], [HALF, 1.4], [HALF, .3],
];
const DUST = ['#f6d9b4', '#ffe9cf', '#e9c39a', '#fff3e2'];
const CAR = -.26, US = .33;                            // radians: how far the robot turns its head to look at the car, and at whoever sits in the picture

/**
 * The three ways to tell it. before: from the moment when the car stands on the cross. after: from the moment when the house lies around it. turn, nod: the head of the robot.
 * arms: 1 up, 0 down. hop: meters. bow: radians. x, tilt: the house shuffles sideways on its lower corners, and comes down on them at these `steps`. leans, creaks, ends: when it begins to
 * lean over, for how long, and when the car is free. startles: the robot looks up to the beam that creaks. drops: when the robot lets go of the slats, and then they fall over one after
 * the other, before (the house does) or after. blinks: when the car blinks with its lamps, because the robot looks at it.
 */
const ACTS = [
  // An accident.
  {
    before: makeWay([{ t: 0, turn: CAR, nod: .05, arms: 1, x: 0, tilt: 0 }, { t: .4 }, { t: .8, turn: .1 }]), leans: .8, creaks: 1.2, startles: true,
    after: makeWay([
      { t: 0, turn: CAR, nod: 0, arms: 1, hop: 0, bow: 0 }, { t: .95 }, { t: 1.25, turn: .95, nod: -.42 }, { t: 1.6 }, { t: 2, turn: -1, nod: -.42 }, { t: 2.35 },
      { t: 2.7, turn: CAR, nod: .1 }, { t: 3.05 }, { t: 3.35, turn: US, nod: 0, arms: 1 }, { t: 3.55 }, { t: 3.95, arms: 0 }, { t: 4.1, nod: .12 },
    ]), drops: { after: [3.6, 3.85] }, blinks: [2.82, 3.06], ends: 5.1,
  },
  // The robot takes aim, and is proud of it.
  {
    before: makeWay([
      { t: 0, turn: CAR, nod: .05, arms: 1, x: 0, tilt: 0 }, { t: .16, tilt: .05 }, { t: .34, x: .34, tilt: 0 }, { t: .50, tilt: .05 }, { t: .68, x: .72, tilt: 0 },
      { t: .85, turn: CAR, nod: .05 }, { t: 1, turn: -.75, nod: .2 }, { t: 1.25, turn: -.75, nod: .2, tilt: 0 }, { t: 1.41, tilt: -.05 }, { t: 1.59, x: .1, tilt: 0 },
      { t: 1.75, tilt: -.05 }, { t: 1.93, x: -.22, tilt: 0 }, { t: 2.1 }, { t: 2.2, turn: CAR }, { t: 2.35, tilt: .03 }, { t: 2.5, x: 0, tilt: 0, nod: 0 }, { t: 2.65, nod: .3 }, { t: 2.8, nod: 0 },
    ]), steps: [.34, .68, 1.59, 1.93, 2.5], leans: 2.7, creaks: .85, startles: true,
    after: makeWay([
      { t: 0, turn: CAR, nod: 0, arms: 1, hop: 0, bow: 0 }, { t: .8 }, { t: 1.05, nod: .28 }, { t: 1.35 }, { t: 1.6, turn: US, nod: -.12 }, { t: 1.85, hop: 0 }, { t: 2.02, hop: .32 },
      { t: 2.2, hop: 0 }, { t: 2.37, hop: .32 }, { t: 2.55, hop: 0, arms: 1, nod: -.12 }, { t: 2.95, arms: 0, bow: .42, nod: .3 }, { t: 3.4 }, { t: 3.75, bow: 0, nod: 0 },
    ]), drops: { after: [1.62, 1.7] }, ends: 4,
  },
  // It shows that this works without hands, too.
  {
    before: makeWay([
      { t: 0, turn: CAR, nod: .05, arms: 1, x: 0, tilt: 0 }, { t: .5 }, { t: .75, turn: US, nod: 0, arms: 1 }, { t: 1, arms: 0 }, { t: 1.55, arms: 0 }, { t: 1.9, arms: 1, nod: -.12 }, { t: 2.4 },
    ]), drops: { before: [.78, .92] }, leans: 2.3, creaks: .7,
    after: makeWay([
      { t: 0, turn: US, nod: -.12, arms: 1, hop: 0, bow: 0 }, { t: .06, hop: .12 }, { t: .2, hop: 0 }, { t: 1.2, turn: US, nod: -.12 }, { t: 1.75, turn: CAR, nod: .15 }, { t: 2.15 },
      { t: 2.6, turn: US, nod: -.05, arms: 1 }, { t: 2.9 }, { t: 3.4, arms: 0, nod: .12 },
    ]), ends: 4.2,
  },
];
// Whoever lets the car drive by itself does not stop here. So the house falls beside the road, around nobody, and the robot looks after the car.
const MISSES = { creaks: .4, startles: true, after: makeWay([{ t: 0, nod: 0, arms: 1, hop: 0, bow: 0 }, { t: 1.1 }, { t: 1.6, arms: 0, nod: .12 }]), drops: { after: [1.15, 1.35] }, ends: 2 };

export const finds = { front: 'Then a house fell down around you' };

export function create(world) {
  const { car, drive, solids, floor, ground, look, play, shake, watch, begin, found, headlights, calm, stage } = world;
  const cos = Math.cos(FALLS), sin = Math.sin(FALLS), AX = [-cos, 0, -sin], UP = new T.Vector3(0, 1, 0);
  /** A point of the stage on the island. u: to the right of whoever looks at the house, up, v: toward the road. */
  const at = (u, up, v) => ({ x: FOOT.x - u * cos + v * sin, y: FOOT.y + up, z: FOOT.z - u * sin - v * cos });
  const list = ({ x, y, z }) => [x, y, z], cross = at(0, 0, MARK), high = at(0, 3, 0), taped = at(ROBOT.u, 3, 0), robotAt = at(ROBOT.u, 1.3, ROBOT.v);

  const set = new T.Object3D(), crew = new T.Object3D();                                // the stage, and on it all that shuffles sideways together
  set.position.set(FOOT.x, FOOT.y, FOOT.z);
  set.rotation.y = Math.PI - FALLS;
  set.add(crew);

  let all = null, wall = null, post = null, guard = null, boards = [], trees = [];
  let phase = 'stands', time = 0, last = 0, clock = 0;                                  // last: the time at the frame before
  let angle = 0, speed = 0;                                                             // of the house, 0: it stands
  let act = ACTS[0], count = 0, away = false, passed = false, cheered = -9;             // cheered: when somebody has touched the robot after the show
  let over = null, back = null, roll = null, fresh = false, pressed = 0;                // roll: how the car comes to the cross. fresh, pressed: see wantsOn
  const still = { turn: 0, nod: 0, arms: 1, hop: 0, bow: 0, x: 0, tilt: 0 }, does = { ...still };            // what the robot and the house do now

  // The house, the car and the camera. The head of the robot, and its arms. The house pulls it forward, it runs sideways, and it takes the rope
  const sway = makeSpring({ period: 1.5, calm: .2 }), duck = makeSpring({ period: .46, calm: .28 }), closer = makeSpring({ period: 3.2, calm: 1 });
  const turn = makeSpring({ period: .4, calm: .8 }), nod = makeSpring({ period: .4, calm: .8 }), arms = makeSpring({ period: .42, calm: .75, at: 1 });
  const drag = makeSpring({ period: .7, calm: .45 }), runs = makeSpring({ period: .85, calm: .16 }), grip = makeSpring({ period: .5, calm: .9 });
  const slats = FLOOR.map(({ from, way }, i) => ({
    side: i ? 1 : -1, bow: makeSpring({ period: .3, calm: .07 }), loose: 0, falls: false, down: 0, from: new T.Vector3(...from), way: new T.Vector3(...way).normalize(),
  }));

  world.bring('toys_front', { stage: 1, lamp: 1, front: 1, back: 1, slat: 2 * PIECES + 1, tape: 2, robot: 1, head: 1, eyes: 1, arm: 4 }).then(got => {
    const [lamp] = got.lamp, [front] = got.front, [robot] = got.robot, [head] = got.head, [eyes] = got.eyes, rope = got.slat.pop();
    const beside = at(LAMP.u, 0, LAMP.v), land = ground.height(beside.x, beside.z);
    set.add(...got.stage, lamp);
    crew.add(front, robot, rope, ...got.slat, ...got.tape, ...got.arm);
    front.add(...got.back);
    robot.add(head);
    head.add(eyes);
    head.position.y = NECK;
    eyes.position.y = EYES;
    lamp.position.set(LAMP.u, land - FOOT.y, LAMP.v);
    lamp.rotation.y = Math.atan2(-LAMP.u, MARK - LAMP.v);
    for (const thing of Object.values(got).flat()) thing.visible = true;
    rope.visible = false;
    all = { front, robot, head, eyes, rope, pieces: got.slat, tapes: got.tape, bones: got.arm };

    // What wheels stand on, and what is in their way
    const box = (u, v, w, d, h, y = FOOT.y) => solids.add({ at: list({ ...at(u, 0, v), y }), ax: AX, w, d, h });
    const deck = (u, v, w, d, up = 0, slope = 0) => floor.add({ at: list(at(u, up, v)), ax: AX, w, d, slope });
    const middle = at(0, 0, .6), low = ground.height(middle.x, middle.z);
    deck(0, (BACK + EDGE) / 2, 7.2, EDGE - BACK);
    deck(0, EDGE + 1.1, 6.4, 2.2, -.235, .205);        // the ramp
    box(0, .6, 7.1, 5.2, FOOT.y - .06 - low, low);     // the meadow is lower than the stage, and nobody shall get below it
    solids.add({ at: list({ ...beside, y: land }), w: .9, d: 0, h: 3 });
    post = box(ROBOT.u, ROBOT.v, 1.1, 0, 1.9);
    wall = box((LAMP.u - HALF) / 2, 0, LAMP.u + HALF, .3, 5);                           // as far as the lamp: a car would get wedged in the gap between them
    guard = box(0, 2.3, 2 * HALF, 4.2, 1.2);           // nobody drives below the house when it falls, nor onto it while it is wound up
    guard.off = true;
    const side = [(HALF + GAP) / 2, (SILL + HEAD) / 2, HALF - GAP, HEAD - SILL];
    boards = [[0, SILL / 2, 2 * HALF, SILL], side, [-side[0], ...side.slice(1)], [0, HEAD + .4, 5, .8], [0, HEAD + 1.05, 1.8, .5]].map(([u, v, w, d]) => deck(u, v, w, d, -90));
    trees = solids.all.filter(({ crown, x, z }) => crown && Math.hypot(x - FOOT.x, z - FOOT.z) < 7);
    pose();
  });

  const go = next => { phase = next; time = last = 0; };
  /** Is it this moment of the phase just now? */
  const strikes = moment => last < moment && time >= moment;
  /** The house lies there and wheels roll over it, or it stands, and they run into it. */
  function lies(yes) {
    wall.off = yes;
    for (const one of boards) floor.move(one, { y: FOOT.y + (yes ? .1 : -90) });
  }

  // ---------- what one sees ----------
  const [hand, from, way, tip, middle, shoulder, elbow, a, b, line] = Array.from({ length: 10 }, () => new T.Vector3());
  /** Lays something that stands upright from one point to another. long: how long its model is. */
  function lay(thing, p, q, long, thick = 1) {
    const far = line.subVectors(q, p).length();
    thing.position.copy(p);
    thing.quaternion.setFromUnitVectors(UP, line.divideScalar(far));
    thing.scale.set(thick, far / long, thick);
  }
  /** A point behind the house, in the directions of the stage. x: to the right, up: along the wall, out: how far behind it. */
  function behindHouse(x, up, out, to) {
    const c = Math.cos(does.tilt), s = Math.sin(does.tilt), h = up * c + x * s + HALF * Math.abs(s);
    return to.set(x * c - up * s, RAISED + h * Math.cos(angle) + out * Math.sin(angle), h * Math.sin(angle) - out * Math.cos(angle));
  }

  /** Puts everything where it is now. */
  function pose() {
    const { front, robot, head, eyes, rope, pieces, tapes, bones } = all, up = arms.value, pulls = grip.value;
    const shiver = slats[0].loose || slats[1].loose ? 0 : (.008 + .05 * Math.abs(angle)) * Math.sin(clock * 44);        // it is heavy
    crew.position.x = does.x;
    front.position.y = RAISED + HALF * Math.abs(Math.sin(does.tilt));
    front.rotation.set(angle + shiver * .3, 0, does.tilt);
    robot.position.set(ROBOT.u + shiver + runs.value, does.hop + .5 * Math.abs(does.tilt), ROBOT.v + drag.value);
    robot.rotation.set(does.bow - .42 * drag.value + shiver, 0, does.tilt * 1.6 - .06 * runs.speed);
    head.rotation.set(nod.value + .3 * drag.value, turn.value, shiver * 1.5);
    const blinks = clock % 3.7 < .12 || phase === 'lies' && clock % 1.9 < .1, wide = 1 + .3 * smooth(.1, .5, angle) * smooth(1.6, 1, phase === 'lies' ? time : 0);
    eyes.scale.set(wide, blinks ? .12 : wide, 1);
    robot.updateMatrix();
    slats.forEach((slat, i) => {
      const { side, bow, loose, down } = slat, elbows = bones.slice(i * 2, i * 2 + 2);
      hand.set(side * mix(.80, .80, up), mix(.62, 2.22, up), mix(.42, .2, up)).lerp(a.set(side * .13, 1.4, mix(.55, 1.1, up)), pulls).applyMatrix4(robot.matrix);
      // It is taped to the house, or it is free in the hand, or it has fallen over
      behindHouse(ROBOT.u + side * WIDE, BEAM, .1, tip);
      way.subVectors(tip, hand).normalize();
      const far = tip.distanceTo(hand);
      if (loose) way.lerp(line.set(side * .36, .87, .30).normalize(), loose).normalize();
      from.copy(hand).addScaledVector(way, -.3);
      if (down) { from.lerp(slat.from, smooth(0, .8, down)); way.lerp(slat.way, down * down).normalize(); }
      tip.copy(from).addScaledVector(way, mix(far + .5, LONG, loose));
      middle.addVectors(from, tip).multiplyScalar(.5).add(line.set(side * .35, .45, -.8).multiplyScalar(bow.value * (1 - .8 * down)));
      const point = (t, to) => to.copy(from).multiplyScalar((1 - t) ** 2).addScaledVector(middle, 2 * t * (1 - t)).addScaledVector(tip, t * t);
      for (let n = 0; n < PIECES; n++) lay(pieces[i * PIECES + n], point(n / PIECES, a), point((n + 1.05) / PIECES, b), 1);
      tapes[i].position.copy(tip);
      tapes[i].quaternion.copy(pieces[i * PIECES + PIECES - 1].quaternion);
      // An arm of two bones, with its elbow outside
      shoulder.set(side * SHOULDER.x, SHOULDER.y, 0).applyMatrix4(robot.matrix);
      const reach = line.subVectors(hand, shoulder).length(), bend = Math.sqrt(Math.max(BONE * BONE - reach * reach / 4, 0));
      line.normalize();
      elbow.set(side, -.35, -.5).addScaledVector(line, -a.set(side, -.35, -.5).dot(line)).setLength(bend).addScaledVector(shoulder, .5).addScaledVector(hand, .5);
      lay(elbows[0], shoulder, elbow, BONE);
      lay(elbows[1], elbow, hand, BONE);
    });
    rope.visible = pulls > .6;
    if (rope.visible) lay(rope, hand, behindHouse(ROBOT.u, BEAM, .05, tip), 1, .35);
  }

  // ---------- the show ----------
  /** The car and the camera are free again, whatever the reason. If the house has not begun to fall, it stays up. */
  function end() {
    back?.();
    over?.();
    if (roll) roll.stays = false;
    back = over = roll = null;
    stage.carModel.shape();
    headlights(null);
    if (!['comes', 'waits', 'leans'].includes(phase)) return;
    go(slats[0].loose ? 'mends' : 'stands');
    sway.push(-.6);
  }

  /** The car rolls onto the cross by itself, like an actor who looks for his mark. */
  function take() {
    over = begin(end);
    if (!over) return;
    const { x: x0, y: y0, z: z0, yaw: yaw0, pitch, roll: tilted } = car, slower = Math.min(7 / Math.max(Math.hypot(car.vx, car.vz), .01), 1), vx = car.vx * slower, vz = car.vz * slower;
    const ahead = Math.PI / 2 - FALLS, turns = wrap((Math.abs(wrap(yaw0 - ahead)) < Math.PI / 2 ? ahead : ahead + Math.PI) - yaw0);          // its side to the house, whichever way it came
    const mine = roll = { long: clamp(.6 + .14 * Math.hypot(x0 - cross.x, z0 - cross.z), .7, 1.2), stays: true };
    let x = x0, z = z0;
    drive.hold((t, dt) => {
      if (!mine.stays) return null;
      const f = clamp(t / mine.long), there = smooth(0, 1, f), swings = f * (1 - f) ** 2 * mine.long, yaw = yaw0 + turns * smooth(0, .94, f), upright = 1 - smooth(0, .5, f);
      const nx = mix(x0, cross.x, there) + swings * vx, nz = mix(z0, cross.z, there) + swings * vz, rolls = -((nx - x) * Math.sin(yaw) + (nz - z) * Math.cos(yaw)) / dt;
      x = nx; z = nz;
      return { x, y: mix(y0, FOOT.y, smooth(0, .7, f)), z, yaw, pitch: pitch * upright, roll: tilted * upright, rolls };
    }, { loose: .4, stands: true, keeps: Infinity, ends: () => { if (roll === mine) end(); } });
    fresh = false;
    pressed = 0;
    act = ACTS[count < ACTS.length ? count : 1 + (count - 1) % (ACTS.length - 1)];
    play('squeak', { at: cross, pitch: .7, volume: .5 });
    const shot = what => () => list(at(...WIDE_SHOT[what].map((v, i) => mix(v, CLOSE_SHOT[what][i], closer.value))));
    closer.set(0);
    back = watch({ at: shot('at'), look: shot('look'), lens: 40, comes: 1.3, goes: 1.1, seconds: 14 });
    go('comes');
  }

  /** Has the visitor pressed a pedal since the car was taken, and means it? Whoever still held one down from before does not. */
  function wantsOn(dt) {
    const { gas, brake } = world.hands, presses = gas > .3 || brake > .3;
    if (!presses) fresh = true;
    pressed = fresh && presses ? pressed + dt : 0;
    return pressed > .25;
  }

  // On a phone held upright the house leaves the picture long before the car is beside it, so there everything has to begin earlier.
  const upright = () => stage.camera.aspect < 1;
  /** Does somebody drive past just now? */
  const passes = () => (world.rides || world.free) && world.here.s > METER - (upright() ? 15 : 3) && world.here.s < METER + 3;
  /** Is this the moment to let it fall for a passenger? Then it comes down where they see it best. */
  const misses = () => world.rides && !calm && Math.abs(world.here.s - METER + (upright() ? 16 : 7.5)) < 1.5;

  /** The house sways, and the robot runs from one slat to the other until it stands again. */
  function wobble(way) {
    sway.push(calm ? way * .3 : way);
    runs.push(calm ? .8 : 7 * Math.sign(way));
    play('creak', { at: high, pitch: .8 });
  }

  function leans() {
    go('leans');
    sway.push(.5);
    play('creak', { at: high, pitch: .7 });
  }

  /** The robot lets go of a slat, and it falls over. */
  function drop(slat) {
    slat.falls = true;
    slat.loose = Math.max(slat.loose, .01);
  }

  function rip() {
    if (slats[0].loose) return;
    for (const slat of slats) { slat.loose = .01; slat.bow.push(calm ? 1 : 6); }
    drag.push(calm ? -.5 : -2.4);
    play('rip', { at: taped });
  }

  /** It is down. Around the car, exactly, is its window. Or the car is not there, see MISSES. */
  function lands() {
    angle = Math.PI / 2;
    speed = calm ? 0 : -.75;
    lies(true);
    play('thud', { at: cross, volume: calm ? .4 : 1 });
    if (over) { count++; found('front'); }
    go('lies');
    if (calm) return;
    if (over) duck.push(-2.6);
    play('gust', { at: cross });
    shake(over ? .8 : .35);
    for (const [u, v] of RIM) {
      const far = Math.hypot(u, v - MARK), to = at(u / far, 0, (v - MARK) / far), x = to.x - FOOT.x, z = to.z - FOOT.z;
      look.burst?.('powder', 14, at(u, .1, v), { wide: .6, out: .8, up: 1.5, vx: 2.6 * x, vz: 2.6 * z, colors: DUST });
      look.burst?.('leaf', 4, at(u, .1, v), { wide: .6, out: 1, up: 3.5, vx: 3 * x, vz: 3 * z });
    }
    for (const tree of trees) {                        // and the wood around it loses its leaves
      const x = tree.x - cross.x, z = tree.z - cross.z, far = Math.hypot(x, z);
      look.shake?.(tree.at, .7, [x / far, z / far]);
      look.shed?.(tree);
    }
  }

  /** One frame of the show. eyesOn: where the robot has to look to see the car. */
  function show(dt, eyesOn) {
    const freed = wantsOn(dt);
    if (freed && phase !== 'falls' && phase !== 'lies') return end();                    // never into the falling wood
    if (phase === 'comes') { if (time > roll.long) go('waits'); }
    else if (phase === 'waits') {
      Object.assign(does, act.before(time));
      act.drops.before?.forEach((moment, i) => { if (strikes(moment)) drop(slats[i]); });
      if (act.steps?.some(strikes)) play('clack', { at: high, pitch: .6, volume: .7 });
      if (time > act.leans) leans();
    } else if (phase === 'leans') {
      if (act.startles) Object.assign(does, time < .75 ? { turn: .1, nod: -.42 } : { turn: CAR, nod: .1 });
      if (time < act.creaks) return;
      go('falls');
      speed = calm ? 0 : Math.max(sway.speed, .15);
      play('creak', { at: high, pitch: .5 });
    } else if (phase === 'falls') {
      if (calm) angle = mix(LEANS, Math.PI / 2, smooth(0, 3, time));                      // like a drawbridge
      else { speed += (angle < RIPS ? HELD : FREE) * Math.sin(angle) * dt; angle += speed * dt; }
      if (angle > RIPS) rip();
      if (angle > Math.PI / 2 - .002) lands();
    } else if (phase === 'lies') {
      Object.assign(does, act === MISSES && { turn: eyesOn }, act.after(time));
      act.drops.after?.forEach((moment, i) => { if (strikes(moment)) drop(slats[i]); });
      if (over && act.blinks) headlights(act.blinks.some(moment => time > moment && time < moment + .13) ? 1 : null);
      if (over && (freed && time > .3 || time > act.ends)) end();
      if (time > act.ends) { cheered = -9; go('rests'); }
    }
  }

  /** The robot winds the house up again, pull by pull, and holds it. */
  function wind() {
    const n = Math.min(time / EACH, PULLS), k = Math.floor(n), pull = smooth(.1, .8, n - k);
    angle = Math.PI / 2 * (1 - (k + pull) / PULLS);
    Object.assign(does, still, { nod: -.15, arms: k < PULLS && n - k < .15 ? 1 : 0, bow: -.3 * Math.sin(Math.PI * (n - k)) });
    if (Math.floor(last / EACH) !== k && k < PULLS) play('ratchet', { at: robotAt, pitch: .9 + k * .05, volume: .7 });
    if (k < PULLS) return;
    lies(false);
    angle = 0;
    sway.set(0);
    sway.push(-.5);
    go('mends');
    play('tape', { at: taped });
  }

  function reset() {
    for (const slat of slats) { slat.loose = slat.down = 0; slat.falls = false; slat.bow.set(0); }
    Object.assign(does, still);
  }

  const answers = {
    house: [{ at: at(0, 2.4, 0), r: 2.6, stays: true, touch() { wobble(.8); } }],
    robot: [{ at: robotAt, r: 1, stays: true, name: 'front robot', touch() { cheered = time; } }],
  };

  return {
    at: cross, r: 30,
    /** The house as long as it stands, and after the show the robot. Whoever touches it claps, so it bows. */
    get things() { return all && phase === 'stands' ? answers.house : phase === 'rests' ? answers.robot : []; },
    tick(dt, near) {
      if (!all) return;
      last = time;
      time += dt;
      clock += dt;
      const x = car.x - FOOT.x, z = car.z - FOOT.z, u = -x * cos - z * sin, v = x * sin - z * cos;
      const eyesOn = clamp(Math.atan2(u - ROBOT.u, v - ROBOT.v), -1.1, 1.1) * smooth(26, 18, near);              // the robot looks after the car
      if (near > AWAY) away = true;
      if (near > 20) passed = false;
      if (phase === 'stands') {
        Object.assign(does, still, { turn: eyesOn });
        if (world.free && away && v > .8 && near < (Math.abs(car.speed) > FAST ? TAKES_FAST : TAKES) && car.size < 1.15) { away = false; take(); }
        else if (!passed && near < 20 && misses()) { passed = true; act = MISSES; leans(); }
        else if (!passed && near < 20 && passes()) { passed = true; wobble(1.4); }
      } else if (phase === 'rests') {
        const bows = smooth(0, .3, time - cheered) * smooth(1.2, .75, time - cheered);
        Object.assign(does, still, { turn: eyesOn * (1 - bows), arms: 0, nod: .1 + .3 * bows, bow: .42 * bows });
        if (near > AWAY) go('winds');
      } else if (phase === 'winds') wind();
      else if (phase === 'mends') {
        for (const slat of slats) { slat.falls = false; slat.down = 1 - smooth(0, .5, time); slat.loose = 1 - smooth(.3, .7, time); }
        if (time > .7) { reset(); go('stands'); }
      } else show(dt, eyesOn);

      if (['stands', 'comes', 'waits', 'leans', 'mends'].includes(phase)) angle = Math.max(sway.step(dt, phase === 'leans' ? LEANS : .02 + .02 * breeze(clock * 1.4)), -.06);
      else if (phase === 'lies' && speed) {            // it bounces once or twice
        speed += 11 * dt;
        angle += speed * dt;
        if (angle > Math.PI / 2) { angle = Math.PI / 2; speed = speed > .25 ? -speed * .35 : 0; }
      }
      guard.off = phase !== 'winds' && (phase !== 'falls' || !!over);
      for (const slat of slats) {
        const was = slat.down;
        if (slat.falls) slat.down = Math.min(was + dt / TOPPLES * (.25 + 2.2 * was), 1);
        if (was < 1 && slat.down === 1) { slat.bow.push(1.5); play('clack', { at: at(slat.from.x + slat.side * 1.5, 0, slat.from.z), pitch: slat.side < 0 ? .7 : .8 }); }
        if (slat.loose && phase !== 'mends') slat.loose = Math.min(slat.loose + dt * 7, 1);
        slat.bow.step(dt, slat.loose ? 0 : .03 + Math.abs(angle) * 1.1);
      }
      drag.step(dt, slats[0].loose ? 0 : Math.sin(angle) * 1.6);
      grip.step(dt, phase === 'winds' ? 1 : 0);
      closer.step(dt, phase === 'lies' && time > .5 ? Math.min(.2 + .5 * stage.camera.aspect, 1) : 0);      // less on a phone held upright, or a part of the car would be outside the picture
      runs.step(dt, 0);
      turn.step(dt, does.turn);
      nod.step(dt, does.nod);
      arms.step(dt, does.arms);
      if (over) { const k = duck.step(dt, 0); stage.carModel.shape(1 - k * .2, 1 + k, 1 - k * .1); }
      pose();
    },
    honk() { if (phase === 'stands') { wobble(.5); nod.push(-6); } },
    bump(solid) { if (all && phase === 'stands' && (solid === wall || solid === post)) wobble(-.7); },
    rest() {
      if (over) end();
      away = passed = false;
      if (!all) return;
      lies(false);
      guard.off = true;
      reset();
      go('stands');
      angle = speed = 0;
      for (const spring of [sway, duck, turn, nod, drag, runs, grip]) spring.set(0);
      arms.set(1);
      pose();
    },
  };
}
