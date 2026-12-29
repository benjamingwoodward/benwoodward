// A small address is a whole building. The street and the delivery side
// share one roof, with rooms between. Layers are built from the inside out.
import { pair, PI, vary, metal, lit, ink } from './kit.js';
import {
  bookPile,
  flowers,
  lamp,
  parcel,
  sack,
  shelf,
  black,
  brass,
  green,
  paper,
  pine,
  dark,
  wood,
  gold,
  red,
  iron,
  blue,
} from './goods.js';

// A sign painter's alphabet on a six-point grid. The strokes are real raised
// lettering. It casts the same little shadows as the shop mouldings.
const paths = {
  A: '719 35',
  B: '702597 35',
  C: '2103789',
  D: '70125987',
  E: '2079 35',
  F: '702 35',
  G: '2037954',
  H: '07 29 35',
  I: '02 18 79',
  J: '2973',
  K: '07 32 39',
  L: '079',
  M: '70429',
  N: '7092',
  O: '02970',
  P: '70253',
  Q: '02970 49',
  R: '70253 49',
  S: '203597',
  T: '02 18',
  U: '0792',
  V: '082',
  W: '07492',
  X: '09 27',
  Y: '042 48',
  Z: '0279',
};
const points = [
  [-0.32, 0.5],
  [0, 0.5],
  [0.32, 0.5],
  [-0.32, 0],
  [0, 0],
  [0.32, 0],
  [0.28, -0.14],
  [-0.32, -0.5],
  [0, -0.5],
  [0.32, -0.5],
];
export function nameplate(k, text, x, y, z, h, c = paper) {
  k.grade(0, () => {
    for (let i = 0; i < text.length; i++) {
      const left = x + (i - (text.length - 1) * 0.5) * h * 1.06;
      for (const line of (paths[text[i]] || '').split(' ')) {
        let last;
        for (const j of line) {
          const p = [left + points[j][0] * h, y + points[j][1] * h, z];
          if (last) k.beam(last, p, h * 0.114, ink(c), h * 0.114);
          last = p;
        }
      }
    }
  });
}

export function awning(k, x, z, w, c, y = 2.33, deep = 0.75) {
  const { box, ball } = k,
    n = Math.ceil(w / 0.254) | 1;
  for (let i = 0; i < n; i++) {
    const a = x + w * ((i + 0.5) / n - 0.5),
      t = i % 2 ? paper : c,
      wide = w / n;
    box(a, y + 0.08, z + deep * 0.5, wide + 0.004, 0.063, deep * 1.08, t, 0.325);
    box(a, y - 0.127, z + deep, wide, 0.168, 0.06, t);
    ball(a, y - 0.193, z + deep, wide * 0.59, 0.098, 0.036, t);
  }
  for (const s of pair) k.beam([x + 0.46 * w * s, y - 0.33, z], [x + 0.46 * w * s, y - 0.08, z + deep], 0.032, iron);
}

export function arch(k, x, y, z, r, t, c, depth = 0.19) {
  const { box } = k;
  const m = 13;
  for (let i = 0; i < m; i++) {
    const a = (PI * (i + 0.5)) / m,
      v = r + t * 0.5;
    box(
      x + v * Math.cos(a),
      y + v * Math.sin(a),
      z,
      t * (i === 6 ? 1.6 : 1),
      (PI * (v + t * 0.37)) / m,
      depth,
      vary(c, (i % 3) * 0.058 + 0.92),
      0,
      0,
      a,
    );
  }
  for (const s of pair) {
    box(x + s * (r + t * 0.5), y * 0.5, z, t, y, depth, c);
    box(x + s * (r + t * 0.5), y, z, t + 0.08, 0.153, depth + 0.076, vary(c, 1.08));
  }
}

