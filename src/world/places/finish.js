// The finish line of the marathon. The car tears the tape, confetti flies, and flags and medals swing in the wind of its passing.
import { awake, breeze, makeSwing } from './motion.js';

const NEAR = 2.6;                                      // the nose of the car is this far ahead of its middle, plus a little
const FALL = 1.4;                                      // seconds the tape needs to flutter down
const PAPERS = 70;                                     // pieces of confetti from each side

export function create({ part, parts, spot, car, play, look, calm }) {
  const tape = part('tape'), flags = parts('flag'), medals = parts('medal').map(medal => ({ medal, swing: makeSwing({ period: 1 + Math.random() * .4, calm: .5 }) }));
  const from = ['confetti1', 'confetti2'].map(spot).filter(Boolean);
  let time = 0, torn = -1, gust = 0;                   // torn: seconds since the tape broke, or -1

  const cross = () => {
    torn = 0;
    gust = 1;
    for (const { swing } of medals) swing.push(2 + Math.random() * 3);
    for (const at of from) look.burst?.('confetti', PAPERS, at, { out: 1.8, up: 5 });
    play('finish', { at: from[0] });
  };

  return {
    touch: {
      medal(name, at) { medals.find(({ medal }) => medal.object.name === name).swing.push(5); play('ding', { at, pitch: 1.3, volume: .7 }); },
      flag(name, at) { gust = 1; play('cloth', { at }); },
    },
    tick(dt, near) {
      const wind = calm ? 0 : awake(near);
      gust = Math.max(gust - dt * .4, 0);
      time += dt * (1 + gust * 4);
      flags.forEach((flag, i) => flag.turn('z', breeze(time * 1.8, i * 1.9) * (.14 * wind + .3 * gust)));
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
