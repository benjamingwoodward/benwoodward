// The chapel walk comes within a metre of the camera. All of the colour,
// including the knit pattern and the snow on the shoulders, travels with
// the cloth. Dimensions here and in the portrait are in millimetres.
import { tau, clamp, rgb, hue, ink, honey, washes, lock } from './brush.js';
import { joint, FIGURE } from './clay.js';

const sides = [-1, 1];
const red = rgb('#aa3642'),
  wine = rgb('#481e34'),
  vermilion = rgb('#ea6750');
const blue = rgb('#275365'),
  indigo = rgb('#142639'),
  sea = rgb('#70959a');
const flax = rgb('#ae8870');
const hair = rgb('#6e3827'),
  umber = rgb('#371d25'),
  copper = rgb('#c07844');
const frost = rgb('#e5f1ff');
const dress = (part, group) => part(group, FIGURE);
const grain = (i) => Math.sin(i * 91.19 + 8) * Math.sin(i * 15.81);

// Rings fitted over the body. A fold changes the silhouette, the
// direction of the light and the colour of the cloth at the same time.
// Rows run upwards, with offsets toward the back and the wearer's right.
function cloth(mesh, rows, segments, colors, folds, shape) {
  const [dark, mid, lit] = colors;
  mesh.grid(segments, rows.length - 1, true, (u, v, i, j) => {
    const [y, w, d, back = 0, side = 0, gather = 0] = rows[j];
    const a = tau * u,
      c = Math.cos(a),
      s = Math.sin(a);
    const swirl = a * folds + 1.2 * v + 0.52 * Math.sin(a * 3 - v * 3);
    const pinch = 0.72 * Math.sin(swirl) + 0.28 * Math.sin(2 * swirl - 0.5);
    const drape = gather * pinch;
    const q = [side - s * (w + drape), y, back - c * (d + drape)];
    const value = 0.49 + 0.14 * Math.cos(a - 0.68) + 0.12 * v + 0.12 * pinch + 0.055 * grain(i + 1.6 * j);
    let paint = value < 0.55 ? hue(dark, mid, value / 0.55) : hue(mid, lit, (value - 0.55) * 1.47);
    if (shape) paint = shape(q, paint, c, s, v, a, i, j) ?? paint;
    mesh.point(q, paint);
  });
}

function wovenBraid(b) {
  const mesh = washes();
  // Alternate over and under along a curved centreline. The lower loops
  // narrow and a few finer strands catch the sky.
  for (let k = 0; k < 3; k++) {
    const path = Array.from({ length: 44 }, (_, i) => {
      const t = i / 43,
        a = (k * tau) / 3 + t * 15.7;
      const r = (1 - 0.61 * t) * 23;
      return [
        Math.sin(a) * r - 74 * t - 23 * Math.sin(5 * t),
        -350 * t,
        97 * Math.sin(2.23 * t) + 12 * t + 0.6 * r * Math.sin(2 * a),
        r * 0.92,
        r * 0.93,
      ];
    });
    lock(mesh, path, hue(umber, hair, 0.45 + 0.26 * k), [0, 0, 1], 9, 0.31);
    lock(
      mesh,
      path.map(([x, y, z, r]) => [x + 0.42 * r, y, z + 0.79 * r, 1.6, 1]),
      hue(hair, copper, 0.5),
      [0, 0, 1],
      5,
    );
  }
  for (const side of [-1, 0, 1])
    lock(
      mesh,
      [
        [-53, -347, 89, 9, 8],
        [-63 + 10 * side, -368, 89, 13, 11],
        [-76 + 16 * side, -409, 86, 7, 6],
        [-73 + 14 * side, -429, 95, 1, 1],
      ],
      hair,
      [0, 0, 1],
    );
  mesh.draw(b);
  b.ball([-0.054, -0.346, 0.09], [0.025, 0.013, 0.022], '#916438');
}

