import { location } from '../route.js';
const local = (p) => location(1084, p);
// A cutaway just before the empty stretch of highway. There is one phone
// call going on here, in the same yellow lamplight as the billboard ahead.
import { clay, joint, lit, steel, wood } from './clay.js';
import { books, chair, cup, person } from './neighbors.js';
import { smooth } from './motion.js';

const BASE = local([99.4, 26.86, 60.05]),
  TURN = Math.PI / 2;
const oak = wood('#c78e5c'),
  dark = wood('#694433'),
  pine = wood('#d5ac78'),
  paper = '#f5e8d2';
const red = '#be5343',
  brass = steel('#bd8743'),
  iron = steel('#494452');

/** A pitched roof on a stone footing set into the bank. As with the original
 * workshop, the wall facing the road is open, so a moving camera can see in. */
function cottage(b) {
  porch(b);
  b.box([0, -0.15, 0], [5.65, 0.26, 3.76], dark, 0.035);
  for (let i = 0; i < 15; i++) b.box([0, -0.037, (i - 7) * 0.247], [5.54, 0.07, 0.241], i % 4 ? oak : pine);
  for (const s of [-1, 1]) {
    b.box([s * 2.686, 1.25, 0], [0.16, 2.5, 3.6], '#7a423a');
    b.box([s * 2.59, 1.25, 0], [0.06, 2.5, 3.53], '#d2b088');
    b.box([s * 2.652, 1.26, 1.812], [0.275, 2.56, 0.127], paper, 0.018);
    b.box([s * 2.65, 0.136, 1.84], [0.338, 0.25, 0.152], dark);
    b.box([s * 2.65, 2.46, 1.84], [0.338, 0.19, 0.152], oak);
    b.box([s * 2.53, 0.093, 0], [0.085, 0.185, 3.5], pine);
    for (let i = 0; i < 11; i++)
      b.box([s * 2.783, 0.152 + i * 0.22, 0], [0.06, 0.213, 3.64], i % 3 ? '#a64f40' : '#914538');
    for (let i = 0; i < 9; i++) b.box([s * 2.548, 1.01, (i - 4) * 0.387], [0.025, 1.66, 0.029], pine);
    const angle = Math.atan(0.46);
    b.box([1.54 * s, 3.21, 0], [3.435, 0.184, 4.21], '#374a58', 0.023, [0, 0, -s * angle]);
    b.box([1.54 * s, 3.19, 2.11], [3.46, 0.18, 0.11], paper, 0.01, [0, 0, -s * angle]);
    for (let i = 0; i < 7; i++)
      b.box([1.54 * s, 3.311, -1.88 + i * 0.61], [3.45, 0.034, 0.038], steel('#52657b'), 0, [0, 0, -s * angle]);
    b.shaft([s * 2.56, 2.45, 1.83], [0, 3.67, 1.83], 0.082, oak, 0.082, 6);
    b.shaft([s * 2.57, 1.97, 1.79], [s * 1.89, 2.52, 1.79], 0.062, oak);
  }
  b.box([0, 2.511, 0], [5.29, 0.13, 3.78], dark);
  b.box([0, 2.51, 1.91], [5.86, 0.178, 0.22], pine);
  b.box([0, 2.53, 2.06], [5.93, 0.094, 0.115], paper);
  b.box([0, 0.014, 1.852], [5.62, 0.042, 0.135], pine);
  b.box([0, 1.245, -1.79], [5.39, 2.48, 0.175], '#c3956d');
  for (let i = 0; i < 26; i++)
    b.box([(i - 12.5) * 0.199, 1.252, -1.691], [0.194, 2.524, 0.057], i % 2 ? '#c69166' : '#cda070');
  b.box([0, 0.374, -1.605], [5.14, 0.75, 0.115], '#617871');
  b.box([0, 0.764, -1.566], [5.17, 0.067, 0.21], dark);
  b.box([0, 0.079, -1.545], [5.23, 0.152, 0.131], pine);
  b.box([0, 2.39, -1.592], [5.31, 0.135, 0.201], pine);
  // The loft and the stone chimney are visible from the winding road above.
  for (let i = 0; i < 12; i++) {
    const w = 5.38 - i * 0.45;
    b.box([0, 2.601 + i * 0.098, 0], [w, 0.098, 3.64], i % 4 ? '#944738' : '#a95342');
  }
  b.box([1.6, 3.61, -0.93], [0.53, 1.57, 0.66], '#78645a');
  for (let i = 0; i < 7; i++)
    b.box([1.6, 3.36 + i * 0.148, -0.93], [0.562, 0.134, 0.69], i % 2 ? '#825040' : '#915a4c');
  b.box([1.6, 4.43, -0.93], [0.721, 0.12, 0.852], '#a8a095');
  b.hoop([0, 3.016, 1.856], 0.286, 0.04, pine);
  b.shaft([0, 3.016, 1.83], [0, 3.016, 1.868], 0.27, lit('#ffc774', 0.48), 0.27, 22);
  b.box([0, 3.016, 1.872], [0.047, 0.53, 0.032], dark);
  b.box([0, 3.016, 1.872], [0.53, 0.044, 0.032], dark);
  // One low window. Squared bars, gathered curtains and tiny trees beyond.
  b.box([-0.04, 1.554, -1.61], [1.58, 1.38, 0.09], dark);
  b.box([-0.04, 1.554, -1.555], [1.481, 1.286, 0.033], lit('#45617f', 0.24));
  b.ball([0.28, 1.89, -1.51], [0.11, 0.11, 0.02], lit('#fff1c6', 0.8));
  for (let i = 0; i < 11; i++) {
    const x = -0.732 + 0.131 * i;
    b.shaft([x, 1.047, -1.506], [x, 1.16 + 0.28 * Math.sin(i * 1.51) ** 2, -1.506], 0.12, '#2c4951', 0, 5);
  }
  for (let i = -1; i <= 1; i++) {
    b.box([-0.04 + i * 0.746, 1.554, -1.456], [0.05, 1.29, 0.055], paper);
    b.box([-0.04, 1.554 + i * 0.642, -1.456], [1.54, 0.046, 0.054], paper);
  }
  b.box([-0.04, 0.881, -1.484], [1.85, 0.075, 0.398], paper, 0.012);
  b.shaft([-1.071, 2.256, -1.431], [0.994, 2.256, -1.431], 0.025, brass);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = -0.04 + s * (0.665 + 0.059 * i);
      b.wire(
        [
          [x, 0.851, -1.358],
          [x + 0.068 * s, 1.2, -1.317],
          [x + 0.071 * s, 1.475, -1.295],
          [x - 0.025 * s, 2.14, -1.388],
          [x - 0.037 * s, 2.26, -1.435],
        ],
        0.052,
        i % 2 ? '#b75343' : '#d47658',
      );
    }
    b.box([-0.04 + 0.853 * s, 1.35, -1.241], [0.312, 0.063, 0.051], brass);
  }
}

