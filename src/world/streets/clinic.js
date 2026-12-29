// The route to the hall begins in a waiting room. The grid of dates behind
// the counter will recur in a diary and then, much larger, on the screen.
import { hedge, urn, wall, vine, verge } from './edges.js';
import { location } from '../route.js';
import { switchboard } from '../glances.js';
import { CLOSE, PI, pair, block, lit, metal, blockwork, smooth } from './kit.js';
import { paper, pine, dark, wood, black, blue, red, green, gold, steel, brass, iron, chair, bookPile, bench, flowers } from './goods.js';
import { address, roof, nameplate, door, sash } from './houses.js';
import { person } from './people.js';
import { lane, tree, bed } from './lane.js';

const mint = 0x368984,
  glass = 0x3e626e,
  cream = 0xf1dbc1;

function dates(k, x, y, z) {
  k.box(x, y, z, 1.147, 1.05, 0.078, green);
  k.box(x, y - 0.045, z + 0.058, 1.074, 0.862, 0.05, paper);
  for (let n = 0; n < 35; n++) {
    const u = x + ((n % 7) - 3) * 0.14,
      v = y + 0.276 - Math.floor(n / 7) * 0.157;
    k.box(u, v, z + 0.096, 0.115, 0.116, 0.026, n === 23 ? red : n % 7 > 4 ? 0xc5c6c2 : 0x8abfbd);
    if (n % 7 < 5 && n !== 23) k.box(u, v, z + 0.114, 0.082, 0.014, 0.013, paper, 0, 0, 0.62);
  }
  for (const s of pair) k.box(x + s * 0.316, y + 0.467, z + 0.034, 0.066, 0.162, 0.077, steel);
}

function waiting(k, w) {
  const { box, pole, solid, shade, grade } = k;
  const a = w / 2;
  solid(0, -0.46, -1.818, w, 3.613, 4.309, 'stone');
  grade(2, () => {
    box(0, -0.373, -1.726, w + 0.191, 0.794, 3.927, 0xb29f8e);
    box(0, 1.566, -3.623, w, 3.141, 0.214, cream);
    for (const s of pair) box(s * (a - 0.092), 1.567, -1.799, 0.204, 3.187, 3.599, cream);
    box(0, 3.32, -1.71, w + 0.041, 0.554, 3.731, mint);
  });
  roof(k, w, 3.676, 3.59, glass, 'flat');

  box(0, 2.936, 0.436, w + 0.452, 0.149, 1.049, paper);
  for (let i = -2; i <= 2; i++) box(((a - 0.048) * i) / 2, 1.476, 0.087, 0.079, 2.962, 0.146, glass);
  for (const s of pair) {
    box(s * a * 0.5, 0.276, 0.034, a, 0.518, 0.184, mint);
    box(s * a * 0.5, 0.534, 0.159, a + 0.041, 0.089, 0.32, paper);
    box(s * a * 0.515, 2.471, 0.095, a, 0.051, 0.095, glass);
    box(s * a * 0.788, 2.781, 0.085, 0.614, 0.044, 0.069, steel);
  }
  shade(0.52, 1.032, () => {
    box(0, 2.841, -1.893, 2.64, 0.078, 0.56, lit(0xffdfaa, 0.61));
    for (let n = 0; n < 3; n++) chair(k, 0.13 + n * 0.774, 0.042, -1.251, 0, mint);
    person(k, 0.89, 0.034, -1.25, 0.084, {
      role: 'waiting',
      seated: true,
      shirt: paper,
      coat: 0xa65337,
      gesture: (t) => 0.299 + 0.113 * Math.cos(t.time * 0.98),
      nod: (t) => -0.286 * Math.sin(t.time * 0.67),
    });
    bookPile(k, 1.687, 0.521, -1.147, 3);
    dates(k, 0.722, 1.824, -3.432);
    for (const a of pair) box(-1.38 + a * 0.873, 0.541, -1.576, 0.073, 1.042, 0.802, mint);
    box(-1.38, 0.583, -1.218, 1.723, 1.042, 0.073, mint);
    box(-1.38, 1.128, -1.568, 1.906, 0.114, 0.814, pine);
    box(-0.977, 1.377, -1.551, 0.513, 0.342, 0.076, black, 0.115);
    box(-0.977, 1.199, -1.547, 0.184, 0.061, 0.235, iron);
    box(-1.711, 1.199, -1.498, 0.316, 0.027, 0.398, paper, 0, 0.316);
    k.pole(-1.777, 1.223, -1.421, 0.014, 0.207, red, 1.573, 0.387);
    person(k, -1.639, 0.061, -2.141, 0.137, {
      role: 'nurse',
      shirt: mint,
      calling: true,
      nod: (t) => 0.257 + 0.346 * Math.sin(t.time * 0.68),
    });
    box(2.236, 0.433, -2.313, 0.448, 0.841, 0.412, paper);
    pole(2.236, 1.137, -2.313, 0.177, 0.495, metal(0x729eae));
    box(2.236, 0.661, -2.074, 0.191, 0.227, 0.102, blue);
    flowers(k, 1.838, 1.917, -3.308, 0.646, gold);
    box(1.838, 1.713, -3.356, 0.897, 0.131, 0.46, pine);
  });
}

