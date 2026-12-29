// The seven-day walk in Patagonia, set into the bank above the harbour.
// X runs along the front of the model. Negative Z faces the road. The
// launch passes behind the ridge, so even the talus ends short of Z = 3.
import { choose, glow, lerp, mix, move, seeds, workshop } from './studio.js';

const point = (x, y, z) => [x - 142, y, z - 206.5];
const snow = [0xfdf2e6, 0xe5f0fd, 0xfffbf1, 0xcedff5];
const ice = [0x99bddf, 0xc4def1, 0x7aa4c6, 0xb0d9eb];
const moraine = [0x514a54, 0x74646a, 0x544f5b, 0x464458, 0x857474];
const brush = [0x626e4e, 0x9a8953, 0x506b50, 0x73683d, 0x7c7e52];
const shade = [0x525977, 0x696784, 0x707a96, 0x95809a];
const sun = [0xd48c72, 0xe4ab88, 0xc68878, 0xa87376, 0xe8b290];

// A broken crest in the distance, then two ice saddles under the towers.
// Each line gives the silhouette and its corresponding spur on the near
// slope. Model both faces, including the shore seen from the water.
function divide(b, r) {
  const skyline = [
    [-10.1, 2.2],
    [-9.6, 4.6],
    [-8.6, 5.4],
    [-7.91, 7.9],
    [-7.6, 7.35],
    [-7.1, 8.37],
    [-6.94, 8.19],
    [-6.61, 8.4],
    [-6.1, 7.84],
    [-5.91, 8.5],
    [-5.12, 9.72],
    [-4.8, 9.16],
    [-4.6, 9.3],
    [-3.88, 8.46],
    [-3.2, 8.77],
    [-2.2, 8.2],
    [-1.65, 8.48],
    [-1.24, 9.5],
    [-0.78, 9.9],
    [0.1, 10.34],
    [0.9, 9.59],
    [1.42, 10.5],
    [2.38, 9.72],
    [2.9, 8.92],
    [3.34, 8.52],
    [3.93, 8.44],
    [4.3, 8.94],
    [4.91, 10.02],
    [5.18, 10.61],
    [5.6, 10.27],
    [6, 9.53],
    [6.36, 9.66],
    [6.8, 8.76],
    [7.2, 8.32],
    [7.72, 8.7],
    [8.04, 8.39],
    [8.53, 7.39],
    [8.93, 6.91],
    [9.74, 5.18],
    [10.5, 5.04],
    [11.47, 2.31],
  ];
  const crest = skyline.map(([x, y]) => point(x, y, 0.64 + r() * 0.82));
  for (const sign of [-1, 1]) {
    const rows = [crest];
    for (let k = 1; k <= 5; k++) {
      rows.push(
        skyline.map(([x, y], i) => {
          const fold = Math.sin(i * 2.41),
            height = Math.max(0, y - 4);
          const h =
            [y, y - (0.15 + r() * 0.43) * height, 4 + height * 0.39, 3.3, 1.8, -1][k] +
            (sign > 0 ? (0.78 * fold * Math.min(k, 3)) / 3 : 0);
          const forward = sign < 0 ? 1.45 - k * 0.7 + 0.46 * fold : 0.73 + k * 0.38 + (0.45 + 0.09 * Math.sin(k)) * fold;
          return point(x * (1 + 0.008 * k) + 0.11 * fold, h + (r() - 0.5) * 0.37, forward);
        }),
      );
    }
    b.skin(
      rows,
      (k, i) => {
        const high = skyline[i][1];
        if (high > 7.4 && k === 0) return choose(r, snow);
        if (high > 7 && k === 1 && r() < 0.55) return choose(r, ice);
        return choose(r, k > 2 ? moraine : shade);
      },
      false,
      false,
    );
  }
}

