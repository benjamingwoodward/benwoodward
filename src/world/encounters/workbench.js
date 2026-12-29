// A sequence of things that begin on paper and move: a cart, a gripper,
// a recording needle and a model racing plane on its starting stand.
import { block, pair, metal, smooth } from '../streets/kit.js';
import { benches } from '../glances.js';
import {
  blue,
  red,
  black,
  steel,
  brass,
  pine,
  dark,
  paper,
  gold,
  wood,
  parcel,
  flowers,
  bicycle,
} from '../streets/goods.js';
import { hedge } from '../streets/edges.js';
import { person } from '../streets/people.js';
import { scene, plinth, trestle, cottage, gable, windowPane, ink, chalk, sea, wine } from './craft.js';

// The two pads, the block and the control stick all follow one throw of
// the lever. Solve the shoulder and elbow from the wrist so the block can
// touch down squarely, even when scrubbing backwards through the film.
function gripper(k) {
  const { box, pole, hinge } = k;
  const from = -0.71, to = 0.055, depth = 0.412;
  const joint = (y, r) => {
    pole(0, y, 0, r, 0.291, black, Math.PI / 2);
    for (const s of pair) pole(0, y, 0.152 * s, r * 0.68, 0.029, brass, Math.PI / 2);
  };
  box(0.91, 1.019, depth, 0.914, 0.158, 0.69, black);
  pole(0.91, 1.158, depth, 0.266, 0.169, steel);
  for (const x of [from, to]) {
    box(x, 0.9625, depth, 0.4, 0.045, 0.397, ink);
    box(x, 0.966, depth + 0.199, 0.19, 0.031, 0.012, gold);
  }
  const upper = 1.053, fore = 0.946;
  let blockX, blockY, open, elbow, wrist, lever;
  function reach(o, { time }) {
    const t = 1 - Math.abs(((time / 3.2) % 2) - 1);
    const end = Math.min(t, 1 - t);
    const slide = smooth(0.35, 0.65, t);
    open = 1 - smooth(0.08, 0.16, end);
    blockX = from + (to - from) * slide;
    blockY = 1.1 + 0.51 * smooth(0.17, 0.37, end);
    lever = 0.42 - 0.84 * slide;

    // A short vertical clearance after releasing. Jaws stay parallel
    // to the block while the two links change angle overhead.
    const dx = 0.91 - blockX;
    const dy = blockY + 0.32 + 0.131 * (1 - smooth(0, 0.078, end)) - 1.22;
    const d = Math.hypot(dx, dy);
    const angle = Math.atan2(dx, dy);
    const first = angle - Math.acos((upper * upper + d * d - fore * fore) / (2 * upper * d));
    wrist = angle + Math.acos((fore * fore + d * d - upper * upper) / (2 * fore * d));
    elbow = wrist - first;
    o.rotation.z = first;
  }
  hinge(0.91, 1.22, depth, 0, reach, () => {
    joint(0, 0.157);
    for (const s of pair) pole(0, upper / 2, s * 0.098, 0.078, upper, 0x1a66b0);
    joint(upper, 0.141);
    hinge(0, upper, 0, 0, (o) => (o.rotation.z = elbow), () => {
      pole(0, fore / 2, 0, 0.101, fore, 0x217dd4);
      joint(fore, 0.099);
      hinge(0, fore, 0, 0, (o) => (o.rotation.z = -wrist), () => {
        box(0, -0.114, 0, 0.516, 0.089, 0.174, steel);
        for (const s of pair) {
          hinge(0, -0.242, 0, 0, (o) => (o.position.x = s * (0.138 + 0.081 * open)), () => {
            box(0, 0.05, 0, 0.042, 0.154, 0.133, paper);
            box(0, -0.081, 0, 0.046, 0.119, 0.153, ink);
          });
        }
      });
    });
  });
  hinge(0, 0, depth, 0, (o) => o.position.set(blockX, blockY, depth), () => {
    box(0, 0, 0, 0.23, 0.23, 0.23, 0xffba3e);
    pole(0, 0, 0.116, 0.067, 0.008, red, Math.PI / 2);
    pole(0, 0, 0.122, 0.031, 0.008, paper, Math.PI / 2);
  });

  // The boy presses the clamp with one hand and steers with the other.
  box(-1.355, 0.996, 0.183, 0.633, 0.112, 0.333, sea);
  box(-1.355, 1.051, 0.183, 0.598, 0.025, 0.307, steel);
  box(-1.209, 1.066, 0.145, 0.182, 0.012, 0.048, ink);
  hinge(-1.51, 1.065, 0.204, 0, (o) => (o.position.y = 1.065 + 0.027 * open), () => {
    pole(0, 0, 0, 0.081, 0.056, red);
  });
  hinge(-1.209, 1.071, 0.145, 0, (o) => (o.rotation.z = lever), () => {
    pole(0, 0.069, 0, 0.017, 0.157, ink);
    k.ball(0, 0.14, 0, 0.052, 0.052, 0.052, gold);
  });
  person(k, -1.49, 0, -0.286, 0.42, {
    role: 'robot',
    height: 0.952,
    coat: ink,
    shirt: paper,
    reach: true,
    grip: (s, _t, v) => s < 0
      ? v.set(-1.51, 1.128 + 0.027 * open, 0.204)
      : v.set(-1.209 - 0.14 * Math.sin(lever), 1.071 + 0.14 * Math.cos(lever), 0.145),
    nod: () => Math.atan2(blockX + 1.49, depth + 0.286) - 0.45 - 0.28 * open,
  });
}

