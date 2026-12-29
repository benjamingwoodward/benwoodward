// Leaves out what nobody can see: small detail far away, and whatever stands behind the hill or behind a large wall. From afar a place is one mesh instead of many.
// (What is outside the picture is left out by three.js itself.)
import * as T from 'three';
import { chooseList, CLOSE_LAYER, MIRROR_LAYER } from './place.js';
import { makeWalls } from './walls.js';

const ROUND = 4;                                       // everything is looked at once in this many frames
const EARLY = 2.5;                                     // meters added to the top of things, so that they are there before they can be seen
const STEP = 2.5, STEPS = 48;                          // how finely a line of sight is checked against the ground
const RICH = [56, 138], PLAIN = [38, 65, 95];         // meters: up to the first a place is drawn piece by piece, and from each of the others on with fewer triangles, see joinPieces in afar.js
const THINS = [[26, 48], [68, 115]], SPECK = 12;       // meters: farther away than this a shape has fewer triangles, and than this fewer still, on weak devices and on others. In water it is mirrored up to so many times its size
const MIRRORED = 80;                                   // meters: whatever is farther away is not worth a place in a mirror

// On phones, keep the same individual doors, rooflines and letters at street
// level. Spend less on the merged shapes of the next street across the water.
const PHONE = [38, 46, 82], PHONE_THINS = [26, 35];

export function makeSight(ground, phone = false) {
  const list = [], places = [], walls = makeWalls(ground, ROUND), eye = new T.Vector3();
  let turn = 0, [close, ...far] = RICH, thin = THINS[1];

  /** Is the ground in the way between the eye and this point? */
  const blocked = (x, y, z) => {
    const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, n = Math.min(Math.ceil(Math.sqrt(dx * dx + dz * dz) / STEP), STEPS);
    for (let i = 1; i < n; i++) { const t = i / n; if (ground.height(eye.x + dx * t, eye.z + dz * t) > eye.y + dy * t) return true; }
    return false;
  };
  const hidden = ({ min, max }) => {
    const y = max.y + EARLY;
    return blocked((min.x + max.x) / 2, y, (min.z + max.z) / 2) && blocked(min.x, y, min.z) && blocked(max.x, y, min.z) && blocked(min.x, y, max.z) && blocked(max.x, y, max.z);
  };
  const look = entry => {
    const { object, box, far } = entry, distance = box.distanceToPoint(eye);
    const { thins, single } = object.userData;
    if (thins) { const { level } = object.geometry.userData, wanted = thin.filter((from, k) => distance > (k < level ? from * .9 : from)).length; if (wanted !== level) chooseList(object.geometry, wanted); }
    if (single) object.layers.set(distance < Math.min(MIRRORED, SPECK * entry.size) ? 0 : CLOSE_LAYER);
    object.userData.distance = distance;               // for looks that draw less of what is far away
    object.visible = distance < (object.visible ? far * 1.12 : far) && (distance < 12 || !walls.hide(box) && !hidden(box));
  };

  /** Shows a place as one mesh or as its pieces. While those sleep, there is only the one mesh, see doze.js. */
  const choose = place => {
    const { joined, pieces, distance } = place, away = distance(eye), near = !joined.userData.stands && away < (place.near ? close * 1.1 : close);
    // As with the near meshes, use different thresholds approaching and
    // leaving. A camera orbiting a bend should not change the skyline twice.
    const level = joined.userData.rough;
    joined.userData.rough = far.filter((from, k) => away > (k < level ? from * .96 : from)).length;
    joined.layers.set(near ? MIRROR_LAYER : away < MIRRORED ? 0 : CLOSE_LAYER);
    joined.visible = pieces.some(({ visible }) => visible);                                    // all of it may stand behind the hill
    if (near === place.near) return;
    place.near = near;
    for (const { layers, userData } of pieces) if (near || userData.acts) layers.set(CLOSE_LAYER); else layers.disableAll();
  };
  const nearest = pieces => () => pieces.reduce((least, { userData }) => Math.min(least, userData.acts ? Infinity : userData.distance), Infinity);

  return {
    /** From now on `object` is shown and hidden from here. box: its size in island coordinates. far: not drawn beyond this many meters. */
    watch(object, box, far = Infinity) { const entry = { object, box, far, size: box.max.distanceTo(box.min) }; list.push(entry); object.visible = true; look(entry); return entry; },
    /**
     * A place with all its pieces is here, and `joined` is the same as one mesh. distance(eye): how far away it is, without it the distance
     * of the nearest piece. Returns { near }, which is true while the pieces are drawn.
     */
    join(joined, pieces, distance = nearest(pieces)) { const place = { joined, pieces, distance, near: null }; places.push(place); walls.add(joined.userData.walls ?? []); choose(place); return place; },
    /** level: 0 to 3, how much the device can do. */
    quality(level) {
      [close, ...far] = level > 1 ? RICH : phone ? PHONE : PLAIN;
      thin = level > 1 ? THINS[1] : phone ? PHONE_THINS : THINS[0];
    },
    /** Is the ground between the eye and this point? */
    hides: blocked,
    /** Is this ball behind a large wall? For things that are chosen anew in every picture. See walls.js. */
    behind: walls.hideBall,
    forget(object) { const i = list.findIndex(entry => entry.object === object); if (i >= 0) list.splice(i, 1); },
    /** Call once per frame. all: look at everything now, after the camera has jumped. */
    update(camera, all = false) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      walls.from(camera, all);
      turn = (turn + 1) % ROUND;
      for (let i = all ? 0 : turn; i < list.length; i += all ? 1 : ROUND) look(list[i]);
      for (let i = all ? 0 : turn; i < places.length; i += all ? 1 : ROUND) choose(places[i]);
      // Update the continuous vertex blend every frame, with the more
      // expensive wall check staggered like the other visibility tests.
      ground.choose(eye, phone ? 34 : 45, all || !turn ? walls.hide : null);
    },
  };
}