// Vertical joints split the granite. Carry the ridges of the footprint
// through each change of slope, offsetting the summit towards one edge.
// The shoulders flare out into scree. The summit is a knife edge.
const plan = [
  [-1, -0.13],
  [-0.87, -0.52],
  [-0.71, -0.48],
  [-0.61, -0.85],
  [-0.31, -0.79],
  [-0.23, -0.84],
  [-0.1, -0.76],
  [0.18, -1],
  [0.22, -0.78],
  [0.46, -0.77],
  [0.51, -0.59],
  [0.62, -0.62],
  [0.76, -0.41],
  [1, -0.3],
  [0.76, 0.45],
  [0.04, 0.69],
  [-0.67, 0.46],
];

function crag(b, r, x, z, height, width, depth, lean, crown) {
  const base = 4.25,
    rise = height - base;
  const sections = [
    // elevation, scale, offset, unevenness of this break in slope
    [0, 1.52, -0.56, 0.21],
    [0.31, 1.19, -0.26, 0.19],
    [0.49, 0.83, -0.13, 0.22],
    [0.635, 0.7, -0.05, 0.18],
    [0.805, 0.54, 0.12, 0.124],
    [0.918, crown, 0.13, 0.084],
    [1, crown * 0.57, 0.06, 0.018],
  ];
  const offsets = plan.map(() => 0.86 + 0.27 * r());
  const rows = sections.map(([t, w, f, jag], k) =>
    plan.map(([u, v], i) => {
      const side = w * offsets[i] * (1 + 0.17 * (r() - 0.5)),
        top = k === sections.length - 1;
      return point(
        x + lean * (1 - (1 - t) ** 2) + width * (side * u + (r() - 0.5) * 0.066),
        base + rise * (t + (r() - 0.5) * jag - (top ? 0.063 * Math.abs(u) + 0.038 * u : 0)),
        z + depth * (side * v + f + (r() - 0.5) * 0.07),
      );
    }),
  );

  // Long planes catching dawn alternate with cold gullies. The tucked-in
  // seams retain snow much farther down than the exposed ribs.
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length;
    const lit = [2, 3, 6, 8, 9, 10, 12].includes(i);
    const tint = choose(r, lit ? sun : shade),
      cleft = [1, 4, 5, 8, 11].includes(i);
    for (let k = 0; k < rows.length - 1; k++) {
      const a = rows[k][i],
        d = rows[k][j],
        c = rows[k + 1][j],
        p = rows[k + 1][i];
      const frost =
        k === 5 ||
        (k === 4 && (i < 4 || i === 8 || r() < 0.22)) ||
        (k === 3 && (i === 1 || i === 4)) ||
        (k < 3 && (cleft || i > 12 || r() < 0.38));
      const left = frost ? choose(r, k === 5 || k < 2 ? snow : ice) : k < 2 ? choose(r, shade) : tint;
      const right = k === 5 || (frost && r() < 0.74) ? choose(r, snow) : k >= 2 && lit ? choose(r, sun) : choose(r, shade);
      b.face(k === 5 || !lit ? left : glow(left, 0.09), a, d, c);
      b.face(k === 5 || !lit ? right : glow(right, 0.08), a, c, p);
      if (i >= 13 || k < 2 || k > 4 || r() > 0.54) continue;
      // A sliver of snow or a dark split running down the same plane.
      const s = mix(c, p, r() * 0.75);
      const ink = cleft || (k === 4 && !lit) ? choose(r, snow) : lit ? 0x96564c : 0x343553;
      b.face(
        ink,
        move(s, 0.012, 0.015, -0.021),
        move(mix(s, p, 0.23), 0, 0.015, -0.021),
        move(mix(s, a, 0.21 + 0.69 * r()), 0, 0.012, -0.023),
      );
    }
    b.face(choose(r, snow), rows.at(-1)[i], rows.at(-1)[j], point(x + lean, height + 0.08, z));
  }
}

