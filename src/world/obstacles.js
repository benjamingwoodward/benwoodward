// What stands between the camera and the car: walls and roofs, hills, trees and posts. The camera asks before it goes somewhere.
import { crownAt, outline } from './solids.js';

const STEP = .55;                                      // meters between two looks along the way
const THIN = .4;                                       // what does not reach further than this from its middle hides only a stripe
const LEAVES = 1;                                      // so many meters of leaves hide two thirds of what is behind them
const CAR = .95;                                       // half the width of the car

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
          if (solid.off || py < solid.bottom || py > solid.top + .4) continue;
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
     * How much of the picture trees and posts cover that stand right in front of the camera: 0 to 1.
     * yaw: where the camera at (x, y, z) looks. half: half the width of what it sees, one meter away.
     */
    foreground(x, y, z, yaw, half) {
      const ux = -Math.sin(yaw), uz = -Math.cos(yaw);
      let covered = 0;
      for (const solid of solids.near(x, z)) {
        if (solid.off || y < solid.bottom || y > solid.top) continue;
        const thick = Math.max(solid.half[0], solid.half[1], solid.radius);
        if (thick > THIN) continue;                    // houses may frame the picture
        const reach = solid.crown ? Math.max(crownAt(solid, y), thick) : thick, dx = solid.x - x, dz = solid.z - z, away = dx * ux + dz * uz;
        if (away > -reach && Math.abs(dx * uz - dz * ux) - reach < Math.max(away, 0) * half) covered += Math.min(reach / (Math.max(away, .3) * half), 1);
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
