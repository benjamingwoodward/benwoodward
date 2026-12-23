// What stands between the camera and the car: walls and roofs, hills, trees and posts. The camera asks before it goes somewhere.
import { crownAt, outline } from './solids.js';

const STEP = .55;                                      // meters between two looks along the way
const THIN = .4;                                       // what does not reach further than this from its middle hides only a stripe
const LEAVES = 1;                                      // so many meters of leaves hide two thirds of what is behind them
const CAR = .95;                                       // half the width of the car
const CLOSE = 2.5;                                     // what is farther away than this may frame the picture
const COLUMNS = [-.6, 0, .6];                          // where in the picture it looks for close walls and roofs, from the middle (0) to a side (1)
const BELOW = .6, ABOVE = .2;                          // how much of the picture lies below and above the horizon, one meter away
const EAVES = .45, SNOW = .6;                          // roofs reach farther out than their walls, and higher

/** Where a line runs through a solid, seen from above: from and to count in steps of (ux, uz). It misses the solid if from is not less than to. */
function crossing({ x, z, ux: ax, uz: az, half, radius }, px, pz, ux, uz, out) {
  const dx = px - x, dz = pz - z;
  out.from = 0;
  out.to = Infinity;
  for (let side = 0; side < 2; side++) {
    const at = side ? dz * ax - dx * az : dx * ax + dz * az, speed = side ? uz * ax - ux * az : ux * ax + uz * az, reach = (radius || half[side]) + EAVES;
    out.from = Math.max(out.from, Math.min((-reach - at) / speed, (reach - at) / speed));
    out.to = Math.min(out.to, Math.max((-reach - at) / speed, (reach - at) / speed));
  }
}

export function makeObstacles({ ground, solids }) {
  const spot = {}, answer = { free: 1, hidden: 0 };

  return {
    /**
     * Looks from a point of the car to a camera that is (dx, dy, dz) away from it. The answer is always the same object:
     *   free    how much of the way, seen from the car, has no wall in it: 0 to 1
     *   hidden  how much of the car is behind leaves and posts: 0 to 1
     */
    between(x, y, z, dx, dy, dz) {
      const far = Math.hypot(dx, dz), steps = Math.ceil(far / STEP), step = far / steps, ux = dx / far, uz = dz / far;
      let leaves = 0, open = 1;
      answer.free = 1;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, px = x + dx * t, py = y + dy * t, pz = z + dz * t;
        const room = .12 + .75 * t * t;                // the camera needs more room than the line of sight, because roofs stick out over walls
        const wide = CAR * (1 - t) + .1;               // what is this far beside the line still hides a part of the car
        let inLeaves = false;
        for (const solid of solids.near(px, pz)) {
          if (solid.off || py < solid.bottom - .3 || py > solid.top + .4) continue;
          const reach = Math.max(solid.half[0], solid.half[1], solid.radius);
          if (solid.crown && !inLeaves) { const crown = crownAt(solid, py); inLeaves = crown > 0 && Math.hypot(px - solid.x, pz - solid.z) < crown + wide * .5; }
          if (reach > THIN) {
            if (outline(solid, px, pz, spot).gap < room) { answer.free = (i - 1) / steps; answer.hidden = 1 - open * Math.exp(-leaves / LEAVES); return answer; }
          } else if (Math.abs((solid.x - px) * ux + (solid.z - pz) * uz) <= step / 2) {                   // this is the step that passes the post
            const beside = Math.abs((solid.x - px) * uz - (solid.z - pz) * ux);
            if (beside < wide + reach) open *= 1 - Math.min(reach / wide, 1);
          }
        }
        if (inLeaves) leaves += step;
      }
      answer.hidden = 1 - open * Math.exp(-leaves / LEAVES);
      return answer;
    },

    /**
     * How much of the picture is covered by what is right in front of the camera or just below it: 0 to 1.
     * yaw: where the camera at (x, y, z) looks. half: half the width of what it sees, one meter away.
     */
    foreground(x, y, z, yaw, half) {
      const ux = -Math.sin(yaw), uz = -Math.cos(yaw);
      let covered = 0;
      for (const solid of solids.near(x, z)) {
        if (solid.off || y < solid.bottom) continue;
        const thick = Math.max(solid.half[0], solid.half[1], solid.radius);
        if (thick > THIN) {                            // a wall or a roof: it covers everything below its far edge
          const drop = y - solid.top - SNOW;
          for (const column of COLUMNS) {
            crossing(solid, x, z, ux - uz * column * half, uz + ux * column * half, spot);
            if (spot.from > CLOSE || spot.from >= spot.to) continue;
            const edge = drop / (drop > 0 ? spot.to : spot.from);
            covered += Math.min(Math.max((BELOW - edge) / (BELOW + ABOVE), 0), 1) / COLUMNS.length;
          }
        } else if (y < solid.top) {                    // a trunk with its leaves, or a post
          const reach = solid.crown ? Math.max(crownAt(solid, y), thick) : thick, dx = solid.x - x, dz = solid.z - z, away = dx * ux + dz * uz;
          if (away > -reach && Math.abs(dx * uz - dz * ux) - reach < Math.max(away, 0) * half) covered += Math.min(reach / (Math.max(away, .3) * half), 1);
        }
      }
      return Math.min(covered, 1);
    },

    /** How much higher the camera must be so that no hill is in the way. */
    hill(x, y, z, dx, dy, dz) {
      let more = Math.max(ground.height(x + dx, z + dz) + 1.3 - (y + dy), 0);
      for (let t = .3; t < 1; t += .14) more = Math.max(more, (ground.height(x + dx * t, z + dz * t) + .5 - (y + dy * t)) / t);
      return more;
    },
  };
}