export function door(k, x, z, c = green, w = 1.01, y = 0, litDoor = false) {
  const { box, pole, ball } = k;
  box(x, y + 1.08, z - 0.119, w, 2.16, 0.185, black);
  box(x, y + 1.02, z - 0.039, w - 0.107, 2.041, 0.084, c);
  for (const s of pair) {
    box(x + s * w * 0.48, y + 1.068, z + 0.035, 0.098, 2.136, 0.173, paper);
    for (let i = 0; i < 2; i++) {
      const u = x + s * w * 0.189,
        v = y + 0.301 + 0.453 * i;
      box(u, v, z + 0.009, w * 0.32, 0.366, 0.034, vary(c, 0.69));
      box(u, v, z + 0.022, w * 0.256, 0.309, 0.026, vary(c, 1.185));
    }
  }
  box(x, y + 1.54, z + 0.011, w * 0.707, 0.753, 0.057, litDoor ? lit(0xffbe61) : metal(0x496374));
  box(x, y + 1.541, z + 0.049, 0.031, 0.753, 0.032, vary(c, 1.25));
  box(x, y + 1.541, z + 0.049, w * 0.71, 0.032, 0.032, vary(c, 1.24));
  box(x, y + 2.078, z + 0.04, w + 0.12, 0.137, 0.187, paper);
  box(x, y + 2.178, z + 0.072, w + 0.215, 0.074, 0.223, 0xe7d1ad);
  box(x, y + 0.864, z + 0.053, 0.229, 0.064, 0.027, brass);
  pole(x - 0.341 * w, y + 1.016, z + 0.065, 0.061, 0.053, brass, PI / 2);
  ball(x - 0.341 * w, y + 1.016, z + 0.122, 0.047, 0.047, 0.048, brass);
  box(x, y + 0.019, z + 0.148, w + 0.28, 0.092, 0.304, 0xb7a494);
}

function panes(k, x, y, z, w, h, c, n = 2, horiz = true) {
  const { box } = k;
  for (const s of pair) {
    box(x + s * w * 0.5, y + h * 0.5, z, 0.068, h + 0.12, 0.121, c);
    box(x, y + (s + 1) * h * 0.5, z, w + 0.124, 0.082, 0.127, c);
  }
  box(x, y - 0.046, z + 0.039, w + 0.223, 0.066, 0.245, c);
  for (let i = 1; i < n; i++) box(x + w * (i / n - 0.5), y + h * 0.5, z, 0.04, h, 0.063, c);
  if (horiz) box(x, y + h * 0.62, z, w, 0.036, 0.065, c);
}

function window(k, x, y, z, w, h, frame, kind, open, detail) {
  const { box, ball, pole } = k;
  const honey = 0xf8b662,
    glass = 0x4e6475;
  box(x, y + h * 0.5, z - 0.055, w, h, 0.065, open ? lit(honey, 0.39) : metal(glass));
  panes(k, x, y, z, w, h, frame, kind === 'loft' ? 3 : 2);
  k.grade(0, () => {
    box(x, y + h * 0.5, z - 0.007, 0.035, h, 0.029, frame);
    if (open) {
      for (const s of pair) box(x + s * w * 0.335, y + h * 0.5, z - 0.016, 0.183 * w, h, 0.033, 0xf9d9b9, 0, 0, s * 0.044);
      if (detail % 3 === 1) {
        pole(x, y + 0.244, z + 0.001, 0.022, 0.471, iron);
        ball(x, y + 0.453, z + 0.008, 0.199, 0.123, 0.089, lit(0xffcb60));
      } else if (detail % 3 === 2) {
        ball(x, y + 0.103, z, 0.115, 0.146, 0.041, 0x352a38);
        ball(x + 0.039, y + 0.236, z, 0.092, 0.098, 0.041, 0x352a38);
        for (const s of pair) box(x + 0.039 + s * 0.071, y + 0.303, z, 0.043, 0.092, 0.014, black, 0, 0, 0.378 * s);
      }
    }
  });
}

/** The room is deeper than its window, with splayed side reveals. Its shelves,
 * bed or desk can still be seen from the driver's seat on the diagonal. */
