// Small enough to see properly only from the roadside. Texas has bluebonnets
// and monarchs, the shore garden has daisies and the pale butterflies of spring.
import { rig, tau, amber, ivory } from './currents-rig.js';

const { sin, cos, atan2 } = Math;
const black = 0x2d2338;
function wings(b, monarch) {
  const beats = [];
  const body = b.hinge([0, 0, 0], () => {
    b.oval([0, 0, 0.008], [0.008, 0.009, 0.044], black, 6, 4);
    for (const s of [-1, 1]) {
      b.rod([0, 0, -0.024], [0.017 * s, 0.013, -0.061], 0.0016, black, 3, 0.0008);
      beats.push(
        b.hinge([0, 0, 0], () => {
          const outline = [
            [0.004, -0.022],
            [0.056, -0.059],
            [0.094, -0.077],
            [0.108, -0.074],
            [0.104, -0.04],
            [0.091, -0.009],
            [0.073, 0.009],
            [0.082, 0.024],
            [0.066, 0.041],
            [0.041, 0.055],
            [0.021, 0.044],
            [0.004, 0.018],
          ];
          const p = (i, r = 1, y = 0) => [s * outline[i][0] * r, y, outline[i][1] * r];
          const pigment = monarch ? 0xf98a1e : 0xffea83;
          for (let i = 1; i < outline.length; i++) {
            b.face(black, p(i - 1), p(i), p(i, 0.81), p(i - 1, 0.81));
            b.face(i % 5 === 0 ? (monarch ? 0xe0560e : ivory) : pigment, p(i - 1, 0.81), p(i, 0.81), [0.003 * s, 0.002, -0.015]);
            if (i > 1 && i < 11) {
              b.face(black, [0.003 * s, 0.003, -0.015], p(i, 0.82, 0.001), p(i, 0.74 - 0.042 * (i % 2), 0.001));
              b.face(ivory, p(i - 1, 0.91, 0.001), p(i, 0.883, 0.001), p(i, 0.954, 0.001));
            }
          }
        }),
      );
    }
  });
  return (t, index, x, y, z) => {
    const a = t * (0.73 + 0.021 * index) + 2.19 * index;
    const low = Math.max(0, cos(a * 0.37)) ** 8;
    const reach = 1 - low;
    const phase = t * (32 + index) + index;
    const sweep = 0.47 + (0.68 - 0.57 * low) * sin(phase);
    const u = x + 0.71 * sin(1.83 * a) * reach;
    const v = y + 0.34 + (0.66 + 0.38 * cos(2.1 * a)) * reach + 0.018 * sin(phase);
    const w = z + 0.58 * cos(1.54 * a) * reach;
    body(atan2(-cos(1.83 * a), sin(1.54 * a)), 0.23 * sin(3.7 * a), 0.17 * cos(2.39 * a), u, v, w, 1.24);
    beats[0](0, 0, -sweep);
    beats[1](0, 0, sweep);
  };
}

export function garden(kit, x, z, texas = false, existing = false) {
  const { height } = kit.stage.ground,
    y = height(x, z);
  const b = rig(kit, texas ? 'Monarchs over the bluebonnets' : 'The spring garden');
  const flights = [wings(b, texas), wings(b, texas), wings(b, texas)];
  const spots = [];
  if (!existing) {
    for (let i = 0; i < 21; i++) {
      const a = i * 2.39996,
        d = Math.sqrt((i + 1) / 21);
      const u = cos(a) * d * 1.3,
        v = sin(a) * d * 0.45,
        h = height(x + u, z + v) - y;
      const len = 0.35 + 0.19 * sin(a * 1.09) + 0.08 * d;
      const base = [u, h - 0.19, v],
        top = [u + 0.12 * cos(0.48 * i), h + len, v];
      b.rod(base, top, 0.011, 0x518842, 3, 0.006);
      for (let k = 0; k < 7; k++) {
        const angle = a + k * 1.31,
          r = 0.24 - 0.019 * k;
        const point = (along, side, up) => [
          u + along * cos(angle) + side * sin(angle),
          h + 0.016 * k + up,
          v + along * sin(angle) - side * cos(angle),
        ];
        b.face(
          k % 2 ? 0x468c5d : 0x80af48,
          point(0, 0, 0),
          point(r * 0.47, 0.038, 0.137),
          point(r, 0, 0.16),
          point(r * 0.47, -0.038, 0.119),
        );
      }
      if (texas && i % 4) {
        for (let j = 0; j < 13; j++) {
          const r = 0.034 * (1 - j / 17),
            angle = j * 2.616;
          const [cx, cy, cz] = top;
          const x = cx + r * cos(angle),
            z = cz + r * sin(angle),
            y = cy + j * 0.013;
          const shade = j > 9 ? 0xf1edfd : j % 2 ? 0x5764ec : 0x3540c9;
          b.face(shade, [cx, y - 0.043, cz], [x - 0.019, y, z + 0.021], [x, y + 0.031, z], [x + 0.016, y, z - 0.018]);
          b.face(shade, [cx, y - 0.043, cz], [x - 0.019, y, z - 0.021], [x, y + 0.031, z], [x + 0.016, y, z + 0.018]);
        }
      } else {
        for (let j = 0; j < 9; j++) {
          const [cx, cy, cz] = top;
          const p = (r, k, h) => [cx + r * cos(k), cy + h - 0.41 * r * sin(k), cz + r * sin(k)];
          const angle = (tau * j) / 9;
          b.face(texas ? 0xf88622 : ivory, top, p(0.068, angle - 0.36, 0.016), p(0.094, angle, 0.019), p(0.071, angle + 0.33, 0.014));
        }
        b.oval(top, [0.033, 0.028, 0.035], amber, 6, 4);
      }
      if (i === 1 || i === 14 || i === 18) spots.push(top);
    }
  } else spots.push([0, 0.39, 0], [-0.41, 0.41, 0], [0.32, 0.37, 0.19]);
  return b.finish(
    3.3,
    42,
    (t) => {
      b.place(x, y, z);
      flights.forEach((move, i) => {
        const [u, h, w] = spots[i];
        move(t, i, u, h - 0.19, w);
      });
    },
    0.21,
  );
}
