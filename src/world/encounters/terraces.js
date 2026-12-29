// The working end of the high street sits a half storey above the
// headland on the return side. Wrap the exposed foundations in terraces.
import { block, CLOSE, pair, stone, lit, siding } from '../streets/kit.js';
import { hedge, vine, urn } from '../streets/edges.js';
import { person } from '../streets/people.js';
import { address, nameplate } from '../streets/houses.js';
import { lane } from '../streets/lane.js';
import { shelter, shelterPad } from '../glances.js';
import { dark, paper, gold, blue, iron, red, bench } from '../streets/goods.js';
import { ink, chalk, sea, wine, windowPane } from './craft.js';

function home(k, x, y, z, w, d, h, paint, type, style, trade = '', label = '') {
  k.at(x, y, z, 0, () => {
    k.box(0, -2.47, -d / 2, w - 0.064, 4.98, d - 0.052, stone(0x7c685c));
    address(k, w, {
      height: h,
      d,
      paint,
      type,
      style,
      trade,
      label,
      accent: style % 2 ? sea : wine,
      striped: style % 2 === 0,
      shutters: true,
      corner: true,
    });
    for (const e of pair) {
      k.at((e * w) / 2, 0, -d * 0.42, (e * Math.PI) / 2, () => {
        windowPane(k, 0, 1.753, 0, 0.89, 1.339, chalk, 0.36);
        if (h > 5.3) windowPane(k, 0, 4.32, 0, 0.848, 1.347, chalk, 0.53);
      });
      k.at(e * w * 0.22, 0, -d, Math.PI, () => {
        windowPane(k, 0, 1.63, 0, 0.947, 1.22, ink, 0.46);
        if (h > 5) windowPane(k, 0, 4.246, 0, 0.943, 1.317, chalk, 0.43);
      });
    }
    // Climb the corner board from the front step, clear of the shutters.
    k.grade(0, () => vine(k, w * 0.5, 0.174, 0.116, Math.min(h, 4.413), -0.111, 0x597038, gold));
  });
}
function partners(ctx, a, b, name, plots) {
  block(ctx, name, (k) => {
    const { pave, parcel, light } = lane(k, ctx);
    pave(a, b, -1, 1.361, 0xa39687, 0.064);
    for (const [s, w, h, paint, type, style, trade, label] of plots) {
      parcel(s, -1, 1.62, () => {
        const depth = 3.71;
        home(k, 0, 0, 0, w, depth, h, paint, type, style, trade, label);
        k.box(0, -0.54, 0.401, w + 0.08, 1.07, 1.14, stone(0xa5907e));
        k.box(0, -0.023, 0.445, w + 0.143, 0.067, 1.12, 0xbcae9a);
        urn(k, -w * 0.395, 0.017, 0.51, style % 2 ? red : gold);
      });
    }
    light(a + 1.34, -1);
    light(b - 1.42, -1);
    for (const s of [a + 0.28, b + 0.037]) {
      parcel(s, -1, 2.68, () => hedge(k, 0, -0.31, -0.12, 2.717, 1.128, 0x525938, paper));
    }
  });
}
export function terraces(ctx) {
  partners(ctx, 3339, 3369, 'The printing works', [
    [3342.8, 4.686, 5.089, 0xb48056, 'timber', 4],
    [3362.717, 4.475, 5.762, 0x514e55, 'flat', 1, 'papers', 'Press'],
    [3367.3, 4.483, 4.576, 0xb6694a, 'timber', 3],
  ]);
  partners(ctx, 3385, 3412, 'Two shops and the bindery', [
    [3388.351, 4.429, 4.692, 0xa96247, 'timber', 2, 'yarn', 'Linen'],
    [3393.437, 4.515, 5.494, 0xb69a68, 'flat', 5],
    [3406.498, 4.463, 4.223, 0xa55342, 'timber', 0],
  ]);
}

