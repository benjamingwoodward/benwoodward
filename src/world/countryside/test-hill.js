// One of the little workshop cars is being tested up the hill. The test bed
// follows the real road in plan, then steepens above it. Its wooden sleepers,
// steered wheels and white reference lines are all drawn in the same frame.
import { rig, red, amber, navy, ivory, shine } from '../look/air/currents-rig.js';
import { seeds, choose, sides, workshop } from './studio.js';

const asphalt = 0x516278,
  pine = 0xd49048,
  coal = 0x333441,
  chrome = 0xaeb7bd;
const from = 597,
  to = 637;
function rack({ road, display, solids }) {
  const b = workshop(),
    r = seeds(20);
  const point = (s, u = 0, h = 0) => {
    const { x, y, z } = road.at(s, 4.72 + u);
    return [x, y + 0.87 + 1.07 * ((s - from) / (to - from)) ** 2 + h, z];
  };
  for (let s = from; s < to; s += 0.5) {
    const trace = (u, l, c, h = 0.004) => b.face(c, point(s, u, h), point(s, l, h), point(s + 0.5, l, h), point(s + 0.5, u, h));
    trace(-0.745, 0.745, asphalt, 0);
    for (const e of sides) {
      trace(e * 0.56, e * 0.61, ivory);
      trace(e * 0.68, e * 0.751, (s * 2) % 4 < 2 ? red : ivory);
      b.face(
        pine,
        point(s, e * 0.743, -0.158),
        point(s, e * 0.743, 0.003),
        point(s + 0.5, e * 0.743, 0.003),
        point(s + 0.5, e * 0.743, -0.158),
      );
    }
    if ((s - from) % 2 === 0) {
      b.rod(point(s, -0.81, -0.147), point(s, 0.81, -0.147), 0.103, pine, 4);
      for (const e of sides) {
        const foot = point(s, e * 0.577, -2.17),
          high = point(s, e * 0.577, -0.123);
        b.rod(foot, high, 0.094, choose(r, [0x815135, 0x9e5231]), 4);
      }
      // The braces extend into the hill, the wide crosspieces hold the track.
      b.rod(point(s, -0.629, -0.933), point(s + 1.753, -0.629, -0.13), 0.071, 0xa76138, 4);
      const yaw = road.at(s).yaw;
      solids?.add({ at: point(s, 0, -1.64), ax: [Math.cos(yaw), 0, -Math.sin(yaw)], w: 1.47, d: 2, h: 1.65, m: 'wood' });
    }
    if ((s - from) % 4 === 0) trace(-0.56, -0.21, ivory);
  }
  for (const s of [from + 0.4, to - 0.4]) {
    for (const e of sides) b.rod(point(s, e * 0.683), point(s, e * 0.683, 1.291), 0.036, red, 5);
    b.rod(point(s, -0.68, 1.224), point(s, 0.68, 1.224), 0.044, red, 4);
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 3; j++) {
        const f = (u, v) => point(s, (u - 7) * 0.097, 1.203 - v * 0.095);
        b.face((i + j) % 2 ? coal : ivory, f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1));
      }
  }
  display('A longer test hill', b, 80);
  return point;
}

export function testHill(ctx, kit) {
  const point = rack(ctx);
  const b = rig(kit, 'The return run');
  const { rod, block, oval, hinge } = b,
    axles = [];
  block([0, 0.206, 0], [0.49, 0.13, 0.864], navy);
  block([0, 0.293, 0], [0.596, 0.064, 0.847], red);
  block([0, 0.361, 0.176], [0.487, 0.127, 0.51], amber);
  for (let j = 0; j < 3; j++) {
    const x = 0.15 * (j - 1);
    rod([x, 0.344, -0.339], [x, 0.344, -0.102], 0.07, j === 1 ? ivory : amber, 7);
    rod([x, 0.344, -0.342], [x, 0.344, -0.306], 0.074, chrome, 7);
  }
  oval([0, 0.417, 0.052], [0.2, 0.143, 0.183], 0x406481, 9, 4);
  block([0, 0.438, 0.163], [0.072, 0.066, 0.474], ivory);
  rod([0.125, 0.404, 0.32], [0.187, 0.934, 0.422], 0.009, navy, 3);
  oval([0.187, 0.934, 0.422], [0.026, 0.026, 0.026], red, 6, 3);
  for (const z of [-0.29, 0.289]) {
    const axle = [0, 0.166, z];
    rod([-0.39, 0.166, z], [0.39, 0.166, z], 0.032, chrome, 5);
    axles.push(
      hinge(axle, () => {
        for (const e of sides) {
          const x = e * 0.402;
          rod([e * 0.281, 0.166, z], [x, 0.166, z], 0.166, coal, 12);
          rod([x, 0.166, z], [e * 0.414, 0.166, z], 0.108, ivory, 10);
          for (let i = 0; i < 5; i++) {
            const t = Math.PI * 0.4 * i;
            rod([e * 0.419, 0.166, z], [e * 0.419, 0.166 + Math.sin(t) * 0.102, z + Math.cos(t) * 0.102], 0.019, red, 4);
          }
        }
      }),
    );
  }
  for (const e of sides) {
    rod([e * 0.196, 0.314, -0.367], [e * 0.196, 0.314, -0.444], 0.055, shine(ivory), 7);
    block([e * 0.196, 0.291, 0.433], [0.143, 0.092, 0.063], shine(red, 0.35));
  }
  ctx.motion(
    b.finish(1.57, 49, (t) => {
      // Let the motor struggle before the last sleeper. When it finally
      // stops, gravity rolls the car back, carrying the drive train with it.
      const a = (t - 143) * 0.397;
      const s = 616.7 + 17.69 * Math.sin(a);
      const [x, y, z] = point(s),
        [u, v, w] = point(s + 0.25);
      const heading = Math.atan2(x - u, z - w),
        grade = Math.atan2(v - y, Math.hypot(x - u, z - w));
      b.place(x, y + 0.012, z, heading, grade, 0);
      for (const axle of axles) axle(0, -s / 0.166);
    }),
  );
}
