// Sky and open sea lie all around the viewer, but a phone that is held upright shows a tenth of the horizon. So their strokes are cut into
// sectors, like a cake, and only the sectors that reach into the picture are drawn.
import * as T from 'three';
import { PAINT_LAYER } from './crowd.js';
import { QUAD } from './strokes.js';

const SECTORS = 8, WIDE = Math.PI * 2 / SECTORS;

/**
 * One mesh per sector, all of them in one object. Within a sector the strokes keep their order.
 * lists: for each attribute its name, four numbers per stroke, and true if they are bytes that stand for 0 to 1.
 * turn(i): where stroke number i is around the middle, in radians. ends(a): two corners of a sector whose side lies there. Four numbers each: a point and 1,
 * or a direction and 0. All strokes of a sector have to be between its four corners.
 */
export function cut(material, lists, turn, ends) {
  const cake = new T.Object3D(), parts = Array.from({ length: SECTORS }, () => []);
  for (let i = 0; i < lists[0][1].length / 4; i++) parts[(Math.floor(turn(i) / WIDE) + SECTORS) % SECTORS].push(i);
  parts.forEach((part, s) => {
    if (!part.length) return;
    const geometry = new T.InstancedBufferGeometry(), mesh = new T.Mesh(geometry, material);
    geometry.index = QUAD.index;
    geometry.setAttribute('position', QUAD.attributes.position);
    for (const [name, all, bytes] of lists) {
      const own = new all.constructor(part.length * 4);
      part.forEach((i, to) => own.set(all.subarray(i * 4, i * 4 + 4), to * 4));
      geometry.setAttribute(name, new T.InstancedBufferAttribute(own, 4, bytes));
    }
    mesh.userData.corners = [...ends(s * WIDE), ...ends((s + 1) * WIDE)];
    mesh.frustumCulled = false;
    mesh.layers.set(PAINT_LAYER);                      // not in the mirror
    cake.add(mesh);
  });
  return cake;
}

const view = new T.Matrix4();
/**
 * Shows the sectors that reach into the picture. wide, high: the shader leaves out strokes whose middle is farther to the side, or farther up or down.
 * 1 is the edge of the picture. long: so much farther to the side for every meter between the stroke and the middle of the cake.
 */
export function showSectors(cake, camera, wide, high, long = 0) {
  const { elements: e } = view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  for (const mesh of cake.children) {
    const { corners: c } = mesh.userData;
    let out = 31;                                      // one bit for each side that all corners are beyond: behind, left, right, below and above
    for (let i = 0; i < c.length; i += 4) {
      const [x, y, , w] = [0, 1, 2, 3].map(k => e[k] * c[i] + e[k + 4] * c[i + 1] + e[k + 8] * c[i + 2] + e[k + 12] * c[i + 3]);
      const side = w * wide + long * Math.hypot(c[i], c[i + 2]), end = w * high;
      out &= (w < 0) | (x < -side) << 1 | (x > side) << 2 | (y < -end) << 3 | (y > end) << 4;
    }
    mesh.visible = !out;
  }
}
