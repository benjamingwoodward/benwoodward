import { pediment, shopEnd } from './fronts.js';
import { vine, hedge, urn, verge, wall } from './edges.js';
// The classroom and the copy room are still lit, one with evening students
// and one with an abandoned job working its way through the machine.
import { PI, pair, block, lit, metal, blockwork } from './kit.js';
import { paper, wood, pine, black, red, green, gold, brass, iron, chair, bookPile, bench, lamp, rack } from './goods.js';
import { address, roof, door, arch, sash, nameplate } from './houses.js';
import { person } from './people.js';
import { lane, tree, fence, bed } from './lane.js';

const brick = 0x984636,
  stone = 0xe8cb9d,
  slate = 0x42505c;

function lecture(k, x, late) {
  const { box, beam, ball, shade } = k;
  shade(0.51, late ? 0.78 : 1.16, () => {
    // Two chalkboards. In one room a lesson in interest, in the other an
    // unexpected inflection in the line and two points to compare.
    box(x, 1.537, -3.574, 4.184, 1.602, 0.124, pine);
    box(x, 1.537, -3.483, 4.077, 1.507, 0.087, 0x28504a);
    box(x, 0.788, -3.362, 4.181, 0.067, 0.204, pine);
    const chartX = x - 0.541,
      baseline = 1.072;
    box(chartX + 0.84, baseline, -3.43, 2.066, 0.021, 0.021, paper);
    box(chartX + 0.031, baseline + 0.361, -3.43, 0.022, 1.065, 0.026, paper);
    let prev;
    for (let i = 0; i < 12; i++) {
      const u = i / 11,
        y = late ? 0.39 + 0.255 * Math.sin(u * 5.83 + 0.51) + 0.215 * u : 0.111 + 0.731 * u * u;
      const p = [chartX + u * 1.618, baseline + y, -3.421];
      if (prev) beam(prev, p, 0.022, late ? gold : paper);
      if (i === 4 || i === 10) ball(...p, 0.036, 0.036, 0.016, late ? paper : gold);
      prev = p;
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++)
        box(x - 1.61 + 0.197 * i, 1.91 - j * 0.156, -3.433, 0.05 + 0.12 * k.random(), 0.018, 0.014, paper, 0, 0, 0.15 * k.random());
    for (const a of pair) {
      const u = x + 0.922 * a;
      box(u, 0.762, -1.092, 1.388, 0.082, 0.662, pine);
      for (const s of pair) box(u + 0.565 * s, 0.391, -1.091, 0.068, 0.783, 0.533, iron);
      chair(k, u, 0.044, -0.538, PI, slate);
      bookPile(k, u + 0.368, 0.809, -1.162, a === 1 ? 3 : 2);
      box(u - 0.139, 0.81, -1.016, 0.213, 0.016, 0.296, paper, 0, 0.171);
      box(u - 0.05, 0.824, -1.016, 0.019, 0.02, 0.193, red, 0, 0.267);
    }
    lamp(k, x - 1.641, 2.086, -2.111);
    box(x, 2.854, -1.781, 1.999, 0.111, 0.497, lit(0xffd582, 0.69));
    person(k, x + (late ? 0.931 : -0.917), 0.016, -0.606, PI - 0.173, {
      role: late ? 'reader' : 'student',
      seated: true,
      shirt: late ? green : red,
      gesture: (t) => 0.58 + 0.184 * Math.sin(t.time * 1.34),
      nod: (t) => 0.189 * Math.cos(0.933 * t.time),
    });
    if (!late)
      person(k, x - 1.027, 0.032, -2.842, 0.645, {
        role: 'professor',
        coat: slate,
        shirt: paper,
        gesture: (t) => 1.13 + 0.427 * Math.sin(t.time * 1.81),
        nod: (t) => 0.54 * Math.sin(t.time * 0.641),
      });
  });
  for (const s of pair) box(x + 1.915 * s, 1.519, 0.012, 0.633, 3.193, 0.421, brick);
  box(x, 0.274, -0.144, 3.34, 0.521, 0.329, brick);
  box(x, 2.889, -0.039, 3.333, 0.507, 0.329, stone);
  for (let j = 0; j <= 4; j++) box(x + (j - 2) * 0.798, 1.57, 0.034, 0.069, 2.17, 0.086, slate);
  for (const y of [0.524, 2.052, 2.63]) box(x, y, 0.043, 3.23, 0.066, 0.093, slate);
  box(x, 0.528, 0.075, 3.45, 0.125, 0.38, stone);
  for (let j = 0; j < 3; j++) {
    const u = x + (j - 1) * 1.27;
    box(u, 4.17, 0.023, 0.98, 1.709, 0.161, stone);
    box(u, 4.17, 0.117, 0.832, 1.522, 0.053, metal(late ? 0x525f73 : 0x445870));
    box(u, 4.17, 0.157, 0.033, 1.547, 0.043, stone);
    for (const s of pair) box(u, 4.17 + 0.292 * s, 0.849 - 0.69, 0.855, 0.032, 0.038, stone);
  }
}

