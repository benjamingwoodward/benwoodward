// Four separate scenes along the high road. The parcel crosses the counter
// in one, goes down a conveyor in the next, then reappears at checkout.
import { block, CLOSE, pair, lit, blockwork, stone, siding, smooth } from '../streets/kit.js';
import { benches } from '../glances.js';
import { vine, urn } from '../streets/edges.js';
import { person } from '../streets/people.js';
import { awning, nameplate } from '../streets/houses.js';
import { dark, black, steel, brass, pine, red, paper, gold, blue, parcel, shelf, bookPile } from '../streets/goods.js';
import { scene, plinth, shed, gable, windowPane, fascia, ink, sea, wine, chalk } from './craft.js';

// A brass stop and ten holes in the tilted ivory face of the Texas phone.
// The red handset is on its hooks here, and in use at the next stop.
function outOfOffice(ctx) {
  block(ctx, 'The empty sales chair', ({ grade, at, box, pole, line }) => grade(CLOSE, () => {
    pole(165.60, 22.13, 212.55, .233, .086, ink);
    pole(165.60, 22.184, 212.55, .088, .058, brass);
    at(165.659, 22.844, 212.797, .419, () => {
      for (let i = 0; i < 10; i++) {
        const a = i * .51 - .53, y = .078 * Math.sin(a);
        pole(.078 * Math.cos(a), .961 * y, .006 - .276 * y, .012, .013, wine, 1.292);
      }
      pole(0, 0, .006, .042, .014, brass, 1.292);
      pole(0, 0, .012, .033, .01, paper, 1.292);
      box(.059, -.072, .031, .055, .017, .026, brass, -.279, 0, .31);
      line([[-.204, .176, -.216], [-.251, .063, -.124], [-.305, -.083, -.119],
        [-.309, -.124, -.22], [-.219, -.11, -.282]], .012, ink);
    });
    // Same checklist as the one on the wall behind the chair.
    at(166.656, 22.539, 212.256, .489, () => {
      box(0, .004, -.175, .155, .019, .036, steel);
      box(0, .013, -.194, .086, .024, .024, ink);
      for (let j = 0; j < 4; j++) {
        const z = -.105 + .058 * j;
        box(.016, 0, z, .15 - (j % 2) * .048, .006, .009, blue);
        line([[-.108, 0, z], [-.097, 0, z + .01], [-.081, 0, z - .014]], .006, red);
      }
      box(.075, .009, .126, .253, .019, .02, gold, 0, -.21);
      box(.203, .009, .153, .028, .019, .02, red, 0, -.21);
    });
  }));
}