// A valley glacier issuing from the snowfield. Each bank is crumpled
// separately. The transverse breaks open down-glacier into a blue ice cliff.
function glacier(b, r) {
  const course = [
    [3.5, 8.68, 0.57, 1.92],
    [3.7, 8.03, -0.46, 1.66],
    [3.78, 7.21, -1.25, 1.5],
    [3.62, 6.62, -1.65, 1.47],
    [3.24, 6.15, -2.02, 1.23],
    [3.36, 5.53, -2.48, 1.31],
    [3.78, 4.58, -2.64, 1.54],
    [3.93, 3.97, -2.82, 1.63],
  ];
  const rows = course.map(([x, y, z, w], i) =>
    Array.from({ length: 16 }, (_, j) => {
      const u = (2 * j) / 15 - 1;
      return point(x + w * u, y + 0.38 * r() - 0.39 * u * u, z + 0.19 * r() + 0.42 * u * u + 0.083 * Math.sin(j * 2 + i));
    }),
  );
  for (let k = 1; k < rows.length; k++) {
    const row = rows[k],
      prev = rows[k - 1],
      cliff = k === rows.length - 1;
    for (let j = 1; j < row.length; j++) {
      const a = prev[j - 1],
        d = prev[j],
        c = row[j],
        p = row[j - 1];
      const pigment = cliff ? [0x3b8caa, 0x6ab7cf, 0x90d9e4, 0xb9eef0] : k < 3 ? snow : ice;
      b.face(choose(r, pigment), a, d, c);
      b.face(choose(r, cliff ? pigment : snow), a, c, p);
      if (j % 3 && k > 2) {
        const crack = cliff ? 0x3a779a : 0x619abe;
        b.face(
          crack,
          move(a, 0.01, 0.012, -0.01),
          move(mix(a, d, 0.44), 0, 0.012, -0.01),
          move(mix(a, c, 0.62), 0, 0.012, -0.01),
        );
      }
    }
  }
}

export function andes(ctx, harbor) {
  const b = workshop(),
    detail = workshop(),
    r = seeds(2017);
  divide(b, r);
  // Interlocking groups, with the highest face set back behind the saddle.
  for (const tower of [
    [-6.33, 0.2, 8.18, 2.03, 1.26, -0.92, 0.22],
    [-5.14, -0.08, 10.66, 1.28, 1.66, 0.35, 0.46],
    [-4.36, 0.53, 11.43, 0.79, 1.27, 0.14, 0.26],
    [-3.83, 0.04, 9.17, 1.31, 1.69, 0.19, 0.43],
    [-1.92, 0.37, 11.53, 1.65, 1.64, -0.38, 0.18],
    [-0.13, 0.13, 13.47, 2.47, 1.94, -0.87, 0.38],
    [1.36, 0.14, 12.19, 1.46, 1.69, -0.7, 0.24],
    [2.53, 0.51, 10.3, 1.07, 1.19, -0.83, 0.17],
    [6.59, 0.04, 9.73, 1.94, 1.37, -0.65, 0.32],
    [7.69, 0.26, 8.28, 1.33, 1.63, -0.38, 0.13],
  ])
    crag(b, r, ...tower);
  glacier(b, r);
  foothills(b, detail, harbor, ctx.phone);
  // The original collision boxes cover the front of the display.
  // Close the new flanks against cars returning from the shoreline.
  for (const [x, z, w, d, h] of [
    [-6.9, -0.93, 5.6, 5.44, 7.7],
    [-0.65, 0.15, 7.2, 4.4, 11],
    [6.55, -0.18, 7.2, 5.4, 6.45],
  ]) {
    ctx.solids?.add({ m: 'rock', at: point(x, -0.3, z), w, d, h });
  }
  ctx.display('Patagonian Andes', b, 218, true, 3.8);
  ctx.display('The seven-day trail', detail, 99, false);
}