function quad(k) {
  const { box, solid, pole, grade } = k;
  solid(0, -0.528, -1.888, 12.15, 3.91, 6.33, 'stone');
  grade(2, () => {
    box(0, -0.392, -0.26, 12.353, 0.853, 7.256, 0xb49678);
    box(0, 2.745, -3.764, 12.124, 5.52, 0.282, brick);
    box(0, 4.278, -1.889, 12.122, 2.358, 3.741, brick);
    box(0, 1.564, -1.749, 3.231, 3.182, 3.498, brick);
    for (const s of pair) box(5.971 * s, 1.547, -1.918, 0.217, 3.117, 3.813, brick);
  });
  for (const s of pair) lecture(k, 3.776 * s, s === 1);
  box(0, 3.082, 0.134, 12.253, 0.176, 0.317, stone);
  box(0, 5.499, 0.037, 12.291, 0.264, 0.536, stone);
  roof(k, 12.271, 3.876, 5.611, brick, 'brick');
  door(k, 0, 0.096, green, 1.498, 0, true);
  arch(k, 0, 1.77, 0.244, 0.914, 0.162, stone);
  box(0, 4.311, 0.11, 1.966, 2.262, 0.362, stone);
  box(0, 4.337, 0.307, 1.675, 2.019, 0.059, slate);
  pole(0, 4.449, 0.395, 0.719, 0.088, brass, PI / 2);
  pole(0, 4.449, 0.447, 0.59, 0.054, green, PI / 2);
  for (const s of pair) {
    box(0.182 * s, 4.411, 0.496, 0.345, 0.492, 0.062, paper, 0, 0, -s * 0.22);
    for (let j = 0; j < 4; j++) box(0.191 * s, 4.336 + 0.065 * j, 0.537, 0.193, 0.018, 0.037, pine, 0, 0, -s * 0.22);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 2.959;
    pole(x, 1.671, 1.54, 0.141, 3.361, stone);
    for (const y of [0.123, 2.874]) box(x, y, 1.54, 0.482, 0.285, 0.505, stone);
    if (i < 4) arch(k, x + 1.48, 1.793, 1.54, 1.285, 0.193, stone, 0.391);
  }
  box(0, 3.224, 0.955, 12.337, 0.166, 1.953, slate);
  box(0, 3.204, 1.868, 12.422, 0.192, 0.147, stone);
  for (const s of pair) {
    bench(k, 3.852 * s, 0.058, 2.346, 0, wood);
    bed(k, 1.487 * s, 0, 2.704, 1.282, red);
  }
  person(k, 0.404, 0.044, 2.283, 0.748, {
    role: 'finance',
    coat: slate,
    shirt: paper,
    bag: true,
    gesture: (t) => 0.656 + 0.104 * Math.cos(t.time * 1.73),
    nod: (t) => 0.261 * Math.sin(t.time * 0.41),
    carry: (k) => k.box(0, -0.421, 0.236, 0.239, 0.328, 0.075, red, -0.478),
  });
}