function exchange(ctx) {
  scene(ctx, 'The telephone exchange', ...benches.exchange, (k) => {
    const { box, grade, hinge, ball, at, pole, solid, gleam } = k;
    const stucco = 0xc99267;
    shed(k, 7.423, 4.08, 3.95, 0x9c5946);
    at(-2.499, 0, -0.142, 0, () => {
      box(0, 3.305, 0, 2.756, 6.678, 4.677, blockwork(stucco));
      at(-1.467, 0, -0.04, -Math.PI / 2, () => fascia(k, 'Valum', 0, 3.449, 0.143, 3.692, ink, false));
      solid(0, -0.38, 0, 2.75, 4.68, 7.262, 'stone');
      for (const y of [0.232, 3.472, 6.377]) box(0, y, 0, 2.961, 0.211, 4.872, chalk);
      gable(k, 2.913, 4.81, 6.626, 0.612, stucco, ink);
      for (const s of pair) {
        windowPane(k, 0.562 * s, 4.881, 2.343, 0.674, 1.536);
        k.at(-1.411, 0, 1.011 * s, -Math.PI / 2, () => {
          windowPane(k, 0, 4.82, 0, 0.783, 1.533);
          windowPane(k, 0, 1.741, 0, 0.783, 1.428);
        });
      }
      box(0, 1.367, 2.337, 1.76, 2.78, 0.153, chalk);
      box(0, 1.322, 2.437, 1.48, 2.646, 0.074, sea);
      windowPane(k, 0, 1.704, 2.467, 0.986, 1.232);
      urn(k, 0.928, 0, 2.395, gold);
      pole(0.036, 8, -0.822, 0.034, 3.925, steel);
      for (let i = 0; i < 4; i++) box(0.036, 9.884 - i * 0.363, -0.821, 1.713 - i * 0.273, 0.045, 0.045, ink);
      ball(0.036, 10.024, -0.822, 0.086, 0.092, 0.089, lit(red, 0.66));
    });
    fascia(k, 'Valum', 1.157, 3.451, 2.172, 4.305, ink, false);
    // The exchange passes a line of speech across its windows in real time.
    box(1.251, 2.21, -1.912, 3.921, 1.834, 0.159, black);
    box(1.251, 2.21, -1.814, 3.737, 1.675, 0.081, 0x1c4651);
    for (let i = 0; i < 27; i++) {
      const x = 1.251 + (i - 13) * 0.122;
      hinge(
        x,
        2.194,
        -1.751,
        0,
        (o, { time }) => {
          const u = i - time * 7.3;
          o.scale.y =
            0.102 +
            (0.5 + 0.35 * Math.sin(u * 0.51) + 0.14 * Math.sin(u * 1.782)) *
              (0.57 + 0.43 * Math.sin(i * 3.241)) *
              (1.18 - 0.003 * i);
        },
        () => box(0, 0, 0, 0.065, 1.302, 0.067, lit(i % 6 ? 0x9bdce0 : 0xfed69c, 0.47)),
      );
    }
    box(1.166, 0.432, 1.15, 3.527, 0.864, 0.866, sea);
    box(1.166, 0.914, 1.15, 3.733, 0.101, 1.009, pine);
    person(k, 1.315, 0.039, 0.277, 0.305, {
      role: 'operator',
      shirt: paper,
      coat: ink,
      calling: true,
      receiver: red,
      nod: ({ time }) => .056 * Math.sin(time * 2.31),
    });
    bookPile(k, 2.379, 0.977, 1.205, 3);
    box(.465, 1.004, 1.26, .476, .077, .348, ink);
    box(.465, 1.072, 1.26, .455, .105, .33, red, .17);
    for (const s of pair) box(.465 + s * .162, 1.148, 1.185, .063, .108, .063, red);
    grade(CLOSE, () => {
      for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) {
        box(.465 + i * .065, 1.134 - j * .009, 1.238 + j * .055, .045, .026, .035, paper, .17);
      }
      const lead = [[.68, 1.054, 1.184], [.74, 1.007, 1.176]];
      for (let j = 0; j <= 18; j++) {
        lead.push([.756 + j * .028, 1.012 + .028 * Math.cos(j * 1.57), 1.152 - j * .019 + .03 * Math.sin(j * 1.57)]);
      }
      lead.push([1.405, 1.069, .705], [1.49, 1.177, .621], [1.52, 1.39, .49]);
      k.line(lead, .013, ink);
    });
    grade(0, () => {
      for (let i = 0; i < 3; i++) box(2.811 + i * 0.299, 1.342, 2.053, 0.074, 2.581, 0.07, ink);
      vine(k, 3.642, 0.19, 2.121, 2.99, -0.128, 0x6c773e);
    });
    gleam(0.792, 2.312, 1.196, 1.13);
  });
}