// The trail is also the animation spline. Grow the earth up to the
// walker's boots rather than sampling the island's much coarser grid.
function foothills(b, detail, harbor, phone) {
  const r = seeds(162),
    trail = harbor.acts.find((a) => a.node === 'walker').points.map(([x, z, y]) => [x, y, -z]);
  const lip = [
    point(-10.1, 2.94, -7.39),
    point(-9.52, 3.67, -8.06),
    ...trail,
    point(1.67, 5.09, -3.82),
    point(2.25, 4.17, -4.21),
    point(3.16, 3.85, -4.29),
    point(4.65, 3.93, -4.15),
    point(5.72, 4.08, -4.23),
    point(6.66, 4.45, -4),
    point(7.31, 4.04, -3.8),
    point(8.35, 3.81, -3.37),
    point(9.33, 3.72, -2.65),
    point(10.42, 3.45, -2.17),
    point(11.48, 2.32, -1.74),
  ];
  // Relative depth and height of two rows of foothills. The steep
  // bluff at the end of the trail splits the woods from the meltwater.
  const ridge = [
    3.2, 4.43, 5.35, 6.2, 6.03, 5.57, 6.37, 6.62, 6.55, 5.93, 6.03, 6.24, 6.97, 6.45, 5.63, 4.72, 4.6, 5.74, 6.76, 6.04, 5.69,
    4.8, 4.01, 2.73,
  ];
  const slopes = lip.map(([x, y, z], i) => {
    const level = i <= 10,
      lake = i >= 15 && i <= 17,
      h = ridge[i];
    const foot = y - 0.016;
    const path = Math.min(4.02, foot - 0.12);
    return [
      [x, 0.1, z - 0.72],
      [x, Math.min(3.22, foot - 0.24) - 0.55 * r(), z - 0.57],
      [x, path, Math.min(z - 0.34, -210.66)],
      [x, foot, z - 0.11],
      [x, foot, z + 0.17],
      [x, level ? foot : lake ? 3.86 : (foot + h) / 2, z + 1.01],
      [x, lake ? 3.87 : lerp(foot, h, 0.59), lerp(z + 1.01, -207.61, 0.4)],
      [x, h, -207.59 + r() * 0.6],
      [x, h * 0.74, -205.46],
      [x, 0.12, -204.52],
    ];
  });
  b.skin(
    slopes,
    (i, k) => {
      if (k < 2 || k > 7) return choose(r, moraine);
      if (k === 3 && i >= 2 && i <= 11) return choose(r, [0xd4a16e, 0xe5bf88, 0xbd8655]);
      if ((k >= 4 && (ridge[i] > 6.45 || (i >= 8 && i < 16))) || (k >= 2 && i >= 9 && i <= 13)) return choose(r, moraine);
      return choose(r, brush);
    },
    false,
    false,
  );
  for (const row of [slopes[0], slopes.at(-1)]) {
    for (let i = 2; i < row.length; i++) b.face(choose(r, moraine), row[0], row[i - 1], row[i]);
  }
  // Scattered slabs along the waterline, scrub and deep pockets of
  // lenga forest. Sample within a single slope triangle for each root.
  for (let i = 1; i < slopes.length; i++) {
    const a = slopes[i - 1],
      d = slopes[i];
    for (let j = 0; j < 10; j++) {
      const k = j < 4 ? 1 : j % 2 ? 5 : 6;
      const u = r(),
        v = r();
      const root =
        u < v
          ? mix(mix(a[k], a[k + 1], (v - u) / (1 - u)), d[k + 1], u)
          : mix(mix(a[k], d[k], (u - v) / (1 - v)), d[k + 1], v);
      if (phone && j % 3 === 0) continue;
      if (k === 1 || (i > 9 && i < 15) || r() < 0.35) {
        const w = 0.12 + 0.24 * r();
        detail.profile(
          root,
          [
            [-w, w, w * 0.65],
            [w * 0.46, w * 0.82, w * 0.6],
            [w, 0],
          ],
          choose(r, moraine),
          4,
        );
      } else if (i <= 9 || i > 18) {
        const h = 0.38 + 0.67 * r(),
          tint = choose(r, [0x254745, 0x35574a, 0x203e43, 0x527343]);
        pine(detail, root, h, tint);
        if (!phone || r() < 0.4) pine(detail, mix(root, a[k], 0.22 + r() * 0.26), h * 0.64, tint);
      }
    }
  }
  outwash(detail, slopes, phone);
  lagoon(b, detail, r);
  // Use the six lamp positions from the original camp. Orient the
  // flysheets along the trail so their open doors face the walker.
  for (const lamp of harbor.lamps) {
    const [x, y, z] = lamp.at;
    if (x < -150 || x > -141 || z < -213 || z > -209) continue;
    const yaw = (x < -147 ? -0.52 : -0.22) + (r() - 0.5) * 0.9;
    tent(detail, [x, y - 0.214, z + (y > 5 ? 0.08 : 0.12)], yaw, r);
  }
}

