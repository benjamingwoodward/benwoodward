// The last roadside workshop. A brass tube follows the sky outside. Inside
// the cabin is the same telescope in pieces, waiting to be put together.
import { location } from '../route.js';
import { PI, pair, block, lit, metal, stone, siding } from './kit.js';
import { paper, wood, pine, dark, black, red, green, steel, brass, iron, chair, lamp } from './goods.js';
import { roof } from './houses.js';
import { lane } from './lane.js';
import { person } from './people.js';
import { hedge, banking, verge, urn } from './edges.js';

const walnut = 0x84513b,
  enamel = 0x144d4f,
  bronze = metal(0xc3803b),
  lens = metal(0x4998a8);

function optics(k) {
  const { box, pole, ball } = k;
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
        o.rotation.y = 1.077 + 0.069 * Math.sin(f.time * 0.231);
        o.rotation.x = -0.365 - 0.051 * Math.cos(f.time * 0.296);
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
    box(0, -0.647, -0.719, w + 0.286, 1.258, 4.649, stone(0x82726b));
    box(0, 1.242, -2.714, w, 2.492, 0.145, walnut);
    box(0, 2.233, -1.31, w, 0.541, 2.651, clad);
    for (const s of pair) box((w * 0.5 - 0.069) * s, 1.181, -1.318, 0.149, 2.502, 2.681, siding(clad));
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
  k.shade(0.73, 1.55, () => {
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
    k.gleam(0.052, 1.89, -0.933, 1.125);
    k.gleam(0.394, 2.122, -1.493, 0.556);
  });
  // Keep the eyepiece level with a seated observer as the scope tracks.
  telescope(k, -0.742, 0.071, 0.713);
  chair(k, -1.762, 0.074, 0.161, 1.077, walnut);
  person(k, -1.762, 0.084, 0.161, 1.077, {
    role: 'watcher',
    seated: true,
    coat: 0x42757c,
    shirt: paper,
    gesture: (t) => 1.331 + 0.087 * Math.sin(t.time * 0.631),
    grip(side, { time }, palm) {
      if (side < 0) return false;
      // The hand follows the outer edge of the brass focus sleeve.
      const azimuth = 1.077 + 0.069 * Math.sin(time * 0.231);
      const tilt = 0.365 + 0.051 * Math.cos(time * 0.296);
      const reach = 0.672 * Math.cos(tilt);
      return palm.set(
        -0.742 - reach * Math.sin(azimuth) + 0.067 * Math.cos(azimuth),
        1.592 - 0.672 * Math.sin(tilt) - 0.025,
        0.713 - reach * Math.cos(azimuth) - 0.067 * Math.sin(azimuth),
      );
    },
  });
  person(k, 0.731, 0.076, 0.727, -0.801, {
    role: 'friend',
    coat: 0xbd5e38,
    shirt: paper,
    hat: enamel,
    nod: (t) => 0.514 * Math.sin(0.813 * t.time),
    gesture: (t) => 1.264 + 0.719 * Math.sin(t.time * 0.784),
  });
  for (const s of pair) {
    lamp(k, (w * 0.5 - 0.179) * s, 1.953, 0.487);
    urn(k, s * (w * 0.5 - 0.41), 0.062, 1.253, 0xffcb69, 0xa95839, 1.239);
    box(2.928 * s, 0.843, 0.79, 0.081, 0.084, 1.458, wood);
    pole(2.926 * s, 0.456, 1.417, 0.053, 0.891, brass);
  }
  // The warm porthole and brass spokes are visible even from the bend.
  k.at(w * 0.5, 1.398, -1.323, PI / 2, () => {
    pole(0, 0, 0, 0.748, 0.155, walnut, PI / 2);
    pole(0, 0, 0.112, 0.66, 0.11, brass, PI / 2);
    pole(0, 0, 0.169, 0.578, 0.052, lit(0xffbd60, 0.648), PI / 2);
    for (let j = 0; j < 4; j++) box(0, 0, 0.204, 0.053, 1.242, 0.057, wood, 0, 0, (PI * j) / 4);
    pole(0, 0, 0.251, 0.118, 0.077, brass, PI / 2);
    k.gleam(0, 0, 0.234, 0.681);
    for (const x of [-1.13, 1.13]) box(x, -0.143, 0.084, 0.147, 2.525, 0.178, pine);
  });
  lantern(k);
  // A wedge of hardstanding between the skewed platform and the road.
  box(-0.51, -0.305, 1.987, 3.846, 0.642, 1.057, stone(0x9c8475));
  for (let j = 0; j < 3; j++) box(-0.623, -0.25 - j * 0.051, 1.69 + 0.27 * j, 1.77 + 0.171 * j, 0.643, 0.291, wood);
  for (const s of pair) verge(k, -0.623 + s * 1.435, 0, 2.044, 0.731, 0x628656, 0xe5ae56, 0.416);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4 - j; i++) {
      pole(1.975 + 0.179 * (i + j * 0.5), 0.155 + 0.149 * j, 0.587, 0.092, 0.756, walnut, PI / 2);
      pole(1.975 + 0.179 * (i + j * 0.5), 0.155 + 0.149 * j, 0.965, 0.071, 0.033, pine, PI / 2);
    }
  for (const s of pair) pole((w * 0.5 + 0.058) * s, 0.217, 1.468, 0.064, 0.452, bronze);
}

