import { pair, lit, block, stone } from '../streets/kit.js';
import {
  blue,
  red,
  black,
  steel,
  brass,
  pine,
  dark,
  paper,
  gold,
  flowers,
  bench,
} from '../streets/goods.js';
import { hedge } from '../streets/edges.js';
import { person } from '../streets/people.js';
import { transitions } from './transition.js';
import { nameplate } from '../streets/houses.js';
import { scene, plinth, cottage, ink, chalk, sea, spruce, wine, fascia } from './craft.js';

function pennants(k, a, b, high) {
  const { pole, beam, hinge, box } = k;
  const count = Math.ceil((b - a) * 1.8);
  const pos = (t) => [a + (b - a) * t, high - 0.42 * Math.sin(t * Math.PI), -0.08];
  pole(a, high * 0.5, -0.08, 0.041, high, steel);
  pole(b, high * 0.5, -0.08, 0.041, high, steel);
  for (let i = 0; i < count; i++) {
    beam(pos(i / count), pos((i + 1) / count), 0.012, ink);
    const [x, y, z] = pos((i + 0.5) / count);
    hinge(
      x,
      y,
      z,
      0,
      (o, { time }) => (o.rotation.x = -0.47 - 0.25 * Math.sin(time * 3.73 + i * 0.77)),
      () => {
        for (let j = 0; j < 4; j++)
          box(0, -0.054 - 0.092 * j, 0, 0.31 - j * 0.078, 0.096, 0.02, [red, chalk, sea, gold][i % 4]);
      },
    );
  }
}

export function training(ctx) {
  // The outside foot of the photograph hangs over the drop to the
  // lake. Step two granite piers down the bank beneath the oak posts.
  block(ctx, 'The finish photograph', ({ at, box, pole }) => {
    at(134.771, 18.208, 76.351, Math.atan2(.9024, -.431), () => {
      for (const e of pair) {
        const x = e * .6, depth = e > 0 ? 6 : 2;
        for (let i = 0; i < depth; i++) {
          const w = .405 + .037 * i;
          box(x, -2.163 - i * .357, -.08, w, .363, w, stone(i % 2 ? 0x746e74 : 0x837f81), 0, e * .032 * i);
        }
        box(x, -1.954, -.08, .49, .092, .49, stone(0xb6aca2));
        box(x, -1.84, -.08, .175, .154, .175, steel);
        for (const y of [-.969, .969]) pole(e * .735, y, .018, .019, .032, brass, Math.PI / 2);
      }
      box(0, -1.704, -.094, 1.318, .123, .123, pine);
    });
  }, 3);
  scene(ctx, 'Swim, bike, run', 1669, -6.52, -0.39, (k) => {
    const { box, beam, pole, at, grade } = k;
    plinth(k, 8.1, 2.997);
    k.solid(0, -0.131, 0, 7.92, 2.342, 2.6, 'metal');
    at(0, 0, -1, 0, () => pennants(k, -3.96, 3.96, 3.39));
    box(-0.27, 2.121, -0.763, 5.47, 0.791, 0.081, ink);
    for (const s of pair) {
      pole(-0.27 + s * 2.633, 1.302, -0.838, 0.064, 2.638, ink);
      box(-0.27, 2.124 + s * 0.354, -0.711, 5.457, 0.036, 0.041, red);
    }
    nameplate(k, 'SWIM   BIKE   RUN', -0.27, 2.11, -0.716, 0.281, paper, false);
    for (const e of pair) {
      const x = e * 1.58;
      beam([x, 0, -0.445], [x, .976, .109], 0.064, steel);
      beam([x, .976, .109], [x, 0, 0.644], 0.064, steel);
    }
    box(0, .976, .109, 3.482, .085, .085, black);
    transitions(k);
    at(-2.713, 0, 0.067, 0.306, () => bench(k, 0, 0, 0));
    person(k, 2.523, 0.011, 0.439, -0.91, {
      role: 'swimmer',
      shirt: red,
      hat: paper,
      nod: ({ time }) => 0.13 + 0.086 * Math.sin(time * 2),
      gesture: ({ time }) => 0.77 + 0.71 * Math.sin(time * 2),
    });
    grade(0, () => {
      for (let i = 0; i < 4; i++) {
        const x = -3.16 + i * 0.257;
        pole(x, 0.581, 0.067, 0.07, 0.22, i % 2 === 0 ? sea : gold);
        pole(x, 0.719, 0.067, 0.047, 0.051, ink);
      }
    });
  });
  scene(ctx, 'The trail beyond the bikes', 1681, -5.55, 0.13, (k) => {
    plinth(k, 3.36, 1.36);
    k.solid(0, -0.26, 0, 3.37, 1.39, 1.284, 'wood');
    k.box(0, 0.117, 0, 3.16, 0.237, 1.133, dark);
    for (const x of pair) k.pole(x * 1.21, 0.827, 0, 0.06, 1.64, steel);
    k.box(0, 1.273, 0, 2.964, 0.69, 0.09, sea);
    nameplate(k, 'RUN COURSE', -0.15, 1.273, 0.055, 0.198, paper, false);
    for (const s of pair) k.beam([1.269, 1.274, 0.056], [1.099, 1.274 + s * 0.179, 0.056], 0.057, paper);
    hedge(k, -1.747, -0.203, 0.382, 1.084, 0.829, 0x668253, paper);
  });
}