// The family tends the same flowers on the low road as on the porch above.
function lowRoad(b) {
  for (const side of [-1, 1]) {
    const x = 1.322 * side;
    b.box([x, -1.381, -2.095], [1.432, 0.186, 0.211], '#324d42');
    b.box([x, -1.293, -2.095], [1.474, 0.044, 0.237], '#60816b');
    b.box([x, -1.436, -2.203], [1.419, 0.027, 0.025], oak);
    for (let i = 0; i < 7; i++) {
      const u = x + (i - 3) * 0.196, y = -1.218 + 0.043 * Math.cos(i * 2.4 + side);
      b.ball([u, y, -2.152], [0.168, 0.122, 0.142], i % 3 ? '#4f7142' : '#6b823f', [0.18, 0, 0.53 * Math.sin(i)], 5);
      b.ball([u + 0.023 * side, y + 0.097, -2.22], [0.093, 0.083, 0.089], [red, '#efa858', '#d95137', paper][(i + 1 + side) % 4], null, 5);
    }
  }
  // A shallow stone sill under the green door. Keep it within the line of the handle.
  b.box([0, -4.153, -1.911], [1.461, 0.382, 0.34], '#867464');
  b.box([0, -3.964, -1.928], [1.52, 0.087, 0.349], '#c9bba5');
  b.box([0, -3.858, -2.012], [1.012, 0.112, 0.026], brass);
  // A hanging brass lantern, framed by the two windows.
  b.box([0, -1.118, -1.786], [0.153, 0.273, 0.097], iron);
  b.box([0, -1.057, -2.052], [0.066, 0.063, 0.564], iron);
  b.shaft([0, -1.038, -2.23], [0, -1.204, -2.23], 0.032, brass);
  b.shaft([0, -1.293, -2.23], [0, -1.184, -2.23], 0.223, brass, 0.058, 6);
  b.shaft([0, -1.596, -2.23], [0, -1.284, -2.23], 0.135, lit('#ffe695', 0.87), 0.165, 6);
  b.shaft([0, -1.671, -2.23], [0, -1.587, -2.23], 0.085, brass, 0.182, 6);
  for (const s of [-1, 1]) b.shaft([s * 0.127, -1.617, -2.23], [s * 0.167, -1.277, -2.23], 0.016, iron, 0.016, 4);
  // Rainwater runs down the far corner and into the rock garden.
  b.shaft([-2.72, -3.483, -2.12], [-2.72, 2.236, -2.12], 0.064, iron, 0.064, 6);
  b.shaft([-2.72, 2.226, -2.12], [-2.992, 2.473, -1.995], 0.064, iron, 0.064, 6);
  b.shaft([-2.72, -3.452, -2.12], [-2.99, -3.725, -2.083], 0.064, iron, 0.064, 6);
  for (const y of [-3.046, -1.72, -0.04, 2.102]) {
    b.box([-2.72, y, -1.953], [0.066, 0.062, 0.339], iron);
    b.shaft([-2.72, y - 0.04, -2.12], [-2.72, y + 0.04, -2.12], 0.082, brass, 0.082, 6);
  }
}

