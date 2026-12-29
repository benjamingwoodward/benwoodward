// The figures in the smaller scenes. Heights and joint positions follow the
// original island's figures (art/people.py). Local +z faces out of the set.
import * as T from 'three';
import { FIGURE, joint, steel, wood } from './clay.js';
import { portrait } from './portrait.js';
import { hue, rgb } from './brush.js';

const sides = [-1, 1];
const skinTone = {
  light: '#d19978',
  brown: '#855039',
  tan: '#bd805a',
  fair: '#e8b18c',
};
const hairTone = {
  brown: '#674132',
  silver: '#c0b6ac',
  black: '#352c37',
  blond: '#daa960',
  red: '#985032',
};
const graphite = '#382c35',
  linen = '#f7e6c4';
const between = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const move = ([x, y, z], a, b, c) => [x + a, y + b, z + c];
const tint = (paint, other, amount) => '#' + new T.Color(paint).lerp(new T.Color(other), amount).getHexString();

// A single continuous contour, rounded at the shoulder and gathered at
// the cuff. Transport the width along the elbow so folded sleeves don't
// twist. The same cut works for trousers, leather gloves and fingertips.
const open = { first: false, last: false };
const tip = { first: false, last: true };

function fabric(b, rows, shade, n = 8, { first = true, last = true } = {}) {
  const cloth = rows.some(([,w]) => w > .055);
  n = Math.max(cloth ? 22 : 10, n);
  const wash = [], base = rgb(shade), dark = rgb(graphite), light = rgb(linen);
  const p = [],
    faces = [],
    axis = new T.Vector3(1, 0, 0),
    dir = new T.Vector3(),
    cross = new T.Vector3();
  rows.forEach(([at, w, depth = w], i) => {
    const prev = rows[Math.max(0, i - 1)][0],
      next = rows[Math.min(rows.length - 1, i + 1)][0];
    dir.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
    axis.addScaledVector(dir, -axis.dot(dir));
    if (axis.lengthSq() < 0.001) axis.set(0, 1, 0).cross(dir);
    axis.normalize();
    cross.crossVectors(dir, axis);
    for (let k = 0; k < n; ++k) {
      const a = (k * 2 * Math.PI) / n,
        u = w * Math.cos(a),
        v = depth * Math.sin(a);
      const j = i * n + k,
        l = i * n + ((k + 1) % n);
      const fold = cloth ? Math.sin(a*5 + i*.83) * Math.sin(i * Math.PI/(rows.length-1)) : 0;
      const size = 1 + .038 * fold;
      p.push(...move(at, size*(axis.x * u + cross.x * v), size*(axis.y * u + cross.y * v), size*(axis.z * u + cross.z * v)));
      const sky = axis.y * Math.cos(a) + cross.y * Math.sin(a);
      const value = .165 * sky + .092 * fold - .049;
      wash.push(...hue(base, value > 0 ? light : dark, Math.abs(value)));
      if (i) faces.push(j - n, l - n, j, l - n, l, j);
    }
  });
  const end = n * (rows.length - 1);
  for (let k = 1; k < n - 1; ++k) {
    if (first) faces.push(0, k + 1, k);
    if (last) faces.push(end, end + k, end + k + 1);
  }
  surface(b, p, faces, shade, wash);
}

