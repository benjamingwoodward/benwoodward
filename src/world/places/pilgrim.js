// The prints on the lane to the Finnish chapel have always been there in the
// painting. This is the walk that made them. Same distance for a given film
// time, including when somebody skips ahead or rewinds to see her again.
import { clay, FIGURE, joint } from './clay.js';
import { smooth } from './motion.js';
import { distance } from '../route.js';

const STEP = 0.615,
  SPEED = 1.24,
  LAST = 95.5;
const location = (cinema, elapsed) => (cinema === 'short' ? 79 + SPEED * (elapsed - 71.6) : 67 + SPEED * (elapsed - 267));

function along(road, meters, side = 0) {
  const foot = road.lanes.chapel.at(meters, side + 1.15 * (1 - smooth(88, 96, meters)));
  foot.yaw -= 0.2 * smooth(88, 93, meters);
  return foot;
}

export function travelerAt(road, cinema, elapsed) {
  return along(road, Math.min(LAST, Math.max(4, location(cinema, elapsed))));
}

/** A red wool coat, a knitted cap and a long scarf picked out against the blue
 * of the snow. The face, mittens, braid and boots are separate from the coat. */
function figure(group, part) {
  const red = '#c53c31',
    rust = '#95332c',
    seam = '#e46645',
    knit = '#ffedc7',
    lining = '#c5a086';
  const yarn = '#3b7d88',
    stripe = '#82c3c6',
    hair = '#643929',
    light = '#92573a',
    skin = '#f5bf9e';
  const trousers = '#333748',
    boots = '#58382d',
    sole = '#302c36';
  const dress = (bone) => part(bone, FIGURE),
    trunk = joint(group),
    b = dress(trunk);
  b.loft(
    [
      [-0.106, 0.171, 0.127],
      [-0.02, 0.19, 0.15],
      [0.02, 0.19, 0.15],
      [0.14, 0.16, 0.132],
      [0.26, 0.169, 0.14, 0.014],
      [0.36, 0.19, 0.147, 0.025],
      [0.425, 0.196, 0.127, 0.036],
      [0.475, 0.165, 0.114, 0.04],
      [0.515, 0.092, 0.083, 0.045],
    ],
    red,
    16,
  );
  // The coat lifts with the leading knee on the steepest parts of the path.
  const skirt = joint(trunk),
    flap = dress(skirt);
  flap.loft(
    [
      [-0.265, 0.247, 0.24, 0.024],
      [-0.241, 0.245, 0.236, 0.024],
      [-0.11, 0.221, 0.19, 0.01],
      [0.014, 0.189, 0.15],
      [0.074, 0.164, 0.127],
    ],
    red,
    16,
  );
  flap.loft(
    [
      [-0.26, 0.249, 0.244, 0.024],
      [-0.247, 0.25, 0.243, 0.024],
    ],
    rust,
    16,
  );
  b.loft(
    [
      [0.1, 0.173, 0.144],
      [0.142, 0.167, 0.138],
      [0.155, 0.167, 0.139],
    ],
    rust,
  );
  b.loft(
    [
      [0.356, 0.198, 0.161],
      [0.46, 0.225, 0.197, -0.032],
      [0.536, 0.215, 0.17, -0.02],
      [0.557, 0.168, 0.13],
    ],
    rust,
  );
  b.loft(
    [
      [0.46, 0.205, 0.153, 0.011],
      [0.483, 0.217, 0.16, 0.013],
      [0.49, 0.2, 0.15, 0.015],
    ],
    seam,
  );
  flap.wire(
    [
      [-0.05, -0.24, -0.254],
      [-0.044, -0.102, -0.193],
      [-0.042, 0.014, -0.147],
    ],
    0.006,
    rust,
  );
  b.wire(
    [
      [-0.042, -0.02, -0.148],
      [-0.042, 0.13, -0.134],
      [-0.043, 0.28, -0.151],
      [-0.047, 0.42, -0.167],
    ],
    0.006,
    rust,
  );
  for (const side of [-1, 1]) {
    b.wire(
      [
        [0.113 * side, 0.07, -0.114],
        [0.146 * side, -0.016, -0.123],
        [0.171 * side, -0.082, -0.12],
      ],
      0.012,
      rust,
    );
    for (let i = 0; i < 4; i++) b.ball([side * 0.055, 0.364 - i * 0.133, -[0.166, 0.145, 0.134, 0.154][i]], 0.011, '#edac68');
  }
  b.loft(
    [
      [0.444, 0.156, 0.141, 0.055],
      [0.48, 0.189, 0.17, 0.048],
      [0.532, 0.169, 0.155, 0.046],
      [0.588, 0.154, 0.14, 0.063],
      [0.599, 0.128, 0.117, 0.063],
    ],
    yarn,
    16,
  );
  b.loft(
    [
      [0.494, 0.19, 0.17, 0.047],
      [0.511, 0.183, 0.166, 0.048],
    ],
    stripe,
    16,
  );
  b.loft(
    [
      [0.485, 0.093, 0.08, 0.072],
      [0.66, 0.083, 0.08, 0.075],
    ],
    skin,
  );

  const scarf = joint(trunk, -0.142, 0.5, 0.08),
    hem = dress(scarf);
  hem.loft(
    [
      [-0.489, 0.06, 0.012, -0.217],
      [-0.37, 0.059, 0.014, -0.15],
      [-0.23, 0.055, 0.016, -0.105],
      [-0.08, 0.059, 0.021, -0.093],
      [0.02, 0.05, 0.02, 0.02],
    ],
    yarn,
  );
  for (const i of [0, 1])
    hem.loft(
      [
        [-0.467 + i * 0.038, 0.061, 0.015, -0.205 + i * 0.022],
        [-0.45 + i * 0.038, 0.061, 0.016, -0.196 + i * 0.022],
      ],
      stripe,
    );
  for (let i = -3; i <= 3; i++) hem.shaft([i * 0.016, -0.48, 0.209], [i * 0.018, -0.534, 0.243], 0.005, yarn);

  const head = joint(trunk, 0, 0.562, -0.075),
    face = dress(head);
  face.loft(
    [
      [0, 0.029, 0.032, 0.045],
      [0.019, 0.057, 0.074, 0.029],
      [0.064, 0.081, 0.095, 0.015],
      [0.116, 0.085, 0.107, 0.005],
      [0.157, 0.089, 0.107],
      [0.208, 0.074, 0.085],
      [0.236, 0.052, 0.053],
    ],
    skin,
    16,
  );
  face.ball([0, 0.084, -0.107], [0.012, 0.018, 0.017], '#e99f7e');
  for (const s of [-1, 1]) {
    face.ball([s * 0.036, 0.108, -0.103], [0.0067, 0.012, 0.0056], '#322732');
    face.ball([s * 0.05, 0.074, -0.089], [0.021, 0.011, 0.006], '#e89c84', [0, -s * 0.44, 0]);
    face.wire(
      [
        [s * 0.019, 0.129, -0.106],
        [s * 0.038, 0.132, -0.101],
        [s * 0.057, 0.128, -0.084],
      ],
      0.0038,
      hair,
    );
    face.ball([s * 0.08, 0.081, 0], [0.016, 0.025, 0.016], skin);
  }
  face.wire(
    [
      [-0.017, 0.052, -0.106],
      [0, 0.049, -0.107],
      [0.017, 0.052, -0.106],
    ],
    0.0023,
    '#ab5844',
  );
  face.ball([0, 0.106, 0.053], [0.099, 0.145, 0.088], hair);
  for (const s of [-1, 1]) {
    face.ball([s * 0.084, 0.085, 0.006], [0.026, 0.112, 0.067], hair, [0.18, 0, 0.025 * s]);
    face.ball([s * 0.087, 0.053, -0.035], [0.017, 0.091, 0.021], light, [-0.18, 0, -0.05 * s]);
    face.wire(
      [
        [s * 0.03, 0.144, -0.11],
        [s * 0.074, 0.114, -0.071],
        [s * 0.085, 0.059, -0.042],
      ],
      0.012,
      hair,
    );
  }
  face.loft(
    [
      [0.142, 0.107, 0.13, 0.008],
      [0.169, 0.12, 0.142, 0.005],
      [0.215, 0.114, 0.135],
      [0.25, 0.088, 0.11, -0.015],
      [0.269, 0.061, 0.071, -0.024],
      [0.277, 0.017, 0.045, -0.026],
    ],
    knit,
    16,
  );
  face.loft(
    [
      [0.134, 0.107, 0.131, 0.01],
      [0.143, 0.122, 0.145, 0.007],
      [0.181, 0.124, 0.147, 0.006],
      [0.188, 0.12, 0.141],
    ],
    knit,
    16,
  );
  face.loft(
    [
      [0.162, 0.124, 0.148, 0.006],
      [0.17, 0.125, 0.15, 0.006],
    ],
    lining,
    16,
  );
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8,
      x = Math.cos(t),
      z = Math.sin(t);
    face.wire(
      [
        [x * 0.117, 0.184, z * 0.14],
        [x * 0.108, 0.221, z * 0.123],
        [x * 0.061, 0.265, 0.022 + z * 0.074],
      ],
      0.005,
      '#ead6af',
    );
  }
  face.ball([0, 0.301, 0.037], [0.054, 0.049, 0.055], knit);
  const braid = joint(head, 0.048, 0.063, 0.119),
    plait = dress(braid);
  for (let i = 0; i < 8; i++)
    plait.ball(
      [0.012 * (i % 2 ? 1 : -1), -0.039 * i, 0.041 * i - 0.003 * i * i],
      [0.043 - 0.001 * i, 0.055, 0.041],
      i % 2 ? hair : light,
      [-0.62, 0, 0.24],
    );
  plait.ball([0, -0.316, 0.152], [0.037, 0.018, 0.041], yarn);
  plait.ball([0, -0.363, 0.166], [0.027, 0.053, 0.03], light, [-0.34, 0, 0]);

  const limbs = [-1, 1].map((s) => {
    const arm = joint(trunk, s * 0.19, 0.414, -0.037),
      sleeve = dress(arm);
    sleeve.loft(
      [
        [-0.31, 0.059, 0.074, -0.039],
        [-0.222, 0.071, 0.079, -0.043],
        [-0.119, 0.073, 0.08, -0.02],
        [-0.023, 0.069, 0.078],
        [0.029, 0.058, 0.065],
        [0.054, 0.025, 0.031],
      ],
      red,
    );
    sleeve.loft(
      [
        [-0.482, 0.056, 0.066, 0.062],
        [-0.384, 0.064, 0.069, 0.019],
        [-0.279, 0.072, 0.08, -0.037],
        [-0.247, 0.061, 0.065, -0.036],
      ],
      red,
    );
    sleeve.loft(
      [
        [-0.497, 0.061, 0.067, 0.065],
        [-0.455, 0.062, 0.071, 0.051],
      ],
      rust,
    );
    sleeve.ball([0, -0.539, -0.092], [0.05, 0.092, 0.057], yarn, [0.47, 0, 0]);
    sleeve.ball([-s * 0.029, -0.506, -0.134], [0.023, 0.051, 0.024], stripe, [0.76, 0, 0]);
    const leg = joint(group, 0.089 * s),
      shin = joint(leg, 0, -0.425, 0),
      shoe = joint(shin, 0, -0.403, 0),
      upper = dress(leg),
      lower = dress(shin),
      foot = dress(shoe);
    upper.loft(
      [
        [-0.446, 0.061, 0.06],
        [-0.37, 0.063, 0.066],
        [-0.1, 0.079, 0.09],
        [0.015, 0.083, 0.101],
      ],
      trousers,
    );
    lower.loft(
      [
        [-0.34, 0.051, 0.054],
        [-0.18, 0.06, 0.07, -0.019],
        [-0.08, 0.06, 0.068],
        [0.027, 0.062, 0.063],
      ],
      trousers,
    );
    lower.loft(
      [
        [-0.415, 0.069, 0.078],
        [-0.36, 0.066, 0.075],
        [-0.34, 0.072, 0.073],
        [-0.22, 0.076, 0.078, -0.005],
        [-0.19, 0.079, 0.082, -0.005],
      ],
      boots,
    );
    lower.loft(
      [
        [-0.23, 0.078, 0.081, -0.006],
        [-0.187, 0.081, 0.083, -0.006],
      ],
      lining,
    );
    for (let i = 0; i < 4; i++) {
      const y = -0.255 - i * 0.032;
      for (const edge of [-1, 1]) {
        lower.ball([edge * 0.039, y, -0.062], 0.0064, '#ce925c', null, 6);
        lower.wire(
          [
            [edge * 0.039, y, -0.062],
            [0, y - 0.011, -0.076],
            [-edge * 0.039, y - 0.021, -0.062],
          ],
          0.0028,
          '#ba9176',
          4,
        );
      }
    }
    foot.loft(
      [
        [-0.099, 0.07, 0.146, 0.059],
        [-0.082, 0.072, 0.149, 0.059],
        [-0.062, 0.069, 0.143, 0.059],
      ],
      sole,
    );
    foot.loft(
      [
        [-0.073, 0.069, 0.143, 0.059],
        [-0.032, 0.067, 0.14, 0.059],
        [0.01, 0.063, 0.094, 0.021],
        [0.048, 0.065, 0.071],
      ],
      boots,
    );
    foot.wire(
      [
        [-0.066, -0.056, -0.128],
        [0, -0.034, -0.198],
        [0.066, -0.057, -0.128],
      ],
      0.004,
      lining,
    );
    return { s, arm, leg, shin, shoe };
  });
  return { trunk, head, scarf, braid, skirt, limbs };
}

