// Open stretches of the drive have a local craft of their own. Flaking
// paint, the backs of buildings, mooring rings and the machinery up on a
// roof should reward looking around, particularly on the journey back.
import { choose, glow, mix, move, seeds, sides, tau, workshop } from './studio.js';

const mortar = 0xc5ad94,
  slate = 0x524961,
  iron = 0x465465,
  aged = 0x7c4633,
  ivory = 0xeee0bf,
  red = 0xba493b;
const { sin, cos } = Math;

function site(point) {
  const { x, y, z, yaw } = point,
    c = cos(yaw),
    s = sin(yaw);
  return (u, v, w) => [x + c * u - s * w, y + v, z - s * u - c * w];
}

// Timber is joined at each post, independent of the slope or the curvature.
// Low stretches switch between split-rail, dry stone, and painted guideposts.
function boundary(ctx, a, b, offset, style) {
  const m = workshop(),
    r = seeds(a);
  const rail = style === 'ranch',
    rock = style === 'dry',
    wire = style === 'cable';
  const spacing = rail ? 3.73 : wire ? 3.11 : rock ? 1.63 : 6.1;
  const extent = rail ? 1.29 : rock ? 0.74 : 1.01;
  let previous = null;
  for (let s = a; s <= b; s += spacing) {
    const { x, z, y, yaw } = ctx.land(s, offset);
    if (y < 0.07 || !ctx.clear(x, z, 0.37)) {
      previous = null;
      continue;
    }
    const p = [x, y, z],
      top = move(p, 0, extent + 0.06, 0);
    if (rock) {
      if (previous) {
        const block = (a, b, h) => [move(a, 0, h, 0), move(b, 0, h, 0), move(b, 0.075, h + 0.34, 0.012), move(a, 0.074, h + 0.34, 0.01)];
        for (let j = 0; j < 3; j++) {
          const d = 0.18 + 0.035 * r(),
            h = j * 0.276 - 0.168;
          const u = d * cos(yaw),
            v = -d * sin(yaw);
          m.skin(
            sides.map((e) => block(move(previous, e * u, 0, e * v), move(p, e * u, 0, e * v), h)),
            choose(r, [0x876962, 0x8d6761, 0x988476, 0x797480, 0xae9983]),
            true,
          );
        }
      }
    } else {
      m.box(move(p, 0, 0.364, 0), [0.153, 1.34, 0.153], wire ? iron : rail ? aged : red, yaw);
      if (rail)
        m.profile(
          top,
          [
            [-0.38, 0.137],
            [-0.01, 0.137],
            [0.063, 0.021],
          ],
          ivory,
          4,
        );
      else if (wire) m.box(move(p, 0, 0.964, 0), [0.18, 0.144, 0.18], ivory, yaw);
      else {
        m.box(move(p, 0, 0.872, 0), [0.16, 0.19, 0.16], ivory, yaw);
        m.box(move(p, 0, 0.691, 0), [0.167, 0.093, 0.16], glow(0xf4ab31, 0.23), yaw);
      }
      if (previous && (rail || wire))
        for (const d of rail ? [0.46, 0.852] : [0.558, 0.892]) {
          const tint = rail ? (r() < 0.17 ? 0xaa795b : 0xd7b585) : 0x746359;
          m.rod(move(previous, 0, d, 0), move(p, 0, d, 0), rail ? 0.096 : 0.028, tint, 4);
        }
    }
    previous = p;
  }
  ctx.display(rail ? 'Split rails' : rock ? 'Stacked stone' : wire ? 'The cliff path' : 'Painted stakes', m, rail ? 103 : 70, rail || rock);
}

