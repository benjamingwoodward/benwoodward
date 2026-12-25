// The workshop. The robot arm (arm.js), the small electric car (cart.js) and the hens (hen.js) see to themselves. Here is the rest: the seismometer
// shows how the car shakes the ground, the cat turns its head, and the red and white plane flies its circle over the roof.
import { makeArm } from './arm.js';
import { makeCart } from './cart.js';
import { makeHen } from './hen.js';
import { awake, breeze, headingOf, isFar, makeCircle, makeSpring, smooth, tremor, within, wrap } from './motion.js';

const NEEDLE = 19 * Math.PI / 180;                     // how far the needle can go to each side
const FELT = [8, 38];                                  // meters between the car and the seismometer: full strength up to here, nothing from there on
const PAPER = 1.2;                                     // radians per second: the drums that pull the paper
const COIL = .47;                                      // meters, the length of the spring at rest
const SWING = .19;                                     // meters that the weight moves when the needle is all the way out, like the end of its lever
const LOOKS = 24, NECK = 1.2;                          // the cat: from so many meters on it watches the car, and so far it turns its head

/** The seismometer. It feels the car driving, landing after a jump, and honking. */
function makeSeismometer({ part, car, calm }) {
  const needle = part('needle'), mass = part('mass'), coil = part('spring'), drums = [part('drum'), part('drum2')];
  if (!needle || !mass || !coil) return null;
  const { x, z } = needle.object.position;
  let time = 0, force = 0, pulled = 0;
  return {
    honk() { force = Math.max(force, .8); },
    step(dt, lively) {
      const feels = smooth(FELT[1], FELT[0], Math.hypot(car.x - x, car.z - z)) * Math.max(car.air ? 0 : Math.min(Math.abs(car.speed) / 10, 1) * .5, car.bump ?? 0);
      force = Math.max(feels, force + (feels - force) * (1 - Math.exp(-1.7 * dt)));
      time += dt;
      tremor.now = force * (.65 * Math.sin(time * 10) + .35 * Math.sin(time * 17));
      needle.turn('y', tremor.now * NEEDLE);
      mass.move(0, -tremor.now * SWING, 0);
      coil.object.scale.y = 1 + tremor.now * SWING / COIL;
      if (!calm || force > .05) pulled -= PAPER * lively * dt;
      for (const drum of drums) drum?.turn('z', pulled);
    },
    reset() {
      time = force = pulled = 0;
      this.step(0, 0);
    },
  };
}

export function create(ctx) {
  const { part, car, play, calm, stage: { ground } } = ctx, arm = makeArm(ctx), cart = makeCart(ctx), seismometer = makeSeismometer(ctx);
  const hens = ['hen1', 'hen2'].filter(part).map(name => makeHen({ hen: part(name), head: part(`${name}_head`), car, ground, play, calm }));
  const cat = part('cat_head'), tail = part('cat_tail'), faces = cat && headingOf(cat), looks = makeSpring({ period: 1.5, calm: .8 });
  const fan = part('fan'), sock = part('sock'), prop = part('prop'), plane = part('plane');
  const circle = plane && makeCircle(plane, { wide: 8, seconds: 11, side: 1, lean: .06, lift: .7 });
  let time = 0;

  return {
    arm,                                               // for ../toys/arm.js
    begin() { arm?.begin(); },
    honk(distance) {
      for (const one of [arm, cart, seismometer]) one?.honk();
      if (distance < 14) for (const hen of hens) hen.flee();
    },
    touch: {
      'arm_ claw_ crate1': (name, at) => { arm.poke(); play('servo', { at, volume: .8 }); },
      'ecar eye': (name, at) => { cart.startle(); play('chirp', { at, pitch: .8 }); },
      'needle mass spring drum': (name, at) => { seismometer.honk(); play('latch', { at, pitch: .7 }); },
      hen: name => hens[name[3] - 1].flee(),
      cat: () => looks.push(5),
    },
    tick(dt, near) {
      arm?.tick(dt, near);
      if (isFar(near)) {
        if (time) for (const one of [cart, seismometer, circle, ...hens]) one?.reset();
        time = 0;
        return;
      }
      const lively = awake(near);
      time += dt;
      cart?.step(dt, !calm && lively > .4, lively > .2);
      seismometer?.step(dt, lively);
      hens.forEach(hen => hen.step(dt));
      if (cat) {
        const dx = car.x - cat.object.position.x, dz = car.z - cat.object.position.z, sees = Math.hypot(dx, dz) < LOOKS;
        cat.turn('z', looks.step(dt, sees ? within(wrap(Math.atan2(-dx, -dz) - faces), NECK) : 0));
      }
      if (calm) return;
      tail?.turn('z', lively * .3 * Math.sin(time * 1.1));
      fan?.turn('x', time * 4 * lively);
      sock?.turn('z', lively * .25 * breeze(time));
      circle?.step(dt, lively > .3);
      prop?.turn('y', time * 14);
    },
  };
}