/** The hillside drops more than two metres between the back and the front.
 * A stone basement, three rows of siding and a trellised porch carry the room. */
function porch(b) {
  const sage = '#485647',
    spruce = '#21493d',
    slate = '#625952';
  b.box([0, -1.56, 0], [5.44, 2.94, 3.53], slate);
  // Both elevations are seen from the road. From the switchback above
  // the clinic the eye first meets the kitchen, cellar and chimney.
  b.box([0, -3.022, 0], [5.599, 2.676, 3.642], '#827462');
  // The entrance from the low road is in the stone basement. Stagger
  // each course of the retaining wall and set the door into the lintel.
  for (let row = 0; row < 9; row++) {
    const n = 7 + (row % 2);
    for (let i = 0; i < n; i++) {
      const x = 5.59 * ((i + 0.5) / n - 0.5);
      const color = ['#968476', '#988b79', '#776c61', '#897663'][(i + 3 * row) % 4];
      b.box([x, -1.83 - row * 0.287, -1.84], [5.59 / n - 0.024, 0.268, 0.07], color);
    }
  }
  b.box([0, -2.92, -1.9], [1.37, 2.11, 0.12], dark);
  b.box([0, -1.87, -1.945], [1.62, 0.153, 0.22], '#c9bba5');
  for (let i = -3; i <= 3; i++) b.box([i * 0.158, -2.939, -1.976], [0.15, 1.93, 0.058], spruce);
  for (const y of [-2.275, -3.46]) b.box([0, y, -2.02], [1.12, 0.102, 0.052], sage);
  b.ball([0.411, -2.93, -2.065], [0.067, 0.07, 0.065], brass);
  lowRoad(b);
  for (const side of [-1, 1]) {
    b.box([side * 1.46, -2.39, -1.916], [0.93, 0.56, 0.113], dark);
    b.box([side * 1.46, -2.39, -1.98], [0.805, 0.445, 0.04], lit('#ffa959', 0.42));
    for (let i = -1; i <= 1; i++) b.box([side * 1.46 + i * 0.213, -2.39, -2.009], [0.04, 0.475, 0.034], dark);
  }
  for (const side of [-1, 1]) {
    const x = 1.322 * side;
    for (const h of [-0.88, 1.226]) {
      b.box([x, h, -1.911], [1.399, 1.281, 0.136], dark);
      b.box([x, h, -1.991], [1.239, 1.151, 0.043], lit('#ffb763', 0.42));
      for (const r of [-1, 0, 1]) {
        b.box([x + 0.604 * r, h, -2.024], [0.063, 1.21, 0.054], paper);
        b.box([x, h + 0.573 * r, -2.024], [1.292, 0.066, 0.054], paper);
      }
      b.box([x, h - 0.677, -2.036], [1.526, 0.155, 0.321], pine);
      for (const r of [-1, 1]) b.box([x + r * 0.865, h, -1.941], [0.323, 1.309, 0.077], sage);
    }
    for (let j = 0; j < 2; j++) {
      const h = j * 2.168 - 0.907;
      b.box([2.792 * side, h, -0.087], [0.143, 1.311, 1.161], dark);
      b.box([2.876 * side, h, -0.087], [0.034, 1.182, 1.042], lit('#ffc681', 0.39));
      for (const r of [-1, 0, 1]) {
        b.box([2.91 * side, h, -0.087 + r * 0.511], [0.047, 1.219, 0.052], paper);
        b.box([2.91 * side, h + 0.596 * r, -0.087], [0.048, 0.07, 1.109], paper);
      }
    }
  }
  b.box([0, -0.044, -1.875], [5.71, 0.176, 0.295], paper);
  b.box([0, 2.447, -1.875], [5.71, 0.193, 0.314], pine);
  for (let i = 0; i < 9; i++)
    b.box([0, 2.586 + 0.118 * i, -1.824], [5.325 - i * 0.536, 0.115, 0.11], i % 2 ? '#91352c' : '#9a4335');
  for (let i = 0; i < 7; i++) {
    b.box([0, -0.305 - 0.185 * i, 1.78], [5.49, 0.174, 0.126], i % 2 ? '#9d4239' : '#a94939');
    for (const s of [-1, 1])
      b.box([s * 2.731, -0.309 - 0.185 * i, 0], [0.115, 0.172, 3.642], i % 2 ? '#934038' : '#a54939');
  }
  for (const x of [-2.61, -1.44, -0.36, 0.45, 1.5, 2.64]) {
    b.box([x, -1.51, 1.802], [0.134, 3, 0.174], dark);
    b.shaft([x, -1.069, 1.839], [x * 0.89, -0.269, 2.115], 0.055, dark);
  }
  for (const s of [-1, 1]) {
    b.box([s * 1.54, -0.899, 1.838], [0.975, 0.675, 0.046], dark);
    b.box([s * 1.54, -0.899, 1.87], [0.849, 0.56, 0.033], lit('#ff9e4e', 0.63));
    for (const x of [1.307, 1.54, 1.773]) b.box([s * x, -0.899, 1.901], [0.025, 0.579, 0.032], dark);
    b.box([s * 1.54, -0.899, 1.901], [0.849, 0.029, 0.032], dark);
    b.box([s * 1.54, -1.238, 1.89], [1.071, 0.061, 0.227], pine);
    b.box([s * 1.564, -0.023, 2.158], [2.537, 0.09, 0.559], oak);
    b.box([s * 1.016, 0.157, 2.27], [1.656, 0.292, 0.279], dark, 0.018);
    b.box([s * 1.016, 0.307, 2.269], [1.723, 0.053, 0.31], pine, 0.012);
    b.box([s * 1.016, 0.072, 2.406], [1.657, 0.06, 0.04], oak);
    for (let i = 0; i < 16; i++) {
      const x = s * (0.256 + 0.097 * i),
        z = 2.26 + 0.055 * Math.sin(i * 7.59),
        top = 0.403 + 0.181 * Math.sin(i * 1.76) ** 2;
      b.shaft([x, 0.282, z], [x, top, z], 0.008, sage);
      b.ball([x, 0.371, z], [0.08, 0.092, 0.105], i % 2 ? sage : spruce, [0.24, 0.31, ((i % 3) - 1) * 0.52], 6);
      b.ball([x, top, z], [0.052, 0.048, 0.062], i % 4 ? (i % 3 ? '#ca4638' : '#edb95b') : paper, null, 6);
    }
    // A pair of painted urns and lacy wrought-iron brackets.
    b.loft(
      [
        [0, 0.154],
        [0.06, 0.15],
        [0.1, 0.1],
        [0.315, 0.205],
        [0.36, 0.198],
        [0.404, 0.22],
      ],
      '#43676c',
      10,
      [s * 2.33, 0.032, 2.062],
    );
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 0.4;
      b.ball(
        [s * 2.33 + 0.113 * Math.sin(t), 0.522, 2.07 + 0.13 * Math.cos(t)],
        [0.118, 0.247, 0.073],
        i % 2 ? sage : spruce,
        [0.54 * Math.cos(t), 0, -0.54 * Math.sin(t)],
        7,
      );
    }
    b.box([s * 2.679, 2.068, 2.079], [0.042, 0.045, 0.478], iron);
    b.shaft([s * 2.68, 1.921, 1.931], [s * 2.68, 2.076, 2.226], 0.019, iron);
    b.box([s * 2.68, 1.81, 2.25], [0.177, 0.255, 0.177], lit('#ffc273', 0.92));
    b.shaft([s * 2.68, 1.925, 2.25], [s * 2.68, 2.076, 2.25], 0.192, iron, 0.038, 4);
    b.box([s * 2.68, 1.663, 2.25], [0.232, 0.058, 0.232], iron);
  }
  for (let i = 0; i < 9; i++) {
    const x = -2.08 - 0.13 * i,
      y = -0.178 * i,
      z = 1.963 + 0.227 * i;
    b.box([x, y - 0.051, z], [0.825, 0.102, 0.262], oak);
    b.box([x, y - 0.128, z], [0.777, 0.161, 0.093], dark);
  }
  for (const s of [-1, 1]) {
    for (const i of [0, 4, 8]) {
      const x = -2.08 - 0.13 * i + s * 0.416,
        y = -0.178 * i,
        z = 1.963 + 0.227 * i;
      b.box([x, y + 0.204, z], [0.06, 1.124, 0.06], dark);
    }
    b.shaft([-2.08 + s * 0.416, 0.745, 1.963], [-3.12 + s * 0.416, -0.679, 3.779], 0.047, pine);
  }
}

