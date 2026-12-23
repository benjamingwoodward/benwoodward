// Leaves out what nobody can see: small detail far away, and whatever stands behind the hill.
// (What is outside the picture is left out by three.js itself.)
import * as T from 'three';

const ROUND = 8;                                       // everything is looked at once in this many frames
const EARLY = 1.5;                                     // meters added to the top of things, so that they are there before they can be seen
const STEP = 2.5, STEPS = 48;                          // how finely a line of sight is checked against the ground

/** coarseFrom: from this many meters on, the coarse version of a shape is enough. */
export function makeSight(ground, coarseFrom) {
  const list = [], eye = new T.Vector3();
  let turn = 0;

  /** Is the ground in the way between the eye and this point? */
  const blocked = (x, y, z) => {
    const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, n = Math.min(Math.ceil(Math.hypot(dx, dz) / STEP), STEPS);
    for (let i = 1; i < n; i++) { const t = i / n; if (ground.height(eye.x + dx * t, eye.z + dz * t) > eye.y + dy * t) return true; }
    return false;
  };
  const hidden = ({ min, max }) => {
    const y = max.y + EARLY;
    return blocked((min.x + max.x) / 2, y, (min.z + max.z) / 2) && blocked(min.x, y, min.z) && blocked(max.x, y, min.z) && blocked(min.x, y, max.z) && blocked(max.x, y, max.z);
  };
  const look = entry => {
    const { object, box, far } = entry, distance = box.distanceToPoint(eye);
    object.userData.distance = distance;               // for looks that draw less of what is far away
    object.userData.afar = distance > (object.userData.afar ? coarseFrom * .9 : coarseFrom);
    object.visible = distance < (object.visible ? far * 1.12 : far) && (distance < 12 || !hidden(box));
  };

  return {
    /** From now on `object` is shown and hidden from here. box: its size in island coordinates. far: not drawn beyond this many meters. */
    watch(object, box, far = Infinity) { const entry = { object, box, far }; list.push(entry); object.visible = true; look(entry); return entry; },
    forget(object) { const i = list.findIndex(entry => entry.object === object); if (i >= 0) list.splice(i, 1); },
    /** Call once per frame. all: look at everything now, after the camera has jumped. */
    update(camera, all = false) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      turn = (turn + 1) % ROUND;
      for (let i = all ? 0 : turn; i < list.length; i += all ? 1 : ROUND) look(list[i]);
    },
  };
}