// A jib crane over a timber dock at the end of the ferry basin.
// The hook is suspended above crates on a lower landing.
function freight(ctx) {
  const b = workshop(),
    f = workshop(),
    r = seeds(234);
  const origin = { x: -146, y: 2.98, z: -196.1, yaw: 0.058 };
  const p = site(origin),
    step = (x, y, z, w, h, d, c) => b.box(p(x, y, z), [w, h, d], c, origin.yaw);
  const paint = 0xd88e3b;
  for (let i = 0; i <= 22; i++) step((i - 11) * 0.43, 0, 0.1, 0.424, 0.186, 4.65, choose(r, [0x996447, 0xa47553, 0xb4764f]));
  for (const e of sides)
    for (const x of [-4.61, -2.32, 0, 2.32, 4.61]) {
      const at = p(x, 0, 2.11 * e);
      b.rod(move(at, 0, -4, 0), move(at, 0, 0.56, 0), 0.186, aged, 7, 0.169, true);
      b.profile(
        move(at, 0, 0.421, 0),
        [
          [0, 0.195],
          [0.15, 0.192],
          [0.21, 0.165],
        ],
        slate,
      );
    }
  for (const x of [-1.48, -0.326, 0.87, 2.34, 3.48]) {
    const y = 0.57,
      z = r() - 0.8;
    step(x, y, z, 0.935, 0.937, 0.9, 0xb68855);
    for (const u of [-0.376, 0.376]) {
      step(x + u, y, z, 0.07, 1.01, 0.963, 0x6f4e40);
      step(x, y + u, z, 0.974, 0.065, 0.96, 0xd7a15d);
    }
    b.rod(p(x - 0.4, y - 0.42, z - 0.474), p(x + 0.4, y + 0.42, z - 0.474), 0.053, aged, 4);
    step(x, y, z - 0.479, 0.324, 0.229, 0.015, ivory);
  }
  const k = (x, y, z) => p(x - 3.15, y, z);
  b.profile(
    k(0, 0.05, 0),
    [
      [0, 1],
      [0.27, 1],
      [0.35, 0.864],
      [1.06, 0.48],
      [1.21, 0.734],
      [1.34, 0.718],
    ],
    (i) => [iron, slate, paint, iron, paint, aged][i],
    12,
  );
  const foot = k(0, 1.4, 0),
    tip = k(3.8, 6.97, 1.06),
    crown = k(-0.91, 6.11, -1);
  const link = (p, d) => move(p, 0.193 * d, 0, d);
  for (const s of sides) {
    const a = link(foot, 0.453 * s),
      d = link(tip, 0.184 * s),
      c = link(crown, 0.238 * s);
    b.rod(a, d, 0.121, paint, 4, 0.084);
    b.rod(a, c, 0.098, paint, 4, 0.061);
    b.rod(c, d, 0.031, iron, 4);
    for (let j = 0; j < 8; j++) b.rod(mix(a, d, j / 8), mix(link(foot, -0.453 * s), link(tip, -0.184 * s), (j + 1) / 8), 0.043, red, 3);
  }
  b.box(k(0.2, 2.78, -0.81), [1.53, 1.92, 1.32], paint, origin.yaw);
  b.box(k(0.2, 3.098, -0.81), [1.57, 0.765, 1.36], 0x356270, origin.yaw);
  b.box(k(0.2, 3.78, -0.81), [1.72, 0.18, 1.57], iron, origin.yaw);
  b.rod(tip, move(tip, 0, -4.294, 0), 0.027, iron, 4);
  b.rod(link(tip, -0.27), link(tip, 0.27), 0.215, red, 9, 0.215, true);
  b.profile(
    move(tip, 0, -4.596, 0),
    [
      [0, 0.13],
      [0.36, 0.174],
    ],
    paint,
    6,
  );
  for (let j = 0; j < 9; j++) {
    const v = (u) => move(tip, 0.161 * cos(u), -4.731 + 0.161 * sin(u), 0);
    f.rod(v(j * 0.54 + 1.5), v(j * 0.54 + 2.04), 0.047, iron, 5);
  }
  ctx.display('Hand winch and dockside crane', b, 148);
  ctx.display('Hook over the cargo', f, 37, false);
}