function dispatch(ctx) {
  scene(ctx, 'Returning a parcel', 2908, 8.36, 0.568, (k) => {
    const { box, at, grade, pole, hinge, gleam } = k;
    shed(k, 9.27, 4.32, 3.974, 0x7e413a, sea, 1);
    // Repeated roof monitors with lantern glazing above a loading dock.
    for (let j = -1; j <= 1; j++) {
      at(j * 3.062, 4.256, -0.186, 0, () => {
        box(0.017, 0.614, -0.12, 3, 1.323, 3.774, siding(0x56453b));
        box(0, 0.62, 1.803, 2.84, 1.128, 0.16, lit(0xfaaa55, 0.39));
        for (const a of [-1.262, -0.657, 0, 0.657, 1.262]) box(a, 0.627, 1.91, 0.088, 1.266, 0.113, dark);
        box(0.017, 1.56, -0.117, 3.226, 0.166, 4.222, ink, -0.111);
      });
    }
    box(-3.183, 1.69, -0.042, 2.788, 3.376, 4.231, blockwork(0x934d37));
    windowPane(k, -3.018, 1.846, 2.102, 1.848, 1.493, sea);
    fascia(k, 'Returns', 0.982, 3.442, 2.266, 4.456, sea);
    for (const s of pair) {
      box(1.07 + s * 2.713, 1.563, 1.993, 0.206, 3.165, 0.189, black);
      box(1.07 + s * 2.713, 0.53, 2.002, 0.268, 1.001, 0.269, gold);
    }
    // The belt moves from a hatch into the sorting chutes. Each package
    // vanishes behind the cabinet before it comes round again.
    box(0.947, 0.697, 1.242, 4.684, 0.597, 1.177, ink);
    for (let i = 0; i < 19; i++) pole(-1.16 + i * 0.235, 1.029, 1.242, 0.097, 1.084, steel, Math.PI / 2);
    for (const a of [-1.182, 3.103]) {
      box(a, 0.918, 1.273, 0.94, 1.842, 1.39, 0x503832);
      box(a, 1.902, 1.273, 1.052, 0.121, 1.483, pine);
      box(a, 1.193, 1.987, 0.656, 0.385, 0.021, sea);
    }
    for (let j = 0; j < 4; j++) {
      hinge(
        0,
        1.139,
        1.324,
        0,
        (o, { time }) => (o.position.x = -1.186 + 4.298 * ((time * 0.167 + j * 0.25) % 1)),
        () => {
          parcel(k, 0, 0, 0, 0.509, 0.349 + (j % 2) * 0.2, 0.536, [0xc78c5d, 0xb66147, 0xeba85a, 0xe1b17e][j]);
        },
      );
    }
    person(k, 1.908, 0, 0.198, 0.226, {
      role: 'returns',
      shirt: paper,
      coat: blue,
      hat: red,
      reach: true,
      nod: ({ time }) => 0.19 * Math.sin(time * 2),
    });
    grade(0, () => {
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 8; j++) parcel(k, 0.32 * j - 0.981, 0.07 + 0.476 * i, -1.097, 0.31, 0.459, 0.57);
      for (let j = 0; j < 3; j++) box(1.21, 2.646 + 0.09 * j, 2.003, 4.934, 0.073, 0.136, steel);
      k.line(
        [
          [-3.156, 6.52, 0.77],
          [-3.156, 7.546, 0.77],
          [-2.219, 7.546, 0.77],
        ],
        0.116,
        brass,
      );
    });
    gleam(1.099, 2.551, 1.781, 1.33);
  });
  scene(ctx, 'The last collection', 2920, 6.439, 0.056, (k) => {
    plinth(k, 4.66, 2.872);
    k.solid(0, -0.28, 0, 4.167, 2.19, 2.23);
    // A panel van with a step and paired rear doors, pulled in off the road.
    k.box(0, 0.449, 0, 3.997, 0.244, 1.741, ink);
    k.box(0.684, 1.384, 0, 2.665, 1.916, 1.852, 0xd3c1a0);
    k.box(-1.379, 0.931, 0, 1.545, 1.084, 1.871, sea);
    k.box(-1.205, 1.711, 0, 1.144, 0.818, 1.829, 0x345761);
    k.box(-1.208, 2.154, 0, 1.333, 0.135, 1.882, chalk);
    for (const s of pair) {
      for (const a of pair) {
        k.pole(1.324 * a, 0.364, s * 0.927, 0.362, 0.203, black, Math.PI / 2);
        k.pole(1.324 * a, 0.364, s * 1.039, 0.185, 0.024, steel, Math.PI / 2);
        k.box(-1.2 + 0.51 * a, 1.732, 0.912 * s, 0.073, 0.852, 0.051, sea);
      }
      k.box(-2.157, 1.02, s * 0.635, 0.073, 0.173, 0.216, lit(0xffd383));
      k.box(2.036, 1.434, 0.418 * s, 0.072, 1.614, 0.823, 0xb79a7d);
      k.box(0.731, 1.32, 0.938 * s, 2.552, 0.144, 0.047, sea);
    }
    k.box(-2.12, 0.607, 0, 0.248, 0.187, 1.928, steel);
    k.box(2.016, 0.441, 0, 0.384, 0.162, 1.919, steel);
    k.box(0.639, 2.376, 0, 2.76, 0.104, 1.915, paper);
  });
}