// A bevelled graphite stroke broken into equal lengths so its last visible
// point can stay at the pencil tip even when the viewer scrubs backwards.
const steps = 32;
const trace = (t) => [0.463 + 0.025 * Math.sin(t * Math.PI * 2), 0.823, 0.357 - 0.024 * Math.cos(t * Math.PI * 2)];
const figures = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'];
function numerals(b, value, x, z, ink, buttonY = 0) {
  // The keypad is tilted up towards the seated caller. The same narrow
  // figures on the diary face the opposite side of the table.
  const step = buttonY ? -.005 : .003, tilt = buttonY ? .14 : 0;
  for (const digit of String(value)) {
    for (const segment of figures[digit]) {
      const [dx, dz, vertical] = [
        [0, -2],
        [1, -1, 1],
        [1, 1, 1],
        [0, 2],
        [-1, 1, 1],
        [-1, -1, 1],
        [0, 0],
      ][segment];
      const w = buttonY ? .0026 : .0014, h = Math.abs(step) * 2;
      const y = buttonY ? buttonY + .0116 - tilt * step * dz : .819;
      b.box([x + dx * step, y, z + step * dz], vertical ? [w, .001, h] : [h, .001, w], ink, 0, [tilt, 0, 0]);
    }
    x += 0.01;
  }
}

