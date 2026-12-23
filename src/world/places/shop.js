// The shop. When the car comes, somebody orders something: the bell rings, the printer prints the label, a parcel goes down the old slide, and the drone
// flies one out. The rollers carry the others into the trailer. The horn is an order, too.
import { makeDrone } from './drone.js';
import { awake, isFar, makePassing, makePath, makeSpring, makeSwing, orders, smooth } from './motion.js';

const COMES = 16;                                      // meters between the car and the bell when the first order comes: from there one sees the counter and the slide
const EVERY = 7.8;                                     // seconds between two orders
const PRINT = .9, LINE = .1875, LINES = 4;             // so many seconds after an order the label is printed, line by line, as it sounds
const SEND = 2, FLY = 3.4;                             // then the parcel goes down the slide, and the drone sets off
const BELT = .62, DROP = .5;                           // meters per second, and how deep the parcels fall into the trailer
const TOUR = [[2.6, 2.7, .6], [6.6, 3, 2], [9.6, 2.7, 5.2], [8.6, 2.8, 8.2], [4.6, 3, 5.4]];                              // over the yard, in meters from the tower

const passes = (moment, before, after) => before < moment && after >= moment;

/** The slide. Two parcels wait on it. They go down one after the other, faster and faster, and end in the heap. land(point) is told when. */
function makeSlide(parcels, top, bottom, land) {
  const rests = parcels.map(({ object }) => object.quaternion.clone()), path = makePath([top, ...parcels.map(({ object }) => object.position.clone()), bottom]);
  const marks = parcels.map(({ object }) => path.find(object.position)), items = parcels.map(({ object }, i) => ({ object, at: marks[i], speed: 0 }));
  let next = items.length - 1;                         // the lowest goes first
  const put = ({ object, at }) => {
    path.at(at, object.position).y -= Math.max(at - path.length, 0);
    object.quaternion.slerpQuaternions(rests[0], rests.at(-1), smooth(marks[0], marks.at(-1), at));
    object.visible = at < path.length + .4;
  };
  return {
    /** speed: meters per second. */
    send(speed = .3) {
      const one = items[next];
      next = (next || items.length) - 1;
      if (one.at > path.length) one.at = 0;
      one.speed = speed;
    },
    step(dt) {
      for (const one of items) {
        if (!one.speed) continue;
        const before = one.at;
        one.speed = Math.min(one.speed + 1.5 * dt, 2.4);
        one.at += one.speed * dt;
        put(one);
        if (passes(path.length, before, one.at)) land(one.object.position);
        if (!one.object.visible) one.speed = 0;
      }
    },
    reset() {
      next = items.length - 1;
      items.forEach((one, i) => put(Object.assign(one, { at: marks[i], speed: 0 })));
    },
  };
}

/** The rollers. They carry parcels out of the yard, and at the end they fall into the trailer. */
function makeRollers(parcels, from, to) {
  const way = to.clone().sub(from), long = way.length(), pace = makeSpring({ period: 1.6, calm: 1 });
  way.divideScalar(long);
  const items = parcels.map(({ object }) => ({ object, rest: object.position.clone().sub(from).dot(way) }));
  let moved = 0;
  return {
    step(dt, runs) {
      moved += BELT * Math.max(pace.step(dt, runs ? 1 : 0), 0) * dt;
      for (const { object, rest } of items) {
        const at = (rest + moved) % (long + DROP), falls = Math.max(at - long, 0) / DROP;
        object.position.copy(from).addScaledVector(way, at).y -= falls * falls * DROP;
        object.scale.setScalar(Math.max(Math.min(smooth(0, .3, at), smooth(1, .6, falls)), .01));
      }
    },
    reset() { moved = 0; this.step(0, false); },
  };
}

export function create({ part, parts, spot, car, play, calm }) {
  const bell = part('bell'), printer = part('printer'), tail = part('cat_tail'), pad = part('drone'), sliders = parts('slider'), riders = parts('rider');
  if (!bell || !printer || !pad || !sliders.length || !riders.length) return {};
  const swing = makeSwing({ period: 1.3, calm: .7 }), jolt = makeSpring({ period: .3, calm: .35 });
  const rollers = makeRollers(riders, spot('belt_start'), spot('belt_end'));
  const slide = makeSlide(sliders, spot('slide_start'), spot('slide_end'), at => play('parcel', { at }));
  const drone = makeDrone({ drone: pad, rotors: parts('rotor'), points: TOUR, seconds: 13, rises: 1.7 });
  const comes = makePassing(car, bell.object.position, COMES);
  let time = 0, order = Infinity, flies = false;       // order: seconds since the last one

  const ask = () => { if (order > FLY) order = 0; };

  /** What happens after an order, step by step. */
  function work(before) {
    if (!before) { orders.count++; swing.push(2.4); play('ding', { at: bell.object.position }); }
    for (let line = 0; line < LINES; line++) if (passes(PRINT + line * LINE, before, order)) jolt.push(.28);
    if (passes(PRINT, before, order)) play('print', { at: printer.object.position });
    if (passes(SEND, before, order)) slide.send();
    if (passes(FLY, before, order) && !calm && drone.rests) { flies = true; play('drone', { at: pad.object.position }); }
  }

  return {
    leave: comes,                                      // so that it notices when the car has left by the map
    honk: ask,
    touch: {
      bell() { if (order > FLY) order = 0; else { swing.push(2.4); play('ding', { at: bell.object.position }); } },
      printer(name, at) { jolt.push(7); if (order > FLY) order = PRINT - .001; else play('print', { at }); },
      slider: () => slide.send(1.6),
      'drone rotor'(name, at) { if (drone.rests && !calm) { flies = true; play('drone', { at }); } },
    },
    tick(dt, near) {
      if (isFar(near)) {
        if (time) for (const one of [slide, rollers, drone]) one.reset();
        time = 0;
        order = Infinity;
        return;
      }
      if (comes()) ask();
      const lively = awake(near), before = order;
      time += dt;
      if (!calm && lively > .5 && order > EVERY && order < Infinity) order = 0;
      else { order += dt; work(before); }
      orders.since = order;
      bell.turn('x', swing.step(dt));
      printer.move(0, jolt.step(dt, 0) * .5, 0);
      printer.turn('z', jolt.value);
      slide.step(dt);
      rollers.step(dt, calm ? order < EVERY : lively > .3);
      if (drone.at > .5) flies = false;                // one round is enough
      drone.step(dt, flies);
      if (!calm) tail?.turn('z', lively * .35 * Math.sin(time * 1.2));
    },
  };
}