// A model on its own wheels. The upper wing sits slightly ahead of the
// lower one, with a pair of crossed wires between the outer struts.
function biplane(k) {
  const { pole, beam, box, ball, grade } = k;
  const axle = (x, r, length, paint) => pole(x, 0, 0, r, length, paint, 0, 0, Math.PI / 2);
  const vermilion = 0xcf4331;
  function wing(x, y, chord, span, fabric) {
    box(x, y, 0, chord, 0.046, 2 * (span - 0.177), fabric);
    for (const s of pair) {
      ball(x, y, s * (span - 0.194), chord * 0.578, 0.032, 0.236, fabric);
      box(x, y, s * (span - 0.275), chord + 0.005, 0.052, 0.088, paper);
      grade(0, () => {
        for (let j = 1; j <= 5; j++) {
          box(x, y + 0.023, s * j * 0.173, chord - 0.024, 0.008, 0.012, fabric === red ? vermilion : pine);
        }
      });
    }
    box(x + chord / 2, y, 0, 0.026, 0.038, 2 * (span - 0.178), wood);
  }
  wing(0.127, 0.29, 0.51, 1.406, red);
  wing(0.024, -0.097, 0.43, 1.302, gold);
  for (const s of pair) {
    for (const a of pair) {
      beam([0.12 + a * 0.127, 0.279, 0.981 * s], [a * 0.123, -0.093, 0.91 * s], 0.029, ink);
      beam([0.124 + a * 0.118, 0.277, 0.254 * s], [a * 0.134, 0.084, 0.092 * s], 0.022, dark);
    }
    grade(0, () => {
      beam([0.243, 0.277, 0.952 * s], [0.126, -0.091, 0.244 * s], 0.008, steel);
      beam([0.248, 0.277, 0.245 * s], [0.121, -0.091, 0.923 * s], 0.008, steel);
    });
    // Landing gear. The centres are one tyre radius above the worktop.
    for (const a of pair) beam([0.212 + a * 0.203, -0.095, s * 0.108], [0.196, -0.3, s * 0.198], 0.029, ink);
    pole(0.196, -0.3, 0.208 * s, 0.1, 0.06, black, Math.PI / 2);
    pole(0.196, -0.3, 0.241 * s, 0.052, 0.016, steel, Math.PI / 2);
  }
  ball(-0.136, 0, 0, 1.072, 0.195, 0.179, gold);
  ball(-0.372, 0.142, 0, 0.182, 0.055, 0.096, dark);
  ball(-0.231, 0.183, 0, 0.076, 0.074, 0.096, metal(0x83abb2));
  ball(-0.913, 0.034, 0, 0.244, 0.036, 0.493, red);
  ball(-0.936, 0.152, 0, 0.198, 0.238, 0.034, vermilion, 0, 0, 0.33);
  box(-0.931, 0.19, 0, 0.069, 0.267, 0.066, paper, 0, 0, 0.33);
  beam([-0.741, -0.063, 0], [-0.86, -0.355, 0], 0.033, ink);
  pole(-0.86, -0.355, 0, 0.045, 0.039, black, Math.PI / 2);

  // Between the lacquered cowl and the spinner, an exposed motor with
  // copper windings, a pair of end bells and a polished shaft.
  axle(0.565, 0.162, 0.224, vermilion);
  axle(0.68, 0.168, 0.032, paper);
  axle(0.821, 0.12, 0.269, ink);
  for (const x of [0.723, 0.94]) axle(x, 0.139, 0.054, steel);
  const copper = metal(0xd47438);
  for (let i = 0; i < 5; i++) axle(0.76 + 0.035 * i, 0.13, 0.023, copper);
  axle(0.985, 0.083, 0.043, brass);
  axle(1.056, 0.036, 0.124, steel);
  axle(1.1, 0.084, 0.066, ink);
  ball(1.179, 0, 0, 0.107, 0.097, 0.097, vermilion);
  k.hinge(1.115, 0, 0, 0, (o, { time }) => (o.rotation.x = 0.7 + time * 10 - 3.4 * Math.sin(time * 1.45)), () => {
    for (const s of pair) {
      ball(0, s * 0.206, 0, 0.023, 0.201, 0.054, black, 0, s * 0.32);
      box(0, 0.355 * s, 0, 0.034, 0.045, 0.075, gold, 0, s * 0.32);
    }
  });
}

