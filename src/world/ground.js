// The ground of the island: its heights, to drive on, and a mesh, to look at.
import * as T from 'three';
import { PATCH_COUNT } from './patches.js';
import { heightReader } from './unpack.js';

const PARTS = 16; // the shadow draws the ground in so many parts

function geometryOf({ position, normal, slope, collapse, index }) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3, true));
  geometry.setAttribute('slope', new T.BufferAttribute(slope, 3, true));
  geometry.setAttribute('collapse', new T.BufferAttribute(collapse, 4));
  geometry.setIndex(new T.BufferAttribute(index, 1));
  geometry.computeBoundingBox();
  return geometry;
}

/** The first `count` patches as a few meshes that share their numbers with the ground, for whoever does not draw all of it at once. */
function partsOf(ground, count) {
  const { position } = ground.geometry.attributes;
  return Array.from({ length: PARTS }, (_, k) => {
    const first = ground.getGeometryRangeAt(Math.round((k * count) / PARTS)),
      last = ground.getGeometryRangeAt(Math.round(((k + 1) * count) / PARTS) - 1),
      geometry = new T.BufferGeometry();
    geometry.setAttribute('position', position);
    geometry.setIndex(ground.geometry.index);
    geometry.setDrawRange(first.start, last.start + last.count - first.start);
    geometry.userData.whole = geometry.drawRange.count;
    return new T.Mesh(geometry);
  });
}

/**
 * info: island.json. land: from the background worker, { heights, patches, survey }, see patches.js and look/survey.js.
 * Returns { info, heights, height(x, z), survey, mesh, parts, choose }. The look gives the mesh its material. parts: see partsOf.
 */
export function makeGround(info, { heights, patches, survey }, phone = false) {
  const count = patches.length,
    shapes = [...patches.map(({ fine }) => fine), ...patches.map(({ rough }) => rough)];
  if (phone) for (const patch of patches) shapes.push(patch.horizon);
  const sum = (name) => shapes.reduce((n, shape) => n + shape[name].length, 0);
  const mesh = new T.BatchedMesh(shapes.length, sum('position') / 3, sum('index')),
    boxes = [];
  mesh.colorTexture = null; // three.js asks for a field of this name, and as long as there is none it looks for the shader again in every picture
  for (const shape of shapes) {
    const geometry = geometryOf(shape);
    mesh.addInstance(mesh.addGeometry(geometry));
    boxes.push(geometry.boundingBox);
  }
  mesh.sortObjects = false;
  mesh.name = 'ground';

  // Blend while the finer mesh is still visible. At the switch its vertices
  // already coincide with the next level. Shared edges never move.
  const blends = new Float32Array(PATCH_COUNT);
  const obscured = new Uint8Array(count);
  /** Up to `far` meters from the eye a patch is drawn with all its triangles, from there on with few. hidden(box): nobody sees this one. */
  const choose = (eye, far, hidden) => {
    for (let i = 0; i < count; i++) {
      const distance = boxes[i].distanceToPoint(eye),
        near = distance < far;
      if (hidden) obscured[i] = +hidden(boxes[i]);
      const seen = !obscured[i];
      blends[i] = near
        ? T.MathUtils.smoothstep(distance, far - 14, far)
        : phone
          ? T.MathUtils.smoothstep(distance, 68, 90)
          : 0;
      const horizon = phone && !near && distance > 90;
      mesh.setVisibleAt(i, seen && near);
      mesh.setVisibleAt(count + i, seen && !near && !horizon);
      if (phone) mesh.setVisibleAt(2 * count + i, seen && horizon);
    }
  };
  choose(new T.Vector3(), Infinity);
  return {
    info,
    heights,
    height: heightReader(info, heights),
    survey,
    mesh,
    blends,
    parts: partsOf(mesh, count),
    choose,
  };
}