function chamber(k, x, y, w, h, frame, kind, style, bright) {
  const { box, ball, shade, grade } = k;
  shade(0.51, bright ? 1.18 : 0.52, () => {
    box(x, y + h * 0.5, -0.934, w + 0.047, h + 0.06, 0.065, bright ? 0xc98755 : 0x65535b);
    for (const s of pair) {
      box(x + s * w * 0.5, y + h * 0.5, -0.487, 0.071, h + 0.11, 0.914, 0xaa7b5c);
      box(x, y + (s + 1) * h * 0.5, -0.481, w, 0.074, 0.934, dark);
    }
    if (kind === 'office') {
      box(x, y + 0.177, -0.368, w * 0.84, 0.048, 0.448, wood);
      box(x + 0.21, y + 0.434, -0.548, 0.57, 0.347, 0.061, black, -0.121);
      box(x + 0.21, y + 0.434, -0.511, 0.515, 0.287, 0.028, lit(0xaddade, 0.43), -0.121);
      box(x + 0.21, y + 0.223, -0.25, 0.461, 0.029, 0.158, 0x3f4551);
      for (let j = 0; j < 4; j++) box(x + 0.21, y + 0.239, -0.205 - j * 0.028, 0.388, 0.012, 0.017, 0xacb7bb);
      bookPile(k, x - 0.34, y + 0.209, -0.28, 3);
      k.pole(x - 0.114, y + 0.289, -0.242, 0.054, 0.177, metal(0xb2d7de));
      k.pole(x - 0.114, y + 0.356, -0.242, 0.058, 0.01, paper);
    } else {
      box(x + 0.076, y + 0.165, -0.57, w * 0.772, 0.27, 0.556, pine);
      box(x + 0.146, y + 0.303, -0.53, w * 0.641, 0.181, 0.46, style % 2 ? blue : red);
      ball(x - w * 0.291, y + 0.357, -0.473, w * 0.113, 0.129, 0.227, paper);
      box(x - 0.171, y + h * 0.654, -0.879, 0.664, 0.536, 0.061, dark);
      box(x - 0.171, y + h * 0.654, -0.837, 0.571, 0.438, 0.038, 0x8d9c9a);
      ball(x - 0.052, y + h * 0.708, -0.815, 0.08, 0.08, 0.026, 0xffcc66);
      box(x - 0.171, y + h * 0.566, -0.811, 0.569, 0.144, 0.021, green);
    }
    grade(0, () => {
      for (const s of pair)
        for (let i = 0; i < 3; i++) {
          const u = x + s * (w * 0.5 - 0.068 * i - 0.06);
          box(u, y + h * 0.5, -0.137, 0.069, h, 0.089, vary(style % 2 ? paper : 0xc76446, i % 2 ? 0.83 : 1), 0, 0, s * 0.065);
        }
      box(x + 0.235, y + h - 0.226, -0.55, 0.018, 0.432, 0.017, iron);
      k.pole(x + 0.235, y + h - 0.414, -0.55, 0.139, 0.107, bright ? lit(0xffd376) : gold);
    });
  });
  panes(k, x, y, 0.041, w, h, frame, kind === 'office' ? 3 : 2);
}

