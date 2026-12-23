// The robot arm in the yard of the workshop, as tall as a house. When the car comes, it puts its crate on the stack, so that its claw is free,
// and then it looks at the car. Later it takes the crate back.
//
// Nobody has to say how far its joints turn. We say where the claw should be, and a triangle of two bones and a gap tells the rest.
import * as T from 'three';
import { awake, headingOf, isFar, makeSpring, makeSwing, smooth, within, wrap } from './motion.js';

const DEGREE = Math.PI / 180;
const CRATE = .88, CLEAR = .95;                        // meters: how high a crate is, and how far above the stack the claw comes and goes
const OPEN = 9 * DEGREE, EASY = 4 * DEGREE;            // how far each finger turns to let go of a crate, and when it has nothing to do
const LOOK = { out: 2.5, up: 2.4, tilt: -36 * DEGREE };                       // where it holds its claw to look at the car: meters away from its foot, and above
const MIDDLE = -27.5 * DEGREE, MOST = 107.5 * DEGREE;  // it turns so far to each side of this direction (0 is east), because behind it is the house
const SNAPS = [[0, 4], [.05, -11], [.13, 9], [.24, -11], [.42, -11], [.8, 4]];           // seconds after the horn, and the degrees of the fingers

/** What it does, one after the other: where the claw goes, how many seconds that takes, and how many more it stays there. */
const ROUND = [
  { to: 'above', seconds: 1.9 }, { to: 'stack', seconds: 1.3, stays: .4, then: 'opens' }, { to: 'above', seconds: 1.1 }, { to: 'car', seconds: 1.8, stays: 9 },
  { to: 'above', seconds: 1.9 }, { to: 'stack', seconds: 1.3, stays: .4, then: 'closes' }, { to: 'above', seconds: 1.1 }, { to: 'car', seconds: 1.8, stays: 3 },
  { to: 'home', seconds: 2.2, stays: 3 },
];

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
  const goals = { home: seen(crate.object.position), stack: seen(stack, CRATE, 0), above: seen(stack, CRATE + CLEAR), car: { ...LOOK, side: 0, loose: 1 } };
  const pose = { ...goals.home }, start = { ...goals.home };
  const hand = makeSwing({ period: 1.7, calm: .9 }), side = makeSpring({ period: 1.1, calm: .8, at: pose.side });
  let step = -1, time = 0, idle = 0, pace = 0, holds = true, fingers = 0, asked = 0, snapping = Infinity;

  /** Where the car is, as far as the arm may turn. */
  const watch = () => { goals.car.side = MIDDLE + within(wrap(Math.atan2(foot.z - car.z, car.x - foot.x) - MIDDLE), MOST); };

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

  /** Bends all joints, so that the claw is where `pose` says. */
  function bend() {
    const [one, two] = bones, cos = Math.cos(pose.tilt), sin = Math.sin(pose.tilt);
    const ahead = Math.sqrt(Math.max(pose.out ** 2 - aside ** 2, 0));
    const z = ahead - grip.z * cos - grip.y * sin, y = pose.up - lower.object.position.y - grip.y * cos + grip.z * sin;        // from the shoulder to the wrist
    const gap = Math.min(Math.hypot(y, z), (one.long + two.long) * .999), way = Math.atan2(z, y);
    const first = way - corner(gap, one.long, two.long) - one.bent, both = way + corner(gap, two.long, one.long) - two.bent;
    base.turn('z', wrap(pose.side - Math.atan2(-ahead, aside) - heading + Math.PI));
    lower.turn('x', first - rests[0]);
    upper.turn('x', both - first - rests[1]);
    wrist.turn('x', pose.tilt + pose.loose * hand.angle - both - rests[2]);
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
    fingers = asked = pace = 0;
    snapping = Infinity;
    side.set(goals.home.side);
    Object.assign(pose, goals.home);
    for (const [one, axis] of [[base, 'z'], [lower, 'x'], [upper, 'x'], [wrist, 'x'], [left, 'y'], [right, 'y'], [crate, 'z']]) one.turn(axis, 0);
    crate.move(0, 0, 0);
  }

  return {
    honk() { asked = 5; hand.push(holds ? .7 : .4); },
    /** A finger on it: the hand swings, and the fingers snap as soon as they are free. */
    poke() { asked = 5; hand.push(1.6); },
    tick(dt, near) {
      const wanted = awake(near) > .3;
      if (step < 0) { if (!wanted) return; next(); }
      if (isFar(near)) return reset();
      watch();
      time += dt;
      const { to, seconds, stays = 0, then } = ROUND[step], goal = goals[to], t = smooth(0, seconds, time), before = pose.out;
      for (const key of ['out', 'up', 'tilt', 'loose']) pose[key] = mix(start[key], goal[key], t);
      pose.side = side.step(dt, mix(start.side, goal.side, t));
      if (to === 'car' && !calm) pose.up += t * .07 * Math.sin((idle += dt) * 1.3);                                              // it breathes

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
      if (time > seconds + (wanted ? stays : Math.min(stays, .4)) && !(calm && wanted && to === 'car')) next();
    },
  };
}
