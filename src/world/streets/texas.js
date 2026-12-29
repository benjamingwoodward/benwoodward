import { pediment } from './fronts.js';
import { hedge, verge, vine } from './edges.js';
// Three porches, three answers. The screen on the first bangs gently shut.
// Chalk and a rubber ball on the second. On the third, somebody has time.
import { PI, pair, block, smooth, vary, metal, siding, blockwork, stone } from './kit.js';
import { paper, wood, dark, blue, red, green, gold, brass, iron, chair, flowers } from './goods.js';
import { address } from './houses.js';
import { person } from './people.js';
import { lane, tree } from './lane.js';

function pasture(k, w) {
  for (const s of pair) k.box(0, 0.58 + s * 0.201, 0, w, 0.133, 0.087, 0x936244);
  for (let i = -1; i <= 1; i++) k.box(i * w * 0.484, 0.452, 0, 0.162, 1.16, 0.181, 0x704936, 0, 0, (k.random() - 0.5) * 0.102);
}

function post(k, x, y, z, c) {
  k.at(x, y, z, 0, () => {
    k.box(0, 0.542, 0, 0.131, 1.249, 0.117, dark);
    k.box(0, 1.076, 0.166, 0.122, 0.129, 0.693, wood);
    k.beam([0, 0.744, 0], [0, 1.068, 0.403], 0.079, wood);
    k.box(0, 1.242, 0.173, 0.311, 0.245, 0.568, c);
    k.pole(0, 1.352, 0.173, 0.157, 0.566, c, PI / 2);
    k.pole(0, 1.351, 0.464, 0.143, 0.024, iron, PI / 2);
    k.box(0, 1.229, 0.464, 0.279, 0.188, 0.023, iron);
    k.box(0, 1.422, 0.489, 0.092, 0.027, 0.05, brass);
    k.box(0.176, 1.432, 0.201, 0.036, 0.364, 0.025, red);
    k.box(0.177, 1.571, 0.284, 0.032, 0.087, 0.132, red);
  });
}

function oak(k, size) {
  const { beam, ball, random: r, grade } = k;
  const trunk = 0x5a4635;
  grade(2, () => {
    k.pole(0, 1.098 * size, 0, 0.208 * size, 2.649 * size, trunk, 0, 0, 0.04);
    for (let j = 0; j < 5; j++) {
      const a = (j * 0.4 + r() * 0.083) * PI,
        c = Math.cos(a) * size,
        d = Math.sin(a) * size,
        h = size * (2.68 + r() * 0.771);
      const branch = [c * 0.68, 1.959 * size, d * 0.68];
      beam([0, 1.32 * size, 0], branch, 0.211 * size, trunk);
      beam(branch, [c * 2.239, h, d * 2.239], 0.123 * size, trunk);
      for (let i = 0; i < 4; i++) {
        const n = i === 3 ? 0.574 : 1.972 + r() * 0.82;
        ball(
          c * n + r() * 0.734,
          h + r() * 0.743,
          d * n,
          1.426 * size,
          0.871 * size,
          1.29 * size,
          vary(0x698039, 0.77 + 0.45 * r()),
          r(),
          r(),
          r(),
        );
      }
    }
    ball(0, 4.413 * size, 0, 2.016 * size, 1.138 * size, 2 * size, 0x81953f);
  });
  for (let i = 0; i < 5; i++) {
    const x = Math.cos(PI * 0.4 * i) * 0.559,
      z = Math.sin(PI * 0.4 * i) * 0.536;
    k.beam([x, 0.038, z], [0, 0.57, 0], 0.139 * size, trunk);
  }
  for (let i = 0; i < 23; i++) {
    const a = PI * 2 * r(),
      x = Math.cos(a) * 2.684 * size,
      z = Math.sin(a) * 2.684 * size;
    ball(x, (3.05 + 0.59 * r()) * size, z, 0.531, 0.691, 0.619, vary(0x84943d, 0.76 + 0.33 * r()));
  }
}

