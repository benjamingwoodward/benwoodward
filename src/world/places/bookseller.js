// A paperback, an unremarkable card and the pause after the reader goes red.
// No sound from the bank. The two people on the pavement see different things.
import { clay, joint, lit, steel, wood } from './clay.js';
import { books, person, stride } from './neighbors.js';
import { smooth } from './motion.js';

import { distance } from '../route.js';
const s = distance(1224.3),
  side = 4.48,
  ivory = '#fff0d2',
  walnut = wood('#7c4d32');
const graphite = steel('#373546'),
  sizes = [0.218, 0.194, 0.226, 0.212, 0.193, 0.226, 0.221, 0.213, 0.199, 0.217, 0.21];

function stand(b) {
  // The secondhand stall is set up directly outside the bookshop.
  // A recessed plinth carries the left end down the sloping pavement.
  b.box([0, -0.084, 0], [1.358, 0.236, 0.458], wood('#53372a'));
  b.box([0, 0.039, 0.238], [1.382, 0.021, 0.022], steel('#cb9f65'));
  b.box([0, 0.455, 0], [1.412, 0.872, 0.476], walnut, 0.024);
  for (let i = 0; i < 3; i++) {
    const y = 0.083 + i * 0.238;
    b.box([0, y, 0.251], [1.392, 0.028, 0.157], wood('#c6915b'));
    for (let j = 0; j < 11; j++) {
      const h = sizes[(i * 5 + j) % 11],
        x = (j - 5) * 0.118,
        color = ['#46727e', '#d1a751', '#824e52', ivory, '#376950'][((i * 4 + j) * (i + 1)) % 5];
      b.box([x, y + 0.011 + h / 2, 0.269], [0.11, h, 0.098], color);
      b.box([x, y + h - 0.023, 0.319], [0.08, 0.008, 0.005], '#fcdd9f');
    }
  }
  b.box([0, 0.889, 0], [1.484, 0.075, 0.676], wood('#d5a964'), 0.015);
  b.box([0, 0.833, 0.334], [1.459, 0.022, 0.023], steel('#dbad5c'));
  books(b, [-0.508, 0.931, -0.064], 4);
  books(b, [0.48, 0.93, -0.136], 2);
  // On the unsold book, the same sun and path of light as at the ferry.
  const red = '#b5392e', gold = '#ffcb66', angle = -.17;
  const point = (x, z, y) => [-.25 + x * Math.cos(angle) + z * Math.sin(angle), y, .134 + z * Math.cos(angle) - x * Math.sin(angle)];
  const stamp = (x, z, w, h, color = gold, y = .965, depth = .002) =>
    b.box(point(x, z, y), [w, depth, h], color, 0, [0, angle, 0]);
  stamp(0, 0, .173, .234, red, .947, .032);
  stamp(.005, 0, .166, .226, ivory, .947, .023);
  stamp(-.074, 0, .003, .231, '#7d2826');
  stamp(0, -.068, .108, .009, ivory);
  stamp(0, -.052, .068, .004, ivory);
  b.shaft(point(0, .012, .963), point(0, .012, .966), .029, gold, .029, 16);
  stamp(0, .031, .129, .006, ivory, .967);
  stamp(0, .04, .09, .012, red, .967);
  for (let i = 0; i < 5; i++) stamp(i % 2 ? -.004 : .004, .049 + i * .01, .054 - .008 * i, .004);
  stamp(.044, .121, .013, .032, '#1f635d', .947, .003);
  // A shaded light and two circular brass joints on a swivelling arm.
  b.shaft([0.685, 0.85, -0.281], [0.65, 1.513, -0.236], 0.023, graphite);
  b.shaft([0.65, 1.513, -0.236], [0.372, 1.681, -0.177], 0.022, graphite);
  for (const v of [
    [0.65, 1.513, -0.236],
    [0.372, 1.681, -0.177],
  ])
    b.ball(v, 0.038, steel('#d29a47'));
  b.loft(
    [
      [1.509, 0.102],
      [1.54, 0.104],
      [1.621, 0.044],
      [1.646, 0.023],
    ],
    '#bd7438',
    14,
    [0.352, 0, -0.136],
    [0, 0, 0],
  );
  b.shaft([0.352, 1.613, -0.136], [0.372, 1.684, -0.177], 0.019, graphite);
  b.ball([0.352, 1.508, -0.136], [0.068, 0.027, 0.068], lit('#ffc982', 1));
}

