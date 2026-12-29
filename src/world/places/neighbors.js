// The figures in the smaller scenes. Heights and joint positions follow the
// original island's figures (art/people.py). Local +z faces out of the set.
import { FIGURE, joint, steel, wood } from './clay.js';

const LEFT = -1,
  RIGHT = 1,
  sides = [LEFT, RIGHT];
const skinTone = { light: '#f7c9a8', brown: '#ad7658', tan: '#dfa47c', fair: '#ffdcc4' };
const hairTone = { brown: '#674132', silver: '#c0b6ac', black: '#352c37', blond: '#daa960', red: '#985032' };
const graphite = '#382c35';

/** Make one face. The pivot at the base of the neck lets a person glance
 * across the table and incline their head without rotating their whole body. */
function features(f, skin, color, style, glasses) {
  f.loft(
    [
      [0, 0.031, 0.036, -0.039],
      [0.012, 0.053, 0.062, -0.027],
      [0.037, 0.066, 0.078, -0.016],
      [0.07, 0.077, 0.092, -0.009],
      [0.12, 0.083, 0.103],
      [0.172, 0.085, 0.105],
      [0.218, 0.069, 0.087],
      [0.246, 0.039, 0.053],
    ],
    skin,
    14,
  );
  for (const side of sides) {
    f.ball([side * 0.08, 0.088, -0.004], [0.016, 0.024, 0.013], skin);
    f.ball([side * 0.036, 0.103, 0.095], [0.0064, 0.0112, 0.0061], graphite);
    f.ball([side * 0.034, 0.107, 0.099], 0.0024, '#fff8d1', null, 5);
    f.ball(
      [side * 0.05, 0.077, 0.082],
      [0.016, 0.009, 0.004],
      skin === '#ad7658' ? '#a05a45' : skin === '#dfa47c' ? '#dc896b' : '#ecaa8b',
      [0, side * 0.56, 0],
      8,
    );
    f.wire(
      [
        [side * 0.019, 0.121, 0.101],
        [side * 0.039, 0.128, 0.093],
        [side * 0.057, 0.125, 0.075],
      ],
      0.004,
      color,
      4,
    );
    if (glasses) {
      f.hoop([side * 0.039, 0.098, 0.108], 0.032, 0.0038, steel('#533d37'), [0, side * 0.22, 0], 14);
      f.shaft([side * 0.071, 0.102, 0.098], [side * 0.085, 0.101, 0], 0.0035, graphite);
    }
  }
  f.ball([0, 0.079, 0.107], [0.012, 0.018, 0.014], skin);
  f.wire(
    [
      [-0.02, 0.046, 0.093],
      [0, 0.041, 0.097],
      [0.02, 0.047, 0.093],
    ],
    0.0027,
    '#9c4e40',
    4,
  );
  if (glasses) f.shaft([-0.014, 0.101, 0.111], [0.014, 0.101, 0.111], 0.003, graphite);
  const long = style === 'long' || style === 'bun';
  f.ball([0, 0.127, -0.04], [0.1, 0.132, 0.094], color);
  if (style === 'elder') {
    f.ball([0, 0.171, 0.012], [0.081, 0.082, 0.095], skin);
    f.ball([0, 0.036, 0.103], [0.032, 0.009, 0.009], color);
    f.ball([0, 0.227, -0.048], [0.082, 0.033, 0.073], color, [0.14, 0, -0.08]);
  } else {
    f.ball([0, 0.203, -0.007], [0.106, 0.076, 0.133], color);
    f.ball([-0.022, 0.185, 0.085], [0.084, 0.034, 0.047], color, [0.05, 0.12, 0.32]);
    f.ball([0.06, 0.175, 0.062], [0.055, 0.028, 0.056], color, [-0.28, 0.16, -0.46]);
    if (long) {
      f.ball([0, 0.036, -0.092], [0.125, 0.139, 0.072], color, [0.25, 0, 0]);
      if (style === 'bun') f.ball([0.005, 0.205, -0.125], [0.086, 0.087, 0.083], color);
    }
  }
  for (const side of sides) {
    f.ball([0.079 * side, 0.14, -0.005], [0.022, 0.062, 0.067], color);
    if (long) f.ball([0.091 * side, 0.061, 0.003], [0.036, 0.136, 0.063], color, [0.13, 0, 0.05 * side]);
    if (style === 'curl')
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * i) / 5;
        f.ball([side * Math.cos(a) * 0.086, 0.209 + 0.014 * Math.sin(i * 1.8), 0.092 * Math.sin(a)], 0.049, color, null, 7);
      }
  }
}

