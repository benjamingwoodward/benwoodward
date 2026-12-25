// The summit. The letter boxes greet whoever comes up the road, the lighthouse opens its umbrella, the hoist brings up a parcel, and last of all the number jumps up on the roof of the storefront.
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
const CLIMB = 24;                                      // meters between the car and the storefront on the last climb
const FIRST = .15, NEXT = .34, LATEST = 14;            // seconds until the first letter of the number comes, from each to the next, and until they come even if the camera does not show the summit
const TUNE = [0, 4, 7];                                // semitones: how the letters sound, one after the other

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

/**
 * The number on the roof of the storefront. It can be seen from far away. On the last climb, as soon as nobody sees it, its letters go. And when the camera shows the summit, they jump up one by one.
 * letters: they stand on their origin.
 */
function makeNumber(letters, play) {
  const all = letters.map(({ object }) => ({ object, size: makeSpring({ period: .62, calm: .36, at: 1 }) }));
  let missing = 0, wait = 0;
  return {
    /** All of it stands there. */
    get complete() { return !missing; },
    hide() { missing = all.length; wait = LATEST; for (const { size } of all) size.set(0); },
    show() { if (missing === all.length) wait = Math.min(wait, FIRST); },
    /** Somebody has touched a letter. */
    push(name, at) {
      const i = all.findIndex(({ object }) => object.name === name);
      all[i].size.push(2.2);
      play('note', { at, pitch: 2 ** (TUNE[i] / 12) });
    },
    tick(dt) {
      if (missing && (wait -= dt) < 0) {
        const i = all.length - missing--, at = all[i].object.position;
        wait = NEXT;
        play('thud', { at, pitch: 1.5, volume: .5 });
        play('note', { at, pitch: 2 ** (TUNE[i] / 12) });
      }
      all.forEach(({ object, size }, i) => {
        const large = size.step(dt, i < all.length - missing ? 1 : 0);
        object.visible = large > .02;
        object.scale.setScalar(Math.max(large, .02));
      });
    },
  };
}

export function create({ part, parts, car, calm, play, sees, apart }) {
  const umbrella = part('umbrella'), beam = part('beam'), hoist = part('hoist'), rope = part('rope'), flag = part('flag'), scope = part('scope');
  const doors = ['door_linkedin', 'door_x', 'door_github'].map(part);
  const letters = parts('letter_');
  if (!umbrella || !doors[1] || !letters[1]) return {};
  const boxes = doors.map((door, i) => makeBox(door, VOICES[i], play)), here = doors[1].object.position, comes = makePassing(car, here, GREETS);
  const tower = umbrella.object.position, cloth = makeSpring({ period: 1.3, calm: .5, at: 1 }), winch = makeSpring({ period: 7, calm: 1 });
  const gaze = makeSpring({ period: 1.4, calm: .8 }), looks = scope && headingOf(scope), hangs = new T.Vector3();
  const number = makeNumber(letters, play), roof = letters[1].object.position;
  let time = 0, ready = false, wait = 0, aim = 0;      // ready: the umbrella is closed and the parcel is on the ground. aim: where the telescope wants to look
  let climbed = false;                                 // the number has had its show, until the car has been away

  const greet = () => boxes.forEach((box, i) => box.greet(.01 + i * .24));
  return {
    honk() { if (car.y > here.y - 4) greet(); },
    shown() { number.show(); },
    touch: {
      door_: name => boxes[doors.findIndex(({ object }) => object.name === name)].greet(.01),
      umbrella(name, at) { cloth.push(cloth.value > .5 ? -4.5 : 3); play('cloth', { at }); },
      'hoist rope'(name, at) { winch.push(2.4); play('creak', { at }); },
      scope(name, at) { gaze.push(4); play('servo', { at, pitch: 1.5, volume: .6 }); },
      letter_: (name, at) => number.push(name, at),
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

      const climbs = above && Math.hypot(car.x - roof.x, car.z - roof.z) < CLIMB;
      if (!climbs) climbed = false;
      if (climbs && !climbed && !calm && apart() && !sees(roof, 3)) { climbed = true; number.hide(); }
      if (!number.complete && !apart()) number.show();
      number.tick(dt);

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