function pilot(k) {
  k.at(-1.425, 0, 0.515, 1.22, () => {
    person(k, 0, 0, 0, 0, {
      role: 'flyer',
      shirt: sea,
      hat: red,
      height: 0.936,
      grip: (s, _t, v) => v.set(0.153 * s, 1.032, 0.4),
      nod: ({ time }) => 0.247 + 0.117 * Math.sin(time * 1.45),
    });
    k.at(0, 1.032, 0.4, 0, () => {
      k.box(0, 0, 0, 0.283, 0.146, 0.151, ink);
      k.box(0, 0.071, 0, 0.269, 0.022, 0.143, steel);
      for (const s of pair) {
        k.pole(0.089 * s, 0.093, -0.01, 0.019, 0.044, black);
        k.ball(0.089 * s, 0.118, -0.01, 0.028, 0.027, 0.028, red);
      }
      k.beam([0, 0.044, 0.059], [0, 0.261, 0.142], 0.016, steel);
      k.ball(0, 0.266, 0.144, 0.03, 0.031, 0.03, red);
    });
  });
}

export function childhood(ctx) {
  scene(ctx, 'A first set of wheels', 373, -6.18, -0.692, (k) => {
    const { box, pole, beam, grade } = k;
    plinth(k, 5.7, 3.05);
    k.at(0.69, 0.095, -4.03, 0.12, () => cottage(k, 6.124, 4.363, 3.35, 0x9e5741));
    hedge(k, -3.13, 0.05, -0.731, 1.624, 0.724, 0x607244, paper);
    hedge(k, 3.42, 0.05, 0.131, 1.943, 0.753, 0x495b42, red);
    box(0.69, 0.037, -1.69, 2.24, 0.093, 0.752, 0xb39b7b);
    for (let i = -3; i <= 3; i++) box(i * 0.777, 0.008, 0, 0.769, 0.021, 3.02, i % 2 ? pine : 0xc89558);
    for (const s of pair) {
      box(0, 0.244, s * 0.434, 2.1, 0.136, 0.128, dark);
      box(0.12, 0.646, s * 0.429, 1.643, 0.099, 0.081, pine);
      beam([-0.98, 0.3, s * 0.439], [-0.42, 0.648, s * 0.439], 0.087, wood);
      for (const a of pair) {
        const x = 0.74 * a;
        box(0.13 + 0.711 * a, 0.44, s * 0.437, 0.092, 0.47, 0.09, wood);
        pole(x, 0.284, s * 0.62, 0.265, 0.163, black, Math.PI / 2);
        pole(x, 0.284, s * 0.708, 0.16, 0.04, red, Math.PI / 2);
        pole(x, 0.284, s * 0.742, 0.06, 0.055, steel, Math.PI / 2);
      }
    }
    for (let i = 0; i < 10; i++) box(i * 0.198 - 0.9, 0.308, 0, 0.192, 0.058, 0.825, wood);
    box(0.386, 0.445, 0, 0.441, 0.207, 0.622, sea);
    box(0.627, 0.658, 0, 0.136, 0.66, 0.67, sea, 0, 0, -0.15);
    beam([-0.616, 0.334, 0], [-0.239, 0.81, 0], 0.047, steel);
    beam([-0.21, 0.845, 0.199], [-0.21, 0.845, -0.199], 0.055, black);
    person(k, 0.187, 0.28, 0, -1.57, {
      role: 'driver',
      grip: (s, _t, v) => v.set(-0.21, 0.845, s * 0.154),
      height: 0.646,
      shirt: red,
      seated: true,
      hat: gold,
      reach: true,
      nod: ({ time }) => 0.19 * Math.sin(2 * time),
    });
    person(k, 1.158, 0.02, 0.065, -1.417, {
      role: 'father',
      grip: (s, _t, v) => v.set(0.669, 0.974, s * 0.193),
      shirt: chalk,
      coat: ink,
      reach: true,
      nod: ({ time }) => 0.18 + 0.09 * Math.sin(time * 2),
    });
    trestle(k, -1.6, -0.934, 1.8);
    grade(0, () => {
      box(-1.68, 0.883, -0.877, 1, 0.013, 0.69, paper, 0, 0.26);
      box(-1.435, 0.912, -0.69, 0.418, 0.033, 0.034, red, 0, 0.66);
      for (let j = 0; j < 5; j++) box(2.11, 0.071 + j * 0.113, -0.616, 0.617, 0.103, 1.39, wood, 0, 0.024 * j);
      for (const d of [-1, 1]) box(2.14, 0.298, -0.621 + d * 0.463, 0.664, 0.556, 0.04, dark);
    });
  });
  scene(ctx, 'The blue gripper', ...benches.arm, (k) => {
    const { box, pole, beam, grade } = k;
    plinth(k, 6.26, 3.66, 1.8);
    k.at(0.08, 0, -0.16, 0, () => {
      box(0, 1.34, -1.46, 5.83, 2.773, 0.16, sea);
      gable(k, 5.86, 3.362, 2.735, 0.391, sea, ink);
      for (const a of pair) {
        box(2.798 * a, 0.426, -0.316, 0.14, 0.853, 2.323, sea);
        if (a === 1) box(2.798 * a, 1.742, -0.316, 0.14, 1.882, 2.323, sea);
        for (const side of pair) box(2.798 * a, 1.36, side * 1.416, 0.147, 2.745, 0.11, chalk);
        box(2.808 * a, 1.36, 1.58, 0.164, 2.764, 0.164, chalk);
        beam([2.804 * a, 2.055, 1.578], [2.031 * a, 2.723, 1.578], 0.118, chalk);
        windowPane(k, 1.805 * a, 2.235, -1.37, 1.236, 0.524, chalk, 0.26);
        hedge(k, 3.391 * a, 0.033, 0.118, 1.052, 0.844, 0x537c4c, paper);
      }
      // A side elevation of the linkage, drawn in faint blue pencil.
      box(0, 1.55, -1.349, 1.944, 1.259, 0.056, pine);
      box(0, 1.55, -1.311, 1.822, 1.131, 0.044, 0xe9d7b0);
      grade(0, () => {
        const lead = 0x6e8190;
        box(0.412, 1.22, -1.284, 0.492, 0.054, 0.015, lead);
        beam([0.412, 1.279, -1.28], [0.139, 1.873, -1.28], 0.056, lead, 0.014);
        beam([0.139, 1.873, -1.28], [-0.46, 1.602, -1.28], 0.056, lead, 0.014);
        for (const [x, y] of [[0.412, 1.279], [0.139, 1.873], [-0.46, 1.602]]) {
          pole(x, y, -1.27, 0.078, 0.012, lead, Math.PI / 2);
          pole(x, y, -1.26, 0.042, 0.01, paper, Math.PI / 2);
        }
        box(-0.46, 1.485, -1.28, 0.327, 0.027, 0.015, lead);
        for (const s of pair) box(-0.46 + s * 0.117, 1.405, -1.28, 0.028, 0.169, 0.015, lead);
        box(-0.46, 1.328, -1.28, 0.12, 0.12, 0.014, red);
      });
      k.solid(0, -0.16, 0, 5.8, 2.881, 2.91);
    });
    trestle(k, 0.1, 0.44, 4.56, 0.94);
    gripper(k);
    grade(0, () => {
      box(1.86, 0.951, 0.378, 0.568, 0.022, 0.443, paper, 0, -0.27);
      box(1.943, 0.977, 0.465, 0.283, 0.026, 0.023, red, 0, 0.94);
      box(1.785, 0.973, 0.256, 0.293, 0.021, 0.072, steel, 0, -0.27);
    });
  });
  scene(ctx, 'Balsa and linen', ...benches.plane, (k) => {
    const { box } = k;
    plinth(k, 4.2, 3.7, 2.55);
    for (const s of pair) {
      hedge(k, 2.425 * s, -0.13, 0.146, 1.62, 0.629, 0x688c4c, red);
      for (const i of pair) box(s * 1.926, 1.306, 1.698 * i, 0.14, 2.84, 0.14, chalk);
    }
    gable(k, 4.368, 3.774, 2.655, 0.274, red, sea);
    box(0, 0.532, -1.643, 4.02, 1.137, 0.116, sea);
    k.solid(0, -0.34, 0, 4.05, 3.29, 3.13);
    trestle(k, 0, 0, 2.4);
    k.at(0, 1.27, 0.08, -0.55, () => biplane(k));
    pilot(k);
  });
  scene(ctx, 'The next parcel', 872, -6.44, -0.652, (k) => {
    plinth(k, 4.174, 2.41, 3.31);
    for (const s of pair) {
      k.box(s * 1.78, 1.283, -0.91, 0.159, 2.589, 0.151, sea);
      k.box(s * 1.78, 1.283, 0.872, 0.149, 2.589, 0.151, sea);
      hedge(k, s < 0 ? -2.519 : 2.34, -0.17, 0.014, 1.269, 0.718, 0x4e7747, gold);
    }
    k.box(0, 1.072, -0.953, 3.534, 2.197, 0.13, 0x754338);
    gable(k, 3.83, 2.146, 2.495, 0.359, sea, ink);
    k.solid(0, -0.418, 0, 3.803, 2.144, 2.92);
    // The shop bicycle stays here. A different rider takes the parcel
    // up the lane, passing in front of the clerk on the way to the quay.
    k.at(-0.777, 0, -0.315, 0.23, () => {
      bicycle(k, 0, 0, 0, 0x9db891);
      k.box(-0.55, 0.846, 0, 0.434, 0.186, 0.273, wood);
      for (const h of [0.785, 0.856, 0.93]) k.box(-0.55, h, 0, 0.457, 0.028, 0.29, pine);
      for (const s of pair) {
        k.box(-0.55 + 0.134 * s, 0.849, 0.143, 0.029, 0.181, 0.019, dark);
        k.box(-0.55 + 0.063 * s, 0.956, 0.037 * s, 0.216, 0.193, 0.052, s < 0 ? paper : blue, 0, 0, -s * 0.19);
      }
    });
    k.box(0.95, 0.564, 0, 0.765, 1.123, 0.696, sea);
    k.box(0.95, 1.281, 0, 0.875, 0.463, 0.755, sea);
    k.box(0.95, 1.321, 0.384, 0.611, 0.12, 0.063, ink);
    k.box(0.95, 1.401, 0.413, 0.681, 0.045, 0.129, brass, 0.21);
    k.box(0.95, 0.902, 0.361, 0.465, 0.351, 0.038, brass);
    k.box(0.95, 0.902, 0.383, 0.428, 0.309, 0.025, paper);
    k.grade(0, () => {
      k.box(0.95, 0.991, 0.398, 0.289, 0.037, 0.01, wine);
      for (let j = 0; j < 3; j++) k.box(0.949, 0.917 - 0.051 * j, 0.398, 0.329, 0.013, 0.01, blue);
    });
    k.box(0.95, 1.566, 0, 0.947, 0.091, 0.832, dark);
    parcel(k, 0.95, 1.614, 0, 0.673, 0.39, 0.557);
    k.at(-0.023, 0, 0.13, 0.061, () => {
      // Keep one palm on the sealed envelope. The other rises in
      // recognition as the front wheel draws level with the counter.
      k.box(-0.091, 1.156, 0.411, 0.292, 0.174, 0.021, paper);
      for (const s of pair) k.beam([-0.091 + 0.14 * s, 1.238, 0.424], [-0.091, 1.143, 0.424], 0.01, pine);
      k.pole(-0.091, 1.144, 0.427, 0.034, 0.016, red, Math.PI / 2);
      person(k, 0, 0, 0, 0, {
        role: 'clerk',
        shirt: 0xc5643e,
        grip: (side, _t, v) => side < 0 && v.set(-0.209, 1.112, 0.411),
        nod: ({ s }) => ctx.calm ? 0 : -0.32 + 0.97 * smooth(858, 866, s) - 0.63 * smooth(867, 873, s),
        gesture: ({ s, time }) => ctx.calm ? 0.27
          : 0.27 + (2.13 + 0.147 * Math.sin(time * 6)) * smooth(856, 861, s) * (1 - smooth(865, 871, s)),
      });
    });
    flowers(k, 1.613, 0, 0.537, 0.66);
  });
}

// The garage drive ends at the chalk parking space. A timber railing
// follows the edge of the millpond just beyond the passenger door.
export function millpond(ctx) {
  const p = ctx.road.lanes.garage.at(ctx.road.lanes.garage.length);
  block(ctx, 'The millpond railing', (k) =>
    k.at(p.x + 2.38, p.y, p.z + 3.557, 0, () => {
      for (let i = 0; i <= 6; i++) {
        const x = (i - 3) * 1.071;
        k.box(x, 0.262, 0, 0.175, 1.65, 0.19, dark);
        k.box(x, 1.047, 0, 0.218, 0.109, 0.228, pine);
        if (i === 0 || i === 6) k.ball(x, 1.165, 0, 0.097, 0.106, 0.097, brass);
      }
      for (const h of [0.392, 0.871]) k.box(0, h, 0, 6.413, 0.126, 0.134, wood);
      k.solid(0, -0.387, 0, 6.613, 0.22, 1.478);
      for (const s of pair) {
        k.box(s * 2.126, 0.689, -0.174, 1.006, 0.267, 0.311, sea);
        flowers(k, s * 2.126, 0.814, -0.174, 0.956, gold);
      }
    }),
  );
}
