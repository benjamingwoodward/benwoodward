// The winter forest. The snowman looks at the car and waves, the wind turns on the roof, and two small suns go through a day in June and a day in December.
import { awake, breeze, headingOf, makePassing, makeRound, makeSpring, smooth } from './motion.js';

const LOOKS = 20, WAVES = 15;                          // meters: the snowman turns his head, and waves
const WAVE = 2.1, STROKES = 3;                         // seconds for a wave, and how often his arm goes up
const DAY = 11, NEAR = 24;                             // seconds for a whole day, and how close the car has to be for that, in meters
/** The two small suns on the dial. All in degrees, 15 for an hour, 0 at noon. at: where they rest. sets: where they go down, after almost ten hours in June and two and a half in December. */
const SUNS = { sun_long: { at: -52, sets: 146 }, sun_short: { at: 14, sets: 37.5 } };
const NECK = 1.15;                                     // radians

const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

export function create({ part, car, calm }) {
  const head = part('snowman_head'), arm = part('snowman_arm'), wind = part('wind'), vane = part('vane'), dial = part('sun_long')?.object.position;
  const suns = Object.entries(SUNS).map(([name, { at, sets }]) => ({ sun: part(name), at, sets })), day = makeRound(DAY);
  const turn = makeSpring({ period: 1.3, calm: .75 }), front = head && headingOf(head), comes = head && makePassing(car, head.object.position, WAVES);
  let time = 0, t = WAVE;                              // t: seconds since he began to wave
  return {
    honk(distance) { if (distance < 12 && t >= WAVE) t = 0; },
    tick(dt, near) {
      const alive = calm ? 0 : awake(near);
      time += dt;
      if (head) {
        const { x, z } = head.object.position, angle = wrap(Math.atan2(x - car.x, z - car.z) - front), away = Math.hypot(car.x - x, car.z - z);
        if (comes()) t = 0;
        t = Math.min(t + dt, WAVE);
        head.turn('z', turn.step(dt, Math.min(Math.max(angle, -NECK), NECK) * smooth(LOOKS + 4, LOOKS, away) * smooth(3.1, 2.4, Math.abs(angle))));
        arm?.turn('y', smooth(0, .3, t) * smooth(WAVE, WAVE - .4, t) * (.42 * Math.sin(t / WAVE * STROKES * 2 * Math.PI) - .3));
      }
      if (dial && !calm) {
        const gone = day.step(dt, Math.hypot(car.x - dial.x, car.z - dial.z) < NEAR) * 360;
        for (const { sun, at, sets } of suns) {
          const angle = Math.abs((at + gone + 180) % 360 - 180), left = smooth(sets + 7, sets, angle);           // left: how much of the sun can still be seen
          sun.turn('y', gone * Math.PI / 180);
          sun.object.visible = left > .02;
          sun.object.scale.setScalar(Math.max(left, .02));
        }
      }
      if (!calm) wind?.turn('z', time * 2.1);
      vane?.turn('z', alive * .35 * breeze(time * .6));
    },
  };
}