// The field lab has a tap, a row of capped water samples and a backlit
// laboratory report. Keep the original late-night laptop at the crossroads.
export function lab(ctx) {
  // The baking file reserved the second destination on the green fork.
  // The left route takes the car down to Texas. Keep the arrow and lamp.
  block(ctx, 'The Texas turn', (k) => {
    k.at(-71.4, 22.829, 175.6, (84 * Math.PI) / 180, () => nameplate(k, 'Texas', 0.321, 0, 0.175, 0.688, paper, false));
  });
  scene(ctx, 'A water report', 1881.54, 6.94, 0.42, (k) => {
    const { box, pole, grade, gleam } = k;
    plinth(k, 3.67, 2.17);
    k.solid(0, -0.28, 0, 3.237, 1.711, 3.28, 'metal');
    box(0, 1.68, -0.756, 3.398, 3.446, 0.232, ink);
    box(0, 1.411, -0.606, 3.25, 2.597, 0.128, 0x3c737b);
    for (const s of pair) box(1.606 * s, 1.684, 0.003, 0.152, 3.453, 1.514, ink);
    box(0, 3.354, 0.017, 3.716, 0.169, 1.978, ink);
    fascia(k, 'Pureflow', 0, 2.93, 0.784, 3.487, 0x175466);
    box(0, 2.476, 0.552, 3.193, 0.044, 0.131, lit(0xe3fcff, 0.54));
    gleam(0.41, 2.218, 0.25, 1.46);
    box(0, 0.496, 0, 3.359, 0.992, 1.39, sea);
    box(0, 0.981, 0, 3.48, 0.112, 1.553, chalk);
    box(-0.859, 1.039, 0.157, 0.965, 0.023, 0.693, steel);
    box(-0.859, 1.055, 0.157, 0.827, 0.023, 0.543, 0x378d9c);
    k.line(
      [
        [-1.29, 1.064, -0.202],
        [-1.29, 1.892, -0.202],
        [-1.181, 2.02, -0.152],
        [-0.92, 2.02, 0.05],
        [-0.843, 1.899, 0.144],
        [-0.843, 1.761, 0.144],
      ],
      0.048,
      brass,
    );
    pole(-0.843, 1.4, 0.144, 0.019, 0.684, lit(0xadebff, 0.48));
    box(0.46, 1.792, -0.507, 1.586, 1.17, 0.063, ink);
    box(0.46, 1.792, -0.463, 1.483, 1.081, 0.03, lit(0xc4f3ed, 0.39));
    for (let i = 0; i < 6; i++) {
      const x = -0.031 + i * 0.226;
      const h = [0.22, 0.51, 0.69, 0.33, 0.479, 0.15][i];
      box(x, 1.412 + h * 0.5, -0.436, 0.107, h, 0.023, i === 2 ? red : blue);
      pole(x, 1.198, 0.482, 0.074, 0.314, i % 3 === 2 ? 0x59819b : 0x91bec2);
      pole(x, 1.383, 0.482, 0.081, 0.054, i % 2 ? ink : sea);
      grade(0, () => pole(x, 1.166, 0.482, 0.076, 0.087, paper));
    }
    grade(0, () => nameplate(k, 'WATER QUALITY', 0.47, 2.209, -0.43, 0.084, ink, false));
  });
  scene(ctx, 'The porch light', 2071, -8.28, -0.415, (k) => {
    const { box, at, grade } = k;
    plinth(k, 7.133, 5.71);
    at(0, 0, -0.76, 0, () => cottage(k, 6.53, 4.339, 3.356, 0x907252, wine));
    for (const s of pair) {
      box(s * 2.822, 1.376, 2.554, 0.166, 2.731, 0.16, chalk);
      box(s * 2.141, 0.838, 2.553, 1.528, 0.077, 0.082, chalk);
      for (let i = 0; i < 7; i++) box(s * (1.49 + i * 0.206), 0.421, 2.552, 0.057, 0.823, 0.058, chalk);
      hedge(k, s * 3.51, 0.058, 2.218, 2.723, 0.697, 0x5b6831, gold);
    }
    box(0, 2.77, 2.161, 6.393, 0.179, 1.936, spruce, 0.223);
    box(0, 2.541, 2.816, 6.34, 0.136, 0.116, chalk);
    person(k, -0.7, 0, 2.093, 0.5, {
      role: 'home',
      coat: sea,
      shirt: paper,
      gesture: ({ time }) => 1.828 + 0.359 * Math.sin(time * 4),
    });
    person(k, 0.281, 0, 2.119, -0.452, {
      role: 'partner',
      coat: wine,
      shirt: chalk,
      nod: ({ time }) => 0.2 * Math.sin(time * 2.25),
    });
    grade(0, () => {
      for (const s of pair) {
        box(s * 1.731, 0.356, 2.683, 0.727, 0.461, 0.488, pine);
        flowers(k, s * 1.731, 0.594, 2.683, 0.619, red);
      }
    });
    k.gleam(0, 2.259, 2.331, 0.74);
  });
}