function copier(k) {
  const { box, hinge } = k;
  box(0, 0.456, 0, 0.851, 0.911, 0.653, 0x9caeae);
  box(0, 0.682, 0.322, 0.677, 0.257, 0.047, black);
  for (let i = 0; i < 3; i++) {
    box(0, 0.119 + 0.161 * i, 0.354, 0.735, 0.145, 0.043, paper);
    box(0, 0.119 + 0.161 * i, 0.381, 0.205, 0.036, 0.047, iron);
  }
  box(0, 0.878, 0, 0.929, 0.142, 0.788, 0xe1ddcf);
  box(0.256, 0.883, 0.414, 0.202, 0.093, 0.073, green);
  box(0, 1.024, 0, 0.876, 0.086, 0.687, slate);
  box(0.256, 0.978, 0.352, 0.194, 0.031, 0.101, lit(0x93f8d7, 0.41));
  for (let n = 0; n < 3; n++) {
    hinge(
      0,
      0.666,
      0.353,
      0,
      (o, f) => {
        const u = (f.time * 0.742 + n / 3) % 1;
        o.position.z = 0.302 + 0.185 * Math.min(1, u * 4);
        o.position.y = 0.662 - 0.192 * Math.max(0, u - 0.184);
        o.rotation.x = 0.34 * u;
      },
      () => box(0, 0, 0, 0.275, 0.016, 0.201, paper),
    );
  }
}

export function campus(ctx) {
  block(ctx, 'The quadrangle', (k) => {
    const { plot, parcel, light, walks } = lane(k, ctx);
    walks(1768, 1811, 0xbda88d, 1.512);
    valuations(ctx, k);
    parcel(1768.182, -1, 2.512, () => {
      tree(k, 0, 0, -0.53, 1.058, 0xbf772f);
      hedge(k, 0, 0, 0.392, 4.319, 0.892, 0x70893d, 0xdaac40);
    });
    parcel(1769.567, 1, 2.288, () => {
      vine(k, -0.285, 0.01, -0.027, 1.275, 1);
      hedge(k, 0, 0.043, -0.126, 2.656, 0.702, 0x658838, 0xe1a746);
    });
    plot(
      1773.162,
      1,
      5.18,
      (w) => {
        address(k, w, {
          corner: true,
          type: 'flat',
          paint: 0xd4bc91,
          trade: 'papers',
          height: 5.029,
          label: 'COPIES',
          accent: slate,
          style: 3,
        });
        shopEnd(k, w, 'copies');
        k.at(0.344, 0, 0.649, 0, () => copier(k));
      },
      1.513,
    );
    plot(
      1778.217,
      1,
      4.659,
      (w) =>
        address(k, w, {
          corner: true,
          type: 'brick',
          paint: 0xae5742,
          trade: 'books',
          height: 5.423,
          label: 'TEXTBOOKS',
          accent: green,
          room: 'office',
          striped: true,
          style: 1,
        }),
      1.625,
    );
    parcel(1787.368, 1, 4.399, () => quad(k));
    light(1780.603, 1);
    light(1794.582, 1);
    parcel(1796.651, 1, 1.018, () => {
      rack(k, 0, 0, 0, green);
      tree(k, 0.251, 0, -4.319, 1.083, 0x84903b);
    });
    for (let i = 0; i < 6; i++) {
      parcel(1772.22 + i * 4.25, -1, 1.178, () => {
        if (i === 1) return;
        fence(k, 0, 0, 0, 3.925, iron, 1.007);
        k.box(-1.972, 0.586, 0, 0.367, 1.28, 0.41, brick);
        k.box(-1.972, 1.209, 0, 0.422, 0.177, 0.461, stone);
        if (i % 2 === 0) tree(k, 0.516, 0, -1.652, 1.17, 0x8c963d);
      });
    }
    parcel(1797.258, -1, 1.251, () => {
      bench(k, 0, 0, 0);
      tree(k, -0.518, 0, -4.097, 1.037);
    });
    // One last window holds a keyboard and a glass of water.
    plot(
      1803.279,
      -1,
      6.36,
      (w) => address(k, w, { corner: true, type: 'brick', paint: 0x6b4a49, accent: slate, height: 5.386, style: 2, room: 'office' }),
      1.822,
    );
    parcel(1807.95, -1, 1.555, () => {
      tree(k, 0, 0, -2.527, 0.916, 0x73814a);
      bed(k, 0, 0, 0.669, 1.811, gold);
    });
  });
}

