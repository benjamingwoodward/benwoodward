// A little street of people who fix things. The unfinished car on the lift
// shows where to find the battery in the working model round the bend.
import { PI, pair, lit, block } from './kit.js';
import { paper, wood, pine, dark, black, blue, red, green, gold, steel, brass, iron, shelf, rack } from './goods.js';
import { address, roof, nameplate } from './houses.js';
import { person } from './people.js';
import { lane, tree, fence, bed } from './lane.js';

function garage(k, w) {
  const { box, ball, pole, beam, shade, at, hinge, grade } = k;
  const brick = 0xa05541,
    d = 4.59,
    h = 3.23;
  k.solid(0, -0.63, -d / 2, w, d, h + 0.6);
  box(0, -0.45, -2.22, w, 0.937, 4.83, 0x817677);
  box(0, h / 2, -d + 0.09, w, h, 0.19, brick);
  roof(k, w, d, h, brick, 'timber', 1);
  for (const s of pair) {
    box(s * (w / 2 - 0.092), h / 2, -d / 2, 0.185, h, d, brick);
    box(s * (w / 2 - 0.19), h / 2, 0, 0.41, h, 0.328, paper);
    beam([s * (w / 2 - 0.19), 2.09, 0.12], [s * (w / 2 - 0.963), 2.661, 0.12], 0.098, pine);
    box(s * (w / 2 - 0.476), 1.247, -0.43, 0.164, 2.526, 0.156, steel);
    box(s * (w / 2 - 0.476), 0.187, -0.43, 0.231, 0.398, 0.233, red);
  }
  box(0, 2.956, 0.019, w, 0.593, 0.279, green);
  nameplate(k, 'REPAIRS', 0, 2.962, 0.165, 0.327);
  box(0, 2.671, 0.033, w + 0.067, 0.106, 0.365, paper);
  shade(0.61, 0.92, () => {
    box(0, 2.951, -1.42, 1.686, 0.077, 0.24, lit(0xffd486));
    shelf(k, 'electrics', 0, 0.947, -4.01, w * 0.81, 3);
    box(0, 0.782, -3.973, w * 0.91, 0.877, 0.78, dark);
    for (let i = 0; i < 8; i++) {
      const x = -1.69 + i * 0.417;
      pole(x, 0.421, -3.263, 0.214, 0.155, black, PI / 2);
      pole(x, 0.421, -3.18, 0.137, 0.054, i % 2 ? steel : brass, PI / 2);
    }
    // The chassis on two ramps, hood lifted. Two runs of cable go to
    // the exposed motor and back again through the passenger compartment.
    at(0.342, 0, -1.445, -0.095, () => {
      for (const s of pair) {
        box(0, 0.213, s * 0.648, 3.149, 0.355, 0.323, blue);
        box(0, 0.402, s * 0.648, 3.274, 0.067, 0.362, steel);
        box(0.022, 0.991, s * 0.699, 2.009, 0.42, 0.092, blue);
        box(-0.21, 1.206, s * 0.678, 1.497, 0.072, 0.158, steel);
        beam([-0.753, 1.206, s * 0.678], [-0.53, 1.723, s * 0.678], 0.057, black);
        beam([-0.514, 1.723, s * 0.678], [0.637, 1.189, s * 0.678], 0.052, steel);
        for (const u of pair) {
          const x = u * 1.005,
            z = s * 0.698;
          pole(x, 0.737, z, 0.321, 0.195, black, PI / 2);
          pole(x, 0.737, z + s * 0.101, 0.179, 0.061, steel, PI / 2);
          pole(x, 0.737, z + s * 0.131, 0.064, 0.055, brass, PI / 2);
        }
      }
      box(-0.021, 0.827, 0, 3.148, 0.319, 1.267, blue);
      box(1.114, 1.032, 0, 0.727, 0.189, 1.385, blue);
      box(1.529, 0.861, 0, 0.163, 0.13, 1.546, steel);
      for (const s of pair) {
        box(1.537, 1.061, s * 0.481, 0.12, 0.128, 0.217, red);
        box(0.434, 1.239, s * 0.301, 0.19, 0.489, 0.506, dark, 0, 0, -0.21);
      }
      box(-0.998, 1.592, 0, 0.962, 0.079, 1.321, blue, 0, 0, -1.146);
      box(-1.242, 1.103, 0, 0.371, 0.297, 0.641, black);
      for (let j = 0; j < 5; j++) pole(-1.109, 1.208, (j - 2) * 0.124, 0.047, 0.199, steel, 0, 0, 0.675);
      for (const s of pair)
        k.line(
          [
            [-1.177, 1.181, 0.317 * s],
            [-1.073, 1.287, 0.461 * s],
            [-0.772, 1.172, 0.549 * s],
            [-0.499, 1.037, 0.514 * s],
          ],
          0.018,
          s === 1 ? red : gold,
        );
    });
    person(k, -1.319, 0.012, -0.269, 2.63, {
      shirt: green,
      coat: blue,
      hat: gold,
      gesture: (t) => 0.97 + 0.222 * Math.sin(t.time * 4.6),
      nod: (t) => -0.213 + 0.19 * Math.cos(t.time * 1.2),
    });
    box(1.773, 0.223, -0.266, 0.763, 0.433, 0.387, red);
    for (let j = 0; j < 3; j++) box(1.773, 0.109 + j * 0.129, -0.062, 0.69, 0.035, 0.057, steel);
  });
}