function scarfEnd(b, length, fall, tilt) {
  const mesh = washes();
  const ribbon = (u, t) => {
    const w = u * 2 - 1,
      fold = Math.sin(6 * w + t * 4);
    return [
      tilt * t + t * 32 * Math.sin(5.6 * t) + w * (30 + 12 * t),
      -fall * t + 28 * Math.sin(7.2 * t) + 9 * fold - w * 35 - 18 * Math.sin(t * 4),
      length * t + w * 12 + 9 * (w * w - 1),
    ];
  };
  for (const side of sides)
    mesh.grid(18, 20, false, (u, t, i) => {
      const w = side === 1 ? u : 1 - u,
        pos = ribbon(w, t);
      pos[1] += side * 1.65;
      const col = i === 1 || i === 17 ? honey : hue(blue, sea, 0.36 + 0.26 * Math.cos(w * 11 + t * 5));
      mesh.point(pos, col);
    });
  // Edges and the frayed ends of both strips.
  for (const i of [0, 1])
    lock(
      mesh,
      Array.from({ length: 21 }, (_, n) => [...ribbon(i, n / 20), 2.8, 2.4]),
      blue,
    );
  for (let i = 0; i < 16; i++) {
    const [x, y, z] = ribbon(i / 15, 1);
    lock(
      mesh,
      [
        [x, y, z, 2.6, 2],
        [x + 6, y - 19, z + 20, 2, 2],
        [x + 9 + 4 * grain(i), y - 42 + 16 * grain(3 * i), z + 37 + 13 * grain(i + 2), 0.56, 0.6],
      ],
      i % 4 === 0 ? flax : sea,
    );
  }
  mesh.draw(b);
}

// A few strands lift away from the sunward temple. Draw each as a fine
// tapering lock with a darker root, an amber edge and an uneven tip.
function strayHair(mesh) {
  for (let i = 0; i < 13; i++) {
    const group = i % 3,
      arc = group === 0,
      l = Math.floor(i / 3);
    const spread = 33 + group * 17 + 29 * grain(i + 4);
    const fall = (arc ? 47 : 118 - group * 18) + 38 * grain(i * 2);
    const rows = [];
    for (let j = 0; j <= 20; j++) {
      const t = j / 20,
        wave = Math.sin(t * Math.PI),
        loose = Math.sin(t * 6.9 + l * 1.2);
      const x = 46 + 2.6 * l + spread * t + wave * (7 + group * 4 + loose * 9);
      const y = 156 + 3 * l - fall * t - wave * (arc ? 26 : 10) + 13 * loose * t;
      const z = -56 + 4 * group - 16 * t + 12 * loose * wave;
      const w = (i === 4 ? 1.68 : 0.24 + 0.25 * (1 + grain(i))) * (1 - t ** 1.5) + 0.06;
      rows.push([x, y, z, w, w * 0.72]);
    }
    lock(mesh, rows, hue(hair, honey, 0.32 + 0.42 * grain(i + 1)), [1, 0.36, -0.6], 5, 0.5);
  }
}

