import { location, distance as roadMeter } from '../route.js';
const local = p => location(1342, p);
// A hand-cranked atlas for the cabin. The routes of the first chapter
// are inlaid on the globe. A folded plane follows the brass arm above them.
import * as T from 'three';
import { clay, joint, lit, wood, steel } from './clay.js';

const gold = steel('#d79b4c'),
  brass = steel('#ab6735'),
  ivory = '#ffe9ad',
  ink = '#172d46';
const walnut = wood('#834128'),
  maple = wood('#ce8752'),
  linen = '#fae8c9',
  sun = lit('#ffdd8a', 0.56);
const rad = Math.PI / 180,
  turn = Math.PI * 2;
const radius = 0.337,
  equator = [Math.PI / 2, 0, 0];

// Coasts are intentionally as spare as the outlines on the old blue plan.
// West to east in degrees, second coordinate the latitude.
const coasts = [
  [
    [-166, 66],
    [-157, 72],
    [-145, 71],
    [-131, 68],
    [-119, 70],
    [-98, 72],
    [-89, 66],
    [-95, 60],
    [-84, 54],
    [-76, 62],
    [-60, 55],
    [-56, 49],
    [-68, 46],
    [-74, 41],
    [-81, 31],
    [-81, 25],
    [-86, 30],
    [-97, 27],
    [-95, 18],
    [-87, 21],
    [-88, 14],
    [-78, 9],
    [-81, 7],
    [-99, 16],
    [-106, 22],
    [-113, 30],
    [-118, 33],
    [-124, 43],
    [-126, 52],
    [-135, 57],
    [-143, 61],
    [-156, 56],
    [-168, 61],
  ],
  [
    [-81, 8],
    [-73, 12],
    [-61, 10],
    [-49, 1],
    [-35, -6],
    [-39, -16],
    [-48, -27],
    [-57, -38],
    [-67, -53],
    [-73, -55],
    [-76, -45],
    [-72, -32],
    [-70, -19],
    [-78, -8],
  ],
  [
    [-72, 79],
    [-56, 83],
    [-26, 82],
    [-16, 76],
    [-24, 68],
    [-43, 60],
    [-54, 68],
    [-59, 75],
  ],
  [
    [-9, 36],
    [-10, 43],
    [0, 45],
    [-4, 49],
    [7, 53],
    [11, 56],
    [20, 54],
    [27, 60],
    [20, 65],
    [11, 58],
    [5, 59],
    [14, 66],
    [27, 71],
    [43, 67],
    [55, 70],
    [73, 71],
    [90, 76],
    [106, 75],
    [125, 71],
    [150, 72],
    [173, 67],
    [171, 61],
    [156, 60],
    [164, 52],
    [158, 51],
    [144, 59],
    [136, 53],
    [140, 44],
    [128, 41],
    [125, 34],
    [121, 39],
    [120, 29],
    [109, 21],
    [107, 12],
    [104, 9],
    [99, 17],
    [101, 4],
    [98, 6],
    [93, 22],
    [88, 21],
    [78, 8],
    [72, 20],
    [57, 25],
    [54, 16],
    [44, 12],
    [36, 31],
    [32, 35],
    [20, 39],
    [16, 46],
    [15, 39],
    [6, 44],
    [2, 42],
    [-3, 36],
  ],
  [
    [-17, 15],
    [-16, 26],
    [-6, 36],
    [11, 37],
    [24, 32],
    [33, 31],
    [42, 12],
    [51, 11],
    [42, -4],
    [40, -14],
    [33, -25],
    [24, -35],
    [18, -34],
    [11, -18],
    [9, -4],
    [8, 5],
    [-4, 5],
  ],
  [
    [113, -23],
    [123, -14],
    [135, -12],
    [140, -17],
    [144, -11],
    [153, -25],
    [147, -38],
    [135, -34],
    [123, -33],
    [117, -35],
  ],
  [
    [-6, 50],
    [-3, 52],
    [-5, 53],
    [-3, 54],
    [-6, 56],
    [-5, 58.6],
    [-3, 58.6],
    [-4, 57],
    [-2, 57.5],
    [0, 54],
    [1.6, 52.6],
    [1, 51],
  ],
  [
    [-10.4, 51.5],
    [-9.4, 53.2],
    [-10, 54],
    [-7, 55.4],
    [-5.4, 54.5],
    [-6.4, 52],
  ],
  [
    [-24, 66],
    [-19, 65.4],
    [-14, 66.5],
    [-13.7, 64.7],
    [-19.5, 63.4],
    [-22.2, 64.3],
  ],
  [
    [-91, 71],
    [-84, 73],
    [-76, 73.5],
    [-62, 68],
    [-64, 63],
    [-78, 65],
    [-78, 69],
  ],
  [
    [-58, 51],
    [-55, 50],
    [-53, 47],
    [-59, 47.5],
  ],
  [
    [-85, 22],
    [-81, 23.5],
    [-74, 20],
    [-77, 20],
    [-80, 22],
  ],
  [
    [-74, 19],
    [-72, 20],
    [-69, 19],
    [-69, 18],
    [-73, 18],
  ],
  [
    [12, 38],
    [15, 38],
    [15, 36.8],
  ],
  [
    [23, 36.5],
    [26.5, 35],
    [23.3, 35],
  ],
  [
    [8.4, 41.3],
    [9.7, 41],
    [9.5, 39],
    [8.6, 39.2],
  ],
  [
    [80, 10],
    [82, 8],
    [81, 6],
    [80, 6.7],
  ],
  [
    [119, 25],
    [122, 25],
    [121, 22],
  ],
  [
    [120, 18],
    [122, 18.7],
    [123, 13],
    [120, 14],
  ],
  [
    [122, 8],
    [126, 10],
    [126, 6],
    [124, 6],
  ],
  [
    [130, 32],
    [135, 34],
    [143, 43],
    [141, 36],
    [134, 32],
  ],
  [
    [47, -16],
    [50, -13],
    [47, -25],
    [44, -24],
  ],
  [
    [96, 5],
    [105, -2],
    [113, -8],
    [105, -7],
  ],
  [
    [109, 4],
    [117, 6],
    [118, -4],
    [111, -4],
  ],
  [
    [130, -3],
    [147, -6],
    [152, -10],
    [136, -8],
  ],
  [
    [167, -46],
    [172, -41],
    [178, -36],
    [175, -42],
    [170, -46],
  ],
];
const stops = [
  [-0.12, 51.51],
  [-81.4, 28.5],
  [121.47, 31.23],
  [-123.1, 49.28],
  [-70.67, -33.45],
  [-111.86, 40.53],
  [25.73, 66.5],
];
function globePoint(lng, lat, r = radius) {
  const l = lng * rad,
    a = lat * rad;
  return new T.Vector3(Math.sin(l) * Math.cos(a), Math.sin(a), Math.cos(l) * Math.cos(a)).multiplyScalar(r);
}

