// A farm windpump. The head turns a few degrees on its bearing. A pitman
// below the wheel drives the brass piston through the middle of the tower.
import { rig, tau, red, ivory, amber, navy } from './currents-rig.js';

const { cos, sin } = Math;
const steel = 0x6b7b87,
  zinc = 0xb4c4c5,
  iron = 0x453852,
  rust = 0x854a33,
  wood = 0xab6942;
const sides = [-1, 1];

export function windpump(kit, x, z) {
  const b = rig(kit, 'Windpump over the last house');
  const { rod, block, face, hinge, local, skin } = b;
  const { height } = kit.stage.ground;
  const y = height(x, z),
    top = 10.7;
  const span = (h) => 1.46 - 0.114 * h;
  // The chocks follow the hillside independently, keeping the mast upright.
  for (const i of sides)
    for (const k of sides) {
      const u = i * span(0),
        v = k * span(0),
        low = height(x + u, z + v) - y;
      block([u, low, v], [0.57, 0.94, 0.57], 0xb8aa9d);
      block([u, low + 0.49, v], [0.48, 0.065, 0.48], rust);
      rod([u, low + 0.48, v], [span(9.1) * i, 9.1, span(9.1) * k], 0.109, steel, 5, 0.076);
      for (const s of sides) rod([u + s * 0.12, low + 0.47, v + 0.14], [u + s * 0.12, low + 0.57, v + 0.14], 0.033, iron);
    }
  for (let wall = 0; wall < 4; wall++)
    local([0, 0, 0], (wall * tau) / 4, 0, 0, () => {
      const levels = [0.94, 3.12, 5.12, 6.79, 8.27, 9.1];
      for (let i = 0; i < levels.length; i++) {
        const h = levels[i],
          w = span(h);
        rod([-w, h, w], [w, h, w], 0.061, i % 2 ? steel : zinc);
        if (!i) continue;
        for (const s of sides) {
          const low = levels[i - 1],
            v = span(low);
          rod([-s * w, h, w], [s * v, low, v], 0.037, i % 2 ? zinc : iron, 4);
        }
      }
    });
  // A ladder up the side of the tower and the weathered platform at the top.
  for (const s of sides) rod([s * 0.27, -0.5, 1.61], [s * 0.27, 9.2, 0.48], 0.043, rust);
  for (let i = 0; i < 26; i++) {
    const h = i * 0.356;
    rod([-0.27, h, 1.57 - 0.117 * h], [0.27, h, 1.57 - 0.117 * h], 0.037, i % 4 ? steel : rust);
  }
  for (let j = -4; j <= 4; j++) block([0, 9.14, j * 0.188], [1.85, 0.13, 0.175], j % 3 ? wood : rust);
  rod([0, 9.2, 0], [0, top, 0], 0.199, steel, 11);
  for (const h of [9.3, 10.16]) rod([0, h, 0], [0, h + 0.098, 0], 0.26, iron, 10);
  // A cylindrical pump housing, valve and water pipe to the trough.
  rod([0, -0.4, 0], [0, 1.41, 0], 0.207, 0x2c7270, 10);
  for (const h of [0.49, 1.23]) rod([0, h, 0], [0, h + 0.105, 0], 0.261, rust, 10);
  rod([0, 1.12, 0], [1.52, 1.12, 0], 0.101, rust, 9);
  rod([1.52, 1.12, 0], [1.52, 0.88, 0], 0.105, steel, 9);
  rod([1.83, -0.92, 0], [1.83, 0.49, 0], 0.767, zinc, 16);
  rod([1.83, 0.49, 0], [1.83, 0.56, 0], 0.78, steel, 16);
  rod([1.83, 0.56, 0], [1.83, 0.57, 0], 0.72, 0x497b93, 16);
  const piston = hinge([0, 1, 0], () => {
    rod([0, 1, 0], [0, top - 0.4, 0], 0.049, amber);
    for (const h of [2.1, 5.8, 8.42]) rod([0, h, 0], [0, h + 0.18, 0], 0.1, iron);
  });

  let wheel;
  const head = hinge([0, top, 0], () => {
    rod([0, top, -0.62], [0, top, 0.58], 0.39, 0x347681, 14, 0.27);
    rod([0, top, -1.28], [0, top, -0.32], 0.136, iron, 12);
    // Tail-vane spine, braced stays, a warm inset panel and a lone star.
    const vane = ([v, h], u = 0) => [u, top + h, v];
    for (const s of sides) {
      rod(vane([0.32, 0.04], s * 0.21), vane([3.88, 0.26]), 0.054, rust);
      rod(vane([0.52, -0.16]), vane([3.7, s * 0.68 + 0.24]), 0.037, iron);
    }
    const outline = [
      [2.04, 0.04],
      [3.86, -0.53],
      [4.15, -0.37],
      [4.15, 0.96],
      [3.92, 1.11],
      [2.04, 0.48],
    ];
    for (let i = 0; i < outline.length; i++) {
      const a = vane(outline[i]),
        c = vane(outline[(i + 1) % outline.length]);
      face(red, a, c, vane([3.36, 0.27]));
      rod(a, c, 0.036, ivory);
    }
    for (const s of sides) {
      const point = (i) => {
        const a = (tau * i) / 10,
          r = i % 2 ? 0.186 : 0.454;
        return vane([3.46 + r * sin(a), 0.267 + r * cos(a)], 0.021 * s);
      };
      for (let i = 0; i < 10; i++) face(ivory, point(i), point(i + 1), vane([3.46, 0.267], 0.021 * s));
    }
    // The fan is made from eighteen narrow sheets with a slight twist.
    const hub = [0, top, -1.14];
    wheel = hinge(hub, () => {
      const spoke = (r, a, d = 0) => [r * cos(a), top + r * sin(a), -1.14 + d];
      const blades = 18,
        dt = tau / blades;
      for (let j = 0; j < blades; j++) {
        const a = dt * j;
        for (const r of [1.09, 2.18]) rod(spoke(r, a, 0.12), spoke(r, a + dt, 0.12), 0.022, steel, 5);
        if (j % 3 === 0) {
          rod(spoke(0, a, -0.09), spoke(2.18, a, 0.119), 0.038, iron, 5);
          rod(spoke(0.12, a, 0.22), spoke(1.09, a - dt, 0.12), 0.032, steel, 5);
        }
        const sail = [1.02, 1.36, 2.14, 2.35].map((r) =>
          [0, 0.36, 0.73, 1].map((u) => spoke(r, a + dt * (0.89 * u - 0.38 + 0.04 * r), 0.15 - 0.245 * u - 0.09 * sin(u * Math.PI))),
        );
        skin(sail, (k, i) => (k === 2 ? (j === 4 ? ivory : red) : i === 0 ? 0x72828e : j % 2 ? 0xb8c8d5 : 0xe5e2d3), false);
      }
      rod(spoke(0, 0, -0.31), spoke(0, 0, 0.22), 0.356, red, 14);
      rod(spoke(0, 0, -0.39), spoke(0, 0, -0.31), 0.195, ivory, 12);
      rod(spoke(0, 0, -0.45), spoke(0, 0, -0.38), 0.084, navy, 8);
    });
  });
  return b.finish(15, 99, (t, breeze) => {
    const turn = 1.33 * t + 0.71 * sin(0.39 * t);
    b.place(x, y, z);
    head(0.964 + 0.086 * sin(0.54 * t) * breeze);
    wheel(0, 0, turn);
    piston(0, 0, 0, 0, 0.23 * sin(turn));
  });
}