function surface(b, vertices, index, color, wash) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  if (wash) g.setAttribute('wash', new T.Uint8BufferAttribute(wash, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  b.add(g, color);
}

// Front-facing inset panels use the same ellipses as the jacket. Their
// gently curved hems sit just clear of the shirt, even on a bent torso.
function tailor(b, job, base, { shirt, coat, trim }) {
  const outer = coat ?? shirt,
    piped = trim ?? outer;
  const wash = tint(outer, linen, 0.22),
    dark = tint(outer, graphite, 0.46);
  const child = job === 'child',
    mother = job === 'mother',
    reader = job === 'reader';
  const high = mother || reader || job === 'caller' || job === 'next',
    wide = high ? 0.91 : child ? 1.05 : 1;
  const shape = [
    [reader ? -0.19 : -0.061, reader ? 0.225 : 0.194, reader ? 0.172 : 0.146, 0.006],
    [0.011, 0.18, 0.136, 0.008],
    [0.143, high ? 0.153 : 0.17, 0.122, 0.009],
    [0.271, 0.179 * wide, 0.135, 0.016],
    [0.369, 0.193 * wide, 0.136, 0.025],
    [0.431, 0.207 * wide, 0.121, 0.032],
    [0.475, 0.169 * wide, 0.098, 0.039],
    [0.513, 0.08, 0.067, 0.051],
  ];
  b.loft(
    shape.map(([y, a, d, z]) => [y, a, d, -z]),
    outer,
    28,
    [0, base, 0],
  );
  function front(x, y, lift = 0.003) {
    let k = 1;
    while (k < shape.length - 1 && shape[k][0] < y) k++;
    const a = shape[k - 1],
      c = shape[k],
      [, w, d, z] = between(a, c, Math.min(1, (y - a[0]) / (c[0] - a[0])));
    return [x, y + base, z + d * Math.sqrt(Math.max(0.04, 1 - (x / w) ** 2)) + lift];
  }
  function cut(c, sections, lift = 0.004, n = 3) {
    const p = [],
      index = [];
    sections.forEach(([y, left, right, tilt = 0], i) => {
      for (let j = 0; j <= n; ++j) {
        const t = j / n;
        p.push(...front(left + (right - left) * t, y + tilt * (t - 0.5), lift));
        const v = i * (n + 1) + j;
        if (i && j) index.push(v - n - 2, v - n - 1, v, v - n - 2, v, v - 1);
      }
    });
    surface(b, p, index, c);
  }
  const button = (x, y, c = '#e5bd7b', r = 0.008, d = 0.014) => {
    // The convex brass face catches a glint. Its back sits in the cloth.
    const p = front(x, y, d + 0.004),
      index = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * i) / 3;
      p.push(...front(x + r * Math.cos(angle), y + r * Math.sin(angle), d));
      index.push(0, i + 1, ((i + 1) % 6) + 1);
    }
    surface(b, p, index, c);
  };
  const band = (h, width, depth, tall, color) =>
    fabric(
      b,
      [
        [[0, base + h, 0.047], width, depth],
        [[0, base + h + tall, 0.047], width * 0.95, depth * 0.93],
      ],
      color,
      10,
      tip,
    );
  const buttons = (x, first, n, step) => {
    for (let i = 0; i < n; ++i) button(x, first + i * step);
  };
  // The large light and shadow shapes of the lapels, a little off-centre.
  if (coat || job === 'father') {
    const work = job === 'father',
      opening = work ? 0.343 : reader ? 0.296 : 0.17;
    cut(coat ? shirt : linen, [
      [opening, -0.01, 0.012],
      [0.376, -0.064, 0.066],
      [0.45, -0.087, 0.086],
      [0.499, -0.066, 0.071],
    ]);
    for (const s of sides) {
      const lapel = (y, inner, edge) => (s < 0 ? [y, -edge, -inner] : [y, inner, edge]);
      cut(
        piped,
        [
          lapel(opening, 0.003, 0.009),
          lapel(0.365, 0.048, 0.096),
          lapel(0.393, 0.058, 0.123),
          lapel(0.413, 0.065, 0.095),
          lapel(0.437, 0.059, 0.127),
          lapel(0.475, 0.046, 0.093),
          lapel(0.505, 0.035, 0.068),
        ],
        0.011,
      );
      cut(wash, [lapel(0.351, 0.045, 0.05), lapel(0.421, 0.059, 0.066), lapel(0.488, 0.042, 0.051)], 0.014, 1);
    }
    if (reader) {
      for (const s of sides) buttons(s * 0.043, 0.058, 4, 0.067);
      b.loft(
        [
          [0.081, 0.17, 0.142],
          [0.12, 0.166, 0.139],
        ],
        dark,
        12,
        [0, base, 0.009],
      );
      b.box([0.006, base + 0.101, 0.153], [0.06, 0.037, 0.007], steel('#dbad5e'));
      b.box([0.006, base + 0.101, 0.157], [0.046, 0.024, 0.003], outer);
    } else {
      cut(dark, [
        [-0.032, -0.006, 0.013],
        [0.13, -0.005, 0.011],
        [opening, -0.003, 0.009],
      ]);
      buttons(0.005, 0.041, work ? 5 : 3, 0.064);
    }
    if (work) {
      cut(
        dark,
        [
          [0.19, -0.091, -0.076],
          [0.211, -0.14, -0.035],
          [0.303, -0.14, -0.035],
        ],
        0.007,
      );
      cut(
        wash,
        [
          [0.275, -0.14, -0.035],
          [0.296, -0.14, -0.035],
        ],
        0.012,
      );
      b.shaft(front(-0.087, 0.289, 0.011), front(-0.086, 0.373, 0.012), 0.006, '#ea9737', 0.005, 5);
    }
  }
  if (job === 'sailor' || child || job === 'caller') {
    const color = child ? '#ffedaf' : job === 'caller' ? '#f6b477' : '#dce9cd';
    band(0.469, 0.099, 0.083, 0.052, dark);
    band(0.507, 0.094, 0.077, 0.019, piped);
    if (job === 'caller') {
      // A little Fair Isle yoke and warm ribbed roll neck.
      for (let k = -4; k <= 4; ++k) {
        const x = 0.029 * k,
          y = 0.409 + 0.0022 * k * k;
        cut(
          k % 2 ? piped : color,
          [
            [y - 0.019, x - 0.002, x + 0.002],
            [y, x - 0.013, x + 0.013],
            [y + 0.019, x - 0.002, x + 0.002],
          ],
          0.007,
          1,
        );
      }
      band(0.508, 0.092, 0.079, 0.045, outer);
    } else {
      // Knitted Breton stripes continue across the back, towards the sea.
      for (let i = 0; i < 4; ++i) {
        const k = i + 2,
          [h, w, d, z] = shape[k],
          [y, u, v, t] = between(shape[k], shape[k + 1], 0.26);
        b.loft(
          [
            [h, w + 0.003, d + 0.003, -z],
            [y, u + 0.003, v + 0.003, -t],
          ],
          i === 3 ? piped : color,
          12,
          [0, base, 0],
        );
      }
    }
  }
  if (child) {
    const blue = '#306884';
    cut(
      blue,
      [
        [-0.05, -0.158, 0.158],
        [0.09, -0.141, 0.141],
        [0.163, -0.122, 0.124],
        [0.284, -0.116, 0.111],
      ],
      0.012,
    );
    for (const s of sides) {
      const x = 0.088 * s;
      cut(
        blue,
        [
          [0.26, x - 0.018, x + 0.018],
          [0.38, x - 0.018, x + 0.018],
          [0.458, x - 0.015, x + 0.02],
          [0.497, x - 0.023, x + 0.007],
        ],
        0.013,
      );
      button(x, 0.268, '#fbc565', 0.012, 0.018);
    }
    cut(
      '#4c89a1',
      [
        [0.118, -0.006, 0.022],
        [0.147, -0.064, 0.074],
        [0.221, -0.061, 0.069],
      ],
      0.019,
    );
  }
  if (mother || job === 'friend' || reader) {
    const scarf = reader ? '#e1ae6a' : mother ? '#e6ac48' : '#385669';
    const edge = reader ? '#ffe2ac' : mother ? '#ffe5a8' : '#93b8b7';
    band(0.453, 0.124, 0.107, 0.054, scarf);
    band(0.488, 0.122, 0.105, 0.018, edge);
    band(0.504, 0.116, 0.103, 0.025, scarf);
    const side = mother ? 1 : -1;
    const flap = (y, x, w) => [y, side * x - w, side * x + w, 0.025 * side];
    cut(scarf, [flap(0.235, 0.106, 0.011), flap(0.294, 0.083, 0.042), flap(0.388, 0.05, 0.032), flap(0.471, 0.021, 0.039)], 0.025);
    cut(edge, [flap(0.303, 0.08, 0.042), flap(0.317, 0.075, 0.042)], 0.029);
    b.ball([side * 0.023, base + 0.46, 0.161], [0.043, 0.035, 0.031], scarf, [0, 0, 0.4 * side], 6);
    if (mother) {
      cut(dark, [
        [0, -0.015, 0.012],
        [0.231, -0.015, 0.012],
        [0.45, -0.015, 0.012],
      ]);
      buttons(0, 0.052, 5, 0.071);
    }
  }
  if (job === 'next') {
    // A full pleated skirt, two lines of piping and a folded sailor collar.
    b.loft(
      [
        [-0.322, 0.326, 0.225],
        [-0.297, 0.327, 0.226],
        [-0.231, 0.309, 0.213],
        [-0.005, 0.226, 0.167],
        [0.127, 0.172, 0.135],
      ],
      outer,
      12,
      [0, base, 0],
    );
    for (const h of [-0.316, -0.286]) {
      fabric(
        b,
        [
          [[0, base + h, 0], 0.33, 0.229],
          [[0, base + h + 0.012, 0], 0.328, 0.228],
        ],
        linen,
        12,
        open,
      );
    }
    fabric(
      b,
      [
        [[0, base + 0.086, 0], 0.19, 0.154],
        [[0, base + 0.144, 0], 0.175, 0.142],
      ],
      '#a73555',
      12,
      tip,
    );
    band(0.455, 0.139, 0.12, 0.049, linen);
    for (const s of sides) {
      const x = 0.119 * s;
      cut(
        linen,
        [
          [0.341, 0.179 * x - 0.008, 0.179 * x + 0.008],
          [0.449, 0.67 * x - 0.042, 0.67 * x + 0.042],
          [0.489, 0.48 * x - 0.032, 0.48 * x + 0.032],
        ],
        0.013,
      );
    }
    button(0, 0.341, '#e49954', 0.017, 0.021);
  }
  if (job === 'seller') {
    // The yellow raincoat, with a folded hood, storm placket and toggles.
    const lining = '#b75432';
    b.loft(
      [
        [0.29, 0.071, 0.042],
        [0.39, 0.153, 0.066],
        [0.484, 0.143, 0.06],
      ],
      dark,
      8,
      [0, base, -0.111],
    );
    band(0.462, 0.121, 0.113, 0.037, lining);
    band(0.479, 0.123, 0.115, 0.041, outer);
    cut(dark, [
      [-0.058, -0.012, 0.014],
      [0.133, -0.012, 0.014],
      [0.371, -0.012, 0.014],
      [0.479, -0.012, 0.014],
    ]);
    for (const side of sides) {
      const x = side * 0.094;
      cut(
        dark,
        [
          [0.026, x - 0.04, x + 0.04],
          [0.132, x - 0.04, x + 0.04],
        ],
        0.007,
      );
      cut(
        wash,
        [
          [0.101, x - 0.044, x + 0.044],
          [0.143, x - 0.044, x + 0.044],
        ],
        0.013,
      );
    }
    for (const y of [0.195, 0.291, 0.387]) {
      cut(
        lining,
        [
          [y - 0.007, -0.045, 0.044],
          [y + 0.007, -0.045, 0.044],
        ],
        0.016,
      );
      button(0.032, y, '#f6d491', 0.009, 0.022);
    }
  }
  if (job === 'pupil') {
    // The schoolbag is carried high with two ochre webbing straps.
    const canvas = '#e4a536',
      leather = '#a25735';
    b.loft(
      [
        [-0.016, 0.141, 0.071],
        [0.019, 0.177, 0.098],
        [0.293, 0.164, 0.107],
        [0.371, 0.119, 0.063],
      ],
      canvas,
      8,
      [0, base, -0.182],
    );
    b.loft(
      [
        [0.203, 0.162, 0.114],
        [0.233, 0.175, 0.115],
        [0.287, 0.17, 0.111],
        [0.359, 0.134, 0.081],
      ],
      '#f4c254',
      8,
      [0, base, -0.182],
    );
    b.box([0, base + 0.184, -0.297], [0.046, 0.125, 0.016], leather);
    b.box([0, base + 0.159, -0.312], [0.055, 0.042, 0.019], '#f1d297');
    for (const side of sides) {
      const x = side * 0.106;
      cut(
        canvas,
        [
          [0.016, 1.33 * x - 0.016, 1.33 * x + 0.016],
          [0.15, x - 0.017, x + 0.017],
          [0.367, x - 0.019, x + 0.019],
          [0.456, x - 0.019, x + 0.019],
          [0.49, 0.83 * x - 0.017, 0.83 * x + 0.017],
        ],
        0.011,
      );
      cut(
        leather,
        [
          [0.243, x - 0.023, x + 0.023],
          [0.268, x - 0.023, x + 0.023],
        ],
        0.017,
      );
    }
    band(0.468, 0.102, 0.092, 0.059, piped);
  }
  if (job === 'clerk') {
    // Curved canvas bib, ochre trim, an open pocket with two pencils.
    cut(
      '#dbb686',
      [
        [-0.049, -0.151, 0.151],
        [0.095, -0.144, 0.144],
        [0.312, -0.122, 0.122],
        [0.36, -0.108, 0.108],
      ],
      0.012,
      5,
    );
    for (const s of sides) {
      const x = s * 0.094;
      cut(
        linen,
        [
          [0.34, x - 0.014, x + 0.014],
          [0.419, x - 0.015, x + 0.014],
          [0.487, x - 0.022, x + 0.011],
        ],
        0.016,
      );
      button(x, 0.345, '#94683d', 0.009, 0.021);
    }
    cut(
      '#bf8655',
      [
        [0.108, -0.061, 0.075],
        [0.128, -0.084, 0.083],
        [0.222, -0.083, 0.081],
      ],
      0.021,
    );
    cut(
      linen,
      [
        [0.202, -0.084, 0.083],
        [0.215, -0.084, 0.083],
      ],
      0.024,
    );
    for (const s of sides)
      b.shaft(
        front(0.032 + s * 0.013, 0.217, 0.026),
        front(0.038 + s * 0.018, 0.292 + s * 0.016, 0.026),
        0.006,
        s > 0 ? '#963b33' : '#2d6171',
        0.005,
        6,
      );
  }
}

