// The cut faces are separate shelves, keyed into the height field at both
// ends. A vein keeps its pitch across a fracture, even at a bend in the road.
import { choose, mix, move, seeds, workshop } from './studio.js';

const { sin, cos, max, min } = Math;
const moraine = {
  rock: [0x606580, 0x666d89, 0x4e5b75, 0x737890, 0x586784, 0x7b7b90],
  shadow: 0x393952,
  light: 0xaebcd6,
  cap: [0xe1efff, 0xa2c3e5, 0xc8dfed],
  ice: true,
};
const gneiss = {
  rock: [0x70647a, 0x745b68, 0x8e7473, 0x835f60, 0x8e7d82, 0x716473],
  shadow: 0x41354a,
  light: 0xd7aa90,
  cap: [0x87945d, 0xa9a55d, 0xad906d],
  green: [0x849445, 0x7d8744, 0x688146, 0xa69f42],
};
const chalk = {
  rock: [0xa88c7f, 0xc49683, 0xb59380, 0xbba194, 0x97838a, 0x9a8381],
  shadow: 0x635362,
  light: 0xeabf9e,
  cap: [0xabb250, 0x839347, 0x96ae51],
  green: [0x839f41, 0x81a234, 0x607035, 0x476333],
};
const basalt = {
  rock: [0x635976, 0x645368, 0x7b6e7b, 0x665e6a, 0x847781, 0x565568],
  shadow: 0x3b3048,
  light: 0xc5a797,
  cap: [0x858848, 0x858353, 0x9e7451],
  green: [0x756f35, 0x6f823d, 0x856a42, 0xb0683e],
};
function formation(ctx, start, stop, side, palette, beds, options = {}) {
  const { line = ctx.road, reach = 145, low = 0, high = 15, scale = 1, shore = false } = options;
  const seed = start * 725 + side * 141,
    r = seeds(seed),
    detail = seeds(seed + 1713),
    b = workshop();
  const point = (s, d, h) => {
    const { x, y, z } = line.at(s, d * side);
    return [x, y + h, z];
  };
  // Find where a tilted plane cuts through the hillside, not just a fixed
  // offset into it. Shorten the lip where the cut is exceptionally steep.
  function contact(s, base, roof) {
    const near = max(line.width(s) * 0.5 + 1.07, low);

    const elevation = (d) => {
      const { x, y, z } = line.at(s, d * side);
      return ctx.height(x, z) - y;
    };
    const walk = (d, goal) => {
      let prev = elevation(d);
      if (prev >= goal) return d;
      for (; d < high; d += 0.48) {
        const h = elevation(d + 0.48);
        if (h >= goal) return d + (0.48 * (goal - prev)) / (h - prev);
        prev = h;
      }
      return high + 1;
    };
    const foot = walk(near, base);
    const head = walk(foot, roof);
    if (head > high || head - foot > 4.2 * (roof - base)) return;
    return { near, foot, head };
  }
  for (const [a, z, level, thickness, dip] of beds) {
    let left = a;
    const phase = r() * 7;
    while (left < z - 0.76) {
      const width = min(z - left, (2.11 + 5.3 * r()) * scale),
        next = left + width;
      const lift = r() * 0.78 - 0.37,
        pitch = (0.45 + 1.07 * r()) * dip;
      const lip = 0.61 + 1.02 * r(),
        lean = (r() - 0.5) * min(3.1, thickness * 0.86);
      const turn = detail() > 0.5 ? 1 : -1;
      const broken = detail() < 0.37,
        ridge = 0.13 + detail() * 0.69;
      const sections = [],
        seam = 0.26 + 0.44 * r(),
        marble = r() < 0.36;
      const stations = [0, 0.09 + 0.18 * r(), 0.48 + 0.26 * r(), 0.87 + 0.09 * r(), 1];
      const fractured = 0.18 + 0.65 * r();
      const vein = choose(r, palette.rock);
      for (const t of stations) {
        const s = left + width * t,
          slope = pitch * sin(s * 0.17 + phase) + 0.33 * sin(s * 0.43 + phase);
        const facet = sin(t * Math.PI) * (0.37 + detail() * 0.61);
        const roof = level + thickness + slope + lift + 0.19 * r() + facet + turn * (t - 0.5) * 0.86;
        // At the water, the tall columns keep going down to a common
        // submerged foot. Higher on the mountain they weather in steps.
        const base = shore ? 0.02 : max(0.04, level + slope - 0.64 + turn * (t - 0.5) * 0.52);
        const cut = contact(s, base, roof);
        if (!cut) continue;
        const { near, foot, head } = cut,
          edge = t === 0 || t === 1;
        const tip = max(
          near + 0.07,
          head - (edge ? -0.41 : lip + 0.48 * r()) - (edge ? 0.12 : 0.35) * (head - foot) + turn * (t - 0.5) * 1.19,
        );
        const fracture = edge ? 0.44 : 0.68 - detail() * 1.41;
        const toe = max(near, foot - (edge ? -0.32 : 0.18 + (shore ? 2.44 : 1.16) * r()));
        const origin = (h, d, offset = 0) => point(s + offset, d, h);
        const inner = origin(base - 0.5, foot + 0.56),
          root = origin(base - (shore ? 1.09 : 0.41), toe, lean);
        const chest = origin(roof - 0.18 - ridge * detail(), tip, lean * 0.24 + 0.18 * turn);
        const waist = origin(
          base + (roof - base) * (seam + 0.18 * t - 0.076) + 0.34 * r(),
          max(near, toe + (tip - toe) * seam + fracture),
          lean * 0.63 - 0.17 * turn,
        );
        const brim = origin(roof, tip + 0.28 + r() * 0.51);
        const back = origin(roof - 0.15, head + 0.32);
        sections.push([
          inner,
          root,
          waist,
          marble ? mix(waist, chest, 0.014 + 0.094 * detail()) : waist,
          chest,
          brim,
          back,
          origin(roof - 1.04, head + 0.46),
        ]);
      }
      left = next + min(width * 0.74, 1.41) * (r() - 0.54);
      if (sections.length < 2) continue;
      const ends = [sections[0], sections.at(-1)];
      const paint = choose(r, palette.cap);
      for (let j = 1; j < sections.length; j++) {
        const A = sections[j - 1],
          B = sections[j];
        const shade = choose(r, palette.rock);
        const hues = [palette.shadow, shade, palette.light, vein, broken ? palette.light : choose(r, palette.rock), paint, paint];
        for (let i = 0; i < 7; i++) {
          if (i === 2 && !marble) continue;
          b.face(hues[i], A[i], A[i + 1], B[i + 1], B[i]);
        }
        // Small breaks along the bedding plane, with a light-catching cut
        // on one edge and a deeper flake just below.
        const p = mix(A[4], B[4], fractured),
          q = mix(B[3], p, 0.16);
        const { yaw } = line.at(next - 0.5 * width);
        const lift = (v, d) => move(v, -side * cos(yaw) * d, 0.018, side * sin(yaw) * d);
        const span = Math.hypot(B[4][0] - A[4][0], B[4][2] - A[4][2]);
        if (detail() < 0.48) {
          const split = detail() > 0.48 ? mix(A[3], q, 0.33) : q;
          const step = lift(mix(p, split, 0.28 + detail() * 0.31), 0.09 + detail() * 0.28);
          const heel = lift(mix(split, detail() > 0.5 ? A[1] : B[1], detail() * 0.43), 0.13);
          const chip = mix(A[4], p, 0.17 + 0.69 * detail());
          b.face(palette.shadow, p, step, heel);
          b.face(detail() < 0.12 ? palette.light : shade, p, step, chip);
          b.face(vein, chip, step, heel);
        }
        // A flake snapped under its own weight. The dark keel beneath
        // makes a ragged edge in silhouette against the snow or the turf.
        if (span > 0.34 && detail() < (palette.ice ? 0.56 : 0.4)) {
          const cap = choose(detail, palette.cap);
          const edge = mix(B[5], A[5], detail() * 0.6);
          const tooth = lift(mix(mix(A[4], B[4], detail()), B[3], 0.03 + detail() * 0.24), 0.16 + detail() * 0.28);
          const left = lift(mix(A[4], A[5], detail()), 0.19);
          const right = lift(mix(B[4], B[5], detail()), 0.24);
          const foot = mix(mix(A[3], B[3], detail()), tooth, 0.35);
          b.face(palette.shadow, left, tooth, foot);
          b.face(vein, right, tooth, foot);
          b.face(cap, left, tooth, right, edge);
          b.face(cap, left, edge, A[5]);
          b.face(paint, edge, right, B[4]);
        }
        if (j === 1 || j === 3) {
          if (palette.ice && r() < 0.46 && span > 0.4) {
            const n = 6;
            for (let k = 0; k < n; k++) {
              const root = mix(A[4], B[4], (k + 0.5) / n);
              const end = lift(move(root, 0.01, -0.26 - r() * min(1.45, 0.48 * thickness), 0), 0.13);
              const w = 0.054 + 0.08 * r();
              const color = choose(r, palette.cap);
              if (ctx.phone && k % 2 === 0) continue;
              const a = move(root, -sin(yaw) * w, 0.11, -cos(yaw) * w),
                d = move(root, sin(yaw) * w, 0.11, cos(yaw) * w);
              b.face(color, a, end, lift(root, w));
              b.face(palette.light, d, end, lift(root, w));
            }
          } else if (palette.green && r() < 0.81) {
            const p = mix(A[4], B[4], 0.52),
              w = min(2.72, max(0.86, 1.06 * span));
            ctx.ledges.push([p[0], p[1] + 0.12, p[2], w, w * (0.71 + 0.83 * r()), yaw - side * Math.PI * 0.5, choose(r, palette.green)]);
            if (detail() < 0.63)
              ctx.ledges.push([
                ...mix(A[4], p, 0.34),
                w * 0.71,
                w * (0.44 + 0.35 * detail()),
                yaw - side * Math.PI * 0.41,
                choose(detail, palette.green),
              ]);
          }
        }
      }
      for (const rim of ends) {
        for (let i = 0; i < rim.length - 2; i++) if (rim[i + 1] !== rim[i + 2]) b.face(palette.shadow, rim[0], rim[i + 1], rim[i + 2]);
      }
    }
  }
  // Fans of smaller fragments collect in groups below the broken
  // face. Near the water, the base disappears below the tide.
  for (let s = start + 3; s < stop - 2; s += 5 + detail() * 8) {
    const { yaw } = line.at(s),
      cw = cos(yaw),
      aw = sin(yaw);
    const ang = detail() * 0.69;
    const floor = max(low, line.width(s) * 0.5 + 1.55);
    const d = floor + detail() * 1.18 + (line === ctx.road ? 0.17 : 0);
    if (!contact(s, 0.31, 1.16)) continue;
    const size = 0.61 + 0.65 * detail();
    const n = ctx.phone ? 3 : 5;
    for (let j = 0; j < n; j++) {
      const width = size * (1.02 - j * 0.138),
        at = s + j * 0.61 + detail() * 0.24;
      const base = point(at, d + 0.41 * detail(), 0);
      const h = ctx.height(base[0], base[2]);
      if (h < -0.25 || h - base[1] > 5.8) continue;
      const pt = (l, r, y) => [
        base[0] - aw * l * width + side * cw * r * width,
        h + (y + ang * l) * width,
        base[2] - cw * l * width - side * aw * r * width,
      ];
      const root = pt(-1, 0.46, -1.47),
        e = pt(0.86, 0.35, -1.16),
        tip = pt(0.39, -0.46, -0.64),
        toe = pt(-0.85, -0.31, -0.71);
      const top = pt(-0.43, 0.2, 0.64 + detail() * 0.46),
        end = pt(0.83, 0.42, 0.63 * detail() + 0.14),
        ledge = pt(-0.29, -0.46, 0.39);
      const hue = choose(detail, palette.rock);
      b.face(hue, root, top, ledge, toe);
      b.face(choose(detail, palette.rock), tip, toe, ledge, end);
      b.face(palette.shadow, e, tip, end);
      b.face(hue, root, e, end, top);
      b.face(choose(detail, palette.cap), top, end, ledge);
    }
  }
  // Only the columns across the inlet need to hold a distant silhouette
  // on a phone. The road cuts settle back into the parent rock earlier.
  ctx.display('Rock shelves · ' + start, b, ctx.phone && !shore ? 93 : reach, true, true);
}

