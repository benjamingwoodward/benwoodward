// The last roadside workshop. A brass tube follows the sky outside. Inside
// the cabin is the same telescope in pieces, waiting to be put together.
import { location } from '../route.js';
import { PI, pair, block, lit, metal } from './kit.js';
import { paper, wood, pine, dark, black, red, green, steel, brass, iron, chair } from './goods.js';
import { roof } from './houses.js';
import { lane } from './lane.js';

const walnut = 0x84513b,
  enamel = 0x144d4f,
  bronze = metal(0xc3803b),
  lens = metal(0x4998a8);

function optics(k) {
  const { box, pole, ball, beam, grade } = k;
  box(0, 0.824, 0.237, 1.674, 0.109, 0.541, wood);
  box(0, 0.709, 0.223, 1.577, 0.159, 0.449, dark);
  for (const s of pair) {
    box(0.737 * s, 0.352, 0.361, 0.082, 0.731, 0.077, walnut);
    box(0.411 * s, 0.709, 0.478, 0.781, 0.139, 0.064, pine);
    pole(0.411 * s, 0.709, 0.534, 0.033, 0.082, brass, PI / 2);
    box(0.794 * s, 1.317, 0.081, 0.041, 1.071, 0.092, walnut);
    box(0.478 * s, 1.261, 0.093, 0.447, 0.041, 0.086, walnut);
  }
  box(0, 1.823, 0.144, 1.715, 0.064, 0.307, wood);
  // A run of lens cells on their edges, a focuser, brass thumbscrews and
  // the two velvet blocks that keep the main barrel off the bench.
  for (let j = 0; j < 5; j++) {
    const x = -0.596 + 0.283 * j,
      r = 0.104 - 0.008 * j;
    pole(x, 1.861 + r, 0.164, r, 0.107, brass, PI / 2);
    pole(x, 1.861 + r, 0.228, r - 0.02, 0.034, lens, PI / 2);
    box(x, 1.864, 0.142, 0.159, 0.037, 0.178, enamel);
  }
  for (let j = 0; j < 4; j++) {
    const x = -0.632 + 0.38 * j;
    pole(x, 1.597, 0.109, 0.012, 0.177, brass);
    pole(x, 1.471, 0.109, 0.035, 0.111, j % 2 ? red : green);
    box(x, 1.671, 0.079, 0.011, 0.074, 0.057, steel);
  }
  box(-0.168, 0.892, 0.329, 0.872, 0.031, 0.298, enamel);
  for (const s of pair) box(-0.167 + s * 0.263, 0.928, 0.327, 0.072, 0.078, 0.214, black);
  pole(-0.16, 0.995, 0.317, 0.082, 0.733, brass, 0, 0, PI / 2);
  for (const s of pair) pole(-0.16 + s * 0.352, 0.995, 0.317, 0.092, 0.061, bronze, 0, 0, PI / 2);
  pole(-0.573, 0.995, 0.317, 0.042, 0.124, iron, 0, 0, PI / 2);
  for (let j = 0; j < 3; j++) {
    pole(0.393 + 0.102 * j, 0.949, 0.238, 0.042, 0.139, brass);
    pole(0.393 + 0.102 * j, 1.036, 0.238, 0.035, 0.049, black);
  }
  pole(0.483, 0.932, 0.404, 0.044, 0.16, steel, PI / 2);
  pole(0.483, 0.933, 0.496, 0.039, 0.018, lens, PI / 2);
  k.line(
    [
      [-0.6, 1.692, 0.278],
      [-0.583, 1.98, 0.138],
      [-0.72, 2.138, 0.199],
      [-0.69, 2.138, 0.339],
    ],
    0.018,
    iron,
  );
  pole(-0.689, 2.083, 0.337, 0.109, 0.097, green);
  ball(-0.689, 2.039, 0.337, 0.073, 0.051, 0.073, lit(0xffd56e, 0.61));
}