const navy = 0x1a365c;
const ovalY = new URL('./byu-oval-y.png', import.meta.url);
function campusStandard(k, yaw) {
  const { box, pole, ball, at } = k;
  pole(0, 2.232, 0, 0.073, 4.586, iron);
  pole(0, 0.186, 0, 0.193, 0.452, iron);
  pole(0, 0.456, 0, 0.147, 0.102, brass);
  ball(0, 4.53, 0, 0.124, 0.146, 0.124, brass);
  at(0, 0, 0, yaw, () => {
    box(0.546, 4.241, 0, 1.293, 0.076, 0.073, brass);
    box(0.556, 3.269, 0, 0.875, 1.857, 0.061, navy);
    for (const s of pair) {
      box(0.556 + s * 0.393, 3.242, 0.025, 0.031, 1.746, 0.037, stone);
      box(0.556, 3.261 + s * 0.801, 0.024, 0.814, 0.039, 0.038, stone);
    }
    nameplate(k, 'BYU', 0.556, 3.644, 0.044, 0.197, paper);
    const width = 0.65;
    box(0.556, 3.152, 0.046, width, width * 624 / 1005, 0.007, [0xffffff, k.label(ovalY), 0.026]);
    for (let n = 0; n < 3; n++) box(0.556, 2.772 - 0.063 * n, 0.061, 0.529 - n * 0.017, 0.018, 0.021, gold);
    for (const s of pair) box(0.551 + s * 0.201, 4.221, 0, 0.064, 0.187, 0.085, navy);
    for (let i = 0; i < 6; i++) box(0.178 + i * 0.144, 2.297, 0, 0.123, 0.154, 0.023, navy);
  });
}

function valuation(k, x, y, z, w, sign) {
  const { box, beam } = k;
  box(x, y, z, w, 1.083, 0.062, pine);
  box(x, y, z + 0.057, w - 0.091, 0.987, 0.048, 0x25494c);
  // The same history to the midpoint. Divergent projections after today.
  let prev;
  for (let i = 0; i < 12; i++) {
    const dx = (w * (i - 5.5)) / 13.5;
    const dy =
      i < 6
        ? 0.027 * i + 0.068 * Math.sin(2 * i) - 0.221
        : -0.091 + (i - 5) * sign * (sign === 1 ? 0.061 : 0.04) + 0.026 * Math.cos(i * 1.36);
    const point = [x + dx, y + dy, z + 0.097];
    if (prev) beam(prev, point, 0.024, i < 6 ? paper : sign > 0 ? 0xf0be46 : 0xf18e73);
    prev = point;
  }
  for (let i = 0; i < 4; i++) box(x, y - 0.21 + 0.141 * i, z + 0.096, 0.011, 0.066, 0.017, paper);
  nameplate(k, 'VALUATION', x, y + 0.359, z + 0.093, 0.082, paper, false);
  box(x, y - 0.497, z + 0.124, w, 0.039, 0.166, wood);
  box(x - 0.197, y - 0.455, z + 0.143, 0.097, 0.023, 0.025, paper);
}

