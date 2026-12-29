import { recess } from './recess.js';
// A school gate seen through the arcade. The children disappear inside and
// come running out through the same arch. The next entrance is for parcels.
import { PI, pair, block, smooth, lit } from './kit.js';
import { black, green, red, blue, gold, iron, brass, dark, paper, cart, parcel, bicycle, shelf } from './goods.js';
import { person, courier } from './people.js';
import { address, arch, awning, nameplate, door, roof } from './houses.js';
import { lane, bed, fence, tree } from './lane.js';

const beige = 0xf2c993,
  jade = 0x306861,
  clay = 0xb6543c,
  cream = 0xffe3bb;

function yard(k, w) {
  const { box, ball, pole, at, hinge, solid } = k;
  const width = Math.max(5, w);
  // The gate seen through the arcade, its square clock tower and bell.
  box(0, -0.284, -3.41, width, 0.52, 7.16, 0xcca77f);
  box(0, 2.094, -7.411, 6.721, 4.34, 1.742, clay);
  box(0, 0.167, -6.474, 6.82, 0.38, 0.261, beige);
  box(0, 4.274, -7.428, 7.02, 0.289, 2.14, jade);
  solid(0, -0.31, -7.542, 6.73, 1.843, 4.71);
  for (const side of pair) {
    box(side * 1.946, 1.977, -6.513, 1.277, 2.131, 0.162, black);
    box(side * 1.946, 1.977, -6.409, 1.189, 2.063, 0.073, lit(0xd79c60, 0.28));
    for (let i = -1; i <= 1; i++) {
      box(side * 1.946 + 0.477 * i, 1.977, -6.343, 0.05, 2.073, 0.053, paper);
      box(side * 1.946, 1.977 + 0.841 * i, -6.343, 1.182, 0.054, 0.053, paper);
    }
    fence(k, side * 2.143, 0, -4.511, 2.427, jade, 1.471);
    box(side * 0.918, 1.101, -4.482, 0.26, 2.32, 0.284, beige);
    ball(side * 0.918, 2.346, -4.482, 0.162, 0.174, 0.166, brass);
    tree(k, side * 2.083, 0, -5.441, 0.717, 0x7a9939);
    at(side * (width * 0.5 - 0.228), 0, -2.15, PI * 0.5, () => fence(k, 0, 0, 0, 4.415, jade, 1.173));
  }
  arch(k, 0, 1.274, -6.364, 0.738, 0.198, beige);
  door(k, 0, -6.404, jade, 1.411);
  box(0, 4.764, -7.3, 1.952, 2.118, 1.886, beige);
  at(0, 0, -6.34, 0, () => roof(k, 2.032, 1.939, 5.61, 0xe1be82, 'ranch', 1));
  pole(0, 4.701, -6.352, 0.683, 0.121, jade, PI / 2);
  pole(0, 4.701, -6.267, 0.584, 0.086, paper, PI / 2);
  for (let i = 0; i < 12; i++)
    box(0.49 * Math.sin((PI * i) / 6), 4.701 + 0.49 * Math.cos((PI * i) / 6), -6.214, 0.029, 0.114, 0.023, iron, 0, 0, (-i * PI) / 6);
  box(0.127, 4.7, -6.171, 0.268, 0.04, 0.049, red);
  box(0, 4.882, -6.184, 0.046, 0.37, 0.035, black);
  pole(0, 5.827, -6.53, 0.048, 0.745, iron);
  box(0.31, 6.05, -6.53, 0.607, 0.354, 0.064, red);
  for (let i = 0; i < 4; i++) {
    box(-0.991, -0.014, -1.261 - i * 0.393, 0.323, 0.014, 0.315, [paper, red, gold, blue][i]);
    if (i % 2 === 0) box(-0.632, -0.013, -1.261 - i * 0.393, 0.315, 0.014, 0.315, paper);
  }
  for (const [i, coat] of [red, gold, green, blue].entries()) {
    const x = (i - 1.5) * 0.594,
      z = -1.052 - (i % 2) * 0.735;
    const run = ({ s }) => smooth(721 + i * 1.26, 734 + i * 1.428, s) * (1 - smooth(748 + i, 757 + i, s));
    person(k, x, 0, z, -0.26 * i, {
      role: ['pupilA', 'pupilB', 'pupilC', 'pupilD'][i],
      height: 0.697 + 0.028 * (i % 3),
      shirt: coat,
      bag: true,
      hat: i === 2 ? gold : 0,
      walk: (o, f) => {
        const n = run(f);
        o.position.set(x * (0.71 + 0.48 * n), 0.025 + 0.034 * Math.abs(Math.sin(n * 26)), z - 4.318 * (1 - n));
        o.rotation.y = -0.37 * i + Math.sin(7 * n) * 0.24 + PI * smooth(748 + i, 750 + i, f.s);
      },
      stride: (f) => Math.sin(run(f) * PI * 8),
      lift: (f) => {
        const n = run(f);
        return Math.cos(n * PI * 8) * (smooth(0, 0.027, n) - smooth(0.97, 1, n)) * (1 - 2 * smooth(748 + i, 750 + i, f.s));
      },
      gesture: (t) => (i % 2 ? 0.327 : 0.96 + 0.617 * Math.sin(t.time * 2.6)),
      nod: (t) => 0.381 * Math.sin(t.time * 1.82 + i),
    });
  }
  // A slatted shutter lifts in front of the children. The slats bunch on the
  // drum above the opening, so the clock never disappears behind the panel.
  hinge(
    0,
    2.788,
    0.015,
    0,
    (o, f) => {
      const open = smooth(719, 730, f.s) * (1 - smooth(758, 769, f.s));
      o.scale.y = 1 - 0.942 * open;
    },
    () => {
      for (let i = 0; i < 15; i++) box(0, -0.094 - 0.18 * i, 0, width - 0.25, 0.179, 0.064, i % 2 ? jade : 0x407c72);
      box(0, -2.719, 0, width - 0.209, 0.082, 0.116, brass);
      box(0, -2.586, 0.064, 0.493, 0.075, 0.081, brass);
    },
  );
  for (const s of pair) box(s * (width * 0.5 - 0.104), 1.503, 0.052, 0.225, 3.029, 0.341, jade);
  box(0, 2.932, 0.053, width, 0.424, 0.312, jade);
  nameplate(k, 'SCHOOL', 0, 2.94, 0.233, 0.246);
  awning(k, 0, 0.123, width, jade, 2.693, 0.613);
}