// Project *after* subdivision. Otherwise a long inland edge follows a
// great circle, bulging up across the Baltic and even the North Pole.
function relief() {
  const vertices = [],
    normals = [];
  function edge(a, b, c, level = 0) {
    const ab = a.distanceToSquared(b),
      bc = b.distanceToSquared(c),
      ca = c.distanceToSquared(a);
    const longest = Math.max(ab, bc, ca);
    if (longest > 40 && level < 14) {
      if (longest === bc) [a, b, c] = [b, c, a];
      else if (longest === ca) [a, b, c] = [c, a, b];
      const m = a.clone().lerp(b, 0.5);
      edge(a, m, c, level + 1);
      edge(m, b, c, level + 1);
      return;
    }
    [a, b, c] = [a, b, c].map((p) => globePoint(p.x, p.y, 1));
    const face = b.clone().sub(a).cross(c.clone().sub(a));
    if (face.dot(a) < 0) [a, b] = [b, a];
    for (const v of [a, b, c]) {
      normals.push(v.x, v.y, v.z);
      const r = radius + 0.0023;
      vertices.push(v.x * r, v.y * r, v.z * r);
    }
  }
  for (const outline of coasts) {
    const points = outline.map(([a, b]) => new T.Vector2(a, b));
    for (const tri of T.ShapeUtils.triangulateShape(points, [])) edge(...tri.map((i) => points[i]));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  return geo;
}

function atlas(b) {
  b.ball([0, 0, 0], radius, lit('#155991', 0.074), undefined, 48);
  b.add(relief(), lit('#79c7ad', 0.14), [0, 0, 0]);
  const r = radius + 0.0028;
  for (let a = -60; a <= 60; a += 15) {
    b.hoop([0, r * Math.sin(rad * a), 0], r * Math.cos(rad * a), a === 0 ? 0.00145 : 0.00076, a === 0 ? ivory : '#8caeb8', equator, 60);
  }
  for (let a = 0; a < 12; a++) b.hoop([0, 0, 0], r, 0.00085, '#8caeb8', [0, (a * Math.PI) / 12, 0], 60);
  // Inlaid rims around the pins catch the lamplight as the globe turns.
  let last = null;
  for (const [lng, lat] of stops) {
    const p = globePoint(lng, lat, 1);
    b.shaft(p.clone().multiplyScalar(0.336).toArray(), p.clone().multiplyScalar(0.353).toArray(), 0.004, brass);
    b.hoop(
      p.clone().multiplyScalar(0.342).toArray(),
      0.013,
      0.002,
      gold,
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), p),
      12,
    );
    b.ball(p.clone().multiplyScalar(0.355).toArray(), 0.0105, sun);
    if (last) {
      const arc = Array.from({ length: 16 }, (_, k) => {
        const t = k / 15;
        return last
          .clone()
          .lerp(p, t)
          .normalize()
          .multiplyScalar(0.345 + 0.028 * Math.sin(t * Math.PI))
          .toArray();
      });
      b.wire(arc, 0.0027, '#ffe297', 5);
    }
    last = p;
  }
}

