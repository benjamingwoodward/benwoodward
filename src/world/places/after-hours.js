import { location, distance as roadMeter } from '../route.js';
const local = p => location(718, p);
// A second desk beside the notebook at the crossroads. A report is open
// on the display. When the words reach the spreadsheet, a single cell
// changes and the third light in the group of a hundred comes on.
import { clay, joint, lit, steel, wood } from './clay.js';
import { smooth } from './motion.js';

const tin = steel('#b7c6d4'),
  iron = steel('#233245'),
  brass = steel('#db9f47');
const oak = wood('#bb7851'),
  dark = wood('#7d4332'),
  white = '#f6efde';
const blue = lit('#13749b', 0.14),
  ink = '#132754',
  green = '#285e4f',
  coral = '#f26743';
const horizontal = [Math.PI / 2, 0, 0];

function worktop(b) {
  for (const x of [-0.78, 0.78]) {
    for (const z of [-0.29, 0.29]) {
      b.box([x, 0.393, z], [0.058, 0.79, 0.058], dark);
      b.box([x, 0.033, z], [0.062, 0.066, 0.062], brass);
    }
    b.box([x, 0.21, 0], [0.035, 0.067, 0.61], oak);
  }
  b.box([0, 0.65, -0.3], [1.56, 0.175, 0.043], dark);
  for (let i = -2; i <= 2; i++) b.box([0, 0.773, i * 0.16], [1.8, 0.079, 0.157], i % 2 ? oak : wood('#c68156'), 0.009);
  b.box([0, 0.736, 0.307], [1.79, 0.056, 0.04], dark, 0.006);
  for (const x of [-0.58, 0.58]) {
    b.box([x, 0.658, 0.125], [0.438, 0.134, 0.39], oak, 0.008);
    b.box([x, 0.658, 0.326], [0.414, 0.116, 0.018], dark, 0.005);
    b.shaft([x, 0.658, 0.33], [x, 0.658, 0.353], 0.022, brass, 0.018);
  }
  // A page of ruled paper held open by the pencil.
  const angle = -0.2;
  b.box([0.471, 0.82, 0.085], [0.305, 0.012, 0.387], ink, 0, [0, angle, 0]);
  b.box([0.474, 0.83, 0.087], [0.289, 0.011, 0.379], white, 0, [0, angle, 0]);
  for (let i = 0; i < 12; i++)
    b.box([0.493 - i * 0.005, 0.837, -0.043 + i * 0.024], [i % 4 ? 0.168 : 0.224, 0.002, 0.003], '#6098b2', 0, [0, angle, 0]);
  b.shaft([0.36, 0.848, 0.18], [0.55, 0.848, 0.146], 0.008, '#efae19', 0.008, 6);
  b.shaft([0.55, 0.848, 0.146], [0.587, 0.848, 0.139], 0.008, white, 0.002, 6);
  b.shaft([0.35, 0.848, 0.182], [0.373, 0.848, 0.178], 0.008, coral);
  // Pencil crock, ceramic mug, handle and tea, and a glass of water.
  b.loft(
    [
      [0, 0.056],
      [0.012, 0.064],
      [0.122, 0.067],
      [0.13, 0.066],
      [0.127, 0.056],
      [0.081, 0.054],
    ],
    blue,
    16,
    [-0.412, 0.815, 0.174],
  );
  b.hoop([-0.474, 0.882, 0.174], 0.045, 0.011, blue);
  b.shaft([-0.412, 0.913, 0.174], [-0.412, 0.918, 0.174], 0.058, '#65362e', 0.058, 18);
  b.loft(
    [
      [0, 0.046],
      [0.006, 0.048],
      [0.142, 0.057],
      [0.146, 0.057],
    ],
    '#94d5e0',
    16,
    [0.357, 0.813, -0.207],
  );
  b.hoop([0.357, 0.958, -0.207], 0.057, 0.004, '#e7ffff', horizontal, 20);
  b.hoop([0.357, 0.919, -0.207], 0.055, 0.003, '#3c90ac', horizontal, 20);
  b.shaft([0.316, 0.839, -0.18], [0.311, 0.945, -0.175], 0.004, '#e5ffff');
  b.loft(
    [
      [0, 0.054],
      [0.14, 0.068],
    ],
    brass,
    16,
    [0.531, 0.814, -0.232],
  );
  for (let i = -2; i <= 2; i++)
    b.shaft(
      [0.537, 0.854, -0.212],
      [0.537 + 0.03 * i, 1.08 + 0.022 * Math.cos(i * 3), -0.211 + 0.019 * Math.sin(i * 3)],
      0.008,
      i % 2 ? ink : coral,
    );
}