// The palm meets the prop at its original pivot. The first finger and
// thumb can oppose each other; the remaining three fingers move together.
function handShape(b, wrist, palm, s, skin, hold) {
  const at = (...v) => move(palm, ...v);
  const warm = tint(skin, '#ae553d', 0.27);
  const finger = (path, r, c = skin) =>
    fabric(
      b,
      path.map((p, i) => [at(...p), r * (i + 1 === path.length ? 0.58 : i === 0 ? 0.85 : 1)]),
      c,
      5,
      tip,
    );
  if (hold === 'offer') {
    fabric(
      b,
      [
        [wrist, 0.039, 0.027],
        [at(0, 0, -0.016), 0.055, 0.029],
        [at(0, 0, 0.021), 0.054, 0.024],
        [at(-0.002 * s, 0.008, 0.058), 0.035, 0.012],
        [at(-0.005 * s, 0.016, 0.071), 0.018, 0.008],
      ],
      skin,
      7,
      tip,
    );
    finger(
      [
        [-s * 0.021, 0.003, -0.027],
        [-s * 0.053, 0.019, -0.009],
        [-s * 0.054, 0.022, 0.018],
      ],
      0.014,
      warm,
    );
    return;
  }
  if (hold === 'pencil') {
    fabric(
      b,
      [
        [wrist, 0.032, 0.025],
        [at(0.02, 0.003, -0.029), 0.041, 0.03],
        [at(0.007, -0.006, 0.004), 0.043, 0.028],
        [at(-0.008, -0.018, 0.029), 0.031, 0.018],
      ],
      skin,
      7,
      tip,
    );
    finger(
      [
        [0.028, 0.016, -0.002],
        [0.019, 0.027, 0.026],
        [-0.004, 0.008, 0.055],
        [-0.023, -0.013, 0.062],
      ],
      0.012,
    );
    finger(
      [
        [-0.018, 0.003, -0.016],
        [-0.033, 0.003, 0.016],
        [-0.032, -0.013, 0.044],
        [-0.02, -0.019, 0.054],
      ],
      0.014,
      warm,
    );
    finger(
      [
        [0.014, -0.017, 0.014],
        [0.004, -0.026, 0.043],
        [-0.016, -0.033, 0.045],
        [-0.023, -0.032, 0.036],
      ],
      0.011,
    );
    return;
  }
  if (hold === 'phone') {
    fabric(
      b,
      [
        [wrist, 0.03],
        [at(-0.007, -0.018, 0.036), 0.024, 0.047],
        [at(-0.011, 0.012, 0.012), 0.024, 0.046],
        [at(-0.007, 0.028, -0.009), 0.018, 0.028],
      ],
      skin,
      7,
      tip,
    );
    for (let i = -1; i <= 1; ++i)
      finger(
        [
          [-0.019, 0.018 * i, 0.016 - 0.011 * i],
          [-0.003, 0.018 * i, 0.049 - 0.01 * i],
          [0.024, 0.018 * i, 0.054 - 0.009 * i],
          [0.037, 0.017 * i, 0.041 - 0.009 * i],
        ],
        0.011,
      );
    finger(
      [
        [-0.016, -0.014, 0.023],
        [-0.021, 0.019, 0.002],
        [-0.004, 0.038, -0.019],
      ],
      0.014,
      warm,
    );
    return;
  }
  if (hold === 'card') {
    fabric(
      b,
      [
        [wrist, 0.032, 0.027],
        [at(0.008, -0.008, -0.01), 0.041, 0.025],
        [at(0, -0.014, 0.019), 0.036, 0.021],
        [at(0.013, -0.03, 0.038), 0.028, 0.014],
      ],
      skin,
      7,
      tip,
    );
    finger(
      [
        [-0.019, -0.002, -0.027],
        [-0.029, 0.016, 0.003],
        [-0.011, 0.015, 0.027],
        [0.007, -0.012, 0.042],
      ],
      0.014,
      warm,
    );
    finger(
      [
        [0.026, -0.003, 0.017],
        [0.028, -0.032, 0.037],
        [0.018, -0.03, 0.06],
      ],
      0.011,
    );
    return;
  }
  if (hold === 'mug' || hold === 'bag' || hold === 'plane') {
    const q = hold === 'plane' ? 1 : -s;
    fabric(
      b,
      [
        [wrist, 0.031],
        [at(-q * 0.005, 0, -0.009), 0.042, 0.039],
        [at(-q * 0.009, 0.001, 0.022), 0.037, 0.034],
        [at(q * 0.011, -0.005, 0.036), 0.018, 0.025],
      ],
      skin,
      7,
      tip,
    );
    finger(
      [
        [-q * 0.016, 0.021, -0.023],
        [q * 0.004, 0.039, -0.009],
        [q * 0.026, 0.032, 0.018],
        [q * 0.017, 0.025, 0.035],
      ],
      0.014,
      warm,
    );
    finger(
      [
        [-q * 0.019, 0.017, 0.012],
        [q * 0.001, 0.018, 0.04],
        [q * 0.029, 0.018, 0.034],
        [q * 0.033, 0.017, 0.021],
      ],
      0.011,
    );
    return;
  }
  const reach = hold === 'push' ? 0.096 : 0.064;
  fabric(
    b,
    [
      [wrist, 0.03, 0.024],
      [at(0.005 * s, 0.002, -0.016), 0.041, 0.023],
      [at(0, 0, 0.024), 0.04, 0.022],
      [at(0.001, -0.017, 0.047), 0.032, 0.019],
      [at(-s * 0.006, -0.029, reach * 0.9), 0.015, 0.009],
    ],
    skin,
    7,
    tip,
  );
  finger(
    [
      [-s * 0.022, -0.002, -0.022],
      [-s * 0.041, 0.005, 0.007],
      [-s * 0.048, -0.004, 0.031],
    ],
    0.013,
    warm,
  );
  finger(
    [
      [-s * 0.023, 0.004, 0.014],
      [-s * 0.025, 0.002, reach * 0.69],
      [-s * 0.019, -0.016, reach],
    ],
    0.011,
  );
}