function pinion(b, x, y, r, count) {
  b.shaft([x, y, 0], [x, y + 0.014, 0], r - 0.015, brass, r - 0.015, 24);
  b.hoop([x, y + 0.018, 0], r - 0.023, 0.006, gold, equator, 24);
  for (let i = 0; i < count; i++) {
    const a = (i * turn) / count;
    b.box([x + Math.cos(a) * (r - 0.01), y + 0.009, Math.sin(a) * (r - 0.01)], [0.026, 0.018, 0.014], gold, 0, [0, -a, 0]);
    if (i % 4 === 0)
      b.shaft(
        [x + Math.cos(a) * r * 0.55, y + 0.013, Math.sin(a) * r * 0.55],
        [x + Math.cos(a) * r * 0.55, y + 0.016, Math.sin(a) * r * 0.55],
        r * 0.15,
        ink,
      );
  }
}

function desk(b) {
  // Trestles, drawer, recessed brass pull and the dovetailed edge.
  for (const x of [-0.72, 0.72]) {
    for (const z of [-0.34, 0.34]) {
      b.shaft([x * 1.04, 0, z * 1.1], [x, 0.78, z], 0.046, walnut, 0.063);
      b.shaft([x * 1.04, 0, z * 1.1], [x * 1.04, 0.064, z * 1.1], 0.05, brass);
    }
    b.box([x, 0.179, 0], [0.076, 0.08, 0.76], maple, 0.01);
  }
  b.box([0, 0.184, 0], [1.46, 0.075, 0.07], walnut);
  b.box([0, 0.693, 0], [1.52, 0.17, 0.7], walnut, 0.012);
  b.box([0, 0.7, 0.356], [1.26, 0.13, 0.024], maple, 0.008);
  b.box([0, 0.713, 0.37], [0.142, 0.042, 0.01], brass, 0.005);
  b.hoop([0, 0.682, 0.39], 0.037, 0.007, gold);
  b.box([0, 0.798, 0], [1.72, 0.06, 0.94], maple, 0.018);
  for (let i = -3; i <= 3; i++) b.box([0, 0.833, i * 0.13], [1.696, 0.012, 0.128], wood(i % 2 ? '#b46643' : '#97513a'), 0.004);
  b.box([-0.11, 0.846, 0], [1.3, 0.014, 0.81], '#23544f', 0.006);
  for (const z of [-0.37, 0.37]) b.box([-0.11, 0.854, z], [1.21, 0.002, 0.003], gold);
  for (const x of [-0.715, 0.495]) b.box([x, 0.854, 0], [0.003, 0.002, 0.74], gold);
  // Cloth-bound notebooks, brass corners, paper edges and a pencil.
  for (let i = 0; i < 3; i++) {
    const c = ['#532743', '#273864', '#aa3d27'][i],
      x = 0.597 - 0.02 * i,
      y = 0.846 + 0.055 * i,
      z = -0.08 + 0.06 * i;
    b.box([x, y + 0.027, z], [0.255, 0.046, 0.32], linen);
    b.box([x - 0.13, y + 0.028, z], [0.025, 0.053, 0.333], c, 0.009);
    for (const d of [0, 0.052]) b.box([x, y + d, z], [0.28, 0.006, 0.34], c, 0.002);
    for (const offset of [-0.114, 0.114]) b.box([x + offset, y + 0.055, z + 0.142], [0.042, 0.004, 0.025], brass);
  }
  b.shaft([0.46, 1.021, 0.07], [0.67, 1.021, -0.018], 0.009, '#f9b32a', 0.009, 6);
  b.shaft([0.67, 1.021, -0.018], [0.697, 1.021, -0.029], 0.009, linen, 0.002);
  b.shaft([0.452, 1.021, 0.073], [0.476, 1.021, 0.064], 0.01, '#da7469');
  b.loft(
    [
      [0, 0.059],
      [0.015, 0.061],
      [0.092, 0.065],
      [0.112, 0.039],
      [0.127, 0.036],
    ],
    '#183448',
    14,
    [-0.59, 0.852, -0.16],
  );
  b.hoop([-0.59, 0.977, -0.16], 0.039, 0.008, gold, equator);
  for (const i of [-1, 0, 1])
    b.shaft([-0.59, 0.92, -0.16], [-0.59 + i * 0.071, 1.18 - i * 0.023, -0.15], 0.009, [ink, ivory, '#ad3437'][i + 1]);
}

