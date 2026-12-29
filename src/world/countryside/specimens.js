// Each tree has two paintings. The broken edges and wide dark masses stay
// with the skyline, while smaller shoots and stray leaves come in at eye level.
import { choose, seeds, mix, move } from './studio.js';

const { cos, sin } = Math;
const bark = 0x62413b,
  warm = 0x915941;
const turn = 2.399963;

// On the exposed ridge the crowns have grown inland. Follow each bend
// of the trunk with a paler stroke, then fan the needles out in shelves.
export function shorePine({ mark }) {
  const r = seeds(2738);
  function limb(a, b, w) {
    mark('loaded', mix(a, b, -0.14), mix(a, b, 1.13), w, bark, 0.58, 0.018, 0);
    if (w > 0.029) {
      mark('dry', move(a, w * 0.21, 0, 0), move(b, w * 0.22, 0, 0), w * 0.29, 0x876758, 0.59, 0.035, 0);
    }
  }
  const foot = [0, -0.084, 0], base = [0.023, 0.13, 0.017], crook = [0.017, 0.251, -0.014];
  const fork = [-0.079, 0.458, 0.012], elbow = [-0.103, 0.664, -0.037], top = [-0.246, 0.823, 0.037];
  limb(foot, base, 0.082);
  limb(base, crook, 0.069);
  limb(crook, fork, 0.052);
  limb(fork, elbow, 0.043);
  limb(elbow, top, 0.036);
  limb(move(foot, 0.017, 0, 0.016), crook, 0.028);
  for (let j = 0; j < 7; j++) {
    const x = 0.099 * cos(turn * j), z = 0.099 * sin(turn * j);
    const start = [x * 0.65, -0.077, z * 0.65], tip = [x, 0.049 + (j % 3) * 0.02, z];
    mark('tuft', start, tip, 0.107, 0xc6c072, 0.66, 0.67);
    mark('leaves', [0, -0.027, 0], tip, 0.069, 0xd3e1b8, 0.66, 0.73);
  }
  mark('twigs', fork, [-0.217, 0.497, 0.051], 0.088, 0xaf8875, 0.7, 0.36, 0);
  mark('twigs', elbow, [-0.031, 0.729, -0.159], 0.084, 0x977e69, 0.7, 0.28, 0);
  function bough(root, joint, end, w) {
    limb(root, joint, 0.026);
    limb(joint, end, 0.019);
    const sky = 0.47 + 0.4 * end[1];
    const sprig = (x, y, z) => move(end, w * x, w * y, w * z);
    mark('twigs', mix(root, joint, 0.74), sprig(0.33, 0.19, 0.32), w * 0.42, 0x876758, sky, 0.36, 0);
    mark('needles', mix(joint, end, 0.64), sprig(-0.19, 0.01, 0.63), w * 0.57, 0xacc6bb, sky, 0.8);
    mark('dry', sprig(0.56, -0.13, 0), sprig(-0.87, 0.29, 0), w * 0.68, 0xa5bfb0, sky, 0.36, 1, [0.13, 1, 0.11]);
    for (let j = 0; j < 5; j++) {
      const x = j * 0.39 - 0.9, y = 0.33 + r() * 0.39 - 0.25 * x * x, z = (r() - 0.5) * 1.41;
      const a = sprig(x + 0.25, -0.27 + 0.18 * r(), z * 0.29), b = sprig(x - 0.081, y, z);
      const n = [x * 0.46, 0.91 + y, z * 0.44];
      mark('dab', a, b, w * 0.774, 0xaac4bd, sky, 0.54, 1, n);
      mark('needles', a, sprig(x - 0.42, y + 0.08, z + 0.09), w * 0.794, 0xd3dcc7, sky, 0.94, 1, n);
      mark('needles', mix(a, b, 0.43), sprig(x - 0.42, y + 0.168, z * 1.25), w * 0.564, 0xc7d9cb, sky, 1, 0.47, n);
      if (j % 2) mark('needles', b, sprig(x - 0.59, -0.31, z * 1.49), w * 0.59, 0xc3d5d2, sky, 1, 0.94, n);
    }
  }
  bough(crook, [-0.145, 0.328, 0.089], [-0.233, 0.42, 0.138], 0.149);
  bough(fork, [0.045, 0.496, 0.061], [0.127, 0.561, 0.143], 0.167);
  bough(fork, [-0.201, 0.547, -0.138], [-0.329, 0.59, -0.197], 0.2);
  bough(fork, [-0.061, 0.558, -0.137], [0.017, 0.691, -0.202], 0.181);
  bough(elbow, [-0.137, 0.698, 0.081], [-0.093, 0.748, 0.171], 0.218);
  bough(top, [-0.337, 0.82, 0.12], [-0.41, 0.854, 0.182], 0.159);
  bough(top, [-0.187, 0.881, -0.005], [-0.199, 0.925, -0.062], 0.216);
}