function lamp(b) {
  const enamel = '#206a60';
  b.loft(
    [
      [0, 0.083],
      [0.017, 0.09],
      [0.035, 0.074],
      [0.054, 0.026],
    ],
    enamel,
    24,
    [-0.585, 0.813, -0.224],
  );
  const a = [-0.585, 0.854, -0.224],
    elbow = [-0.683, 1.206, -0.239],
    tip = [-0.427, 1.503, -0.198];
  for (const z of [-0.018, 0.018])
    for (const [p, q] of [
      [a, elbow],
      [elbow, tip],
    ]) {
      b.shaft([p[0], p[1], p[2] + z], [q[0], q[1], q[2] + z], 0.009, enamel);
    }
  for (const p of [a, elbow, tip]) b.shaft([p[0], p[1], p[2] - 0.043], [p[0], p[1], p[2] + 0.043], 0.021, brass);
  const start = [-0.687, 1.232, -0.243],
    to = [-0.571, 1.246, -0.235];
  for (let i = 0; i < 9; i++)
    b.shaft([start[0] + i * 0.012, start[1] - 0.008, start[2]], [start[0] + i * 0.012 + 0.007, to[1], to[2]], 0.002, iron);
  b.wire(
    [
      [-0.598, 0.82, -0.224],
      [-0.72, 0.819, -0.293],
      [-0.71, 0.795, -0.4],
      [-0.693, 0.42, -0.418],
      [-0.78, 0.114, -0.3],
    ],
    0.005,
    iron,
  );
  b.loft(
    [
      [0, 0.118],
      [0.014, 0.119],
      [0.065, 0.083],
      [0.094, 0.043],
      [0.141, 0.037],
    ],
    enamel,
    24,
    [-0.395, 1.386, -0.15],
    [0.16, 0, 0.35],
  );
  b.ball([-0.39, 1.388, -0.14], [0.079, 0.03, 0.079], lit('#fff0a6', 0.85), [0.16, 0, 0.35]);
  // A cut stem in a terracotta pot at the edge of the light.
  b.loft(
    [
      [0, 0.064],
      [0.116, 0.088],
      [0.124, 0.093],
      [0.144, 0.093],
    ],
    '#af4837',
    14,
    [0.738, 0.813, -0.243],
  );
  b.shaft([0.738, 0.95, -0.243], [0.738, 0.958, -0.243], 0.087, '#4f3629');
  for (let i = 0; i < 8; i++) {
    const t = i * 2.41,
      h = 0.071 + 0.097 * Math.sin((3.14 * i) / 8);
    const x = 0.738 + 0.089 * Math.sin(t),
      y = 0.94 + h,
      z = -0.243 + 0.078 * Math.cos(t);
    b.shaft([0.738, 0.948, -0.243], [x, y, z], 0.004, green);
    b.ball([x, y, z], [0.033, 0.074, 0.014], i % 2 ? '#508460' : '#679d53', [0.29, t, Math.cos(t) * 0.68], 7);
  }
}