function rocker(k, x, y, z, yaw, c, occupied) {
  k.hinge(
    x,
    y,
    z,
    yaw,
    (o, t) => {
      o.rotation.x = 0.074 * Math.cos(t.time * (occupied ? 1.71 : 1.14));
    },
    () => {
      chair(k, 0, 0.076, 0, 0, c);
      for (const s of pair) {
        const dx = s * 0.191;
        k.line(
          [
            [dx, 0.156, -0.438],
            [dx, 0.066, -0.177],
            [dx, 0.053, 0.125],
            [dx, 0.156, 0.429],
          ],
          0.029,
          c,
        );
        k.box(dx, 0.687, 0.034, 0.061, 0.052, 0.472, c);
        k.pole(dx, 0.563, 0.192, 0.027, 0.271, c);
      }
      if (occupied)
        person(k, 0, 0.047, 0, 0, {
          role: 'rancher',
          seated: true,
          shirt: green,
          coat: 0xaf713e,
          hat: paper,
          nod: (t) => 0.329 * Math.sin(0.76 * t.time),
          gesture: (t) => 1.038 + 0.73 * Math.cos(2 * t.time),
        });
    },
  );
}

function porch(k, w, i, s) {
  const { box, pole, ball, beam, hinge } = k;
  const color = [0xe2c296, 0x899c86, 0xc46e4d][i],
    trim = [green, red, blue][i],
    deck = 0xc38e67;
  const width = w - 0.013;
  homestead(k, w, i);
  k.at(0, 0.284, 0, 0, () =>
    address(k, w, { corner: true, type: 'ranch', height: 2.682, style: i + 1, paint: color, trim: paper, accent: trim }),
  );
  box(0, -0.197, 0.962, width, 0.786, 1.961, dark);
  k.solid(0, -0.215, 1.036, width, 1.922, 0.419);
  for (let j = 0; j < 13; j++) box(0, 0.241, 0.077 + j * 0.156, width, 0.086, 0.153, vary(deck, 1.029 - 0.119 * k.random()));
  for (let j = 0; j < 3; j++) box(0, 0.031 + j * 0.064, 2.389 - j * 0.174, 1.772, 0.13 + j * 0.044, 0.238, deck);
  box(0, 2.841, 1.083, w + 0.273, 0.114, 2.417, i === 1 ? green : metal(0x6a5a50), 0.168);
  box(0, 2.648, 2.253, w + 0.299, 0.134, 0.124, paper);
  for (const a of pair) {
    const x = a * (w * 0.5 - 0.243);
    box(x, 1.469, 1.834, 0.147, 2.38, 0.145, paper);
    box(x, 0.538, 1.834, 0.239, 0.728, 0.226, trim);
    for (let j = 0; j < 2; j++) box(x, 0.868 + j * 0.093, 1.834, 0.276, 0.061, 0.278, paper);
    beam([x, 2.074, 1.834], [x - a * 0.593, 2.624, 1.834], 0.117, paper);
    box(x, 0.764, 0.931, 0.076, 0.158, 1.864, paper);
    for (let j = 0; j < 10; j++) box(x, 0.508, 0.11 + j * 0.176, 0.063, 0.481, 0.057, trim);
    flowers(k, x - a * 0.188, 0.308, 1.642, 0.517, i === 2 ? gold : red);
    if (i !== 1) {
      pole(x - a * 0.542, 2.392, 1.816, 0.013, 0.476, iron);
      pole(x - a * 0.542, 2.114, 1.816, 0.153, 0.192, 0xb45334);
      for (let j = 0; j < 6; j++) {
        let q = (j * PI) / 3;
        ball(x - a * 0.542 + 0.14 * Math.cos(q), 2.174, 1.816 + 0.139 * Math.sin(q), 0.147, 0.092, 0.136, j % 2 ? 0x658344 : 0x74993d);
      }
    }
    for (const b of pair)
      for (let j = 0; j < 6; j++) {
        const u = x * 0.69 + b * 0.621;
        box(u, 1.119 + j * 0.197, 0.094, 0.231, 0.179, 0.075, trim, 0, 0, 0.018);
        box(u, 1.127 + j * 0.197, 0.141, 0.204, 0.083, 0.036, vary(trim, 1.25), 0.32);
      }
  }
  if (i === 0) {
    // A bowed latch on a screen. The breeze catches it a second time.
    hinge(
      -0.502,
      0.301,
      0.254,
      0,
      (o, t) => {
        const approaching = smooth(s - 11, s - 5, t.s) - smooth(s - 2, s + 1, t.s);
        const gust = 0.098 * Math.max(0, Math.sin(1.314 * t.time)) ** 3;
        o.rotation.y = -0.124 - 0.799 * approaching - gust;
      },
      () => {
        for (const v of [0.032, 0.871, 2.038]) box(0.481, v, 0, 0.968, 0.076, 0.056, trim);
        for (const x of [0.029, 0.931]) box(x, 1.043, 0, 0.071, 2.092, 0.052, trim);
        for (let n = 0; n < 12; n++) box(0.104 + n * 0.067, 1.03, 0, 0.006, 1.984, 0.018, iron);
        for (let n = 0; n < 17; n++) box(0.481, 0.127 + n * 0.111, 0, 0.843, 0.008, 0.016, iron);
        ball(0.866, 0.968, 0.053, 0.026, 0.044, 0.049, brass);
      },
    );
    rocker(k, -1.828, 0.282, 0.937, 0.357, trim, false);
    person(k, 1.112, 0.288, 0.679, -0.81, {
      role: 'porch',
      shirt: blue,
      nod: (t) => -0.351 * Math.sin(0.743 * t.time),
      gesture: (t) => 0.939 * Math.max(0, Math.cos(t.time * 1.57)),
    });
  } else if (i === 1) {
    const colors = [paper, 0xff9eac, 0xa6dbe5, gold];
    for (let j = 0; j < 4; j++) {
      const u = 0.684 + j * 0.438;
      for (const a of pair) box(u, 0.292, 1.36 + a * 0.174, 0.43, 0.009, 0.014, colors[j]);
      for (const a of pair) box(u + a * 0.208, 0.293, 1.36, 0.019, 0.014, 0.357, colors[j]);
      for (let n = 0; n <= j; n++) box(u + n * 0.044 - 0.03 * j, 0.296, 1.36, 0.015, 0.014, 0.143, colors[j], 0, 0.127);
      pole(-0.336 + j * 0.064, 0.311, 1.709, 0.026, 0.104, colors[j], 1.58, 0.66 * j);
    }
    ball(-1.434, 0.481, 1.412, 0.201, 0.197, 0.202, red);
    pole(-1.434, 0.481, 1.412, 0.201, 0.043, paper, 0, 0, 0.684);
    person(k, -0.857, 0.293, 1.46, 0.876, {
      role: 'grandson',
      height: 0.753,
      shirt: gold,
      gesture: (t) => 1.179 + 0.718 * Math.cos(3.71 * t.time),
      nod: (t) => 0.399 * Math.cos(t.time),
    });
    person(k, 1.749, 0.286, 0.571, -1.028, { role: 'parent', shirt: paper, coat: blue, gesture: (t) => 0.485 + 0.157 * Math.cos(t.time) });
  } else {
    rocker(k, -1.803, 0.285, 0.996, 0.421, paper, true);
    rocker(k, -0.754, 0.285, 0.941, -0.063, paper, false);
    pole(1.483, 0.591, 1.099, 0.044, 0.648, dark);
    pole(1.483, 0.893, 1.099, 0.376, 0.052, wood);
    pole(1.483, 1.001, 1.099, 0.059, 0.162, metal(0xa3c8c4));
    pole(1.483, 1.064, 1.099, 0.063, 0.021, 0xdda633);
    ball(1.537, 1.092, 1.101, 0.048, 0.046, 0.011, gold);
  }
}

