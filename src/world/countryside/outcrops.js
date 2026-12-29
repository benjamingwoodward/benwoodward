// The island has distinct families of rock. Long inclined joints tie a
// headland to the smaller stones in the surf. The edges of the exposed
// limestone carry ledges of moss, snow, and a little meltwater.
import { choose, mix, move, seeds, tau, workshop } from './studio.js';
import { mountains } from './mountain.js';
import { spray } from '../look/air/currents-haze.js';

const { sin, cos } = Math;
const slate = {
  foot: 0x4b4059,
  bed: [0x706578, 0x685666, 0x716376, 0x736874],
  vein: 0x998581,
  chip: [0xa28a7e, 0xb09987, 0x998787],
  cover: [0x85894d, 0x667f54, 0x96ad57],
};
const frost = {
  foot: 0x4b5272,
  bed: [0x6e7c9d, 0x7187a0, 0x686b89, 0x796b79],
  vein: 0x9eb5cd,
  chip: [0x9eb1cd, 0x96acc2, 0xd3e1ed],
  cover: [0xdfeff8, 0xe1ecfc, 0xc4d7f2],
};
const mesa = {
  foot: 0x824241,
  bed: [0xb36148, 0xce7751, 0xaa5945, 0xb56c5d],
  vein: 0xf0ab6a,
  chip: [0xda8d59, 0xcf7447, 0xf2b573],
  cover: [0xfcd589, 0xf0ba63, 0xe69f63],
};
const sea = {
  foot: 0x4a455d,
  bed: [0x6c6b7c, 0x806a74, 0x6e7480, 0x7e7471],
  vein: 0xc2bba6,
  chip: [0x99898b, 0xaea497, 0xb5b3b1],
  cover: [0xb49071, 0x908951, 0x8c9158],
};

function mason(ctx, station, palette, label) {
  const b = workshop(),
    f = workshop(),
    r = seeds(station + 178);
  // Sink each corner into the slope independently. The rim is irregular
  // in plan, and three thin courses run across each break in its face.
  function stone(pt, u, v, h, yaw = pt.yaw, cap = true) {
    const { x, y, z } = pt,
      top = y + h,
      radius = Math.max(u, v);
    const n = 7,
      tilt = radius * (0.105 + 0.133 * r()),
      offset = 0.41 - 0.82 * r();
    const corners = Array.from({ length: n }, (_, i) => {
      const a = (tau * (i + 0.28 * r())) / n,
        dx = u * cos(a) * (0.84 + 0.2 * r()),
        dz = v * sin(a) * (0.84 + 0.21 * r());
      const X = dx * cos(yaw) + dz * sin(yaw),
        Z = -dx * sin(yaw) + dz * cos(yaw);
      return [X, Z, Math.min(top - 0.46, ctx.height(x + X, z + Z) - 0.52), tilt * (cos(a) + r() * 0.58)];
    });
    function rim(level, scale, shift = 0) {
      return corners.map(([X, Z, base, k]) => [
        x + X * scale + shift * cos(yaw),
        base + (top - base + k) * level,
        z + Z * scale - shift * sin(yaw),
      ]);
    }
    const ledge = 0.47 + 0.308 * r(),
      bias = offset * radius;
    const rows = [
      rim(0, 1.16, -bias),
      rim(0.31, 1.048),
      rim(ledge, 0.997, bias * 0.21),
      rim(ledge + 0.024, 0.988, bias * 0.26),
      rim(0.911, 0.904, bias * 0.4),
      rim(0.973, 0.798, bias * 0.54),
      rim(1, 0.64, bias * 0.61),
    ];
    const tint = corners.map(() => choose(r, palette.bed));
    b.skin(rows, (i, j) =>
      i === 0
        ? palette.foot
        : i === 2
          ? palette.vein
          : i === 4
            ? choose(r, palette.chip)
            : i === 5 && cap
              ? choose(r, palette.cover)
              : tint[j],
    );
    const center = [x + bias * cos(yaw) * 0.6, top + 0.052, z - bias * sin(yaw) * 0.6];
    const upper = rows[6];
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      b.face(choose(r, cap ? palette.cover : palette.chip), center, upper[i], upper[k]);
      // Little wedges of light, hairline fractures, and lichen already
      // beginning to cover the shoulder.
      const a = rows[4][i],
        d = rows[4][k],
        q = rows[3][i],
        m = mix(q, a, 0.31);
      if (i % 2 === 0) f.face(choose(r, palette.chip), move(a, 0, 0.015, 0), move(m, 0.014, 0, 0.003), move(mix(a, d, 0.28), 0, 0.024, 0));
      if (cap && r() < 0.28) {
        const [u, v, w] = mix(a, d, 0.48);
        const scale = Math.min(1.9, radius * (0.64 + 0.43 * r()));
        if (palette === frost) {
          for (let j = 0; j < 8; j++) {
            const p = mix(a, d, j / 8);
            const end = move(p, (p[0] - x) * 0.317, -0.29 - 1.21 * r(), (p[2] - z) * 0.317);
            f.rod(move(p, 0, 0.04, 0), end, 0.06 + r() * 0.09, choose(r, [0xc4e4f6, 0xd5f6ff, 0x80a4cf, 0x8dc4e3]), 5, 0.012);
          }
        } else if (palette !== mesa)
          ctx.ledges.push([
            u,
            v + 0.07,
            w,
            scale,
            scale * (0.52 + 0.76 * r()),
            Math.atan2(u - x, w - z),
            choose(r, [0x607d44, 0x81a337, 0x7c9144, 0x456a42]),
          ]);
      }
      if (!cap || r() > 0.72) continue;
      for (let j = 0; j < 4; j++) {
        const at = mix(a, d, r()),
          v = mix(at, upper[k], 0.18 + r() * 0.29);
        f.face(choose(r, palette.cover), at, v, move(mix(at, q, 0.44 * r()), 0.034, 0.01, 0.023));
      }
    }
  }
  function done(reach = 108) {
    ctx.display(label, b, reach, true, station !== 1618);
    ctx.display(label + ' · fissures and lichens', f, 46, false);
  }
  return { b, f, r, stone, done };
}