// A pool of amber over the books, clear of the shopkeeper's face even
// from the far end of the tracking shot.
function readingLamp(k) {
  k.at(1.677, 0.986, 0.648, -0.29, () => {
    const { pole, box, gleam } = k;
    pole(0, 0.022, 0, 0.144, 0.044, dark);
    pole(0, 0.055, 0, 0.126, 0.029, brass);
    pole(0, 0.284, 0, 0.024, 0.45, brass);
    box(0, 0.458, 0, 0.495, 0.029, 0.031, brass);
    for (const e of pair) box(e * 0.231, 0.535, 0, 0.026, 0.176, 0.026, brass);
    pole(0, 0.619, 0, 0.122, 0.416, sea, 0, 0, Math.PI / 2);
    box(0, 0.533, 0, 0.43, 0.056, 0.266, brass);
    box(0, 0.503, 0, 0.39, 0.033, 0.242, lit(0xffda82));
    gleam(0, 0.471, 0, 0.43);
  });
}

function bookshop(k) {
  const { box } = k;
  // Recessed panels, a woven runner and a face-out display at the end
  // of the counter leave a clear aisle to the shelves behind.
  for (const e of [-1, 0, 1]) {
    box(e * 1.25, 0.471, 1.272, 1.168, 0.716, 0.036, dark);
    box(e * 1.25, 0.471, 1.294, 1.081, 0.633, 0.033, 0x87472d);
  }
  for (const y of [0.065, 0.866]) box(0, y, 1.284, 3.848, 0.051, 0.067, dark);
  box(0, 0.008, 1.856, 3.56, 0.014, 1.035, wine);
  for (const e of pair) {
    box(0, 0.017, 1.856 + e * 0.433, 3.43, 0.008, 0.045, pine);
    box(e * 1.69, 0.017, 1.856, 0.042, 0.008, 0.853, pine);
  }
  for (let i = -5; i <= 5; i++) {
    box(i * 0.289, 0.019, 1.856, 0.191, 0.009, 0.191, i % 2 ? pine : sea, 0, Math.PI / 4);
    box(i * 0.289, 0.025, 1.856, 0.119, 0.007, 0.119, i % 2 ? wine : pine, 0, Math.PI / 4);
  }
  k.at(2.591, 0, 1.086, -0.41, () => {
    box(0, 0.483, -0.188, 0.773, 0.941, 0.062, dark);
    for (const e of pair) box(e * 0.379, 0.49, 0, 0.052, 0.98, 0.412, dark);
    for (let i = 0; i < 3; i++) {
      const y = 0.063 + 0.307 * i;
      box(0, y, 0, 0.76, 0.038, 0.416, pine);
      for (const e of [-1, 0, 1]) {
        const x = e * 0.229;
        box(x, y + 0.151, 0.079, 0.202, 0.259, 0.044, [red, blue, gold, sea][(i + e + 1) % 4], -0.166);
        box(x, y + 0.211, 0.098, 0.142, 0.031, 0.017, paper, -0.166);
      }
    }
    bookPile(k, -0.193, 0.966, 0.037, 3);
    box(0, 0.938, 0.007, 0.844, 0.056, 0.478, pine);
  });
}