function shop(k, w, c, trade, cornice, label, trim) {
  const { box, shade, pole } = k;
  const left = -w * 0.5,
    right = w * 0.5,
    x = 0.563,
    wide = w - 1.747;
  // Recessed front counter. Columns break the opening into a door and shop glass.
  box(left + 0.701, 1.22, -0.513, 1.36, 2.44, 0.949, c);
  door(k, left + 0.689, 0.066, trim, 1.012, 0, true);
  box(right - 0.129, 1.221, -0.499, 0.257, 2.44, 1.01, c);
  box(x, 0.263, -0.491, wide + 0.141, 0.526, 1.047, c);
  box(x, 2.36, -0.47, wide + 0.184, 0.296, 1.057, c);
  shade(0.5, 1.04, () => {
    box(x, 1.269, -0.984, wide + 0.197, 1.965, 0.194, 0x784832);
    box(x, 0.536, -0.394, wide + 0.173, 0.078, 0.851, pine);
    shelf(k, trade, x, 0.589, -0.252, wide * 0.89, trade === 'books' ? 3 : 2);
    if (trade === 'books' || trade === 'bottles' || trade === 'papers') shelf(k, trade, x, 1.544, -0.669, wide * 0.9, 2);
    else {
      box(x, 1.416, -0.698, wide * 0.921, 0.074, 0.391, wood);
      shelf(k, trade, x, 1.463, -0.615, wide * 0.89, 1);
    }
    for (const s of pair) {
      pole(x + s * wide * 0.235, 2.06, -0.321, 0.012, 0.41, iron);
      pole(x + s * wide * 0.235, 1.905, -0.321, 0.127, 0.089, lit(0xffc579, 0.92));
    }
  });
  panes(k, x, 0.519, 0.061, wide + 0.087, 1.695, trim, 3);
  box(0, 2.59, 0, w + 0.042, 0.393, 0.234, cornice);
  for (const s of pair) {
    box(s * (w * 0.5 - 0.091), 1.274, 0.041, 0.199, 2.48, 0.261, cornice);
    box(s * (w * 0.5 - 0.091), 0.204, 0.05, 0.243, 0.414, 0.304, trim);
    box(s * (w * 0.5 - 0.091), 2.27, 0.052, 0.25, 0.168, 0.314, trim);
    box(0, 2.59 + s * 0.196, 0.071, w + 0.071, 0.041, 0.178, trim);
  }
  if (label) nameplate(k, label, 0, 2.59, 0.137, 0.215);
}

function brickwork(k, w, y, h, windows, paint) {
  const { random: r } = k;
  // Short runs of courses here and there let the eye fill the rest in.
  k.grade(0, () => {
    for (let i = 0; i < 39; i++) {
      const a = (r() - 0.5) * (w - 0.401),
        b = y + Math.floor((r() * h) / 0.172) * 0.172;
      if (windows.some(([x, v, width, height]) => Math.abs(a - x) < width * 0.5 + 0.21 && b > v - 0.11 && b < v + height + 0.11)) continue;
      k.box(a, b, 0.009, 0.295 + 0.084 * r(), 0.128, 0.03, vary(paint, 0.796 + 0.394 * r()));
    }
  });
}

export function roof(k, w, d, h, c, type, style = 0) {
  const { box, grade, beam } = k;
  const rise = type === 'flat' ? 0 : type === 'ranch' ? 0.76 : type === 'brick' ? 1.083 : 1.523;
  const slope = Math.atan2(rise, w * 0.5),
    run = Math.hypot(w * 0.5, rise),
    top = type === 'brick' ? 0x434657 : style % 2 ? 0x446061 : 0x73423b;
  grade(2, () => {
    if (!rise) {
      box(0, h, -d * 0.5, w + 0.189, 0.187, d + 0.231, 0x55535d);
      box(0, h + 0.143, 0, w + 0.176, 0.349, 0.188, c);
      box(0, h + 0.319, 0, w + 0.282, 0.064, 0.254, paper);
      box(0.43, h + 0.33, -d * 0.667, 1.07, 0.664, 1.094, 0x74918a);
      return;
    }
    k.ridge(0, h, -d * 0.5, w, rise, d, c);
    for (const s of pair) {
      box(s * w * 0.251, h + rise * 0.5, -d * 0.5, run + 0.269, 0.129, d + 0.361, top, 0, 0, -s * slope);
      box(s * w * 0.251, h + rise * 0.5, 0.213, run + 0.292, 0.148, 0.082, paper, 0, 0, -s * slope);
    }
    box(0, h + rise + 0.077, -d * 0.5, 0.164, 0.122, d + 0.373, top);
  });
  grade(1, () => {
    if (rise) {
      for (let i = 1; i < 7; i++)
        for (const s of pair) {
          const f = i / 7;
          box(s * w * 0.5 * f, h + rise * (1 - f) + 0.085, -d * 0.5, 0.054, 0.046, d + 0.345, vary(top, 1.21));
        }
      for (const s of pair) beam([0, h + rise, -d - 0.177], [s * (w * 0.5 + 0.084), h, -d - 0.177], 0.123, 0xc9b59e);
      if (type === 'timber') {
        window(k, 0, h + 0.286, 0.053, 0.594, 0.648, paper, 'loft', false, 1);
        for (const s of pair) beam([s * w * 0.4, h + 0.035, 0.031], [0, h + 0.18, 0.031], 0.059, wood);
      }
    }
    if (type === 'flat' || type === 'ranch') return;
    const u = (style % 2 ? 1 : -1) * w * 0.262,
      z = -d * (style % 3 ? 0.71 : 0.31);
    box(u, h + rise * 0.604 + 0.325, z, 0.461, rise * 0.799 + 1, 0.594, 0x98513e);
    box(u, h + rise + 0.761, z, 0.559, 0.131, 0.692, 0xe2c39a);
    for (const s of pair) {
      k.pole(u, h + rise + 0.981, z + s * 0.15, 0.112, 0.4, 0xbd7454);
      k.pole(u, h + rise + 1.16, z + s * 0.15, 0.134, 0.066, 0xde906f);
    }
  });
}

