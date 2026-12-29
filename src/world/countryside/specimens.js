// Each tree has two paintings. The broken edges and wide dark masses stay
// with the skyline, while smaller shoots and stray leaves come in at eye level.
import { choose, seeds, mix, move } from './studio.js';

const { cos, sin } = Math;
const bark = 0x62413b,
  warm = 0x915941;
const turn = 2.399963;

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