// The second reader answers the first one on the lower street. One tap,
// a check mark, then a receipt and a glance across the counter.
function checkout(k, ctx) {
  const { box, hinge } = k;
  let card, paid, feed, thanks;
  // The card leads both the shopper's hand and the register. In the film
  // it touches the reader on “a few words someone will read at checkout”.
  // At the wheel, wait until the monitor clears the corner of the next house.
  hinge(
    0.56,
    1.137,
    1.379,
    0,
    (o, { s, elapsed }) => {
      const film = ctx.clock?.cinema === 'full' && !ctx.clock.reading;
      const t = ctx.calm ? 4 : film ? elapsed - 756.55 : (s - 3399.5) / 2.3;
      const poised = 1 - smooth(-1.49, 0, t), back = smooth(0.96, 2.15, t);
      // Pivot at the fingertips so the gold stripe tilts into the light.
      o.rotation.x = 0.109 + 0.641 * poised + 0.469 * back;
      card = o.position.set(
        0.56 + 0.114 * poised + 0.19 * back,
        1.132 + 0.172 * poised + 0.127 * back,
        1.379 + 0.103 * poised + 0.146 * back,
      );
      paid = smooth(0.66, 0.98, t);
      feed = smooth(1.02, 2.34, t);
      thanks = smooth(1.51, 2.69, t);
    },
    () => {
      box(0, 0, -0.094, 0.105, 0.01, 0.166, 0x67c2c2);
      box(0, 0.006, -0.155, 0.082, 0.004, 0.022, gold);
    },
  );
  person(k, 0.976, 0.014, 1.76, -2.47, {
    role: 'shopper',
    shirt: blue,
    coat: ink,
    bag: true,
    reach: true,
    grip: (side, _, palm) => side > 0
      ? palm.set(card.x + 0.036, card.y + 0.026, card.z)
      : palm.set(1.093, 1.064, 1.211),
    nod: () => -0.047 + 0.278 * thanks,
  });
  person(k, -0.772, 0, 0.194, 0.088, {
    role: 'clerk',
    shirt: paper,
    reach: true,
    grip: (side, _, palm) => side < 0
      ? palm.set(-0.974, 1.065, 0.693)
      : palm.set(-0.394, 1.065 + 0.181 * Math.sin(Math.PI * thanks), 0.615),
    nod: () => 0.093 + 0.511 * feed,
  });
  hinge(
    0.076,
    1.355,
    0.994,
    0,
    (o) => (o.position.z = paid ? 0.994 : 0.881),
    () => {
      box(0, 0, 0, 0.678, 0.363, 0.016, lit(0x167653, 0.235));
      hinge(0, 0, 0.018, 0, (o) => o.scale.setScalar(0.05 + 0.95 * paid), () => {
        const light = lit(paper, 0.74);
        k.beam([-0.139, 0.015, 0], [-0.032, -0.093, 0], 0.047, light, 0.011);
        k.beam([-0.063, -0.092, 0.002], [0.138, 0.105, 0.002], 0.047, light, 0.011);
      });
    },
  );
  // The printer stays planted, with a narrow slot for the paper.
  box(-1.426, 1.098, 0.972, 0.287, 0.224, 0.276, ink);
  box(-1.426, 1.208, 0.972, 0.206, 0.012, 0.049, black);
  hinge(
    -1.426,
    1.207,
    0.972,
    0,
    (o) => {
      o.scale.y = 0.07 + 0.93 * feed;
      o.rotation.x = -0.15 + 0.24 * feed;
    },
    () => {
      box(0, 0.151, 0, 0.168, 0.304, 0.012, lit(paper, 0.075));
      for (let i = 0; i < 5; i++) box(0, 0.079 + 0.042 * i, 0.008, i % 2 ? 0.122 : 0.089, 0.013, 0.007, ink);
    },
  );
}