export function winterCoat(group, part) {
  const trunk = joint(group),
    body = dress(part, trunk);
  const mesh = washes(),
    scarlet = [wine, red, vermilion];
  cloth(
    mesh,
    [
      [-60, 178, 138, 2, 0, 6],
      [30, 164, 128, 0, 0, 9],
      [118, 143, 115, 0, 0, 4],
      [145, 149, 119, 0, 0, 3],
      [173, 152, 126, -4, 0, 6],
      [201, 161, 138, -9, 0, 4],
      [245, 175, 148, -12, 0, 5],
      [285, 182, 154, -15, 0, 6],
      [339, 188, 153, -23, 0, 4],
      [378, 190, 141, -27, 0, 3],
      [416, 186, 121, -30, 0, 3],
      [445, 166, 108, -32, 0, 3],
      [463, 122, 91, -39, 0, 3],
      [476, 72, 71, -45],
    ],
    40,
    scarlet,
    9,
  );
  // Belt and collar. The scarf wraps from behind the shoulder across the
  // clavicle. The two turns have different biases and gather at the back.
  cloth(
    mesh,
    [
      [107, 155, 129],
      [111, 159, 131],
      [145, 159, 132],
      [152, 151, 122],
    ],
    40,
    [ink, rgb('#673333'), hair],
    5,
  );
  body.box([0, 0.13, -0.135], [0.057, 0.036, 0.009], '#ce9657', 0.004);
  body.box([0, 0.13, -0.141], [0.042, 0.024, 0.006], '#6a3630', 0.002);
  body.loft(
    [
      [0.402, 0.068, 0.066, 0.004],
      [0.49, 0.053, 0.052, -0.005],
      [0.526, 0.049, 0.052, 0.001],
      [0.55, 0.047, 0.049, 0.012],
      [0.57, 0.047, 0.047, 0.023],
      [0.597, 0.041, 0.042, 0.037],
      [0.627, 0.032, 0.039, 0.052],
    ],
    '#d59473',
    32,
  );
  for (const s of sides) {
    lock(
      mesh,
      [
        [0, 383, -183, 9, 4],
        [61 * s, 333, -183, 26, 11],
        [97 * s, 357, -151, 36, 12],
        [131 * s, 402, -118, 31, 8],
        [160 * s, 439, -47, 6, 3],
      ],
      wine,
      [0, 0, -1],
    );
    for (const [y, z] of [
      [345, -177],
      [255, -161],
      [179, -131],
    ]) {
      body.ball([0.054 * s, 0.001 * y, 0.001 * z], [0.0115, 0.0115, 0.007], '#c58b49');
    }
  }
  const wrap = joint(trunk);
  const stole = washes();
  for (const s of sides) {
    cloth(
      stole,
      [
        [367, 151, 127, -46, 0, 4],
        [383, 165, 151, -48, 0, 7],
        [388, 168, 155, -48, 0, 7],
        [409, 174, 153, -47, 0, 6],
        [436, 150, 130, -48, 0, 6],
        [449, 151, 128, -49, 0, 6],
        [456, 166, 146, -51, 0, 5],
        [472, 163, 142, -51, 0, 5],
        [486, 154, 121, -46, 0, 4],
        [496, 132, 101, -40, 0, 4],
        [507, 145, 110, -39, 0, 5],
        [520, 134, 103, -38, 0, 3],
        [525, 102, 78, -37, 0, 3],
        [498, 54, 51, -37],
      ],
      56,
      [indigo, blue, sea],
      6,
      (p, paint, c, sin, v, a, i, j) => {
        p[1] += 9 + 7 * v + s * (24 * sin + 11 * c) + 10 * Math.sin(3 * a + 4 * v) - 8 * c;
        p[2] += 12 * s * sin + 19 * c * v - 12 * c * (1 - v);
        if (j === 1 && s === 1) return hue(paint, honey, 0.47 + 0.13 * grain(i));
        if (j === 4 || j === 9) return indigo;
        return hue(paint, indigo, 0.32 * Math.cos(9 * v + a * 3));
      },
    );
  }
  stole.draw(dress(part, wrap));
  mesh.draw(body);

  const skirt = joint(trunk, 0, 0.13, 0);
  const flap = washes();
  cloth(
    flap,
    [
      [-554, 279, 329, 43, 0, 30],
      [-543, 285, 331, 42, 0, 26],
      [-478, 276, 301, 41, 0, 25],
      [-368, 254, 257, 28, 0, 16],
      [-238, 215, 194, 18, 0, 12],
      [-131, 187, 151, 8, 0, 10],
      [-77, 173, 135, 5, 0, 7],
      [-24, 152, 121, 1, 0, 4],
      [0, 138, 112],
    ],
    54,
    scarlet,
    12,
    (p, paint, c, _s, v, a, _i, j) => {
      p[1] += (1 - v) ** 2 * (30 * c + 12 * Math.sin(a * 5));
      if (!j) return wine;
      return hue(paint, wine, 0.35 * Math.max(0, Math.sin(a * 12 + v)));
    },
  );
  flap.draw(dress(part, skirt));
  const scarf = joint(trunk, 0.093, 0.481, 0.049),
    tail = joint(trunk, 0.115, 0.477, 0.065);
  scarfEnd(dress(part, scarf), 523, 149, 185);
  scarfEnd(dress(part, tail), 386, 218, 208);

  const head = joint(trunk, 0, 0.544, -0.053);
  // Loose locks escape the cap at the temple and catch the amber light.
  // Complete the contour from the brim to the knot behind the ear.
  const wisps = washes();
  strayHair(wisps);
  for (const s of sides) {
    // Two swept planes of hair take the light at the turn of the jaw.
    for (let i = 0; i < 2; i++) {
      const t = i * 7;
      lock(
        wisps,
        [
          [s * 56, 147, -52, 6, 4],
          [s * (74 + t), 125, -34 + t, 10, 9],
          [s * (72 + t), 93, -21 + t, 11, 8],
          [s * (77 - t), 72, -11 + t, 8, 7],
          [s * (65 + t), 56, -4 + t, 8, 6],
          [s * (53 + t), 30, 19 + t, 4, 4],
          [s * 51, 19, 27 + t, 0.2, 0.2],
        ],
        hue(umber, hair, 0.3 + i * 0.29),
        [s, 0.1, -0.4],
        6,
        0.21,
      );
    }
    // She has tucked her hair behind one ear. A single warm plane
    // separates it from the shadow of the braid.
    if (s < 0) {
      lock(
        wisps,
        [
          [-72, 97, -16, 1, 1],
          [-77, 88, -14, 9, 6],
          [-78, 78, -15, 12, 6],
          [-74, 70, -20, 8, 4],
          [-68, 65, -21, 3, 2],
        ],
        rgb('#995140'),
        [-1, 0.34, -0.48],
        8,
        0.13,
      );
    }
    // A flat, dark sweep from the brim turns to copper at its tip.
    lock(
      wisps,
      [
        [s * 47, 156, -72, 4, 1],
        [s * 60, 138, -61, 7, 5],
        [s * 69, 117, -56, 6, 4],
        [s * 75, 103, -50, 4, 3],
        [s * 76, 92, -48, 3, 2],
        [s * 72, 82, -53, 2.3, 1.7],
        [s * 66, 74, -60, 1.7, 1.3],
        [s * 61, 64, -65, 1.2, 0.9],
        [s * 60, 55, -62, 0.14, 0.1],
      ],
      hue(umber, hair, 0.55),
      [s, 0.16, -0.61],
      7,
      0.15,
    );
    // Fine curls wrap the cheek in a loose S. Vary the fall of each
    // strand and return the tips towards the ear below the cheekbone.
    for (let i = 0; i < 4; i++) {
      const rows = [];
      for (let j = 0; j <= 27; j++) {
        const t = j / 27,
          angle = t * 6.7 - 0.96 + 0.29 * i;
        const x = 62 + 2.2 * i + (7 + i) * Math.sin(angle) + t * 8;
        const y = 153 - (95 - i * 7 + grain(i) * 7) * t;
        const z = -66 + 6 * i + 9 * Math.sin(angle) + 8 * t;
        const w = (0.8 + 0.23 * grain(i + 7)) * (1 - t ** 1.5) + 0.05;
        rows.push([s * x, y, z, w, w * 0.75]);
      }
      lock(wisps, rows, hue(hair, copper, 0.22 + i * 0.08), [s * 0.84, 0.1, -0.6], 6, 0.26);
    }
    lock(
      wisps,
      [
        [s * 62, 112, -26, 4, 5],
        [s * 75, 104, -20, 6, 7],
        [s * 77, 95, -13, 7, 6],
        [s * 82, 89, 2, 7, 6],
        [s * 85, 79, 22, 5, 5],
        [s * 76, 66, 49, 6, 5],
        [s * 60, 47, 63, 1, 1],
      ],
      umber,
      [s, 0.2, 0.1],
      8,
    );
    lock(
      wisps,
      [
        [s * 61, 75, 24, 14, 16],
        [s * 62, 38, 56, 24, 19],
        [s * 50, 17, 71, 25, 22],
        [s * 45, -14, 76, 20, 19],
        [s * 34, -35, 92, 9, 12],
      ],
      umber,
      [s, 0, 0],
      10,
      0.14,
    );
    for (let i = 0; i < 4; i++) {
      const t = 4 * i;
      lock(
        wisps,
        [
          [s * 61, 91, -24, 3, 3],
          [s * 76, 69, -5 + t, 7, 4],
          [s * (79 - t * 0.3), 43, 13 + t, 7, 4],
          [s * (69 + t * 0.5), 26, 20 + t, 9, 5],
          [s * (60 + t), 11, 28 + t, 6, 5],
          [s * (47 + t), -10, 64 + t, 0.5, 0.5],
        ],
        hue(umber, hair, 0.16 * i),
        [s, 0.1, -0.18],
        7,
        0.17,
      );
    }
  }
  wisps.draw(dress(part, head));
  const braid = joint(head, -0.031, 0.051, 0.109);
  wovenBraid(dress(part, braid));
  return { trunk, head, scarf, tail, braid, skirt, wrap };
}

