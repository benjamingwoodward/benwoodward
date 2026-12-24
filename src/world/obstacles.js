// What stands between the camera and the car: walls and roofs, hills, trees and posts. The camera asks before it goes somewhere.
import { crownAt, outline } from './solids.js';

const STEP = .55;                                      // meters between two looks along the way
const THIN = .4;                                       // what does not reach further than this from its middle hides only a stripe
const ABOVE_IT = .4, SOON = .75;                       // this high above a wall the view is free, and from this height on the camera begins to rise, so that it never sinks into one
const RISE = 1.2, AT_THE_END = .8;                     // to look over a low wall, the camera rises this much at most, but less over what is close to itself
const LOW = .8, SLIM = .5;                             // a wall is low if it reaches no more than this above the point of the car. What is higher and not slim may well have a roof
const LEAVES = 1;                                      // so many meters of leaves hide two thirds of what is behind them
const CAR = .95;                                       // half the width of the car
const ROOM = .75, TIGHT = .25;                         // so many meters the camera stays away from walls, because roofs stick out over them, and closer than that they are in its way
const BESIDE = 1.1;                                    // nothing below asks for more room beside the line than this
const CLOSE = 2.5;                                     // what is farther away than this may frame the picture
const COLUMNS = [-.6, 0, .6];                          // where in the picture it looks for close walls and roofs, from the middle (0) to a side (1)
const BELOW = .6, ABOVE = .2;                          // how much of the picture lies below and above the horizon, one meter away
const EAVES = .45, SNOW = .6;                          // roofs reach farther out than their walls, and higher
const BERTH = 1.1, PASSES = .5;                        // so many meters a way that is planned ahead stays away from the ground, from walls and roofs, and from trees and posts
const ENDS = .1, CLOSER = .35;                         // on the first and the last part of such a way, where others have put the camera, so much of the usual room is enough
const NEAR = 1, TOUCHES = 10;                          // what a point of such a way costs that does not have enough room, and one that has not even that much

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
  const spot = {}, answer = { free: 1, clear: 1, hidden: 0, over: 0 }, few = [];

  /**
   * Puts everything into `few` that can be in the way on a line at all: it begins at (x, z), runs `far` meters along (ux, uz), and stays between the
   * heights low and high. Most of what stands in a square cannot. Returns how many there are.
   */
  function sift(square, x, z, ux, uz, far, low, high) {
    let count = 0;
    for (const solid of square) {
      const dx = solid.x - x, dz = solid.z - z, reach = solid.size + BESIDE, along = dx * ux + dz * uz;
      if (along < -reach || along > far + reach || Math.abs(dx * uz - dz * ux) > reach || high < solid.bottom - .3 || low > solid.top + SOON) continue;
      few[count++] = solid;
    }
    return count;
  }

  /** Does something stand here, or so close that a way that is planned ahead should lead around it? room: less than 1 where it may pass closer than usual. */
  function blocked(x, y, z, room = 1) {
    const berth = BERTH * room, passes = PASSES * room;
    if (y < ground.height(x, z) + berth) return true;
    for (const solid of solids.near(x, z)) {
      if (solid.off || y < solid.bottom - berth || y > solid.top + berth) continue;
      if (solid.crown && (x - solid.x) ** 2 + (z - solid.z) ** 2 < (crownAt(solid, y) + passes) ** 2) return true;
      if (outline(solid, x, z, spot).gap < (Math.max(solid.half[0], solid.half[1], solid.radius) > THIN ? berth : passes)) return true;
    }
    return false;
  }

  return {
    /**
     * Looks from a point of the car to a camera that is (dx, dy, dz) away from it. The answer is always the same object:
     *   free    how much of the way, seen from the car, has no wall in it or close beside it: 0 to 1
     *   clear   the same, but only a wall that really is in the way counts
     *   hidden  how much of the car is behind leaves and posts: 0 to 1
     *   over    how much higher the camera must be to look over what is just a little too high
     */
    between(x, y, z, dx, dy, dz) {
      const far = Math.sqrt(dx * dx + dz * dz), steps = Math.ceil(far / STEP), step = far / steps, ux = dx / far, uz = dz / far;
      let leaves = 0, open = 1, here = null, count = 0;
      answer.free = answer.clear = 1; answer.over = 0;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps, px = x + dx * t, py = y + dy * t, pz = z + dz * t, square = solids.near(px, pz);
        if (square !== here) { here = square; count = sift(square, x, z, ux, uz, far, Math.min(y, y + dy), Math.max(y, y + dy)); }
        const wide = CAR * (1 - t) + .1;               // what is this far beside the line still hides a part of the car
        let inLeaves = false;
        for (let k = 0; k < count; k++) {
          const solid = few[k], above = py - solid.top;
          if (solid.off || py < solid.bottom - .3 || above > SOON) continue;
          const reach = Math.max(solid.half[0], solid.half[1], solid.radius);
          if (solid.crown && !inLeaves) { const crown = crownAt(solid, py); inLeaves = crown > 0 && (px - solid.x) ** 2 + (pz - solid.z) ** 2 < (crown + wide * .5) ** 2; }
          if (reach > THIN) {
            const { gap } = outline(solid, px, pz, spot), first = answer.free === 1;
            if (gap >= .12 + ROOM * t * t) continue;
            const noRoof = solid.top < y + LOW || Math.min(solid.half[0], solid.half[1]) < SLIM, most = noRoof ? t < AT_THE_END ? RISE : ABOVE_IT : 0;
            if ((ABOVE_IT - above) / t < most) { if (first) answer.over = Math.max(answer.over, (SOON - above) / t); continue; }
            if (first) { answer.free = (i - 1) / steps; answer.hidden = 1 - open * Math.exp(-leaves / LEAVES); }
            if (gap < .12 + TIGHT * t * t) { answer.clear = (i - 1) / steps; return answer; }
          } else if (above < ABOVE_IT && Math.abs((solid.x - px) * ux + (solid.z - pz) * uz) <= step / 2) {        // this is the step that passes the post
            const beside = Math.abs((solid.x - px) * uz - (solid.z - pz) * ux);
            if (beside < wide + reach) open *= 1 - Math.min(reach / wide, 1);
          }
        }
        if (inLeaves) leaves += step;
      }
      if (answer.free === 1) answer.hidden = 1 - open * Math.exp(-leaves / LEAVES);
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

    /** Is the camera inside a wall here, or so close to one that it would look into it? */
    inWall(x, y, z) {
      for (const solid of solids.near(x, z)) {
        if (solid.off || y < solid.bottom - .3 || y > solid.top + ABOVE_IT || Math.max(solid.half[0], solid.half[1], solid.radius) <= THIN) continue;
        if (outline(solid, x, z, spot).gap < .12 + TIGHT) return true;
      }
      return false;
    },

    blocked,

    /** What it costs a way that is planned ahead to lead through this point: nothing if there is enough room. t: how much of the way is over there, 0 to 1. */
    toll(x, y, z, t) {
      const room = Math.min(t, 1 - t) < ENDS ? CLOSER : 1;
      return !blocked(x, y, z, room) ? 0 : room === CLOSER || blocked(x, y, z, CLOSER) ? TOUCHES : NEAR;
    },

    /** How much higher the camera must be so that no hill is in the way. */
    hill(x, y, z, dx, dy, dz) {
      let more = Math.max(ground.height(x + dx, z + dz) + 1.3 - (y + dy), 0);
      for (let t = .3; t < 1; t += .14) more = Math.max(more, (ground.height(x + dx * t, z + dz * t) + .5 - (y + dy * t)) / t);
      return more;
    },
  };
}
