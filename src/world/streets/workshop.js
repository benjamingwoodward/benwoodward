import { urn, vine, hedge, verge, banking } from './edges.js';
import { projecting } from './fronts.js';
// A little street of people who fix things. The unfinished car on the lift
// shows where to find the battery in the working model round the bend.
import { PI, pair, lit, block, stone } from './kit.js';
import { paper, wood, pine, dark, black, blue, red, green, gold, steel, brass, iron, shelf, rack } from './goods.js';
import { address, roof, nameplate } from './houses.js';
import { person } from './people.js';
import { lane, tree, bed } from './lane.js';

function garage(k, w) {
  const { box, pole, beam, shade, at } = k;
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
      role: 'mechanic',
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
    engineeringStreet(ctx, k);
    retainingWall(k, ctx.road);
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
      tree(k, 0, 0, -3.34, 0.754);
    });
    parcel(482.83, 1, 0.717, () => {
      urn(k, -1.21, 0, 0, gold);
      urn(k, 1.211, 0, 0, red);
      hedge(k, 0, 0.011, 0, 2.203, 0.384, 0x768737);
    });
    plot(
      489.5,
      -1,
      5.721,
      (w) => {
        address(k, w, { paint: 0xede0bc, type: 'timber', accent: blue, trade: 'papers', height: 3.022, style: 0 });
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
      (w) => address(k, w, { paint: 0xbc7c5a, type: 'ranch', accent: green, shutters: true, height: 2.71, style: 1 }),
      1.612,
    );
    light(495.486, 1);
    parcel(498.4, 1, 1.729, () => {
      tree(k, -0.813, 0, -3.341, 0.856);
      // A short wheel-test incline beyond the workshop.
      k.box(0, 0.221, 0, 3.36, 0.057, 0.672, pine, 0, 0, 0.139);
      for (const s of pair) k.box(0, 0.275, s * 0.343, 3.359, 0.092, 0.042, dark, 0, 0, 0.139);
      for (let i = 0; i < 4; i++) k.box(i * 0.81 - 0.94, 0.061, 0, 0.117, 0.05 + i * 0.217, 0.584, wood);
      k.box(0.719, 0.379, 0, 0.329, 0.123, 0.194, blue, 0, 0, 0.143);
      for (const s of pair) for (const j of pair) k.pole(0.734 + j * 0.116, 0.364 + j * 0.016, s * 0.114, 0.048, 0.045, black, PI / 2);
    });
  });
}

