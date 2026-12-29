// The prints on the lane to the Finnish chapel have always been there in the
// painting. This is the walk that made them. Same distance for a given film
// time, including when somebody skips ahead or rewinds to see her again.
import { clay, FIGURE, joint } from './clay.js';
import { winterPortrait } from './winter-portrait.js';
import { winterCoat, sleeve } from './winter-wool.js';
import { smooth } from './motion.js';
import { distance } from '../route.js';

const STEP = 0.615,
  SPEED = 1.24,
  LAST = 95.5;
// The chapel lane is on foot. The car crosses this part of the island
// much faster than she walks, especially in the continuous recording.
const location = (cinema, elapsed) => cinema === 'short' ? 76 + SPEED * (elapsed - 71.6) : 71 + .65 * (elapsed - 267);

function along(road, meters, side = 0) {
  const foot = road.lanes.chapel.at(meters, side + 1.15 * (1 - smooth(88, 96, meters)));
  foot.yaw -= 0.2 * smooth(88, 93, meters);
  return foot;
}

export function travelerAt(road, cinema, elapsed) {
  const meters = Math.min(LAST, Math.max(4, location(cinema, elapsed)));
  // A little vertical tracking takes the jolt out of each footfall
  // while keeping the lift of the head independent of the camera.
  const rise = -.009 * Math.cos(2 * Math.PI * meters / STEP);
  return { ...along(road, meters), rise };
}

function figure(group, part) {
  const costume = winterCoat(group, part);
  const dress = bone => part(bone, FIGURE);
  const trousers = '#353549', boots = '#633b31', sole = '#2e2634', lining = '#cda578';
  const limbs = [-1, 1].map((s) => {
    const arm = joint(costume.trunk, s * .178, .41, -.028);
    sleeve(dress(arm), s);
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
        lower.ball([edge * 0.039, y, -0.062], 0.0064, '#ce925c', null, 5);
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
  return { ...costume, limbs };
}

export function makeTraveler(world) {
  const { stage, car, clock, road, calm, play, look } = world;
  // Light from the chapel door on the planes facing uphill. Keep the far
  // cheek, hair and backs of the folds in the blue light from the snow.
  const warmth = (p, n) => {
    const key = Math.max(0, -.83 * n.z + .41 * n.y + .31 * n.x);
    const face = smooth(.47, .59, p.y) * smooth(.83, .71, p.y);
    return .19 + .16 * smooth(.12, .69, p.y) + .54 * key + .23 * face;
  };
  const actor = clay(world, 'On the way to the chapel', figure, { warmth });
  const { root, trunk, head, scarf, tail, braid, skirt, limbs } = actor;
  const blink = winterPortrait(actor);
  look.scene.userData.walker = root;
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
    // The view across the inlet from the opening flight doesn't need
    // individual coat buttons. Keep walking so each cut lands on time.
    const eye = stage.camera.position;
    if (!(film && d > 65) && Math.hypot(at.x - eye.x, at.z - eye.z) > (stage.phone ? 32 : 65)) {
      root.visible = false;
      return;
    }
    const near = Math.hypot(at.x - car.x, at.z - car.z),
      clear = film ? 0 : smooth(6, 2.4, near);
    aside = film ? 0 : aside + (clear - aside) * (1 - Math.exp(-5 * dt));
    if (aside > 0.001) Object.assign(at, along(road, d, 1.26 * aside));
    const ground = stage.ground.height(at.x, at.z),
      time = film ? (d - 71) / 1.15 : (age += dt);
    root.userData.stride = time;
    root.userData.portrait = film && !calm;
    const phase = d / STEP,
      change = phase - previous,
      swell = Math.sin(time * 2.77);
    if (!calm && change > 0 && change < 0.42 && (film || near < 27)) {
      if (Math.floor(previous) !== Math.floor(phase)) play('crunch', { at, volume: 0.23, pitch: 1.07 });
      if (Math.floor(previous / 5) !== Math.floor(phase / 5))
        look.burst?.(
          'breath',
          3,
          { x: at.x - 0.245 * Math.sin(at.yaw), y: ground + 1.51, z: at.z - 0.245 * Math.cos(at.yaw) },
          { wide: 0.06, out: 0.12, up: 0.21 },
        );
    }
    previous = phase;
    root.position.set(at.x, ground + 0.016, at.z);
    root.rotation.y = at.yaw;
    const wave = pace * Math.cos(phase * Math.PI),
      hip = .902 - .039 * wave * wave;
    trunk.position.set(.014 * pace * Math.sin(phase * Math.PI), hip, 0);
    trunk.rotation.set(-0.045 * pace, -0.053 * wave, 0.013 * wave, 'YXZ');
    const gust = calm ? 0 : 0.5 * Math.sin(time * 2.12) + 0.32 * Math.sin(time * 3.86);
    scarf.rotation.set(-.1 - .14 * gust, .12 * gust, .12 * gust);
    tail.rotation.set(-.08 - .16 * gust - .06 * swell, .09 * Math.sin(time * 2.4), .16 * Math.sin(time * 2.4));
    braid.rotation.set(-.09 - .064 * wave, .12 * gust, .091 * wave);
    // Her attention lifts from the footprints to the open door.
    const lift = smooth(71.2, 74.4, d);
    if (!calm) blink(time, lift);
    head.rotation.set(-.046 + .139 * lift - .015 * wave + .008 * swell, .029 - .057 * lift, .016 * wave - .025);
    // Plant a boot for half a cycle. During the other half the knee flexes,
    // the heel lifts and the toe clears the hill, even on the steeper grades.
    for (const { s, arm, leg, shin, shoe } of limbs) {
      const t = (phase + (s === 1 ? 1 : 0)) % 2;
      const swing = Math.max(0, Math.sin(Math.PI * (t - 1))) * pace;
      const z = (t < 1 ? t - 0.5 : 0.5 * Math.cos((t - 1) * Math.PI)) * STEP * pace;
      const foothold = along(road, d - z, 1.26 * aside + 0.089 * s);
      const vertical = hip - 0.112 - 0.096 * swing + ground - stage.ground.height(foothold.x, foothold.z);
      const knee = Math.acos(Math.min(1, Math.max(-1, (vertical ** 2 + z ** 2 - 0.425 ** 2 - 0.403 ** 2) / (2 * 0.425 * 0.403))));
      leg.position.y = hip;
      leg.rotation.x = Math.atan2(-z, vertical) + Math.atan2(0.403 * Math.sin(knee), 0.425 + 0.403 * Math.cos(knee));
      shin.rotation.x = -knee;
      shoe.rotation.x = knee - leg.rotation.x - 0.33 * swing + 0.08 * pace;
      arm.rotation.z = .127 * s;
      arm.rotation.x = z * .79 + .078;
    }
    const kneeLift = Math.max(limbs[0].leg.rotation.x, limbs[1].leg.rotation.x);
    skirt.rotation.set(.038 + .114 * smooth(.34, .945, kneeLift) - .032 * gust, .082 * wave, -.024 * wave);
  };
}
