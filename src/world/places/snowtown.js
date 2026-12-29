import { distance as roadMeter } from '../route.js';
// The small town on the other side of the river: the second half of the snowy chapter, see HALVES in art/bring.py. The bell of its church, ice floes below the bridge, windows that light up under a finger,
// and a crosswalk that is always swept. Two skate round and round on it, and stop for every car.
//
// The model marks the points: belfry, crossing.
import * as T from 'three';
import { facing, lineOf, smooth, wrap } from './motion.js';
import { makePanes } from './panes.js';

const RING = 'arctic';
const BELL = { from: roadMeter(318), every: 12 };                 // the road meter from which one hears the bell, and seconds between two strokes. It is silent once somebody has stopped at the red house
const FLOES = [roadMeter(454), roadMeter(479)], KNOCK = 4.2;                 // the bridge, and meters of driving until two floes touch
const ROUND = 10, STOPS = 8, HIDES = 62;               // the two at the crosswalk: seconds for one round, and meters to a car that makes them wait, and from which nobody sees them any more
const HEAR = 34, WAVES = 1.8;                          // meters: from so far away they wave at somebody who honks. And for so many seconds

const clamp = T.MathUtils.clamp, away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function create({ car, place, copies, play, calm, clock, hand, spot }) {
  const [belfry, crossing] = ['belfry', 'crossing'].map(spot), time = clock.since(RING, 'ring', true), meter = clock.meter(RING), windows = makePanes({ place, copies, play });
  let passed = 0;

  // ---------------------------------------------------------------- the two at the crosswalk

  const { round } = place.entry.acts.find(({ node }) => node === 'skate0'), track = lineOf([...round, round[0]]);
  const skaters = [0, .5].map((u, i) => ({ u, v: 1, yaw: null, waves: 0, body: hand(`skate${i}`), arm: hand(`skate${i}_arm`), at: new T.Vector3(), to: new T.Vector3() }));
  function skate(dt) {
    const gap = away(car, crossing), waits = calm || gap < STOPS;
    for (const one of skaters) {
      const { body, arm, at, to } = one;
      body.size = gap < HIDES ? 1 : 0;
      if (!body.size) continue;
      const left = Math.ceil(one.u * 2 + 1e-4) / 2 - one.u;                            // to the end of the stripes
      one.v += clamp((waits ? Math.min(1, left * 9) : 1) - one.v, -2.5 * dt, .8 * dt);
      if (waits && left < .012) one.v = 0;
      one.u = (one.u + Math.max(one.v, 0) * dt / ROUND) % 1;
      track.at(one.u * track.length, at); track.at((one.u + .02) % 1 * track.length, to);
      const goal = one.v < .05 ? facing(at, car) + (calm ? 0 : .55 * Math.sin(passed * 1.5)) : facing(at, to);        // left, right, and left again
      one.yaw = one.yaw === null ? goal : one.yaw + wrap(goal - one.yaw) * (1 - Math.exp(-dt * 4));
      body.by.copy(at); body.turn.set(-.07 * one.v, one.yaw, .07 * Math.sin(passed * 3.1 + one.u) * one.v);
      one.waves = Math.max(one.waves - dt / WAVES, 0);                                 // 1 when they begin to wave, 0 when the arm is down again
      const u = Math.max(1 - one.waves, 0), up = one.waves ? smooth(0, 1, Math.min(u * 5, (1 - u) * 4)) : 0;
      arm.turn.x = 2.5 * up; arm.turn.z = .3 * Math.sin(u * 6 * Math.PI) * up;
    }
  }
  /** late: in seconds. */
  const wave = (i, late = 0) => { skaters[i].waves ||= 1 + late / WAVES; };

  // ---------------------------------------------------------------- what one hears

  let next = 2, driven = 0;
  function listens(dt) {
    const { s } = clock, t = time();
    if (t < 0 && s > BELL.from && s < meter && (next -= dt) < 0) { next = BELL.every; play('bell', { at: belfry, volume: .7 }); }
    if (s > FLOES[0] && s < FLOES[1] && Math.abs(car.side) < 4 && (driven += Math.abs(car.speed) * dt) > KNOCK) { driven = 0; play('floe', { at: { x: car.x, y: car.y - 1.5, z: car.z } }); }
  }

  return {
    tick(dt) { passed += dt; skate(dt); listens(dt); windows.tick(dt); },
    honk() { if (away(car, crossing) < HEAR) skaters.forEach((_, i) => wave(i, .3 + i * .25)); return false; },
    touch: { skate: id => wave(+id[5]) },
    things: windows.things,
  };
}