// A round water tank, visibly made from staves, held by iron hoops.
function tank(ctx) {
  const base = ctx.land(2162, -14),
    p = site(base),
    b = workshop(),
    f = workshop();
  const ring = (i, h, r) => p(r * cos(i), h, r * sin(i));
  const support = (i, h) => ring((tau * i) / 6, h, 1.78 - h * 0.069);
  for (let i = 0; i < 6; i++) {
    const foot = support(i, 0);
    foot[1] = ctx.height(foot[0], foot[2]) - 0.2;
    b.profile(
      foot,
      [
        [-0.23, 0.39],
        [0.55, 0.318],
      ],
      mortar,
      6,
    );
    b.rod(foot, support(i, 7.9), 0.176, aged, 4, 0.135, true);
    for (let j = 0; j < 2; j++) {
      const y = j * 3.74 + 0.32;
      b.rod(support(i, y), support(i + 1, y + 3.74), 0.075, iron, 4);
      b.rod(support(i + 1, y), support(i, y + 3.74), 0.075, iron, 4);
      b.rod(support(i, y + 3.74), support(i + 1, y + 3.74), 0.124, aged, 4);
    }
  }
  b.profile(
    p(0, 0, 0),
    [
      [7.63, 2.43],
      [7.92, 2.43],
      [8.01, 2.163],
      [11.53, 2.085],
      [11.59, 2.46],
      [11.77, 2.47],
      [13.06, 0.222],
      [13.17, 0.29],
      [13.3, 0.246],
    ],
    (i, j) => (i === 2 ? [0xad593c, 0x96583c, 0xb4674a, 0x965f45][j % 4] : i === 5 ? 0x588183 : i === 4 ? ivory : iron),
    26,
  );
  for (const h of [8.18, 9.15, 10.1, 11.25]) {
    const w = 2.194 - 0.023 * (h - 8);
    b.profile(
      p(0, h, 0),
      [
        [0, w],
        [0.113, w],
      ],
      h === 10.1 ? ivory : iron,
      26,
    );
  }
  for (let i = 0; i < 25; i++) f.rod(p(-0.287, i * 0.304, 1.854), p(0.287, i * 0.304, 1.854), 0.026, slate, 4);
  for (const u of [-0.29, 0.29]) b.rod(p(u, -0.39, 1.854), p(u, 7.97, 1.854), 0.049, iron, 4);
  b.rod(p(0.23, 8.12, -0.5), p(0.23, -0.68, -0.5), 0.134, 0x566e74, 7);
  ctx.display('Stave tank above the pasture', b, 196);
  ctx.display('The ladder', f, 45, false);
}

// At road level the ridge is a farm, from the high road it is marked by
// concentric bands of warm harvest colour. Set each bale against its own slope.
function bales(ctx) {
  const b = workshop(),
    r = seeds(71);
  for (const [s, d] of [
    [2122, -18],
    [2128, -15],
    [2130, -11],
    [2140, -20],
    [2173, -11],
    [2176, -11],
    [2179, -14],
    [2469, -15],
    [2472, -13],
    [2482, -14],
  ]) {
    const origin = ctx.land(s, d);
    if (!ctx.clear(origin.x, origin.z, 2)) continue;
    origin.yaw += r() * 0.698;
    const p = site(origin);
    b.rod(p(-0.78, 0.71, 0), p(0.78, 0.71, 0), 0.892, 0xd19748, 14, 0.892, true);
    for (const e of sides) {
      b.rod(p(e * 0.515, 0.71, 0), p(e * 0.546, 0.71, 0), 0.91, 0xffdfa1, 14);
      for (const j of [0, 1, 2])
        b.rod(
          p(e * (0.786 + j * 0.007), 0.71, 0),
          p(e * (0.797 + j * 0.007), 0.71, 0),
          0.754 - 0.237 * j,
          j === 1 ? 0xc07c3c : 0xe9ae50,
          14,
          0.754 - 0.237 * j,
          true,
        );
    }
  }
  ctx.display('Hay drying behind the pasture fence', b, 106);
}