// Three consecutive falls. The lip at the foot of each shelf becomes
// the quiet water at the head of the next. The white lines and mist are
// separate moving strokes, running over uneven ribbons of blue and green.
function falls(ctx, kit) {
  const s = 1618.3,
    { x, y, z, yaw } = ctx.road.at(s);
  const { b, f, r, stone, done } = mason(ctx, 1618, slate, 'The limestone spring');
  const dir = yaw - 0.32,
    right = [cos(dir), -sin(dir)],
    along = [-sin(dir), -cos(dir)];
  const p = (a, d, h) => [
    x + a * along[0] - (d - 9) * right[0] - 9 * cos(yaw),
    y + h,
    z + a * along[1] - (d - 9) * right[1] + 9 * sin(yaw),
  ];
  const origin = (a, d, h) => {
    const [x, y, z] = p(a, d, h);
    return { x, y, z, yaw: dir };
  };
  const falls = [];
  const drops = [
    // across, uphill, height of lip, height below, span, throw
    [0.41, 14.41, 12.16, 7.92, 2.68, 1.55],
    [-0.14, 11.39, 7.92, 5.21, 3.64, 1.54],
    [0.24, 8.33, 5.21, 2.43, 3.05, 1.58],
  ];
  // The skyline splits in two just above the water.
  for (const [a, d, h, w] of [
    [-4, 17, 14.6, 3.82],
    [2.4, 18, 14.34, 3.71],
    [4.44, 16.4, 12.45, 3.2],
    [-5.24, 14, 10.57, 3.36],
    [-8.1, 14, 10.8, 2.5],
    [6.7, 13, 9.4, 3.26],
    [8, 11, 7.52, 2.69],
  ]) {
    stone(origin(a, d, 0), w * 0.87, w, h, yaw + 0.29 * r());
  }
  for (let j = 0; j < drops.length; j++) {
    const [a, d, h, to, span, run] = drops[j];
    stone(origin(a, d + 1.87, 0), 2.22, 4.03, h - 0.48);
    for (const side of [-1, 1]) {
      stone(origin(a + side * (span * 0.51 + 1.17), d + 0.6, 0), 1.73, 1.83, h + 0.54 * r());
      stone(origin(a + side * (span * 0.58 + 2.35), d + 1.03, 0), 2.12, 2.1, h * (0.84 + 0.33 * r()), yaw + side * 0.25);
      for (let i = 0; i < 4; i++)
        stone(
          origin(a + side * (span * 0.5 + 1.62 + r() * 3.39), d - run + 0.37 * r(), 0),
          0.58 + 1.13 * r(),
          0.71 + 1.31 * r(),
          to + 0.13 + r() * (h - to) * 0.56,
        );
    }
    const foot = p(a, d - run, to),
      top = p(a, d, h);
    falls.push([top, foot, along, span]);
    const incoming = j === 0 ? [a, d + 2.71, h, 2.6] : [drops[j - 1][0], drops[j - 1][1] - drops[j - 1][5], h, drops[j - 1][4]];
    const tint = [0x347076, 0x347f91, 0x54a7ad, 0x73b6b9, 0x5987a1];
    // Dark band of wet stone beneath the white lip keeps sunlight from
    // shining through when the driver sees a fall edge-on.
    const edge = (t, v) =>
      p(
        a + v * span * (0.94 + 0.16 * t + 0.067 * sin(5 * t + v)),
        d - run * t - 0.082 * sin(v * 17.13 + j),
        h - (h - to) * t * t + 0.079 * sin(27 * v + 3.4 * j) * (1 - t),
      );
    for (let i = 0; i < 16; i++) {
      const v = i / 16 - 0.5,
        u = (i + 1) / 16 - 0.5;
      const start = (v) => p(incoming[0] + incoming[3] * v, incoming[1], h + 0.013);
      b.face(choose(r, tint), start(v), start(u), edge(0, u), edge(0, v));
      b.face(0x3b485c, edge(0, v), p(a + v * span, d, to), p(a + u * span, d, to), edge(0, u));
      const shade = choose(r, tint);
      for (let j = 0; j < 9; j++) {
        const t = j / 9,
          next = (j + 1) / 9;
        b.face(j === 0 || j === 8 ? 0xb7dad9 : shade, edge(t, v), edge(t, u), edge(next, u), edge(next, v));
        if (r() < 0.48) {
          const width = 0.008 + 0.027 * r(),
            at = v + 0.016 * r(),
            start = t + 0.031 * r(),
            stop = Math.min(0.997, start + 0.15 + r() * 0.21);
          const q = (a, v) => move(edge(a, v), 0.069 * right[0], 0.08, 0.069 * right[1]);
          f.face(
            choose(r, [0xc9f6f1, 0xaad7d9, 0x80cdd5]),
            q(start, at),
            q(start + 0.016, at + width),
            q(stop, at + width * 0.84),
            q(stop - 0.07, at),
          );
        }
      }
    }
    for (let i = 0; i < 41; i++) {
      const a = r(),
        v = r() - 0.5;
      const here = move(edge(1, v), 0, 0.11 * r(), 0);
      const w = 0.104 + 0.137 * a;
      f.face(
        choose(r, [0xeefde7, 0xa4dded, 0xd1f0ff]),
        move(here, -w, 0, 0),
        move(here, 0, 0.081, w),
        move(here, w, 0, 0),
        move(here, 0, 0.024, -w),
      );
    }
  }
  // The stream ends behind a lip of mossy stones and reappears at the
  // drain by the road. Every stone meets the soil at its outside edge.
  stone(origin(0, 6.12, 0), 1.84, 2.136, 2.12);
  for (let i = 0; i < 9; i++) {
    const a = i / 8 - 0.5,
      top = 2.43 - 0.3 * a * a;
    b.face(
      choose(r, [0x448689, 0x529698, 0x49898f]),
      p(a * 2.63 + 0.24, 6.8, 2.43),
      p(a * 2.63 + 0.57, 6.8, 2.43),
      p(a * 2.3 + 0.51, 5.23, top),
      p(a * 2.3 + 0.23, 5.23, top),
    );
  }
  for (let j = 0; j < 13; j++)
    stone(origin((j - 6) * 0.51, 5.84 + r() * 0.25, 0), 0.51, 0.52 + r() * 0.38, 2.4 + 0.34 * r(), yaw + 0.174 * j);
  for (const e of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const a = e * (5 + j * 0.56),
        d = 8 + r() * 4.2,
        pt = origin(a, d, 0);
      pt.y = ctx.height(pt.x, pt.z);
      stone(pt, 0.67 + 1.3 * r(), 0.83 + r() * 1.42, 0.94 + 2.28 * r(), yaw + 0.37 * r(), r() < 0.79);
    }
  }
  ctx.motion(spray(kit, falls, r));
  done(81);
}