function library(k) {
  const { box, grade, pole, at, solid } = k;
  const terracotta = 0x9b4934;
  solid(0, -0.61, -2.454, 6.956, 4.88, 6.702, 'stone');
  grade(2, () => {
    box(0, 2.45, -2.453, 6.963, 6.1, 4.893, blockwork(terracotta));
    box(0, 5.68, -2.414, 7.284, 0.341, 5.219, stone);
    box(0, 5.96, -2.47, 6.821, 0.183, 4.883, slate);
    box(0, 0.201, -1.932, 7.014, 0.547, 5.927, 0xc6a988);
    for (let n = 0; n < 3; n++) box(0, 0.084 * n, 0.939 + n * -0.312, 4.925 - 0.377 * n, 0.263, 0.643, stone);
    k.ridge(0, 5.82, -2.453, 7.163, 1.461, 4.92, stone);
    for (const s of pair) box(s * 1.789, 6.552, -2.457, 4.02, 0.136, 5.21, 0x43515e, 0, 0, -s * 0.39);
  });
  for (const s of pair) {
    for (let j = 0; j < 2; j++) {
      const x = s * (1.144 + 1.674 * j);
      pole(x, 2.819, 0.517, 0.189, 4.835, stone);
      for (const v of [0.571, 4.912]) box(x, v, 0.517, 0.563, 0.324, 0.551, paper);
      for (const h of [0.823, 4.669]) pole(x, h, 0.517, 0.257, 0.144, paper);
    }
    sash(k, s * 1.97, 0.942, 0.094, 1.173, 2.899, stone, 'hall', true, 3);
    at(3.526 * s, 0, -2.41, (s * PI) / 2, () => {
      for (let j = -1; j <= 1; j++) sash(k, j * 1.452, 1.171, 0.046, 1.021, 2.707, stone, 'hall', j === 0, 2);
      box(0, 4.395, 0.042, 4.991, 0.242, 0.177, stone);
      for (let j = -1; j <= 1; j++) {
        const x = j * 1.452;
        box(x, 1.11, 0.083, 1.236, 0.158, 0.28, stone);
        box(x, 3.976, 0.087, 1.265, 0.162, 0.163, stone);
        for (const side of pair) box(x + side * 0.573, 2.539, 0.061, 0.086, 2.861, 0.119, stone);
      }
      for (const side of pair) {
        box(side * 2.239, 2.815, 0.081, 0.218, 5.32, 0.22, stone);
        for (const y of [0.683, 4.142, 5.336]) box(side * 2.23, y, 0.11, 0.347, 0.241, 0.278, stone);
      }
      box(0, 0.638, 0.146, 4.957, 0.129, 0.303, stone);
      box(0, 5.251, 0.092, 4.864, 0.184, 0.217, stone);
      box(0, 4.817, 0.091, 2.997, 0.59, 0.152, navy);
      nameplate(k, 'LIBRARY', 0, 4.824, 0.183, 0.206, paper);
      for (let j = -7; j <= 7; j++) box(j * 0.321, 5.427, 0.134, 0.164, 0.156, 0.135, stone);
      for (let j = 0; j < 16; j++)
        k.ball(
          -2.097 + 0.148 * Math.sin(0.863 * j),
          0.178 + 0.236 * j,
          0.247,
          0.232,
          0.288,
          0.147,
          j % 2 ? 0x618342 : 0x526c39,
          0.151,
          0.043,
          0.711 * j,
        );
    });
  }
  door(k, 0, 0.132, navy, 1.718, 0.416, true);
  box(0, 5.283, 0.351, 6.797, 0.526, 1.239, stone);
  pediment(k, 6.826, 5.543, 0xb3845f, stone, 1.249);
  box(0, 5.287, 1.019, 3.077, 0.474, 0.107, navy);
  nameplate(k, 'LIBRARY', 0, 5.29, 1.093, 0.237, paper);
  box(0, 3.637, 0.047, 1.677, 1.444, 0.093, navy);
  pole(0, 3.65, 0.151, 0.611, 0.066, brass, PI / 2);
  pole(0, 3.65, 0.207, 0.519, 0.068, navy, PI / 2);
  nameplate(k, 'Y', 0, 3.63, 0.271, 0.495, paper);
}