function entrance(k, w) {
  k.solid(0, -0.233, -1.813, w, 3.693, 3.48);
  k.box(0, 1.243, -1.834, w, 3.698, 3.674, cream);
  door(k, 0, 0.201, mint, 1.608, 0, true);
  k.box(0, 2.749, 0.28, w + 0.132, 0.184, 1.31, glass);
  k.box(0, 2.673, 0.938, w + 0.166, 0.161, 0.123, paper);
  roof(k, w, 3.677, 3.107, glass, 'flat');
  for (const s of pair) k.pole(s * (w * 0.5 - 0.142), 1.367, 0.875, 0.053, 2.742, steel);
  // Hanging clock with both hands turning slowly in the quiet.
  k.box(-0.53, 3.427, 0.974, 0.082, 0.086, 2.021, iron);
  k.at(-0.53, 2.824, 1.751, PI / 2, () => {
    k.pole(0, 0, 0, 0.557, 0.218, glass, PI / 2);
    for (const s of pair) {
      k.pole(0, 0, 0.119 * s, 0.515, 0.043, paper, PI / 2);
      for (let i = 0; i < 12; i++)
        k.box(0.409 * Math.sin((i * PI) / 6), 0.409 * Math.cos((i * PI) / 6), 0.152 * s, 0.033, 0.106, 0.032, mint, 0, 0, (-i * PI) / 6);
      k.hinge(
        0,
        0,
        0.177 * s,
        0,
        (o, t) => {
          o.rotation.z = -s * (0.523 + t.time * 0.00174);
        },
        () => k.box(0, 0.151, 0, 0.034, 0.341, 0.033, black),
      );
      k.hinge(
        0,
        0,
        0.205 * s,
        0,
        (o, t) => {
          o.rotation.z = (-s * t.time * PI) / 30;
        },
        () => k.box(0, 0.152, 0, 0.02, 0.431, 0.02, red),
      );
    }
  });
}