function sleeve(a, shoulder, e, wrist, paint, trim, skin, job) {
  const shirt = job === 'father' || job === 'clerk';
  const p = (k) => between(shoulder, e, k),
    q = (k) => between(e, wrist, k);
  const full = job === 'mother' || job === 'caller';
  const shade = tint(paint, graphite, 0.35);
  fabric(
    a,
    [
      [p(-0.167), 0.024],
      [p(-0.083), 0.061],
      [p(0.088), 0.076, 0.08],
      [p(0.41), 0.069, 0.073],
      [p(0.765), full ? 0.076 : 0.063],
      [p(0.86), 0.066],
      [between(p(0.925), q(0.029), .28), 0.067],
      [between(p(0.97), q(0.041), .52), 0.068],
      [between(p(0.985), q(0.088), .81), 0.066],
      [q(0.153), 0.062],
      [q(0.205), 0.066],
      [q(0.28), 0.061],
      ...(shirt
        ? []
        : [
            [q(0.53), full ? 0.069 : 0.056],
            [q(0.754), full ? 0.062 : 0.05],
            [q(0.89), 0.044],
          ]),
    ],
    paint,
    7,
    { last: false },
  );
  if (shirt) {
    fabric(
      a,
      [
        [q(0.24), 0.064],
        [q(0.28), 0.072],
        [q(0.48), 0.069],
        [q(0.501), 0.055],
      ],
      trim,
      7,
      tip,
    );
    fabric(
      a,
      [
        [q(0.474), 0.048],
        [q(0.603), 0.045],
        [wrist, 0.034, 0.031],
      ],
      skin,
      7,
      tip,
    );
  } else {
    fabric(
      a,
      [
        [q(0.773), 0.055],
        [q(0.85), 0.053],
        [wrist, 0.044],
      ],
      trim,
      7,
      tip,
    );
    fabric(
      a,
      [
        [q(0.889), 0.055],
        [q(0.948), 0.052],
      ],
      shade,
      7,
      open,
    );
  }
}