/** Hands and elbows are [x,y,z] measured from the floor. With a seated person
 * the hip is at .56 rather than .89. The mug or a phone belongs to the arm. */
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
    collar = true,
    walking = false,
  },
) {
  const root = joint(parent, ...at, yaw);
  root.scale.setScalar(scale);
  const b = part(root, FIGURE),
    hips = seated ? 0.558 : 0.886,
    color = skinTone[skin],
    outer = coat ?? shirt;
  b.loft(
    [
      [-0.047, 0.174, 0.142],
      [0.019, 0.176, 0.128],
      [0.14, 0.161, 0.117],
      [0.26, 0.174, 0.127],
      [0.36, 0.191, 0.132, -0.017],
      [0.439, 0.211, 0.116, -0.032],
      [0.48, 0.174, 0.094, -0.039],
      [0.52, 0.087, 0.064, -0.047],
    ],
    outer,
    12,
    [0, hips, 0],
  );
  b.loft(
    [
      [-0.04, 0.18, 0.145],
      [0.002, 0.179, 0.141],
    ],
    trim ?? outer,
    12,
    [0, hips, 0],
  );
  if (coat) {
    b.loft(
      [
        [0.135, 0.02, 0.013, -0.118],
        [0.246, 0.049, 0.019, -0.119],
        [0.418, 0.081, 0.023, -0.136],
        [0.452, 0.076, 0.024, -0.123],
        [0.497, 0.054, 0.021, -0.105],
      ],
      shirt,
      10,
      [0, hips, 0],
    );
    for (const s of sides)
      b.wire(
        [
          [s * 0.069, hips + 0.475, 0.129],
          [s * 0.076, hips + 0.4, 0.148],
          [s * 0.056, hips + 0.29, 0.136],
          [s * 0.013, hips + 0.112, 0.129],
        ],
        0.012,
        trim ?? coat,
      );
    for (let i = 0; i < 2; i++) b.ball([0.009, hips + 0.025 + i * 0.061, 0.132], 0.009, '#ccaa73', null, 6);
  }
  b.shaft([0, hips + 0.452, 0.032], [0, hips + 0.641, 0.058], 0.049, color, 0.043);
  if (collar)
    b.loft(
      [
        [0.46, 0.112, 0.097],
        [0.49, 0.103, 0.088],
        [0.514, 0.097, 0.082],
      ],
      trim ?? outer,
      12,
      [0, hips, 0.042],
    );
  const head = joint(root, 0, hips + 0.561, 0.079);
  features(part(head, FIGURE), color, hairTone[hair], style, glasses);
  const arms = sides.map((s, i) => {
    const shoulder = [s * 0.187, hips + 0.418, 0.029],
      elbow = elbows[i] ?? [s * 0.243, hips + 0.151, 0.021];
    const hand = hands[i] ?? (seated ? [s * 0.165, 0.64, 0.373] : [s * 0.262, 0.836, 0.092]);
    const local = (point) => point.map((v, j) => v - shoulder[j]),
      arm = joint(root, ...shoulder),
      a = part(arm, FIGURE);
    const e = local(elbow),
      wrist = local(hand.map((v, j) => v * 0.82 + elbow[j] * 0.18)),
      palm = local(hand);
    a.ball([0, 0, 0], 0.067, outer);
    a.shaft([0, 0, 0], e, 0.066, outer, 0.057);
    a.ball(e, 0.057, outer);
    a.shaft(e, wrist, 0.058, outer, 0.045);
    a.shaft(wrist, palm, 0.041, color, 0.032);
    a.ball(palm, [0.043, 0.054, 0.037], color);
    a.ball([palm[0] - s * 0.026, palm[1] + 0.014, palm[2] + 0.023], [0.02, 0.033, 0.016], color, [0.53, 0, -s * 0.33], 7);
    a.shaft(
      wrist,
      wrist.map((v, j) => v * 0.84 + e[j] * 0.16),
      0.048,
      trim ?? outer,
    );
    return { joint: arm, hand: joint(arm, ...palm) };
  });
  const legs = [];
  for (const s of sides) {
    const hip = [s * 0.084, hips, 0],
      knee = [s * 0.114, 0.45, seated ? 0.387 : 0.009],
      ankle = [s * 0.135, 0.085, seated ? 0.458 : 0.002];
    let upper = b, lower = b;
    if (walking) {
      const thigh = joint(root, 0, hips), shin = joint(thigh, 0, knee[1] - hips);
      upper = part(joint(thigh, 0, -hips), FIGURE);
      lower = part(joint(shin, 0, -knee[1]), FIGURE);
      legs.push({ thigh, shin, side:s });
    }
    upper.shaft(hip, knee, 0.091, pants, 0.074, 10);
    upper.ball(knee, 0.075, pants);
    lower.shaft(knee, ankle, 0.071, pants, 0.057, 10);
    const [x, , z] = ankle;
    lower.loft(
      [
        [0.004, 0.065, 0.135],
        [0.024, 0.067, 0.136],
      ],
      graphite,
      10,
      [x, 0, z + 0.056],
    );
    lower.loft(
      [
        [0.024, 0.069, 0.136, -0.056],
        [0.069, 0.067, 0.136, -0.056],
        [0.103, 0.063, 0.088, -0.009],
        [0.143, 0.059, 0.074],
      ],
      shoes,
      10,
      [x, 0, z],
    );
  }
  return { root, head, arms, legs };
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