function register(root, part) {
  const b = part();
  stand(b);
  b.box([0.086, 0.949, 0.063], [0.208, 0.041, 0.166], graphite, 0.012);
  b.shaft([0.085, 0.96, 0.067], [0.085, 1.103, 0.076], 0.043, steel('#bcc2c8'));
  const reader = joint(root, 0.086, 1.117, 0.065);
  reader.rotation.x = -0.67;
  const casing = part(reader);
  casing.box([0, 0, 0], [0.198, 0.276, 0.062], graphite, 0.021);
  casing.box([0, 0.029, 0.034], [0.166, 0.163, 0.013], '#1c2835', 0.006);
  for (let i = 0; i < 3; i++) casing.box([i * 0.05 - 0.05, -0.095, 0.035], [0.037, 0.018, 0.013], '#b4b3a7', 0.003);
  const waits = joint(reader, 0, 0.028, 0.044),
    reject = joint(reader, 0, 0.028, 0.044);
  for (let i = 0; i < 3; i++) part(waits).ball([0.033 * (i - 1), 0, 0], 0.008, lit('#78d4ea'));
  for (const sign of [-1, 1]) part(reject).shaft([-0.037, 0.037 * sign, 0], [0.037, -0.037 * sign, 0], 0.009, lit('#ff483b', 1));
  const clerk = person(part, root, {
    job: 'clerk',
    expression: 'thoughtful',
    gaze: 0.32,
    at: [-0.225, 0.018, -0.568],
    yaw: 0.29,
    skin: 'brown',
    hair: 'black',
    style: 'curl',
    glasses: true,
    shirt: '#368c87',
    trim: '#f6db9c',
    pants: '#5b4344',
    elbows: [
      [-0.276, 1.049, 0.166],
      [0.243, 1.056, 0.157],
    ],
    hands: [
      [-0.16, 0.944, 0.395],
      [0.184, 0.948, 0.366],
    ],
  });
  const readerAtTill = person(part, root, {
    job: 'reader',
    expression: 'wistful',
    grip: ['bag', 'card'],
    freckles: true,
    gaze: -0.24,
    walking: true,
    at: [0.428, 0.011, 0.873],
    yaw: -2.743,
    hair: 'red',
    style: 'long',
    coat: '#934056',
    shirt: ivory,
    trim: '#b05058',
    elbows: [
      [-0.242, 1.035, 0.052],
      [0.234, 1.147, 0.249],
    ],
    hands: [
      [-0.221, 0.799, 0.168],
      [0.056, 1.293, 0.496],
    ],
  });
  const wallet = joint(readerAtTill.arms[1].hand, 0.014, 0, 0.071),
    card = part(wallet);
  wallet.rotation.set(-0.91, 0.068, 0.044);
  card.box([0, 0, 0], [0.087, 0.006, 0.121], '#356b93', 0.003);
  card.box([0, 0.003, -0.026], [0.085, 0.003, 0.009], ivory);
  card.box([0.017, 0.003, 0.033], [0.021, 0.003, 0.019], steel('#e7bd68'));
  for (let i = -1; i <= 1; i++) card.box([0.017, 0.005, 0.033 + i * 0.005], [0.018, 0.001, 0.0015], '#966941');
  const bag = part(readerAtTill.arms[0].hand);
  bag.box([0, -0.292, 0], [0.188, 0.314, 0.306], '#a67145', 0.009);
  for (const h of [-1, 1])
    bag.wire(
      [
        [0, -0.142, h * 0.094],
        [0, -0.051, h * 0.091],
        [0, 0, 0],
      ],
      0.01,
      '#4c3f46',
    );
  return { waits, reject, clerk, buyer: readerAtTill };
}

