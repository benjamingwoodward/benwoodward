// The end of a dirt track, high above the sea, and two worn lines that go on over its edge. Whoever is fast enough flies: the camera sees it from aside, and one hears only the wind. Whoever is too slow
// hangs over the edge for a moment, front wheels in the air, thinks about it, and rolls back.
import { smooth, wrap } from '../places/motion.js';

const FAST = 7;                                        // m/s: enough for a flight
const EDGE = 2.6, PAST = 9, WIDE = 7;                  // meters from the end of the lane to the edge, how far beyond it a flight can still begin, and how far beside it
const LIGHT = .6, SOARS = 3.6;                         // so much of the gravity is left, for so many seconds at most
const SEAT = [12, -20, -11];                            // the camera: meters ahead of the edge, to the right of it, and up. From there the car flies in front of nothing but sky and sea
const ROCKS = 2.6, BACK = 2.4;                         // seconds that a slow car hangs there, and meters that it rolls back
const NEAR = 30;                                       // meters from the edge

export function makeJump({ car, drive, road, ground, chase, play, sound, calm, found }) {
  const lane = road.lanes.jump, end = lane.at(lane.length), sin = -Math.sin(end.yaw), cos = -Math.cos(end.yaw), look = [0, 0, 0];         // sin, cos: the way it goes, x and z
  const eye = [end.x + sin * SEAT[0] + cos * SEAT[1], end.y + SEAT[2], end.z + cos * SEAT[0] - sin * SEAT[1]];
  let near = false, flies = 0, back = null, eases = null, hangs = false, tired = 0, wind = 0;

  /** How far the car is beyond the end of the lane, and beside its line. */
  const where = () => { const x = car.x - end.x, z = car.z - end.z; return { on: x * sin + z * cos, aside: x * cos - z * sin }; };

  function lands() {
    back?.(); eases?.();
    back = eases = null;
    sound.hush?.(false, 2);
  }

  function takesOff() {
    flies = 1e-3;
    found('jump');
    if (!calm) eases = drive.mood({ gravity: LIGHT }, SOARS);
    sound.hush?.(true, .2);
    play('gust', { at: car, volume: 1 });
    wind = .5;
    back = chase.watch({ at: () => eye, look: () => { look[0] = car.x; look[1] = car.y + 1; look[2] = car.z; return look; }, lens: 40, comes: .55, goes: 1, seconds: 9 });
  }

  /** Its front wheels are in the air. It rocks twice, and rolls back. */
  function thinks() {
    const from = { x: car.x, y: car.y, z: car.z, yaw: car.yaw }, straight = wrap(car.yaw - end.yaw);
    hangs = true;
    play('creak', { at: car, pitch: .8 });
    drive.hold(t => {
      if (t > ROCKS + 1.1) return null;
      const u = smooth(ROCKS - .3, ROCKS + 1.1, t), tips = Math.exp(-t * .5) * Math.sin(t * 2 * Math.PI / 1.25) * .16 * (1 - u), x = from.x - sin * BACK * u, z = from.z - cos * BACK * u;
      return { x, y: Math.max(ground.height(x - sin * 1.2, z - cos * 1.2), from.y - .4) + Math.abs(tips) * .6, z, yaw: from.yaw - straight * .3 * u, pitch: -.05 * (1 - u) - Math.abs(tips) * Math.sign(tips), roll: 0, rolls: u > 0 && u < 1 ? -2.4 : 0 };
    }, { loose: 0, stands: true, keeps: Infinity, ends: () => { hangs = false; tired = 2.5; } });
  }

  return {
    get busy() { return hangs; },
    /** It is on its way to the edge. No other road passes there, so nothing else would paint the cliff. */
    get near() { return near; },
    /** They came over the cliff, and have not been in the water yet. */
    get flew() { return flies > 0; },
    end() { lands(); flies = 0; },
    /** busy: the sea has the car already. */
    tick(dt, busy) {
      near = car.y > end.y - 3 && Math.hypot(car.x - end.x, car.z - end.z) < NEAR;
      if (Math.abs(car.x - end.x) > 60 || Math.abs(car.z - end.z) > 60) { if (flies) { lands(); flies = 0; } return; }
      tired = Math.max(tired - dt, 0);
      if (flies) {
        flies += dt;
        if (busy || flies > 12 || flies > 1.2 && !car.air && !car.wet) { lands(); flies = 0; }
        else if (car.wet) { if (back) { play('bubble', { at: car, pitch: .7 }); back(); back = null; } eases?.(); eases = null; }
        else if ((wind -= dt) < 0) { wind = .55; play('gust', { at: car, volume: .7, pitch: .9 + flies * .12 }); }
        return;
      }
      if (busy || car.carried || !near) return;
      const { on, aside } = where(), fast = car.vx * sin + car.vz * cos;
      if (on < EDGE - 1.5 || on > PAST || Math.abs(aside) > WIDE) return;
      if (fast > FAST && on > EDGE) takesOff();
      else if (fast > .2 && fast <= FAST && !tired && !hangs && on > EDGE - 1.35 && Math.abs(wrap(car.yaw - end.yaw)) < .9 && car.y > end.y - 2) thinks();
    },
  };
}
