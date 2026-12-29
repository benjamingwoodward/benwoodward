// A bookshop on the bend. Walk past the projecting glass and the next view
// is already into the stockroom where the returns are being put away.
import { PI, pair, block, lit, metal } from './kit.js';
import { green, red, paper, pine, brass, iron, dark, lamp, bookPile, shelf, cart, parcel, bench, bicycle } from './goods.js';
import { shopEnd } from './fronts.js';
import { merchants, openStore, ledger } from './merchant.js';
import { person } from './people.js';
import { address, door, arch, nameplate, awning } from './houses.js';
import { lane, tree, bed, fence } from './lane.js';

const bottle = 0x134b42,
  russet = 0xb76242,
  cream = 0xe8c690,
  ink = 0x193043;

function arc(k, x, y, z, r, h, d, paint) {
  const count = 17,
    angle = 1.18;
  for (let i = 0; i < count; i++) {
    const a = (((i + 0.5) / count) * 2 - 1) * angle;
    k.box(x + r * Math.sin(a), y, z + r * Math.cos(a), ((r + d * 0.5) * 2 * angle) / count + 0.011, h, d, paint, 0, a);
  }
}

function corner(k, w) {
  const { box, at, pole, ball, solid } = k;
  const r = 1.842,
    cx = 0.474,
    cz = -0.927;
  solid(0, -0.166, -2.31, w, 4.423, 6.63, 'brick');
  solid(0.471, 0, 0.134, 2.84, 1.064, 2.62);
  k.grade(2, () => {
    box(0, 2.87, -2.948, w, 7.199, 3.677, russet);
    box(0, 4.934, -0.526, w, 4.013, 1.187, russet);
    box(0, 7.01, -2.338, w + 0.138, 0.184, 4.868, cream);
    box(0.456, 7.263, -3, 1.426, 0.471, 1.069, 0x777770);
    box(-1.122, 7.279, -1.112, 1.261, 0.478, 0.937, 0x555952);
  });
  box(0, -0.319, -0.221, w, 0.617, 1.754, 0x846550);
  box(-w * 0.5 + 0.722, 1.497, -0.57, 1.446, 3.018, 1.148, bottle);
  door(k, -w * 0.5 + 0.706, 0, bottle, 1.023, 0, true);
  box(w * 0.5 - 0.176, 1.467, -0.557, 0.352, 2.924, 1.114, bottle);
  const n = 7;
  for (const h of [0.253, 2.446]) arc(k, cx, h, cz, r, 0.573, 0.134, bottle);
  for (const h of [0.153, 0.547, 2.186, 2.642]) arc(k, cx, h, cz, r + 0.009, 0.056, 0.159, brass);
  for (let j = 0; j <= n; j++) {
    const a = ((j / n) * 2 - 1) * 1.18;
    box(cx + r * Math.sin(a), 1.359, cz + r * Math.cos(a), 0.061, 1.679, 0.072, brass, 0, a);
    if (j < n) {
      const t = a + 1.18 / n;
      at(cx + (r - 0.224) * Math.sin(t), 0, cz + (r - 0.224) * Math.cos(t), t, () => {
        shelf(k, 'books', 0, 0.587, 0.028, 0.497, j % 2 ? 2 : 1);
      });
    }
  }
  k.shade(0.54, 0.903, () => {
    box(0.484, 1.386, -1.097, 3.112, 2.611, 0.169, dark);
    shelf(k, 'books', 0.467, 0.414, -0.862, 2.958, 5);
    for (let i = 0; i < 3; i++) {
      const x = -0.431 + i * 0.948;
      pole(x, 2.233, -0.183, 0.01, 0.532, brass);
      ball(x, 1.993, -0.183, 0.134, 0.108, 0.134, lit(0xffc86a, 0.76));
    }
  });
  box(0, 2.921, -0.073, w, 0.595, 0.623, bottle);
  box(0, 3.232, 0.146, w + 0.124, 0.166, 0.353, cream);
  nameplate(k, 'SECOND HAND BOOKS', 0.124, 2.918, 0.252, 0.209);
  lamp(k, -w * 0.5 + 0.119, 2.398, 0.434);
  for (let i = 0; i < 2; i++)
    for (let j = -1; j <= 1; j++) {
      const x = j * w * 0.299,
        y = 4.217 + 1.606 * i;
      box(x, y, 0.071, 1.087, 1.264, 0.141, cream);
      box(x, y, 0.14, 0.99, 1.169, 0.073, j === 0 ? lit(0xeaa250, 0.239) : metal(0x335468));
      box(x, y, 0.186, 0.055, 1.191, 0.042, bottle);
      box(x, y + 0.108, 0.186, 0.967, 0.04, 0.043, bottle);
      box(x, y - 0.658, 0.194, 1.244, 0.116, 0.321, 0xffe7c1);
      if (j === 0) box(x, y - 0.267, 0.196, 0.465, 0.178, 0.041, ink);
    }
  for (const s of pair) {
    box(w * 0.472 * s, 5.029, 0.114, 0.231, 3.632, 0.237, cream);
    box(w * 0.481 * s, 6.733, 0.178, 0.349, 0.207, 0.386, cream);
  }
  for (let i = 0; i < 8; i++) box(-0.39 + 0.19 * i, 7.488, -3, 0.038, 0.076, 1.101, iron);
  // A loading entrance on the return side.
  at(0, 0, -4.802, PI, () => {
    door(k, -0.41, 0.129, bottle, 1.213);
    lamp(k, 0.545, 1.94, 0.494);
    cart(k, 0.47, 0, 1.017, 0.3);
  });
}

