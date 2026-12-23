// A small drone with four rotors. It winds up, rises, flies its round, and sets down again exactly where it stood.
import * as T from 'three';
import { headingOf, makePath, makeRound, pose, smooth, wrap } from './motion.js';

const WHIRL = 26;                                      // radians per second

/**
 * points: where it flies, in meters from where it stands: [east, up, south]. It leaves its round and joins it again `rises` meters above that.
 * seconds: for one round.
 */
export function makeDrone({ drone, rotors, points, seconds, rises }) {
  const { x, y, z } = drone.object.position, home = headingOf(drone), here = new T.Vector3(), ahead = new T.Vector3();
  const around = [[0, rises, 0], ...points].map(([east, up, south]) => new T.Vector3(x + east, y + up, z + south)), path = makePath(around, { closed: true });
  const round = makeRound(seconds);
  let time = 0, spin = 0, whirls = 0, lifted = 0, yaw = home, bend = 0;

  return {
    /** Which part of its round it has flown, 0 at home. */
    get at() { return round.at; },
    get rests() { return !whirls; },
    /** Moves on by dt seconds. going: should it fly? If not, it comes home. */
    step(dt, going) {
      const away = going || round.at > 0;
      if (!away && !whirls) return;
      time += dt;
      lifted = Math.min(Math.max(lifted + (away && whirls === 1 ? dt : -dt) / 1.6, 0), 1);
      whirls = Math.min(Math.max(whirls + (away || lifted ? dt : -dt) / .9, 0), 1);
      spin += WHIRL * whirls * dt;
      rotors.forEach((rotor, i) => rotor.turn('z', i % 2 ? spin : -spin));

      const meters = round.step(dt, going && lifted === 1) * path.length, up = smooth(0, 1, lifted), { pace } = round;
      ahead.subVectors(path.at(meters + .3, ahead), path.at(meters - .3, here));
      path.at(meters, here);
      const turned = wrap((pace > .2 ? Math.atan2(-ahead.x, -ahead.z) : home) - yaw) * (1 - Math.exp(-2.6 * dt));
      yaw += turned;
      bend += (turned / dt - bend) * (1 - Math.exp(-4 * dt));
      const sways = .04 * up * Math.sin(time * 1.9), rolls = .03 * up * Math.sin(time * 1.3);
      pose(drone, here.x, here.y - rises * (1 - up) + sways, here.z, yaw, -.14 * pace, rolls - .16 * bend * pace);              // nose down, and into the bend
    },
    /** Back on the ground at once. */
    reset() {
      round.reset();
      whirls = lifted = bend = 0;
      yaw = home;
      pose(drone, x, y, z, home);
    },
  };
}
