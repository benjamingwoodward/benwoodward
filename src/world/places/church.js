// The church on the hill. Its bell rings when somebody arrives, and answers the horn.
import { makeSwing } from './motion.js';

const STRIKE = .30;                                    // the clapper hits the bell when it hangs this far to one side, in radians

export function create({ part, spot, play }) {
  const bell = part('bell'), swing = makeSwing({ period: 1.7, calm: .13 });
  if (!bell) return {};
  let side = 0;                                        // where the clapper hit last
  return {
    enter() { swing.push(1.9); },
    honk(distance) { if (distance < 30 && Math.abs(swing.speed) < 1) swing.push(1.6); },
    touch: { bell() { if (Math.abs(swing.speed) < 1.5) swing.push(2.2); } },
    tick(dt) {
      const angle = swing.step(dt);
      bell.turn('x', angle);
      if (Math.abs(angle) > STRIKE && Math.sign(angle) !== side) { side = Math.sign(angle); play('bell', { at: spot('bell') }); }
      if (Math.abs(angle) < .02 && Math.abs(swing.speed) < .1) side = 0;
    },
  };
}