function furniture(b) {
  // A wall of books, a framed mountain landscape and an old pendulum clock.
  const teal = '#3b6e6f',
    gold = '#e7bb62';
  b.box([1.893, 0.772, -1.32], [1.29, 1.528, 0.4], dark);
  for (let i = 0; i < 4; i++) {
    const y = i * 0.373;
    b.box([1.893, y + 0.04, -1.278], [1.337, 0.059, 0.51], pine);
    for (let j = 0; j < 12; j++) {
      const top = 0.187 + 0.102 * Math.abs(Math.sin(i * 7.881 + j * 1.51)),
        x = 1.355 + j * 0.097;
      b.box([x, y + 0.073 + top * 0.5, -1.114], [0.089, top, 0.139], [gold, teal, red, paper, '#666276'][(i + j) % 5]);
      b.box([x, y + 0.045 + top, -1.04], [0.072, 0.013, 0.008], gold);
    }
  }
  b.box([1.892, 1.56, -1.317], [1.379, 0.063, 0.565], oak, 0.015);
  b.box([-1.729, 1.65, -1.52], [0.933, 0.764, 0.058], dark);
  b.box([-1.729, 1.65, -1.486], [0.864, 0.695, 0.034], paper);
  b.box([-1.729, 1.65, -1.455], [0.776, 0.586, 0.051], '#92b2c3');
  b.ball([-1.54, 1.803, -1.412], [0.073, 0.073, 0.016], gold);
  for (let i = 0; i < 4; i++)
    b.box([-1.958 + 0.159 * i, 1.475, -1.41 + i * 0.013], [0.222, 0.225, 0.015], [teal, '#639085'][i % 2], 0, [
      0,
      0,
      Math.PI / 4,
    ]);
  b.box([-1.729, 1.391, -1.337], [0.778, 0.092, 0.023], '#38586d');
  b.shaft([1.631, 2.007, -1.605], [1.631, 2.007, -1.48], 0.282, dark, 0.281, 20);
  b.shaft([1.631, 2.007, -1.481], [1.631, 2.007, -1.472], .248, brass, .245, 32);
  b.shaft([1.631, 2.007, -1.477], [1.631, 2.007, -1.459], 0.235, paper, 0.235, 20);
  b.shaft([1.631, 2.007, -1.45], [1.631, 2.007, -1.397], .019, brass);
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;
    const a = Math.PI * i / 30;
    b.box([1.631 + .213 * Math.sin(a), 2.007 + .213 * Math.cos(a), -1.456], [.005, .011, .004], dark, 0, [0, 0, -a]);
  }
  for (let i = 0; i < 12; i++) {
    const t = (Math.PI * i) / 6;
    b.box([1.631 + 0.201 * Math.sin(t), 2.007 + 0.201 * Math.cos(t), -1.439], [0.011, 0.034, 0.012], iron, 0, [
      0,
      0,
      -t,
    ]);
  }
  // Upholstered chair, buttoned back, arms and a striped throw.
  const moss = '#4e8679';
  b.box([-1.218, 0.258, -0.337], [1.115, 0.438, 0.92], moss, 0.116);
  b.box([-1.218, 0.782, -0.739], [1.08, 0.937, 0.288], teal, 0.138, [-0.143, 0, 0]);
  b.box([-1.218, 0.368, -0.367], [0.905, 0.198, 0.748], '#6b978b', 0.091);
  for (const s of [-1, 1]) {
    b.box([-1.218 + s * 0.476, 0.518, -0.338], [0.184, 0.472, 0.917], teal, 0.085);
    b.box([-1.218 + s * 0.471, 0.731, -0.338], [0.213, 0.14, 0.93], '#77a193', 0.061);
    for (let i = 0; i < 2; i++) b.ball([-1.218 + s * 0.215, 0.917 + i * 0.19, -0.619], [0.023, 0.023, 0.047], gold);
  }
  for (let j = 0; j < 5; j++)
    b.box([-1.703, 0.81, -0.649 + 0.156 * j], [0.183, 0.046, 0.163], j % 2 ? red : paper, 0.016);
  // A woven rug. The console radio, a floor lamp with a pleated shade.
  b.box([0, 0.006, 0.154], [3.947, 0.019, 2.65], '#833d36');
  b.box([0, 0.017, 0.154], [3.811, 0.007, 2.508], '#d59754');
  b.box([0, 0.023, 0.154], [3.67, 0.007, 2.383], red);
  for (let i = -8; i <= 8; i++) {
    b.box([i * 0.214, 0.029, 1.26], [0.117, 0.005, 0.116], i % 2 ? teal : paper, 0, [0, 0.785, 0]);
    b.box([i * 0.214, 0.029, 1.43], [0.044, 0.005, 0.142], paper);
  }
  b.shaft([-2.125, 0.01, -0.859], [-2.125, 0.065, -0.859], 0.207, brass);
  b.shaft([-2.125, 0.048, -0.859], [-2.125, 1.702, -0.859], 0.024, brass);
  b.shaft([-2.125, 1.44, -0.859], [-2.125, 1.806, -0.859], 0.331, lit('#ffbe71', 0.95), 0.192, 16);
  for (const y of [1.44, 1.806])
    b.hoop([-2.125, y, -0.859], y === 1.44 ? 0.33 : 0.194, 0.013, brass, [-Math.PI / 2, 0, 0]);
  b.ball([-2.125, 1.433, -0.859], [0.053, 0.066, 0.053], lit('#fff2ca'));
  b.box([-2.14, 0.31, 0.344], [0.537, 0.626, 0.58], dark, 0.028);
  b.box([-2.14, 0.624, 0.344], [0.595, 0.042, 0.638], oak, 0.017);
  b.box([-2.14, 0.797, 0.344], [0.483, 0.287, 0.256], wood('#95523c'), 0.04);
  b.box([-2.14, 0.851, 0.477], [0.398, 0.067, 0.023], lit('#ebb35b', 0.65));
  b.box([-2.076, 0.851, 0.491], [0.011, 0.054, 0.013], red);
  for (let i = -3; i <= 3; i++) b.box([-2.14 + i * 0.032, 0.745, 0.474], [0.016, 0.073, 0.01], iron);
  for (const s of [-1, 1]) b.shaft([-2.14 + s * 0.176, 0.745, 0.459], [-2.14 + s * 0.176, 0.745, 0.504], 0.034, brass);
  // Kitchen table, with an appointment diary and a phone that never moves.
  const x = 0.44,
    z = 0.452;
  b.box([x, 0.743, z], [1.826, 0.076, 0.97], oak, 0.027);
  b.box([x, 0.663, z], [1.685, 0.134, 0.814], dark);
  for (const side of [-1, 1])
    for (const edge of [-1, 1]) {
      const p = x + 0.766 * side,
        q = z + 0.366 * edge;
      b.shaft([p, 0, q], [p, 0.695, q], 0.048, dark, 0.066);
      b.ball([p, 0.56, q], 0.075, oak);
    }
  chair(b, 0.482, -0.306);
  books(b, [1.017, 0.786, 0.517], 3);
  cup(b, 0.835, 0.783, 0.194, paper);
  b.box([0.386, 0.793, 0.392], [0.536, 0.02, 0.437], teal, 0.008);
  b.box([0.386, 0.808, 0.392], [0.518, 0.017, 0.416], paper);
  for (let i = 1; i < 7; i++) b.box([0.127 + i * 0.074, 0.818, 0.392], [0.002, 0.002, 0.405], '#aaa492');
  for (let i = 1; i < 6; i++) b.box([0.386, 0.818, 0.184 + 0.069 * i], [0.514, 0.002, 0.002], '#aaa492');
  for (let day = 1; day <= 31; day++) {
    const col = (day + 2) % 7,
      row = Math.floor((day + 2) / 7);
    numerals(b, day, .159 + col * .074, .219 + row * .069, !col || col === 6 ? '#b26955' : '#756d70');
  }
  for (const [i, day] of [2, 6, 11, 14, 17, 21, 25, 30].entries()) {
    const u = 0.165 + 0.074 * ((day + 2) % 7),
      v = 0.219 + 0.069 * Math.floor((day + 2) / 7);
    b.box([u, 0.82, v], [0.057, 0.002, 0.031], i % 2 ? red : gold);
    b.box([u - 0.007, 0.822, v - 0.004], [0.032, 0.001, 0.004], paper);
    b.box([u - 0.011, 0.822, v + 0.002], [0.024, 0.001, 0.002], paper);
  }
  for (let i = 0; i < 9; i++) b.hoop([0.172 + i * 0.052, 0.824, 0.187], 0.016, 0.002, iron, [0, Math.PI / 2, 0], 9);
  b.box([-0.088, 0.819, 0.466], [0.3, 0.082, 0.296], iron, 0.022, [0.14, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 3), x = -.088 + (1 - i % 3) * .06, y = .86 + row * .01, z = .573 - row * .068;
    const digit = i < 9 || i === 10;
    b.box([x, y, z], [.046, .022, .043], digit ? paper : teal, .004, [.14, 0, 0]);
    if (digit) numerals(b, i === 10 ? 0 : i + 1, x, z, '#3a3437', y);
  }
  b.wire(
    [
      [-0.22, 0.823, 0.392],
      [-0.237, 0.791, 0.076],
      [-0.119, 0.76, -0.09],
      [-0.067, 0.72, -0.182],
      [0.167, 0.879, -0.136],
      [0.313, 1.045, -0.119],
    ],
    0.009,
    iron,
  );
  // A pendant over the work, and the cable disappearing into the ceiling.
  b.shaft([0.463, 2.455, 0.183], [0.463, 2.066, 0.183], 0.014, iron);
  b.loft(
    [
      [1.908, 0.251],
      [1.946, 0.249],
      [2.062, 0.098],
      [2.137, 0.072],
    ],
    teal,
    18,
    [0.463, 0, 0.183],
  );
  b.shaft([0.463, 1.907, 0.183], [0.463, 1.917, 0.183], 0.247, lit('#ffe7ac'), 0.247, 18);
  b.ball([0.463, 1.902, 0.183], 0.053, lit('#fff4d9'));
}