function returns(k, w) {
  const { box, solid, at, beam } = k;
  solid(0, -0.063, -2.489, w, 4.928, 3.743);
  box(0, -0.448, -2.388, w, 0.891, 5.089, 0x96786a);
  box(0, 1.843, -4.614, w, 3.744, 0.174, ink);
  box(0, 3.345, -2.182, w, 0.127, 5.284, 0x495566);
  for (const s of pair) {
    box(s * (w * 0.5 - 0.094), 1.618, -2.292, 0.171, 3.201, 4.741, russet);
    box(s * (w * 0.5 - 0.108), 1.67, 0.162, 0.253, 3.199, 0.331, cream);
    at(s * (w * 0.5 - 0.234), 0, -2.22, (-s * PI) / 2, () => {
      shelf(k, 'cartons', 0, 0.219, 0.151, 3.984, 5);
    });
    beam([s * (w * 0.5 - 0.162), 2.446, 0.224], [s * (w * 0.5 - 0.952), 3.181, 0.224], 0.141, ink);
    k.pole(s * 0.877, 2.849, -1.117, 0.019, 0.914, iron);
    box(s * 0.877, 2.432, -1.117, 0.841, 0.104, 0.217, lit(0xffbe76, 0.544));
  }
  shelf(k, 'books', 0, 0.391, -4.376, w - 0.53, 6);
  box(-0.675, 1, -2.217, 1.925, 0.172, 0.694, pine);
  for (const s of pair) box(-0.675 + s * 0.851, 0.474, -2.217, 0.094, 0.962, 0.604, dark);
  bookPile(k, -1.151, 1.101, -2.174, 4);
  parcel(k, -0.514, 1.104, -2.192);
  person(k, -0.19, 0, -2.883, -0.41, {
    role: 'bookseller',
    shirt: green,
    nod: (f) => -0.264 + 0.41 * Math.sin(f.time * 1.514),
    gesture: (f) => 1.46 + 0.419 * Math.cos(f.time * 1.193),
    carry(j) {
      j.box(0, -0.556, 0.211, 0.147, 0.286, 0.053, red);
      j.box(0.052, -0.62, 0.234, 0.081, 0.033, 0.021, paper);
    },
  });
  cart(k, 0.566, 0, -0.742, -0.414);
  box(0, 3.434, 0.367, w + 0.084, 0.524, 0.267, ink);
  nameplate(k, 'RETURNS', 0, 3.409, 0.514, 0.194);
  for (let j = -1; j <= 1; j++) {
    k.ridge(j * w * 0.315, 3.609, -2.117, w * 0.342, 0.791, 4.819, 0x6f8783);
    for (const s of pair)
      box(j * w * 0.315 + s * w * 0.083, 4.051, -2.132, w * 0.259, 0.077, 4.873, s > 0 ? ink : metal(0x95bec4), 0, 0, -s * 0.71);
  }
}

function loadingLane(k, w) {
  const { box } = k;
  box(0, -0.175, -4.139, w, 0.334, 8.672, 0x907667);
  for (const s of pair) {
    box(s * (w * 0.5 - 0.125), 1.671, -1.867, 0.251, 3.454, 4.154, 0x864b3f);
    box(s * (w * 0.5 - 0.188), 2.818, 0.221, 0.472, 0.211, 0.311, cream);
    k.solid(s * (w * 0.5 - 0.125), -0.12, -1.813, 0.251, 4.232, 3.47, 'brick');
  }
  arch(k, 0, 1.721, 0, w * 0.5 - 0.336, 0.259, cream, 0.592);
  box(0, 3.423, -1.923, w + 0.176, 0.206, 4.298, russet);
  box(0, 3.543, 0.174, w + 0.286, 0.123, 0.304, cream);
  box(0, 1.281, -6.198, w - 0.086, 2.787, 1.075, russet);
  box(0, 2.717, -6.108, w + 0.112, 0.172, 1.472, ink);
  k.solid(0, -0.124, -6.194, w - 0.086, 1.075, 2.867, 'brick');
  for (const s of pair) {
    box(-0.177 + s * 0.498, 1.063, -5.619, 0.979, 2.12, 0.11, bottle);
    box(-0.177 + s * 0.498, 1.596, -5.527, 0.824, 0.787, 0.049, lit(0xf7b674, 0.46));
    box(-0.177 + s * 0.498, 1.598, -5.492, 0.051, 0.817, 0.046, pine);
    box(-0.177 + s * 0.498, 1.607, -5.49, 0.867, 0.053, 0.052, pine);
    k.pole(-0.177 + s * 0.119, 0.988, -5.498, 0.042, 0.125, brass);
    box(s * (w * 0.5 - 0.324), 1.109, -4.922, 0.074, 2.191, 0.083, bottle);
  }
  awning(k, -0.184, -5.617, w - 0.683, red, 2.241);
  bicycle(k, -0.31, 0, -3.616, 0x497a6f, true);
  for (let i = 0; i < 4; i++) parcel(k, w * 0.29, i * 0.294, -1.163, 0.412, 0.281, 0.374);
  lamp(k, 1.162, 1.867, -5.126, true);
}