// A full-sized copy of one of the diagrams. The grid, battery symbol,
// two broken leads and tiny wheel sections are separate strokes in space.
function workingDrawing(k, w, h, tint = 0xefe1b6, ink = 0x254e6c) {
  const { box, pole, beam } = k;
  box(0, 0, 0, w + 0.19, h + 0.172, 0.137, dark);
  box(0, 0, 0.076, w + 0.096, h + 0.08, 0.064, pine);
  box(0, 0, 0.127, w, h, 0.063, tint);
  const minor = 0x9db5b1;
  k.grade(0, () => {
    for (let n = -6; n <= 6; n++) box(0, (n * h) / 13, 0.166, w, 0.011, 0.012, minor);
    for (let n = -11; n <= 11; n++) box((n * w) / 23, 0, 0.166, 0.012, h, 0.012, minor);
  });
  const line = (x1, y1, x2, y2, c = ink, t = 0.023) => beam([w * x1, h * y1, 0.201], [w * x2, h * y2, 0.201], t, c);
  const edge = (x, y, a, b, c) => {
    line(x, y, x + a, y, c);
    line(x, y + b, x + a, y + b, c);
    line(x, y, x, y + b, c);
    line(x + a, y, x + a, y + b, c);
  };
  edge(-0.429, -0.014, 0.202, 0.189);
  for (const s of pair) {
    box((-0.327 + s * 0.064) * w, 0.179 * h, 0.192, 0.081, 0.091, 0.048, ink);
    line(-0.327 + s * 0.064, 0.209, -0.327 + s * 0.064, 0.28);
    line(-0.327 + s * 0.064, 0.28, s > 0 ? -0.027 : -0.449, 0.28, s > 0 ? red : ink);
  }
  line(-0.301, 0.064, -0.239, 0.064, red);
  line(-0.271, 0.025, -0.271, 0.106, red);
  line(-0.401, 0.064, -0.353, 0.064);
  for (let i = 0; i < 5; i++) line(-0.414, -0.141 - i * 0.048, -0.323 + 0.054 * Math.sin(i), -0.141 - i * 0.048, ink, 0.013);
  line(-0.038, 0.256, 0.072, 0.256, red);
  line(0.071, 0.256, 0.071, 0.149, red);
  const profile = [
    [-0.008, -0.038],
    [0.049, 0.013],
    [0.149, 0.058],
    [0.207, 0.186],
    [0.338, 0.186],
    [0.397, 0.059],
    [0.439, 0.031],
    [0.439, -0.119],
    [-0.008, -0.119],
    [-0.008, -0.038],
  ];
  for (let i = 1; i < profile.length; i++) line(...profile[i - 1], ...profile[i]);
  line(0.196, 0.06, 0.381, 0.06);
  line(0.276, 0.185, 0.276, 0.059);
  for (const u of [0.094, 0.353]) {
    pole(w * u, -0.124 * h, 0.207, w * 0.058, 0.058, ink, PI / 2);
    pole(w * u, -0.124 * h, 0.249, w * 0.045, 0.048, tint, PI / 2);
    pole(w * u, -0.124 * h, 0.294, w * 0.019, 0.028, ink, PI / 2);
    line(u, -0.234, u, -0.37, red, 0.017);
  }
  line(0.094, -0.341, 0.353, -0.341, red, 0.017);
  for (const s of pair) for (const t of pair) k.ball(s * w * 0.459, t * h * 0.441, 0.204, 0.029, 0.03, 0.029, brass);
}

function cell(k) {
  const { box, pole } = k;
  box(0, 0.146, 0, 0.461, 0.279, 0.297, 0x36475a);
  box(0, 0.318, 0, 0.477, 0.072, 0.318, red);
  for (const s of pair) pole(s * 0.154, 0.367, 0, 0.036, 0.093, steel);
  box(0, 0.139, 0.153, 0.332, 0.172, 0.029, paper);
  nameplate(k, '12V', 0, 0.142, 0.183, 0.096, blue, false);
}

function batteryBench(k) {
  const { box, pole } = k;
  box(0, 0.772, 0, 1.824, 0.093, 0.727, pine);
  box(0, 0.297, 0, 1.759, 0.069, 0.511, dark);
  for (const s of pair) for (const t of pair) box(s * 0.789, 0.369, 0.241 * t, 0.061, 0.772, 0.069, steel);
  k.at(-0.49, 0.825, 0, 0.084, () => cell(k));
  pole(0.341, 1.03, 0, 0.173, 0.492, steel, 0, 0, PI / 2);
  for (const s of pair) {
    pole(0.342 + s * 0.213, 1.031, 0, 0.184, 0.066, blue, 0, 0, PI / 2);
    box(0.333 + s * 0.19, 0.903, 0, 0.068, 0.181, 0.33, black);
  }
  pole(0.629, 1.031, 0, 0.044, 0.211, steel, 0, 0, PI / 2);
  for (const t of pair) {
    k.line(
      [
        [-0.489 + t * 0.154, 1.192, 0],
        [-0.451 + t * 0.172, 1.322, 0.112],
        [-0.206 + t * 0.185, 1.293, 0.158],
        [-0.092 + t * 0.076, 1.022, 0.097],
        [0.143, 1.02, 0.044 * t],
      ],
      0.014,
      t < 0 ? blue : red,
    );
  }
  for (let i = 0; i < 5; i++) pole(-0.621 + i * 0.281, 0.439, 0, 0.087, 0.248, i % 2 ? red : green);
}

