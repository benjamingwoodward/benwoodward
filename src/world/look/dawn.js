// The morning at the end of the drive. While the camera rises from the summit, the sun moves to another place behind a cloud, see ../light.js.
// Its light then does not come back everywhere at once: the edge of the day runs over the sea and the island, and right behind it lies the first gold.
import { toward } from '../light.js';
import { MORNING } from './hours.js';

const FROM = -150, TO = 420;                           // where the edge begins and where nothing is left to see of it, in meters from the middle of the island
const SPEED = 142;                                     // meters per second: after three beats of the music it has left the picture
const JUMP = .3;                                       // radians between two pictures. So far the sun only moves behind a cloud

/** U: the uniforms, for uDawn see pigment.js. Returns a function to call once per frame, after the light. jumped: the camera is suddenly somewhere else. */
export function makeDawn(U) {
  const edge = U.uDawn.value, sun = U.uSun.value, up = toward(...MORNING.sun), level = Math.hypot(up.x, up.z), last = sun.clone();
  let begun = false;
  edge.set(-up.x / level, -up.z / level, TO, 0);
  return (dt, jumped) => {
    const rises = sun.angleTo(up) < .01;
    if (rises && begun && last.angleTo(sun) > JUMP && !jumped && !U.uCalm.value) Object.assign(edge, { z: FROM, w: MORNING.fog });
    else if (!rises || edge.z >= TO) edge.w = 0;       // whoever drives on in the middle of it gets the light of the road
    else if (U.uSunC.value.x > .02) edge.z += SPEED * dt;
    last.copy(sun);
    begun = true;
  };
}