function badge(k, x, y, z, yaw, tone) {
  const { box, at } = k;
  at(x, y, z, yaw, () => {
    box(0, 0.009, 0, 0.155, 0.014, 0.191, 0xc2b6ac);
    box(0, 0.018, 0, 0.137, 0.008, 0.178, paper);
    box(0, 0.023, -0.063, 0.137, 0.012, 0.049, tone);
    box(-0.033, 0.025, -0.01, 0.041, 0.007, 0.045, blue);
    for (let i = 0; i < 3; i++) box(0.023, 0.026, -0.023 + i * 0.017, 0.058 - 0.007 * i, 0.009, 0.007, black);
    for (let i = 0; i < 8; i++) box(-0.054 + i * 0.015, 0.026, 0.049, 0.006 + 0.002 * (i % 3), 0.008, 0.035, black);
    box(0, 0.032, -0.094, 0.025, 0.012, 0.048, steel);
    const cord = [
      [0, 0.022, -0.101],
      [-0.079, 0.009, -0.148],
      [-0.088, 0.011, -0.244],
      [-0.046, 0.012, -0.286],
      [0.044, 0.013, -0.277],
      [0.071, 0.011, -0.196],
      [0.047, 0.009, -0.154],
      [0, 0.022, -0.101],
    ];
    k.line(cord, 0.01, tone);
  });
}
function cable(k, x, y, z, r, c, n = 3) {
  let prev;
  for (let j = 0; j <= n * 15; j++) {
    const a = (j * PI * 2) / 15,
      rad = r + j * 0.00055,
      p = [x + Math.cos(a) * rad, y + 0.011 + 0.00048 * j, z + Math.sin(a) * rad];
    if (prev) k.beam(prev, p, 0.011, c, 0);
    prev = p;
  }
  k.box(x + r + 0.018, y + 0.035, z + 0.046, 0.041, 0.029, 0.087, c);
  k.box(x + r + 0.018, y + 0.035, z + 0.096, 0.031, 0.017, 0.022, steel);
  k.box(x - r - 0.013, y + 0.036, z, 0.078, 0.031, 0.026, red);
}
function backstage(k) {
  const { box, pole, beam } = k;
  // A covered way behind the curtains. The passage goes round the back of
  // the case, allowing the trophy and projection to keep their sightlines.
  for (const s of pair) {
    box(9.762 + 1.128 * s, 1.661, -6.471, 0.172, 3.096, 1.783, 0x5e4242);
    box(9.762 + 1.128 * s, 1.838, -5.552, 0.227, 3.53, 0.24, dark);
    box(9.762 + 1.128 * s, 0.668, -5.331, 0.301, 1.107, 0.153, 0x80654d);
  }
  box(9.762, 3.313, -6.371, 2.427, 0.309, 1.951, 0x584442);
  nameplate(k, 'STAGE', 9.762, 3.319, -5.394, 0.191, pine);
  box(9.762, 1.433, -7.396, 2.192, 2.627, 0.125, 0x29353e);
  for (let j = 0; j < 4; j++) box(9.771, 0.179 + j * 0.112, -5.822 - j * 0.414, 2.111, 0.116 + j * 0.226, 0.427, 0x825f4d);
  for (const s of pair) beam([9.762 + s * 0.894, 0.811, -5.539], [9.762 + s * 0.894, 1.427, -7.197], 0.034, brass);
  box(6.683, 0.544, -6.277, 1.883, 0.833, 0.822, 0x29343d);
  for (let j = 0; j < 3; j++) {
    box(6.683, 0.236 + 0.237 * j, -5.845, 1.819, 0.211, 0.058, iron);
    for (let u = 0; u < 8; u++) pole(6.024 + u * 0.189, 0.226 + 0.237 * j, -5.798, 0.046, 0.05, steel, PI / 2);
  }
  cable(k, 6.684, 0.965, -6.243, 0.248, black);
  cable(k, 7.331, 0.971, -6.174, 0.181, 0x647480);
}

