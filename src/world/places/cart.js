// The small electric car in the yard of the workshop. It drives laps on its chalk line, keeps an eye on the big car, and parks where it stood.
import * as T from 'three';
import { headingOf, makeJump, makePath, makeRound, makeSpring, pose, smooth, within, wrap } from './motion.js';

const AXLE = .85, WHEEL = .38, STEERS = .5;            // meters from its middle to each axle, the radius of a wheel, and how far the front wheels turn, in radians
const PACE = 1.7;                                      // meters per second
const LINE = { x: 51.5, z: 10.6, long: 2.7, wide: 1.4, turned: .35 };         // the oval on the ground
const LAP = [25, 60, 100, 140, 180, 220, 260, 300, 340, 380, 420, 460, 500, 535];              // its way on the oval, in degrees: once around and a bit
const NECK = 1.3;                                      // radians. Its eye turns so far to each side

const mix = (a, b, t) => a + (b - a) * t;
const turnedBy = ({ object: { quaternion: { y, w } } }) => 2 * Math.atan2(y, w);

/** A point of the oval, seen from above. */
function onLine(degrees) {
  const a = degrees * Math.PI / 180, u = LINE.long * Math.cos(a), v = LINE.wide * Math.sin(a), cos = Math.cos(LINE.turned), sin = Math.sin(LINE.turned);
  return new T.Vector3(LINE.x + u * cos + v * sin, 0, LINE.z + u * sin - v * cos);
}

export function makeCart({ part, parts, car, stage: { ground } }) {
  const cart = part('ecar'), eye = part('eye'), head = part('eye_head'), wheels = parts('ecar_wheel_');
  if (!cart || !eye || !head || wheels.length < 4) return null;
  const { x, y, z } = cart.object.position, home = headingOf(cart), lifted = y - ground.height(x, z), east = -Math.sin(home) * AXLE, south = -Math.cos(home) * AXLE;
  const eyeRests = turnedBy(eye), wheelsRest = turnedBy(wheels[0]), steers = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);

  // Its front axle goes from where it stands to the line, around, and home. The rear axle is pulled along, as in any car.
  const front = new T.Vector3(x + east, 0, z + south), rear = new T.Vector3(x - east, 0, z - south), ahead = new T.Vector3(), parked = rear.clone();
  const path = makePath([front.clone(), ...LAP.map(onLine), rear.clone()], { closed: true }), round = makeRound(path.length / PACE);
  const gaze = makeSpring({ period: 1.2, calm: .6, at: eyeRests }), nod = makeSpring({ period: .8, calm: .4 }), jump = makeJump();
  let rolled = 0, parks = 0, yaw = home;

  /** Drives on: `now` is the share of the round. */
  function drive(now) {
    path.at(now * path.length + .2, ahead);
    path.at(now * path.length, front);
    const pulled = Math.atan2(rear.x - front.x, rear.z - front.z), way = Math.atan2(front.x - ahead.x, front.z - ahead.z);
    rear.set(front.x + Math.sin(pulled) * 2 * AXLE, 0, front.z + Math.cos(pulled) * 2 * AXLE);
    yaw = home + wrap(pulled - home) * (1 - parks * smooth(.88, .99, now));   // it takes care to stand as before
    const sin = Math.sin(yaw), cos = Math.cos(yaw), high = ground.height(front.x, front.z), low = ground.height(front.x + sin * 2 * AXLE, front.z + cos * 2 * AXLE);
    pose(cart, front.x + sin * AXLE, (high + low) / 2 + lifted + jump.up, front.z + cos * AXLE, yaw, Math.atan2(high - low, 2 * AXLE));
    steers.setFromAxisAngle(UP, mix(0, within(wrap(way - yaw), STEERS) - wheelsRest, Math.min(round.pace * 3, 1)));
    for (const { object, turn } of wheels) {
      turn('x', rolled);
      if (object.name.includes('_f')) object.quaternion.premultiply(steers);
    }
  }

  return {
    honk() { nod.push(-2.5); },
    /** A finger on it. */
    startle() { nod.push(-4); jump.go(); },
    /** Moves on by dt seconds. going: whether it drives. watches: whether it looks at the big car. */
    step(dt, going, watches) {
      const dx = car.x - cart.object.position.x, dz = car.z - cart.object.position.z, slow = smooth(3.5, 6, Math.hypot(dx, dz));                  // it gives way
      const now = round.step(dt * slow, going);
      const jumps = jump.up + jump.step(dt);           // before or now
      if (round.pace > 0 || jumps) {
        parks = Math.min(Math.max(parks + (going ? -dt : dt) * 2, 0), 1);
        rolled += round.pace * PACE * dt * slow / WHEEL;
        drive(now);
      }
      eye.turn('z', gaze.step(dt, watches ? within(wrap(Math.atan2(-dx, -dz) - yaw), NECK) : eyeRests) - eyeRests);
      head.turn('x', nod.step(dt, watches ? .06 : 0));
    },
    /** Parked at once. */
    reset() {
      round.reset();
      rolled = parks = 0;
      rear.copy(parked);
      drive(0);
    },
  };
}
