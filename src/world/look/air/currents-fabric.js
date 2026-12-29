// Wind-shaped fabric. On the kites each bow follows the one above it.
// The two balloons share a pattern but have separate fabrics and trim.
import { rig, tau, amber, red, navy, ivory, shine } from './currents-rig.js';
const { cos, sin, PI } = Math;
const flax = 0xd6a765,
  wicker = 0xa6602e,
  line = 0x624436;

export function balloon(kit, [x, y, z], scale, shift, colors) {
  const b = rig(kit, 'A balloon in the morning air', true);
  const { rod, face, skin, block, oval, wire, hinge } = b;
  // A weave of gores, scalloped by pressure between the load tapes.
  const profile = [
    [3.7, 0.93],
    [4.5, 1.24],
    [5.43, 1.83],
    [6.64, 2.86],
    [7.73, 3.73],
    [8.8, 4.41],
    [9.98, 4.86],
    [11.36, 5.08],
    [12.59, 4.93],
    [13.52, 4.61],
    [14.47, 3.88],
    [15.18, 2.85],
    [15.59, 1.66],
    [15.79, 0.62],
    [15.81, 0.005],
  ];
  const panels = 16;
  const cloth = (i, j) => {
    const [h, radius] = profile[j];
    const a = (tau * i) / panels;
    const r = radius * (1 + 0.038 * sin(PI * (i % 1)));
    return [r * cos(a), h, r * sin(a)];
  };
  const rows = profile.map((_, j) => Array.from({ length: 4 * panels }, (_, i) => cloth(i / 4, j)));
  skin(rows, (j, i) => {
    const panel = Math.floor(i / 4);
    if (j === 0 || j === 12) return colors[3];
    if (j === 2 || j === 10) return ivory;
    if (j === 5 || j === 6) return colors[0];
    return colors[panel % 4];
  });
  for (let i = 0; i < panels; i++) {
    wire(
      profile.slice(0, -1).map((_, j) => cloth(i, j)),
      0.021,
      i % 2 ? ivory : flax,
      3,
    );
    const middle = cloth(i + 0.5, 6);
    const corner = (u, v) => {
      const [a, h, c] = cloth(i + u, 6 + v);
      return [a * 1.022, h, c * 1.022];
    };
    face(i % 2 ? ivory : amber, corner(0.5, -1), corner(0.08, 0), corner(0.5, 1), corner(0.92, 0));
    if (i % 2) {
      const ring = cloth(i, 0);
      rod([ring[0] * 0.85, 1.83, ring[2] * 0.85], ring, 0.019, line);
    }
    if (i % 4 === 0) oval(middle, [0.053, 0.08, 0.053], amber, 5, 3);
  }
  // Wicker basket with pleated sacks and fuel cylinders on the inside.
  block([0, 0.44, 0], [1.76, 0.99, 1.76], wicker);
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const c = j % 2 ? 0xba7437 : 0xce874a;
      block([sign * 0.89, j * 0.129 + 0.09, 0], [0.056, 0.108, 1.8], c);
      block([0, j * 0.129 + 0.09, sign * 0.89], [1.8, 0.108, 0.056], c);
    }
    for (let i = -2; i <= 2; i++) {
      block([sign * 0.92, 0.46, i * 0.36], [0.047, 0.92, 0.06], flax);
      block([i * 0.36, 0.46, sign * 0.92], [0.06, 0.92, 0.047], flax);
    }
    for (const side of [-1, 1]) {
      const at = [sign * 0.83, 1.85, side * 0.83];
      rod([sign * 0.86, 0.12, side * 0.86], at, 0.052, line);
      rod(at, [-at[0], at[1], at[2]], 0.04, line);
      rod([sign * 0.86, 0.96, side * 0.86], [sign * 0.86, 0.96, -side * 0.86], 0.083, line);
      rod(at, [at[0], at[1], -at[2]], 0.04, line);
      rod([sign * 0.86, 0.96, side * 0.86], [-sign * 0.86, 0.96, side * 0.86], 0.083, line);
      rod(at, [0, 1.85, 0], 0.042, line);
      oval([sign * 1.05, 0.51, side * 0.48], [0.21, 0.32, 0.23], 0xf5bd75, 7, 5);
      rod([sign * 1.05, 0.77, side * 0.48], [sign * 0.87, 0.95, side * 0.48], 0.037, line);
      rod([sign * 0.54, 0.92, side * 0.45], [sign * 0.54, 1.29, side * 0.45], 0.175, 0x7f98a2, 9);
    }
  }
  rod([0, 1.71, 0], [0, 2.03, 0], 0.29, navy, 11, 0.39);
  rod([0, 2.04, 0], [0, 2.17, 0], 0.392, 0xe49348, 11);
  const flame = hinge([0, 2.19, 0], () => {
    oval([0, 2.87, 0], [0.265, 0.72, 0.265], shine(0xff8c23), 7, 5);
    oval([0, 2.51, 0], [0.29, 0.42, 0.29], shine(0xffdf77), 7, 5);
  });
  return b.finish(19 * scale, 159, (t) => {
    const a = 0.078 * t + shift;
    b.place(
      x + 3.6 * sin(a),
      y + 1.46 * cos(1.03 * a),
      z + 2.24 * cos(a * 0.88),
      0.46 * sin(0.73 * a),
      0.037 * sin(2.24 * a),
      0.061 * cos(1.67 * a),
      scale,
    );
    const heat = Math.max(0, sin(6 * a)) ** 6;
    flame(0, 0, 0, 0, 0, 0, 0.062 + heat * (1.14 + 0.06 * cos(13 * t)));
  });
}