function ice(ctx) {
  const { r, stone, done } = mason(ctx, 1380, frost, 'Blue ice beneath the windblown snow');
  // A cleft on the sheltered side of the pass. Blue icicles are picked
  // out against the cold dark rock underneath the cornice.
  for (let j = 0; j < 11; j++) {
    const s = 1375 + j * 1.85,
      pt = ctx.land(s, -9.12 - r() * 1.52);
    if (!ctx.clear(pt.x, pt.z, 0.98, true)) continue;
    const size = 0.54 + Math.sin((Math.PI * j) / 11) * (0.72 + r() * 0.77);
    stone(pt, size * 1.13, 2.18, 1.12 + size * (0.84 + r() * 1.49), pt.yaw + 0.213);
    for (let k = 0; k < 3; k++) {
      const q = ctx.land(s + r() * 1.2, -6.07 - r() * 1.05);
      if (ctx.clear(q.x, q.z, 0.7)) stone(q, 0.66 + r() * 0.6, 0.61 + r() * 0.59, 0.42 + r() * 0.62, q.yaw);
    }
  }
  done(74);
}

function desert(ctx) {
  const { stone, done, r } = mason(ctx, 2523, mesa, 'Ochre seams in the sandstone');
  // The same tilted sandstone shoulders introduce the arid plateau and
  // return as a wider outcrop where the telephone line climbs out of it.
  for (const [s, e, w, h] of [
    [2497, -1, 1.34, 0.85],
    [2511, 1, 1.72, 0.9],
    [2516, 1, 2.48, 2.3],
    [2522, 1, 3.36, 3.2],
    [2526, 1, 3.98, 5.86],
    [2529, 1, 2.05, 3.8],
    [2532, 1, 2.7, 1.3],
    [2542, -1, 2.52, 2.73],
    [2549, -1, 2.47, 1.9],
    [2553, -1, 1.83, 1.29],
  ]) {
    const pt = ctx.land(s, e * (7.8 + w));
    if (!ctx.clear(pt.x, pt.z, 2.1)) continue;
    stone(pt, 0.93 * w, 1.41 * w, h, pt.yaw + 0.12, false);
    for (let i = 0; i < 6; i++) {
      const q = ctx.land(s + (r() - 0.5) * w * 3.4, e * (6.72 + r() * 1.42));
      if (ctx.clear(q.x, q.z, 1.45)) stone(q, 0.42 + r(), 0.85 + r() * 0.89, 0.36 + r() * 1.32, q.yaw + 0.12, false);
    }
  }
  done(86);
}