function valuations(ctx, k) {
  const { parcel: lot } = lane(k, ctx);
  lot(1776.33, -1, 2.855, () => library(k));
  for (const s of [1769.974, 1783.46, 1792.137]) {
    lot(s, -1, 1.542, () => campusStandard(k, -0.762));
    lot(s + 0.56, 1, 1.692, () => campusStandard(k, 0.781));
  }
  lot(1787.38, 1, 4.398, () => {
    k.box(0, 3.371, 1.863, 3.672, 0.529, 0.171, navy);
    nameplate(k, 'FINANCE', 0, 3.382, 1.981, 0.289, paper);
    for (const s of pair) {
      vine(k, 5.969 * s, 0.219, 1.651, 3.716, -s, 0x56793a);
      k.gleam(3.479 * s, 2.772, -1.439, 0.618);
    }
  });
  for (const n of [1770, 1780, 1787, 1792]) {
    lot(n, -1, 0.722, () => {
      verge(k, 0, 0.047, 0.156, 3.174, 0x6e883a, 0xe69347, 0.331);
      hedge(k, 0.164, 0.018, -0.291, 3.321, 0.433, 0x77813a);
    });
  }
  lot(1800.538, 1, 1.547, () => {
    // A pair of easels facing the approach to the banking district.
    // Keep these short strokes with the boards. Individually smaller
    // than a phone's detail limit, together they form the two plots.
    k.grade(2, () => {
      for (const s of pair) {
        k.at(-s * 0.82, 0, -1.17, 0.444 + s * 0.148, () => {
          for (const u of pair) k.box(u * 0.513, 0.713, 0, 0.069, 1.837, 0.072, wood, 0, 0, u * -0.144);
          k.box(0, 0.744, -0.359, 0.074, 1.723, 0.081, wood, 0.356);
          valuation(k, 0, 1.122, 0.103, 1.374, s);
        });
      }
    });
    person(k, 1.73, 0, -0.276, -1.04, {
      role: 'analyst',
      shirt: paper,
      coat: navy,
      gesture: (t) => 1.193 + 0.362 * Math.sin(2.13 * t.time),
      nod: (t) => -0.23 + 0.53 * Math.sin(t.time * 1.077),
    });
    person(k, -0.716, 0, 0.069, 1.947, {
      role: 'optimist',
      shirt: 0xdf8a42,
      bag: true,
      nod: (t) => -0.632 + 0.247 * Math.cos(t.time * 1.643),
      gesture: (t) => 0.894 + 0.247 * Math.sin(t.time * 0.913),
      carry: (k) => {
        k.box(0, -0.537, 0.134, 0.227, 0.284, 0.033, paper, -0.266);
        for (let i = 0; i < 5; i++) k.box(0, -0.477 - i * 0.033, 0.151 + i * 0.008, 0.157, 0.011, 0.014, navy);
      },
    });
    hedge(k, -0.688, 0, -1.88, 5.223, 0.886, 0x72833f);
    tree(k, 0.091, -0.125, -2.728, 0.87, 0xa7893d);
  });
  lot(1803.251, -1, 1.819, () => {
    vine(k, -2.11, 0.014, 0.119, 4.822, 0.061, 0x5e7a46, 0xdf7148);
    for (const s of pair) urn(k, s * 0.843, 0.023, 0.451, red, 0xac7761, 1.156);
  });
  for (const s of [1806.06, 1810.32])
    lot(s, 1, 1.898, () => {
      wall(k, 4.196, 0.428, brick);
      hedge(k, 0, 0.182, -0.247, 4.032, 0.592, 0x587942, 0xb48039);
    });
}