/** A relative on the phone writes a date down, then turns back to the person
 * in the armchair. A long wait is the point of the scene. */
function room(root, part) {
  root.position.set(...BASE);
  root.rotation.y = TURN;
  const b = part();
  cottage(b);
  furniture(b);
  const clock = joint(root, 1.631, 2.007, -1.418);
  part(clock).shaft([0, -.032, 0], [0, .177, 0], .008, iron);
  const hour = joint(root, 1.631, 2.007, -1.431);
  part(hour).shaft([0, -.017, 0], [0, .129, 0], .011, iron);
  const father = person(part, root, {
    job: 'elder',
    resting: [1],
    expression: 'wistful',
    grip: ['mug'],
    gaze: 0.46,
    at: [-1.211, 0.034, -0.19],
    seated: true,
    yaw: 0.485,
    style: 'elder',
    hair: 'silver',
    glasses: true,
    shirt: paper,
    coat: '#575c78',
    trim: '#727a98',
    pants: '#61514c',
    hands: [
      [-0.283, 0.796, 0.234],
      [0.137, 0.569, 0.361],
    ],
    elbows: [
      [-0.316, 0.786, 0.048],
      [0.228, 0.698, 0.126],
    ],
  });
  cup(part(father.arms[0].hand), 0.084, -0.05, 0.019, '#d19059', -1);
  const caller = person(part, root, {
    job: 'caller',
    expression: 'intent',
    grip: ['phone', 'pencil'],
    gaze: -0.25,
    at: [0.482, 0.015, -0.302],
    seated: true,
    skin: 'tan',
    hair: 'brown',
    style: 'bun',
    shirt: '#ae4836',
    trim: '#ffd38b',
    pants: '#304257',
    hands: [
      [-0.143, 1.194, 0.133],
      [0.055, 0.856, 0.553],
    ],
    elbows: [
      [-0.29, 0.948, 0.322],
      [0.277, 0.796, 0.258],
    ],
  });
  const phone = part(caller.arms[0].hand);
  phone.shaft([0.029, -0.107, 0.064], [0.028, 0.075, -0.045], 0.036, iron);
  for (const s of [-1, 1]) phone.shaft([0.021, 0.094 * s - 0.011, -0.056 * s], [0.073, 0.094 * s - 0.011, -0.056 * s], 0.055, iron);
  const pencil = part(caller.arms[1].hand);
  pencil.shaft([-0.055, -0.053, 0.081], [0.046, 0.062, -0.002], 0.008, '#ffc542');
  pencil.shaft([-0.068, -0.064, 0.088], [-0.055, -0.053, 0.081], 0.001, iron, 0.008);
  pencil.shaft([0.046, 0.062, -0.002], [0.052, 0.069, -0.007], 0.0085, '#b6b5b2');
  pencil.shaft([0.052, 0.069, -0.007], [0.059, 0.077, -0.013], 0.008, '#ce6452');
  const circle = joint(root),
    graphite = part(circle);
  for (let i = 0; i < steps; i++) graphite.shaft(trace(i / steps), trace((i + 1) / steps), 0.00155, '#365371', 0.00155, 4);
  return { clock, hour, father, caller, circle };
}