// A copper drum, eight slipped panes and a little rotating star on the cap.
function lantern(k) {
  const { box, pole, ball, at } = k;
  const copper = metal(0x3b827a);
  k.grade(2, () => {
    pole(0, 3.417, -1.255, 0.733, 0.902, copper);
    pole(0, 3.942, -1.255, 0.582, 0.457, lit(0xffc35a, 0.61));
    for (let n = 0; n < 5; n++) pole(0, 4.23 + 0.119 * n, -1.255, 0.762 - 0.143 * n, 0.156, copper);
    pole(0, 4.854, -1.255, 0.032, 0.721, brass);
  });
  for (const y of [3.687, 4.149]) pole(0, y, -1.255, 0.695, 0.051, bronze);
  at(0, 3.948, -1.255, 0, () => {
    for (let j = 0; j < 8; j++)
      at(0, 0, 0, j * PI * 0.25, () => {
        box(0, 0.004, 0.598, 0.062, 0.492, 0.071, walnut);
        if (!(j % 2)) k.gleam(0, 0.014, 0.648, 0.735);
      });
  });
  ball(0, 4.709, -1.255, 0.126, 0.125, 0.127, brass);
  k.hinge(
    0,
    5.08,
    -1.255,
    0,
    (o, t) => (o.rotation.y = 0.403 * t.time),
    () => {
      for (let j = 0; j < 4; j++) box(0, 0, 0, 0.05, j % 2 ? 0.364 : 0.559, 0.043, lit(0xffcd5c, 0.531), 0, 0, (PI * j) / 4);
    },
  );
}

export function opticsLane(ctx) {
  block(ctx, 'The optics shed', (k) => {
    const { parcel, pave } = lane(k, ctx);
    parcel(3778.684, 1, 3.068, () => k.at(0, 0, 0, 0.509, () => repair(k, 5.711)));
    pave(3774.732, 3782.74, 1, 1.437, 0x9e887d);
    for (const s of [3772.24, 3784.262])
      parcel(s, 1, 1.955, () => {
        banking(k, 3.712, 0x71695e, 0xd19143);
        hedge(k, 0, 0, -0.442, 3.682, 0.579, 0x506841);
      });
  });
  block(ctx, 'Two chairs', (k) => {
    k.at(...location(1342, [-77.2, 43.406, -49.9]), PI / 20, () => {
      chair(k, 1.931, 0, -0.664, 2.158, walnut);
      k.at(4.996, 0, 1.355, -PI * 0.5, () => k.shade(0.67, 0.867, () => optics(k)));
    });
  });
}