export function clinic(ctx) {
  block(ctx, 'Waiting rooms', (k) => {
    const { plot, parcel, walks, light } = lane(k, ctx);
    walks(2628, 2662, 0xb7aca1, 1.489);
    medicalRow(k, ctx);
    plot(switchboard.s, 1, 5.12, (w) => exchange(k, w), switchboard.setback);
    plot(2637.669, 1, 6.619, (w) => waiting(k, w), 1.622);
    plot(2642.731, 1, 3.722, (w) => entrance(k, w), 1.966);
    plot(
      2647.283,
      1,
      5.077,
      (w) =>
        address(k, w, {
          corner: true,
          trade: 'bottles',
          label: 'PHARMACY',
          type: 'flat',
          paint: 0xafd4ba,
          accent: mint,
          striped: true,
          style: 2,
          height: 3.117,
        }),
      1.479,
    );
    plot(
      2652.416,
      1,
      5.033,
      (w) =>
        address(k, w, {
          corner: true,
          trade: 'books',
          label: 'NEWS',
          type: 'ranch',
          paint: 0xedb875,
          accent: red,
          style: 2,
          height: 3.192,
        }),
      1.597,
    );
    parcel(2658.17, 1, 1.741, () => {
      tree(k, 0.756, 0, -4.293, 1.072);
      bench(k, 0, 0, 0.533);
    });
    light(2634.449, 1);
    light(2656.11, 1);
    parcel(2634.723, -1, 1.151, () => {
      bed(k, 0, 0, 0.063, 2.747);
      tree(k, 0, 0, -2.022, 0.941);
    });
    parcel(2643.8, -1, 1.273, () => {
      bench(k, 0, 0, 0);
      tree(k, -0.493, -0.049, -3.967, 0.973);
    });
    parcel(2654.725, -1, 1.112, () => {
      bed(k, 0, 0, 0.053, 2.864, red);
      tree(k, -1.23, 0, -4.392, 0.843);
    });
  });
  block(ctx, 'A half-packed bag', (k) => {
    k.at(...location(1084, [94.5, 29.46, -53.3]), (145 * PI) / 180, () =>
      k.shade(0.36, 0.14, () => {
        backstage(k);
        k.at(3.3, 0.911, 8.3, (8 * PI) / 180, () => {
          badge(k, 0.736, 0, 0.278, -0.521, 0xb34d42);
          badge(k, -1.183, 0, 0.261, 0.226, 0x387596);
          cable(k, -0.757, 0, -0.213, 0.109, black, 2);
        });
        for (let i = 0; i < 4; i++) badge(k, -0.576, 0.901, -1.563 + i * 1.95, 0.1 + 0.46 * i, i % 2 ? blue : red);
        cable(k, -8.427, 0.121, -2.111, 0.232, 0x37424c, 3);
      }),
    );
  });
}

// The second pair carries a call from one row to the next. Solve the
// socket, grip and loose end of the lead from the same plug position.
function patchCall(k, x, coat) {
  const plug = { y: 1.347, z: -1.059 };
  k.hinge(x, plug.y, plug.z, 0, (o, { time }) => {
    const u = (time % 4.4) / 4.4;
    const p = Math.min(u, 1 - u) * 2;
    plug.y = 1.347 + .176 * smooth(.26, .62, p);
    plug.z = -1.059 + .143 * (smooth(.11, .29, p) - smooth(.6, .79, p));
    o.position.set(x, plug.y, plug.z);
  }, () => {
    k.pole(0, 0, -.097, .023, .139, brass, PI / 2);
    k.pole(0, 0, .022, .041, .142, gold, PI / 2);
    k.pole(0, 0, -.032, .045, .019, black, PI / 2);
  });
  k.pole(x, 1.095, -.945, .052, .019, brass);
  k.hinge(x, 1.095, -.945, 0, o => {
    const y = plug.y - 1.095, z = plug.z + .079 + .945;
    o.rotation.x = Math.atan2(z, y);
    o.scale.y = Math.hypot(y, z);
  }, () => k.pole(0, .5, 0, .013, 1, black));
  person(k, x + .218, .041, -.575, PI, {
    role: 'exchange', shirt: cream, coat,
    nod: t => .173 * Math.cos(t.time * 1.24),
    grip(side, _t, palm) {
      if (side > 0) palm.set(x, plug.y, plug.z + .008);
      else palm.set(x + .48, 1.151, -.883);
      return true;
    },
  });
}

