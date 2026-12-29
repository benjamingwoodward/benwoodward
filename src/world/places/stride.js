// One set of clothes, three performances. The original runs, done and mate
// nodes still set the route round the track, the fall, and the companion
// lap when the visitor takes the wheel.
import { BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Vector3 } from 'three';
import { clay, FIGURE, joint } from './clay.js';
import { portrait } from './portrait.js';
import { closeup } from './closeup.js';

// Model metres, shared with the inside lane. Over a whole stride the
// shoulders of the two models reach .68 m and the shoes 1.24 m fore/aft.
export const RUNNER = { track: 9.1, standing: 1.8, resting: 1.5, sweep: Math.hypot(0.68, 1.24) };

const skin = '#c78d6a',
  jersey = '#367286',
  amber = '#f5bd6d',
  peach = '#ffd091',
  white = '#fffbec',
  blue = '#375584',
  ink = '#283653',
  scarlet = '#ec572c',
  sole = '#c84432',
  teal = '#87c4bf';

// Hand-drawn bib, pinned high enough to be read as the shoulders turn.
function number(b) {
  const point = (x, y, d = 0) => {
    const t = Math.min(1, (y - 0.21) / 0.131),
      w = 0.153 + 0.034 * t;
    const z = 0.111 + 0.012 * t - 0.165 * Math.max(0, y - 0.341);
    return [x, y, 0.002 + d + z * Math.sqrt(1 - (x / w) ** 2)];
  };
  function cloth(rows, color, d = 0) {
    const vertices = [],
      index = [];
    for (const y of rows)
      for (let i = 0; i <= 8; i++) {
        const n = vertices.length / 3;
        if (i && n >= 9) index.push(n - 10, n - 9, n, n - 10, n, n - 1);
        vertices.push(...point((i - 4) * 0.025, y, d));
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    b.add(g, color);
  }
  cloth([0.21, 0.27, 0.341, 0.356, 0.375], white);
  cloth([0.356, 0.375], scarlet, 0.001);
  for (const s of [-1, 1]) b.ball(point(s * 0.087, 0.35, 0.004), 0.0058, ink, null, 5);
  const digit = (points) =>
    b.wire(
      points.map(([x, y]) => point(x, y, 0.003)),
      0.009,
      ink,
      5,
    );
  digit([
    [-0.018, 0.337],
    [-0.068, 0.337],
    [-0.073, 0.296],
    [-0.047, 0.3],
    [-0.024, 0.29],
    [-0.025, 0.263],
    [-0.05, 0.25],
    [-0.08, 0.261],
  ]);
  digit([
    [0.013, 0.319],
    [0.038, 0.339],
    [0.069, 0.33],
    [0.068, 0.306],
    [0.015, 0.254],
    [0.077, 0.254],
  ]);
}

function runner(root, part) {
  const sew = (at) => part(at, FIGURE);
  const hips = joint(root, 0, 0.9),
    waist = sew(hips);
  const chest = joint(hips),
    b = sew(chest);
  waist.loft(
    [
      [-0.106, 0.116, 0.084, 0.015],
      [-0.055, 0.162, 0.132, 0.006],
      [0.014, 0.155, 0.125],
      [0.072, 0.145, 0.107],
    ],
    ink,
  );
  // A loose hem blowing out behind a fitted upper back.
  b.loft(
    [
      [0.015, 0.174, 0.146, 0.024],
      [0.042, 0.177, 0.148, 0.024],
      [0.071, 0.161, 0.137, 0.013],
      [0.128, 0.149, 0.107],
      [0.21, 0.153, 0.111],
      [0.341, 0.187, 0.123],
      [0.422, 0.194, 0.109],
      [0.457, 0.185, 0.099],
      [0.491, 0.095, 0.082],
      [0.501, 0.068, 0.072],
    ],
    jersey,
    24,
  );
  b.loft(
    [
      [0.014, 0.175, 0.147, 0.024],
      [0.029, 0.179, 0.15, 0.024],
    ],
    amber,
  );
  b.loft(
    [
      [0.477, 0.073, 0.071],
      [0.517, 0.063, 0.057, -0.018],
      [0.579, 0.054, 0.052, -0.033],
      [0.608, 0.051, 0.047, -0.05],
    ],
    '#ab7255',
    20,
  );
  b.loft(
    [
      [0.478, 0.111, 0.089],
      [0.494, 0.099, 0.09],
      [0.505, 0.08, 0.082],
    ],
    blue,
  );
  b.loft(
    [
      [0.492, 0.1, 0.091],
      [0.497, 0.095, 0.091],
    ],
    white,
  );
  number(b);
  const head = joint(chest, 0, 0.548, 0.065);
  head.scale.set(.87, .92, .91);
  const blink = portrait(sew(head), { role: 'runner', skin, hair: '#573125', style: 'side', expression: 'intent', freckles: true });

  const limbs = [1, -1].map((s) => {
    b.wire(
      [
        [s * 0.091, 0.481, -0.047],
        [s * 0.143, 0.445, -0.072],
        [s * 0.16, 0.382, -0.069],
        [s * 0.167, 0.338, -0.053],
      ],
      0.009,
      amber,
      4,
    );
    b.wire(
      [
        [s * 0.131, 0.46, -0.014],
        [s * 0.166, 0.4, 0.016],
        [s * 0.177, 0.338, 0.044],
      ],
      0.007,
      white,
      4,
    );
    const arm = joint(chest, s * 0.183, 0.404),
      a = sew(arm);
    a.loft(
      [
        [-0.288, 0.043],
        [-0.25, 0.044, 0.048, 0.003],
        [-0.195, 0.05, 0.062, -0.006],
        [-0.149, 0.051, 0.062],
        [-0.086, 0.053, 0.066],
      ],
      skin,
      9,
    );
    a.loft(
      [
        [-0.147, 0.064, 0.071],
        [-0.121, 0.063, 0.069],
        [-0.092, 0.072, 0.077],
        [-0.032, 0.076, 0.084],
        [0.028, 0.069, 0.076],
        [0.049, 0.048, 0.051],
        [0.054, 0.023, 0.03],
      ],
      jersey,
      16,
    );
    a.loft(
      [
        [-0.149, 0.067, 0.073],
        [-0.13, 0.066, 0.072],
      ],
      blue,
      10,
    );
    a.loft(
      [
        [-0.129, 0.066, 0.072],
        [-0.119, 0.067, 0.072],
      ],
      white,
      10,
    );
    const elbow = joint(arm, 0, -0.279),
      e = sew(elbow);
    e.ball([0, 0, 0], [0.044, 0.045, 0.044], skin, null, 7);
    e.loft(
      [
        [-0.256, 0.031, 0.033],
        [-0.205, 0.031, 0.034],
        [-0.119, 0.043, 0.042],
        [-0.061, 0.049, 0.05],
        [0.005, 0.042, 0.042],
      ],
      skin,
      9,
    );
    if (s === 1) {
      e.loft(
        [
          [-0.24, 0.037, 0.04],
          [-0.204, 0.038, 0.042],
        ],
        ink,
        9,
      );
      e.shaft([0.027, -0.222, 0], [0.041, -0.222, 0], 0.029, white, 0.029, 10);
      e.shaft([0.041, -0.222, 0], [0.043, -0.222, 0], 0.024, ink, 0.024, 10);
      e.shaft([0.044, -0.223, -0.015], [0.044, -0.223, 0.01], 0.003, teal);
    } else {
      e.loft(
        [
          [-0.239, 0.037, 0.038],
          [-0.204, 0.038, 0.041],
        ],
        white,
        9,
      );
      e.loft(
        [
          [-0.219, 0.038, 0.04],
          [-0.212, 0.039, 0.042],
        ],
        scarlet,
        9,
      );
    }
    e.ball([0, -0.288, 0.012], [0.036, 0.062, 0.048], skin, [-0.16, 0, 0], 8);
    e.ball([-s * 0.019, -0.289, 0.051], [0.021, 0.04, 0.019], peach, [-0.62, 0, -s * 0.33], 6);
    for (let i = -1; i <= 1; i++) e.ball([-s * 0.018, -0.323, 0.01 + 0.022 * i], [0.026, 0.023, 0.016], skin, null, 5);

    const thigh = joint(hips, s * 0.087),
      l = sew(thigh);
    l.loft(
      [
        [-0.417, 0.056, 0.057],
        [-0.349, 0.063, 0.069],
        [-0.245, 0.076, 0.09, -0.003],
        [-0.171, 0.08, 0.092],
        [-0.119, 0.081, 0.094],
      ],
      skin,
      10,
    );
    l.loft(
      [
        [-0.216, 0.093, 0.105],
        [-0.186, 0.096, 0.108],
        [-0.111, 0.095, 0.121, 0.005],
        [-0.036, 0.094, 0.12, 0.009],
        [0.026, 0.082, 0.1],
        [0.052, 0.05, 0.069],
      ],
      blue,
      10,
    );
    l.loft(
      [
        [-0.217, 0.094, 0.107],
        [-0.202, 0.097, 0.109],
      ],
      ink,
      10,
    );
    l.wire(
      [
        [s * 0.074, 0.02, 0],
        [s * 0.093, -0.05, 0.002],
        [s * 0.096, -0.136, 0.008],
        [s * 0.093, -0.201, 0.025],
      ],
      0.011,
      white,
      4,
    );
    const knee = joint(thigh, 0, -0.415),
      calf = sew(knee);
    calf.ball([0, 0, 0], [0.056, 0.06, 0.058], skin, null, 8);
    calf.loft(
      [
        [-0.394, 0.034, 0.036],
        [-0.28, 0.038, 0.044, 0.007],
        [-0.205, 0.048, 0.064, 0.018],
        [-0.145, 0.056, 0.071, 0.021],
        [-0.077, 0.056, 0.057, 0.009],
        [0, 0.054, 0.054],
      ],
      skin,
      9,
    );
    calf.loft(
      [
        [-0.414, 0.039, 0.042],
        [-0.375, 0.041, 0.046],
        [-0.31, 0.043, 0.05, 0.006],
        [-0.294, 0.045, 0.053, 0.007],
      ],
      white,
      9,
    );
    calf.loft(
      [
        [-0.327, 0.045, 0.051, 0.005],
        [-0.315, 0.046, 0.052, 0.006],
      ],
      blue,
      9,
    );
    calf.loft(
      [
        [-0.311, 0.046, 0.053, 0.006],
        [-0.305, 0.046, 0.054, 0.006],
      ],
      scarlet,
      9,
    );
    const shoe = joint(knee, 0, -0.403),
      f = sew(shoe);
    f.loft(
      [
        [-0.099, 0.056, 0.13, -0.065],
        [-0.093, 0.068, 0.149, -0.07],
        [-0.078, 0.067, 0.156, -0.069],
      ],
      sole,
    );
    f.loft(
      [
        [-0.081, 0.068, 0.157, -0.069],
        [-0.066, 0.07, 0.155, -0.07],
      ],
      white,
    );
    f.loft(
      [
        [-0.067, 0.066, 0.155, -0.07],
        [-0.045, 0.067, 0.151, -0.07],
        [-0.029, 0.061, 0.131, -0.055],
        [0.003, 0.054, 0.079, -0.009],
        [0.019, 0.048, 0.056],
      ],
      white,
    );
    f.ball([0, -0.028, -0.056], [0.047, 0.04, 0.03], scarlet, null, 7);
    f.wire(
      [
        [s * 0.055, -0.022, 0.014],
        [s * 0.064, -0.053, 0.067],
        [s * 0.06, -0.048, 0.138],
      ],
      0.012,
      blue,
      4,
    );
    for (let i = 0; i < 3; i++)
      f.shaft([-0.033, -0.001 - 0.01 * i, 0.063 + i * 0.022], [0.033, -0.002 - 0.01 * i, 0.06 + i * 0.022], 0.004, teal, 0.004, 5);
    return { arm, elbow, thigh, knee, shoe, s };
  });
  return { hips, chest, head, blink, limbs };
}

// Angles from heel strike through toe-off, recovery and knee drive. The
// foot angle is in the ground frame so the shoe rolls off its toe.
const cycle = new CatmullRomCurve3(
  [
    [-0.55, 0.46, -0.12],
    [-0.27, 0.55, 0.02],
    [0.08, 0.49, 0.13],
    [0.32, 0.43, 0.49],
    [0.39, 0.65, 0.95],
    [0.37, 1.25, 1.38],
    [-0.01, 1.76, 1.43],
    [-0.53, 1.87, 0.98],
    [-0.95, 1.51, 0.52],
    [-1.0, 1.05, 0.2],
    [-0.86, 0.58, -0.04],
    [-0.68, 0.38, -0.16],
  ].map((p) => new Vector3(...p)),
  true,
  'catmullrom',
);
const angle = new Vector3();

export function makeRunner(world) {
  const { runs, leg_l, leg_r, mate, mate_l, mate_r, done, chest: breath, thumb } = world.place.nodes;
  const { root, hips, chest, head, limbs, blink } = clay(world, 'A lap in the rain', runner, { warmth: 0.41 });
  const show = closeup(world, root, [runs, leg_l, leg_r, mate, mate_l, mate_r, done, breath, thumb], 42);
  let age = 0;
  return (dt) => {
    const owner = mate.visible ? mate : done.visible ? done : runs.visible ? runs : null;
    const tired = owner === done;
    const t = world.calm ? 0 : world.clock.cinema ? world.clock.elapsed : (age += dt);
    if (!show(owner, tired ? 0 : owner === mate ? RUNNER.track : 10.4, tired ? 0 : 0.08, tired ? RUNNER.resting : RUNNER.standing)) return;
    if (!world.calm) blink(t);
    // The long film compresses the laps. Let a stride take the same
    // screen time as the original performance in the other modes.
    const phase = (t / (world.clock.cinema === 'full' ? .72 : .42)) % 1;
    const sweep = Math.sin(phase * Math.PI * 2),
      rise = Math.cos(phase * Math.PI * 4);
    let height = 0.887 + 0.052 * rise;
    for (const { arm, elbow, thigh, knee, shoe, s } of limbs) {
      if (tired) {
        const cheers = s === 1 ? Math.abs(thumb.matrix.elements[8]) : 0;
        thigh.rotation.set(-0.06, 0.07 * s, 0.14 * s);
        knee.rotation.x = 0.102;
        shoe.rotation.x = 0.24;
        arm.rotation.set(-0.02, 0, s * 1.15);
        elbow.rotation.x = -0.08 - 1.3 * cheers;
        continue;
      }
      const step = (phase + (s > 0 ? 0 : 0.5)) % 1;
      const { x: hip, y: bend, z: roll } = cycle.getPoint(step, angle);
      thigh.rotation.set(hip, 0.032 * s, 0.011 * s);
      knee.rotation.x = bend;
      shoe.rotation.x = roll - bend - hip;
      const extension = 0.415 * Math.cos(hip) + 0.403 * Math.cos(hip + bend);
      const ankle = 0.095 * Math.cos(roll) + (roll > 0 ? 0.201 : -0.069) * Math.sin(roll);
      height = Math.max(height, extension + ankle);
      const swing = s * Math.cos((phase + 0.14) * Math.PI * 2);
      arm.rotation.set(0.24 + 0.63 * swing, -s * 0.08, 0.122 * s);
      elbow.rotation.x = -1.44 + 0.26 * swing;
    }
    if (tired) {
      hips.position.y = 0.91;
      chest.rotation.set(0, 0, 0);
      chest.scale.z = breath.matrix.elements[0];
      head.rotation.set(-0.15, 0.15 + 0.05 * Math.sin(t * 1.3), 0.04);
    } else {
      hips.position.y = height;
      chest.rotation.set(0.165 + 0.018 * rise, 0.15 * sweep, 0.031 * sweep);
      chest.scale.z = 1;
      head.rotation.set(-0.096 - 0.023 * rise, -0.13 * sweep + 0.06 * Math.sin(t * 1.35) + 0.08, -0.02 * sweep);
    }
  };
}
