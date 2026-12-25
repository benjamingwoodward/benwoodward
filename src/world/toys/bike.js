// After the marathon comes the Ironman, and that has 112 miles on the bike. So an old red bicycle leans beside the finish, and when the car drives on, it sets off as well, with nobody on it:
// always a few meters ahead, all the way up. It waits where the car stops, answers the horn with its bell, and goes on where the road isn't built yet.
import * as T from 'three';
import { makeJump, makePath, makeSpring, smooth, wrap } from '../places/motion.js';
import { readRoad } from './ahead.js';
import { clamp, mix } from './moves.js';

const LEANS = { s: 351.2, side: -1.75, tip: .17 };     // where it waits for the car: the road meter, how far to the right of the middle (here to the left), and how far it leans over
const CALLS = [345.5, 363];                            // road meters between which the car lets it start
const ENDS = 456, BESIDE = -1.1;                       // the road meter where it stops, right in front of the barrier, and how far to the right of the middle
const TALLER = 1.3;                                    // larger than a real one, or nobody would see it from behind the car
const WHEEL = .35, BASE = 1.06, TILT = 15.7 * Math.PI / 180;                 // meters: the radius of a wheel, and from axle to axle; how far its fork leans back. See art/places/toys_bike.py
const LEAD = 5, FASTER = .25;                          // meters in front of the middle of the car, where it likes to ride, and so much more for each m/s of the car
const FASTEST = 13.5, STARTS = 4.6, BRAKES = 7;        // m/s and m/s²
const EDGE = 1.7;                                      // meters: how far to the side it rides, over there where the car is not
const BORED = 3.2, AGAIN = 9;                          // seconds that the car stands until it rings, and until it does so again
const CLOSE = 26;                                      // meters: from further away it is not worth ringing
const TOLD = 424;                                      // the road meter where its line is told: on the last climb nothing else goes on
const SUMMIT = 436;                                    // from this road meter on the car is up there, and whatever happens to the visit, the bike goes on
const NEAR = [290, 24];                                // the road meter from which on it is drawn while it leans there, and so many meters from the car in any case: before that there are trees in between
const LOOKS = 1.5, OUT = 6;                            // seconds that it stands at the barrier, and how fast it rides on from there, in m/s
const HURRIES = 70, SPURT = 45;                        // m/s and m/s²: how fast it is gone when somebody else wants to draw there, see covered.js
const SEEN = 300, GROWS = .014;                        // meters: so far out it still is a red dot on a white line, because it gets larger with every meter
const GRAVITY = 13;                                    // m/s², as for the car