function outfitLegs(part, b, root, hips, seated, walking, pants, shoes, job) {
  const legs = [];
  for (const s of sides) {
    const hip = [s * 0.084, hips, 0],
      loose = s === 1;
    const knee = [s * (seated ? 0.125 : 0.107), 0.45, seated ? 0.379 : 0.009];
    const ankle = [s * (seated ? 0.139 : 0.123), 0.085, seated ? (loose ? 0.463 : 0.327) : loose ? 0.021 : -0.037];
    if (job === 'child') ankle[2] += loose ? 0.049 : 0.009;
    let upper = b,
      lower = b;
    if (walking) {
      const thigh = joint(root, ...hip),
        shin = joint(thigh, ...knee.map((v, j) => v - hip[j]));
      upper = part(joint(thigh, ...hip.map((v) => -v)), FIGURE);
      lower = part(joint(shin, ...knee.map((v) => -v)), FIGURE);
      legs.push({ thigh, shin, side: s, shoe: ankle[2] - knee[2] });
    } else if (job === 'child') {
      // Feet dangling over the bench can swing without sliding the seat.
      const shin = joint(root, ...knee);
      lower = part(joint(shin, ...knee.map((v) => -v)), FIGURE);
      legs.push({ shin, side: s });
    }
    const seam = between(knee, ankle, 0.15),
      down = (t) => between(knee, ankle, t);
    fabric(
      upper,
      [
        [move(hip, 0, 0.011, seated ? -0.09 : 0.008), 0.09, 0.098],
        [between(hip, knee, 0.24), 0.093, 0.099],
        [between(hip, knee, 0.73), 0.08, 0.082],
        [knee, 0.075],
        [seam, 0.069],
      ],
      pants,
      7,
      { first: false, last: walking || job === 'child' },
    );
    fabric(
      lower,
      [
        [between(knee, hip, 0.024), 0.074],
        [seam, 0.07],
        [down(0.33), 0.074],
        [down(0.77), 0.058],
        [down(0.827), 0.063],
        [down(0.873), 0.059],
      ],
      pants,
      7,
      { first: false, last: walking || job === 'child' },
    );
    lower.shaft(down(0.817), down(0.92), 0.065, tint(pants, linen, 0.11), 0.063, 7);
    const [x, , z] = ankle;
    const turn = [0, s * 0.094, 0];
    lower.loft(
      [
        [0.006, 0.063, 0.141, -0.053],
        [0.026, 0.068, 0.141, -0.053],
      ],
      graphite,
      8,
      [x, 0, z],
      turn,
    );
    lower.loft(
      [
        [0.025, 0.067, 0.142, -0.055],
        [0.062, 0.065, 0.139, -0.053],
        [0.081, 0.062, 0.107, -0.024],
        [0.143, 0.06, 0.073],
      ],
      shoes,
      8,
      [x, 0, z],
      turn,
    );
    const lace = job === 'child' ? '#ffe9ba' : tint(shoes, linen, 0.36);
    lower.box([x + 0.009 * s, 0.082, z + 0.105], [0.086, 0.009, 0.021], lace, 0, [0.32, turn[1], 0]);
    if (job === 'child') lower.box([x + 0.012 * s, 0.074, z + 0.135], [0.081, 0.009, 0.018], lace, 0, [0.32, turn[1], 0]);
  }
  return legs;
}

