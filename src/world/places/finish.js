// The finish line of the marathon: the car tears the tape, the flags and medals move in the wind of its passing.
import { makeSwing } from './motion.js';

const NEAR = 2.6;                                      // the nose of the car is this far ahead of its middle, plus a little
const FALL = 1.4;                                      // seconds the tape needs to flutter down

export function create({ part, parts, spot, car, play }) {
  const tape = part('tape'), flags = parts('flag'), medals = parts('medal').map(medal => ({ medal, swing: makeSwing({ period: 1 + Math.random() * .4, calm: .5 }) }));
  let time = 0, torn = -1, gust = 0;                   // torn: seconds since the tape broke, or -1

  const cross = () => {
    torn = 0;
    gust = 1;
    for (const { swing } of medals) swing.push(2 + Math.random() * 3);
    play('finish', { at: spot('confetti1') });
  };

  return {
    tick(dt) {
      time += dt;
      gust = Math.max(gust - dt * .4, 0);
      flags.forEach((flag, i) => flag.turn('z', Math.sin(time * (1.7 + gust * 6) + i * 1.9) * (.12 + gust * .3)));
      for (const { medal, swing } of medals) medal.turn('y', swing.step(dt));
      if (!tape) return;
      if (torn < 0) {
        const { x, z } = tape.object.position;
        if (Math.hypot(car.x - x, car.z - z) < NEAR && Math.abs(car.speed) > .5) cross();
        return;
      }
      torn += dt;
      const t = Math.min(torn / FALL, 1);
      tape.move(-Math.sin(car.yaw) * 2.5 * t, -.95 * t * t, -Math.cos(car.yaw) * 2.5 * t);
      tape.turn('x', t * 2.2);
    },
    /** A new tape for the next lap. */
    leave() { torn = -1; tape?.move(0, 0, 0); tape?.turn('x', 0); },
  };
}