function telescope(k, x, y, z) {
  k.at(x, y, z, 0, () => {
    for (let j = 0; j < 3; j++) {
      const a = (j * PI * 2) / 3,
        dx = Math.sin(a),
        dz = Math.cos(a);
      k.beam([0, 1.352, 0], [0.589 * dx, 0, 0.589 * dz], 0.071, walnut);
      k.beam([0.328 * dx, 0.606, 0.328 * dz], [0.569 * dx, 0.057, 0.569 * dz], 0.094, wood);
      k.beam([0.304 * dx, 0.648, 0.304 * dz], [0, 0.614, 0], 0.051, iron);
    }
    k.pole(0, 1.24, 0, 0.153, 0.211, brass);
    k.pole(0, 1.381, 0, 0.111, 0.211, iron);
    k.hinge(
      0,
      1.521,
      0,
      0.93,
      (o, f) => {
        o.rotation.y = 1.077 + 0.178 * Math.sin(f.time * 0.231);
        o.rotation.x = -0.413 - 0.162 * Math.cos(f.time * 0.296);
      },
      () => {
        k.pole(0, 0, 0, 0.142, 1.318, brass, PI / 2);
        for (const s of pair) {
          k.pole(0, 0, 0.508 * s, 0.167, 0.121, enamel, PI / 2);
          k.pole(0, 0, 0.102 * s, 0.163, 0.048, bronze, PI / 2);
        }
        k.pole(0, 0, 0.688, 0.188, 0.212, enamel, PI / 2);
        k.pole(0, 0, 0.798, 0.191, 0.026, bronze, PI / 2);
        k.pole(0, 0, 0.818, 0.16, 0.043, lens, PI / 2);
        k.pole(0, 0, -0.689, 0.076, 0.334, bronze, PI / 2);
        k.pole(0, 0, -0.891, 0.058, 0.194, black, PI / 2);
        k.pole(0, 0.134, -0.389, 0.031, 0.183, brass);
        k.pole(0, 0.207, -0.389, 0.038, 0.36, bronze, PI / 2);
        k.pole(0.024, 0, 0, 0.126, 0.478, iron, 0, 0, PI / 2);
      },
    );
  });
}

function repair(k, w) {
  const { box, pole, beam, at, grade } = k;
  const clad = 0x45565e;
  k.solid(0, -0.496, -1.317, w, 2.858, 3.529);
  grade(2, () => {
    box(0, -0.647, -0.719, w + 0.286, 1.258, 4.649, 0x82726b);
    box(0, 1.242, -2.714, w, 2.492, 0.145, walnut);
    box(0, 2.233, -1.31, w, 0.541, 2.651, clad);
    for (const s of pair) box((w * 0.5 - 0.069) * s, 1.181, -1.318, 0.149, 2.502, 2.681, clad);
  });
  roof(k, w, 2.783, 2.419, clad, 'ranch', 1);
  for (let i = 0; i < 20; i++) box(0, 0.021, 1.483 - i * 0.221, w + 0.311, 0.099, 0.215, i % 2 ? 0xc79566 : 0xca9d6e);
  for (const s of pair) {
    box((w * 0.5 - 0.168) * s, 1.16, 0.011, 0.371, 2.453, 0.317, pine);
    beam([(w * 0.5 - 0.137) * s, 1.593, 0.097], [(w * 0.5 - 0.834) * s, 2.223, 0.097], 0.11, wood);
    box(s * (w * 0.5 - 0.437), 1.268, 0.045, 0.076, 2.347, 0.157, wood);
    box(s * (w * 0.5 - 0.239), 0.54, 0.892, 0.086, 0.987, 0.081, dark);
  }
  box(0, 2.18, 0.036, w, 0.35, 0.282, clad);
  box(0, 2.009, 0.041, w, 0.083, 0.314, pine);
  k.shade(0.57, 1.226, () => {
    at(1.088, 0.083, -1.819, 0, () => optics(k));
    k.box(-1.171, 1.438, -1.713, 1.438, 1.158, 0.071, dark);
    k.box(-1.171, 1.438, -1.663, 1.327, 1.069, 0.045, 0x214466);
    // A small finder chart in seven white pins.
    const path = [
      [-0.567, 0.162],
      [-0.404, -0.192],
      [-0.098, -0.157],
      [-0.177, 0.084],
      [0.062, 0.197],
      [0.286, 0.215],
      [0.527, 0.333],
    ];
    const pins = path.map(([x, y]) => [x - 1.171, 1.438 + y, -1.607]);
    k.line(pins, 0.008, 0x8fc2da);
    k.line([pins[0], pins[3]], 0.008, 0x8fc2da);
    for (const p of pins) k.ball(...p, 0.031, 0.03, 0.029, paper);
    box(0, 1.943, -0.944, 1.237, 0.068, 0.186, lit(0xffbe61, 0.625));
    chair(k, 0.298, 0.079, -0.739, -2.97, walnut);
  });
  telescope(k, -1.046, 0.071, 0.607);
  for (const s of pair) pole((w * 0.5 + 0.058) * s, 0.217, 1.468, 0.064, 0.452, bronze);
}

export function opticsLane(ctx) {
  block(ctx, 'The optics shed', (k) => {
    const { plot, pave } = lane(k, ctx);
    plot(3778.684, 1, 5.711, (w) => repair(k, w), 1.963, 2.811);
    pave(3775.12, 3782.1, 1, 1.095, 0x9e887d);
  });
  block(ctx, 'Two chairs', (k) => {
    k.at(...location(1342, [-77.2, 43.406, -49.9]), PI / 20, () => {
      chair(k, 1.931, 0, -0.664, 2.158, walnut);
      k.at(4.996, 0, 1.355, -PI * 0.5, () => k.shade(0.67, 0.867, () => optics(k)));
    });
  });
}
