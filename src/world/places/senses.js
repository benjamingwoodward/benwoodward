// What many animals do: look at whoever comes, and flick an ear. And a few words about directions.
// A direction is an angle in radians, as for the car: 0 is north, more is further to the left.
import { makeSpring, smooth } from './motion.js';

export const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));      // the short way around
export const between = (lo, hi) => lo + Math.random() * (hi - lo);
export const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const heading = (from, to) => Math.atan2(from.x - to.x, from.z - to.z);

/** The head follows somebody. far, near: meters at which it begins to, and at which it is fully turned. reach: how far the neck can turn. */
export function makeGaze({ at, pose: { head } }, { far = 18, near = 12, reach = .95 } = {}) {
  const turn = makeSpring({ period: 1.1, calm: .8 });
  return (dt, who, distance, yaw) => {
    const angle = wrap(heading(at, who) - yaw);
    head.y = turn.step(dt, clamp(angle, -reach, reach) * smooth(far, near, distance) * smooth(3, 2.3, Math.abs(angle)));      // nobody looks straight behind
  };
}

/** Now and then an ear flicks. */
export function makeEars({ pose: { ear_l, ear_r } }, calm) {
  let wait = between(1, 5), t = 1, ear = ear_l;
  return dt => {
    if (calm || !ear_l) return;
    if ((wait -= dt) < 0) { wait = between(2, 7); t = 0; ear = Math.random() < .5 ? ear_l : ear_r; }
    if (t < 1) { t = Math.min(t + dt / .26, 1); ear.y = Math.sin(t * Math.PI) * .7; }
  };
}
