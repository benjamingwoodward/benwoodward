// The first chapter: what a child builds. The desk lamp watches the car (lamp.js), the machine crackles, somebody welds, and paper planes glide around.
import { makeLamp } from './lamp.js';
import { awake, isFar, makeCircle, makeSpring, smooth } from './motion.js';

const CLIMB = .55;                                     // seconds until the current jumps from one pair of rings to the next
const HEARD = 15;                                      // meters: from here on the machine crackles
const WELD = { every: 5.5, works: 1.9, nod: .24 };     // seconds, seconds, and how far the mask is folded down, in radians
const FLIGHTS = [{ wide: 3, seconds: 11, side: 1 }, { wide: 5, seconds: 15, side: -1 }, { wide: 5.5, seconds: 17, side: 1 }];

export function create(ctx) {
  const { part, parts, spot, car, play, look, calm } = ctx, lamp = makeLamp(ctx), arcs = parts('arc'), globe = part('globe'), mask = part('mask');
  const current = spot('arc'), seam = spot('sparks');  // where the crackling and the welding is
  const planes = parts('plane').map((plane, i) => makeCircle(plane, { ...FLIGHTS[i % FLIGHTS.length], lean: .4, lift: .5 }));
  const nod = makeSpring({ period: .9, calm: .8 });
  let time = 0, climbed = 0, excited = 0, quiet = 0, flown = 0, spin = 0, turned = 0;                  // the last two: how fast the globe turns, and how far it has

  /** One spark after the other climbs from ring to ring and grows thin while the next one appears. From afar all of them are there. */
  function crackle(dt, lively) {
    excited = Math.max(excited - dt / 1.5, 0);
    if (!calm || excited) climbed += dt / CLIMB * (1 + 1.5 * excited);
    arcs.forEach((arc, i) => {
      const turns = (climbed - i) / arcs.length + .5, apart = Math.abs(turns - Math.floor(turns) - .5) * arcs.length;                // steps until its turn
      const size = 1 - lively + lively * smooth(.95, .35, apart);
      arc.object.visible = size > .02;
      arc.object.scale.setScalar(Math.max(size, .02));
      arc.turn('z', lively && Math.floor(turns) % 2 ? Math.PI : 0);
    });
    quiet -= dt;
    if (quiet > 0 || Math.hypot(car.x - current.x, car.z - current.z) > HEARD) return;
    quiet = 2 + Math.random() * 3;
    play('crackle', { at: current, volume: .7 });
  }

  /** Somebody folds the mask down, lets the sparks fly, and has a look at the seam. */
  function weld(dt, lively) {
    const works = lively > .3 && time % WELD.every < WELD.works;
    mask.turn('x', nod.step(dt, works ? WELD.nod : 0));
    flown = works && nod.value > WELD.nod * .8 ? flown + dt * 30 : 0;
    if (flown < 4) return;
    flown = 0;
    look.burst?.('spark', 4, seam, { out: 1.6, up: 2 });
  }

  const sparkle = () => { excited = 1; quiet = 1.5; play('crackle', { at: current }); look.burst?.('spark', 14, current, { out: 2, up: 1.5 }); };

  return {
    touch: {
      lamp_(name, at) { lamp.honk(2.4); play('servo', { at, pitch: 1.4, volume: .6 }); },
      arc: sparkle,
      globe(name, at) { spin = 9; play('cloth', { at, pitch: 1.3, volume: .5 }); },
      mask() { play('crackle', { at: seam }); look.burst?.('spark', 16, seam, { out: 1.8, up: 2.4 }); },
    },
    honk() {
      lamp?.honk();
      if (current) sparkle();
    },
    tick(dt, near) {
      const lively = awake(near), far = isFar(near);
      if (far && time) for (const plane of planes) plane.reset();
      time = far ? 0 : time + dt;
      lamp?.tick(dt, near);
      if (arcs.length && current) crackle(dt, lively);
      if (calm) return;
      if (mask && seam) weld(dt, lively);
      spin *= Math.exp(-.8 * dt);
      globe?.turn('z', turned += (spin + 2 * Math.PI / 40) * dt);
      if (!far) for (const plane of planes) plane.step(dt, lively > .5);
    },
  };
}