// On the high road after the clinic, two people wait together. Moonlight
// on the empty road beyond them leads the eye up to the single billboard.
export function nightBus(ctx) {
  block(ctx, 'The late bus', (k) => {
    const [s, side, turn] = shelter, p = ctx.road.at(s, side);
    k.at(p.x, p.y + 0.24, p.z, p.yaw + Math.PI / 2 + turn, () => {
      const { box, pole, grade, beam, gleam } = k;
      k.solid(0, -0.23, 0, 4.77, 1.961, 2.947);
      box(0, -0.595, 0, 5.371, 1.19, 2.553, stone(0x9a8578));
      box(0, -0.056, 0, shelterPad.width, 0.163, shelterPad.depth, 0xbeafa4);
      box(0, -0.161, 1.46, 5.58, 0.174, 0.29, stone(0xa4968b));
      box(0, 0.026, 1.268, 5.56, 0.009, 0.075, 0xdbab62);
      box(0, 1.316, -1.017, 4.6, 2.649, 0.135, siding(sea));
      for (const s of pair) {
        for (const a of pair) box(s * 2.282, 1.332, a, 0.138, 2.698, 0.149, ink);
        beam([s * 2.282, 2.145, 1], [s * 1.801, 2.623, 1], 0.102, ink);
        box(s * 2.281, 0.363, 0, 0.129, 0.733, 2, sea);
      }
      box(0, 2.714, 0.007, 5.297, 0.193, 2.652, ink, -0.073);
      box(0, 2.566, 0.179, 3.418, 0.054, 0.162, lit(0xffd29a, 0.557));
      gleam(0.08, 2.382, 0.153, 1.077);
      box(0, 2.351, 1.017, 4.584, 0.503, 0.125, sea);
      nameplate(k, 'Medical Center', 0, 2.344, 1.087, 0.239, paper, false);
      box(-1.326, 1.477, -0.919, 1.492, 1.212, 0.049, ink);
      box(-1.326, 1.477, -0.883, 1.361, 1.101, 0.042, paper);
      // Two lines share the interchange below the clinic. A little dial
      // echoes the clock above the calendar in the previous shot.
      grade(1, () => {
        const route = (points, paint, z) => {
          k.line(points.map(([x, y]) => [x, y, z]), 0.024, paint);
          grade(CLOSE, () => {
            for (const [x, y] of points) pole(x, y, z + 0.011, 0.028, 0.019, paint, Math.PI / 2);
          });
        };
        route([[-1.89, 1.8], [-1.66, 1.8], [-1.38, 1.52], [-1.1, 1.52], [-0.82, 1.24]], red, -0.846);
        route([[-1.88, 1.14], [-1.66, 1.14], [-1.38, 1.42], [-1.38, 1.52], [-1.07, 1.83], [-0.81, 1.83]], blue, -0.823);
        pole(-1.38, 1.52, -0.8, 0.055, 0.021, ink, Math.PI / 2);
        pole(-1.38, 1.52, -0.784, 0.031, 0.018, chalk, Math.PI / 2);
      });
      grade(CLOSE, () => {
        for (let i = 0; i < 3; i++) box(-1.14, 1.08 - i * 0.044, -0.84, 0.29 - 0.037 * i, 0.013, 0.014, ink);
        pole(0.31, 2.03, -0.91, 0.237, 0.104, gold, Math.PI / 2);
        pole(0.31, 2.03, -0.851, 0.211, 0.024, lit(0xffedc7, 0.19), Math.PI / 2);
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6;
          box(0.31 - 0.179 * Math.sin(a), 2.03 + 0.179 * Math.cos(a), -0.834, 0.009, i % 3 ? 0.013 : 0.031, 0.012, dark, 0, 0, a);
        }
        beam([0.31, 2.03, -0.822], [0.31, 2.186, -0.822], 0.017, dark);
        beam([0.31, 2.03, -0.822], [0.21, 1.98, -0.822], 0.022, dark);
        pole(0.31, 2.03, -0.808, 0.017, 0.023, wine, Math.PI / 2);
        // A soft painted contact under each pair of still shoes.
        k.ball(0.322, 0.024, 0.223, 0.274, 0.005, 0.18, 0xa79c98);
        k.ball(1.4, 0.024, 0.473, 0.192, 0.005, 0.273, 0xa79c98);
      });
      bench(k, 0.55, 0.041, -0.321, 0, dark);
      person(k, 0.239, 0.02, -0.216, 0.192, {
        role: 'traveler',
        seated: true,
        shirt: paper,
        coat: 0x765046,
        grip: (side, _, hand) => side < 0 ? hand.set(0.06, 0.98, 0.26) : hand.set(0.433, 0.63, 0.113),
        tilt: -0.23,
        nod: ({ time }) => 0.68 + 0.10 * Math.sin(0.78 * time),
      });
      person(k, 1.457, 0.024, 0.469, -1.81, {
        role: 'helper',
        shirt: paper,
        coat: blue,
        bag: true,
        tilt: 0.24,
        nod: () => -0.14,
        gesture: ({ time }) => 0.71 + 0.12 * Math.sin(1.25 * time),
        carry() {
          // The appointment card rests between thumb and forefinger.
          box(0.074, -0.47, 0.274, 0.009, 0.155, 0.246, paper);
          box(0.081, -0.414, 0.274, 0.006, 0.027, 0.244, sea);
          for (let i = 0; i < 3; i++) box(0.081, -0.455 - i * 0.023, 0.296, 0.006, 0.008, 0.15 - i * 0.02, blue);
        },
      });
      pole(-2.653, 1.706, 0.866, 0.053, 3.572, iron);
      box(-2.653, 3.054, 0.873, 0.733, 0.772, 0.127, blue);
      nameplate(k, 'BUS', -2.653, 3.078, 0.946, 0.17, paper, false);
      for (const s of pair) hedge(k, s * 2.96, -0.174, -0.269, 1.557, 0.896, 0x496654, paper);
      grade(1, () => {
        k.line(
          [
            [-0.075, 0.025, 0.404],
            [-0.028, 0.9, 0.26],
            [0.02, 0.977, 0.26],
            [0.13, 0.977, 0.26],
          ],
          0.028,
          dark,
        );
        pole(-0.074, 0.059, 0.399, 0.032, 0.071, ink, -0.16);
        pole(-0.03, 0.865, 0.266, 0.026, 0.039, gold, -0.16);
      });
      grade(0, () => {
        vine(k, 2.291, 0.229, 1.128, 1.619, -0.116, 0x486841);
      });
    });
    for (const s of [2712, 2738, 2753]) {
      const p = ctx.road.at(s, -4.37);
      k.at(p.x, p.y, p.z, p.yaw + Math.PI / 2, () => {
        k.pole(0, 1.817, 0, 0.074, 4.658, iron);
        k.beam([0, 3.789, 0], [0, 4.23, 1.03], 0.096, iron);
        k.box(0, 4.201, 1.221, 0.336, 0.158, 0.698, ink);
        k.box(0, 4.102, 1.227, 0.253, 0.056, 0.583, lit(0xfcd190, 0.641));
        k.gleam(0, 4.024, 1.213, 1.137);
      });
    }
  });
}