function glider(k) {
  k.hinge(
    0,
    2.396,
    -0.115,
    0,
    (o, t) => {
      o.rotation.z = 0.117 * Math.sin(t.time * 0.89);
      o.rotation.y = 0.566 + 0.321 * Math.cos(t.time * 0.78);
    },
    () => {
      k.pole(0, -0.27, 0, 0.013, 0.546, iron);
      k.box(0, -0.576, 0, 0.117, 0.144, 1.15, pine);
      k.box(0, -0.501, -0.441, 0.075, 0.236, 0.213, red);
      k.box(0, -0.596, -0.383, 0.486, 0.029, 0.185, paper);
      k.box(0, -0.54, 0.141, 1.56, 0.049, 0.261, paper);
      for (const s of pair) k.box(s * 0.727, -0.542, 0.141, 0.116, 0.058, 0.272, red);
      k.pole(0, -0.57, 0.579, 0.089, 0.136, gold, PI / 2);
      k.hinge(
        0,
        -0.57,
        0.667,
        0,
        (o, t) => {
          o.rotation.z = t.time * 4.31;
        },
        () => {
          k.box(0, 0, 0, 0.033, 0.481, 0.043, dark);
        },
      );
    },
  );
}

export function workshop(ctx) {
  block(ctx, 'Repair lane', (k) => {
    const { plot, parcel, pave, light } = lane(k, ctx);
    pave(459, 501, 1, 1.54, 0xab9282);
    pave(486, 501, -1, 1.257, 0xaa9386);
    parcel(461, 1, 0.947, () => {
      rack(k, 0, 0, 0, blue);
      tree(k, 0.581, 0, -1.417, 1.07);
    });
    plot(
      465,
      1,
      5.347,
      (w) =>
        address(k, w, {
          corner: true,
          paint: 0xbb7756,
          accent: green,
          type: 'brick',
          trade: 'electrics',
          label: 'PARTS',
          height: 5.19,
          room: 'home',
          style: 1,
        }),
      1.497,
    );
    plot(471.566, 1, 7.405, (w) => garage(k, w), 1.463, 4.61);
    light(468.026, 1);
    parcel(476.25, 1, 0.786, () => {
      bed(k, 0, 0, 0, 2.09);
      tree(k, 0, 0, -1.24, 0.832);
    });
    parcel(482.83, 1, 0.54, () => fence(k, 0, 0, 0, 2.7, green));
    plot(
      489.5,
      -1,
      5.721,
      (w) => {
        address(k, w, { corner: true, paint: 0xede0bc, type: 'timber', accent: blue, trade: 'papers', height: 3.022, style: 0 });
        k.box(0, 2.449, 0.564, 0.121, 0.102, 1.131, wood);
        k.at(0, 0, 1.083, 0, () => glider(k));
      },
      1.332,
    );
    plot(
      495.142,
      -1,
      5.208,
      (w) =>
        address(k, w, {
          corner: true,
          paint: 0x83968b,
          type: 'brick',
          accent: gold,
          trade: 'jars',
          label: 'PAINT',
          height: 4.999,
          style: 1,
        }),
      1.415,
    );
    plot(
      492.232,
      1,
      6.286,
      (w) => address(k, w, { corner: true, paint: 0xbc7c5a, type: 'ranch', accent: green, shutters: true, height: 2.71, style: 1 }),
      1.612,
    );
    light(495.486, 1);
    parcel(498.4, 1, 1.729, () => {
      tree(k, -0.813, 0, -1.202, 0.982);
      // A short wheel-test incline beyond the workshop.
      k.box(0, 0.221, 0, 3.36, 0.057, 0.672, pine, 0, 0, 0.139);
      for (const s of pair) k.box(0, 0.275, s * 0.343, 3.359, 0.092, 0.042, dark, 0, 0, 0.139);
      for (let i = 0; i < 4; i++) k.box(i * 0.81 - 0.94, 0.061, 0, 0.117, 0.05 + i * 0.217, 0.584, wood);
      k.box(0.719, 0.379, 0, 0.329, 0.123, 0.194, blue, 0, 0, 0.143);
      for (const s of pair) for (const j of pair) k.pole(0.734 + j * 0.116, 0.364 + j * 0.016, s * 0.114, 0.048, 0.045, black, PI / 2);
    });
  });
}
