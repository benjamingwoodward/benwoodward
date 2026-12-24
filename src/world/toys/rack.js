// What rides on the car: a hat, a crate, a calf in the trunk. It sways when the car drives, and jumps a little when the car lands.
// Every seat has room for one thing. Whoever comes later gets it, and what sat there before has to go.
import * as T from 'three';
import { clamp } from './moves.js';

const SEATS = { roof: [0, 1.86, .1], perch: [.35, 1.86, 1.75], hood: [0, 1.22, -1.75], trunk: [0, .82, 1.5], back: [0, 1.1, 2.25], whole: [0, 0, 0] };             // meters from the middle of the car at ground level: to the right, up, to the back
const HIDES = { roof: ['whole'], perch: ['whole'], hood: ['whole'], back: ['whole'], trunk: ['whole'], whole: ['roof', 'perch', 'hood', 'back', 'trunk'] };          // a tent over the whole car leaves no room for a hat
const STIFF = 90, CALMS = 7;                           // how quickly it stands upright again, and how soon it stops swaying
const LEANS = .022, MOST = .45;                        // radians for each m/s² that the car speeds up, and at most
const FALLS = 13;                                      // m/s²

export function makeRack({ car, stage }) {
  const worn = new Map(), upright = new T.Vector3(), turned = new T.Quaternion(), size = new T.Vector3();
  let vx = 0, vy = 0, vz = 0;

  function off(one) {
    if (worn.get(one.seat) !== one) return;
    worn.delete(one.seat);
    const { object } = one;
    object.updateWorldMatrix(true, false);
    object.matrixWorld.decompose(upright, turned, size);
    object.removeFromParent();
    object.position.copy(upright); object.quaternion.copy(turned); object.scale.copy(size);
  }

  return {
    /**
     * Puts a thing on the car: wear('roof', hat, …). seat: roof, perch (the back edge of the roof, for birds), hood, trunk, back (where the spare wheel hangs) or whole (something over the whole car, its origin is the middle of the car on the ground).
     *   at       another place for it: [to the right, up, to the back] in meters from the middle of the car at ground level
     *   yaw      how it is turned there
     *   loose    how much it sways, 0: not at all
     *   ends()   something else wants the seat. The thing is free already: let it fly off, or hide it
     * Returns a function that takes it off again. Then the thing is where it was seen last, and belongs to nobody (position, quaternion and scale count in the world).
     */
    wear(seat, object, { at = SEATS[seat], yaw = 0, loose = 1, ends } = {}) {
      for (const taken of [seat, ...HIDES[seat]]) { const before = worn.get(taken); if (before) { off(before); before.ends?.(); } }
      const one = { seat, object, at, yaw, loose, ends, ahead: 0, aside: 0, nods: 0, leans: 0, up: 0, rises: 0 };
      stage.carModel.group.add(object);
      object.position.set(...at); object.rotation.set(0, yaw, 0); object.scale.setScalar(1);
      worn.set(seat, one);
      return () => off(one);
    },
    /** What sits there, or undefined. */
    on: seat => worn.get(seat)?.object,
    /** Call once per frame, after the car has moved. */
    update(dt) {
      const cos = Math.cos(car.yaw), sin = Math.sin(car.yaw), quick = Math.min(dt, .05);
      const ax = clamp((car.vx - vx) / quick, -30, 30), az = clamp((car.vz - vz) / quick, -30, 30), knock = car.vy - vy, forward = -sin * ax - cos * az, right = cos * ax - sin * az;
      vx = car.vx; vy = car.vy; vz = car.vz;
      for (const one of worn.values()) {
        if (!one.loose) continue;
        const lean = LEANS * STIFF * one.loose;
        one.ahead += (forward * lean - one.nods * STIFF - one.ahead * CALMS) * quick; one.nods = clamp(one.nods + one.ahead * quick, -MOST, MOST);
        one.aside += (right * lean - one.leans * STIFF - one.aside * CALMS) * quick; one.leans = clamp(one.leans + one.aside * quick, -MOST, MOST);
        if (knock > 1.2 && !one.up) one.rises = Math.min(knock * .35, 2.2) * one.loose;                                          // the car lands, and the thing jumps
        if (one.up || one.rises) { one.rises -= FALLS * quick; one.up = Math.max(one.up + one.rises * quick, 0); if (!one.up) one.rises = 0; }
        one.object.position.y = one.at[1] + one.up;
        one.object.rotation.set(one.nods, one.yaw, one.leans, 'YXZ');
      }
    },
    /** Everything has to go. */
    clear() { for (const one of [...worn.values()]) { off(one); one.ends?.(); } },
  };
}