function engineeringStreet(ctx, k) {
  const { parcel: lot } = lane(k, ctx);
  lot(465, 1, 1.497, () => {
    // Visible already on approach, before rounding the other road.
    k.at(2.921, 2.472, -2.212, PI / 2, () => workingDrawing(k, 3.312, 1.964));
    for (const s of pair) {
      k.box(2.972, 1.673, -2.212 + s * 1.351, 0.143, 3.564, 0.095, wood);
      k.pole(2.994, 3.497, -2.212 + s * 1.351, 0.066, 0.332, brass);
    }
    k.at(0.321, 0, 0.563, -0.142, () => batteryBench(k));
    k.gleam(0.027, 1.382, 0.455, 0.711);
    for (let j = 0; j < 3; j++) {
      k.box(-0.664 + j * 0.718, 2.691, 0.607, 0.071, 0.084, 1.097, iron, 0.061);
    }
    k.box(0, 2.761, 0.632, 5.206, 0.091, 1.117, 0x385c62, 0.056);
  });
  lot(471.566, 1, 1.463, () => {
    for (const s of pair) {
      const x = s * 2.692;
      k.at(x, 0, 0.74, 0.262, () => {
        for (let i = 0; i < 3; i++) {
          k.pole(0, 0.119 + i * 0.21, 0, 0.351, 0.193, black);
          k.pole(0, 0.119 + i * 0.21, 0, 0.356, 0.044, 0x4e4951);
        }
        k.pole(0, 0.664, 0, 0.222, 0.051, steel);
        k.pole(0, 0.684, 0, 0.133, 0.026, black);
      });
    }
    // A mechanic's clock and two oil-can lights under the gable.
    k.pole(0, 3.993, 0.183, 0.439, 0.098, blue, PI / 2);
    k.pole(0, 3.993, 0.249, 0.373, 0.061, paper, PI / 2);
    k.box(0.091, 4.096, 0.292, 0.04, 0.323, 0.034, iron, 0, 0, -0.709);
    k.box(-0.119, 4.008, 0.292, 0.251, 0.041, 0.033, red);
    for (const s of pair) {
      k.line(
        [
          [2.252 * s, 3.229, 0.067],
          [2.252 * s, 3.389, 0.249],
          [2.252 * s, 3.37, 0.669],
          [2.252 * s, 3.138, 0.669],
        ],
        0.029,
        iron,
      );
      k.pole(2.252 * s, 3.146, 0.669, 0.204, 0.143, red);
      k.ball(2.252 * s, 3.068, 0.669, 0.141, 0.083, 0.129, lit(0xffd483));
      k.gleam(2.252 * s, 3.019, 0.669, 0.716);
    }
  });
  lot(489.5, -1, 1.332, () => {
    for (const s of pair) k.box(-3.178, 1.421, -2.148 + s * 1.169, 0.114, 2.829, 0.124, blue);
    k.at(-3.149, 1.695, -2.148, -PI / 2, () => workingDrawing(k, 2.824, 1.63, 0x315f88, paper));
    nameplate(k, 'PLANS', 0, 2.611, 0.184, 0.234, paper);
    urn(k, 1.551, 0.023, 0.436, red);
    k.at(1.125, -0.012, 0.598, 0, () => {
      k.box(0, 0.33, 0, 0.618, 0.639, 0.517, wood);
      for (let i = 0; i < 5; i++) {
        const x = -0.207 + i * 0.114;
        k.pole(x, 0.824, 0.128 * Math.cos(i), 0.057, 0.711 + 0.286 * Math.sin(i), paper, 0.116, 0, 0.134);
        k.pole(x, 0.808, 0.132 * Math.cos(i), 0.062, 0.071, i % 2 ? red : blue, 0.116, 0, 0.134);
      }
    });
  });
  lot(492.232, 1, 1.612, () => {
    for (const s of pair) k.box(3.289, 1.169, -2.381 + s * 1.273, 0.133, 2.342, 0.111, dark);
    k.at(0.534, 0, 0.826, -0.056, () => batteryBench(k));
    person(k, -0.712, 0, 0.798, 0.982, {
      role: 'youngBen',
      shirt: green,
      height: 0.78,
      nod: (t) => 0.53 * Math.cos(t.time * 1.67),
      gesture: (t) => 1 + 0.348 * Math.sin(2.14 * t.time),
    });
    k.at(3.271, 1.352, -2.381, PI / 2, () => workingDrawing(k, 2.789, 1.402));
  });
  lot(495.142, -1, 1.415, () => {
    vine(k, 2.082, 0.051, 0.258, 3.414, -1);
    projecting(k, -1.427, 3.226, 'post', 0x356452);
  });
  lot(485.317, 1, 1.313, () => {
    hedge(k, 0, 0.02, -0.482, 3.541, 0.62, 0x638233, 0xd39132);
    tree(k, 0.216, 0, -3.33, 0.644, 0x74873d);
  });
  lot(482.133, -1, 1.172, () => {
    banking(k, 2.912, 0x98806f);
    tree(k, 0, -0.112, -2.842, 0.677, 0x7c8b47);
  });
  for (const s of [484.553, 499.571, 502.079])
    lot(s, -1, 1.843, () => {
      hedge(k, 0, 0.021, -0.13, 2.535, 0.482, 0x727c3d, 0xcf6748);
      verge(k, 0, 0, 0.171, 2.41, 0x829143, 0xe8b438);
    });
}