export function city(ctx) {
  // The stockroom and the corner turn out of sight at different times.
  // Keep the small props in their own half of the block on phones.
  const sections = ctx.phone
    ? [
        [3206, 3226],
        [3226, 3244],
      ]
    : [[3206, 3244]];
  // A continuous pavement makes the bounding box span the whole bend.
  // Keep it out of both shop groups so shelves and fittings can disappear
  // independently once the camera has passed their end of the street.
  if (ctx.phone) {
    block(ctx, 'Paving around the bookshop', (k) => {
      const street = lane(k, ctx);
      street.walks(3206, 3244, 0xb69983, 1.673);
      street.pave(3214, 3231, 1, 2.977, 0x9c8374, 6.827);
    });
  }
  for (const [first, last] of sections)
    block(ctx, 'The bookshop and returns yard', (k) => {
      const street = lane(k, ctx);
      const here =
        (draw) =>
        (s, ...rest) => {
          if (s >= first && s < last) draw(s, ...rest);
        };
      const plot = here(street.plot),
        lot = here(street.parcel),
        light = here(street.light);
      if (!ctx.phone) {
        street.walks(3206, 3244, 0xb69983, 1.673);
        street.pave(3214, 3231, 1, 2.977, 0x9c8374, 6.827);
      }
      merchants(k, ctx, lot, first);
      const shops = [
        [3209.66, 4.66, 'papers', 'PRESS', 0x9d473d],
        [3214.31, 4.53, 'cartons', 'POST', 0xd4b591],
        [3235.36, 4.488, 'books', 'BINDERY', 0x904738],
        [3239.96, 4.527, 'jars', 'COFFEE', 0xd79771],
      ];
      for (const [i, [s, width, trade, label, paint]] of shops.entries()) {
        if (i === 0) plot(s, 1, width, (w) => shopEnd(k, w, 'press'));
        plot(s, 1, width, (w) =>
          address(k, w, {
            corner: i === 0 || i === 2 || i === 3,
            paint,
            style: i + 1,
            label,
            trade,
            accent: i % 2 ? bottle : ink,
            type: 'flat',
            height: i === 0 ? 7.79 : 5.376,
            trim: cream,
            room: 'office',
            striped: i === 3,
          }),
        );
      }
      plot(3219.677, 1, 5.702, (w) => returns(k, w));
      plot(3224.425, 1, 3.72, (w) => loadingLane(k, w));
      plot(3229.617, 1, 6.502, (w) => corner(k, w), 2.041);
      lot(3242.926, 1, 2.74, () => {
        tree(k, 0, 0, 0, 0.793);
        bench(k, 0.044, 0, 0.721);
      });
      for (const [i, s] of [3208.993, 3213.492, 3218.047, 3223.112, 3228.731, 3234.225, 3239.462].entries()) {
        const paint = [0x876d62, 0xbc6041, 0x93504b, 0x806250][i % 4];
        if (i === 0) plot(s, -1, 4.382, (w) => shopEnd(k, w, 'bank'));
        if (i === 5) plot(s, -1, 5.13, (w) => ledger(k, w));
        if (i === 2) {
          plot(s, -1, 5.017, (w) => openStore(k, w, ctx.calm));
          continue;
        }
        if (i === 3 || i === 4) {
          lot(s, -1, 2.112, () => {
            tree(k, 0.011, 0, -3.672, 0.922, i === 3 ? 0x928a33 : 0x689559);
            fence(k, 0, 0, 0, 4.481);
            bed(k, -1, 0, 0.546, 1.523);
            if (i === 4) bench(k, 0.962, 0, 0.686);
          });
        } else
          plot(s, -1, i < 2 ? 4.382 : 5.13, (w) =>
            address(k, w, {
              corner: i === 0 || i === 6,
              type: 'flat',
              paint,
              room: 'office',
              height: i % 3 ? 7.526 : 5.115,
              style: 8 + i,
              accent: ink,
              trade: i === 1 ? 'electrics' : i === 6 ? 'bottles' : '',
              label: i === 1 ? 'OPTICS' : i === 6 ? 'CAFE' : '',
              striped: i === 6,
            }),
          );
      }
      for (const [s, side] of [
        [3213, 1],
        [3216, -1],
        [3223, 1],
        [3230, -1],
        [3237, 1],
        [3241, -1],
      ])
        light(s, side, 3.454);
    });
}