export function texas(ctx) {
  block(ctx, 'Three porches', (k) => {
    const { plot, parcel, pave } = lane(k, ctx);
    salesperson(k, ctx);
    lines(k, ctx);
    parcel(2256.242, -1, 2.452, () => {
      tree(k, -0.665, -0.19, -1.823, 1.064, 0x989046);
      pasture(k, 5.671);
      verge(k, 0, -0.03, 0.163, 5.483, 0x888342, 0xe3b45b, 0.637);
    });
    for (let i = 0; i < 3; i++) {
      const s = 2263.57 + 11.413 * i;
      plot(s, -1, 7.569, (w) => porch(k, w, i, s), 3.751);
      pave(s - 2.464, s + 2.462, -1, 1.173, 0xc7aa83, 0.099);
      parcel(s + 2.131, -1, 1.088, () => post(k, 0, 0, -0.287, [green, blue, red][i]));
      parcel(s + 5.501, -1, 2.362, () => {
        tree(k, 0, -0.12, -2.611, 0.938, 0x7e8a47);
        pasture(k, 2.677);
      });
    }
    for (let j = 0; j < 8; j++)
      parcel(2260.46 + j * 4.564, 1, 1.489, () => {
        pasture(k, 4.124);
        verge(k, 0, 0.024, 0.172, 4.181, 0x90853f, 0xf0bb50, 0.431);
        if (j % 2 === 0) k.at(0, -0.13, -4.977, 0, () => oak(k, 0.957 + 0.151 * k.random()));
      });
  });
}

