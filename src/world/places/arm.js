// The robot arm in the yard of the workshop, as tall as a house. When the car comes, it puts its crate on the stack, so that its claw is free,
// and then it looks at the car. Later it takes the crate back.
//
// Nobody has to say how far its joints turn. We say where the claw should be, and a triangle of two bones and a gap tells the rest.
// ../toys/arm.js borrows it to do something with the car.
import * as T from 'three';
import { awake, headingOf, isFar, makeSpring, makeSwing, smooth, within, wrap } from './motion.js';

const DEGREE = Math.PI / 180;
const CRATE = .88, CLEAR = .95;                        // meters: how high a crate is, and how far above the stack the claw comes and goes
const OPEN = 9 * DEGREE, EASY = 4 * DEGREE;            // how far each finger turns to let go of a crate, and when it has nothing to do
const LOOK = { out: 2.5, up: 2.4, tilt: -36 * DEGREE };                       // where it holds its claw to look at the car: meters away from its foot, and above
const MIDDLE = -27.5 * DEGREE, MOST = 107.5 * DEGREE;  // it turns so far to each side of this direction (0 is east), because behind it is the house
const CLOSE = 20;                                      // meters: a car that stands closer when the visitor comes down to it finds the claw free
const SNAPS = [[0, 4], [.05, -11], [.13, 9], [.24, -11], [.42, -11], [.8, 4]];           // seconds after the horn, and the degrees of the fingers

/** What it does, one after the other: where the claw goes, how many seconds that takes, and how many more it stays there. */
const ROUND = [
  { to: 'above', seconds: 1.9 }, { to: 'stack', seconds: 1.3, stays: .4, then: 'opens' }, { to: 'above', seconds: 1.1 }, { to: 'car', seconds: 1.8, stays: 9 },
  { to: 'above', seconds: 1.9 }, { to: 'stack', seconds: 1.3, stays: .4, then: 'closes' }, { to: 'above', seconds: 1.1 }, { to: 'car', seconds: 1.8, stays: 3 },
  { to: 'home', seconds: 2.2, stays: 3 },
];

const WAITS = ROUND.findIndex(({ to }) => to === 'car');                     // the first step in which it looks at the car

const mix = (a, b, t) => a + (b - a) * t;
/** The angle between the sides a and b of a triangle. */
const corner = (a, b, opposite) => Math.acos((a * a + b * b - opposite * opposite) / (2 * a * b));

