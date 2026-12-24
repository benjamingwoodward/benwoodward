// The exhaust of the car, once its screw is missing. It drops off at the back, and from then on it drags along on the ground, hops over every stone and throws sparks. When the car comes
// down after a hop, that knocks it back into its place.
import { makeSpring, smooth } from '../places/motion.js';
import { clamp } from './moves.js';

const HOOK = [.47, .44, 1.95];                         // meters from the middle of the car on the ground, to the right, up and to the back: there its front end hangs
const SLIPS = 1.15, SLIPS_IN = .22;                    // it has slipped back so many meters by then, in so many seconds. Before that all of it is under the car, where nobody sees it
const REACH = .97, THICK = .2;                         // meters from its front end to where it touches the ground, and from its middle down to there
const FALLS = 13 / REACH, BOUNCES = .5;                // how quickly it drops, in radians/s², and which part of its speed is left when it bounces
const STEEP = .62;                                     // radians: further down than that it never hangs, for example in the air
const GOES = 2, SPARKS = 3.5;                          // m/s: from here on every stone lets it hop, and from here on it throws sparks
const KICKS = .36, HIGHEST = 2.7;                      // how fast it hops for every m/s of the car, and at most, in m/s
const HOT = ['#ff8a1f', '#ffc23d', '#ff6a1f', '#ffe6a8'];                                         // the usual ones are nearly white, and by day one would take them for dust
const HEARD = .9, QUIET = .16;                         // m/s: landing faster than that can be heard, but not more often than every so many seconds
const RETURNS = .24, LASTS = 22;                       // seconds until it is back in its place, and after so many seconds of driving one of the stones knocks it there

/** pipe: a copy of the model, see art/places/toys_apart.py. */
export function makeExhaust({ stage, car, drive, floor, look, play, calm }, pipe) {
  const sways = makeSpring({ period: .45, calm: .3 });
  let waits = Infinity, since = 0, returns = 0;        // seconds: until it drops, since then, and since something has knocked it back
  let hopped = false;                                  // the car is in the air because it has hopped
  let angle = 0, turns = 0, from = 0, driven = 0, quiet = 0;                                      // how far down it hangs, in radians, how fast that changes, where it was when it was knocked back, seconds of driving, and until it may be heard again

  pipe.rotation.order = 'YXZ';
  stage.carModel.group.add(pipe);
  drive.on('land', () => { if (hopped) mend(); hopped = false; });

  /** It touches the ground, so fast. */
  function land(hard, at, speed) {
    const hops = speed > GOES && !calm ? Math.random() * Math.min(speed * KICKS, HIGHEST) : 0;
    turns = -Math.max(hops, hard > .5 ? hard * BOUNCES : 0) / REACH;
    sways.push((Math.random() - .5) * hops * 3);
    if (speed > SPARKS && !car.wet) look.burst('spark', 6, at, { wide: .08, out: 1.4, up: 2.4, vx: car.vx * .4, vz: car.vz * .4, colors: HOT });
    if (hard < HEARD || quiet > 0) return;
    quiet = QUIET;
    if (driven) play('clack', { at, pitch: 1.3 + .5 * Math.random(), volume: .25 }); else play('hammer', { at, pitch: .6 });
  }

  /** Something knocks it back into its place. */
  function mend() {
    waits = Infinity;
    if (!pipe.visible || returns) return;
    returns = Number.EPSILON;
    from = angle;
  }

  return {
    /** It is not where it belongs, or will not be soon. */
    get isLoose() { return pipe.visible || waits < Infinity; },
    /** It comes loose, in so many seconds. */
    drop(seconds = 0) { waits = seconds; },
    mend,
    hop() { hopped = pipe.visible; },
    tick(dt) {
      quiet -= dt;
      if (!pipe.visible) {
        waits -= dt;
        if (waits > 0) return;
        waits = Infinity;
        since = returns = angle = turns = driven = 0;
        sways.set(0);
        pipe.visible = true;
      }
      since += dt;
      const speed = Math.hypot(car.vx, car.vz), { x, y, z } = drive.point([HOOK[0], HOOK[1], HOOK[2] + REACH]), low = floor.height(x, z, y);
      let slipped = smooth(0, SLIPS_IN, since);
      if (returns) {
        returns += dt;
        const part = clamp(returns / RETURNS) ** 2;
        slipped *= 1 - part;
        angle = from * (1 - part);
        if (part === 1) {
          pipe.visible = false;
          play('clack', { at: car, pitch: .65 });
        }
      } else {
        if (speed > GOES && (driven += dt) > LASTS) mend();
        turns += FALLS * dt;
        angle += turns * dt;
        const lies = Math.asin(clamp(((y - low) / car.size - THICK) / REACH, -.2, Math.sin(STEEP)));
        if (angle > lies) {
          const hard = turns * REACH;
          angle = lies;
          turns = 0;
          if (lies < STEEP - .01) land(hard, { x, y: low + .06, z }, speed);
        }
      }
      pipe.position.set(HOOK[0], HOOK[1], HOOK[2] - SLIPS * (1 - slipped));
      pipe.rotation.set(angle, sways.step(dt, -clamp(car.turn * .22, -.35, .35)), 0);
    },
    /** All of it is in its place at once. */
    rest() { waits = Infinity; pipe.visible = false; },
  };
}
