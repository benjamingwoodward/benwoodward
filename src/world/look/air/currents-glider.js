// One page of the childhood notebook catches an updraft above the summit.
// The sketch on the right wing follows the bends of the actual island road.
import { rig, amber, navy, shine } from './currents-rig.js';

const { atan2, atan, hypot, sin, cos } = Math;
const paper = shine(0xfff7eb, 0.24),
  blue = 0x719ed0,
  hem = shine(0xf1c587, 0.35);
export function pageAt(t, expanded = true) {
  const a = 0.24 * t;
  return {
    x: (expanded ? -124 : -39) + 15 * cos(a),
    z: (expanded ? -20 : -10) + 11 * sin(a),
    y: (expanded ? 46.4 : 38.7) + 3.3 * sin(a - 0.57) + 0.31 * cos(1.63 * t),
  };
}

export function glider(kit) {
  const b = rig(kit, 'A page above the town', true);
  const nose = [0, 0, -1.95],
    wings = [];
  const { road } = kit.stage.ground.info;
  const expanded = road.length > 4800;
  for (const side of [-1, 1]) {
    const p = (x, z, h = 0) => [side * x, h, z];
    // Keel, tucked flaps, folded leading edge. Each panel has a second face
    // where the paper is turned back on itself.
    b.face(0x859fc5, nose, p(0.079, 1.43), p(0, 1.27, -0.58));
    b.face(0xc9ddf5, nose, p(0, 0.37, -0.42), p(0, 1.27, -0.58));
    b.face(hem, nose, p(0.079, 1.43), p(0.054, 1.41, 0.015));
    wings.push(
      b.hinge([0, 0, 0], () => {
        const tab = 1.67;
        const corner = p(tab, 1.045),
          arm = p(0.079, 1.43);
        b.face(paper, nose, corner, arm);
        b.face(shine(0xd5dbef, 0.18), nose, p(tab, 1.045, -0.009), p(1.29, 1.14, -0.009));
        b.face(0xf8e5bc, nose, corner, p(tab, 1.045, 0.21));
        b.face(shine(amber), nose, p(tab, 1.045, 0.21), p(tab, 1.045, 0.176));
        // Pencil grid clipped to the edges of the folded wing.
        const front = (u) => -1.95 + (u * 2.995) / tab;
        const rear = (u) => 1.43 - ((u - 0.079) * 0.385) / (tab - 0.079);
        const ruled = (a, c, d, e) => b.face(blue, p(...a, 0.003), p(...c, 0.003), p(...d, 0.003), p(...e, 0.003));
        for (let u = 0.16; u < 1.64; u += 0.16) {
          ruled([u, front(u)], [u + 0.009, front(u + 0.009)], [u + 0.009, rear(u + 0.009)], [u, rear(u)]);
        }
        for (let v = -1.72; v < 1.36; v += 0.16) {
          const end = (w) => Math.min(((w + 1.95) * tab) / 2.995, 0.079 + ((1.43 - w) * (tab - 0.079)) / 0.385);
          const start = (w) => ((w + 1.95) * 0.079) / 3.38;
          ruled([start(v), v], [end(v), v], [end(v + 0.009), v + 0.009], [start(v + 0.009), v + 0.009]);
        }
        if (side > 0) {
          const route = [];
          for (let i = 0; i < road.length; i += expanded ? 96 : 52) {
            const [x, z] = road[i];
            route.push(p(0.551 + (expanded ? 0.00138 : 0.00255) * x, 0.454 + (expanded ? 0.00147 : 0.00302) * z, 0.025));
          }
          b.wire(route, 0.016, navy, 4);
          for (const mark of [route[0], route.at(-1)]) b.oval(mark, [0.033, 0.019, 0.033], shine(amber), 7, 4);
        } else {
          const star = (j) => {
            const r = j % 2 ? 0.079 : j % 4 ? 0.147 : 0.326;
            const a = (j * Math.PI) / 8;
            return p(0.52 + cos(a) * r, 0.45 + sin(a) * r, 0.016);
          };
          for (let j = 0; j < 16; j++) b.face(j % 2 ? navy : amber, p(0.52, 0.45, 0.016), star(j), star(j + 1));
        }
        b.rod(nose, corner, 0.016, 0xf9d496, 4);
        b.rod(corner, arm, 0.018, 0xe39e53, 4);
      }),
    );
  }
  return b.finish(3.1, 238, (t, breeze) => {
    const a = 0.24 * t,
      bank = -0.093 - 0.094 * cos(a) + 0.034 * sin(2 * t);
    const { x, y, z } = pageAt(t, expanded);
    const dx = -15 * sin(a),
      dz = 11 * cos(a),
      lift = 3.3 * cos(a - 0.57) - 2.1 * sin(1.63 * t);
    b.place(x, y, z, atan2(-dx, -dz), atan(lift / hypot(dx, dz)), bank, 1.19);
    const flex = 0.136 + 0.018 * breeze + 0.024 * sin(t * 1.75);
    wings[0](0, 0, -flex);
    wings[1](0, 0, flex);
  });
}