export function address(k, w, options) {
  const {
    type = 'timber',
    trade = '',
    label = '',
    paint = 0xa35946,
    accent = green,
    trim = paper,
    d = 4.43,
    height = 5.423,
    style = 1,
    striped = false,
    rear = false,
    shutters = false,
    room = 'home',
  } = options;
  const { box, grade, at, solid } = k;
  const top = trade ? 2.79 : 2.614;
  solid(0, -0.042, -d * 0.5, w, d, height);
  grade(2, () => {
    box(0, -0.597, -d * 0.5, w + 0.074, 1.19, d + 0.087, 0x776a69);
    box(0, height * 0.5, -(d + 1) * 0.5, w, height, d - 1, paint);
    for (const s of pair) box(s * (w * 0.5 - 0.065), height * 0.5, -0.51, 0.127, height, 1.06, paint);
  });
  if (trade) shop(k, w, paint, trade, accent, label, trim);
  else {
    box(0, top * 0.5, -0.5, w - 0.12, top, 0.962, paint);
    door(k, 0, 0.042, accent, 0.951, 0, true);
    for (const s of pair) window(k, w * 0.313 * s, 0.779, 0.006, 0.769, 1.14, trim, 'home', style % 3 !== 1, style);
  }
  if (height > top + 0.77) {
    const y = top + 0.403,
      high = Math.min(height - y - 0.268, 1.435),
      wide = w * 0.36,
      mid = style % 2 ? 0.18 : -0.18;
    const a = mid - 0.075,
      b = mid + 0.075;
    const min = -w * 0.5,
      max = w * 0.5,
      lo = mid - wide * 0.5,
      hi = mid + wide * 0.5;
    box((min + lo) * 0.5, (top + height) * 0.5, -0.503, lo - min, height - top, 1, paint);
    box((hi + max) * 0.5, (top + height) * 0.5, -0.503, max - hi, height - top, 1, paint);
    box(mid, (top + y) * 0.5, -0.5, wide, y - top, 1, paint);
    box(mid, (height + y + high) * 0.5, -0.5, wide, height - y - high, 1, paint);
    chamber(k, mid, y, wide, high, trim, room, style, style % 4 !== 1);
    const sideWidth = w * 0.206;
    for (const s of pair) {
      const u = s * w * 0.334 + mid * 0.4;
      window(k, u, y, 0.048, sideWidth, high, trim, room, style % 3 !== 0, style + (s > 0 ? 1 : 0));
      if (shutters)
        for (const t of pair) box(u + t * (sideWidth * 0.5 + 0.105), y + high * 0.5, 0.076, 0.148, high, 0.067, accent, 0, 0.223 * t);
    }
    if (style % 3) flowers(k, (a + b) / 2, y - 0.073, 0.13, wide * 0.78, style % 2 ? red : gold);
    if (type === 'brick')
      brickwork(
        k,
        w,
        top,
        height - top,
        [
          [mid, y, wide, high],
          [-w * 0.334, y, sideWidth, high],
          [w * 0.334, y, sideWidth, high],
        ],
        paint,
      );
    else if (type === 'timber')
      grade(0, () => {
        for (let i = 0; i < 22; i++) {
          const u = w * ((i + 0.5) / 22 - 0.5);
          box(u, top + 0.17, 0.006, 0.024, 0.338, 0.036, vary(paint, 0.796));
          box(u, (height + y + high) * 0.5, 0.006, 0.024, height - y - high, 0.036, vary(paint, 0.796));
        }
      });
    if (height > 7)
      for (let j = 0; j < 3; j++) window(k, w * (j - 1) * 0.315, 5.641, 0.046, 0.882, 1.227, trim, 'home', j !== style % 3, style + j);
  } else if (height > top) box(0, (height + top) / 2, -0.509, w, height - top, 1, paint);
  for (const s of pair) {
    box(s * (w * 0.5 - 0.076), height * 0.5, 0.064, 0.129, height, 0.144, trim);
    box(s * (w * 0.5 - 0.1), height - 0.058, 0, 0.218, 0.233, 0.28, accent);
  }
  box(0, height - 0.036, 0.042, w + 0.143, 0.143, 0.233, trim);
  box(0, height - 0.143, 0.053, w + 0.08, 0.065, 0.104, accent);
  if (type === 'brick')
    grade(0, () => {
      for (let u = -w * 0.45; u < w * 0.48; u += 0.201) box(u, height - 0.192, 0.122, 0.087, 0.162, 0.103, trim);
    });
  if (striped) awning(k, 0.51, 0.132, w - 1.44, accent, 2.21, 0.756);
  lamp(k, -w * 0.5 + 0.182, 2.229, 0.436);
  // The return on a corner lot. Side walls stand alone on the outside
  // of the bend and expose the stairs and back room.
  if (options.corner)
    for (const s of pair)
      at(s * w * 0.5, 0, -d * 0.5, s * PI * 0.5, () => {
        window(k, 0.691, 0.892, 0.073, 1.053, 1.093, trim, 'back', style % 2, style);
        if (height > 4.646) window(k, -0.871, 3.173, 0.071, 1.066, 1.226, trim, 'back', style % 2 === 0, style);
        box(0, 0.253, 0.022, d, 0.494, 0.058, vary(paint, 0.76));
        box(0, 0.515, 0.043, d + 0.033, 0.067, 0.081, trim);
        box(0, height - 0.124, 0.046, d + 0.076, 0.122, 0.114, trim);
        k.pole(-1.797 * s, height * 0.5, 0.143, 0.052, height, iron);
        if (type === 'timber' || type === 'ranch')
          for (let j = 0; j < 7; j++) {
            const u = -1.811 + j * 0.453;
            if (u > 0.036 && u < 1.344) continue;
            box(u, 1.551, 0.023, 0.042, 1.963, 0.047, vary(paint, 0.79));
          }
      });
  // The delivery side, also visible from the water or a neighbouring street.
  at(0, 0, -d, PI, () => {
    door(k, -w * 0.233, 0.052, vary(orientationColor(accent), 0.84), 0.911);
    window(k, w * 0.201, 0.898, 0.073, 1.03, 1.041, trim, 'back', style % 2, 1);
    if (height > 4.3) for (const s of pair) window(k, w * 0.247 * s, 3.256, 0.041, 0.882, 1.098, trim, 'back', style % 2, style);
    k.pole(w * 0.472, height * 0.5, 0.11, 0.048, height, iron);
    if (rear) {
      awning(k, -w * 0.233, 0.019, 1.643, accent, 2.28, 0.574);
      if (trade === 'bread') sack(k, 0.194, 0, 0.47, 0.87);
      else parcel(k, 0.487, 0, 0.38);
    }
  });
  roof(k, w, d, height, paint, type, style);
}

function orientationColor(c) {
  return Array.isArray(c) ? c[0] : c;
}
