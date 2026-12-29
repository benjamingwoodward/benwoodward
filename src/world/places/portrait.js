// Portraits are drawn in millimetres from the chin, facing +z. Each colour
// below is paint in the island's sRGB palette. The mesh stores the washes at
// its vertices; the same skylight and lanterns fall on hair, skin and cloth.
import * as T from 'three';

const tau = 2 * Math.PI;
const sides = [-1, 1];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hue = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));
const ink = rgb('#332034'),
  honey = rgb('#ffcf89'),
  milk = rgb('#fff3d9');
const squash = (x, y) => Math.exp(-x * x - y * y);

function washes(moving = false) {
  const positions = [],
    paint = [],
    indices = [],
    closed = [];
  function point(p, c, shut) {
    positions.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
    if (moving) closed.push(shut[0] / 1000, shut[1] / 1000, shut[2] / 1000);
    paint.push(Math.round(c[0]), Math.round(c[1]), Math.round(c[2]));
    return positions.length / 3 - 1;
  }
  function grid(across, rows, loop, vertex) {
    const n = loop ? across : across + 1,
      start = positions.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i < n; i++) {
        vertex(i / across, j / rows, i, j);
        if (j && i < across) {
          const a = start + (j - 1) * n + i,
            b = start + (j - 1) * n + ((i + 1) % n);
          indices.push(a, b, a + n, b, b + n, a + n);
        }
      }
  }
  function draw(f) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('wash', new T.Uint8BufferAttribute(paint, 3));
    if (moving) g.setAttribute('closed', new T.Float32BufferAttribute(closed, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return f.add(g, '#ffffff');
  }
  return { point, grid, draw };
}

// A lock of hair, lapel-like planes emerging from the roots and narrowing
// to a point. The outside of each sweep catches a streak of warmer colour.
function lock(mesh, rows, colour, out = [0, 0, 1], n = 7, shine = 0.19) {
  const points = rows.map((row) => new T.Vector3(...row));
  const guide = new T.Vector3(...out),
    across = new T.Vector3(),
    normal = new T.Vector3(),
    along = new T.Vector3();
  const dark = hue(colour, ink, 0.37),
    light = hue(colour, honey, shine);
  mesh.grid(n, rows.length - 1, true, (u, v, i, j) => {
    if (!i) {
      along.subVectors(points[Math.min(j + 1, rows.length - 1)], points[Math.max(0, j - 1)]).normalize();
      across.crossVectors(along, guide);
      if (across.lengthSq() < 0.001) across.set(1, 0, 0);
      across.normalize();
      normal.crossVectors(across, along).normalize();
    }
    const c = Math.cos(u * tau),
      s = Math.sin(u * tau);
    const p = points[j]
      .clone()
      .addScaledVector(across, rows[j][3] * s)
      .addScaledVector(normal, rows[j][4] * c);
    const tint = hue(dark, colour, 0.54 + 0.44 * c);
    const flash = (i === 1 ? 1 : i === 0 ? 0.48 : 0.03) * Math.sin(Math.PI * v);
    mesh.point(p.toArray(), hue(tint, light, flash));
  });
}

