// The little civilian mail plane above the coastal highway. The painted
// envelopes on its sides are visible each time it banks over the road.
import { rig, tau, amber, red, navy, ivory, shine } from './currents-rig.js';

const { sin, cos, atan2, hypot, atan, PI } = Math;
const sun = 0xffbe24,
  ochre = 0xcf711b,
  blue = 0x154778,
  silver = 0xadb8c4,
  iron = 0x42364b;
const sides = [-1, 1];

export function airmailAt(time, expanded = true) {
  const u = (time - 10) * 0.44 + PI;
  const dx = -18 * sin(u),
    dz = 23 * cos(u);
  const y = 39.8 + 1.98 * sin(2 * u + 0.74);
  return {
    x: (expanded ? 272 : 137) + 18 * cos(u),
    y,
    z: 12 + 23 * sin(u),
    yaw: atan2(-dx, -dz),
    pitch: atan2(3.96 * cos(2 * u + 0.74), hypot(dx, dz)),
    bank: -atan((18 * 23 * 0.44 ** 2) / (hypot(dx, dz) * 9.81)),
  };
}

export function airmail(kit) {
  const b = rig(kit, 'The mail plane over the headland', true);
  const { oval, skin, local, rod, wire, hinge, block, face } = b;
  const stations = [
    [-2.17, 0.64, 0.68, 0],
    [-1.96, 0.67, 0.7, -0.02],
    [-1.33, 0.678, 0.69, -0.024],
    [-0.74, 0.658, 0.67, -0.032],
    [0.1, 0.596, 0.573, -0.028],
    [1, 0.476, 0.483, -0.012],
    [2.35, 0.331, 0.352, 0.025],
    [3.61, 0.174, 0.214, 0.09],
    [4.19, 0.044, 0.125, 0.11],
  ];
  const ribs = stations.map(([z, w, h, y]) =>
    Array.from({ length: 20 }, (_, j) => [w * cos((j * tau) / 20), y + h * sin((j * tau) / 20), z]),
  );
  skin(ribs, (i, j) => (j === 0 || j === 9 ? ivory : j > 9 ? blue : i === 0 ? ochre : sun));
  for (const i of [0, 1, 2, 4, 6]) wire([...ribs[i], ribs[i][0]], 0.012, i === 0 ? iron : ochre, 3);
  // Circular engine fairing and the nine cylinders tucked inside the rim.
  rod([0, 0, -2.16], [0, 0, -2.532], 0.69, blue, 20, 0.712);
  rod([0, 0, -2.53], [0, 0, -2.63], 0.719, red, 20);
  rod([0, 0, -2.63], [0, 0, -2.654], 0.657, iron, 20);
  for (let i = 0; i < 9; i++)
    local([0, 0, -2.631], 0, 0, (tau * i) / 9, () => {
      rod([0, 0.216, 0], [0, 0.563, 0], 0.102, silver, 7, 0.124);
      for (let j = 0; j < 4; j++) {
        const y = 0.34 + j * 0.067;
        rod([0, y, 0], [0, y + 0.031, 0], 0.129, navy, 7);
      }
      rod([-0.052, 0.18, -0.14], [-0.136, 0.51, -0.128], 0.021, silver, 4);
    });
  rod([0, 0, -2.62], [0, 0, -2.851], 0.249, silver, 14, 0.216);
  oval([0, 0, -2.892], [0.212, 0.212, 0.24], red, 14, 7);
  const propeller = hinge([0, 0, -2.89], () => {
    for (const sign of sides) {
      const blade = [
        [0.132, 0.064],
        [0.483, 0.123],
        [1.16, 0.085],
        [1.31, 0.058],
        [1.334, 0.001],
      ];
      skin(
        blade.map(([y, w]) =>
          Array.from({ length: 6 }, (_, j) => [
            sign * (w * cos((j * tau) / 6) + y * 0.04),
            sign * y,
            -2.89 + w * 0.3 * sin((j * tau) / 6),
          ]),
        ),
        (i) => (i < 2 ? iron : ivory),
      );
    }
  });
  // Airfoils with a rounded nose, cambered top and narrow trailing edge.
  function wing(y, z, halfSpan, chord, upper) {
    const section = [
      [0, 0],
      [0.03, 0.052],
      [0.13, 0.087],
      [0.29, 0.091],
      [0.69, 0.055],
      [1, 0],
      [0.54, -0.024],
      [0.13, -0.031],
    ];
    for (const sign of sides) {
      const widths = [0, 0.12, 0.45, 0.62, 0.73, 0.81, 0.87, 0.95, 0.986, 1];
      const leaf = widths.map((f, i) => {
        const size = (1 - f * 0.14) * (i === 9 ? 0.17 : i === 8 ? 0.72 : 1);
        return section.map(([u, h]) => [sign * halfSpan * f, y + 0.21 * f + h * chord * size, z + (u - 0.5) * chord * size + f * 0.13]);
      });
      skin(leaf, (i, j) => (i === 6 ? ivory : i === 5 || i >= 7 ? red : j === 0 ? ochre : j === 4 && i >= 2 ? amber : sun));
      for (const i of [1, 2, 3, 4, 7]) wire(leaf[i].slice(0, 6), 0.009, ochre, 3);
      const step = (f, q) => [sign * halfSpan * f, y + 0.21 * f + q * 0.081, z + f * 0.13];
      wire([step(0.42, 1), step(0.67, 1), step(0.86, 1)], 0.012, iron, 3);
      oval([sign * halfSpan, y + 0.223, z + 0.12], [0.094, 0.054, 0.078], shine(upper ? (sign < 0 ? red : 0x3ad498) : ivory), 7, 4);
    }
  }
  wing(1.16, -1.31, 5.38, 1.47, true);
  wing(-0.54, -0.92, 4.96, 1.35, false);
  for (const side of sides) {
    for (const u of [-0.43, 0.43]) {
      const top = [side * 3.61, 1.29, -1.21 + u],
        foot = [side * 3.44, -0.38, -0.82 + u];
      rod(foot, top, 0.06, navy, 6);
      rod([side * 0.39, 0.387, -0.96 + u], [side * 0.93, 1.16, -1.21 + u], 0.049, iron);
      rod([side * 0.59, -0.53, -0.92 + u], top, 0.015, silver, 3);
      rod([side * 0.96, 1.16, -1.31 + u], foot, 0.015, silver, 3);
      rod(foot, [top[0], top[1], -1.21 - u], 0.019, silver, 3);
    }
    // The sprung undercarriage, spoked wheels and tail skid.
    const axle = [side * 1.037, -1.41, -1.29];
    rod([side * 0.42, -0.34, -1.87], axle, 0.073, iron);
    rod([side * 0.39, -0.38, -0.14], axle, 0.064, iron);
    rod([0, -1.41, -1.29], axle, 0.052, silver);
    rod([side * 0.94, -1.41, -1.29], [side * 1.156, -1.41, -1.29], 0.359, 0x26263c, 14);
    rod([side * 1.156, -1.41, -1.29], [side * 1.181, -1.41, -1.29], 0.226, red, 14);
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      rod([side * 1.208, -1.41, -1.29], [side * 1.18, -1.41 + 0.22 * cos(a), -1.29 + 0.22 * sin(a)], 0.014, silver, 3);
    }
    const badge = (x, y) => [side * (0.416 - 0.108 * x), -0.094 + y, 1.61 + x];
    face(ivory, badge(-0.3, -0.14), badge(-0.3, 0.14), badge(0.3, 0.14), badge(0.3, -0.14));
    for (const s of sides) rod(badge(0.3 * s, 0.14), badge(0, -0.057), 0.022, red, 4);
  }
  rod([0, -0.06, 3.45], [0, -0.61, 3.96], 0.054, iron);
  rod([-0.072, -0.58, 3.98], [0.072, -0.58, 3.98], 0.134, 0x241e3a, 9);
  // Rudder and elevators in the colors of an airmail envelope.
  oval([0, 0.148, 3.37], [1.74, 0.073, 0.622], sun, 18, 6);
  oval([0, 0.586, 3.65], [0.097, 0.875, 0.632], red, 18, 6);
  for (let i = 0; i < 3; i++) block([0, 0.527 + i * 0.229, 3.85], [0.199, 0.149, 0.753 - i * 0.053], i % 2 ? blue : ivory);
  oval([0, 1.453, 3.65], [0.06, 0.06, 0.06], shine(red), 6, 3);

  // Pilot, goggles and a silk scarf streaming back over the cockpit coaming.
  oval([0, 0.527, 0.159], [0.426, 0.094, 0.584], iron, 15, 5);
  oval([0, 0.646, 0.256], [0.28, 0.218, 0.241], 0x8b5037);
  oval([0, 0.92, 0.229], [0.207, 0.211, 0.198], 0x61302c, 10, 6);
  oval([0, 0.884, 0.123], [0.176, 0.163, 0.149], 0xe5a076, 9, 6);
  for (const s of sides) {
    oval([s * 0.083, 0.939, -0.005], [0.091, 0.074, 0.048], amber);
    oval([s * 0.083, 0.939, -0.037], [0.073, 0.058, 0.031], 0x6a95aa);
    face(0x8fcdda, [s * 0.39, 0.566, -0.13], [0, 0.547, -0.433], [0, 0.853, -0.296], [s * 0.251, 0.767, -0.114]);
    rod([0, 0.853, -0.296], [s * 0.251, 0.767, -0.114], 0.016, ivory);
  }
  oval([0, 0.754, 0.219], [0.236, 0.075, 0.23], red);
  const scarf = hinge([0, 0.759, 0.37], () => {
    const rows = Array.from({ length: 10 }, (_, i) => {
      const h = 0.769 + 0.067 * sin(1.14 * i),
        v = 0.35 + i * 0.134;
      return [
        [0.071, h, v],
        [-0.065, h + 0.044 * sin(0.75 * i), v],
      ];
    });
    skin(rows, (j) => (j === 7 ? ivory : red), false);
  });
  return b.finish(6.8, 122, (t) => {
    const { x, y, z, yaw, pitch, bank } = airmailAt(t, kit.stage.ground.info.road.length > 4800);
    b.place(x, y, z, yaw, pitch, bank, 0.87);
    propeller(0, 0, 31.3 * t);
    scarf(0.144 * sin(3.65 * t), 0.127 * cos(6.74 * t));
  });
}
