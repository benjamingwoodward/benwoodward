// The summit. The letter boxes greet whoever comes up the road, the lighthouse opens its umbrella, and the hoist brings up a parcel.
import * as T from 'three';
import { awake, breeze, headingOf, makePassing, makeSpring } from './motion.js';

const GREETS = 5.6;                                    // meters between the car and the letter boxes: they come into full view now
const OPEN = 1.35, STAYS = 3.4;                        // how far a letter box opens, in radians, and for how many seconds. Its name is on the door, so it closes again
const VOICES = [1, 1.06, .95];                         // no two boxes sound the same
const SHUT = { wide: .22, tall: 1.9 };                 // the size of the closed umbrella, compared to the open one
const ARRIVED = 19;                                    // meters between the car and the lighthouse when it comes into the picture
const ROPE = 2.35, DOWN = 2.75, UP = 1.55;             // meters: the rope of the hoist at rest, and how far down and up from there the parcel goes
const SPIN = .8;                                       // radians per second: the light
const LOOKS = 12;                                      // from so many meters on the telescope follows the car

const mix = (a, b, t) => a + (b - a) * t;

/** A letter box. Its door falls open, and after a while it closes again. */
function makeBox(door, voice, play) {
  const lid = makeSpring({ period: 1.15, calm: .52 }), at = door.object.position;
  let wait = 0, open = 0;
  return {
    greet(delay) { if (!open && !wait) wait = delay; },
    tick(dt) {
      if (wait && (wait = Math.max(wait - dt, 0)) === 0) { open = STAYS; play('latch', { at, pitch: voice }); }
      open = Math.max(open - dt, 0);
      const was = lid.value, angle = lid.step(dt, open ? OPEN : 0);
      if (was > 0 && angle <= 0 && lid.speed < -.5) play('latch', { at, pitch: voice * .9, volume: .5 });
      door.turn('x', Math.abs(angle));                 // it bounces once when it shuts
    },
  };
}

export function create({ part, car, calm, play, sees, apart }) {
  const umbrella = part('umbrella'), beam = part('beam'), hoist = part('hoist'), rope = part('rope'), flag = part('flag'), scope = part('scope');
  const doors = ['door_linkedin', 'door_x', 'door_github'].map(part);
  if (!umbrella || !doors[1]) return {};
  const boxes = doors.map((door, i) => makeBox(door, VOICES[i], play)), here = doors[1].object.position, comes = makePassing(car, here, GREETS);
  const tower = umbrella.object.position, cloth = makeSpring({ period: 1.3, calm: .5, at: 1 }), winch = makeSpring({ period: 7, calm: 1 });
  const gaze = makeSpring({ period: 1.4, calm: .8 }), looks = scope && headingOf(scope), hangs = new T.Vector3();
  let time = 0, ready = false, wait = 0, aim = 0;      // ready: the umbrella is closed and the parcel is on the ground. aim: where the telescope wants to look

  const greet = () => boxes.forEach((box, i) => box.greet(.01 + i * .24));
  return {
    honk() { if (car.y > here.y - 4) greet(); },
    touch: {
      door_: name => boxes[doors.findIndex(({ object }) => object.name === name)].greet(.01),
      umbrella(name, at) { cloth.push(cloth.value > .5 ? -4.5 : 3); play('cloth', { at }); },
      'hoist rope'(name, at) { winch.push(2.4); play('creak', { at }); },
      scope(name, at) { gaze.push(4); play('servo', { at, pitch: 1.5, volume: .6 }); },
    },
    tick(dt, near) {
      const above = car.y > here.y - 4, arrived = above && Math.hypot(car.x - tower.x, car.z - tower.z) < ARRIVED;           // the road passes below the lighthouse once before it gets up here
      const alive = calm ? 0 : awake(near);
      time += dt;
      if (comes() && above) greet();
      for (const box of boxes) box.tick(dt);

      // On the way up nobody sees the lighthouse, so everything gets ready there. From far away it has to look as it does at rest.
      if (ready && !apart()) { ready = false; cloth.set(1); winch.set(0); }
      if (!ready && !arrived && apart() && !sees(tower, 5)) { ready = true; wait = .5; cloth.set(0); winch.set(-DOWN); }
      if (ready && arrived && (wait -= dt) < 0) { ready = false; play('cloth', { at: tower, pitch: .75 }); }
      const open = cloth.step(dt, ready ? 0 : 1), high = winch.step(dt, ready ? -DOWN : arrived ? UP : 0);
      umbrella.object.scale.set(mix(SHUT.wide, 1, open), mix(SHUT.tall, 1, open), mix(SHUT.wide, 1, open));

      const sway = alive * .05 * breeze(time * 1.3);
      hoist?.turn('x', sway);
      if (rope) {
        rope.turn('x', sway);
        rope.object.scale.y = (ROPE - high) / ROPE;
        hangs.set(0, high, 0).applyQuaternion(hoist.object.quaternion);         // the parcel moves along its rope
        hoist.move(hangs.x, hangs.y, hangs.z);
      }
      if (!calm) beam?.turn('z', time * SPIN);
      flag?.turn('z', alive * .2 * breeze(time, 2));
      if (scope) {
        const { x, z } = scope.object.position, close = above && Math.hypot(car.x - x, car.z - z) < LOOKS, more = (close ? Math.atan2(x - car.x, z - car.z) - looks : 0) - aim;
        aim += Math.atan2(Math.sin(more), Math.cos(more));                      // the short way around
        scope.turn('z', gaze.step(dt, aim));
      }
    },
  };
}