export function makeArm({ part, car, play, calm }) {
  const [base, lower, upper, wrist] = ['arm_base', 'arm_lower', 'arm_upper', 'arm_wrist'].map(part);
  const [left, right, crate, below] = ['claw_l', 'claw_r', 'crate1', 'crate2'].map(part);
  if (!base || !crate || !below) return null;

  // How it is built, from the model. The two bones swing in one plane, and the claw always hangs a little to the side of it.
  const foot = base.object.position, heading = headingOf(base);
  const bones = [upper, wrist].map(({ object: { position: { y, z } } }) => ({ long: Math.hypot(y, z), bent: Math.atan2(z, y) }));
  const rests = [lower, upper, wrist].map(({ object: { quaternion: { x, w } } }) => 2 * Math.atan2(x, w));
  const held = new T.Matrix4(), now = new T.Matrix4(), size = new T.Vector3();                                                   // how the claw holds the crate
  wrist.object.updateWorldMatrix(true, false);
  crate.object.updateMatrix();
  held.copy(wrist.object.matrixWorld).invert().multiply(crate.object.matrix);
  const grip = new T.Vector3().setFromMatrixPosition(held), aside = upper.object.position.x + wrist.object.position.x + grip.x;

  /** A point as the arm sees it from its foot. loose: how much the claw may swing there. */
  const seen = ({ x, y, z }, up = 0, loose = 1) => (
    { side: Math.atan2(foot.z - z, x - foot.x), out: Math.hypot(x - foot.x, z - foot.z), up: y - foot.y + up, tilt: 0, loose });
  const { position: stack } = below.object;
  const beside = upper.object.position.x + wrist.object.position.x;                                                                // and how far beside that plane its wrist is
  const goals = { home: seen(crate.object.position), stack: seen(stack, CRATE, 0), above: seen(stack, CRATE + CLEAR), car: { ...LOOK, side: 0, loose: 1 } };
  const pose = { ...goals.home }, start = { ...goals.home };
  const hand = makeSwing({ period: 1.7, calm: .9 }), side = makeSpring({ period: 1.1, calm: .8, at: pose.side });
  const at = new T.Vector3(), plumb = new T.Quaternion(), turned = new T.Quaternion(), still = new T.Quaternion();             // for bring and back
  let step = -1, time = 0, idle = 0, pace = 0, holds = true, fingers = 0, asked = 0, snapping = Infinity, lent = false, expects = 0, untwists = 0;

  /** This direction, but no further than the arm may turn. */
  const inReach = direction => MIDDLE + within(wrap(direction - MIDDLE), MOST);
  /** Where the car is. */
  const watch = () => { goals.car.side = inReach(Math.atan2(foot.z - car.z, car.x - foot.x)); };

  /** The next thing to do, or back to rest after the last one. */
  function next() {
    step = step + 1 < ROUND.length ? step + 1 : -1;
    time = 0;
    Object.assign(start, pose);
    if (step >= 0 && ROUND[step].seconds > 1.7) play('servo', { at: crate.object.position, pitch: .5, volume: .8 });
  }

  /** The horn makes the fingers snap twice, as soon as there is nothing between them. */
  function moveFingers(dt, looks) {
    asked = Math.max(asked - dt, 0);
    if (asked && looks && !holds) { asked = snapping = 0; play('claw', { at: crate.object.position }); }
    snapping += dt;
    const i = SNAPS.findIndex(([seconds]) => seconds > snapping);
    if (i < 0) fingers = mix(holds ? 0 : looks ? EASY : OPEN, fingers, Math.exp(-9 * dt));
    else fingers = mix(SNAPS[i - 1][1], SNAPS[i][1], (snapping - SNAPS[i - 1][0]) / (SNAPS[i][0] - SNAPS[i - 1][0])) * DEGREE;
  }

  /** Bends the two bones, so that the wrist is y meters above the foot and z meters ahead. Returns how far the second one leans forward then. */
  function reach(y, z) {
    const [one, two] = bones, up = y - lower.object.position.y;
    const gap = Math.min(Math.hypot(up, z), (one.long + two.long) * .999), way = Math.atan2(z, up);
    const first = way - corner(gap, one.long, two.long) - one.bent, both = way + corner(gap, two.long, one.long) - two.bent;
    lower.turn('x', first - rests[0]);
    upper.turn('x', both - first - rests[1]);
    return both;
  }
  /** Turns the foot, so that something `ahead` meters before it and `right` meters to its right is in this direction. */
  const face = (direction, ahead, right) => base.turn('z', wrap(direction - Math.atan2(-ahead, right) - heading + Math.PI));

  /** Bends all joints, so that the claw is where `pose` says. */
  function bend() {
    const cos = Math.cos(pose.tilt), sin = Math.sin(pose.tilt), ahead = Math.sqrt(Math.max(pose.out ** 2 - aside ** 2, 0));
    const both = reach(pose.up - grip.y * cos + grip.z * sin, ahead - grip.z * cos - grip.y * sin);
    face(pose.side, ahead, aside);
    wrist.turn('x', pose.tilt + pose.loose * hand.angle - both - rests[2]);
    if (untwists) wrist.object.quaternion.multiply(still.identity().slerp(turned, smooth(0, 1, untwists)));
    left.turn('y', fingers);
    right.turn('y', -fingers);
    if (!holds) return;
    wrist.object.updateWorldMatrix(true, false);
    now.multiplyMatrices(wrist.object.matrixWorld, held).decompose(crate.object.position, crate.object.quaternion, size);
  }

  /** Everything as it was, at once. For when nobody sees it. */
  function reset() {
    step = -1;
    holds = true;
    lent = false;
    fingers = asked = pace = untwists = 0;
    snapping = Infinity;
    side.set(goals.home.side);
    Object.assign(pose, goals.home);
    for (const [one, axis] of [[base, 'z'], [lower, 'x'], [upper, 'x'], [wrist, 'x'], [left, 'y'], [right, 'y'], [crate, 'z']]) one.turn(axis, 0);
    crate.move(0, 0, 0);
  }

  /** Holds its claw there, at once. */
  function put(goal) {
    Object.assign(pose, goal);
    side.set(pose.side);
    bend();
  }

  return {
    /** The visitor flies down to the car. If that stands close by, the crate is on the stack already, so that the claw is free for whatever comes. Nobody has seen how. */
    begin() {
      if (lent || Math.hypot(car.x - foot.x, car.z - foot.z) > CLOSE) return;
      put(goals.stack);
      holds = false;
      watch();
      put(goals.car);
      Object.assign(start, pose);
      step = WAITS;
      time = pace = 0;
    },
    // ---------- for ../toys/arm.js ----------
    foot, grip,
    inReach,
    /** Where its claw is. */
    claw(to) { wrist.object.updateWorldMatrix(true, false); return wrist.object.localToWorld(to.copy(grip).setY(grip.y * .6)); },
    /** The car may be picked up soon: it puts down its crate and waits. Call it as long as this is so. Returns true as soon as the claw is free. */
    expect() {
      expects = .3;
      if (step > 3) { step = holds ? -1 : 2; next(); }
      return !holds && step !== 1;
    },
    /** From now on it does nothing by itself. Returns where its wrist is, how that is turned, and how far the fingers are open. */
    lend() {
      lent = true;
      untwists = 0;
      wrist.object.updateWorldMatrix(true, false);
      return { at: wrist.object.getWorldPosition(new T.Vector3()), turned: wrist.object.getWorldQuaternion(new T.Quaternion()), fingers };
    },
    /** While it is lent: moves the wrist there, as far as it can reach, and turns it like that. */
    bring(goal, turn, open) {
      const x = goal.x - foot.x, z = goal.z - foot.z, ahead = Math.sqrt(Math.max(x * x + z * z - beside ** 2, .04));
      reach(goal.y - foot.y, ahead);
      face(Math.atan2(-z, x), ahead, beside);
      wrist.object.quaternion.copy(upper.object.getWorldQuaternion(plumb).invert()).multiply(turn);
      fingers = open;
      left.turn('y', fingers);
      right.turn('y', -fingers);
      at.copy(goal);
    },
    /** It goes on with its own work, from where it is. */
    back() {
      if (!lent) return;
      lent = false;
      Object.assign(pose, seen(new T.Vector3().copy(grip).applyQuaternion(base.object.getWorldQuaternion(plumb)).add(at)));
      side.set(pose.side);
      turned.copy(wrist.object.quaternion);
      untwists = 0;
      bend();
      turned.premultiply(plumb.copy(wrist.object.quaternion).invert());          // how much further than usual its hand is turned
      untwists = 1;
      bend();
      step = 2;
      next();
    },
    honk() { asked = 5; hand.push(holds ? .7 : .4); },
    /** A finger on it: the hand swings, and the fingers snap as soon as they are free. */
    poke() { asked = 5; hand.push(1.6); },
    tick(dt, near) {
      const wanted = awake(near) > .3;
      if (lent) return;
      if (step < 0) { if (!wanted) return; next(); }
      if (isFar(near)) return reset();
      watch();
      time += dt;
      const { to, seconds, stays = 0, then } = ROUND[step], goal = goals[to], t = smooth(0, seconds, time), before = pose.out;
      for (const key of ['out', 'up', 'tilt', 'loose']) pose[key] = mix(start[key], goal[key], t);
      pose.side = side.step(dt, mix(start.side, goal.side, t));
      if (to === 'car' && !calm) {
        pose.up += t * .07 * Math.sin((idle += dt) * 1.3);                                                                        // it breathes
        if (expects && idle % 3.4 < 1.7) pose.tilt -= t * .34 * Math.max(Math.sin(idle % 3.4 * Math.PI / .85), 0) ** .7;           // and it beckons: come closer
      }

      // What hangs in the claw lags behind when the arm sets off, and swings on when it stops.
      const speed = (pose.out - before) / dt;
      hand.push((speed - pace) * .16);
      hand.step(dt);
      pace = speed;

      if (then && holds === (then === 'opens') && time > seconds) {
        holds = !holds;
        play('parcel', { at: crate.object.position, pitch: .7, volume: holds ? .5 : .9 });
      }
      moveFingers(dt, to === 'car' && time > .4);
      bend();
      expects = Math.max(expects - dt, 0);
      untwists = Math.max(untwists - dt / .9, 0);
      if (time > seconds + (wanted ? stays : Math.min(stays, .4)) && !(calm && wanted && to === 'car') && !(expects && !holds && to === 'car')) next();
    },
  };
}