function salesperson(k, ctx) {
  // One person calls on all three families. He comes down the steps,
  // crosses the next lawn and waits at the screen with his clipboard.
  const call = (s) => smooth(2260.4, 2269.1, s) + smooth(2272.15, 2280.33, s);
  const walking = (s) => Math.abs(Math.sin(PI * call(s)));
  const step = (t) => Math.sin(PI * 18 * call(t.s)) * Math.min(1, 5 * walking(t.s));
  k.hinge(
    0,
    0,
    0,
    0,
    (o, t) => {
      const progress = call(t.s);
      const travel = Math.sin(PI * (progress % 1));
      const porch = Math.max(0, 1 - 4.37 * travel);
      const s = 2263.57 + progress * 11.413;
      // Clear the overhang of each postbox and follow the lawn down to
      // the paving. The porch deck sits three steps above the sidewalk.
      const out = (progress % 1) * 11.413;
      const detour = 1 - smooth(0.38, 1.278, Math.abs(out - 2.131));
      const depth = 1.336 + (1 - porch) * 1.712 + 0.419 * detour;
      const p = ctx.road.at(s, -ctx.road.width(s) * 0.5 - 3.751 + depth);
      const facing = p.yaw + PI / 2;
      const turn = Math.min(1, travel * 4.7);
      const lawn = smooth(2.469, 3.241, Math.min(out, 11.413 - out));
      const top = p.y + 0.092 + 0.296 * porch;
      const surface = ctx.floor.kind;
      const foot = lawn ? ctx.floor.height(p.x, p.z, p.y) : top;
      ctx.floor.kind = surface;
      o.position.set(p.x, top + (foot - top) * lawn, p.z);
      o.rotation.y =
        facing +
        PI -
        turn * (PI / 2) -
        0.461 * Math.sin(progress * PI * 2) -
        0.466 * porch * (1 - smooth(1, 2, progress)) +
        0.676 * porch * smooth(1, 2, progress);
    },
    () => {
      person(k, 0, 0, 0, 0, {
        role: 'sales',
        shirt: 0x45788b,
        hat: 0xf1ebcd,
        stride: step,
        lift: (t) => Math.cos(PI * 18 * call(t.s)) * Math.min(1, 5 * walking(t.s)),
        gesture: (t) => 0.92 + 0.234 * Math.sin(t.time * 2.485),
        nod: (t) => 0.291 * Math.sin(1.144 * t.time),
        carry(k) {
          k.box(0, -0.506, 0.179, 0.267, 0.391, 0.042, 0x864826, -0.25);
          k.box(0, -0.539, 0.216, 0.221, 0.291, 0.022, paper, -0.25);
          k.box(0, -0.424, 0.201, 0.094, 0.062, 0.021, iron, -0.25);
          for (let i = 0; i < 5; i++) k.box(-0.021, -0.497 - i * 0.032, 0.228 + 0.008 * i, 0.107 + i * 0.014, 0.008, 0.01, 0x4c4b44);
        },
      });
      k.box(-0.187, 0.939, -0.139, 0.147, 0.209, 0.101, 0x603e33);
      k.box(-0.17, 1.096, -0.154, 0.093, 0.226, 0.084, blue);
      k.pole(-0.16, 1.238, -0.146, 0.027, 0.079, red);
      k.box(0.013, 1.16, -0.163, 0.134, 0.088, 0.037, paper);
      k.box(0.013, 1.185, -0.188, 0.094, 0.021, 0.013, blue);
    },
  );
}

