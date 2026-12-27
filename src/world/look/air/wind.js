// One wind for the whole island. Snow, leaves, smoke and steam lean the same way, and a gust reaches them all at the same moment.
import * as T from 'three';

const WAY = new T.Vector3(.88, 0, -.47);               // from the sea in the west, a little to the north
const BREEZE = .5, GUST = 2.1;                         // m/s
const JUMP = 60;                                       // a camera that is faster than this did not fly, it was put somewhere else

/**
 * For any shader. A gust is a wave that runs over the land: grass lies down in it and shows its pale side, plants bend further, water gets darker. 1 in the middle
 * of a wave, a little less than 0 between two of them. It is made of a few sines, so everything can afford it, and it travels with uDrift, so it never jumps.
 */
export const GUSTS = /* glsl */`
uniform vec3 uDrift, uLean; uniform float uCalm; const vec2 WINDWARD = vec2(${WAY.x.toFixed(3)}, ${WAY.z.toFixed(3)});
float gust(vec2 p) {
  p -= uDrift.xz * 3.4; float along = dot(p, WINDWARD), across = dot(p, vec2(-WINDWARD.y, WINDWARD.x));
  float wave = .62 * sin(along * .25 + 1.7 * sin(across * .073 + 2.) + .6 * sin(across * .21)) + .38 * sin(along * .11 - across * .047 + 1.);
  return (smoothstep(.12, .95, wave) - .35 * smoothstep(-.1, -.9, wave)) * min(.35 + .42 * length(uLean.xz), 1.2) * (1. - uCalm);
}`;

export function makeWind({ U }) {
  const eye = new T.Vector3(), way = new T.Vector3(), rush = new T.Vector3();
  let known = false;
  Object.assign(U, {
    uWind: { value: new T.Vector3() },                 // how fast the air moves now
    uDrift: { value: new T.Vector3() },                // how far it has moved everything so far
    uLean: { value: new T.Vector3(BREEZE * WAY.x, 0, BREEZE * WAY.z) },   // the same as uWind, but lazy like smoke
    uRush: { value: new T.Vector3() },                 // how fast the camera flies, because snow turns into streaks then
    uAhead: { value: new T.Vector3(0, 0, -1) },        // where the camera looks, level
  });

  return {
    /** Call once per frame. calm: no gusts and no streaks. */
    update(camera, time, dt, calm) {
      const lull = .5 + .5 * Math.sin(time * .31) * Math.sin(time * .113 + 1.7), gust = calm ? 0 : lull ** 3 * (.75 + .25 * Math.sin(time * 1.9));
      U.uWind.value.copy(WAY).multiplyScalar(BREEZE + GUST * gust);
      U.uDrift.value.addScaledVector(U.uWind.value, dt);
      U.uLean.value.lerp(U.uWind.value, Math.min(dt * .5, 1));

      way.subVectors(camera.position, eye).divideScalar(Math.max(dt, 1e-3));
      if (!known || calm || way.length() > JUMP) way.set(0, 0, 0);
      known = true;
      eye.copy(camera.position);
      U.uRush.value.copy(rush.lerp(way, Math.min(dt * 9, 1)));

      camera.getWorldDirection(way);
      way.y = 0;
      if (way.lengthSq() > 1e-4) U.uAhead.value.copy(way.normalize());
    },
  };
}