// A telephone exchange recedes into the background just as the medical
// centre comes into view. Dozens of lights, then a single raised receiver.
function exchange(k, w) {
  const { box, pole, ball, beam, solid, grade, at } = k;
  const plum = 0x724b4a,
    greenGrey = 0x345a5d,
    limestone = 0xe8cd9c;
  solid(0, -0.62, -1.976, w, 4.179, 5.64, 'stone');
  grade(2, () => {
    box(0, -0.422, -1.871, w + 0.117, 0.881, 4.249, 0x73524c);
    box(0, 2.514, -3.112, w, 5.089, 2.031, blockwork(plum));
    box(0, 3.846, -1.144, w, 2.401, 2.27, blockwork(plum));
    for (const s of pair) box(s * (w * 0.5 - 0.193), 1.431, -1.11, 0.388, 2.821, 2.326, blockwork(plum));
  });
  roof(k, w, 4.114, 5.041, greenGrey, 'flat');
  for (const s of pair) {
    const x = s * (w * 0.5 - 0.164);
    box(x, 2.642, 0.086, 0.223, 5.223, 0.293, limestone);
    for (let i = 0; i < 3; i++) box(x - 0.136 * s, 5.243 + i * 0.174, 0.047, 0.451 - i * 0.097, 0.196, 0.318, limestone);
    at(s * (w * 0.5 + 0.011), 0, -2.101, s * PI * 0.5, () => {
      for (let i = -1; i <= 1; i++) {
        sash(k, i * 1.174, 0.737, 0.023, 0.817, 1.641, limestone, 'exchange', i === 0, 2);
        sash(k, i * 1.174, 3.422, 0.023, 0.676, 1.161, limestone, 'exchange', i !== 0, 2);
      }
      box(0, 2.876, 0.093, 4.232, 0.504, 0.231, greenGrey);
      nameplate(k, 'TELEPHONE', 0, 2.884, 0.218, 0.217, paper, false);
    });
  }
  box(0, 2.801, 0.093, w - 0.37, 0.526, 0.279, greenGrey);
  nameplate(k, 'EXCHANGE', 0, 2.788, 0.253, 0.291, paper, false);
  for (let j = -2; j <= 2; j++) sash(k, j * w * 0.177, 3.394, 0.039, w * 0.133, 1.207, limestone, 'exchange', j % 2 === 0, 1);
  box(0, 0.428, -0.097, w - 0.514, 0.866, 0.244, greenGrey);
  box(0, 0.939, -0.006, w - 0.465, 0.134, 0.511, limestone);
  box(0, 2.537, 0.076, w + 0.143, 0.085, 0.574, limestone);
  for (let i = -1; i <= 1; i++) box(i * (w - 0.551) * 0.39, 1.761, 0.026, 0.037, 1.681, 0.094, pine);
  k.shade(0.47, 0.51, () => {
    box(0, 1.73, -1.484, w - 0.603, 1.558, 0.341, 0x423840);
    box(0, 1.044, -1.067, w - 0.584, 0.091, .493, wood);
    box(0, .513, -1.233, w - .69, .976, .137, dark);
    const gap = (w - .916) / 9;
    // Small porcelain plugs and pairs of insulated leads.
    for (let i = 0; i < 10; i++) {
      const x = (i - 4.5) * gap, socket = x - .069;
      box(x, 1.722, -1.302, .411, 1.163, .089, i % 2 ? 0x483539 : 0x284347);
      box(x, 2.213, -1.248, .334, .088, .022, brass);
      box(x, 2.213, -1.232, .281, .058, .012, paper);
      box(x, 1.204, -1.245, .336, .051, .043, black);
      for (let n = 0; n < 5; n++) {
        const y = 1.347 + n * 0.176;
        pole(socket, y, -1.237, .055, .067, brass, PI / 2);
        grade(CLOSE, () => pole(socket, y, -1.206, .035, .015, black, PI / 2));
        pole(x + .083, y, -1.232, .051, .062, 0x543c2f, PI / 2);
      }
      // Recess a bank of lights behind the brass collars when it goes
      // dark. Two alternating circuits keep every lamp on the same socket.
      for (let bank = 0; bank < 2; bank++) {
        k.hinge(x + .083, 1.347, -1.209, 0, (o, t) => {
          const pulse = Math.sin(t.time * (1.48 + .27 * bank) + i * 2.4 + bank * 2.1);
          o.position.z = -1.244 + .047 * smooth(-.55, .1, pulse);
        }, () => {
          for (let j = bank; j < 5; j += 2) ball(0, j * .176, 0, .039, .039, .036, lit(bank ? 0xffb44f : 0xffdd9a, .78));
        });
      }
      if (i === 3) patchCall(k, socket, greenGrey);
      else if (i % 2) {
        const other = socket - gap;
        pole(socket, 1.523, -1.147, .037, .154, black, PI / 2);
        pole(other, 1.699, -1.147, .037, .154, black, PI / 2);
        k.line([[socket, 1.523, -1.089], [socket - .05, 1.313, -.985],
          [socket - .164, 1.202, -.928], [socket - .31, 1.181, -.922],
          [other + .072, 1.279, -.946], [other, 1.463, -1.012],
          [other, 1.699, -1.089]], .016, i % 3 ? red : gold);
      }
    }
    for (const s of pair) {
      box(0.982 * s, 2.406, -0.566, 1.293, 0.101, 0.277, lit(0xffce71, 0.746));
      k.gleam(0.992 * s, 2.405, -0.486, 0.528);
      chair(k, 1.491 * s, 0.036, -0.545, PI, wood);
    }
  });
  at(0.437, 5.367, -1.933, 0, () => {
    for (const s of pair) {
      beam([s * 0.467, 0, 0], [s * 0.053, 2.936, 0], 0.058, iron);
      for (let j = 0; j < 4; j++)
        beam([s * (0.467 - j * 0.083), j * 0.614, 0], [-s * (0.364 - j * 0.084), (j + 1) * 0.614, 0], 0.031, iron);
    }
    pole(0, 2.519, 0, 0.044, 2.713, steel);
    ball(0, 3.991, 0, 0.113, 0.113, 0.112, lit(0xe75639, 0.89));
    for (let j = 0; j < 3; j++) box(0, 2.517 + 0.337 * j, 0, 1.679 - j * 0.226, 0.044, 0.058, steel);
  });
}

