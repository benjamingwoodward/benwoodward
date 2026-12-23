// Simple trees for the plain look: a few cones or a round crown on a trunk, all of one kind drawn at once per place.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const WOOD = [.16, .11, .08], BIRCH = [.62, .58, .52], SPRUCE = [.045, .10, .07], LEAF = [.16, .24, .06], AUTUMN = [.52, .24, .05], SNOW = [.82, .87, .95];

/** Gives a shape one color, and a second one for faces that look up. */
function painted(geometry, color, top = color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const { count } = g.attributes.position, c = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) c.set(g.attributes.normal.getY(i) > .45 ? top : color, i * 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  return g;
}

/** Trees of height 1, with and without snow. */
function shapeOf(kind, snow) {
  const cap = snow ? SNOW : undefined, trunk = (color, height, r) => painted(new T.CylinderGeometry(r * .5, r, height, 6).translate(0, height / 2, 0), color);
  if (kind === 'spruce') return mergeGeometries([trunk(WOOD, .3, .03), ...[[.24, .52, .16], [.19, .44, .42], [.13, .36, .66]].map(([r, h, y]) => painted(new T.ConeGeometry(r, h, 8).translate(0, y + h / 2 - .02, 0), SPRUCE, cap))]);
  if (kind === 'pine') return mergeGeometries([trunk(WOOD, .7, .028), ...[[0, .72, 0, 1], [.11, .60, .05, .7], [-.10, .64, -.06, .75], [.02, .86, -.03, .7]].map(([x, y, z, k]) => painted(new T.IcosahedronGeometry(.19 * k, 1).scale(1.15, .62, 1.15).translate(x, y, z), SPRUCE, cap))]);
  if (kind === 'bare') return mergeGeometries([trunk(WOOD, .95, .022), ...[0, 1, 2, 3, 4].map(i => painted(new T.CylinderGeometry(.003, .012, .42, 4).translate(0, .21, 0).rotateZ(.7).rotateY(i * 2.4).translate(0, .38 + i * .09, 0), WOOD, cap))]);
  const leaves = kind === 'birch' ? LEAF : AUTUMN, wide = kind === 'birch' ? .2 : .3;
  return mergeGeometries([trunk(kind === 'birch' ? BIRCH : WOOD, .5, .025), ...[[0, .66, 0, 1], [.12, .54, .08, .7], [-.11, .57, -.1, .72]].map(([x, y, z, k]) => painted(new T.IcosahedronGeometry(wide * k, 1).scale(1, 1.25, 1).translate(x, y, z), snow ? SNOW : leaves))]);
}

export function makeTrees({ sight }, material) {
  const group = new T.Group(), shapes = {}, made = [];
  group.name = 'trees';
  const paint = material(`attribute vec3 color; varying vec3 vP, vN, vC; varying float vUp;
    void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vC = color; vUp = position.y; gl_Position = projectionMatrix * viewMatrix * w; }`, `
    varying vec3 vP, vN, vC; varying float vUp; void main() { vec3 sky = vec3(.55 + .45 * vUp); put(fogged(vC * arriving(vP, normalize(vN), sky, vec3(.02)), vP), 1.); }`);
  return {
    group,
    /** One mesh per kind of tree in this place. */
    plant({ place, trees }) {
      const kinds = {};
      for (const tree of trees) (kinds[tree.kind + (tree.snow ? '-snow' : '')] ??= []).push(tree);
      for (const [key, list] of Object.entries(kinds)) {
        const mesh = new T.InstancedMesh(shapes[key] ??= shapeOf(list[0].kind, list[0].snow), paint, list.length), one = new T.Object3D(), box = new T.Box3();
        list.forEach(({ x, y, z, h, seed }, i) => {
          one.position.set(x, y - .05, z); one.rotation.y = seed * 6.3; one.scale.setScalar(h); one.updateMatrix();
          mesh.setMatrixAt(i, one.matrix);
          box.expandByPoint(new T.Vector3(x - 2, y, z - 2)).expandByPoint(new T.Vector3(x + 2, y + h, z + 2));
        });
        mesh.name = `trees ${place.name}`;
        mesh.computeBoundingSphere();
        group.add(mesh);
        made.push(mesh);
        sight.watch(mesh, box);
      }
    },
    dispose() { paint.dispose(); for (const shape of Object.values(shapes)) shape.dispose(); for (const mesh of made) { sight.forget(mesh); mesh.dispose(); } },
  };
}
