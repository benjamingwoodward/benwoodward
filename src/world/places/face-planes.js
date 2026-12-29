import { smooth } from './motion.js';

// Sections of a carved head, measured from the chin. The first four
// numbers are height, half width, depth at the ear and depth at the back.
// The rest give the front surface, from the centre line to the temple.
// Connect the same landmarks up the face so the planes of the nose,
// cheekbone and jaw survive a turn into profile.
const columns = [0, 0.075, 0.16, 0.245, 0.39, 0.59, 0.735, 0.87, 0.963];
// prettier-ignore
const rows = [
  [ -3,  7, 77,   72,  83,  83,  83,  83,  83,  82,  82,  81,  79],
  [  1, 22, 66,   39,  98,  98,  98,  98,  97,  95,  91,  84,  76],
  [ 10, 38, 52,   15, 105, 105, 105, 105, 104, 101,  94,  78,  64],
  [ 25, 57, 32,  -22, 103, 103, 103, 102, 100,  93,  83,  65,  48],
  [ 37, 65, 22,  -46, 107, 107, 106, 105, 103,  91,  77,  60,  42],
  [ 45, 69, 16,  -60, 108, 108, 108, 106, 103,  90,  77,  58,  38],
  [ 56, 73, 10,  -78, 106, 106, 105, 104, 102,  91,  76,  56,  33],
  [ 68, 78,  5,  -94, 110, 110, 109, 106, 103,  95,  81,  58,  33],
  [ 73, 81,  3,  -99, 123, 121, 117, 108, 103,  97,  83,  57,  31],
  [ 79, 84,  1, -103, 133, 130, 118, 110, 105,  98,  85,  58,  29],
  [ 86, 88, -1, -107, 129, 126, 113, 109, 106,  99,  87,  61,  30],
  [ 96, 91, -3, -111, 121, 118, 109, 106, 104,  98,  86,  62,  29],
  [110, 89, -5, -114, 113, 111, 105, 102,  98,  90,  76,  52,  25],
  [122, 89, -5, -117, 111, 110, 108, 106, 103,  93,  80,  55,  25],
  [134, 92, -4, -117, 112, 112, 112, 111, 109, 100,  85,  58,  26],
  [150, 93, -4, -116, 110, 110, 110, 110, 108,  99,  84,  61,  27],
  [179, 91, -3, -109, 105, 105, 105, 104, 101,  92,  78,  54,  26],
  [205, 81, -3,  -97,  91,  91,  90,  89,  85,  76,  64,  45,  21],
  [228, 65, -3,  -79,  69,  69,  68,  67,  63,  55,  45,  32,  17],
  [246, 40, -3,  -48,  42,  42,  41,  40,  38,  33,  28,  17,   8],
  [255,  4, -2,   -7,   2,   2,   2,   2,   2,   1,   1,   0,  -1],
];

const temple = columns.length,
  backSteps = 7;
const half = temple + backSteps,
  count = 2 * half;

// This is the first surface of both portrait meshes. The rest of each
// model (ears, hair, wool) is built around its own silhouette.
export function facePlanes(index, point, { young = false, slim = false, elder = false } = {}) {
  const width = young ? 0.986 : slim ? 0.932 : 1;
  const inset = (y) => (young ? 7 * smooth(58, 0, y) : 0);
  rows.forEach(([y, radius, side, back, ...depth], j) => {
    const jaw = smooth(90, 23, y);
    const breadth = radius * width * (1 + jaw * (young ? 0.087 : slim ? -0.019 : 0.04));
    const nose = smooth(65, 77, y) * smooth(118, 78, y) * (young ? -9 : elder ? 3 : slim ? -2.5 : 0);
    const cheek = smooth(42, 75, y) * smooth(111, 90, y);
    for (let i = 0; i < count; i++) {
      const k = Math.min(i, count - i),
        sign = i > half ? -1 : 1;
      const angle = ((k - temple) * Math.PI) / (2 * backSteps);
      const t = columns[k] ?? Math.cos(angle);
      const x = sign * breadth * t;
      const z =
        k < temple
          ? depth[k] + nose * smooth(0.21, 0, t) + (young ? 5 : elder ? -2 : 0) * cheek * smooth(0.25, 0.6, t)
          : side + (back - side) * Math.sin(angle);
      // Lift the outer corner of the cheek and sweep the jaw up to the ear.
      const lift = (cheek * 4.8 + jaw * smooth(1, 33, y) * 6) * smooth(0.36, 0.98, t);
      point(x, y + lift, z - inset(y));
      if (!j) continue;
      const l = (j - 1) * count + i,
        r = (j - 1) * count + ((i + 1) % count);
      // Mirror the diagonal across the bridge.
      if (sign > 0) index.push(l, r, l + count, r, r + count, l + count);
      else index.push(l, r, r + count, l, r + count, l + count);
    }
  });
  // Several landmarks lie on the same straight edge. Fan each cap
  // from its centre so none of those edges form a flat triangle.
  const crown = (rows.length - 1) * count;
  const chinCentre = crown + count,
    crownCentre = chinCentre + 1;
  for (const [y, , middle] of [rows[0], rows.at(-1)]) point(0, y, middle - inset(y));
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    index.push(chinCentre, j, i, crownCentre, crown + i, crown + j);
  }
}
