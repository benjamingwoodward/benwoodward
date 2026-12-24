// The car that can be seen: a body on four wheels that follows the numbers from drive.js.
import * as T from 'three';
import { CLOSE_LAYER, MIRROR_LAYER } from './place.js';

const CORNERS = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'];      // the same order as in drive.js
const isLeft = id => id.endsWith('l');
const MIDDLE = .95;                                    // meters above the ground: around this point it turns over in the air
const OPEN = 1.9;                                      // the door at the back opens so far, in radians

/** Where the four wheels rest. entry: the pack of the car, from places.json. */
export function wheelsOf({ spots }) {
  const wheels = spots.filter(({ id }) => CORNERS.includes(id)), turned = ({ id }) => new T.Matrix4().makeRotationY(isLeft(id) ? Math.PI : 0);      // the outside looks outward
  return wheels.map(spot => turned(spot).setPosition(...spot.at));
}

export function makeCar() {
  const group = new T.Group();
  group.name = 'car';
  group.rotation.order = 'YXZ';
  const corners = CORNERS.map(id => {
    const hub = new T.Group(), axle = new T.Group();
    hub.name = id;
    hub.add(axle);
    group.add(hub);
    return { id, hub, axle, height: 0, left: isLeft(id), front: id.startsWith('wheel_f') };
  });

  const middle = new T.Vector3(), whole = new T.Quaternion(), over = new T.Quaternion(), turn = new T.Euler(), form = new T.Vector3(1, 1, 1);
  let door = null, open = 0, raised = 0;               // raised: meters, see lift

  return {
    group,
    /** place is the pack of the car, built by makePlace. */
    fill(place) {
      group.add(place.group);
      door = place.nodes.tailgate ?? null;
      for (const corner of corners) {
        const spot = place.spots.find(({ id }) => id === corner.id);
        if (spot) corner.hub.position.copy(spot.p);
        corner.height = corner.hub.position.y;
      }
      group.updateMatrixWorld(true);                   // nothing in the pack finds out by itself that it has moved, see standStill in place.js
    },
    /** The pack has one wheel. Gives every corner its own copy, and returns all meshes that a look has to dress. */
    share(meshes) {
      return meshes.flatMap(mesh => {
        mesh.userData.shadow = !!mesh.userData.afar;   // for that its simple shape is enough
        if (mesh.userData.node !== 'wheel') return [mesh];
        mesh.removeFromParent();
        return corners.map(({ axle, left }) => {
          const copy = new T.Mesh(mesh.geometry);
          copy.name = 'wheel';
          copy.userData = { ...mesh.userData };
          copy.layers.mask = mesh.layers.mask;
          copy.rotation.y = left ? Math.PI : 0;
          axle.add(copy);
          return copy;
        });
      });
    },
    /** Puts the car where drive.js says it is. */
    pose({ x, y, z, yaw, pitch, roll, steer, wheels, size = 1, flips }) {
      group.position.set(x, y + raised, z);
      group.rotation.set(pitch, yaw, roll);
      group.scale.copy(form).multiplyScalar(size);
      if (flips?.pitch || flips?.roll) {
        whole.copy(group.quaternion);
        group.position.add(middle.set(0, MIDDLE * size, 0).applyQuaternion(whole));
        group.quaternion.multiply(over.setFromEuler(turn.set(flips.pitch, 0, flips.roll)));
        group.position.sub(middle.set(0, MIDDLE * size, 0).applyQuaternion(group.quaternion));
      }
      corners.forEach(({ hub, axle, height, front }, i) => {
        hub.position.y = height + wheels[i].y;
        hub.rotation.y = front ? -steer : 0;            // steer counts to the right, turns count to the left
        axle.rotation.x = -wheels[i].spin;
      });
      group.updateMatrixWorld(true);
    },
    /** Squeezes the car like rubber, only to be seen: so many times as wide, as high and as long. Its wheels stay on the ground. */
    shape(wide = 1, high = 1, long = 1) { form.set(wide, high, long); },
    /** Lifts the car by so many meters, only to be seen: there is something under its wheels, like a skateboard. */
    lift(meters = 0) { raised = meters; },
    /** Opens the door at the back, 0 to 1. The spare wheel hangs on it. */
    gate(part) {
      if (part === open || !door) return;
      open = part;
      door.matrixAutoUpdate = true;                    // see standStill in place.js
      door.rotation.y = open * OPEN;
    },
    /** A second car that looks the same, for toys: { group, follow() }. Where it stands and how big it is depends only on its group. follow(): its wheels and its door do what those of the first car do. */
    twin() {
      const pairs = [], double = new T.Group(), copy = (from, to) => {
        for (const child of from.children) {
          const mine = child.isMesh ? new T.Mesh(child.geometry, child.material) : new T.Group();
          Object.assign(mine, { name: child.name, matrixAutoUpdate: false, renderOrder: child.renderOrder, frustumCulled: child.frustumCulled, onBeforeRender: child.onBeforeRender });
          // The first car may be far from the camera just now, and then it is drawn as one shape, see sight.js. This one can be anywhere, so it always consists of its pieces.
          if (child.userData.afar) mine.layers.set(MIRROR_LAYER); else mine.layers.mask = child.layers.mask || 1 << CLOSE_LAYER;
          mine.userData = { shadow: child.userData.shadow, moves: true };
          to.add(mine);
          pairs.push([child, mine]);
          copy(child, mine);
        }
      };
      copy(group, double);
      return {
        group: double,
        follow() { for (const [{ matrix, visible }, mine] of pairs) { mine.matrix.copy(matrix); mine.visible = visible; } },
      };
    },
  };
}