function hairstyle(mesh, style, hair, child) {
  const elder = style === 'elder',
    crop = style === 'crop',
    wavy = style === 'wave',
    long = wavy || style === 'long' || style === 'bob',
    bun = style === 'bun',
    curl = style === 'curl';
  const light = hue(hair, honey, elder ? 0.31 : 0.19),
    dark = hue(hair, ink, 0.41);
  const w = child ? 1.055 : 1;
  const sweep = (q, c = hair, out, n, shine) => lock(mesh, q, c, out, n, shine);
  // A continuous mass below the individually carved locks. The pointed
  // hairline at the temple is lower than the part and higher than the nape.
  mesh.grid(24, 6, true, (s, t) => {
    const a = s * tau,
      x = Math.sin(a),
      z = Math.cos(a);
    const edge = elder ? 2.06 - 1.29 * z : 1.93 - 0.61 * z - 0.131 * x + 0.06 * Math.sin(5 * a);
    const theta = mix(edge, 0.025, t);
    const size = (elder ? 0.986 : 1.056) + 0.026 * Math.cos(6 * a) * Math.sin(t * Math.PI);
    const r = Math.sin(theta) * size,
      y = 137 + Math.cos(theta) * (elder ? 119 : 134);
    mesh.point(
      [w * 104 * x * r - (elder ? 0 : 7 * t), y, -10 + 120 * z * r],
      hue(dark, light, 0.19 + t * 0.52 + 0.105 * Math.sin(9 * a) + 0.066 * x),
    );
  });
  if (long || bun) {
    for (const s of sides) {
      const out = [s, 0.03, -0.65];
      const low = bun ? 21 : style === 'bob' ? -6 : -57;
      sweep(
        [
          [s * 55, 236, -32, 23, 12],
          [s * 79, 182, -52, 61, 34],
          [s * 82, 114, -55, 72, 35],
          [s * 80, 50, -67, 72, 40],
          [s * 88, low, -67, 53, 31],
          [s * 73, low - 17, -91, 7, 5],
        ],
        dark,
        out,
      );
      if (!bun) {
        sweep(
          [
            [s * 67, 214, 19, 26, 11],
            [s * 85, 167, 32, 38, 25],
            [s * 96, 99, 12, 41, 22],
            [s * 97, 53, 11, 47, 23],
            [s * (wavy ? 115 : 99), low + 17, 3, 39, 23],
            [s * 91, low - 10, -12, 8, 6],
          ],
          hair,
          [s * 0.75, 0, 0.75],
          9,
        );
        sweep(
          [
            [s * 73, 187, 76, 5, 4],
            [s * 87, 143, 60, 17, 11],
            [s * 92, 91, 48, 14, 9],
            [s * 83, 44, 56, 11, 6],
            [s * 89, 10, 59, 6, 5],
            [s * 105, 1, 43, 1, 1],
          ],
          light,
          [s * 0.27, 0.05, 1],
          6,
          0.14,
        );
      }
    }
    sweep(
      [
        [0, 209, -62, 79, 46],
        [0, 102, -96, 101, 53],
        [0, 50, -99, 96, 48],
        [0, bun ? 14 : -49, -86, 88, 48],
        [0, bun ? 9 : -66, -97, 47, 17],
      ],
      hair,
      [0, 0, -1],
      10,
    );
    if (bun) {
      sweep(
        [
          [-12, 179, -110, 30, 15],
          [-8, 205, -116, 64, 53],
          [-4, 248, -124, 82, 65],
          [1, 288, -119, 64, 54],
          [8, 302, -116, 31, 30],
          [10, 305, -116, 2, 2],
        ],
        hair,
        [0.27, 0.0, 0.9],
        11,
      );
      sweep(
        [
          [-65, 204, -88, 3, 3],
          [-51, 216, -65, 10, 7],
          [1, 219, -64, 9, 6],
          [55, 213, -82, 7, 6],
          [62, 203, -125, 2, 1],
        ],
        rgb('#d19551'),
      );
    }
  }
  for (const s of sides) {
    const out = [s * 0.81, 0.06, 0.68];
    const low = long ? 51 : elder ? 80 : curl ? 100 : 95;
    sweep(
      [
        [s * 51, 202, elder ? -27 : 18, 16, 11],
        [s * 85, 179, 3, 46, 24],
        [s * 95, 147, 15, 45, 18],
        [s * 95, 117, 31, 17, 10],
        [s * 91, low, 32, 3, 3],
      ],
      hair,
      out,
    );
    if (!long && !elder) {
      sweep(
        [
          [s * 89, 188, 27, 6, 5],
          [s * 93, 177, 37, 18, 11],
          [s * 93, 148, 38, 13, 9],
          [s * 87, 122, 44, 4, 3],
        ],
        light,
        [s * 0.73, 0, 0.65],
        6,
      );
    }
  }
  if (elder) {
    for (const s of sides) {
      sweep(
        [
          [s * 74, 141, -67, 18, 10],
          [s * 65, 198, -68, 53, 27],
          [s * 44, 231, -57, 54, 21],
          [s * 22, 254, -31, 36, 13],
          [-s * 23, 259, -25, 4, 1],
        ],
        hair,
        [0, 0.5, -1],
      );
      sweep(
        [
          [s * 3, 63, 111, 2, 2],
          [s * 12, 60, 109, 8, 6],
          [s * 24, 54, 105, 8, 5],
          [s * 33, 49, 98, 1, 1],
        ],
        hair,
        [0, 0.13, 1],
      );
    }
    return;
  }
  if (curl) {
    // A few generous loops with small breaks in the fringe.
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9,
        x = 78 * Math.sin(a),
        z = 88 * Math.cos(a) - 4,
        h = 209 + 9 * Math.sin(4 * a + 0.3);
      const c = hue(dark, hair, 0.43 + 0.51 * Math.cos(a * 3));
      sweep(
        [
          [x * 0.68, h - 42, z * 0.69, 15, 19],
          [x * 0.95, h - 15, z * 0.95, 43, 40],
          [x, h + 10, z, 47, 43],
          [x - 4, h + 31, z - 4, 39, 36],
          [x - 9, h + 43, z - 5, 25, 23],
          [x - 10, h + 49, z - 6, 8, 8],
          [x - 10, h + 50, z - 6, 1, 1],
        ],
        c,
        [Math.sin(a), 0.14, Math.cos(a)],
        7,
        0.17,
      );
    }
    sweep(
      [
        [44, 229, 81, 3, 4],
        [23, 230, 105, 28, 23],
        [-8, 213, 113, 31, 23],
        [-18, 186, 120, 18, 13],
        [-6, 167, 112, 2, 3],
      ],
      hair,
    );
    return;
  }
  // The part divides two masses above the forehead. Smaller strokes
  // follow the same curve without making a perfectly combed helmet.
  const fall = crop ? 147 : long ? 155 : 165;
  sweep(
    [
      [49, 211, 76, 12, 11],
      [18, 222, 89, 37, 25],
      [-27, 216, 88, 43, 34],
      [-62, 194, 73, 36, 28],
      [-89, fall + 5, 48, 20, 16],
      [-93, fall - 20, 38, 2, 2],
    ],
    hair,
    [0, 0.25, 1],
    9,
    0.23,
  );
  sweep(
    [
      [51, 215, 74, 9, 6],
      [74, 200, 61, 28, 27],
      [84, 183, 57, 28, 23],
      [95, 156, 46, 19, 10],
      [92, 133, 44, 1, 1],
    ],
    hair,
    [0.48, 0.15, 1],
  );
  sweep(
    [
      [48, 216, 96, 2, 1],
      [23, 211, 112, 15, 8],
      [-13, 193, 115, 15, 10],
      [-39, fall + 16, 106, 10, 9],
      [-70, fall - 4, 86, 2, 1],
    ],
    light,
    [0.05, 0.25, 1],
    6,
    0.1,
  );
  sweep(
    [
      [41, 241, 37, 6, 4],
      [4, 254, 53, 28, 20],
      [-39, 251, 46, 32, 20],
      [-81, 223, 30, 17, 12],
      [-99, 208, 17, 1, 1],
    ],
    hair,
    [0, 0.86, 0.6],
    8,
  );
  if (crop || (!long && !bun)) {
    sweep(
      [
        [26, 234, 65, 3, 4],
        [-20, 250, 75, 18, 15],
        [-55, 255, 56, 17, 11],
        [-81, 267, 42, 6, 4],
        [-84, 273, 31, 1, 1],
      ],
      light,
      [0, 0.42, 0.91],
      6,
      0.12,
    );
    if (crop)
      sweep(
        [
          [23, 211, 101, 9, 7],
          [-11, 199, 115, 21, 15],
          [-23, 172, 120, 15, 11],
          [-25, 146, 111, 2, 1],
        ],
        hair,
      );
  }
}