/** Recover the height of the planted sole from the hip, knee and shoe.
 * As weight rolls from heel to toe the figure stays on the pavement. */
export function stride(actor, phase, walking) {
  let floor = Infinity;
  const swing = Math.sin(phase), bend = Math.cos(phase);
  for (const { thigh, shin, side, shoe } of actor.legs) {
    const knee = walking * 0.39 * Math.max(0, side * bend);
    const hip = -side * 0.32 * swing - knee * 0.47;
    thigh.rotation.x = hip;
    shin.rotation.x = knee;
    const foot = hip + knee;
    const down = Math.sin(foot);
    const kneeY = thigh.position.y + shin.position.y * Math.cos(hip) - shin.position.z * Math.sin(hip);
    const sole = kneeY - 0.444 * Math.cos(foot) - (shoe + 0.053) * down - 0.141 * Math.abs(down);
    floor = Math.min(floor, sole);
  }
  return -actor.root.scale.y * floor;
}

/** Hands and elbows are local positions measured from the floor. Shoulder
 * pivots are shared by the sleeves, skin and any prop held against a palm. */
export function person(
  part,
  parent,
  {
    at,
    yaw = 0,
    scale = 1,
    seated = false,
    skin = 'light',
    hair = 'brown',
    style = 'side',
    glasses = false,
    shirt = '#dec28f',
    coat,
    trim,
    pants = '#343a4d',
    shoes = '#65452c',
    hands = [],
    elbows = [],
    walking = false,
    job,
    grip = [],
    resting = [],
    expression = 'smile',
    freckles = false,
    beard = false,
    gaze = 0,
  },
) {
  const root = joint(parent, ...at, yaw);
  root.scale.setScalar(scale);
  const hips = seated ? 0.558 : 0.886,
    spine = joint(root, 0, hips, 0),
    chest = joint(spine, 0, -hips, 0),
    b = part(chest, FIGURE),
    color = skinTone[skin];
  const outer = coat ?? shirt;
  tailor(b, job, hips, { shirt, coat, trim });
  // Slope the neck into the collar and turn it under the jaw. The
  // upper edge stays inside the skull even as the reader looks down.
  fabric(b, [
    [[0, hips + .418, .031], .083, .067],
    [[0, hips + .459, .034], .068, .055],
    [[0, hips + .493, .042], .055, .05],
    [[0, hips + .54, .052], .049, .051],
    [[0, hips + .576, .059], .051, .056],
    [[0, hips + .628, .069], .043, .038],
  ], tint(color, graphite, .31), 24, open);
  const head = joint(chest, 0, hips + (job === 'caller' ? 0.552 : 0.533), 0.079);
  if (scale >= .78) head.scale.set(.95, .96, .95);
  const blink =
    portrait(part(head, FIGURE), {
      role: job,
      skin: color,
      hair: hairTone[hair],
      style,
      glasses,
      expression,
      child: scale < 0.78,
      freckles,
      beard,
      gaze,
    }) ?? (() => {});
  const arms = sides.map((s, i) => {
    const shoulder = [s * 0.187, hips + 0.418, 0.029],
      elbow = elbows[i] ?? [s * 0.243, hips + 0.151, 0.021];
    const hand = hands[i] ?? (seated ? [s * 0.165, 0.64, 0.373] : [s * 0.262, 0.836, 0.092]);
    // A resting arm moves with the chest. Bake it into the same mesh.
    const fixed = resting.includes(i);
    const local = (point) => (fixed ? point : point.map((v, j) => v - shoulder[j])),
      arm = fixed ? chest : joint(chest, ...shoulder),
      a = fixed ? b : part(arm, FIGURE);
    const e = local(elbow),
      palm = local(hand);
    const width = Math.hypot(...e.map((v, j) => v - palm[j]));
    const wrist = between(palm, e, Math.min(0.35, 0.071 / width));
    sleeve(a, local(shoulder), e, wrist, outer, trim ?? outer, color, job);
    handShape(a, wrist, palm, s, color, grip[i]);
    return { joint: arm, hand: joint(arm, ...palm) };
  });
  const legs = outfitLegs(part, walking ? null : part(root, FIGURE), root, hips, seated, walking, pants, shoes, job);
  return { root, spine, head, arms, legs, blink };
}

