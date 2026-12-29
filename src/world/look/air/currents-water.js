// The harbor moorings and the stretch of unbroken water west of the sauna.
import { rig, tau, amber, red, navy, ivory, shine } from './currents-rig.js';

const { cos, sin, PI, atan2 } = Math;
const tar = 0x302842,
  cedar = 0xa75b31,
  teak = 0xe49c57,
  silver = 0xd6e7eb;
const port = [-1, 1];

// A gaff-rigged cutter with a short bowsprit. The stations are
// longitudinal distance, half beam, sheer and depth of keel in metres.
export function cutter(kit, x, z, heading, size, stripe = red) {
  const b = rig(kit, 'A cutter waiting for the tide');
  const { face, skin, block, rod, wire, oval, local, hinge } = b;
  const stations = [
    [-4.28, 0.02, 1.12, -0.04],
    [-3.6, 0.54, 1, -0.42],
    [-2.45, 1.03, 0.89, -0.97],
    [-1, 1.29, 0.81, -1.26],
    [0.55, 1.35, 0.79, -1.22],
    [1.85, 1.22, 0.87, -0.89],
    [3.02, 0.91, 0.98, -0.22],
    [3.64, 0.63, 1.11, 0.16],
  ];
  for (const sign of port) {
    const planks = [stripe, stripe, navy, 0x284565, navy, 0x345277, ivory, cedar, teak];
    const hull = stations.map(([u, w, y, low]) =>
      [
        [0.03, low],
        [0.39, low * 0.68],
        [0.69, 0.07],
        [0.79, 0.19],
        [0.86, 0.34],
        [0.93, 0.48],
        [0.97, y - 0.21],
        [1, y - 0.12],
        [1.005, y],
        [1, y + 0.064],
      ].map(([k, h]) => [sign * k * w, h, u]),
    );
    skin(hull, (_, i) => planks[i], false);
    const transom = hull.at(-1);
    skin([transom, transom.map(([, h, u]) => [0, h, u])], (_, i) => planks[i], false);
    const deck = stations.map(([u, w, y]) => [0, 0.86, u]);
    skin([deck, hull.map((row) => row.at(-1))], 0xd89960, false);
    wire(
      hull.map((row) => row.at(-1)),
      0.047,
      ivory,
    );
    const lifeline = stations.map(([u, w, y]) => [sign * w, y + 0.61, u]);
    lifeline.forEach((p, i) => rod(hull[i].at(-1), p, 0.023, silver));
    wire(lifeline, 0.015, silver);
    for (const u of [-1.24, -0.4, 0.44, 1.28]) {
      const beam = 1.34 - 0.058 * u * u;
      rod([sign * beam, 0.59, u], [sign * (beam + 0.072), 0.59, u], 0.122, amber, 10);
      rod([sign * (beam + 0.072), 0.59, u], [sign * (beam + 0.09), 0.59, u], 0.089, tar, 10);
    }
    for (const u of [-1.9, 1.82]) {
      const beam = sign * 1.32;
      rod([beam, 1.45, u], [beam, 0.81, u], 0.025, ivory);
      oval([beam, 0.72, u], [0.128, 0.34, 0.135], silver, 8, 6);
      oval([beam, 0.95, u], [0.11, 0.079, 0.115], navy);
    }
    for (const u of [-1.65, 0.65]) rod([0, 8.74, -0.79], [sign * 1.25, 0.93, u], 0.022, tar);
  }

  // The cabin with two skylights, brass-rimmed windows, roof rails and hatch.
  block([0, 1.16, 0.51], [1.7, 0.71, 2.56], ivory);
  block([0, 1.58, 0.51], [1.9, 0.15, 2.73], cedar);
  block([0, 1.67, 0.51], [1.8, 0.05, 2.56], ivory);
  for (const u of [-0.32, 0.29, 0.9, 1.51]) {
    block([0, 1.29, u], [1.726, 0.32, 0.46], teak);
    block([0, 1.29, u], [1.742, 0.26, 0.39], 0x37688a);
  }
  for (const sign of port) {
    block([sign * 0.39, 1.72, 0.44], [0.59, 0.065, 0.87], teak);
    block([sign * 0.39, 1.76, 0.44], [0.5, 0.018, 0.77], 0x497c9c);
    rod([sign * 0.86, 1.79, -0.54], [sign * 0.86, 1.79, 1.54], 0.041, amber);
    block([sign * 0.94, 1.65, -0.7], [0.12, 0.17, 0.21], shine(sign < 0 ? red : 0x11b97a));
  }
  block([0, 1.24, 1.816], [0.69, 0.64, 0.085], cedar);
  for (let i = 0; i < 5; i++) block([0, 1 + 0.108 * i, 1.87], [0.57, 0.046, 0.04], teak);
  local([0, 1.34, 3.54], 0, 0, 0, () => {
    const p = (a) => [0.39 * cos(a), 0.39 * sin(a), 0.06];
    for (let i = 0; i < 24; i++) rod(p((tau * i) / 24), p((tau * (i + 1)) / 24), 0.085, i % 6 < 2 ? ivory : stripe);
  });
  rod([0, 0.95, -3.24], [0, 1.26, -5.32], 0.089, teak);
  rod([0, 0.8, -0.88], [0, 9.9, -0.82], 0.113, cedar, 9, 0.052);
  rod([0, 1.24, -5.27], [0, 9.64, -0.82], 0.024, ivory);
  rod([0, 9.64, -0.82], [0, 1.12, 3.58], 0.023, tar);
  oval([0, 9.91, -0.82], [0.12, 0.13, 0.12], shine(amber));
  // Billow between the luff and leech. Narrow seams follow the bolt ropes.
  function canvas(sail, bands, jib) {
    const rows = Array.from({ length: bands + 1 }, (_, j) => Array.from({ length: 8 }, (_, i) => sail(i / 7, j / bands)));
    skin(rows, (j) => (j % 5 === 1 || j === bands - 1 ? stripe : j % 2 ? 0xfff6e9 : 0xf8dfbc), false);
    for (const row of rows) wire(row, 0.014, jib ? 0xb98464 : 0xd4b48c, 3);
    for (const i of [0, 7])
      wire(
        rows.map((r) => r[i]),
        0.024,
        ivory,
      );
    wire(rows[0], jib ? 0.038 : 0.07, teak);
    if (!jib) wire(rows.at(-1), 0.056, teak);
  }
  canvas(
    (u, v) => [
      0.16 + (1 - v * 0.73) * (u + 0.61 * sin(PI * u)),
      2.39 + v * 5.74 + u * (0.31 + v * 1.05),
      -0.81 + u * (4.33 - 2.66 * v),
    ],
    11,
    false,
  );
  canvas(
    (u, v) => [
      0.09 + 0.43 * sin(PI * u) * (1 - v),
      1.66 + v * 7.14 + 0.51 * (1 - v) * u,
      -4.92 + v * 3.89 + 3.66 * u * (1 - 0.966 * v),
    ],
    9,
    true,
  );
  const pennant = hinge([0, 9.68, -0.82], () => {
    for (const i of [0, 1, 2]) {
      const v = i / 3;
      const sew = (w, h) => [0.2 * sin(w * 6), 9.68 - h * (1 - w) * 0.49, -0.82 + w * 1.57];
      face(i === 1 ? ivory : stripe, sew(v, 0), sew(v, 1), sew(v + 1 / 3, 1), sew(v + 1 / 3, 0));
    }
  });
  // A painter runs from the open bow to the eye on a small striped buoy.
  // The water touches the floating parts at slightly different times.
  const buoy = hinge([0, 0, -7.14], () => {
    oval([0, 0.017, -7.14], [0.437, 0.438, 0.437], stripe, 12, 8);
    rod([0, 0.051, -7.14], [0, 0.164, -7.14], 0.443, ivory, 12, 0.423);
    rod([0, 0.359, -7.14], [0, 0.48, -7.14], 0.197, tar, 10);
    wire(
      Array.from({ length: 13 }, (_, i) => [0, 0.59 + 0.133 * sin((i * tau) / 12), -7.14 + 0.125 * cos((i * tau) / 12)]),
      0.023,
      amber,
      5,
    );
  });
  wire(
    Array.from({ length: 12 }, (_, i) => {
      const u = i / 11;
      return [0.098 * sin(PI * u), 0.92 - 0.31 * u - 0.44 * sin(PI * u), -4.02 - 3.01 * u];
    }),
    0.024,
    ivory,
  );
  const wavelets = port.map((s) =>
    hinge([s, 0.045, -0.66], () => {
      for (let i = 0; i < 14; i++) {
        const u = -3.55 + i * 0.434;
        const p = (v, w) => [s * (1.19 - 0.057 * v * v + w), 0.064, v];
        face(i % 4 ? 0xb4dbe5 : ivory, p(u, 0.06), p(u + 0.071, 0.146), p(u + 0.355, 0.08), p(u + 0.191, 0.013));
      }
    }),
  );
  return b.finish(14, 128, (t) => {
    const a = t + z;
    b.place(
      x + 1.28 * cos(0.17 * a),
      0.058 * sin(1.54 * a),
      z + 0.81 * sin(0.17 * a),
      heading + 0.079 * sin(0.23 * a),
      0.02 * sin(1.79 * a),
      0.053 * sin(1.34 * a),
      size,
    );
    pennant(0.24 * sin(a * 4.02), 0.12 * sin(a * 5), 0);
    buoy(0, 0.065 * cos(2.54 * a), 0.09 * sin(a), 0, 0.029 * cos(1.8 * a) - 0.127 * sin(1.79 * a));
    wavelets.forEach((wave, j) => wave(0, 0, 0, 0.128 * sin(j + 1.47 * a), 0.041 * cos(a * 2.26 - j), 0.29 * sin(0.76 * a)));
  });
}

