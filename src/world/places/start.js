// Where the journey begins: a light wind over the shore, a small fire, and boats in the shallows. When the car sets off, a gust runs ahead of it.
import { awake, breeze, isFar, makeSwing, smooth } from './motion.js';

const TURNS = 1.9, GUST = 4;                           // radians per second: the wind cups in a light wind, and how much faster in a gust
const BLOWS = 3.5;                                     // seconds
const WAVE = 6;                                        // meters per second: how fast the horn's wave runs over the water

export function create({ part, parts, spot, car, play, look, calm }) {
  const cups = part('cups'), vane = part('vane'), flames = part('flames'), fire = spot('fire');
  const boats = [...parts('boat'), ...parts('paperboat')]
    .map((boat, i) => ({ ...boat, phase: i * 1.7, wait: 0, swing: makeSwing({ period: 1.5 + .3 * i, calm: .5 }) }));
  let time = 0, turned = 0, gust = 0, stood = true;

  return {
    /** A ring of small waves. Every boat rocks when it gets there. */
    honk() { for (const boat of boats) boat.wait = Math.hypot(car.x - boat.object.position.x, car.z - boat.object.position.z) / WAVE; },
    touch: {
      'boat paperboat'(name, at) { boats.find(({ object }) => object.name === name).swing.push(2.5); play('drip', { at, pitch: .8 }); },
      flames(name, at) { play('crackle', { at }); look.burst?.('spark', 12, fire, { out: 1, up: 3 }); },
    },
    tick(dt, near) {
      const lively = calm ? 0 : awake(near), speed = Math.abs(car.speed);
      if (isFar(near)) time = turned = gust = 0;
      time += dt;
      if (stood && speed > 1.5) { gust = 1; for (const { swing } of boats) swing.push(.25); }
      stood = speed < (stood ? 1.5 : .3);
      gust = Math.max(gust - dt / BLOWS, 0);

      turned += (lively * TURNS + smooth(0, 1, gust) * GUST) * dt;
      cups?.turn('z', turned);
      vane?.turn('z', (lively * .3 + gust * .25) * breeze(time * (1 + gust)));
      flames?.object.scale.set(1, 1 + lively * .16 * breeze(time * 3.1), 1);
      for (const boat of boats) {
        if (boat.wait && (boat.wait = Math.max(boat.wait - dt, 0)) === 0) boat.swing.push(.5);
        boat.move(0, lively * .04 * Math.sin(time * 1.1 + boat.phase), 0);
        boat.turn('x', boat.swing.step(dt) + lively * .05 * breeze(time * .8, boat.phase));
      }
    },
  };
}
