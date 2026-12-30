// How the island stands up from its plan. When it takes the place of the plan on the page, it lies there just as flat: land as thin as paper, and nothing on it. Then it rises like a
// wave that sets out from the car: first the ground, then what people have built, and at last the trees.
import { SIZED } from '../../sized.js';
import { MARGIN } from './spread.js';

/** So many meters of land always stand above the water, or the sea would shine through. */
export const THIN = .3;
/** Heights of the ground that the map in uArrival can hold, see arrival.js. */
export const LOW = -4, HIGH = 60;
const FAST = 480;                                      // meters per second: how fast the wave runs
const GROUND = [0, 1.1], BUILT = [.55, .9], GROWN = [.9, .8];         // seconds after the wave until each of them begins, and how long it takes
const HIDES = .5;                                      // meters below the ground: there lies what has not begun to rise
/** Seconds until all of it stands. */
export const RISES = 3.4;
const SOLID = 1.3;                                     // seconds until what is near the car does
const STANDS = 99;                                     // the value of uRise when nothing rises any more

/** The map of the paint, which also knows how high the ground is: for all shaders that ask it. Only the first one of them counts. */
export const MAPPED = `${SIZED}
#ifndef MAP
#define MAP (uIsland * .5 + ${MARGIN}.)
uniform sampler2D uArrival;
#endif
`;

/**
 * For vertex shaders. risen(P, kind, own): where a point P of the finished island is right now. kind: 0. for the ground and what is drawn on it, 1. for what is built, 2. for trees.
 * own: how much of its own height the thing has already, a little more than 1 for a moment.
 */
export const RISEN = /* glsl */`${MAPPED}
#ifndef RISEN
#define RISEN
uniform float uRise; uniform vec2 uRiseFrom;
float risenBy(vec2 at, float after, float takes) { return clamp((uRise - distance(at, uRiseFrom) / ${FAST}. - after) / takes, 0., 1.); }
float risenLand(float y, float up) { float low = min(y, ${THIN}); return low + (y - low) * up; }
vec3 risen(vec3 P, float kind, out float own) {
  own = 1.; if (uRise > 9.) return P;
  float up = smoothstep(0., 1., risenBy(P.xz, ${GROUND[0].toFixed(2)}, ${GROUND[1].toFixed(2)}));
  if (kind < .5) { own = up; return vec3(P.x, risenLand(P.y, up), P.z); }
  float ground = max(mix(${LOW.toFixed(1)}, ${HIGH.toFixed(1)}, textureLod(uArrival, clamp(P.xz / (MAP * 2.) + .5, .004, .996), 0.).g), 0.);
  float t = (kind < 1.5 ? risenBy(P.xz, ${BUILT[0].toFixed(2)}, ${BUILT[1].toFixed(2)}) : risenBy(P.xz, ${GROWN[0].toFixed(2)}, ${GROWN[1].toFixed(2)})) - 1.; own = 1. + t * t * (2.1 * t + 1.1);
  return vec3(P.x, risenLand(ground, up) + (P.y - ground) * own - ${HIDES} * max(1. - own * 4., 0.), P.z);
}
vec3 risen(vec3 P, float kind) { float own; return risen(P, kind, own); }
#endif
`;

/** calm: the visitor wants less motion, so it never lies. */
export function makeRise(U, calm) {
  let rises = false;
  const stand = () => { U.uRise.value = STANDS; rises = false; };
  U.uRise = { value: STANDS }; U.uRiseFrom = { value: [0, 0] };
  return {
    /** From now on it lies there as flat as its plan. */
    lie() { if (!calm) U.uRise.value = 0; },
    /** It rises, and first of all here. */
    begin(x, z) { if (U.uRise.value || rises) return; U.uRiseFrom.value = [x, z]; rises = true; },
    /** Finish out of sight behind the opening brush, even on an immediate start. */
    stand,
    /** Does the land around the car stand already? There can only be paint on what stands. */
    get stands() { return U.uRise.value > SOLID; },
    update(dt) {
      if (!rises) return;
      U.uRise.value += dt;
      if (U.uRise.value > RISES) stand();
    },
  };
}