// Whooper swans. The black-and-yellow wedge of the bill, upright neck and
// fingers of the folded wing remain recognizable in front of the night water.
export function swan(kit, phase, size) {
  const b = rig(kit, 'Whooper swan in the inlet');
  const { face, skin, oval, hinge } = b;
  const pearl = 0xfffafa,
    ice = 0xcfdfed;
  oval([0, 0.171, 0], [0.342, 0.301, 0.683], pearl, 12, 8);
  oval([0, 0.263, 0.53], [0.204, 0.136, 0.369], ice);
  for (const side of port) {
    for (let i = 0; i < 8; i++) {
      const u = i / 8;
      const x = side * (0.304 - u * 0.17),
        y = 0.23 + 0.24 * u,
        z = 0.18 + u * 0.15;
      b.local([x, y, z], side * 0.089, -0.13 - 0.24 * u, 0, () =>
        oval([0, 0, 0], [0.069, 0.086, 0.465 - 0.08 * u], i % 2 ? pearl : 0xeaf1fd, 8, 4),
      );
    }
  }
  const neck = hinge([0, 0.318, -0.443], () => {
    const path = [
      [0.2, -0.41, 0.17],
      [0.46, -0.49, 0.106],
      [0.68, -0.44, 0.072],
      [0.85, -0.41, 0.064],
      [1.04, -0.445, 0.067],
      [1.134, -0.526, 0.089],
      [1.15, -0.603, 0.091],
    ];
    skin(
      path.map(([y, z, w]) => Array.from({ length: 10 }, (_, i) => [w * cos((tau * i) / 10), y, z + w * sin((tau * i) / 10)])),
      pearl,
    );
    oval([0, 1.143, -0.593], [0.097, 0.106, 0.159], pearl, 10, 6);
    oval([0, 1.089, -0.768], [0.058, 0.057, 0.127], amber);
    oval([0, 1.067, -0.849], [0.059, 0.041, 0.087], tar);
    for (const s of port) {
      oval([s * 0.076, 1.158, -0.674], [0.018, 0.019, 0.02], tar, 6, 3);
      face(amber, [s * 0.08, 1.141, -0.67], [s * 0.067, 1.103, -0.761], [s * 0.087, 1.102, -0.655]);
    }
  });
  // The ripples are flecks, so the painted water breaks through between them.
  const ripples = [];
  for (let j = 0; j < 3; j++)
    ripples.push(
      hinge([0, 0.047, -0.29], () => {
        for (const s of port)
          for (let i = 0; i < 10; i++) {
            const p = (u, w) => [s * (0.11 + 0.31 * sin(u * 1.69) + u * 0.13 + w), 0.054, -0.48 + u * 1.63];
            const u = i / 10;
            face(i % 2 ? 0x8cc8de : pearl, p(u, 0), p(u + 0.03, 0.037), p(u + 0.082, 0.008), p(u + 0.06, -0.016));
          }
      }),
    );
  return b.finish(3.6, 62, (t) => {
    const a = 0.21 * t + phase;
    const x = -20.75 + 2.31 * cos(a),
      z = 42.75 + 3.16 * sin(a);
    b.place(x, 0.026 + 0.016 * sin(a * 9), z, atan2(2.31 * sin(a), -3.16 * cos(a)), 0.03 * sin(a * 6), 0.03 * cos(a * 7), size);
    const dip = Math.max(0, cos(1.6 * a)) ** 11;
    neck(0.36 * sin(a * 3.2), -0.09 + 0.13 * cos(a * 5) * (1 - dip) - 1.33 * dip);
    ripples.forEach((ring, j) => {
      const life = (t * 0.37 + j / 3) % 1;
      ring(0, 0, 0, 0, -0.041 * life ** 2, 0.47 * life, 0.78 + 0.85 * life);
    });
  });
}
