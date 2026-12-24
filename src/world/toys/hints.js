// Nobody has to guess what answers a finger. From time to time it is circled with chalk: at the view of a place, where the visitor only looks, and beside the road when the car stands there for a while.
// It is one thing at a time, the one that is closest to the middle of the picture. Whatever has been touched once is known, and is left alone.
import * as T from 'three';

const WAITS = { view: 1.6, road: 2.6 };                // seconds until the first circle, when the view of a place holds, or the car stands
const AGAIN = 5, TIMES = 3, RARELY = 12;               // seconds until the next one. After so many of them they come rarely
const NEAR = 26, STANDS = .3;                          // meters between the car and a thing beside the road, and how slow it stands, in m/s
const INSIDE = .8;                                     // it has to be so well inside of the picture, 1 is its edge
const FAR = 60;                                        // meters: around what is further away the circle is drawn at this distance, in front of it

/** touchable(): all of them, { at, r, first, name }, see index.js. name: of their toy, if they have none. sees(point, r): is it in the picture? behind: see ../behind.js. circle(point, r): see ../look/air/circled.js. */
export function makeHints({ touchable, sees, behind, circle, camera, car }) {
  const known = new Set(), spot = new T.Vector3();
  let still = 0, wait = 0, times = 0, before = null;

  /** How far this thing is from the middle of the picture, from 0 to 1 at its edge. Infinity: it does not count, or says itself that it wants no chalk (first: false). */
  function aside({ at, first, name }, view) {
    if (known.has(name) || (view ? !first : first === false || Math.hypot(at.x - car.x, at.z - car.z) > NEAR) || !sees(at, 0, Infinity) || behind.hidden(at)) return Infinity;
    spot.copy(at).project(camera);
    const far = Math.max(Math.abs(spot.x), Math.abs(spot.y));
    return spot.z < 1 && far < INSIDE ? far : Infinity;
  }

  return {
    /** This toy has been touched. */
    knows(name) { known.add(name); },
    /** Call once per frame. where: 'view' at the view of a place, 'road' if the visitor may drive, null if something else goes on. */
    update(dt, where) {
      const now = where === 'road' && (Math.abs(car.speed) > STANDS || car.held) ? null : where;
      if (now !== before) { before = now; still = times = 0; wait = WAITS[now] ?? 0; }
      if (!now) return;
      still += dt;
      if (still < wait) return;
      still = 0;
      wait = AGAIN;
      behind.look();
      const [best] = touchable().map(thing => ({ thing, far: aside(thing, now === 'view') })).filter(({ far }) => far < Infinity).sort((a, b) => a.far - b.far);
      if (!best) return;
      const { at, r } = best.thing, near = Math.min(FAR / camera.position.distanceTo(at), 1);
      circle(spot.copy(at).sub(camera.position).multiplyScalar(near).add(camera.position), r * near);
      if (++times >= TIMES) wait = RARELY;
    },
  };
}