function homestead(k, w, i) {
  const { box, pole } = k;
  // A first house with an attic fan, a second with a pair of gables and
  // a narrower house at the end with a broad verandah.
  if (i === 0 || i === 1) {
    const paint = i === 0 ? 0xe3be80 : 0x749b8e;
    for (const a of i === 0 ? [0] : pair) {
      k.at(a * w * 0.272, 2.664, 2.195, 0, () => {
        const span = i === 0 ? 3.167 : 2.788;
        pediment(k, span, 0, paint, paper, 0.937);
        k.ridge(0, 0.006, -0.846, span, 0.933, 1.699, siding(paint));
        for (const s of pair)
          box(
            s * span * 0.25,
            0.489,
            -0.937,
            Math.hypot(span * 0.5, 0.943) + 0.135,
            0.114,
            2.079,
            i === 0 ? 0x655347 : green,
            0,
            0,
            -s * Math.atan2(0.941, span * 0.5),
          );
        if (!a) {
          pole(0, 0.404, 0.293, 0.304, 0.066, paper, PI / 2);
          pole(0, 0.403, 0.344, 0.254, 0.068, 0x4e5d60, PI / 2);
          for (let n = 0; n < 4; n++) box(0, 0.256 + n * 0.093, 0.387, 0.409, 0.029, 0.034, paper);
        } else {
          for (let n = 0; n < 4; n++) box(0, 0.22 + n * 0.108, 0.307, 0.611 - 0.063 * n, 0.069, 0.092, 0x475657);
        }
      });
    }
  } else {
    k.box(0, 2.467, 2.054, w - 0.429, 0.119, 0.136, paper);
    for (let j = 0; j < 17; j++) box((j - 8) * w * 0.053, 2.532, 2.049, 0.057, 0.243, 0.081, paper);
    const x = w * 0.312;
    box(x, 2.976, -2.27, 0.779, 3.744, 0.778, blockwork(0x894d40));
    box(x, 4.877, -2.27, 0.879, 0.151, 0.866, stone(0xbd967c));
    pole(x, 5.069, -2.27, 0.226, 0.335, iron);
    pole(x, 5.249, -2.27, 0.278, 0.077, iron);
  }
  if (i === 0 || i === 2) {
    for (const side of pair) {
      const x = side * 0.983;
      k.box(x, 0.706, 1.945, 0.112, 0.837, 0.132, paper);
      k.ball(x, 1.146, 1.948, 0.083, 0.101, 0.088, paper);
      k.box(side * (w * 0.276 + 0.213), 0.966, 1.942, w * 0.5 - 1.189, 0.059, 0.083, paper);
      for (let j = 0; j < 11; j++) box(side * (1.171 + (j * (w * 0.5 - 1.622)) / 10), 0.613, 1.941, 0.046, 0.666, 0.042, paper);
    }
  }
  for (const side of pair) {
    const edge = side * (w * 0.246 + 0.463);
    hedge(k, edge, 0.021, 2.366, w * 0.5 - 1.417, 0.468, 0x89923d, i === 1 ? 0xffad59 : 0xe3994c);
    verge(k, edge, 0.048, 2.743, w * 0.5 - 1.289, 0x908941, 0xffcf61, 0.312);
  }
  if (i === 1) vine(k, w * 0.458, 0.404, 1.916, 2.218, -1, 0x677d33, 0xdb7963);
}

function lines(k, ctx) {
  const pylon = (s) => ctx.road.at(s, ctx.road.width(s) * 0.5 + 0.849);
  const stops = [2251.943, 2267.823, 2282.722, 2291.24];
  for (const s of stops) {
    const p = pylon(s);
    k.at(p.x, p.y, p.z, p.yaw, () => {
      k.pole(0, 2.796, 0, 0.113, 6.174, 0x664131);
      k.box(0, 5.523, 0, 1.882, 0.133, 0.129, 0x724232);
      for (const side of pair) {
        k.pole(side * 0.744, 5.692, 0, 0.069, 0.273, paper);
        k.pole(side * 0.744, 5.782, 0, 0.081, 0.056, 0x71968e);
        k.beam([side * 0.706, 5.508, 0], [0, 4.991, 0], 0.064, iron);
      }
      if (s === 2267.823) {
        k.pole(-0.266, 4.044, 0, 0.185, 0.562, 0x8b9196);
        k.box(-0.181, 4.351, 0, 0.433, 0.057, 0.331, iron);
        k.line(
          [
            [-0.221, 4.334, 0],
            [-0.53, 4.901, 0],
            [-0.749, 5.671, 0],
          ],
          0.027,
          iron,
        );
      }
    });
  }
  for (let j = 1; j < stops.length; j++)
    for (const side of pair) {
      const a = pylon(stops[j - 1]),
        b = pylon(stops[j]);
      let prev;
      for (let n = 0; n <= 9; n++) {
        const u = n / 9;
        const p = [
          a.x + (b.x - a.x) * u + side * 0.743 * Math.cos(a.yaw + (b.yaw - a.yaw) * u),
          a.y + (b.y - a.y) * u + 5.772 - 1.988 * u * (1 - u),
          a.z + (b.z - a.z) * u - side * 0.743 * Math.sin(a.yaw + (b.yaw - a.yaw) * u),
        ];
        if (prev) k.beam(prev, p, 0.024, 0x393443);
        prev = p;
      }
    }
}
