import { location } from '../route.js';
const local = p => location(246, p);
// The exchange is played by the original schoolyard figures. The positions of
// their palms come from the two poses 'gives' and 'sells' in art/people.py.
import * as T from 'three';
import { clay, joint, steel } from './clay.js';
import { smooth } from './motion.js';

function sweets(root, part) {
  const packet = joint(root),
    change = joint(root),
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
    b.ball([0, 0.026, 0.039 * s], [0.043, 0.041, 0.017], y);
    b.ball([0, -0.024, 0.038 * s], [0.037, 0.04, 0.016], y);
    for (const edge of [-1, 1]) {
      b.ball([edge * 0.031, 0.057, s * 0.039], 0.016, y);
      b.ball([edge * 0.042, -0.014, s * 0.037], 0.018, y);
      b.ball([edge * 0.028, -0.05, s * 0.035], 0.019, y);
      b.ball([edge * 0.018, 0.031, s * 0.054], 0.005, '#563733', null, 6);
    }
  }
  const metal = steel('#d1a058');
  c.shaft([0, -0.012, 0], [0, 0.012, 0], 0.059, metal, 0.059, 15);
  c.hoop([0, 0.013, 0], 0.049, 0.006, '#efbe52', [Math.PI / 2, 0, 0], 15);
  c.box([0, 0.016, 0], [0.012, 0.005, 0.064], '#fff0d1');
  return { packet, change };
}

export function makeRecess(world) {
  const { clock, hand, place, play, calm, stage } = world;
  const { packet, change } = clay(world, 'A bag of gummies', sweets);
  const seller = hand('seller'),
    kid = hand('kid0'),
    next = hand('kid1');
  const arm = place.nodes.seller.userData.rest,
    buyer = place.nodes.kid0.userData.rest;
  const from = new T.Vector3(),
    to = new T.Vector3(),
    paid = new T.Vector3(...local([36.728, 7.137, -107.89]));
  const [x, , z] = local([37.3, 6.026, -106.3]);
  const turn = new T.Matrix4(),
    ground = stage.ground.height;
  let seconds = 0,
    last = -1;
  const gap = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));
  return (dt) => {
    const t = calm
      ? 3
      : clock.cinema === 'short'
        ? 2 * (clock.elapsed - 44.4) + 2
        : clock.cinema === 'full'
          ? clock.elapsed - 166
          : (seconds += dt) % 18;
    const approach = gap(1.6, 4.4, 8.2, 11.5, t);
    const step = Math.sin(approach * 4 * Math.PI),
      moving = Math.sin(approach * Math.PI);
    const reach = gap(3.45, 5.67, 7.1, 8.65, t);
    const angle = -1.034 * reach,
      yaw = 0.761 * approach;
    kid.by.set(-0.88 * approach, 0.063 * moving * Math.abs(step), -0.932 * approach);
    kid.by.y += ground(x + kid.by.x, z + kid.by.z) - 6.026;
    kid.turn.y = yaw;
    kid.turn.z = 0.067 * step * moving;
    seller.turn.x = angle;
    next.by.y = 0.16 * gap(6.7, 7.1, 7.12, 7.46, t) + 0.084 * gap(7.51, 7.83, 7.87, 8.12, t);
    // A separate hand per act means touching the backpack or honking can
    // still make the same puppet wave, as before.
    from.set(-0.108, -0.574, 0.076).applyMatrix4(turn.makeRotationX(angle)).applyMatrix4(arm);
    to.set(-0.113, 0.828, 0.359).applyMatrix4(turn.makeRotationY(yaw)).applyMatrix4(buyer).add(kid.by);
    const passes = smooth(5.83, 6.407, t);
    packet.position.lerpVectors(from, to, passes);
    packet.position.y += -0.092 + 0.144 * passes + 0.062 * Math.sin(passes * Math.PI);
    packet.rotation.set(0.23 - 0.36 * passes, -0.743 + 0.48 * passes, -0.08 + 0.28 * Math.sin(passes * Math.PI));
    packet.scale.setScalar(1 - gap(12.2, 13.2, 14.6, 15.2, t));
    const pays = smooth(4.71, 5.32, t);
    change.position.set(0.136, 0.768, 0.252).applyMatrix4(turn.makeRotationY(yaw)).applyMatrix4(buyer).add(kid.by).lerp(paid, pays);
    change.position.y += 0.126 * Math.sin(pays * Math.PI);
    change.rotation.set(0.35 + Math.PI * 2 * pays, 0.128, 0.01);
    change.scale.setScalar(1 - gap(8, 8.6, 13.8, 14.4, t));
    if (t > last && t - last < 0.31) {
      if (last < 5.42 && t >= 5.42) play('tally', { at: paid, pitch: 1.28, volume: 0.3 });
      if (last < 6.06 && t >= 6.06) play('cloth', { at: packet.position, volume: 0.38 });
    }
    last = t;
  };
}