// A broken retaining bank, scree and low scrub at the trail's edge.
// On the other side the last spurs descend into the ferry channel.
function outwash(b, slopes, phone) {
  const r = seeds(614);
  for (let i = 1; i < slopes.length; i++) {
    const left = slopes[i - 1],
      right = slopes[i];
    // Vertical joints and wedges of reflected light on the back wall.
    const x = left[7][0] + 142,
      h = left[7][1] * (0.52 + 0.35 * r());
    const w = 0.48 + 0.39 * r();
    const foot = point(x, -0.5, 2.24);
    const fin = [
      move(foot, -w, 0, 0.27),
      point(x - w * 0.44, h * 0.67, 2.19),
      point(x + 0.18, h, 1.4),
      point(x + w, h * 0.46, 2.04),
      move(foot, w, 0, 0.07),
    ];
    const tip = point(x - 0.06, h * 0.39, 2.91);
    for (let j = 1; j < fin.length; j++) b.face(choose(r, j < 3 ? moraine : shade), fin[j - 1], fin[j], tip);
    b.face(0x414255, fin[0], tip, fin[4]);
    for (let j = 0; j < (phone ? 2 : 4); j++) {
      const root = mix(left[2], right[2], r());
      const a = 0.17 + 0.24 * r(),
        height = 0.32 + 0.71 * r();
      const low = move(root, 0, -height, -0.23);
      b.face(choose(r, moraine), move(root, -a, -0.1, 0.04), move(root, a, 0.02, 0.06), low);
      b.face(choose(r, shade), move(root, a, 0.02, 0.06), move(low, a, -0.21, 0.21), low);
      if (i === 2 || i === 3) continue;
      for (let k = 0; k < 5; k++) {
        const angle = (2 * Math.PI * k) / 5;
        b.face(
          choose(r, brush),
          move(root, -0.07, -0.12, 0),
          move(root, 0.075, -0.11, -0.03),
          move(root, 0.18 * Math.cos(angle), 0.03 + 0.14 * r(), 0.12 * Math.sin(angle)),
        );
      }
    }
    if (i >= 9 && i <= 13) {
      // Bands of fractured rock lead the eye up the final ascent.
      for (let k = 0; k < 12; k++) {
        const p = mix(left[2], right[2], r()),
          q = mix(p, right[3], r() * 0.84);
        const u = 0.045 + r() * 0.12,
          h = 0.055 + 0.18 * r();
        b.profile(
          q,
          [
            [-h, u * 1.4, u],
            [h * 0.26, u, u * 0.9],
            [h, 0],
          ],
          choose(r, moraine),
          4,
        );
      }
    }
    if (i < 2 || (i >= 10 && i < 19)) continue;
    for (let j = 0; j < (phone ? 2 : 5); j++) {
      const pt = mix(left[6], right[6], r());
      pine(b, mix(pt, right[7], r() * 0.91), 0.34 + r() * 0.63, choose(r, [0x284a45, 0x406054, 0x173a3b]));
    }
  }
}