function merchant(ctx) {
  scene(ctx, 'The Storefront floor', 3354, -7.276, -0.235, (k) => {
    const { box, grade, gleam, solid } = k;
    plinth(k, 9.13, 5.684, 3.494);
    solid(0, -0.36, 0, 8.678, 4.913, 7.761, 'stone');
    box(0, 3.723, -0.354, 8.596, 7.562, 4.129, blockwork(0x764136));
    for (const s of pair) {
      box(s * 4.242, 3.719, 1.908, 0.423, 7.554, 1.173, blockwork(0x985648));
      k.at(4.299 * s, 0, -0.372, (s * Math.PI) / 2, () => {
        for (const y of [1.875, 5.652]) for (const j of pair) windowPane(k, j, y, 0, 1.308, 1.921, ink, 0.42);
      });
    }
    for (let i = -2; i <= 2; i++) {
      windowPane(k, i * 1.571, 5.639, 1.754, 1.213, 2.11, ink, 0.54 - i * 0.071);
      if (i === 0) continue;
      windowPane(k, i * 1.546, 1.69, 1.755, 1.277, 2.541, sea, 0.417);
      grade(0, () => {
        for (let j = 0; j < 5; j++)
          box(i * 1.546 + (j - 2) * 0.236, 0.887 + j * 0.083, 1.89, 0.179, 0.677 + j * 0.157, 0.035, ink);
      });
    }
    k.at(-4.483, 0, -0.067, -Math.PI / 2, () => {
      fascia(k, 'Storefront', 0, 3.388, 0.16, 4.367, ink, false);
      box(0, 6.423, 0.178, 2.152, 0.861, 0.138, sea);
      nameplate(k, 'Redo', 0, 6.403, 0.254, 0.388, paper, false);
    });
    for (const y of [3.97, 7.113, 7.499]) box(0, y, 0.017, 9.062, 0.173, 5.166, stone(0x987569));
    box(0, 7.679, 0, 8.78, 0.24, 5, ink);
    for (const s of pair) {
      box(2.755 * s, 8.043, 0.158, 1.464, 0.653, 1.484, 0x766963);
      box(2.755 * s, 8.419, 0.158, 1.338, 0.114, 1.319, ink);
      urn(k, s * 0.921, 0, 2.229, wine);
    }
    box(0, 1.547, 1.805, 1.465, 3.142, 0.242, ink);
    windowPane(k, 0, 1.738, 1.947, 1.133, 2.24, sea, 0.586);
    fascia(k, 'Storefront', 0.578, 3.562, 2.456, 5.346, ink, false);
    box(-3.097, 3.553, 2.432, 2.019, 1.012, 0.203, sea);
    nameplate(k, 'Redo', -3.097, 3.555, 2.54, 0.37, paper, false);
    person(k, 2.435, 0.007, 2.243, 0.657, {
      role: 'ben',
      shirt: paper,
      coat: sea,
      gesture: ({ time }) => 1.014 + 0.46 * Math.sin(1.6 * time),
    });
    person(k, 3.302, 0.007, 2.071, -1.116, {
      role: 'associate',
      shirt: paper,
      coat: wine,
      nod: ({ time }) => 0.186 * Math.sin(2.36 * time),
    });
    grade(0, () => {
      for (const e of pair) vine(k, e * 4.269, 4.057, 2.532, 3.453, -0.202 * e, 0x796441, gold);
      for (let j = 0; j < 13; j++) box(j * 0.688 - 4.134, 7.286, 2.452, 0.213, 0.294, 0.202, 0xba9576);
    });
    gleam(-3.07, 3.429, 2.589, 0.91);
  });
  scene(ctx, 'At the till', 3400, -7.296, -0.52, (k) => {
    const { box, grade } = k;
    shed(k, 6.319, 3.924, 3.249, sea, ink, -1);
    gable(k, 6.647, 4.343, 3.652, 0.441, sea, wine);
    windowPane(k, 0, 4.124, 2.176, 0.712, 0.679);
    k.at(0, 0, -2.187, Math.PI, () => {
      windowPane(k, 0, 4.081, 0, 0.695, 0.639);
      for (const s of pair) vine(k, 3.072 * s, 0.18, -0.118, 2.98, -0.173 * s, 0x647445, gold);
    });
    awning(k, 0, 2.017, 5.919, wine, 2.787, 0.571);
    fascia(k, 'Books', 0, 3.174, 2.307, 2.604, sea);
    for (const a of pair) {
      shelf(k, 'books', a * 1.324, 0.777, -1.398, 2.142, 5);
      urn(k, 2.993 * a, 0, 2.048, red);
    }
    box(0, 0.451, 0.845, 3.823, 0.914, 0.83, 0x995233);
    box(0, 0.934, 0.845, 4.023, 0.104, 0.937, pine);
    bookPile(k, 1.364, 0.987, 0.934, 4);
    readingLamp(k);
    grade(0, () => bookshop(k));
    checkout(k, ctx);
    box(0.56, 1.046, 1.201, 0.202, 0.115, 0.189, ink);
    box(0.56, 1.109, 1.201, 0.164, 0.016, 0.153, lit(0x7cc8ba, 0.32));
    box(0.076, 1.106, 0.881, 0.106, 0.235, 0.102, ink);
    box(0.076, 1.355, 0.881, 0.765, 0.454, 0.103, ink);
    box(0.076, 1.355, 0.94, 0.702, 0.385, 0.018, lit(0xf3e0bc, 0.493));
    box(0.076, 1.27, 0.958, 0.557, 0.145, 0.017, sea);
    grade(0, () => {
      nameplate(k, 'Pay', 0.076, 1.27, 0.972, 0.09, paper, false);
      for (const e of pair) box(0.076 + e * 0.067, 1.437, 0.958, 0.124, 0.091, 0.015, sea, 0, 0, e * 0.132);
      for (let n = 0; n < 4; n++) box(-1.034 + 0.259 * n, 1.011, 1.081, 0.231, 0.05, 0.413, [sea, red, blue, gold][n]);
    });
  });
}

export function commerce(ctx) {
  outOfOffice(ctx);
  exchange(ctx);
  dispatch(ctx);
  merchant(ctx);
}
