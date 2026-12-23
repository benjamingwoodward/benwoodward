// The car that can be seen: a body on four wheels that follows the numbers from drive.js.
import * as T from 'three';

const CORNERS = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'];      // the same order as in drive.js
const isLeft = id => id.endsWith('l');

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

  let geometries = [], light = false;
  /** Every piece of the car has a second, shorter list of triangles, see lighten in afar.js. */
  const choose = () => { for (const g of geometries) { const { whole } = g.userData; if (light) g.setDrawRange(whole, g.index.count - whole); else g.setDrawRange(0, whole); } };

  return {
    group,
    /** level: 0 to 3, how much the device can do. */
    quality(level) { light = level < 2; choose(); },
    /** place is the pack of the car, built by makePlace. */
    fill(place) {
      group.add(place.group);
      for (const corner of corners) {
        const spot = place.spots.find(({ id }) => id === corner.id);
        if (spot) corner.hub.position.copy(spot.p);
        corner.height = corner.hub.position.y;
      }
    },
    /** The pack has one wheel. Gives every corner its own copy, and returns all meshes that a look has to dress. */
    share(meshes) {
      geometries = meshes.filter(({ userData }) => !userData.afar).map(({ geometry }) => geometry);
      choose();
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
    pose({ x, y, z, yaw, pitch, roll, steer, wheels }) {
      group.position.set(x, y, z);
      group.rotation.set(pitch, yaw, roll);
      corners.forEach(({ hub, axle, height, front }, i) => {
        hub.position.y = height + wheels[i].y;
        hub.rotation.y = front ? -steer : 0;            // steer counts to the right, turns count to the left
        axle.rotation.x = -wheels[i].spin;
      });
      group.updateMatrixWorld(true);
    },
  };
}
