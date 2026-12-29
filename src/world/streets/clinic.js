// The route to the hall begins in a waiting room. The grid of dates behind
// the counter will recur in a diary and then, much larger, on the screen.
import { location } from '../route.js';
import { PI, pair, block, lit, metal } from './kit.js';
import { paper, pine, dark, black, blue, red, green, gold, steel, brass, iron, chair, bookPile, bench, flowers } from './goods.js';
import { address, roof, nameplate, door } from './houses.js';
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
  const { box, pole, ball, solid, shade, grade } = k;
  const a = w / 2;
  solid(0, -0.46, -1.818, w, 3.613, 4.309, 'stone');
  grade(2, () => {
    box(0, -0.373, -1.726, w + 0.191, 0.794, 3.927, 0xb29f8e);
    box(0, 1.566, -3.623, w, 3.141, 0.214, cream);
    for (const s of pair) box(s * (a - 0.092), 1.567, -1.799, 0.204, 3.187, 3.599, cream);
    box(0, 3.32, -1.71, w + 0.041, 0.554, 3.731, mint);
  });
  roof(k, w, 3.676, 3.59, glass, 'flat');
  nameplate(k, 'FAMILY CLINIC', 0, 3.297, 0.184, 0.303);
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
      seated: true,
      skin: 1,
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
      skin: 2,
      apron: true,
      shirt: mint,
      gesture: (t) => 0.659 + 0.114 * Math.cos(t.time * 3.7),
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
  const { box, at, pole } = k;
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
    plot(
      2631.85,
      1,
      5.12,
      (w) =>
        address(k, w, {
          corner: true,
          trade: 'papers',
          label: 'PRINT',
          type: 'flat',
          paint: 0xb18165,
          accent: green,
          style: 1,
          height: 5.226,
          room: 'office',
        }),
      1.508,
    );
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
      tree(k, 0.756, 0, -2.168, 1.372);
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
      tree(k, -0.493, -0.049, -1.847, 1.226);
    });
    parcel(2654.725, -1, 1.112, () => {
      bed(k, 0, 0, 0.053, 2.864, red);
      tree(k, -1.23, 0, -2.082, 0.98);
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
