// A sequence of things that begin on paper and move: a cart, a gripper,
// a recording needle and a model racing plane on its starting stand.
import { block, pair } from '../streets/kit.js';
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
      grip: (s, t, v) => v.set(-0.21, 0.845, s * 0.154),
      height: 0.646,
      shirt: red,
      seated: true,
      hat: gold,
      reach: true,
      nod: ({ time }) => 0.19 * Math.sin(2 * time),
    });
    person(k, 1.158, 0.02, 0.065, -1.417, {
      role: 'father',
      grip: (s, t, v) => v.set(0.669, 0.974, s * 0.193),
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
  scene(ctx, 'The blue gripper', 588, -6.65, -0.596, (k) => {
    const { box, pole, hinge, beam, grade } = k;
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
        windowPane(k, 1.762 * a, 1.71, -1.37, 1.165, 1.236);
        hedge(k, 3.391 * a, 0.033, 0.118, 1.052, 0.844, 0x537c4c, paper);
      }
      box(0, 1.55, -1.349, 1.944, 1.259, 0.056, pine);
      box(0, 1.55, -1.311, 1.822, 1.131, 0.044, paper);
      for (let i = 0; i < 12; i++)
        box(0.67 - 0.124 * i, 1.45 + 0.21 * Math.sin(i), -1.285, 0.018, 0.44, 0.021, blue, 0, 0, i * 0.26);
      k.solid(0, -0.16, 0, 5.8, 2.881, 2.91);
    });
    trestle(k, 0.1, 0.44, 4.56, 0.94);
    person(k, -1.47, 0, -0.386, 0.31, {
      role: 'robot',
      height: 0.88,
      coat: ink,
      shirt: paper,
      reach: true,
      nod: ({ time }) => 0.19 + 0.1 * Math.sin(1.75 * time),
    });
    box(0.83, 1.023, 0.415, 0.973, 0.158, 0.69, black);
    pole(0.83, 1.159, 0.414, 0.264, 0.169, steel);
    const joint = (x, y) => {
      pole(x, y, 0, 0.18, 0.291, black, Math.PI / 2);
      for (const s of pair) pole(x, y, 0.161 * s, 0.113, 0.044, brass, Math.PI / 2);
    };
    hinge(
      0.83,
      1.22,
      0.412,
      0,
      (o, { time }) => (o.rotation.z = 0.24 + 0.48 * Math.sin(time * 1.67)),
      () => {
        joint(0, 0);
        for (const s of pair) pole(0, 0.52, s * 0.112, 0.086, 1.029, 0x1a66b0);
        joint(0, 1.053);
        hinge(
          0,
          1.053,
          0,
          0,
          (o, { time }) => (o.rotation.z = 1.62 - 0.79 * Math.sin(time * 1.67)),
          () => {
            pole(0, 0.46, 0, 0.112, 0.935, 0x217dd4);
            joint(0, 0.946);
            for (const s of pair) {
              beam([0, 0.91, 0.108 * s], [0, 1.18, 0.205 * s], 0.076, paper);
              beam([0, 1.18, 0.205 * s], [0, 1.37, 0.072 * s], 0.071, paper);
            }
          },
        );
      },
    );
    // The mass stays suspended while paper passes over a pair of drums.
    for (const s of pair) {
      pole(-1.23 + s * 0.531, 1.085, 0.514, 0.141, 0.513, dark, Math.PI / 2);
      box(-1.23 + s * 0.509, 1.381, 0.348, 0.063, 0.826, 0.066, steel);
    }
    box(-1.23, 1.79, 0.347, 1.108, 0.054, 0.066, steel);
    box(-1.23, 1.215, 0.514, 1.081, 0.018, 0.474, paper);
    hinge(
      -1.26,
      1.79,
      0.416,
      0,
      (o, { time }) => (o.rotation.z = 0.147 * Math.sin(time * 3)),
      () => {
        pole(0, -0.233, 0, 0.023, 0.446, ink);
        pole(0, -0.384, 0, 0.104, 0.185, brass);
        beam([0, -0.453, 0], [0.114, -0.561, 0.233], 0.026, red);
      },
    );
    grade(0, () => {
      for (let i = -5; i <= 5; i++)
        box(-1.24 + 0.083 * i, 1.228, 0.525, 0.016, 0.01, 0.056 + Math.abs(Math.sin(7.4 * i)) * 0.133, red);
    });
  });
  scene(ctx, 'Balsa and linen', 671, -6.4, -0.582, (k) => {
    const { box, ball, hinge, pole, beam } = k;
    plinth(k, 4.2, 3.7, 2.55);
    for (const s of pair) {
      hedge(k, 2.425 * s, -0.13, 0.146, 1.62, 0.629, 0x688c4c, red);
      for (const i of pair) box(s * 1.926, 1.306, 1.698 * i, 0.14, 2.84, 0.14, chalk);
    }
    gable(k, 4.368, 3.774, 2.655, 0.274, red, sea);
    box(0, 0.532, -1.643, 4.02, 1.137, 0.116, sea);
    k.solid(0, -0.34, 0, 4.05, 3.29, 3.13);
    trestle(k, 0, 0, 2.4);
    k.at(0, 1.05, 0, 0.53, () => {
      ball(0, 0, 0, 1.38, 0.267, 0.218, gold);
      box(0.044, 0.146, 0, 0.618, 0.058, 3.93, red);
      box(0.044, -0.147, 0, 0.53, 0.058, 3.56, gold);
      for (const s of pair) {
        box(0.044, 0.153, 1.714 * s, 0.632, 0.061, 0.215, chalk);
        for (const x of pair) beam([x * 0.15, 0.146, 1.48 * s], [x * 0.15, -0.161, 1.27 * s], 0.038, dark);
      }
      box(-0.946, 0.23, 0, 0.56, 0.47, 0.076, wine, 0, 0, 0.34);
      box(-0.894, 0.079, 0, 0.33, 0.058, 1.326, red);
      pole(1.128, 0.03, 0, 0.218, 0.38, steel, 0, 0, Math.PI / 2);
      hinge(
        1.37,
        0.03,
        0,
        0,
        (o, { time }) => (o.rotation.x = time * 13),
        () => box(0, 0, 0, 0.077, 1.319, 0.132, dark),
      );
    });
    person(k, -1.38, 0, 1, 0.68, { role: 'flyer', shirt: sea, hat: red });
  });
  scene(ctx, 'The next parcel', 872, -6.44, -0.652, (k) => {
    plinth(k, 4.174, 2.41, 3.31);
    for (const s of pair) {
      k.box(s * 1.78, 1.283, -0.91, 0.159, 2.589, 0.151, sea);
      k.box(s * 1.78, 1.283, 0.872, 0.149, 2.589, 0.151, sea);
      hedge(k, s * 2.34, -0.17, 0.014, 1.269, 0.718, 0x4e7747, gold);
    }
    k.box(0, 1.072, -0.953, 3.534, 2.197, 0.13, 0x985743);
    gable(k, 3.83, 2.146, 2.495, 0.359, sea, ink);
    k.solid(0, -0.418, 0, 3.803, 2.144, 2.92);
    bicycle(k, -0.681, 0.011, 0.331, wine, true);
    k.box(0.95, 0.564, 0, 0.765, 1.123, 0.696, sea);
    k.box(0.95, 1.281, 0, 0.875, 0.463, 0.755, sea);
    k.box(0.95, 1.321, 0.384, 0.611, 0.12, 0.063, ink);
    k.box(0.95, 0.925, 0.364, 0.374, 0.363, 0.029, paper);
    k.box(0.95, 1.566, 0, 0.947, 0.091, 0.832, dark);
    parcel(k, 0.95, 1.614, 0, 0.673, 0.39, 0.557);
    person(k, 0.185, 0, -0.36, 1.059, {
      role: 'porter',
      shirt: blue,
      hat: gold,
      bag: true,
      gesture: ({ time }) => 0.62 + 0.42 * Math.sin(time * 2),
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
