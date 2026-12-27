// The first thing that a stranger ever ordered: a white parcel with an orange band. On the market it comes down the slide and into the trunk of the car, see places/market.js. From then on
// it rides along where nobody sees it, and is heard when the road throws the car about, until the robot in the city takes it out, see places/city.js.
//
// There is no room behind the tailgate, so the inside of the trunk is a picture, see art/places/trunk.py. What lies in there is a picture too, and a little smaller, as if it were further away.
import * as T from 'three';
import { makeMemory } from './memory.js';
import { makeSpring } from './places/motion.js';

const TRUNK = { floor: .86, back: 2.12, size: .68 }, MOUTH = [0, .9, 2.35];              // meters from the middle of the car on the ground: x to the right, y up, z to the back
const WIDE = 1.15;                                     // how far the tailgate may swing, where 1 is open
const HEARD = 2.5, LOUD = 9;                           // m/s: when the car comes down so fast, one hears the parcel in there, and from here on as loud as it gets

/**
 * stage, look: see island.js. copies: see toys/copies.js. car, drive: see drive.js. chase: see chase.js. play: see island.js. calm: the visitor prefers less motion.
 * passed: the car stands behind the market already, so what the browser remembers still counts.
 */
export function makeParcel({ stage, look, copies, car, drive, chase, play, calm, passed }) {
  const { carModel: { group, gate } } = stage, memory = makeMemory('island-parcel');
  const door = makeSpring({ period: .5, calm: .55 }), soft = makeSpring({ period: .34, calm: .2, at: 1 });
  let state = passed && memory.recall() || 'none', box = null, den = null, open = false, shut = true;
  const is = what => { state = what; memory.remember(what); };

  copies.bring('trunk', { parcel: 1, den: 1 }, false).then(({ parcel: [one], den: [inside] }) => {
    box = one; den = inside;
    box.position.set(0, TRUNK.floor, TRUNK.back);
    group.add(den, box);
  }).catch(error => console.warn('The trunk stays empty:', error));

  drive.on('land', speed => {
    if (state === 'rides' && speed > HEARD) play('parcel', { at: car, pitch: .7, volume: .25 + .45 * Math.min(1, (speed - HEARD) / (LOUD - HEARD)) });
  });

  return {
    /** 'none': it has never come into this car. 'rides': it is in the trunk. 'delivered': somebody has taken it out. */
    get state() { return state; },
    /** Where it comes into the trunk, as a point on the island. */
    get mouth() { return drive.point(MOUTH); },
    /** How large it is in there. */
    size: TRUNK.size,
    /** Opens the trunk. */
    open() {
      if (open || calm || !den) return;
      open = true; shut = false;
      play('latch', { at: car });
    },
    /** It has come in. seen: it has flown in there, and the car feels it. */
    land(seen) {
      is('rides');
      play('thud', { at: car, pitch: 1.1, volume: seen ? 1 : .6 });
      play('parcel', { at: car, pitch: .8 });
      if (!seen || calm) return;
      soft.set(.6); soft.push(-5);
      drive.push({ y: -1.4, pitch: .5 });
      chase.shake(.2);
      look.burst?.('dust', 3, drive.point([0, .9, 2.3]), { wide: .5, out: 1.2, up: .8 });
    },
    /** Somebody takes it out: it has arrived. */
    give() {
      is('delivered');
      play('rustle', { at: car, volume: .7 });
      if (!calm) drive.push({ y: 1.2, pitch: -.35 });                      // the car is lighter now
    },
    /** Closes the trunk. */
    close() { open = false; },
    /** It has never happened: the map has put the car before the market. */
    forget() { is('none'); open = false; },
    /** Call once per frame, after the car has moved. */
    update(dt) {
      if (shut) return;
      const wide = door.step(dt, open ? 1 : 0), y = soft.step(dt, 1);
      if (!open && wide < 0) {
        shut = true;
        door.set(0); gate(0);
        den.visible = box.visible = false;
        play('thud', { at: car, volume: .6, pitch: 1.4 });
        play('clack', { at: car, pitch: .8 });
        return;
      }
      gate(Math.min(wide, WIDE));
      den.visible = wide > .03;
      box.visible = den.visible && state === 'rides';
      box.scale.set(TRUNK.size * (1.5 - y / 2), TRUNK.size * y, 1);
    },
  };
}