export function create(world) {
  const { car, road, ground, play, found, calm } = world;
  const lean = makeSpring({ period: .9, calm: .55 }), steer = makeSpring({ period: .55, calm: .5 }), nose = makeSpring({ period: .7, calm: .42 }), across = makeSpring({ period: 2.4, calm: .9, at: LEANS.side }), jump = makeJump(), whips = makeSpring({ period: .42, calm: .16 }), sways = makeSpring({ period: .5, calm: .18 });
  const spot = {}, last = { side: 0 };
  let parts = null, loading = false, phase = 'leans', time = 0, clock = 0, s = LEANS.s, v = 0, rolled = 0, turned = 0, idle = 0, rings = 0, wheelie = 0, told = false, stood = 0, hand = -1, way = null;

  const go = next => { phase = next; time = 0; };
  const at = (meters, side) => { const { x, z } = road.at(meters, side); return { x, z }; };
  const home = at(LEANS.s, LEANS.side);

  function load() {
    if (loading) return;
    loading = true;
    world.bring('toys_bike', { bike: 1, fork: 1, wheel: 2, crank: 1, flag: 1 }).then(({ bike: [bike], fork: [fork], wheel: [front, rear], crank: [crank], flag: [flag] }) => {
      bike.add(fork, rear, crank, flag);
      fork.add(front);
      fork.position.set(0, .75, -.375);
      front.position.set(0, -(.75 - WHEEL) * Math.cos(TILT) - (BASE / 2 - .375) * Math.sin(TILT), -(BASE / 2 - .375) * Math.cos(TILT) + (.75 - WHEEL) * Math.sin(TILT));
      rear.position.set(0, WHEEL, BASE / 2);
      crank.position.set(0, .31, .05);
      flag.position.set(-.09, .80, .80);
      bike.rotation.order = 'YXZ';
      bike.scale.setScalar(TALLER);
      for (const one of [bike, fork, front, rear, crank, flag]) one.visible = true;
      parts = { bike, fork, front, rear, crank, flag };
      place(0);
    });
  }

  /** From how far away it is drawn, in meters. Nothing: as everything else. */
  function seen(far) {
    for (const one of Object.values(parts)) one.far = far;
  }

  /** It rings. Twice if it means it. */
  function ring(times = 1) {
    if (!parts) return;
    const { position } = parts.bike;
    for (let i = 0; i < times; i++) world.later(i * .24, () => play('bicycle', { at: position, pitch: 1 + i * .02 }));
    if (!calm) { steer.push(times * 2.2); sways.push(times * 1.6); }
  }

  /** Where it stands on the ground, and how it leans. */
  function place(dt) {
    const { bike } = parts, side = across.value, here = road.at(s, side), ahead = road.at(s + .6, side), slip = dt > 0 ? (side - last.side) / dt : 0;
    last.side = side;
    const yaw = here.yaw - Math.atan2(slip, Math.max(Math.abs(v), 1.5)), dx = -Math.sin(yaw) * BASE / 2, dz = -Math.cos(yaw) * BASE / 2, high = ground.height(here.x + dx, here.z + dz), low = ground.height(here.x - dx, here.z - dz);
    const bend = wrap(ahead.yaw - here.yaw) / .6, up = nose.value + jump.up * .22;
    // the tires stay on the ground when it leans, and the rear one also when it lifts its nose
    bike.position.set(here.x, (high + low) / 2 + jump.up + Math.max(Math.sin(up), 0) * BASE / 2 * TALLER, here.z);
    bike.rotation.set(Math.atan2(high - low, BASE) + up, yaw, lean.value);
    wheels(dt, bend);
  }

  /** What turns on it, and what sways. bend: of the road, in radians per meter. */
  function wheels(dt, bend) {
    const { fork, front, rear, crank, flag } = parts;
    fork.rotation.set(TILT, clamp(steer.value + bend * BASE, -1, 1), 0, 'XYZ');
    front.rotation.x = -rolled / WHEEL;
    rear.rotation.x = -rolled / WHEEL;
    crank.rotation.x = -turned;
    if (dt > 0) flag.rotation.set(whips.step(dt, clamp(v * .035, 0, .4)) , 0, sways.step(dt, -lean.value * .8), 'YXZ');
  }

  /** It rides so that the car can always see it: ahead, and on the other side of the road. */
  function rides(dt) {
    const { s: from, side, distance } = world.here, gap = s - from, lost = distance > 9, along = lost ? 0 : car.vx * -Math.sin(road.at(from, 0).yaw) + car.vz * -Math.cos(road.at(from, 0).yaw);
    const goal = Math.min(from + LEAD + Math.max(along, 0) * FASTER, ENDS), left = ENDS - s;
    let wish = clamp(along + (goal - s) * 1.3, 0, FASTEST);
    if (gap < 2.5 && along > 1) wish = Math.max(wish, Math.min(along + 2.4, FASTEST));                 // it is being overtaken, and does not like that
    wish = Math.min(wish, Math.sqrt(2 * BRAKES * .5 * Math.max(left, 0)));
    v += clamp(wish - v, -BRAKES * dt, STARTS * dt);
    if (v < .12 && wish < .12) v = 0;
    s = Math.min(s + v * dt, ENDS);

    if (Math.abs(side) > .5) hand = -Math.sign(side);
    across.step(dt, left < 7 ? mix(BESIDE, hand * EDGE, smooth(2, 7, left)) : hand * EDGE);

    // whoever stands still on a bike keeps their balance with the front wheel
    const slow = 1 - smooth(.4, 3, v), shaky = calm ? .25 : 1, bend = wrap(road.at(s + 1.2, 0).yaw - road.at(s, 0).yaw) / 1.2;
    const sway = slow * shaky * (.07 * Math.sin(clock * 2.1) + .04 * Math.sin(clock * 3.7 + 1)), swings = (1 - slow) * shaky * .05 * Math.sin(turned) * smooth(.5, 3, wish - v + 1.4);
    lean.step(dt, clamp(Math.atan(v * v * bend / GRAVITY * 1.5), -.5, .5) + sway + swings);
    steer.step(dt, slow * shaky * (.34 + .22 * Math.sin(clock * 2.1 + .8)) + swings * .6);
    if (wish > v - .4 && v > .1) turned += v * dt / WHEEL * .52;                                                 // it pedals, and lets the wheels run when it is fast enough

    if (v > .4 || lost) { idle = 0; rings = 0; } else if ((idle += dt) > (rings ? AGAIN : BORED) && Math.abs(gap) < CLOSE) { idle = 0; rings++; ring(2); if (!calm) wheelie = 1; }
    if (s > TOLD && !told && gap > 2) { told = true; found('bike'); }
    if (ENDS - s < .05) go('there');
  }

  /** The road is over. It looks at the barrier, and at the lines behind it. */
  function there(dt) {
    v = 0;
    across.step(dt, BESIDE);
    lean.step(dt, .05 * Math.sin(clock * 2.1));
    steer.step(dt, .55 * Math.sin(Math.min(time / LOOKS, 1) * 2 * Math.PI));
    if (!stood && time > .4) { stood = 1; ring(2); }
    const next = world.look.scene.getObjectByName('next island');
    if (time < LOOKS || !next?.geometry.instanceCount) return;
    const road = readRoad(next), points = [parts.bike.position.clone()];
    for (const [i, side] of [[0, -1.95], [2, -1.9], [5, -1.8], [9, -1.6], ...Array.from({ length: Math.floor(road.long / 5) - 2 }, (_, i) => [i * 5 + 14, -1.4])]) points.push(new T.Vector3(...road.at(i, side, .04)));
    way = { path: makePath(points, { nose: 1 }), meters: 0, next };
    seen(SEEN);
    go('beyond');
  }

  /** But not for a bike. */
  function beyond(dt) {
    const { path, next } = way, { bike } = parts, hurries = !next.layers.mask;                                          // the pencil has woken up, and takes these lines away
    v += clamp((hurries ? HURRIES : OUT) - v, -BRAKES * dt, (hurries ? SPURT : STARTS * .5) * dt);
    way.meters += v * dt; turned += v * dt / WHEEL * .52;
    path.carry({ object: bike }, way.meters, -.04 * Math.sin(turned) * (calm ? .3 : 1));
    bike.scale.setScalar(TALLER * (1 + way.meters * GROWS));
    wheels(dt, 0);
    if (way.meters > path.length - .5 || world.here.s < SUMMIT) back();
  }

  /** Back to the finish, where nobody sees it come. */
  function back() {
    s = LEANS.s; v = idle = rings = wheelie = stood = 0; way = null;
    across.set(LEANS.side); last.side = LEANS.side; lean.set(LEANS.tip); steer.set(.4); nose.set(0);
    go('leans');
    if (parts) { seen(); parts.bike.scale.setScalar(TALLER); place(0); }
  }
  lean.set(LEANS.tip); steer.set(.4); last.side = LEANS.side;

  return {
    at: home,
    get r() { return phase === 'leans' ? 60 : Infinity; },
    enter: load,
    tick(dt) {
      if (!parts) return;
      time += dt; clock += dt;
      const { s: from, distance } = world.here;
      if (phase === 'leans') {
        seen(from > NEAR[0] || distance < NEAR[1] ? undefined : 0);
        lean.step(dt, LEANS.tip); steer.step(dt, .4);
        const calls = from > CALLS[0] && from < CALLS[1] && distance < 5 && car.speed > .8 && Math.cos(car.yaw - road.at(from, 0).yaw) > 0;          // not for a car on its way down
        if (!calls) return void place(dt);
        go('starts'); ring(2);
      }
      if (phase === 'starts') {                                                                                          // it straightens up, looks where it is going, and is off
        lean.step(dt, 0); steer.step(dt, time < .35 ? -.3 : 0);
        if (time > .45) go('rides');
      } else if (phase === 'rides') rides(dt); else if (phase === 'there') there(dt);
      if (wheelie > 0) { wheelie = Math.max(wheelie - dt / .7, 0); nose.step(dt, .5 * smooth(0, .4, wheelie) * (1 - smooth(.75, 1, wheelie))); } else nose.step(dt, 0);
      jump.step(dt);
      rolled += v * dt;
      if (phase === 'beyond') return void beyond(dt);
      place(dt);
      if (Math.hypot(parts.bike.position.x - car.x, parts.bike.position.z - car.z) > 75) back();                      // the car is somewhere else by now
    },
    honk(distance) { if (parts && phase !== 'leans' && phase !== 'beyond' && Math.hypot(parts.bike.position.x - car.x, parts.bike.position.z - car.z) < CLOSE) world.later(.3, () => { ring(2); if (!calm) wheelie = 1; }); },
    hop() { if (parts && phase === 'rides' && !calm) world.later(.12, () => jump.go(2.8)); },
    get things() { return parts && parts.bike.far !== 0 ? [{ at: { x: parts.bike.position.x, y: parts.bike.position.y + .6, z: parts.bike.position.z }, r: 1.1, touch() { ring(2); if (!calm) { wheelie = 1; jump.go(1.6); } }, stays: true }] : []; },
    rest() { if (phase !== 'leans' && world.here.s < SUMMIT) back(); },
  };
}