// The two arms of the route almost touch here. A narrow coursed retaining
// wall shows which lane continues uphill, without taking a car's width away.
function retainingWall(k, road) {
  const { box, pole, at } = k;
  function shoulder(m) {
    const p = road.at(m, -road.width(m) * 0.5 - 0.106);
    return [p.x, p.y, p.z];
  }
  let [x, y, z] = shoulder(455);
  for (let m = 456; m <= 482; m++) {
    const [u, v, w] = shoulder(m);
    const len = Math.hypot(u - x, w - z),
      pitch = Math.atan2(v - y, len);
    const h = 0.778 * Math.min(1, (m - 454) / 3, (484 - m) / 3);
    at((x + u) * 0.5, (y + v) * 0.5, (z + w) * 0.5, Math.atan2(z - w, u - x), () => {
      const d = m >= 464 && m < 478 ? 0.181 : 0.269;
      box(0, h * 0.5 - 1.621, 0, len + 0.037, 3.246 + h, d, stone(m % 3 ? 0x928575 : 0x877760), 0, 0, pitch);
      box(0, h - 0.035, 0, len + 0.009, 0.117, d + 0.087, 0xd9c396, 0, 0, pitch);
      box(0, h - 0.139, 0, len + 0.018, 0.052, d + 0.036, dark, 0, 0, pitch);
      if (!(m % 4)) {
        box(0, h + 0.089, 0, 0.277, 0.287, d + 0.043, 0x826046);
        box(0, h + 0.227, 0, 0.331, 0.075, d + 0.096, 0xdac6a8);
        if (m === 460 || m === 476) {
          pole(0, h + 0.604, 0, 0.054, 0.711, iron);
          box(0, h + 0.971, 0, 0.173, 0.246, 0.172, lit(0xffcd7b));
          box(0, h + 1.096, 0, 0.239, 0.063, 0.241, iron);
          k.gleam(0, h + 0.977, 0, 0.694);
        }
      }
      if (m === 460 || m === 462 || m === 480) vine(k, 0.062, h - 0.722, -0.159, 0.86, 1, 0x7e864b);
    });
    [x, y, z] = [u, v, w];
  }
}
