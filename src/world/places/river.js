// The harbor. The boats rock and pull at their ropes when somebody drives by, the rope of the old hoist sways, and the ship answers the horn.
import { awake, breeze, headingOf, makePassing, makeSwing } from './motion.js';

const HEARD = 32;                                      // meters
const ANSWERS = 1.1;                                   // seconds after the horn

export function create({ part, parts, car, calm, play }) {
  const boats = parts('boat').map((boat, i) => {
    const at = boat.object.position.clone(), ship = boat.object.name === 'boat_big', heading = headingOf(boat);
    return { boat, at, ship, phase: i * 1.7, roll: makeSwing({ period: ship ? 3.6 : 2.4, calm: .3 }), comes: makePassing(car, at, 15), x: -Math.sin(heading), z: -Math.cos(heading) };       // x, z: to its side
  });
  const hoist = part('hoist1'), hook = hoist && { comes: makePassing(car, hoist.object.position, 18), swing: makeSwing({ period: 3.2, calm: .15 }) }, big = boats.find(({ ship }) => ship);
  let time = 0, answer = 0;
  return {
    honk() { if (big && !answer && Math.hypot(car.x - big.at.x, car.z - big.at.z) < HEARD) answer = ANSWERS; },
    touch: {
      boat(name, at) {
        const { ship, roll } = boats.find(({ boat }) => boat.object.name === name);
        roll.push(ship ? .36 : .9);
        play(ship ? 'ship' : 'creak', { at, pitch: ship ? 1 : 1.25 });
      },
      hoist1(name, at) { hook.swing.push(.7); play('creak', { at }); },
    },
    tick(dt, near) {
      const alive = calm ? 0 : awake(near), wave = Math.min(Math.abs(car.speed) / 8, 1.3);
      time += dt;
      for (const { boat, at, ship, phase, roll, comes, x, z } of boats) {
        if (comes()) { roll.push((ship ? .13 : .34) * wave); if (wave > .3) play('creak', { at, volume: ship ? 1 : .6, pitch: ship ? 1 : 1.25 }); }
        const angle = roll.step(dt) + alive * .02 * breeze(time * .8, phase), aside = angle * .9;               // the ropes give a little, and pull it back
        boat.turn('x', angle);
        boat.move(x * aside, alive * .03 * breeze(time * .7, phase + 1), z * aside);
      }
      if (hook) {
        if (hook.comes()) hook.swing.push(.16 * wave);
        hoist.turn('x', hook.swing.step(dt) + alive * .03 * breeze(time));
      }
      if (answer && (answer = Math.max(answer - dt, 0)) === 0) play('ship', { at: big.at });
    },
  };
}