/** A stoneware mug, with a half-full dark surface and the handle facing a hand. */
export function cup(b, x, y, z, paint = '#f9e5bf', side = 1) {
  b.loft(
    [
      [0, 0.045],
      [0.026, 0.056],
      [0.112, 0.061],
      [0.119, 0.06],
    ],
    paint,
    12,
    [x, y, z],
  );
  b.hoop([x + 0.061 * side, y + 0.064, z], 0.032, 0.009, paint, undefined, 12);
  b.shaft([x, y + 0.119, z], [x, y + 0.121, z], 0.054, '#583728', 0.054, 12);
}

/** Books, jackets, page block, and an embossed rule on the spine. */
export function books(b, at, count) {
  const [x, y, z] = at;
  for (let i = 0; i < count; i++) {
    const color = ['#2a575f', '#d8a54d', '#9a4c3e', '#4e5b84'][i % 4],
      yaw = 0.09 * Math.cos(i * 3.2),
      v = y + 0.023 + 0.046 * i;
    b.box([x, v, z], [0.238, 0.04, 0.166], color, 0, [0, yaw, 0]);
    b.box([x, v, z + 0.008], [0.226, 0.027, 0.163], '#f2dfbd', 0, [0, yaw, 0]);
  }
}

export function chair(b, x, z, angle = 0) {
  const oak = wood('#975d3f');
  const at = (u, y, v) => [x + u * Math.cos(angle) + v * Math.sin(angle), y, z + v * Math.cos(angle) - u * Math.sin(angle)];
  for (const u of [-0.184, 0.184]) {
    b.shaft(at(u, 0, -0.18), at(u, 0.93, -0.24), 0.023, oak);
    b.shaft(at(u, 0, 0.18), at(u, 0.456, 0.18), 0.023, oak);
  }
  for (let i = 0; i < 2; i++) b.box(at(0, 0.728 + i * 0.127, -0.225), [0.42, 0.092, 0.033], oak, 0.008, [0, angle, 0]);
  b.box(at(0, 0.436, 0), [0.462, 0.052, 0.451], wood('#c99563'), 0.017, [0, angle, 0]);
}