export function makeTraveler(world) {
  const { stage, car, clock, road, calm, play, look } = world;
  const { root, trunk, head, scarf, braid, skirt, limbs } = clay(world, 'On the way to the chapel', figure, { warmth: 0.26 });
  let walked = 38,
    age = 0,
    previous = -9,
    aside = 0;
  root.visible = false;
  return (dt) => {
    const film = !!clock.cinema;
    if (!film && (clock.s < distance(315) || walked < 4 || walked > LAST + 8)) walked = 38;
    if (film) walked = location(clock.cinema, clock.elapsed);
    else if (clock.s > distance(350) || car.line === road.lanes.chapel) walked = Math.min(walked + SPEED * dt, LAST);
    root.visible = walked >= 4 && walked <= LAST + 8;
    if (!root.visible) return;
    const d = Math.min(walked, LAST),
      at = along(road, d),
      pace = calm ? 0 : smooth(LAST, LAST - 0.53, d);
    const near = Math.hypot(at.x - car.x, at.z - car.z),
      clear = film ? 0 : smooth(6, 2.4, near);
    aside = film ? 0 : aside + (clear - aside) * (1 - Math.exp(-5 * dt));
    if (aside > 0.001) Object.assign(at, along(road, d, 1.26 * aside));
    const ground = stage.ground.height(at.x, at.z),
      time = film ? clock.elapsed : (age += dt);
    const phase = d / STEP,
      change = phase - previous,
      swell = Math.sin(time * 2.77);
    if (!calm && change > 0 && change < 0.42 && (film || near < 27)) {
      if (Math.floor(previous) !== Math.floor(phase)) play('crunch', { at, volume: 0.23, pitch: 1.07 });
      if (Math.floor(previous / 5) !== Math.floor(phase / 5))
        look.burst?.(
          'breath',
          3,
          { x: at.x - 0.23 * Math.sin(at.yaw), y: ground + 1.49, z: at.z - 0.23 * Math.cos(at.yaw) },
          { wide: 0.06, out: 0.12, up: 0.21 },
        );
    }
    previous = phase;
    root.position.set(at.x, ground + 0.016, at.z);
    root.rotation.y = at.yaw;
    const wave = pace * Math.cos(phase * Math.PI),
      hip = 0.875 - 0.056 * wave * wave;
    trunk.position.set(0.024 * pace * Math.sin(phase * Math.PI), hip, 0);
    trunk.rotation.set(-0.045 * pace, -0.053 * wave, 0.013 * wave, 'YXZ');
    const gust = calm ? 0 : 0.5 * Math.sin(time * 2.12) + 0.32 * Math.sin(time * 3.86);
    scarf.rotation.set(-0.21 - 0.09 * gust, 0.15 * gust, -0.14 + 0.08 * gust);
    braid.rotation.set(-0.18 - 0.11 * wave, 0.15 * gust, 0.13 * wave);
    head.rotation.set(-0.085 * pace - 0.033 * wave + 0.009 * swell + 0.13 * smooth(84, 94, d), -0.16 * smooth(79, 92, d), 0.016 * wave);
    // Plant a boot for half a cycle. During the other half the knee flexes,
    // the heel lifts and the toe clears the hill, even on the steeper grades.
    for (const { s, arm, leg, shin, shoe } of limbs) {
      const t = (phase + (s === 1 ? 1 : 0)) % 2;
      const swing = Math.max(0, Math.sin(Math.PI * (t - 1))) * pace;
      const z = (t < 1 ? t - 0.5 : 0.5 * Math.cos((t - 1) * Math.PI)) * STEP * pace;
      const foothold = along(road, d - z, 1.26 * aside + 0.089 * s);
      const vertical = hip - 0.099 - 0.096 * swing + ground - stage.ground.height(foothold.x, foothold.z);
      const knee = Math.acos(Math.min(1, Math.max(-1, (vertical ** 2 + z ** 2 - 0.425 ** 2 - 0.403 ** 2) / (2 * 0.425 * 0.403))));
      leg.position.y = hip;
      leg.rotation.x = Math.atan2(-z, vertical) + Math.atan2(0.403 * Math.sin(knee), 0.425 + 0.403 * Math.cos(knee));
      shin.rotation.x = -knee;
      shoe.rotation.x = knee - leg.rotation.x - 0.33 * swing + 0.08 * pace;
      arm.rotation.z = 0.19 * s;
      arm.rotation.x = z * 0.88 + 0.06;
    }
    const kneeLift = Math.max(limbs[0].leg.rotation.x, limbs[1].leg.rotation.x);
    skirt.rotation.x = 0.45 * smooth(0.34, 0.945, kneeLift);
  };
}