// The plumes catch the cold light above darker, salt-stained blades.
export function plumeGrass({ mark }) {
  for (let i = 0; i < 6; i++) {
    const u = cos(turn * i), v = sin(turn * i);
    const root = [u * 0.33, -0.24, v * 0.31], stem = [u * 0.43, 0.46 + v * 0.1, v * 0.58];
    mark('tuft', root, stem, 0.769, 0xbec982, 0.71, 0.91);
    mark('spray', root, move(stem, 0, 0.07, 0), 0.44, 0xd7e7be, 0.86, 0.82);
    if (i % 2) {
      const base = move(stem, 0.07, 0.217, 0.084), tip = move(base, 0.109, 0.314, 0.074);
      mark('flick', root, base, 0.024, 0x91ac7e, 0.88, 0.91, 0);
      mark('flick', base, tip, 0.075, 0xffebbe, 1.04, 1, 0);
      mark('spray', base, tip, 0.164, 0xfff5d9, 1.02, 1, 0);
    }
  }
}

export function spruce({ mark }, fine = false, snow = false) {
  const r = seeds(2691);
  if (!fine) {
    mark('loaded', [0, -0.16, 0], [0.012, 0.86, 0], 0.036, bark, 0.53, 0.014, 0);
    mark('flick', [0.012, 0.71, 0], [0.022, 1.017, 0], 0.059, 0x718a87, 0.78, 0.29, 0.86);
    for (let k = 0; k < 8; k++) {
      const t = k / 8,
        w = 0.287 - 0.194 * t;
      mark('dab', [0, 0.124 + t * 0.69, 0], [0.016, 0.57 + t * 0.5, 0], w, 0x98aba5, 0.55 + t * 0.31, 0.41);
    }
  }
  const n = fine ? 87 : 29;
  for (let j = 0; j < n; j++) {
    const q = (j + r() * 0.68) / n,
      a = turn * j + (fine ? 1.3 : 0),
      u = cos(a),
      v = sin(a);
    const w = (0.212 - 0.153 * q) * (0.78 + r() * 0.39),
      y = 0.27 + q * 0.69;
    const sprig = (d, h, c = 0) => [0.02 * q + w * (d * u + c * v), y + w * h, w * (d * v - c * u)];
    const bottom = sprig(0.092, 0.16),
      tip = sprig(1.16, -0.81 + 0.42 * r(), 0.06);
    const N = [u, 0.5 + r() * 0.48, v],
      sky = 0.54 + 0.42 * q;
    if (!fine) {
      mark('flick', bottom, tip, w * 1.29, choose(r, [0xeae4cf, 0xcbdbc4, 0xadbfbf, 0xffffff]), sky, 0.5, 1, N);
      mark('needles', bottom, sprig(1.18, -0.75), w * 0.91, 0xd7ebd4, sky, 0.72, 1, N);
    } else {
      const start = sprig(0.43, -0.19);
      mark('needles', start, tip, w * 0.57, choose(r, [0xb5d4cf, 0xfff4c6, 0xd1ece8]), sky + 0.09, 1, 1, N);
      mark('needles', start, sprig(0.83, -0.58, -0.52), w * 0.49, 0xd3dac6, sky, 1, 1, N);
    }
    if (snow && (r() > 0.21 || !fine)) {
      mark(
        fine ? 'dry' : 'dab',
        sprig(0.11, 0.26),
        sprig(0.99, -0.34, 0.04),
        w * (fine ? 0.323 : 0.55),
        choose(r, [0xf9fcff, 0xdfecff, 0xfffcdf]),
        0.94,
        0.54,
        0,
        [u * 0.52, 1, v * 0.52],
      );
    }
  }
}

