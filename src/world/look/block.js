// Strokes are drawn in blocks of 64 or less, all blocks of one kind with a single call. A block is one instance of a small mesh: a few rectangles,
// each of which knows its number. Which strokes those are is said by a few numbers per block.
import * as T from 'three';

/** Strokes in one block, at most. */
export const BLOCK = 64;

const corners = [], index = [];
for (let i = 0; i < BLOCK; i++) {
  for (const [x, y] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) corners.push(x, y, i);
  index.push(...[0, 1, 3, 0, 2, 3].map(k => i * 4 + k));     // both triangles start and end at the same corner, see `leads` in strokes.js
}

/**
 * A mesh that draws a list of blocks. name: the attribute with the numbers of a block. Numbers: the kind of array, size: how many per block,
 * most: how many blocks at once. strokes: in one block. Three lists take turns, so that the graphics card can still read the last one while the next is written.
 */
export function makeBlocks(material, name, Numbers, size, most, strokes = BLOCK) {
  const position = new T.Float32BufferAttribute(corners, 3), order = new T.Uint16BufferAttribute(index.slice(0, strokes * 6), 1);
  const lists = Array.from({ length: 3 }, () => {
    const geometry = new T.InstancedBufferGeometry(), blocks = new T.InstancedBufferAttribute(new Numbers(most * size), size).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position', position);
    geometry.setAttribute(name, blocks);
    geometry.setIndex(order);
    geometry.instanceCount = 0;
    return { geometry, blocks };
  });
  const mesh = new T.Mesh(lists[0].geometry, material);
  mesh.frustumCulled = false;
  mesh.userData.shadow = false;
  let turn = 0;
  return {
    mesh, most,
    /** The numbers of the next list. Fill them in, then call show(how many blocks). */
    next() { turn = (turn + 1) % 3; return lists[turn].blocks.array; },
    show(count) {
      const { geometry, blocks } = lists[turn];
      if (count) {
        blocks.clearUpdateRanges();
        blocks.addUpdateRange(0, count * size);
        blocks.needsUpdate = true;
      }
      geometry.instanceCount = count;
      mesh.geometry = geometry;
      mesh.visible = count > 0;
    },
    dispose() { for (const { geometry } of lists) geometry.dispose(); },
  };
}

const SHELVES = 96, shelf = new Uint32Array(SHELVES + 1), shelfOf = far => Math.min(SHELVES - 1, Math.log2(far + 1) * 13 | 0);
/** The numbers 0 to count - 1 in `order`, the nearest first. Near and far need no exact order, so they are only sorted into shelves. */
export function nearestFirst(far, count, order) {
  shelf.fill(0);
  for (let i = 0; i < count; i++) shelf[shelfOf(far[i]) + 1]++;
  for (let i = 0; i < SHELVES; i++) shelf[i + 1] += shelf[i];
  for (let i = 0; i < count; i++) order[shelf[shelfOf(far[i])]++] = i;
}

const frustum = new T.Frustum(), view = new T.Matrix4();
/**
 * The sides of what the camera sees, four numbers each: left, right, below, above and behind. The far end does not matter. They stand a little outside
 * of the picture, because strokes grow with the distance, and stick out of their chunk then.
 */
export function sidesOf(camera, sides) {
  const { elements: e } = view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  for (let i = 0; i < 16; i += 4) { e[i] *= .98; e[i + 1] *= .98; }
  frustum.setFromProjectionMatrix(view);
  frustum.planes.forEach(({ normal, constant }, i) => { const k = [0, 1, 2, 3, -1, 4][i] * 4; if (k >= 0) { sides[k] = normal.x; sides[k + 1] = normal.y; sides[k + 2] = normal.z; sides[k + 3] = constant; } });
  return sides;
}
/** Is a ball completely out of the picture? */
export function outside(sides, x, y, z, radius) {
  for (let k = 0; k < 20; k += 4) if (sides[k] * x + sides[k + 1] * y + sides[k + 2] * z + sides[k + 3] < -radius) return true;
  return false;
}