function cross(k, x, y, z, size, tilt = 0) {
  k.at(x, y, z, tilt, () => {
    k.pole(0, 0, 0, 0.612 * size, 0.143, glass, PI / 2);
    k.pole(0, 0, 0, 0.533 * size, 0.148, lit(0x47887d, 0.287), PI / 2);
    for (let i = 0; i < 2; i++) k.box(0, 0, 0, size * 0.221, size * 0.773, 0.169, lit(0xffedbd, 0.847), 0, 0, i * PI * 0.5);
    k.gleam(0, 0, 0.087, size * 0.545);
  });
}

function reception(k) {
  // handset at her right cheek, curlicue lead and the four keys on hold.
  const { box } = k;
  box(-1.944, 1.229, -1.475, 0.273, 0.081, 0.198, 0x1d4142);
  for (let i = 0; i < 4; i++) box(-2.031 + 0.061 * i, 1.267, -1.412, 0.034, 0.022, 0.036, i === 2 ? red : paper);
  const points = [
    [-1.954, 1.246, -1.436],
    [-1.857, 1.224, -1.311],
  ];
  for (let j = 0; j < 11; j++) points.push([-1.856 + j * 0.028, 1.237 + 0.031 * (j % 2), -1.317 - 0.028 * j]);
  points.push([-1.528, 1.261, -1.684], [-1.423, 1.413, -1.941]);
  k.line(points, 0.012, black);
}

