import { location } from '../route.js';
const local = (p) => location(246, p);
import { sellerAt } from './still-cast.js';
import { person, stride } from './neighbors.js';
import * as T from 'three';
import { clay, joint, steel, FIGURE } from './clay.js';
import { smooth } from './motion.js';

function sweets(root, part) {
  // Include the props in the stall bounds even before their first tick.
  const packet = joint(root, ...sellerAt),
    change = joint(root, ...sellerAt),
    b = part(packet),
    c = part(change);
  // A little bag with crimped ends and a gummy bear on each side.
  b.loft(
    [
      [-0.121, 0.086, 0.014],
      [-0.093, 0.082, 0.014],
      [-0.059, 0.084, 0.036],
      [0.066, 0.084, 0.039],
      [0.104, 0.082, 0.012],
      [0.122, 0.085, 0.017],
    ],
    '#2e918f',
  );
  for (const s of [-1, 1]) {
    b.box([0, s * 0.109, 0], [0.167, 0.017, 0.024], '#f4a948');
    for (let i = -4; i <= 4; i++) b.box([i * 0.018, s * 0.116, 0], [0.007, 0.014, 0.033], '#fbebc5');
    const y = '#ffbe44';
    b.ball([0, 0.026, 0.039 * s], [0.043, 0.041, 0.017], y, null, 9);
    b.ball([0, -0.024, 0.038 * s], [0.037, 0.04, 0.016], y, null, 9);
    b.ball([0, 0.016, 0.054 * s], [0.017, 0.012, 0.005], '#ffe4a0', null, 7);
    b.ball([0, 0.021, 0.059 * s], [0.006, 0.004, 0.003], '#803b2d', null, 6);
    for (const edge of [-1, 1]) {
      b.ball([edge * 0.031, 0.057, s * 0.039], 0.016, y, null, 7);
      b.ball([edge * 0.042, -0.014, s * 0.037], 0.018, y, null, 7);
      b.ball([edge * 0.028, -0.05, s * 0.035], 0.019, y, null, 7);
      b.ball([edge * 0.018, 0.031, s * 0.054], 0.005, '#563733', null, 6);
    }
  }
  const metal = steel('#d1a058');
  c.shaft([0, -0.012, 0], [0, 0.012, 0], 0.059, metal, 0.059, 15);
  c.hoop([0, 0.013, 0], 0.049, 0.006, '#efbe52', [Math.PI / 2, 0, 0], 15);
  c.box([0, 0.016, 0], [0.012, 0.005, 0.064], '#fff0d1');
  const ben = person(part, root, {
    at: sellerAt,
    job: 'seller',
    expression: 'smile',
    style: 'side',
    freckles: true,
    yaw: -0.17,
    scale: 0.933,
    shirt: '#e9a928',
    trim: '#ffe5a2',
    pants: '#40546e',
    shoes: '#77443a',
    elbows: [
      [-0.26, 1.11, 0.312],
      [0.255, 1.032, 0.172],
    ],
    hands: [
      [-0.163, 1.273, 0.574],
      [0.136, 1.071, 0.417],
    ],
    grip: ['bag', 'offer'],
  });
  const kid = person(part, root, {
    at: local([37.3, 6.026, -106.3]),
    job: 'pupil',
    expression: 'delighted',
    skin: 'brown',
    hair: 'black',
    style: 'curl',
    gaze: -0.29,
    yaw: -2.7,
    scale: 0.687,
    walking: true,
    shirt: '#2e9088',
    trim: '#8fcac1',
    pants: '#915b3a',
    shoes: '#bc3831',
    elbows: [
      [-0.235, 0.94, 0.126],
      [0.226, 1.047, 0.253],
    ],
    hands: [
      [-0.166, 1.091, 0.419],
      [0.126, 1.274, 0.509],
    ],
    grip: ['offer', 'offer'],
  });
  kid.head.scale.setScalar(1.19);
  const next = person(part, root, {
    at: local([36, 6, -106.1]),
    job: 'next',
    expression: 'delighted',
    hair: 'blond',
    skin: 'fair',
    style: 'bun',
    freckles: true,
    yaw: 2.82,
    scale: 0.631,
    shirt: '#d45d73',
    trim: '#ffe7a7',
    pants: '#f8e4c3',
    shoes: '#ac3647',
    elbows: [
      [-0.235, 1.081, 0.061],
      [0.247, 1.087, 0.057],
    ],
    hands: [
      [-0.088, 1.118, 0.266],
      [0.072, 1.154, 0.258],
    ],
  });
  next.head.scale.setScalar(1.21);
  const bow = part(next.head, FIGURE);
  for (const side of [-1, 1]) bow.ball([0.036 * side, 0.201, -0.128], [0.042, 0.027, 0.014], '#bf3049', [0, 0, 0.36 * side], 6);
  bow.ball([0, 0.199, -0.141], 0.016, '#ffe19f', null, 6);
  return { packet, change, ben, kid, next };
}

