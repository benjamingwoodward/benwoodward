// The soapbox race in the valley. The little wooden car waits under its striped roof. When the visitor comes down to the island it rolls:
// down the ramp, around the pond and through the finish. Then a rope pulls it back up, and it waits again.
import * as T from 'three';
import { makeSpring, smooth } from './motion.js';

const PUSH = 1.4;                                      // m/s, a friend pushes it off
const FALL = 7.6, SAND = .3, AIR = .013;               // what drives it and what slows it down: the slope and the sand in m/s², the wind per m/s squared
const BRAKE = 5;                                       // m/s², behind the finish
const LEAST = 2.4;                                     // m/s. If it had to stop on the way, the bear pushes with its feet until it is this fast
const PAUSE = 5, ROPE = 3.2;                           // seconds until the rope pulls, and how fast it does, in m/s
const AGAIN = 14;                                      // seconds until the next run if the visitor stays around
const HEARD = 34;                                      // the horn starts it up to this many meters away
const WHEEL = .336;                                    // meters, the radius of a wheel
const SIZE = { w: 1.9, d: 2.5, h: 1 }, ROOM = 2.7;     // meters. ROOM: closer than this to its nose or its back, the visitor stands in the way
const RAMP = 12;                                       // meters until it is on the ground, where a car can meet it

export function create({ place, car, solids, play, calm, part, parts, spot }) {
  const racer = part('racer')?.object, stops = place.spots.filter(({ id }) => id.startsWith('run_')).map(({ p }) => p);
  if (!racer || stops.length < 2) return {};
  const line = new T.CatmullRomCurve3(stops), long = line.getLength(), goal = long - stops.at(-1).distanceTo(spot('goal')), axles = parts('wheels_');
  const at = racer.position, ahead = new T.Vector3(), next = new T.Vector3(), left = new T.Vector3(), up = new T.Vector3(), basis = new T.Matrix4(), tilt = new T.Quaternion(), FORWARD = new T.Vector3(0, 0, 1);
  const lean = makeSpring({ period: .8, calm: .35 }), nod = makeSpring({ period: .6, calm: .4 });
  const body = solids.add({ ...SIZE, at: stops.at(-1).toArray(), place: place.name, off: true });
  let state = 'waits', time = 0, way = 0, speed = 0, begun = false;             // way: meters from where it waits

  /** Puts it on the track. It leans out of the curves, and its nose dips when it brakes. */
  function show(dt, push) {
    line.getPointAt(way / long, at);
    line.getTangentAt(way / long, ahead);
    line.getTangentAt(Math.min(way + 1, long) / long, next);
    const bend = Math.atan2(ahead.z * next.x - ahead.x * next.z, ahead.x * next.x + ahead.z * next.z);          // radians in the next meter, to the left
    left.set(0, 1, 0).cross(ahead).normalize();
    body.off = way < RAMP;
    body.bottom = at.y; body.top = at.y + SIZE.h;
    solids.move(body, at.x, at.z, Math.atan2(-left.z, left.x));
    racer.quaternion.setFromRotationMatrix(basis.makeBasis(left, up.crossVectors(ahead, left), ahead));
    racer.quaternion.multiply(tilt.setFromAxisAngle(FORWARD, lean.step(dt, T.MathUtils.clamp(bend * speed * Math.abs(speed) * .018, -.2, .2))));
    racer.rotateX(nod.step(dt, T.MathUtils.clamp(-push * .02, -.08, .08)));
    at.y += Math.abs(Math.sin(way * 5)) * .02 * Math.min(Math.abs(speed) / 4, 1);                                // the boards are not quite even
    for (const { object, turn } of axles) {
      turn('x', way / WHEEL);
      if (object.name === 'wheels_f') object.quaternion.premultiply(tilt.setFromAxisAngle(T.Object3D.DEFAULT_UP, bend * 1.4));         // the front axle steers as a whole
    }
  }

  /** Does the visitor stand in the way? side: 1 for its nose, -1 for its back. */
  const blocked = side => way > RAMP - 4 && Math.hypot(at.x + ahead.x * side * 2.6 - car.x, at.z + ahead.z * side * 2.6 - car.z) < ROOM;

  const go = () => {
    if (state !== 'waits' || calm) return;
    state = 'rolls'; time = 0; speed = PUSH;
    play('roll', { at, seconds: 11 });
  };
  /** From wherever it is: the visitor has only seen the valley from the air, where nothing moves. */
  const begin = () => {
    begun = true;
    state = 'waits'; way = 0;
    go();
  };

  return {
    /** The visitor flies down to the car. */
    begin,
    enter() { if (begun) go(); },
    honk(distance) { if (distance < HEARD) go(); },
    touch: { 'racer wheels_'(name, at) { if (state === 'waits' && !calm) begin(); else { nod.push(2); play('creak', { at, pitch: 1.3 }); } } },
    tick(dt, near) {
      time += dt;
      if (state === 'waits') {
        if (!begun && Math.abs(car.speed) > .5) begin();
        else if (begun && time > AGAIN && near > .8) go();
        if (state === 'waits') return;
      }
      let push = 0;
      if (state === 'rolls') {
        const stop = blocked(1);
        push = stop ? -BRAKE * 2 : way > goal + .5 ? -BRAKE : Math.max(-ahead.y * FALL - SAND - AIR * speed * speed, speed < LEAST ? 1 : -BRAKE);
        speed = Math.max(speed + push * dt, 0);
        if (way < goal && way + speed * dt >= goal) play('finish', { at });
        if ((speed === 0 && way > goal) || way >= long) { state = 'stands'; speed = time = push = 0; }
      } else if (state === 'stands' && time > PAUSE) { state = 'climbs'; time = 0; }
      else if (state === 'climbs') {
        speed = blocked(-1) ? 0 : -ROPE * smooth(0, 1.5, time) * smooth(-.3, 2.5, way);
        if (way < .02) { state = 'waits'; speed = time = 0; }
      }
      way = Math.min(Math.max(way + speed * dt, 0), long);
      show(dt, speed && push);
    },
  };
}
