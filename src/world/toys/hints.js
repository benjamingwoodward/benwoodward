// Nobody has to guess what answers a finger. From time to time it is circled with chalk: at the view of a place, where the visitor only looks, and beside the road when the car stands there for a while.
// It is one thing at a time, the one that is closest to the middle of the picture. Whatever has been touched once is known, and is left alone.
import * as T from 'three';

const WAITS = { view: 1.6, road: 2.6 };                // seconds until the first circle, when the view of a place holds, or the car stands
const AGAIN = 5, TIMES = 3, RARELY = 12;               // seconds until the next one. After so many of them they come rarely
const NEAR = 26, STANDS = .3;                          // meters between the car and a thing beside the road, and how slow it stands, in m/s
const INSIDE = .8;                                     // it has to be so well inside of the part of the picture that no words cover, 1 is its edge
const FAR = 60;                                        // meters: around what is further away the circle is drawn at this distance, in front of it

/** touchable(): all of them, { at, r, first, name }, see index.js. name: of their toy, if they have none. sees(point, r): is it in the picture? covered(): how much of that the words cover, see ../chase.js. behind: see ../behind.js. chalk: { draw, follow, wipe }, see ../look/air/circled.js. */
export function makeHints({ touchable, sees, covered, behind, chalk, camera, car }) {
  const known = new Set(), spot = new T.Vector3();
  let still = 0, wait = 0, times = 0, before = null, circled = null;                    // circled: what the chalk goes around right now, { name, at, left }. left: seconds

  /** How far this thing is from the middle of what one sees beside the words, from 0 to 1 at its edge. Infinity: it does not count, or says itself that it wants no chalk (first: false). */
  function aside({ at, first, name }, view) {
    if (known.has(name) || (view ? !first : first === false || Math.hypot(at.x - car.x, at.z - car.z) > NEAR) || !sees(at, 0, Infinity) || behind.hidden(at)) return Infinity;
    spot.copy(at).project(camera);
    const { right, below } = covered(), far = Math.max(Math.abs(spot.x + right) / (1 - right), Math.abs(spot.y - below) / (1 - below));
    return spot.z < 1 && far < INSIDE ? far : Infinity;
  }

  /** draw or follow, around this thing. */
  function around({ at, r }, chalks) {
    const near = Math.min(FAR / camera.position.distanceTo(at), 1);
    return chalks(spot.copy(at).sub(camera.position).multiplyScalar(near).add(camera.position), r * near);
  }

  /** The circle goes along with a thing that moves. It is wiped away as soon as that has been touched or is gone, and when the visitor goes on. */
  function goAlong(dt, now) {
    circled.left -= dt;
    const { name, at, left } = circled, [thing] = now && !known.has(name) ? touchable().filter(one => one.name === name).sort((a, b) => a.at.distanceTo(at) - b.at.distanceTo(at)) : [];
    if (left > 0 && thing) { at.copy(thing.at); around(thing, chalk.follow); return; }
    if (left > 0) chalk.wipe();
    circled = null;
  }

  return {
    /** This toy has been touched. */
    knows(name) { known.add(name); },
    /** Call once per frame. where: 'view' at the view of a place, 'road' if the visitor may drive, null if something else goes on. */
    update(dt, where) {
      const now = where === 'road' && (Math.abs(car.speed) > STANDS || car.held) ? null : where;
      if (now !== before) { before = now; still = times = 0; wait = WAITS[now] ?? 0; }
      if (circled) goAlong(dt, now);
      if (!now) return;
      still += dt;
      if (still < wait) return;
      still = 0;
      wait = AGAIN;
      behind.look();
      const [best] = touchable().map(thing => ({ thing, far: aside(thing, now === 'view') })).filter(({ far }) => far < Infinity).sort((a, b) => a.far - b.far);
      if (!best) return;
      circled = { name: best.thing.name, at: best.thing.at, left: around(best.thing, chalk.draw) };
      if (++times >= TIMES) wait = RARELY;
    },
  };
}
