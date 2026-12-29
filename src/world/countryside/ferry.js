// The little red-trimmed passenger service. A double-ended harbour launch
// shuttles between two landings. Its coastal sister travels beyond the point.
import * as T from 'three';
import { rig, shine, navy, red, amber, ivory, tau } from '../look/air/currents-rig.js';

const { sin, cos, atan2 } = Math;
// The return trip rounds a shallow shoal opposite the timber quay. Both
// ends of the hull must clear the bank as the launch passes the headland.
const sound = new T.CatmullRomCurve3(
  [
    [-146, -201],
    [-138, -201.4],
    [-130, -199.25],
    [-123, -196.91],
    [-110, -195.4],
    [-92, -191],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
);
export function ferryAt(t) {
  const a = ((t - 862) * tau) / 200,
    east = -sin(a);
  return [-252 + 57 * east - 11 * Math.max(0, east) ** 2, 1.25, -214 - 4 * sin(0.5 * a)];
}

const wood = 0xb16c45,
  white = 0xfff8ec,
  glass = 0x4d7883,
  blue = 0x245078,
  teal = 0x128886;
export function ferry(kit, sea = false) {
  const b = rig(kit, sea ? 'The coastal ferry' : 'The harbour launch');
  const { skin, rod, block, oval, face, hinge } = b;
  const whitewater = shine(0xe0f8fd, 0.15);
  const sides = [-1, 1],
    width = (z) => 1.17 * (1 - 0.15 * (z / 4) ** 2 - 0.81 * (z / 4) ** 6);
  const section = (z, w) =>
    [
      [-1.015, 0.99],
      [-1, 0.82],
      [-1, 0.75],
      [-0.986, 0.67],
      [-0.941, 0.18],
      [-0.88, 0.11],
      [-0.75, -0.33],
      [0.75, -0.33],
      [0.88, 0.11],
      [0.941, 0.18],
      [0.986, 0.67],
      [1, 0.75],
      [1, 0.82],
      [1.015, 0.99],
    ].map(([u, y]) => [u * w, y + 0.12 * (z / 4) ** 4, z]);
  const stations = [-4, -3.86, -3.63, -3.21, -2.53, -1.5, 0, 1.5, 2.53, 3.21, 3.63, 3.86, 4];
  const rings = stations.map((z) => section(z, width(z)));
  skin(rings, (_, i) => [white, navy, teal, blue, ivory, red, red, red, ivory, blue, teal, navy, white, wood][i]);
  // A raised oak passenger saloon, with a narrow way along both sides.
  block([0, 1.27, 0.07], [1.84, 0.63, 5.34], white);
  block([0, 1.61, 0.07], [1.9, 0.068, 5.39], red);
  block([0, 2.48, 0.07], [2.15, 0.085, 5.68], navy);
  block([0, 2.565, 0.07], [2.17, 0.089, 5.7], white);
  block([0, 2.62, 0.07], [1.91, 0.063, 5.56], ivory);
  for (const s of sides) {
    block([0.896 * s, 2.03, 0.07], [0.09, 0.795, 5.35], wood);
    block([0, 2.02, 0.07 + 2.642 * s], [1.84, 0.83, 0.08], wood);
    for (let j = -1; j < 2; j++) block([j * 0.569, 2.047, 0.07 + 2.69 * s], [0.518, 0.66, 0.044], shine(glass, 0.24));
    for (let j = 0; j < 7; j++) {
      const z = j * 0.747 - 2.18;
      block([s * 0.94, 2.047, z], [0.04, 0.678, 0.634], shine(j % 3 ? glass : 0x89b1ae, 0.24));
      if (!sea) {
        face(
          0xa1c2c3,
          [s * 0.963, 1.709, z + 0.126],
          [s * 0.963, 2.384, z - 0.277],
          [s * 0.963, 2.384, z - 0.181],
          [s * 0.963, 1.709, z + 0.238],
        );
        block([s * 0.966, 2.097, z], [0.039, 0.024, 0.649], ivory);
        rod([s * 1.07, 0.88, z], [s * 1.12, 0.47, z], 0.094, j % 3 ? white : red, 6, 0.088);
      }
    }
    for (let i = -2; i < 3; i++) {
      const z = i * 1.027;
      rod([s * 1.106, 0.464, z], [s * 1.153, 0.464, z], 0.094, brass, 7);
    }
    for (const end of sides) {
      const p = (z, h) => [s * 0.919 * width(z), h + 0.125 * (z / 4) ** 4, z * end];
      for (let j = 0; j < 5; j++) {
        const z = 2.68 + j * 0.246;
        rod(p(z, 0.966), p(z, 1.62), 0.032, white, 4);
        for (const h of [1.34, 1.62]) rod(p(z, h), p(z + 0.246, h), 0.028, ivory, 4);
      }
      rod([s * 0.814, 2.6, 2.514 * end], [s * 0.814, 2.76, 2.514 * end], 0.087, shine(s === end ? red : teal), 7);
    }
    // Pair of cork life rings lashed to the wheelhouse roof.
    const ring = (a) => [0.586 * s + 0.32 * cos(a), 2.727, -1.48 + 0.32 * sin(a)];
    for (let j = 0; j < 16; j++) rod(ring((j * tau) / 16), ring(((j + 1) * tau) / 16), 0.085, j % 4 ? red : ivory, 5);
  }
  for (const s of sides) {
    const z = s * 3.33;
    block([0, 1.155, z], [0.95, 0.065, 0.322], oak);
    for (const e of sides) block([e * 0.331, 1.024, z], [0.1, 0.285, 0.215], navy);
    oval([0, 1.294, z], [0.108, 0.117, 0.1], shine(ivory), 6, 4);
  }
  // Brass vents, a squat stack, lookout cabin and the company pennant.
  rod([0, 2.55, 0.36], [0, 3.55, 0.43], 0.31, navy, 12, 0.25);
  rod([0, 3.012, 0.406], [0, 3.34, 0.421], 0.31, red, 12, 0.296);
  rod([0, 3.02, 0.404], [0, 3.071, 0.406], 0.326, ivory, 12);
  rod([0, 3.501, 0.43], [0, 3.62, 0.43], 0.305, navy, 12);
  for (const s of sides) {
    rod([s * 0.543, 2.64, 1.68], [s * 0.543, 3, 1.68], 0.075, brass, 6);
    rod([s * 0.543, 2.99, 1.67], [s * 0.543, 2.99, 1.867], 0.086, brass, 7, 0.14);
  }
  block([0, 2.827, -0.54], [1.13, 0.52, 0.67], white);
  block([0, 2.915, -0.558], [1.172, 0.236, 0.71], glass);
  block([0, 3.113, -0.54], [1.3, 0.068, 0.841], red);
  rod([0, 2.592, 2.417], [0, 3.735, 2.417], 0.036, oak, 5);
  const flag = hinge([0, 3.647, 2.417], () => {
    for (let i = 0; i < 5; i++) {
      const f = (j, h) => [sin(j * 1.69) * 0.068, 3.67 - h - j * 0.014, 2.417 + j * 0.135];
      face(i === 1 ? ivory : red, f(i, 0), f(i, 0.352), f(i + 1, 0.352), f(i + 1, 0));
    }
  });

  const ripples = sides.map((s) =>
    hinge([0, 0, 0], () => {
      for (let j = 0; j < 28; j++) {
        const u = j / 28;
        const p = (t, w) => [s * (0.18 + 1.13 * sin(Math.pow(t, 0.56) * Math.PI * 0.74) + w), 0.05, -4 + 8 * t];
        face(j % 4 ? whitewater : 0x7ecad2, p(u, 0), p(u + 0.03, 0.13), p(u + 0.047, 0.08), p(u + 0.029, 0.02));
      }
    }),
  );
  const point = new T.Vector3(),
    tangent = new T.Vector3();
  return b.finish(11, sea ? 520 : 160, (t) => {
    let yaw;
    if (sea) {
      point.fromArray(ferryAt(t));
      yaw = 1.54 + sin(0.015 * t) * 0.058;
    } else {
      const u = 0.5 + 0.445 * sin(((t - 51) * tau) / 99);
      sound.getPointAt(u, point);
      sound.getTangentAt(u, tangent);
      yaw = atan2(-tangent.x, -tangent.z);
    }
    b.place(point.x, 0.036 * sin(2.14 * t), point.z, yaw, 0.019 * cos(1.77 * t), 0.032 * sin(2.91 * t), sea ? 1.55 : 1);
    flag(0.4 + 0.24 * sin(t * 3.14), 0.081 * sin(t * 2.95));
    ripples.forEach((k, i) => k(0, 0, 0, 0.059 * sin(t + i), 0.03 * cos(t * 1.6 + i), 0.12 * cos(2.14 * t + i)));
  });
}
const brass = 0xc79248,
  oak = 0x814632;