function depot(k, w) {
  const { box, at, solid, beam, pole } = k;
  box(0, -0.49, -2.576, w, 0.967, 5.526, 0xa47757);
  box(0, 1.437, -5.344, w, 2.942, 0.224, cream);
  box(0, 2.984, -2.671, w, 0.272, 5.58, clay);
  for (const s of pair) {
    box((w * 0.5 - 0.11) * s, 1.413, -2.587, 0.217, 2.968, 5.394, beige);
    box((w * 0.5 - 0.111) * s, 1.421, 0.037, 0.243, 2.989, 0.233, jade);
    beam([s * (w * 0.5 - 0.114), 1.979, 0.081], [s * (w * 0.5 - 0.814), 2.893, 0.081], 0.107, jade);
    at(s * (w * 0.5 - 0.29), 0, -3, -s * PI * 0.5, () => shelf(k, 'cartons', 0, 0.326, 0.027, 3.661, 5));
  }
  // A handcart can be glimpsed from the other end through the side alley.
  cart(k, 0.665, 0, -1.74, -0.534);
  for (let i = 0; i < 4; i++) parcel(k, -1.216, i * 0.348, -0.527, 0.792, 0.344, 0.641);
  box(0, 0.556, -3.961, w - 1.017, 1.094, 0.741, dark);
  parcel(k, 0.741, 1.127, -3.933, 0.662, 0.446, 0.456);
  person(k, -0.533, 0.032, -4.771, 0.286, {
    role: 'postmaster',
    shirt: paper,
    hat: blue,
    gesture: (f) => 0.849 + 0.364 * Math.sin(f.time * 2.063),
  });
  box(0, 3.064, 0.182, w, 0.446, 0.208, 0x964530);
  nameplate(k, 'PARCEL POST', 0, 3.054, 0.311, 0.216);
  for (let j = 0; j < 2; j++) {
    const x = (j - 0.5) * 2.446;
    pole(x, 2.552, -1.833, 0.155, 0.144, lit(0xffd877, 0.98));
    pole(x, 2.708, -1.833, 0.015, 0.264, iron);
  }
  k.grade(2, () => roof(k, w, 5.46, 3.205, beige, 'timber', 0));
  solid(0, -0.12, -2.793, w, 5.182, 3.23);
}

