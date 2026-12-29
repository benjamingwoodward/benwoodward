import { location } from '../route.js';
const local = p => location(1342, p);
// At the summit the original cabin has a bench with room for more than one.
// People look out over the water, turn to one another and look back again.
// A paper plane in a child's hand echoes the one down by the workshop.
import * as T from 'three';
import { clay, joint, lit, steel, wood } from './clay.js';
import { books, cup, person } from './neighbors.js';
import { smooth } from './motion.js';

const yaw = Math.PI / 20;
const bench = local([-77.2 - 3.6 * Math.cos(yaw) + 5.2 * Math.sin(yaw), 43.4, -49.9 + 3.6 * Math.sin(yaw) + 5.2 * Math.cos(yaw)]);
const cream = '#f4e6cb',
  blue = '#384f65',
  amber = '#d79a45',
  pale = steel('#c5c1b6'),
  brass = steel('#b98c57');

function paperPlane(batch) {
  const g = new T.BufferGeometry(),
    p = [],
    color = '#f9eed4';
  const triangle = (a, b, c) => p.push(...a, ...b, ...c, ...c, ...b, ...a);
  for (const s of [-1, 1]) {
    const nose = [0, 0.029, 0.227],
      tail = [0, -0.033, -0.126],
      wing = [s * 0.203, 0.074, -0.141],
      crease = [s * 0.025, 0.033, -0.136];
    triangle(nose, tail, crease);
    triangle(nose, crease, wing);
    triangle(nose, wing, [s * 0.191, 0.076, -0.085]);
    batch.shaft(nose, wing, 0.004, '#e16c44', 0.005, 4);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  batch.add(g, color);
}

/** The child's telescope has a winding handle, folding wooden legs and an
 * eyepiece that can be moved into focus. The full-size dome is next door. */
function telescope(root, part) {
  const bearing = joint(root, 1.839, 0, -0.326);
  const b = part(bearing);
  for (let i = 0; i < 3; i++) {
    const t = (i * 2 * Math.PI) / 3,
      dx = Math.cos(t),
      dz = Math.sin(t);
    const point = (d, h, side = 0) => [dx * d - dz * side, h, dz * d + dx * side];
    for (const s of [-1, 1]) b.shaft(point(0.371, 0.215, 0.029 * s), point(0.073, 1.042, 0.041 * s), 0.015, wood('#c17f48'), 0.019, 6);
    b.shaft(point(0.449, 0.015), point(0.261, 0.531), 0.022, wood('#ac693d'));
    b.shaft(point(0.383, 0.196), point(0.369, 0.251), 0.053, brass);
    b.shaft(point(0.453, 0.0), point(0.434, 0.061), 0.029, blue);
    b.shaft(point(0.276, 0.512), [0, 0.438, 0], 0.011, pale);
  }
  b.shaft([0, 0.411, 0], [0, 0.447, 0], 0.119, brass);
  b.shaft([0, 1.026, 0], [0, 1.095, 0], 0.105, brass);
  b.shaft([0, 1.069, 0], [0, 1.228, 0], 0.043, blue);
  b.shaft([-0.124, 1.243, 0], [0.145, 1.243, 0], 0.032, brass);
  b.shaft([0.131, 1.229, 0], [0.172, 1.076, -0.082], 0.015, pale);
  b.ball([0.174, 1.074, -0.082], 0.032, blue);
  const tube = joint(bearing, 0, 1.25, 0, 0.75),
    lens = part(tube);
  tube.rotation.x = -0.327;
  const barrel = (from, to, r, c, r2 = r) => lens.shaft([0, 0, from], [0, 0, to], r, c, r2, 14);
  barrel(-0.48, -0.329, 0.037, brass);
  barrel(-0.513, -0.474, 0.051, blue);
  barrel(-0.399, -0.228, 0.056, pale, 0.078);
  barrel(-0.284, 0.38, 0.078, blue, 0.109);
  for (const z of [-0.239, -0.06, 0.139, 0.329]) barrel(z, z + 0.029, 0.086 + (z + 0.239) * 0.048, brass);
  barrel(0.352, 0.518, 0.115, pale);
  barrel(0.515, 0.529, 0.118, blue);
  barrel(0.529, 0.533, 0.097, lit('#4a788f', 0.26));
  lens.shaft([0, 0.108, 0.02], [0, 0.108, 0.201], 0.016, pale);
  lens.shaft([0, 0.092, 0.113], [0, 0.128, 0.113], 0.019, brass);
}

function deck(root, part) {
  root.position.set(...bench);
  root.rotation.y = yaw;
  const left = person(part, root, {
    job: 'sailor',
    resting: [1],
    expression: 'smile',
    grip: ['mug'],
    beard: true,
    gaze: 0.43,
    at: [-0.793, 0, 0.037],
    yaw: 0.274,
    seated: true,
    skin: 'tan',
    hair: 'black',
    style: 'curl',
    shirt: '#238681',
    trim: '#90bdb0',
    hands: [
      [-0.192, 0.915, 0.332],
      [0.162, 0.572, 0.337],
    ],
    elbows: [
      [-0.273, 0.734, 0.146],
      [0.219, 0.729, 0.112],
    ],
  });
  const right = person(part, root, {
    job: 'friend',
    resting: [0],
    grip: [null, 'mug'],
    expression: 'delighted',
    gaze: -0.49,
    at: [0.814, 0, 0.042],
    yaw: -0.36,
    seated: true,
    hair: 'red',
    style: 'wave',
    coat: '#ac4742',
    trim: '#cd7c54',
    shirt: cream,
    pants: '#4d6c80',
    hands: [
      [-0.166, 0.572, 0.327],
      [0.138, 0.838, 0.336],
    ],
    elbows: [
      [-0.211, 0.711, 0.068],
      [0.226, 0.759, 0.097],
    ],
  });
  cup(part(left.arms[0].hand), 0.081, -0.051, 0.014, cream, -1);
  cup(part(right.arms[1].hand), -0.079, -0.053, 0.015, amber);
  const child = person(part, root, {
    job: 'child',
    style: 'crop',
    grip: [null, 'plane'],
    expression: 'delighted',
    freckles: true,
    gaze: 0.16,
    at: [0.013, 0.197, 0.117],
    yaw: 0.027,
    scale: 0.619,
    seated: true,
    skin: 'tan',
    hair: 'brown',
    shirt: '#f2b34f',
    trim: '#eb7442',
    pants: '#366879',
    shoes: '#98372b',
    hands: [
      [-0.164, 0.576, 0.332],
      [0.155, 1.175, 0.476],
    ],
    elbows: [
      [-0.227, 0.691, 0.11],
      [0.226, 0.984, 0.269],
    ],
  });
  child.head.scale.setScalar(1.21);
  const plane = joint(child.arms[1].hand, 0.01, 0.072, 0);
  paperPlane(part(plane));
  telescope(root, part);
  // A hurricane lantern and two dog-eared books. The cabin casts only a thin
  // rectangle of light, and these have their own, like the lights in Finland.
  const b = part(),
    x = -1.66,
    z = 0.058;
  books(b, [x - 0.096, 0, -0.301], 3);
  b.loft(
    [
      [0.014, 0.106],
      [0.065, 0.12],
      [0.11, 0.09],
      [0.122, 0.081],
    ],
    blue,
    12,
    [x, 0, z],
  );
  b.loft(
    [
      [0.12, 0.069],
      [0.164, 0.102],
      [0.277, 0.074],
      [0.337, 0.067],
    ],
    lit('#ffc774', 0.96),
    14,
    [x, 0, z],
  );
  b.loft(
    [
      [0.322, 0.114],
      [0.343, 0.09],
      [0.388, 0.059],
      [0.418, 0.052],
    ],
    blue,
    12,
    [x, 0, z],
  );
  b.hoop([x, 0.455, z], 0.048, 0.008, brass);
  for (const s of [-1, 1])
    b.wire(
      [
        [x + s * 0.078, 0.061, z],
        [x + s * 0.131, 0.145, z],
        [x + s * 0.131, 0.32, z],
        [x + s * 0.056, 0.37, z],
      ],
      0.011,
      brass,
    );
  b.loft(
    [
      [0, 0.066],
      [0.022, 0.069],
      [0.241, 0.066],
      [0.282, 0.043],
      [0.352, 0.045],
    ],
    '#518387',
    10,
    [-1.421, 0, -0.225],
  );
  b.shaft([-1.421, 0.306, -0.225], [-1.421, 0.366, -0.225], 0.052, pale);
  return { left, child, right, plane };
}

export function makeAfternoon(world) {
  const { left, right, child, plane } = clay(world, 'Room for more than one', deck, { range: 128, warmth: 0.644 });
  let passed = 0,
    lifts = 0;
  const raisePlane = () => {
    lifts = 3.1;
    world.play('rustle', { at: new T.Vector3(...bench), volume: 0.42 });
  };
  return {
    thing: {
      at: new T.Vector3(bench[0], bench[1] + 0.84, bench[2]),
      r: 1.17,
      touch: raisePlane,
    },
    tick(dt) {
      if (world.calm) return;
      const t = world.clock.cinema === 'short' ? world.clock.elapsed - 247
        : world.clock.cinema === 'full' || world.clock.reading ? world.clock.elapsed - 833 : (passed += dt) % 16;
      const look = smooth(1, 3.2, t) * (1 - smooth(6, 8, t)),
        sip = smooth(7, 8.4, t) * (1 - smooth(10.1, 11.5, t));
      const lift = Math.max(smooth(3.3, 5.2, t) * (1 - smooth(7, 9, t)), Math.sin((Math.PI * lifts) / 3.1));
      lifts = Math.max(0, lifts - dt);
      child.blink(t + 0.48);
      right.blink(t + 1.14);
      left.blink(t);
      child.head.rotation.set(0.136 - 0.52 * lift, 0.187 * Math.cos(t * 1.32) * lift + 0.33 * lift - 0.063, 0.073 * lift);
      child.arms[1].joint.rotation.x = 0.16 - 0.78 * lift;
      child.arms[1].joint.rotation.y = 0.20 + 0.23 * lift * Math.cos(t * 1.46);
      child.arms[0].joint.rotation.x = -0.096 * lift;
      child.spine.rotation.set(-0.025 * lift, 0.064 * lift, -0.069 * lift);
      for (const { shin, side } of child.legs) {
        shin.rotation.x = side * (0.088 + 0.155 * lift) * Math.sin(3.55 * t) - 0.069 * lift;
      }
      left.spine.rotation.set(0.05 * look, 0.128 * look, -0.061 * look);
      right.spine.rotation.set(0.068 * look, -0.11 * look, 0.08 * look);
      plane.rotation.set(-0.11 + 0.34 * lift, 0.32 * lift, 0.22 * lift * Math.sin(t * 1.71));
      left.head.rotation.set(0.092 + 0.21 * look - 0.17 * lift - 0.115 * sip, 0.097 + 0.69 * look - 0.177 * lift, 0.089 * look);
      right.head.rotation.set(0.082 + 0.18 * look - 0.225 * lift, 0.029 - 0.72 * look + 0.08 * lift, -0.132 * look);
      left.arms[0].joint.rotation.x = -0.84 * sip;
      left.arms[0].hand.rotation.x = 0.31 * sip;
      left.arms[0].joint.rotation.y = 0.3 * sip;
      right.arms[1].joint.rotation.y = -0.14 * look;
      right.arms[1].joint.rotation.x = 0.089 * Math.sin(t * 0.93);
      right.arms[1].hand.rotation.x = -right.arms[1].joint.rotation.x;
    },
  };
}
