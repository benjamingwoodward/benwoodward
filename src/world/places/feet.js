// How reindeer get around, at a walk or a trot: past the trees, never onto the road, and home again.
import { outline } from '../solids.js';
import { smooth } from './motion.js';
import { away, clamp, heading, wrap } from './senses.js';

const LEGS = { leg_fl: 1, leg_br: 1, leg_fr: -1, leg_bl: -1 };                  // the legs move in pairs, crosswise
const BENDS = [0, .5, -.5, 1, -1, 1.5, -1.5];          // radians: which ways it tries when something stands in its way
const PATIENCE = 5;                                    // seconds longer than twice the time it should take, then it gives up on a goal

/** Tells whether somebody may stand here: not on the road, on ice or on a bridge (a track of dirt is fine), not at the edge of the water, and not in a tree or in another animal. */
export function makeWalkable({ stage: { ground, known }, road, solids, list }) {
  const decks = known.flatMap(({ floors }) => floors.filter(({ kind }) => kind !== 'dirt')).map(({ at: [x, , z], ax: [ux, , uz], w, d }) => ({ x, z, ux, uz, half: [w / 2, d / 2], radius: 0 })), out = {};
  return (x, z, who) => {
    if (ground.height(x, z) < 1) return false;
    const { s, distance } = road.nearest(x, z);
    if (distance < road.width(s) / 2 + .8) return false;
    for (const deck of decks) if (outline(deck, x, z, out).gap < .5) return false;
    for (const solid of solids.near(x, z)) if (!solid.off && outline(solid, x, z, out).gap < .7) return false;
    for (const { at, kind } of list) if (at !== who.at && Math.hypot(at.x - x, at.z - z) < (kind === 'bird' ? .3 : 1)) return false;
    return true;
  };
}

/** Moves one animal to `animal.goal`, a point or null. size: compared to a reindeer. trot: m/s, at this speed its legs swing as wide as they can. */
export function makeFeet(animal, { stage: { ground }, look, walkable }, { size, trot }) {
  const { at, home, facing, pose } = animal, raised = home.y - ground.height(home.x, home.z);
  let pace = 0, patience = 0, stands = facing;         // stands: which way it faces where it is now
  let speed = 0, spin = 0, way = 0;                    // way: where the legs are in a step

  /** Is there room this many meters away? At home there always is. */
  const free = (angle, far) => {
    const x = at.x - Math.sin(angle) * far, z = at.z - Math.cos(angle) * far;
    return Math.hypot(home.x - x, home.z - z) < .4 || walkable(x, z, animal);
  };
  /** Which way to go: straight to the goal, or with the smallest bend around what stands there. NaN if there is no way. */
  const course = (goal, left) => {
    const straight = heading(at, goal), reach = Math.min(left, 1.2);
    for (const bend of BENDS) if (free(straight + bend, reach) && free(straight + bend, reach / 2)) return straight + bend;
    return NaN;
  };
  const forward = meters => {
    at.x -= Math.sin(animal.yaw) * meters; at.z -= Math.cos(animal.yaw) * meters;
    const far = smooth(0, 2, away(at, home));
    at.y = ground.height(at.x, at.z) + raised * (1 - far) + .1 * size * far;    // what it stands on at home lies on the ground
  };

  /** angle: how far to turn. left: meters to go. */
  const walk = (dt, angle, left) => {
    spin += (clamp(angle * 3, -2.4, 2.4) * (left ? 1 : .5) - spin) * Math.min(dt * 6, 1);
    speed += clamp((left ? Math.min(pace, .3 + left * 1.3) * Math.max(Math.cos(angle), .2) : 0) - speed, -4 * dt, 3 * dt);
    if (speed > .01 && !free(animal.yaw, .45)) speed = Math.max(speed - 12 * dt, 0);
    if (speed < .01 && Math.abs(spin) < .01) return;
    animal.yaw += spin * dt;
    forward(speed * dt);
    const stepping = Math.min((speed + Math.abs(spin) * .4) / trot, 1), before = Math.sin(way);
    way += (speed + Math.abs(spin) * .3) * dt / ((.6 + .65 * stepping) * size) * 2 * Math.PI;
    for (const leg in LEGS) pose[leg].x = Math.sin(way) * LEGS[leg] * Math.sqrt(stepping) * .42;
    pose.body.shift.y = Math.sin(way) ** 2 * stepping * .07 * size;
    pose.body.x = Math.sin(way * 2) * stepping * .03;
    if (speed > 1.2 && before * Math.sin(way) < 0) look.burst?.('powder', 3 * size, at, { wide: .3, out: .5, up: .9 });        // two hooves come down in the snow
  };

  return {
    get pace() { return pace; },
    /** speed: m/s */
    go(goal, speed) { animal.goal = goal; pace = speed; patience = PATIENCE + 2 * away(goal, at) / speed; },
    /** watch: somebody it keeps an eye on while it stands, or null. For small angles the neck is enough. */
    tick(dt, watch) {
      const { goal } = animal, left = goal ? away(goal, at) : 0, aim = goal ? course(goal, left) : watch ? heading(at, watch) : stands, blocked = Number.isNaN(aim);
      const angle = blocked ? 0 : wrap(aim - animal.yaw);
      walk(dt, !goal && watch && Math.abs(angle) < 1 ? 0 : angle, blocked ? 0 : left);
      if (goal && (left < .3 || (patience -= dt) < 0)) { animal.goal = null; stands = goal === home ? facing : animal.yaw; }
    },
    rest() { animal.goal = null; speed = spin = 0; stands = facing; },
  };
}