export function makeBookseller(world) {
  const { road, clock, stage, solids, place, calm } = world;
  const { x, y, z, yaw } = road.at(s, side);
  // Place the counter before the camera records the bounds of this set.
  const outside = (group, part) => {
    group.position.set(x, Math.max(y, stage.ground.height(x, z)) + 0.038, z);
    group.rotation.y = yaw - Math.PI / 2;
    return register(group, part);
  };
  const { root, clerk, buyer, waits, reject } = clay(world, 'Outside the bookshop', outside, { range: 96, warmth: 0.66 });
  solids.add({
    at: [x, y, z],
    ax: [Math.cos(root.rotation.y), 0, -Math.sin(root.rotation.y)],
    w: 1.53,
    d: 1.63,
    h: 1.48,
    m: 'wood',
    place: place.name,
  });
  let seconds = 0;
  function tick(dt) {
    const story = clock.reading || clock.cinema === 'full';
    const t = calm ? 2 : story ? clock.elapsed - 712.3 : (seconds += dt) % 26;
    const tap = smooth(4, 6, t) * (1 - smooth(9.1, 10.4, t)),
      turn = smooth(9.3, 10.4, t) * (1 - smooth(15, 17, t));
    const away = smooth(10.42, 11.88, t);
    if (!calm) {
      buyer.blink(t);
      clerk.blink(t + 1.73);
    }
    reject.visible = t > 8 && t < 10.75;
    waits.visible = !reject.visible;
    const dots = waits.children[0].geometry;
    dots.setDrawRange(0, dots.index.count * (tap < 0.98 ? 1 : ((Math.floor(t * 4) % 3) + 1) / 3));
    // One person leaves without another attempt. Her bag swings on the
    // opposite stride. Follow the height of the pavement through the bend.
    const step = smooth(11.18, 16.26, t),
      along = 4.72 * step;
    const phase = step * 10 * Math.PI,
      swing = Math.sin(phase);
    const u = 0.428 + along,
      v = 0.873 - 0.234 * tap;
    const c = Math.cos(root.rotation.y),
      sn = Math.sin(root.rotation.y);
    const ground = stage.ground.height(x + u * c + v * sn, z - u * sn + v * c);
    const walking = smooth(0, 0.05, step) * (1 - smooth(0.95, 1, step));
    const rise = stride(buyer, phase, walking);
    buyer.root.position.set(u, Math.max(-0.045, ground - root.position.y) + rise, v);
    buyer.spine.rotation.set(0.034 * walking, 0.091 * swing - 0.14 * turn, 0.025 * swing);
    clerk.spine.rotation.y = 0.162 * away;
    buyer.arms[0].joint.rotation.x = -0.16 * swing;
    buyer.arms[1].joint.rotation.x = 0.63 - 0.44 * tap + 0.33 * away + 0.23 * swing;
    buyer.arms[1].joint.rotation.y = 0.13 * tap;
    buyer.head.rotation.x = 0.535 - 0.43 * turn - 0.28 * away;
    buyer.head.rotation.y = 0.13 - 0.68 * away;
    buyer.root.rotation.y = -2.743 - 1.971 * away;
    const back = smooth(14.5, 16.6, t);
    clerk.head.rotation.x = 0.41 * (1 - turn) + 0.041 * Math.sin(3 * t) + .18 * back;
    clerk.head.rotation.y = 0.074 + 0.149 * turn + 0.628 * away - 1.08 * back;
    clerk.head.rotation.z = 0.074 * turn;
    clerk.arms[0].joint.rotation.x = -0.09 * turn;
    clerk.arms[1].joint.rotation.x = -0.245 * turn;
    clerk.arms[1].joint.rotation.y = -0.23 * turn;
  }
  const at = root.position.clone();
  at.y += 1.08;
  const touch = () => {
    seconds = 4;
    world.play('cloth', { at, volume: 0.4 });
  };
  return { tick, thing: { at, r: 0.96, touch } };
}
