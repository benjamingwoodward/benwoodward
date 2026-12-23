// The car that can be seen: a body on four wheels that follows the numbers from drive.js.
import * as T from 'three';

const CORNERS = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'];      // the same order as in drive.js
const LAMPS = ['head', 'brake', 'reverse', 'blink_l', 'blink_r'];      // glass that lies on the body, so it throws no shadow of its own

export function makeCar() {
  const group = new T.Group();
  group.name = 'car';
  group.rotation.order = 'YXZ';
  const corners = CORNERS.map(id => {
    const hub = new T.Group(), axle = new T.Group();
    hub.name = id;
    hub.add(axle);
    group.add(hub);
    return { id, hub, axle, height: 0, left: id.endsWith('l'), front: id.startsWith('wheel_f') };
  });

  return {
    group,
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
      return meshes.flatMap(mesh => {
        if (LAMPS.includes(mesh.userData.node)) mesh.userData.shadow = false;
        if (mesh.userData.node !== 'wheel') return [mesh];
        mesh.removeFromParent();
        return corners.map(({ axle, left }) => {
          const copy = new T.Mesh(mesh.geometry);
          copy.name = 'wheel';
          copy.userData = { ...mesh.userData };
          copy.layers.mask = mesh.layers.mask;
          copy.rotation.y = left ? Math.PI : 0;        // the outside of the wheel looks outward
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
