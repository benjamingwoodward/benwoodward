// What stands between the eye and a point of the island: hills, walls and trees. Nothing is drawn or read back for this.
import { Vector3 } from 'three';
import { crownAt } from './solids.js';

/** camera: the eye. floor, solids: see drive.js. */
export function makeBehind({ camera, floor, solids }) {
  const eye = new Vector3(), point = new Vector3();

  /** Follows a line from the eye until it comes to land or to water, and leaves `point` there. The steps get longer on the way. */
  function follow(way, far, step) {
    for (let t = step; t < far; t += Math.max(step, t * .01)) {
      const { x, y, z } = point.copy(eye).addScaledVector(way, t);
      if (floor.height(x, z, y) > y) return 'land';
      if (floor.water(x, z, y) > 0) return 'water';
    }
  }

  /** Does a line go through the leaves of a tree, `t` meters from the eye? share: how much of them counts. The stem is there from the ground on. */
  const inLeaves = (tree, way, t, share) => [-.8, -.4, 0, .4, .8].some(k => {
    const { x, y, z } = point.copy(eye).addScaledVector(way, t + k * tree.crown);
    return y < tree.top && Math.hypot(x - tree.x, z - tree.z) < Math.max(crownAt(tree, y), .3) * share;
  });

  /** Does a wall or a tree stand between the eye and a point that is `far` meters away? What the point is part of, or lies on, does not count, nor what the eye is in, nor a thin post. */
  function blocks(solid, way, far) {
    const { x, z, ux, uz, half, radius, size, bottom, top, crown } = solid, dx = x - eye.x, dz = z - eye.z, level = way.x ** 2 + way.z ** 2, t = (dx * way.x + dz * way.z) / level;
    if (solid.off || size < .3 || Math.abs(dx * way.z - dz * way.x) > size * Math.sqrt(level)) return false;                    // it is far beside the line
    if (crown) return t > crown && t < far - crown && inLeaves(solid, way, t, .6);
    let from = 0, to = Infinity;
    const between = (at, along, reach) => { from = Math.max(from, (at - reach * Math.sign(along)) / along); to = Math.min(to, (at + reach * Math.sign(along)) / along); };
    between((bottom + top) / 2 - eye.y, way.y, (top - bottom) / 2);
    between(dx * ux + dz * uz, way.x * ux + way.z * uz, radius || half[0]);
    between(dz * ux - dx * uz, way.z * ux - way.x * uz, radius || half[1]);
    return from < to && from > .3 && to < far && from < far - .8;
  }

  return {
    /** Where the eye was when somebody looked, see look(), and where a line has ended, see follow(). */
    eye, point,
    /** The eye is where the camera is now. */
    look() { return eye.setFromMatrixPosition(camera.matrixWorld); },
    follow, inLeaves,
    /** Is this point behind a hill, a wall or a tree? */
    hidden(mark) {
      const far = mark.distanceTo(eye), way = new Vector3().subVectors(mark, eye).divideScalar(far);
      return follow(way, far - 1, 1.5) === 'land' || solids.all.some(solid => blocks(solid, way, far));
    },
  };
}