function escarpment(ctx, s0, s1, side, palette, label) {
  const { stone, done, r } = mason(ctx, s0, palette, label);
  for (let s = s0; s < s1; s += 2.1 + 1.74 * r()) {
    const d = 0.5 + 0.5 * sin((s - s0) * 0.36),
      t = 0.74 + d * 0.925;
    const pt = ctx.land(s, (6.25 + r() * 2.05) * side);
    if (pt.y < 0.1 || !ctx.clear(pt.x, pt.z, 1.26)) continue;
    stone(pt, t, 1.56 * t, t * (1.71 + r() * 0.83), pt.yaw + 0.26);
    for (let j = 0; j < 4; j++) {
      const q = ctx.land(s + j * 0.56, (4.96 + 1.05 * r()) * side);
      if (q.y > 0.17 && ctx.clear(q.x, q.z, 0.55)) stone(q, 0.42 + r() * 0.4, 0.6 + r() * 0.74, 0.41 + r() * 0.83, q.yaw + 0.08);
    }
  }
  done(68);
}

export function outcrops(ctx, kit) {
  ctx.ledges = [];
  mountains(ctx);
  falls(ctx, kit);
  ice(ctx);
  desert(ctx);
  escarpment(ctx, 392, 438, 1, sea, 'Climbing roses on the chalk');
  escarpment(ctx, 943, 952, -1, slate, 'The cut below the viaduct');
  escarpment(ctx, 2061, 2097, 1, mesa, 'Sunlit rock');
  escarpment(ctx, 2944, 2978, 1, slate, 'Before the bridge');
  escarpment(ctx, 3568, 3610, -1, sea, 'The western cliffs');
}
