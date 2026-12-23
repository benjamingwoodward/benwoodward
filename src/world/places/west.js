// The west bank, a quiet place by the ice. Only the pennant moves, and it catches the wind of the car.
import { awake, breeze, makePassing, makeSwing } from './motion.js';

export function create({ part, car, calm }) {
  const pennant = part('pennant');
  if (!pennant) return {};
  const swing = makeSwing({ period: 2.3, calm: .4 }), comes = makePassing(car, pennant.object.position, 14);
  let time = 0;
  return {
    tick(dt, near) {
      time += dt;
      if (comes()) swing.push(.12 * Math.min(Math.abs(car.speed), 8));
      pennant.turn('z', swing.step(dt) + (calm ? 0 : awake(near) * .16 * breeze(time)));
    },
  };
}