// The backpack and the horn still signal the same wave and two little jumps.
// The original animation channels stay active while the new figures perform.
export function makeRecess(world, hands) {
  const { clock, play, calm, stage } = world;
  const { packet, change, ben, kid, next } = clay(world, 'A bag of gummies', sweets, { range: 96 });
  hands.seller.size = hands.kid0.size = hands.kid1.size = 0;
  const seller = ben.root.position.clone(),
    pupil = kid.root.position.clone();
  const from = new T.Vector3(),
    to = new T.Vector3(),
    paid = new T.Vector3();
  const { x, z } = kid.root.position;
  const ground = stage.ground.height;
  const girl = next.root.position.clone();
  const floor = ground(girl.x, girl.z) - 0.009;
  girl.y = floor + 0.67;
  ben.root.position.y = ground(seller.x, seller.z) - 0.012;
  seller.y = ben.root.position.y + 1.07;
  let seconds = 0,
    last = -1;
  const gap = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
  function tick(dt) {
    const t = calm
      ? 3
      : clock.cinema === 'short'
        ? 2 * (clock.elapsed - 44.4) + 2
        : clock.cinema === 'full' || clock.reading
          ? clock.elapsed - 166
          : (seconds += dt) % 18;
    const approach = gap(1.6, 4.4, 8.2, 11.5, t);
    const step = Math.sin(approach * 4 * Math.PI),
      moving = Math.sin(approach * Math.PI);
    const reach = gap(3.45, 5.67, 6.516, 8.36, t);
    const passes = smooth(5.83, 6.407, t),
      pays = smooth(4.71, 5.32, t);
    const look = gap(3.8, 5.28, 6.5, 7.36, t);
    const coin = gap(3.54, 4.6, 5.19, 6.35, t);
    const take = gap(4.92, 5.85, 7.2, 8.29, t);
    const wave = hands.seller.turn;
    const turn = smooth(8.25, 9.64, t) * (1 - smooth(14, 15.5, t));
    const u = x - 0.88 * approach,
      v = z - 0.932 * approach;
    const rise = stride(kid, approach * 4 * Math.PI, moving);
    kid.root.position.set(u, ground(u, v) - 0.006 + hands.kid0.at.y + rise, v);
    pupil.copy(kid.root.position);
    pupil.y += 0.73;
    kid.root.rotation.y = -2.67 - 0.624 * approach - 2.87 * turn;
    kid.spine.rotation.set(0.056 * coin, 0.063 * step, -0.044 * take);
    kid.head.rotation.set(-0.32 * approach + 0.312 * look + 0.14 * passes, 0.11 * look - 0.14 * take, -0.082 * take);
    kid.arms[0].joint.rotation.x = 0.472 * (1 - coin) + 0.15 * step;
    kid.arms[1].joint.rotation.x = 0.72 - 0.75 * take - 0.24 * passes - 0.12 * step;
    ben.head.rotation.set(0.33 * approach + 0.178 * look, 0.417 * (1 - approach) - 0.111 * reach, 0.099 * reach);
    ben.spine.rotation.x = 0.077 * reach;
    // Wave with the free hand so neither the coin nor the packet flies up.
    ben.arms[0].joint.rotation.set(0.998 - 0.95 * reach + wave.x * 0.827 * passes, 0, wave.z * passes);
    ben.arms[1].joint.rotation.set(0.486 * (1 - coin) - 0.076 * pays + wave.x * 0.65 * (1 - passes), 0, wave.z * (1 - passes));
    const hop = gap(6.7, 7.1, 7.12, 7.46, t) + 0.78 * gap(8.34, 8.62, 8.65, 9.01, t);
    const follow = gap(8.77, 11.61, 12.32, 14.55, t);
    next.root.position.y = floor + 0.16 * hop + hands.kid1.at.y;
    next.root.rotation.y = 2.82 - 0.823 * follow;
    next.head.rotation.set(-0.159 + 0.064 * look, -0.185 * approach - 0.36 * follow, -0.072 * look);
    next.spine.rotation.set(0.061 * approach - 0.127 * hop, -0.139 * follow, 0.046 * look);
    for (const [i, arm] of next.arms.entries()) {
      arm.joint.rotation.set(-0.15 - 1.18 * hop, 0, (i ? 1 : -1) * (0.058 + 0.63 * hop));
    }
    if (!calm) {
      ben.blink(t);
      kid.blink(t + 0.76);
      next.blink(t + 1.53);
    }

    // Use the actual palms as endpoints, including the extra movement from
    // a wave or jump. The bag falls from its pinched seam onto the open hand.
    ben.arms[0].hand.getWorldPosition(from);
    kid.arms[1].hand.getWorldPosition(to);
    const arc = Math.sin(passes * Math.PI);
    packet.position.lerpVectors(from, to, passes);
    packet.position.y += -0.098 + 0.225 * passes + 0.018 * arc;
    packet.rotation.set(0.13 - 0.18 * passes, -0.87 - 0.17 * passes, -0.063 + 0.164 * arc);
    packet.scale.setScalar(1 - gap(12.2, 13.2, 14.6, 15.2, t));
    kid.arms[0].hand.getWorldPosition(from);
    ben.arms[1].hand.getWorldPosition(paid);
    change.position.lerpVectors(from, paid, pays);
    change.position.y += 0.126 * Math.sin(pays * Math.PI) + 0.031;
    change.rotation.set(0.047 + Math.PI * 2 * pays, 0.128, 0.01);
    change.scale.setScalar(1 - gap(8, 8.6, 13.8, 14.4, t));
    if (t > last && t - last < 0.31) {
      if (last < 5.42 && t >= 5.42) play('tally', { at: paid, pitch: 1.28, volume: 0.3 });
      if (last < 6.06 && t >= 6.06) play('cloth', { at: packet.position, volume: 0.38 });
    }
    last = t;
  }
  return { tick, seller, pupil, girl };
}
