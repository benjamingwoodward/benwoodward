// All strokes that were found in advance: packs them for the graphics card and draws fewer of them from far away.
import * as T from 'three';
import { QUAD, strokeMaterial } from './strokes.js';

/** Strokes live here, so that the mirrored picture can leave them out. */
export const PAINT_LAYER = 2;

const SQUARE = 20;                                     // meters. Strokes that stand still are drawn in squares of this size

export function makeCrowd(kit) {
  const group = new T.Group(), material = strokeMaterial(kit), chunks = [], ball = new T.Sphere();
  group.name = 'strokes';

  return {
    group,
    /**
     * Adds a finished collection. parent: the mesh it belongs to, or nothing for strokes in island coordinates.
     * In every square the strokes that are seen from farthest away come first, so distance only shortens the list.
     */
    add({ count, places, bytes, turns }, parent = null) {
      if (!count) return;
      const square = k => Math.floor(places[k * 4] / SQUARE) * 4096 + Math.floor(places[k * 4 + 2] / SQUARE);
      const key = new Float64Array(count), order = new Uint32Array(count), P = new Float32Array(count * 4), B = new Uint8Array(count * 16), D = new Int8Array(count * 8);
      for (let k = 0; k < count; k++) { order[k] = k; key[k] = square(k) * 65536 - Math.min(places[k * 4 + 3] * 16, 65000); }
      order.sort((a, b) => key[a] - key[b]);
      order.forEach((o, k) => {
        P.set(places.subarray(o * 4, o * 4 + 4), k * 4);
        B.set(bytes.subarray(o * 16, o * 16 + 16), k * 16);
        D.set(turns.subarray(o * 8, o * 8 + 8), k * 8);
      });
      const buffers = [[P, 4], [B, 16], [D, 8]].map(([array, stride]) => new T.InstancedInterleavedBuffer(array, stride)), point = new T.Vector3();
      for (let from = 0, to; from < count; from = to) {
        const id = square(order[from]), geometry = new T.InstancedBufferGeometry(), box = new T.Box3();
        for (to = from + 1; to < count && square(order[to]) === id;) to++;
        const part = (name, buffer, offset, whole) => geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, from * buffer.stride + offset, whole));
        geometry.index = QUAD.index;
        geometry.setAttribute('position', QUAD.attributes.position);
        part('aAt', buffers[0], 0, false);
        ['aShape', 'aTint', 'aSky', 'aLamp'].forEach((name, k) => part(name, buffers[1], k * 4, true));
        part('aN', buffers[2], 0, true);
        part('aD', buffers[2], 4, true);
        for (let k = from; k < to; k++) box.expandByPoint(point.fromArray(P, k * 4));
        geometry.boundingSphere = box.getBoundingSphere(new T.Sphere());
        geometry.boundingSphere.radius += .6;
        const mesh = new T.Mesh(geometry, material);
        mesh.name = 'strokes';
        mesh.userData = { shadow: false, reach: P.subarray(from * 4, to * 4), total: to - from };
        mesh.layers.set(PAINT_LAYER);
        (parent ?? group).add(mesh);
        mesh.updateMatrixWorld(true);
        chunks.push(mesh);
      }
    },
    /** Shortens every list to what can be seen from here. px: size on the screen of one meter at one meter distance. Returns the number of strokes. */
    update({ position }, px) {
      let sum = 0;
      for (const mesh of chunks) {
        ball.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
        const { reach, total } = mesh.userData, distance = Math.max(ball.center.distanceTo(position) - ball.radius, .3) / px;
        let low = 0, high = total;
        while (low < high) { const middle = (low + high) >> 1; if (reach[middle * 4 + 3] > distance) low = middle + 1; else high = middle; }
        mesh.geometry.instanceCount = low;
        mesh.visible = low > 0;
        sum += low;
      }
      return sum;
    },
    quality() {},
    dispose() { for (const mesh of chunks) mesh.geometry.dispose(); material.dispose(); },
  };
}