// Copper loops and glazed insulators on the poles between the valley and
// the city. The wire hangs as a parabola along each short span.
function wire(ctx, a, z, e) {
  const b = workshop(),
    f = workshop();
  let prev;
  for (let s = a; s <= z; s += 16.2) {
    const base = ctx.land(s, e * 5.28);
    if (!ctx.clear(base.x, base.z, 1.12) || base.y < 0.1) {
      prev = null;
      continue;
    }
    const p = site(base);
    b.rod(p(0, -0.86, 0), p(0, 7.01, 0), 0.186, 0x75513e, 6, 0.103, true);
    b.box(p(0, 6.44, 0), [2.29, 0.155, 0.17], aged, base.yaw);
    for (const u of [-0.844, 0, 0.844]) {
      const head = p(u, 6.872, 0);
      b.rod(p(u, 6.42, 0), head, 0.038, iron, 4);
      f.profile(
        p(u, 6.59, 0),
        [
          [0, 0.112],
          [0.036, 0.114],
          [0.074, 0.07],
          [0.144, 0.112],
          [0.211, 0.112],
          [0.25, 0.05],
        ],
        0x8db4bb,
        6,
      );
      if (prev) {
        const sag = (t) => move(mix(prev(u, 6.872, 0), head, t), 0, -3.1 * t * (1 - t), 0);
        for (let i = 0; i < 7; i++) b.rod(sag(i / 7), sag((i + 1) / 7), 0.018, slate, 3);
      }
    }
    for (const side of sides) b.rod(p(0, 5.613, 0), p(side * 0.744, 6.397, 0), 0.034, iron, 4);
    if ((s - a) % 32.4 < 1) {
      b.profile(
        p(-0.385, 4.123, 0),
        [
          [0, 0.274],
          [1.047, 0.274],
          [1.133, 0.31],
          [1.23, 0.246],
        ],
        0x657789,
        8,
      );
      f.rod(p(-0.385, 5.312, 0), p(-0.843, 6.39, 0), 0.028, iron, 4);
    }
    prev = p;
  }
  ctx.display('Power across the valley', b, 114);
  ctx.display('Glazed porcelain insulators', f, 33, false);
}

// The lantern appears between the mullions as the driver rounds the point.
function beacon(ctx) {
  const { x, y, z } = ctx.land(3539, 8.8),
    b = workshop(),
    f = workshop(),
    foot = [x, y, z];
  b.profile(
    foot,
    [
      [-6, 2.74],
      [1, 2.246],
      [1.331, 2.324],
      [1.634, 2.294],
      [4.3, 1.893],
      [6.722, 1.671],
      [9.66, 1.417],
      [9.93, 1.984],
      [10.23, 1.984],
      [10.42, 1.221],
      [12.409, 1.221],
      [12.531, 1.61],
      [12.819, 1.61],
      [13.927, 0.122],
      [14.228, 0.071],
    ],
    (i) => [0x84716a, 0xbda88a, slate, ivory, red, ivory, red, slate, ivory, glow(0xffb660, 0.31), slate, red, red, slate, slate][i],
    14,
  );
  const p = (a, r, h) => [x + r * cos(a), y + h, z + r * sin(a)];
  for (let j = 0; j < 14; j++) {
    const u = (tau * j) / 14,
      v = (tau * (j + 1)) / 14;
    b.rod(p(u, 1.91, 10.19), p(u, 1.91, 11.1), 0.043, iron, 4);
    b.rod(p(u, 1.92, 11.1), p(v, 1.92, 11.1), 0.043, iron, 4);
    f.rod(p(u, 1.223, 10.421), p(u, 1.223, 12.53), 0.04, iron, 4);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.17,
      h = 1.724 + 1.632 * i;
    b.box(p(a, 2.125 - 0.085 * h, h), [0.589, 1.124, 0.261], iron, -a - 1.571);
    f.box(p(a, 2.268 - 0.085 * h, h), [0.391, 0.88, 0.079], 0x597b8a, -a - 1.571);
  }
  b.rod(p(0, 0, 14), p(0, 0, 15.83), 0.066, iron, 5);
  ctx.display('Harbour light at the western headland', b, 243);
  ctx.display('Lantern room', f, 61, false);
}

export function landmarks(ctx) {
  freight(ctx);
  tank(ctx);
  bales(ctx);
  beacon(ctx);
  for (const group of [
    [338, 430, 4.31, 'dry'],
    [658, 708, -4.22, 'dry'],
    [866, 923, 4.14, 'dry'],
    [957, 1030, -3.755, 'posts'],
    [956, 1034, 3.84, 'posts'],
    [1344, 1403, 4.12, 'posts'],
    [1566, 1653, 4.1, 'cable'],
    [1691, 1754, -4.38, 'dry'],
    [2001, 2093, -4.13, 'dry'],
    [2112, 2195, -4.17, 'ranch'],
    [2154, 2238, 4.29, 'ranch'],
    [2428, 2486, -4.295, 'ranch'],
    [2877, 2944, -4.135, 'cable'],
    [3082, 3129, -4.23, 'dry'],
    [3361, 3441, 4.127, 'dry'],
    [3469, 3513, 4.236, 'cable'],
    [3557, 3689, 4.27, 'cable'],
  ])
    boundary(ctx, ...group);
  wire(ctx, 2498, 2572, 1);
  wire(ctx, 2894, 2974, -1);
}