function arcade(k, w, side) {
  const { box } = k;
  const tint = [0xc06b45, 0xac5a42, 0xd4834b][side];
  box(0, -0.19, -0.515, w, 0.368, 1.812, 0xcba179);
  box(0, 2.812, -0.647, w + 0.02, 0.294, 2.13, beige);
  box(0, 2.688, 0.194, w + 0.09, 0.105, 0.336, cream);
  const spacing = w * 0.451,
    r = spacing * 0.5 - 0.139;
  for (const sign of pair) {
    const x = sign * spacing * 0.5;
    arch(k, x, 1.692, 0.045, r, 0.17, cream, 0.344);
    box(x, 2.537, -0.694, 0.025, 0.321, 0.022, iron);
    k.ball(x, 2.359, -0.694, 0.133, 0.183, 0.133, lit(0xffcd74));
  }
  k.at(0, 0, -1.391, 0, () =>
    address(k, w, {
      paint: tint,
      label: '',
      trade: ['bread', 'yarn', 'jars'][side],
      accent: jade,
      style: side + 1,
      d: 3.92,
      height: 5.281,
    }),
  );
  for (const edge of [-1, 0, 1]) k.solid(edge * spacing, 0.017, 0.03, 0.241, 0.345, 2.68);
}

export function market(ctx) {
  block(ctx, 'School lane', (k) => {
    const { plot, parcel: lot, walks, light } = lane(k, ctx);
    walks(725.4, 765, 0xc09b78);
    recess(ctx, k);
    plot(729.1, 1, 4.8, (w) => address(k, w, { corner: true, trade: 'papers', label: 'PAPER', paint: 0xb55333, accent: jade, style: 4 }));
    plot(734.45, 1, 5.8, (w) => yard(k, w), 1.35);
    [739.71, 744.04, 748.39].forEach((s, i) => plot(s, 1, 4.32, (w) => arcade(k, w, i)));
    plot(753.23, 1, 5.12, (w) => depot(k, w));
    plot(758.16, 1, 4.51, (w) =>
      address(k, w, { corner: true, trade: 'cartons', label: 'POST', paint: 0x9c4132, accent: jade, style: 4, rear: true }),
    );
    lot(762.11, 1, 2.821, () => {
      tree(k, 0, 0, 0, 0.965);
      bed(k, 0, 0, 1.428, 2.67);
    });
    plot(728.9, -1, 4.94, (w) =>
      address(k, w, { corner: true, trade: 'books', label: 'BOOKS', paint: 0xd78a43, accent: green, style: 2, striped: true }),
    );
    plot(734.2, -1, 5.155, (w) => address(k, w, { paint: 0x7a9f94, accent: 0x8f353b, style: 3, shutters: true }));
    lot(739, -1, 3.22, () => {
      tree(k, 0, 0, 0, 1.09);
    });
    plot(743.57, -1, 4.891, (w) =>
      address(k, w, { trade: 'jars', label: 'SWEETS', paint: 0xf0b677, accent: 0xcd4836, style: 4, striped: true }),
    );
    plot(748.671, -1, 5.227, (w) =>
      address(k, w, { trade: 'bottles', label: 'SODA', paint: 0xcb6657, accent: green, style: 3, rear: true }),
    );
    plot(754.025, -1, 5.12, (w) => address(k, w, { corner: true, paint: 0xffd9a7, accent: green, style: 2, shutters: true }));
    lot(759, -1, 1.2, () => {
      bicycle(k, 0, 0, 0, jade);
      fence(k, 0, 0, -0.34, 3.737);
      tree(k, -0.36, 0, -2, 0.79);
    });
    for (const [s, side] of [
      [731, -1],
      [742, 1],
      [750, -1],
      [757, 1],
    ])
      light(s, side);
  });
  // One bike carries the parcel away. Keep its moving geometry tied to this
  // hundred metres, even when a visitor arrives from the other direction.
  block(
    ctx,
    'The last parcel',
    (k) => {
      const start = ctx.road.at(842);
      k.at(start.x, start.y, start.z, 0, () => k.pole(0, -0.2, 0, 0.09, 0.264, iron));
      function trail(m) {
        const turn = smooth(934, 943, m);
        const along = m - turn * 3.48;
        // Only the first 0.65 m of grass stays level under the bridge.
        // Brake and coast onto the strip instead of climbing the rock.
        const side = -ctx.road.width(along) * 0.5 + 0.094 - 0.176 * smooth(918, 934, m) - 0.429 * turn;
        const p = ctx.road.at(along, side);
        p.y = ctx.floor.height(p.x, p.z, p.y);
        return p;
      }
      courier(k, ({ s }) => {
        const m = Math.min(943, Math.max(835, s + 9));
        const surface = ctx.floor.kind;
        const p = trail(m),
          q = trail(m + 0.25);
        ctx.floor.kind = surface;
        const dx = q.x - p.x,
          dz = q.z - p.z;
        return { ...p, yaw: Math.atan2(-dx, -dz), slope: Math.atan2(q.y - p.y, Math.hypot(dx, dz)) };
      });
    },
    108,
  );
}
