// The old town, where it is quiet. A shop sign swings as you pass, and somebody pulls up the blind to see who is there.
import { awake, breeze, makePassing, makeSpring, makeSwing } from './motion.js';

const LOOKS = 11;                                      // meters between the car and a window
const ROLLED = .07;                                    // what is left of a blind when it is up

export function create({ part, parts, car, play, calm }) {
  const blinds = parts('blind').map(({ object }) => ({ object, comes: makePassing(car, object.position, LOOKS), up: makeSpring({ period: 1.7, calm: .85 }), open: false }));
  const cups = part('cups'), sign = part('sign'), swing = makeSwing({ period: 1.9, calm: .3 }), passes = sign && makePassing(car, sign.object.position, 8);
  let time = 0;
  return {
    leave() { for (const blind of blinds) blind.open = false; },
    touch: {
      blind(name, at) { const blind = blinds.find(({ object }) => object.name === name); blind.open = !blind.open; play('latch', { at }); },
      sign(name, at) { swing.push(1.6); play('creak', { at, pitch: 1.3 }); },
    },
    tick(dt, near) {
      const alive = calm ? 0 : awake(near);
      time += dt;
      for (const blind of blinds) {
        if (blind.comes()) blind.open = true;
        blind.object.scale.y = 1 - (1 - ROLLED) * Math.min(blind.up.step(dt, blind.open ? 1 : 0), 1);
      }
      if (sign) {
        if (passes()) swing.push(.13 * Math.min(Math.abs(car.speed), 8));
        sign.turn('x', swing.step(dt) + alive * .04 * breeze(time));
      }
      if (!calm) cups?.turn('z', time * 1.8);
    },
  };
}