export function makeGlobe(world) {
  const sculpture = clay(
    world,
    'The brass atlas',
    (root, part) => {
      root.position.set(...local([-77.15, 43.405, -49.42]));
      root.rotation.y = 9 * rad;
      const b = part();
      desk(b);
      const base = joint(root, -0.095, 0.855, 0.015),
        plinth = part(base);
      plinth.loft(
        [
          [0, 0.276],
          [0.027, 0.28],
          [0.045, 0.243],
          [0.069, 0.243],
          [0.08, 0.217],
        ],
        walnut,
        36,
      );
      for (const [h, r] of [
        [0.005, 0.28],
        [0.042, 0.248],
        [0.079, 0.221],
      ])
        plinth.hoop([0, h, 0], r, 0.006, gold, equator, 36);
      const drive = joint(base, 0, 0.08, 0),
        gear = joint(base, 0.216, 0.08, 0);
      pinion(part(drive), 0, 0, 0.151, 28);
      pinion(part(gear), 0, 0, 0.079, 14);
      plinth.shaft([0, 0.094, 0], [0, 0.21, 0], 0.063, brass, 0.036, 16);
      plinth.shaft([0.216, 0.08, 0], [0.216, 0.12, 0], 0.016, brass);
      plinth.ball([0.216, 0.123, 0], 0.025, gold);
      const stand = joint(base, 0, 0.58, 0),
        frame = part(stand);
      frame.hoop([0, 0, 0], 0.397, 0.012, gold, undefined, 64);
      frame.hoop([0, 0, 0], 0.383, 0.005, brass, undefined, 64);
      for (let i = 0; i < 48; i++) {
        const t = (turn * i) / 48;
        frame.box([0.395 * Math.sin(t), 0.395 * Math.cos(t), 0.012], [0.005, i % 4 ? 0.013 : 0.032, 0.006], ivory, 0, [0, 0, -t]);
      }
      const axle = joint(stand),
        metal = part(axle);
      axle.rotation.z = -23.4 * rad;
      metal.shaft([0, -0.42, 0], [0, 0.422, 0], 0.012, brass);
      for (const side of [1, -1]) metal.ball([0, side * 0.401, 0], 0.024, gold);
      const earth = joint(axle);
      atlas(part(earth));
      const orbit = joint(stand);
      orbit.rotation.z = 0.24;
      part(orbit).hoop([0, 0, 0], 0.46, 0.003, gold, equator, 64);
      const flight = joint(orbit),
        pen = part(flight);
      // A tiny, folded airmail envelope suspended just above the equator.
      for (const sign of [-1, 1]) {
        pen.box([0.46 + sign * 0.022, 0.016, 0], [0.046, 0.005, 0.09], linen, 0, [0, sign * 0.43, sign * 0.16]);
        pen.box([0.46 + sign * 0.031, 0.02, 0.022], [0.04, 0.006, 0.009], '#c64f32', 0, [0, sign * 0.43, sign * 0.16]);
      }
      pen.shaft([0.46, 0.009, 0.052], [0.46, 0.016, -0.065], 0.01, ivory, 0.001);
      return { earth, drive, gear, flight };
    },
    { warmth: 0.45 },
  );
  let t = 0;
  return (dt) => {
    const { root, earth, drive, gear, flight } = sculpture;
    root.visible = world.clock.s > roadMeter(1225);
    if (!root.visible || world.calm) return;
    t = world.clock.cinema ? world.clock.elapsed - 795 : t + dt;
    earth.rotation.y = 1.67 - t * 0.164;
    drive.rotation.y = -t * 0.2;
    gear.rotation.y = t * 0.4;
    flight.rotation.y = t * 0.87;
  };
}
