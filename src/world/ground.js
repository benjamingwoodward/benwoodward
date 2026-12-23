// The ground of the island: its heights, to drive on, and a mesh, to look at.
import * as T from 'three';
import { heightReader } from './unpack.js';

function geometryOf({ position, normal, index }) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geometry.setIndex(new T.BufferAttribute(index, 1));
  geometry.computeBoundingBox();
  return geometry;
}

/**
 * info: island.json. land: from the background worker, { heights, patches }, see patches.js.
 * Returns { info, heights, height(x, z), mesh, choose }. The look gives the mesh its material.
 */
export function makeGround(info, { heights, patches }) {
  const count = patches.length, shapes = [...patches.map(({ fine }) => fine), ...patches.map(({ rough }) => rough)];
  const sum = (list, name) => list.reduce((n, shape) => n + shape[name].length, 0), whole = sum(shapes.slice(0, count), 'index');
  const mesh = new T.BatchedMesh(shapes.length, sum(shapes, 'position') / 3, sum(shapes, 'index')), boxes = [];
  for (const shape of shapes) {
    const geometry = geometryOf(shape);
    mesh.addInstance(mesh.addGeometry(geometry));
    boxes.push(geometry.boundingBox);
  }
  mesh.geometry.setDrawRange(0, whole);                // whoever draws the ground in one go, like the shadow, takes the fine patches
  mesh.geometry.userData.whole = whole;
  mesh.sortObjects = false;
  mesh.name = 'ground';

  /** Up to `far` meters from the eye a patch is drawn with all its triangles, from there on with few. */
  const choose = (eye, far) => {
    for (let i = 0; i < count; i++) {
      const near = boxes[i].distanceToPoint(eye) < far;
      mesh.setVisibleAt(i, near);
      mesh.setVisibleAt(count + i, !near);
    }
  };
  choose(new T.Vector3(), Infinity);
  return { info, heights, height: heightReader(info, heights), mesh, choose };
}