// The tether is drawn in a plane leaning downwind. It leads to a cross spar
// with a cambered sail. The tail has a travelling wave of its own.
export function kite(kit, [x, y, z], scale, atDawn = false) {
  const b = rig(kit, 'A kite riding the breeze', true);
  const { face, rod, wire, hinge } = b;
  const high = 8.98,
    reach = 9.87;
  const ferrule = [0, high, -reach];
  const lineEnd = [0, 0.8, 0];
  const links = [];
  let sail;
  const blue = atDawn ? 0x466995 : 0x087f99;
  const yellow = atDawn ? 0xf3d390 : amber;
  const scarlet = atDawn ? ivory : red;
  const string = hinge(lineEnd, () => {
    wire(
      Array.from({ length: 18 }, (_, j) => {
        const u = j / 17;
        return [0, 0.8 + (high - 0.8) * u - 0.76 * sin(PI * u), -reach * u];
      }),
      0.015,
      ivory,
      3,
    );
    sail = hinge(ferrule, () => {
      const p = (a, h, k = 0) => [a, high + h, -reach - 0.72 + k];
      const corners = [p(0, 1.36), p(1.22, 0.25, -0.14), p(0, -1.56), p(-1.22, 0.25, -0.14)];
      const center = p(0, 0.25, 0.24);
      for (let i = 0; i < 4; i++) {
        const a = corners[i],
          c = corners[(i + 1) % 4];
        face([scarlet, yellow, blue, ivory][i], a, center, c);
        rod(a, c, 0.025, navy, 4);
        rod(a, center, 0.021, flax, 4);
        rod(a, ferrule, 0.012, ivory, 3);
      }
      // A stitched compass, the same four rays showing through from the back.
      for (const side of [-1, 1]) {
        const q = (j) => {
          const a = (j * PI) / 8,
            d = j % 2 ? 0.19 : j % 4 ? 0.35 : 0.65;
          const u = d * cos(a),
            v = d * sin(a);
          const depth = 0.24 - (0.38 * Math.abs(u)) / 1.22 - (0.24 * Math.abs(v)) / (v > 0 ? 1.11 : 1.81);
          return p(u, 0.25 + v, depth + 0.015 * side);
        };
        for (let i = 0; i < 16; i++) {
          face(i % 2 ? ivory : navy, p(0, 0.25, 0.24 + 0.015 * side), q(i), q(i + 1));
        }
      }
      function tail(j) {
        if (j === 13) return;
        const h = -1.56 - j * 0.415,
          end = h - 0.415;
        links[j] = hinge(p(0, h), () => {
          face(j % 2 ? ivory : scarlet, p(-0.043, h), p(0.043, h), p(0.043, end), p(-0.043, end));
          if (j % 2)
            for (const s of [-1, 1]) {
              face(
                [blue, scarlet, yellow][j % 3],
                p(0, end),
                p(s * 0.18, end + 0.14),
                p(s * 0.26, end + 0.016),
                p(s * 0.28, end - 0.095),
              );
            }
          tail(j + 1);
        });
      }
      tail(0);
    });
  });
  rod([0, -0.42, 0], lineEnd, 0.062, line);
  return b.finish(18 * scale, 75, (t, wind) => {
    const a = t * 0.83 + x;
    b.place(x, y, z, -1.063, 0, 0, scale);
    string(0.135 * sin(a * 0.61), 0.024 * wind + 0.046 * cos(a));
    sail(0.27 * sin(1.24 * a), -0.43 + 0.091 * cos(a), 0.29 * sin(a * 1.08));
    for (let i = 0; i < links.length; i++) {
      const w = a * 3.35 - i * 0.69;
      links[i](0.081 * sin(0.71 * w), (i === 0 ? 1.01 : 0.016) + 0.17 * sin(w), 0.17 * cos(0.92 * w));
    }
  });
}