// Ceiling pendant and the lamp by the armchair. Each contributes the most to
// the surfaces that face it, fading to the much cooler exterior on the sill.
function warmth(p, n) {
  const lamp = (x, y, z) => {
    const dx = x - p.x,
      dy = y - p.y,
      dz = z - p.z,
      r2 = dx * dx + dy * dy + dz * dz;
    const toward = (dx * n.x + dy * n.y + dz * n.z) / Math.sqrt(r2 + 0.01);
    return (0.57 + 0.43 * Math.max(-0.8, toward)) / (1 + r2 * 0.45);
  };
  const interior = smooth(-0.22, 0.46, p.y) * (1 - smooth(1.47, 2.36, p.z)) * (1 - smooth(2.16, 2.98, p.y));
  return 0.115 + 0.214 * interior + 0.74 * lamp(0.44, 1.88, 0.19) + 0.68 * lamp(-2.1, 1.48, -0.75);
}

export function makeCalendar(world) {
  const { clock, calm } = world;
  const { root, clock: minutes, hour, caller, father, circle } = clay(world, 'The appointment diary', room, { range: 160, warmth, sky: 0.69 });
  world.solids.add({
    at: [BASE[0], BASE[1] - 2.89, BASE[2]],
    w: 3.82,
    d: 5.58,
    h: 4.7,
    m: 'wood',
    place: world.place.name,
  });
  let passed = 0;
  function tick(dt) {
    const film = clock.cinema === 'full' || clock.reading,
      time = film ? clock.elapsed - 584 : (passed += dt);
    const t = calm ? 23 : film ? time : time % 33;
    const write = smooth(15.5, 17.7, t) * (1 - smooth(19.8, 21, t));
    const turn = smooth(22, 24, t) * (1 - smooth(29, 31, t));
    minutes.rotation.z = calm ? -0.81 : -time * 0.132 - 0.81;
    hour.rotation.z = minutes.rotation.z / 12 - Math.PI / 3;
    const ink = smooth(17.7, 19.8, t);
    circle.visible = ink > 0;
    const line = circle.children[0].geometry;
    line.setDrawRange(0, (Math.floor(ink * steps) * line.index.count) / steps);
    // Rotate about the shoulder to set the tip down, then steer it across
    // the day. Reach the far side with a slight forward roll of the shoulder.
    const [x, , z] = trace(ink),
      arm = caller.arms[1].joint;
    const dip = 0.144 - 0.118 * write,
      out = 0.184 * Math.sin(dip) + 0.612 * Math.cos(dip);
    const yaw = write * (Math.asin((x - 0.669) / Math.hypot(0.2, out)) + Math.atan2(0.2, out));
    arm.rotation.set(-dip, yaw, 0);
    arm.position.z = 0.029 + write * (z + 0.273 - 0.2 * Math.sin(yaw) - out * Math.cos(yaw));
    if (calm) return;
    caller.blink(time);
    father.blink(time + 1.23);
    caller.spine.rotation.y = -0.167 * turn;
    father.spine.rotation.y = 0.119 * turn;
    // Keep the earpiece against her ear while she glances sideways.
    caller.arms[0].joint.rotation.x = -0.156 * turn;
    caller.arms[0].hand.rotation.y = -0.373 * turn;
    caller.head.rotation.set(0.16 + 0.29 * write + 0.039 * Math.sin(time * 2.3), -0.26 - 0.51 * turn, 0.062);
    father.head.rotation.y = 0.349 + 0.491 * turn;
    father.head.rotation.x = 0.056 * Math.sin(time * 1.81) + 0.11 * (1 - turn);
    father.arms[0].joint.rotation.x = 0.11 * Math.sin(time * 0.6);
  }
  const at = root.position.clone();
  at.y += 1.07;
  const touch = () => {
    passed = 16.5;
    world.play('pencil', { at, volume: 0.55 });
  };
  return { tick, thing: { at, r: 1.98, touch } };
}