// The facial planes are narrower below the cheekbones. The lower eyelid,
// eyebrows and blush marks all follow the same changing cross-section.
export function portrait(
  f,
  {
    skin = '#efb990',
    hair = '#573432',
    style = 'side',
    expression = 'smile',
    child = false,
    freckles = false,
    beard = false,
    glasses = false,
    gaze = 0,
  } = {},
) {
  const mesh = washes(),
    lids = washes(true),
    flesh = rgb(skin),
    locks = rgb(hair);
  const happy = expression === 'delighted',
    intent = expression === 'intent',
    wistful = expression === 'wistful',
    thoughtful = expression === 'thoughtful',
    elder = style === 'elder',
    young = child || style === 'crop';
  const warm = hue(flesh, rgb('#d4604d'), 0.62),
    flush = hue(flesh, rgb('#d9564c'), 0.52);
  const shade = hue(flesh, rgb('#823941'), 0.46),
    peach = hue(flesh, milk, 0.38);
  const brow = hue(locks, ink, elder ? 0.26 : 0.49);
  const wide = young ? 1.052 : elder ? 0.974 : style === 'side' ? 1.01 : 0.98;
  // y, width and depth radii, forward shift.
  const jaw = elder ? 2 : young ? 4 : 0;
  const rows = [
    [-2, 13, 22, 39],
    [4, 36 + jaw, 42, 38],
    [15, 52 + jaw, 61, 30],
    [38, 71 + jaw, 79, 20],
    [57, 82 + jaw, 90, 14],
    [77, 91 + jaw, 99, 9],
    [94, 94 + jaw, 103, 4],
    [109, 94, 105, 2],
    [127, 95, 108, 1],
    [149, 96, 110, -1],
    [174, 93, 109, -3],
    [203, 84, 99, -3],
    [228, 62, 74, -4],
    [246, 38, 41, -8],
    [253, 5, 8, -8],
  ];
  const front = (x, y) => {
    let j = 1;
    while (j < rows.length - 1 && rows[j][0] < y) j++;
    const a = rows[j - 1],
      b = rows[j],
      t = clamp((y - a[0]) / (b[0] - a[0]));
    // Project onto the facets themselves so a brush line cannot disappear
    // under an interpolated cheek when seen up close in profile.
    const at = (r) => {
      const q = Math.min(1, Math.abs(x) / (r[1] * wide)),
        i = Math.min(5, Math.floor((Math.asin(q) * 24) / tau));
      const angle = (i * tau) / 24,
        next = ((i + 1) * tau) / 24;
      return (
        r[3] + r[2] * mix(Math.cos(angle), Math.cos(next), (q - Math.sin(angle)) / (Math.sin(next) - Math.sin(angle)))
      );
    };
    return mix(at(a), at(b), t);
  };
  mesh.grid(24, rows.length - 1, true, (u, v, i, j) => {
    const [y, w, d, c] = rows[j],
      a = u * tau,
      cos = Math.cos(a),
      x = wide * w * Math.sin(a);
    let col = hue(
      flesh,
      shade,
      0.52 * (1 - Math.max(0, cos)) + 0.39 * clamp((41 - y) / 38) + 0.61 * clamp((y - 155) / 55),
    );
    col = hue(col, peach, squash((x + 12) / 46, (y - 98) / 70));
    if (cos > 0) {
      col = hue(col, flush, squash((Math.abs(x) - 54) / 27, (y - 78) / 18));
      col = hue(col, shade, 0.62 * squash((Math.abs(x) - 37) / 26, (y - 117) / 14));
      if (beard) col = hue(col, locks, 0.82 * clamp((25 + Math.pow(Math.abs(x) / 75, 3) * 36 - y) / 19));
    }
    mesh.point([x, y, c + d * cos], col);
  });
  // Curved marks are narrow strips against the face. Eye layers share a
  // second shape, the same arc traced by a single closed eyelid.
  const eyeY = young ? 105 : 110,
    sep = young ? 41 : 39;
  function mark(target, x, y, z, c, weight = 0) {
    let shut;
    if (target === lids) {
      const u = (Math.abs(x) - sep) / 20;
      const h = eyeY - 6 + u * u * 3 + weight;
      shut = [x, h, front(x, h) + 4 + 0.24 * weight];
    }
    target.point([x, y, front(x, y) + z], c, shut);
  }
  function brush(target, x, r, y, thickness, z, colour, n = 8, lash = false) {
    target.grid(n, 1, false, (u, v) => {
      const q = 2 * u - 1,
        t = v - 0.5,
        thick = thickness * Math.pow(0.01 + Math.sin(u * Math.PI), 0.53);
      mark(target, x + q * r, y(q) + t * thick, z, colour, lash ? t * thick : 0);
    });
  }
  function dot(target, x, y, w, h, z, col, lower = col, n = 10) {
    target.grid(n, 1, true, (u, v) => {
      const q = u * tau;
      mark(
        target,
        x + w * (1 - v * 0.96) * Math.cos(q),
        y + h * (1 - v * 0.96) * Math.sin(q),
        z + v * 0.36,
        hue(col, lower, clamp(0.26 - 0.73 * Math.sin(q) * (1 - v))),
      );
    });
  }
  for (const s of sides) {
    const ear = wide * s;
    lock(
      mesh,
      [
        [91 * ear, 65, 4, 4, 3],
        [96 * ear, 74, 7, 13, 10],
        [99 * ear, 91, 9, 15, 13],
        [99 * ear, 106, 6, 13, 10],
        [96 * ear, 113, 3, 4, 5],
      ],
      hue(warm, flesh, 0.55),
      [s * 0.65, 0, 1],
    );
    lock(
      mesh,
      [
        [103 * ear, 78, 15, 1, 1],
        [106 * ear, 87, 16, 4, 3],
        [105 * ear, 98, 14, 5, 3],
        [100 * ear, 102, 15, 2, 1],
      ],
      shade,
      [s * 0.66, 0, 1],
      5,
    );
    if (style === 'bun' || style === 'bob')
      f.ball([0.103 * ear, 0.068, 0.017], [0.006, 0.008, 0.006], '#ffcf79', null, 6);
    const x = s * sep;
    const arch = (intent ? 5 : wistful ? -4 : thoughtful ? -2 : 1) * s;
    brush(
      mesh,
      x + s * 1.3,
      23,
      (q) => eyeY + 24 + (happy ? 5 : intent ? -4 : 0) + (s > 0 ? 1 : -2) - 6 * q * q + arch * q,
      elder ? 9 : 7,
      2.2,
      brow,
    );
    const upper = happy ? 9 : young ? 13 : elder ? 7 : 10;
    const open = young ? 20 : 18,
      dy = happy ? 2 : 0;
    const arc = (q) => eyeY + upper - q * q * (upper - 1.2) + q * 1.5 * s;
    lids.grid(10, 2, false, (u, v) => {
      const q = u * 2 - 1,
        height = mix(eyeY - (1 - q * q) * (upper * 0.74 - dy) + q * 1.5 * s, arc(q), v);
      mark(lids, x + q * open, height, 2.1, hue(milk, shade, v * v * 0.43));
    });
    const iris = young ? 10.4 : elder ? 7.5 : 9.2;
    const aim = x + gaze * 4.2 - s * 1.5,
      mid = eyeY + 1.3 + dy;
    dot(lids, aim, mid, iris, upper * 0.98, 3.45, ink, style === 'wave' ? rgb('#376267') : rgb('#884d2d'), 12);
    dot(lids, aim, mid + 0.72, iris * 0.7, upper * 0.77, 4.55, rgb('#261b2b'));
    dot(lids, aim - 2.8, mid + 3.8, young ? 3 : 2.35, young ? 3.15 : 2.52, 5.55, rgb('#fff8ed'), milk, 7);
    brush(lids, x, open + 3, (q) => arc(q) + 0.65, 4.1, 5.3, ink, 9, true);
    brush(mesh, x + s * 8, 12, (q) => eyeY - 23 + q * s * 1.9, 2.7, 1.6, hue(flush, milk, 0.32));
    if (freckles || child)
      for (const [dx, dy, r] of [
        [3, 2, 1.7],
        [12, -1, 1.55],
        [18, 4, 1.35],
        [8, 7, 1.22],
      ])
        dot(mesh, x + s * dx, 74 + dy + s * 1.6, r, r * 0.9, 1.75, hue(shade, ink, 0.18), shade, 6);
    if (elder) {
      brush(mesh, x + s * 13, 13, (q) => eyeY - 16 + 3 * q * q, 2, 2, shade);
      brush(mesh, x + s * 27, 5, (q) => eyeY - 5 - s * q * 4, 2, 2, shade, 5);
    }
    if (glasses) {
      const metal = '#513545',
        r = elder ? 0.032 : 0.029;
      f.hoop([s * 0.042, 0.001 * (eyeY - 3), 0.109], r, 0.0039, metal, [0.014, s * 0.32, 0], 16);
      f.shaft([s * 0.071, 0.001 * (eyeY + 1), 0.1], [s * 0.099, 0.109, 0], 0.0034, metal, 0.003, 5);
      f.ball([s * 0.071, 0.001 * (eyeY + 1), 0.1], 0.0046, '#d69352', null, 5);
    }
  }
  if (glasses) f.shaft([-0.014, eyeY * 0.001, 0.12], [0.014, eyeY * 0.001, 0.12], 0.0037, '#764d40', 0.0037, 6);
  // The bridge and tip are asymmetric wedges, tinted on the underside.
  const nose = young ? 13 : elder ? 23 : 17;
  const profile = [
    [66, 8, 1],
    [70, 13, nose * 0.42],
    [76, 14, nose],
    [83, 11, nose * 0.88],
    [110, 9, 4],
    [124, 11, 0.1],
  ];
  mesh.grid(6, profile.length - 1, false, (u, v, i, j) => {
    const [y, w, d] = profile[j],
      q = u * 2 - 1;
    let col = hue(flesh, warm, 0.82 * (1 - v));
    col = hue(col, peach, q < 0.34 && q > -0.9 && j >= 2 ? 0.68 : 0.02);
    if (j < 2 || q > 0.47) col = hue(col, shade, 0.69);
    mesh.point([q * w, y, front(q * w, y) + (1 - q * q) * (d + 1) - 0.45], col);
  });
  // Leave room for a smile to lift one side more than the other.
  const radius = happy ? 26 : intent ? 15 : 21,
    rise = happy ? 9 : wistful ? -1.6 : intent ? 1 : thoughtful ? 3 : 6;
  const mouth = (q) => 42 + rise * q * q + (thoughtful ? 3 : 1) * q;
  const rose = hue(rgb('#9e3e44'), ink, 0.36);
  brush(mesh, 0, radius, (q) => mouth(q) - (happy ? 2 : 0), happy ? 13 : 5.1, 2.65, rose, 12);
  if (happy) brush(mesh, 0, radius * 0.89, (q) => mouth(q * 0.89) + 1.3, 5.2, 3.96, milk);
  brush(mesh, 1, 11, (q) => mouth(q * 0.6) - (happy ? 11 : 6), 2.9, 2.45, hue(warm, peach, 0.46));
  if (beard)
    for (const s of sides) {
      lock(
        mesh,
        [
          [s * 6, 58, 104, 4, 3],
          [s * 18, 56, 103, 5, 4],
          [s * 25, 53, 101, 4, 3],
          [s * 33, 49, 98, 1, 1],
        ],
        locks,
      );
    }
  hairstyle(mesh, style, locks, child);
  mesh.draw(f);
  const blink = lids.draw(f);
  const phase = ((locks[1] + style.length * 23 + flesh[2] + (child ? 137 : 0)) % 241) / 241;
  const period = 3.8 + phase * 1.69;
  return (time) => {
    const t = time + period * phase;
    const local = t - Math.floor(t / period) * period;
    const closed = clamp(Math.min(local / 0.072, (0.186 - local) / 0.097));
    blink?.(closed * closed * (3 - 2 * closed));
  };
}