// A bent trunk reaching for the sun, with four long arms and a younger
// crown breaking out against the sky. Pale leaves rim the sunlit tops.
export function oak({ mark }, fine = false) {
  const r = seeds(348);
  if (!fine) {
    mark('loaded', [0, -0.19, 0], [0.024, 0.285, 0.01], 0.075, bark, 0.61, 0.01, 0);
    mark('loaded', [0.021, 0.21, 0.009], [-0.032, 0.526, 0.046], 0.062, warm, 0.45, 0.11, 0);
    mark('flick', [0, -0.038, 0.009], [0.048, 0.292, 0.01], 0.021, 0xb8855c, 0.77, 0, 0);
    mark('flick', [-0.028, 0.464, 0.041], [-0.077, 0.84, -0.09], 0.057, bark, 0.55, 0.06, 0);
  }
  for (let j = 0; j < 11; j++) {
    const a = turn * j,
      t = j / 11,
      radius = (0.307 - 0.15 * t) * (0.82 + 0.32 * r());
    const x = cos(a) * radius,
      z = sin(a) * radius,
      y = 0.465 + t * 0.417 + r() * 0.051;
    const elbow = [x * 0.64, y - 0.185, z * 0.47 + 0.046],
      end = [x, y, z],
      w = 0.157 + r() * 0.099;
    const N = [x, 0.13 + t * 0.18, z],
      sky = 0.61 + t * 0.31;
    if (!fine) {
      if (j % 2 === 0) {
        mark('loaded', [0.022, 0.19 + t * 0.285, 0.01], elbow, 0.044, warm, 0.54, 0.1, 0, N);
        mark('flick', mix(elbow, end, -0.32), end, 0.041, bark, 0.47, 0.29, 0, N);
      }
      mark('dab', [-0.01, y - 0.135, 0.021], move(end, x * 0.33, 0.052, z * 0.21), w * 1.42, 0xa0b3b2, sky, 0.43, 1, N);
      mark('dab', move(end, -x * 0.43, -0.105, -z * 0.44), move(end, 0, 0.143, 0), w * 1.69, 0xccdacc, sky, 0.46, 1, N);
      mark('leaves', move(end, 0, -0.09, 0), move(end, x * 0.47, 0.193, z * 0.51), w * 1.25, 0xfaffd4, sky + 0.08, 0.59, 1, N);
      mark('leaves', move(end, 0, -0.104, 0), move(end, x * 0.54, 0.04, z * 0.56), w * 1.51, 0xfffded, sky, 0.59, 1, N);
      continue;
    }
    for (let k = 0; k < 9; k++) {
      const theta = k * turn + a,
        u = cos(theta),
        v = sin(theta),
        l = (0.38 + 0.37 * r()) * w,
        dy = (r() - 0.33) * 0.16;
      const q = move(end, l * u, dy, l * v),
        tip = move(q, l * 0.66 * u, 0.051 + dy * 0.3, l * 0.66 * v),
        light = [x + u * 0.22, 0.06 + dy * 3, z + 0.22 * v];
      mark(
        k % 3 ? 'leaves' : 'spray',
        move(q, -l * 0.28 * u, -0.046, -l * 0.28 * v),
        tip,
        w * 0.69,
        dy > 0.025 ? 0xffefb9 : 0xd0e6d8,
        sky + 0.03 + dy,
        1,
        1,
        light,
      );
      if (k % 4 === 0) mark('hanging', q, move(q, u * 0.061, -0.107 - 0.12 * r(), v * 0.082), w * 0.43, 0xd4dac9, sky, 1, 1, light);
    }
  }
}

// Spiny whin and willow scrub, rounded by the wind. Tucked under the
// tall trees, or lit with coltsfoot on its own against the green verge.
export function scrub({ mark }) {
  const r = seeds(855);
  for (let j = 0; j < 9; j++) {
    const a = turn * j,
      u = cos(a),
      v = sin(a),
      d = r() * 0.41 + 0.131,
      h = 0.36 + (0.62 - d) * 1.3;
    const foot = [u * d * 0.42, -0.36, v * d * 0.42],
      tip = [u * d, h, v * d];
    const N = [u, h * 1.38, v];
    if (j < 6) mark('dab', foot, tip, 0.69, 0x96acab, 0.64, 0.24, 1, N);
    mark('leaves', mix(foot, tip, 0.24), move(tip, 0.081 * u, 0.19, 0.085 * v), 0.45, j % 2 === 1 ? 0xf6f2c8 : 0xbcd2ba, 0.91, 0.64, 1, N);
    mark('twigs', foot, tip, 0.5, 0xc9b07d, 0.53, 0.4, 0.57, N);
  }
}