function medicalRow(k, ctx) {
  const { parcel: lot } = lane(k, ctx);
  for (const s of [2629.107, 2634.426, 2641.237, 2647.522, 2652.132]) {
    lot(s, -1, 1.619, () => {
      hedge(k, 0, 0.039, -0.341, 2.763, 0.511, 0x4d8673, 0xffe5a5);
      verge(k, 0, 0.021, 0.146, 2.674, 0x5b8759, 0xdcb05b, 0.362);
    });
  }
  lot(2637.672, 1, 1.622, () => {
    for (const s of pair) {
      k.pole(3.415 * s, 2.046, 0.143, 0.168, 4.341, cream);
      for (const h of [0.321, 2.958, 3.848]) k.pole(3.415 * s, h, 0.143, 0.234, 0.103, mint);
      k.gleam(s * 0.778, 2.809, -1.862, 0.552);
      urn(k, s * 2.377, 0.023, 0.762, 0xf4be68, 0xab6246, 1.118);
    }
    k.box(0, 3.348, 0.704, 7.58, 0.592, 0.682, glass);
    nameplate(k, 'FAMILY CLINIC', 0, 3.337, 1.069, 0.312, paper, false);
    for (const s of pair) k.box(0, 3.349 + 0.294 * s, 0.974, 7.796, 0.041, 0.208, lit(0xafdbcd, 0.298));
    k.box(0, 3.789, 0.137, 7.544, 0.122, 0.328, mint);
    cross(k, 0, 4.371, 0.107, 1.456);
    reception(k);
  });
  lot(2642.73, 1, 1.966, () => {
    for (const s of pair) {
      k.pole(s * 1.335, 1.869, 0.153, 0.11, 3.851, glass);
      k.pole(s * 1.335, 1.831, 0.274, 0.048, 3.621, lit(0x85e0ce, 0.458));
      k.pole(s * 1.335, 3.731, 0.152, 0.19, 0.111, brass);
    }
    k.box(0, 3.493, -0.669, 3.25, 0.515, 1.767, mint);
    k.box(0, 3.754, -0.637, 3.372, 0.081, 1.924, cream);
    k.box(0, 4.117, -0.675, 2.786, 0.697, 1.441, cream);
    for (let j = -2; j <= 2; j++) k.box(0.507 * j, 4.126, 0.115, 0.362, 0.443, 0.143, lit(0xfab759, 0.428));
  });
  lot(2647.28, 1, 1.472, () => {
    k.box(1.511, 3.492, 0.672, 0.061, 0.065, 1.493, iron);
    cross(k, 1.508, 3.017, 1.123, 0.824, PI * 0.5);
    vine(k, -2.149, 0.021, 0.131, 2.717, 1, 0x3d7059);
    urn(k, -1.044, 0, 0.481, 0xf0abc6);
  });
  lot(2654.147, 1, 1.466, () => {
    urn(k, 0.398, 0, 0.394, gold);
    urn(k, -0.196, 0, 0.411, 0xd65842, 0xaa5d39, 0.711);
  });
  lot(2658.171, 1, 1.741, () => {
    person(k, 0.397, 0.015, 0.446, -0.317, {
      role: 'doctor',
      shirt: paper,
      coat: blue,
      seated: true,
      gesture: (t) => 0.617 + 0.207 * Math.sin(t.time),
    });
    person(k, -0.436, 0.015, 0.443, 0.379, {
      role: 'reader',
      shirt: cream,
      coat: green,
      seated: true,
      gesture: (t) => 0.748 + 0.22 * Math.cos(t.time * 0.933),
    });
    // Their shared diary, the open pages angled towards the two seats.
    for (const s of pair) k.box(s * 0.104, 0.774, 0.828, 0.206, 0.033, 0.294, paper, 0.277, 0, s * 0.172);
    for (let j = 0; j < 5; j++) k.box(0.121, 0.812 - j * 0.009, 0.733 + j * 0.043, 0.127, 0.022, 0.011, blue);
    k.line(
      [
        [0.771, 0.013, 0.851],
        [0.736, 0.791, 0.829],
        [0.811, 0.861, 0.821],
        [0.897, 0.833, 0.817],
      ],
      0.031,
      dark,
    );
    k.ball(0.779, 0.028, 0.847, 0.043, 0.042, 0.047, black);
  });
  lot(2659.706, -1, 1.614, () => {
    wall(k, 4.411, 0.524, 0x5d686d, 0xd5af88);
    hedge(k, 0.194, 0.187, -0.416, 4.46, 0.711, 0x397560, 0xd3a139);
  });
}