export function mountains(ctx) {
  const band = (...args) => formation(ctx, ...args);
  band(
    1032,
    1098,
    1,
    moraine,
    [
      [1034, 1054, 1.25, 2.24, 1.1],
      [1046, 1078, 0.41, 3.06, 0.83],
      [1081, 1097, 1.3, 2.44, 1],
      [1039, 1062, 4.1, 2.58, 1.38],
      [1057, 1098, 3.5, 3.24, 1.56],
      [1047, 1096, 7.3, 4.78, 2.4],
      [1055, 1095, 13, 4.96, 2.7],
      [1061, 1071, 19.47, 3.6, 1.8],
      [1077, 1096, 16.48, 3.64, 2.31],
    ],
    { high: 18 },
  );
  band(1073, 1118, -1, moraine, [
    [1073, 1088, 0.82, 3.53, 1.3],
    [1092, 1117, 0.31, 2.79, 1.21],
    [1074, 1102, 4.3, 3.75, 1.83],
    [1098, 1117, 3.55, 2.8, 1.62],
    [1076, 1112, 8.42, 3.99, 2.84],
    [1088, 1107, 13.86, 3.2, 1.54],
  ]);
  // Far shore of the inlet. Keep the bridge, the quay and the entire
  // footprint of the village free. The winter sky meets the cap here.
  const shore = { at: (s, d) => ({ x: s, z: 52 + d, y: 0, yaw: -0.5 * Math.PI }), width: () => 0 };
  band(
    -32,
    42,
    1,
    moraine,
    [
      [-43, 22, 0.21, 3.95, 2.26],
      [-14, 43, 3.6, 3.74, 2.67],
      [-34, 6, 7.41, 4.5, 2.34],
      [-2, 25, 10.2, 4.72, 2.1],
      [23, 42, 8.27, 6.3, 3.4],
    ],
    { line: shore, high: 35, low: 12, scale: 1.12, reach: 148, shore: true },
  );
  band(
    14,
    87,
    1,
    moraine,
    [
      [17, 42, 2.13, 3.12, 1.27],
      [40, 81, 0.86, 3.28, 1.41],
      [21, 59, 7.17, 4.62, 2.13],
      [57, 85, 5.21, 3.77, 1.93],
      [28, 71, 12.61, 4.26, 2.2],
    ],
    { line: ctx.road.lanes.chapel, high: 11, low: 3.58, scale: 1.16 },
  );
  band(
    10,
    45,
    1,
    moraine,
    [
      [12, 43, 0.82, 3.13, 1.52],
      [14, 44, 4.1, 3.21, 1.66],
      [17, 36, 8.33, 3.09, 1.55],
    ],
    { line: ctx.road.lanes.expedition, high: 11 },
  );
  band(
    1465,
    1550,
    -1,
    gneiss,
    [
      [1465, 1492, 0.4, 2.34, 1.26],
      [1494, 1536, 0.2, 1.92, 0.77],
      [1534, 1548, 0.74, 2.26, 0.85],
      [1468, 1519, 3.05, 2.28, 1.11],
      [1518, 1536, 2.49, 1.61, 0.77],
      [1467, 1509, 5.4, 2.14, 1.1],
      [1470, 1484, 8.52, 1.54, 0.61],
    ],
    { high: 9 },
  );
  band(3802, 3861, -1, basalt, [
    [3802, 3824, 0.67, 2.13, 0.77],
    [3827, 3858, 0.13, 2.42, 0.88],
    [3814, 3853, 2.55, 2.32, 1.76],
    [3817, 3849, 5.13, 1.77, 1.27],
    [3831, 3847, 7.44, 2.63, 1.64],
  ]);
  band(
    345,
    455,
    1,
    chalk,
    [
      [350, 370, 2.2, 2.33, 1.47],
      [368, 393, 5.3, 2.54, 1.33],
      [381, 398, 0.88, 2.19, 0.68],
      [393, 451, 8.71, 3.41, 2.2],
      [419, 442, 4.61, 2.74, 1.53],
      [435, 455, 0.71, 2.47, 0.91],
    ],
    { high: 19 },
  );
  band(508, 541, 1, chalk, [
    [511, 524, 0.41, 1.64, 0.66],
    [519, 538, 2.46, 1.68, 0.89],
  ]);
  band(
    1853,
    1884,
    1,
    chalk,
    [
      [1854, 1877, 1.11, 2.56, 1.05],
      [1864, 1884, 4.41, 2.67, 1.27],
      [1872, 1888, 7.1, 2.9, 1.63],
    ],
    { high: 22, low: 8 },
  );
  band(3563, 3674, -1, basalt, [
    [3557, 3571, 0.8, 1.74, 0.62],
    [3607, 3638, 1.11, 2.3, 1.24],
    [3621, 3666, 4.78, 2.68, 1.45],
    [3646, 3672, 0.7, 2.56, 0.98],
  ]);
}