export function sedge({ mark }) {
  const r = seeds(42);
  for (let k = 0; k < 6; k++) {
    const a = k * turn,
      u = 0.398 * cos(a),
      v = 0.398 * sin(a),
      h = 0.39 + r() * 0.56;
    const foot = [u, -0.27, v],
      tip = [u * 1.2 + 0.12, h, v * 1.18];
    mark('tuft', foot, tip, 0.63, k % 2 ? 0xcbd0aa : 0xfff5cc, 0.84, 0.89);
    if (k % 2 === 0) mark('spray', foot, move(tip, 0.05, 0.16, -0.05), 0.35, 0xf8e4ae, 0.95, 1, 0.25);
  }
}

export function blossom({ mark }) {
  const r = seeds(74);
  for (let k = 0; k < 6; k++) {
    const a = k * turn,
      u = 0.39 * cos(a),
      v = 0.39 * sin(a),
      h = 0.415 + 0.44 * r();
    const foot = [u, -0.28, v],
      tip = [u + 0.11, h, v + 0.081];
    mark('long', foot, tip, 0.018, 0x688040, 0.75, 0.91, 0);
    mark('hanging', foot, mix(foot, tip, 0.84), 0.247, 0x6e9049, 0.84, 0.89, 0);
    mark('leaves', move(tip, -0.055, -0.174, 0), move(tip, 0.038, 0.08, 0.09), 0.213, k % 2 ? 0xfff7d7 : 0xf9efff, 1.05, 0.98);
    if (k % 2 === 0) mark('spray', move(tip, 0, -0.06, 0), move(tip, 0.04, 0.077, 0.04), 0.174, 0xffedc8, 1.07, 1, 0.24);
  }
}

// A dense crown over the lip of a stone, then individual trailing shoots.
// The hanging tips catch the light and twist in the same wind as the trees.
export function ivy({ mark }) {
  const r = seeds(48);
  for (let j = 0; j < 11; j++) {
    const x = (j - 5) * 0.084,
      d = 0.063 + 0.064 * r(),
      h = 0.41 + 0.66 * r(),
      w = 0.11 + r() * 0.121;
    const p = (q) => [x + sin(q * 7 + x * 15) * 0.052, q * -h, d + q * (0.1 + r() * 0.075)];
    const stem = p(0.05),
      tip = p(0.95);
    mark('hanging', stem, tip, w, j % 3 === 0 ? 0x9ea9ae : 0xceefb9, 0.71, 0.68);
    mark('leaves', [x * 0.74, -0.08, d], p(0.42), w * 1.86, 0xf7fbce, 0.8, 0.29);
    if (j % 3 === 0) mark('spray', p(0.21), p(0.51), w * 1.05, 0xf6f1b4, 0.79, 0.63, 0.43);
  }
}

// Glossy leaves paired along the joint of a sea grass, ochre spikes at the
// ends of the tall stems. Feet are buried below the tide line.
export function rush({ mark }) {
  const r = seeds(866);
  for (let j = 0; j < 12; j++) {
    const a = turn * j,
      d = 0.46 * r(),
      u = cos(a),
      v = sin(a);
    const start = [u * d, -0.28, v * d],
      h = 0.42 + 0.61 * r(),
      tip = [u * d * 1.26, h, v * d * 1.26];
    mark('flick', start, tip, 0.04, 0xd3bd66, 0.91, 0.62, 0.34);
    mark('tuft', start, mix(start, tip, 0.71), 0.421, j % 3 ? 0x9eb586 : 0xe9de9f, 0.84, 0.82);
    if (j % 2 === 1) mark('loaded', mix(start, tip, 0.883), tip, 0.054, 0x94563b, 1, 0.56, 0);
  }
}