function pine(b, root, h, tint) {
  const top = move(root, -0.064 * h, h, 0.04 * h);
  // Two overlapping whorls, with staggered tips against the snow.
  for (const [dy, w] of [
    [0, 0.26],
    [0.29, 0.19],
  ]) {
    const ring = Array.from({ length: 6 }, (_, k) =>
      move(root, Math.cos((k * Math.PI) / 3) * w * h, (dy + (k % 2 ? -0.09 : 0.09)) * h, Math.sin((k * Math.PI) / 3) * w * h),
    );
    b.skin([ring, [dy ? top : mix(root, top, 0.69)]], tint);
  }
}

function lagoon(b, detail, r) {
  const shore = [
    [1.46, -3.17],
    [1.97, -3.72],
    [2.87, -4.26],
    [3.74, -4.47],
    [5.47, -4.25],
    [6.15, -4.05],
    [6.76, -3.78],
    [6.93, -3.24],
    [5.94, -2.53],
    [5.11, -2.28],
    [3.6, -2.4],
    [2.46, -2.68],
  ];
  const center = point(4.19, 4.146, -3.12);
  const rim = shore.map(([x, z]) => point(x, 4.14, z));
  const inner = rim.map((p) => mix(p, center, 0.28));
  b.skin([rim.map((p) => move(p, 0, -1.6, 0)), rim, inner, [center]], (k) => [0x526264, 0x5fcbc4, 0x288b9c][k]);
  for (let j = 0; j < 28; j++) {
    const p = mix(rim[j % rim.length], center, 0.04 + r() * 0.77);
    const length = 0.09 + r() * 0.25;
    detail.face(
      j % 2 ? 0xd2ffed : 0x83d4dd,
      move(p, -length, 0.012, 0),
      move(p, length, 0.012, 0.01),
      move(p, 0.03, 0.013, 0.046),
    );
    if (j % 4 === 0)
      detail.profile(
        p,
        [
          [-0.05, 0.15, 0.08],
          [0.065, 0.13, 0.07],
          [0.14, 0],
        ],
        choose(r, snow),
        4,
      );
  }
  for (const p of rim) {
    for (let k = 0; k < 4; k++) {
      const w = 0.12 + 0.16 * r();
      detail.profile(
        move(p, r() * 0.67 - 0.31, 0, -0.085),
        [
          [-0.83, w * 1.3],
          [w * 0.43, w, w * 0.68],
          [w * 0.8, 0],
        ],
        choose(r, moraine),
        5,
      );
    }
  }
}

function tent(b, base, yaw, r) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (x, y, z) => move(base, c * x + s * z, y, -s * x + c * z);
  const canvas = choose(r, [0xc44f22, 0xe65d16, 0xec8826]);
  const rows = [-0.35, 0, 0.3].map((z, k) => {
    const wide = k === 1 ? 0.35 : 0.25,
      h = k === 1 ? 0.47 : 0.37;
    return [
      at(-wide, -0.03, z),
      at(-wide * 0.62, h * 0.78, z),
      at(0, h, z),
      at(wide * 0.62, h * 0.78, z),
      at(wide, -0.03, z),
    ];
  });
  b.skin(rows, (_, i) => glow(i === 1 || i === 2 ? 0xffa338 : canvas, 0.23), true, false);
  b.face(0x5e2c2b, at(-0.13, 0, -0.357), at(0.12, 0, -0.357), at(0.015, 0.32, -0.357));
  b.face(glow(0xffbf52, 0.98), at(-0.075, 0, -0.36), at(0.085, 0, -0.36), at(0.019, 0.224, -0.36));
  for (let i = 1; i < 5; i++) b.rod(rows[1][i - 1], rows[1][i], 0.008, 0x643834, 3);
  for (const side of [-1, 1]) b.rod(at(0.16 * side, 0.28, -0.35), at(0.44 * side, 0, -0.55), 0.005, 0xf1be7e, 3);
}