export function sleeve(b, side) {
  const cloths = washes();
  cloth(
    cloths,
    [
      [-499, 49, 52, -75],
      [-482, 51, 54, -66, 0, 2],
      [-438, 56, 60, -51, 0, 4],
      [-409, 54, 61, -36, 0, 5],
      [-351, 59, 62, -9, 0, 3],
      [-312, 62, 63, 18, 0, 4],
      [-291, 69, 68, 27, 0, 6],
      [-271, 68, 68, 31, 0, 4],
      [-256, 60, 64, 31, 0, 7],
      [-232, 67, 71, 27, 0, 5],
      [-180, 66, 72, 14, 0, 5],
      [-102, 70, 74, 6, 0, 5],
      [-23, 68, 77, 0, 0, 3],
      [16, 59, 68, 0, 0, 2],
      [40, 44, 51, 0, -9 * side, 2],
      [51, 21, 33, 0, -17 * side],
      [55, 0, 0, 0, -23 * side],
    ],
    24,
    [wine, red, vermilion],
    6,
    (p, paint, c, s, v, a, i, j) => {
      p[1] += (1 - v) * (26 * c - 8 * s) + 6 * Math.sin(2 * a + 7 * v);
      if (j < 3) return hue(paint, wine, 0.4);
      return hue(paint, frost, 0.49 * clamp(1 - Math.abs(v - 0.9) * 14) * clamp(0.5 + grain(i + j)));
    },
  );
  cloths.draw(b);
  b.ball([side * 0.055, -0.477, -0.065], 0.009, '#deb471', null, 8);
  b.loft(
    [
      [-0.635, 0.006, 0.008, 0.134],
      [-0.619, 0.028, 0.037, 0.125],
      [-0.585, 0.04, 0.052, 0.106],
      [-0.541, 0.039, 0.058, 0.092],
      [-0.508, 0.033, 0.043, 0.074],
      [-0.47, 0.038, 0.048, 0.065],
    ],
    '#303044',
    16,
  );
  b.ball([-side * 0.025, -0.546, -0.143], [0.019, 0.048, 0.021], '#3c3440', [0.72, 0, 0], 10);
}