function computer(root, part) {
  const b = part();
  b.box([0, 0.825, 0.029], [0.492, 0.022, 0.353], tin, 0.009);
  b.box([0, 0.838, 0.13], [0.169, 0.003, 0.085], '#98adbb', 0.001);
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 14; i++) {
      if (j === 5 && i >= 4 && i < 10) continue;
      b.box([-0.205 + i * 0.0315, 0.84, -0.098 + j * 0.031], [0.028, 0.01, 0.026], iron, 0.002);
    }
  b.box([0, 0.84, 0.057], [0.161, 0.01, 0.025], iron, 0.002);
  const lid = joint(root, 0, 0.84, -0.14),
    panel = part(lid);
  lid.rotation.x = -0.17;
  panel.box([0, 0.158, 0], [0.494, 0.329, 0.015], iron, 0.006);
  panel.box([0, 0.162, 0.009], [0.468, 0.286, 0.004], lit('#cadae1', 0.15));
  panel.box([0, 0.295, 0.012], [0.468, 0.021, 0.005], ink);
  for (let i = 0; i < 3; i++) panel.ball([-0.22 + 0.014 * i, 0.296, 0.017], 0.004, [coral, '#ffc85f', '#38886c'][i]);
  const report = joint(lid),
    r = part(report);
  r.box([-0.144, 0.152, 0.013], [0.166, 0.265, 0.004], blue);
  r.ball([-0.145, 0.191, 0.019], [0.038, 0.041, 0.002], lit('#c3f7ff', 0.24));
  r.shaft([-0.145, 0.197, 0.019], [-0.145, 0.258, 0.019], 0.032, lit('#c3f7ff', 0.24), 0.001, 13);
  for (let i = 0; i < 4; i++) r.box([-0.144, 0.121 - i * 0.014, 0.017], [i === 3 ? 0.074 : 0.122, 0.005, 0.002], lit(white, 0.31));
  for (let i = 0; i < 5; i++) {
    const y = 0.237 - i * 0.04;
    r.box([0.014, y, 0.016], [0.082, 0.006, 0.003], ink);
    r.box([0.135, y, 0.016], [0.14, 0.009, 0.004], '#7dabae');
    r.box([0.073 + 0.019 * (i % 3), y, 0.019], [0.026 + 0.038 * (i % 3), 0.01, 0.004], i === 2 ? coral : blue);
  }
  const sheet = joint(lid),
    grid = part(sheet);
  grid.box([-0.11, 0.15, 0.013], [0.23, 0.238, 0.003], '#a4bcc1');
  for (let i = 0; i < 100; i++) {
    const x = -0.211 + (i % 10) * 0.0223,
      y = 0.25 - Math.floor(i / 10) * 0.022;
    grid.box([x, y, 0.016], [0.019, 0.019, 0.003], i < 2 ? green : '#eff7ed');
  }
  const extra = joint(sheet),
    cell = part(extra);
  cell.box([-0.1664, 0.25, 0.019], [0.019, 0.019, 0.003], green);
  grid.box([0.124, 0.226, 0.016], [0.18, 0.013, 0.002], green);
  for (let i = 0; i < 3; i++) grid.box([0.119, 0.076 - i * 0.014, 0.016], [i === 2 ? 0.11 : 0.16, 0.005, 0.002], '#719197');
  // The only difference between a two and a three is one stroke.
  for (let i = 0; i < 3; i++) grid.box([0.085, 0.105 + i * 0.049, 0.016], [0.052, 0.009, 0.006], ink);
  grid.box([0.11, 0.178, 0.016], [0.009, 0.051, 0.008], ink);
  const digit = joint(sheet, 0.06, 0.13, 0.017);
  part(digit).box([0, 0, 0], [0.009, 0.05, 0.008], ink);
  grid.hoop([0.149, 0.179, 0.017], 0.011, 0.004, ink, undefined, 12);
  grid.hoop([0.19, 0.13, 0.017], 0.011, 0.004, ink, undefined, 12);
  grid.shaft([0.139, 0.114, 0.017], [0.2, 0.195, 0.017], 0.004, ink);
  return { report, sheet, extra, digit };
}

export function afterHours(world) {
  const { stage, clock, calm } = world;
  const desk = clay(
    world,
    'Pureflow after hours',
    (root, part) => {
      const [x, , z] = local([-4.38, 0, 77.17]);
      root.position.set(x, stage.ground.height(x, z), z);
      const b = part();
      worktop(b);
      lamp(b);
      return computer(root, part);
    },
    { warmth: 0.24 },
  );
  // The place only receives ticks once the car is nearby. Until then the
  // tiny interior can be seen through the far side of the valley in Porvoo.
  desk.root.visible = false;
  let age = 0;
  return (dt) => {
    desk.root.visible = clock.s >= roadMeter(656) && clock.s <= roadMeter(825);
    const t = clock.cinema === 'full' ? clock.elapsed - 443 : clock.cinema === 'short' ? clock.elapsed - 133 : ((age += dt) % 21) - 7;
    // In the short film the contrast with real sales comes in the same
    // sentence. Change the cell on “improve sales” and hold the result.
    const edit = clock.cinema === 'short' ? 2.7 : 7;
    const flip = calm ? +(t > edit) : smooth(edit - .2, edit + .05, t);
    desk.report.visible = t < 0;
    desk.sheet.visible = !desk.report.visible;
    desk.extra.visible = flip > 0.5;
    desk.digit.position.x = 0.06 + flip * 0.05;
  };
}
