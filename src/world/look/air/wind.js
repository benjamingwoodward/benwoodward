// One wind for the whole island. Snow, leaves, smoke and steam lean the same way, and a gust reaches them all at the same moment.
import * as T from 'three';

const WAY = new T.Vector3(.88, 0, -.47);               // from the sea in the west, a little to the north
const BREEZE = .5, GUST = 2.1;                         // m/s
const JUMP = 60;                                       // a camera that is faster than this did not fly, it was put somewhere else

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
