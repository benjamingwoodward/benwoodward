// The boy in the first street. In between jumps he studies the puddle,
// bends his knees, and at the top of each jump he reaches for the rain.
import { clay, FIGURE, joint } from './clay.js';
import { portrait } from './portrait.js';
import { closeup } from './closeup.js';

const skin = '#daa07b',
  oilskin = '#e99c20',
  yellow = '#eda82c',
  ochre = '#ac561a',
  light = '#ffcf66',
  cherry = '#c93829',
  red = '#a52e2c',
  navy = '#273e60',
  wool = '#fff4d6',
  brass = '#874326';

function child(root, part) {
  // A second, quieter beat after the leap. Two broken-looking rims
  // widen into the ripples already painted into the shallow puddle.
  const ring = joint(root),
    water = part(ring);
  water.hoop([0, 0, 0], 0.42, 0.006, '#d2edf0', [Math.PI / 2, 0, 0], 26);
  water.hoop([0.032, 0, -0.018], 0.3, 0.005, '#99cee7', [Math.PI / 2, 0, 0], 20);
  ring.visible = false;
  const sew = (at) => part(at, FIGURE);
  const body = joint(root, 0, 0, 0, -0.78),
    b = sew(body);
  b.loft(
    [
      [-0.094, 0.165, 0.156, 0.008],
      [-0.065, 0.17, 0.155, 0.008],
      [0.019, 0.149, 0.126, 0.008],
      [0.18, 0.125, 0.1],
      [0.27, 0.139, 0.104],
      [0.315, 0.113, 0.09],
      [0.34, 0.062, 0.051],
    ],
    oilskin,
    28,
  );
  b.loft(
    [
      [-0.095, 0.165, 0.156, 0.008],
      [-0.086, 0.167, 0.157, 0.008],
    ],
    ochre,
    28,
  );
  b.wire(
    [
      [0, -0.088, 0.148],
      [0, 0.007, 0.121],
      [0, 0.19, 0.1],
      [0, 0.29, 0.101],
    ],
    0.006,
    ochre,
    4,
  );
  // The hood folds around the collar. A soft seam follows each fold
  // across the shoulder, then disappears beneath the striped lining.
  for (const s of [-1, 1]) {
    b.wire([[s*.032,.282,.102],[s*.076,.302,.092],[s*.115,.34,.031],
      [s*.108,.363,-.059],[s*.065,.324,-.131]], .022, yellow, 10);
    b.wire([[s*.031,.286,.12],[s*.081,.307,.111],[s*.129,.35,.031],
      [s*.119,.373,-.059]], .005, light, 7);
    b.wire([[s*.046,.293,.106],[s*.065,.259,.101],[s*.061,.216,.099]], .0027, wool);
    b.ball([s*.061,.216,.099],[.005,.009,.005],brass);
  }
  // Wood toggles with loops of cotton cord.
  for (const [y, z] of [
    [0.222, 0.101],
    [0.141, 0.104],
    [0.06, 0.114],
  ]) {
    b.shaft([-0.038, y, z], [0.03, y, z], 0.009, brass, 0.008);
    b.shaft([-0.012, y, z], [0.003, y, z], 0.0105, wool);
    b.ball([0.038, y, z], 0.011, ochre, null, 6);
  }
  b.loft(
    [
      [0.295, 0.108, 0.092],
      [0.326, 0.109, 0.103],
      [0.35, 0.077, 0.072],
      [0.38, 0.055, 0.054],
    ],
    navy,
  );
  b.loft(
    [
      [0.317, 0.11, 0.102],
      [0.327, 0.112, 0.106],
    ],
    wool,
  );
  // The sailor patch from the raincoat study. Its raised stitching
  // follows the left breast, just clear of the line of toggles.
  const patch = joint(body, -.082, .224, .079, -.56);
  const badge = sew(patch);
  badge.ball([0, 0, 0], [.034, .035, .007], navy, null, 16);
  badge.hoop([0, 0, .003], .032, .0015, wool, null, 22);
  for (const s of [-1, 1]) {
    const h = s > 0 ? .019 : .024;
    badge.loft([[0, .01, .001, -.0075, s*.012], [h, .0007, .001, -.0075, s*.002]], s > 0 ? light : wool, 8);
  }
  badge.loft([[-.013, .014, .002, -.007], [-.003, .023, .002, -.007]], cherry, 10);
  badge.wire([[-.017,-.017,.007],[-.008,-.016,.007],[.004,-.019,.007],[.016,-.017,.007]], .0014, wool, 5);
  const head = joint(body, 0, 0.35, 0.011);
  head.scale.set(1.09, 1.08, 1.12);
  const f = sew(head);
  // Pulled down at the back, so the stripy lining peeks over his shoulder.
  b.ball([0, 0.285, -0.089], [0.165, 0.1, 0.104], ochre, [-0.5, 0, 0]);
  b.ball([0, 0.277, -0.094], [0.162, 0.094, 0.102], yellow, [-0.5, 0, 0]);
  b.wire(
    [
      [-0.08, 0.32, 0.065],
      [-0.151, 0.322, -0.046],
      [-0.093, 0.332, -0.156],
      [0, 0.33, -0.175],
      [0.093, 0.332, -0.156],
      [0.151, 0.322, -0.046],
      [0.08, 0.32, 0.065],
    ],
    0.017,
    light,
  );
  const blink = portrait(f, { role: 'harbor', skin, hair: '#833d24', style: 'curl', child: true, freckles: true, expression: 'delighted' });
  const limbs = [1, -1].map((s) => {
    b.ball([s * 0.098, 0.02, 0.088], [0.044, 0.055, 0.009], ochre, [0.11, 0.58 * s, 0], 7);
    b.ball([s * 0.098, 0.024, 0.094], [0.042, 0.053, 0.009], yellow, [0.11, 0.58 * s, 0], 7);
    b.box([s * 0.098, 0.052, 0.101], [0.088, 0.02, 0.011], light, 0, [0, 0.58 * s, 0.21 * s]);
    const arm = joint(body, s * 0.13, 0.258),
      a = sew(arm);
    a.loft(
      [
        [-0.255, 0.053, 0.054, -0.04],
        [-0.221, 0.055, 0.056, -0.03],
        [-0.155, 0.051, 0.052, -0.004],
        [-0.138, 0.054, 0.054],
        [-0.094, 0.05, 0.05, 0.007],
        [-0.028, 0.057, 0.057],
        [0.017, 0.052],
        [0.04, 0.032],
        [0.046, 0.006],
      ],
      yellow,
      17,
    );
    a.loft(
      [
        [-0.256, 0.055, 0.055, -0.041],
        [-0.244, 0.056, 0.057, -0.037],
      ],
      ochre,
      17,
    );
    a.loft(
      [
        [-0.222, 0.057, 0.058, -0.031],
        [-0.205, 0.057, 0.058, -0.026],
      ],
      light,
      17,
    );
    a.ball([0, -0.267, 0.046], [0.036, 0.032, 0.039], navy, null, 7);
    a.ball([0, -0.301, 0.059], [0.03, 0.044, 0.037], skin, [-0.36, 0, 0], 8);
    a.ball([-s * 0.008, -0.292, 0.098], [0.013, 0.022, 0.014], skin, [-0.82, 0, 0], 6);
    for (let i = 0; i < 3; i++) a.ball([0, -0.333, 0.049 + i * 0.019], [0.018, 0.024 - 0.002 * i, 0.012], skin, [-0.15 * i, 0, 0], 5);
    const leg = joint(body, 0.068 * s, 0, 0, 0.125 * s),
      l = sew(leg);
    l.loft(
      [
        [-0.167, 0.046],
        [-0.145, 0.053],
        [-0.122, 0.05],
        [-0.076, 0.055],
        [-0.024, 0.061],
        [0.024, 0.061],
      ],
      navy,
      17,
    );
    const boot = joint(leg, 0, -0.163),
      w = sew(boot);
    w.ball([0, 0, 0], 0.048, navy, null, 8);
    w.loft(
      [
        [-0.23, 0.055, 0.105, -0.044],
        [-0.216, 0.057, 0.109, -0.044],
        [-0.207, 0.054, 0.111, -0.044],
      ],
      red,
    );
    w.loft(
      [
        [-0.212, 0.055, 0.11, -0.044],
        [-0.19, 0.059, 0.113, -0.044],
        [-0.168, 0.055, 0.104, -0.04],
        [-0.145, 0.05, 0.063, -0.012],
        [-0.128, 0.05, 0.055],
        [-0.053, 0.061, 0.062],
        [-0.043, 0.062, 0.065],
      ],
      cherry,
    );
    w.loft(
      [
        [-0.066, 0.062, 0.064],
        [-0.056, 0.065, 0.067],
        [-0.042, 0.064, 0.066],
      ],
      red,
      17,
    );
    w.loft(
      [
        [-0.05, 0.059, 0.061],
        [-0.028, 0.052, 0.052],
      ],
      wool,
      17,
    );
    w.shaft([s * 0.041, -0.141, 0.032], [s * 0.049, -0.088, 0.032], 0.0045, '#ff9167');
    w.box([0, -0.044, -0.063], [0.024, 0.056, 0.012], cherry, 0, [0.2, 0, 0]);
    return { s, arm, leg, boot };
  });
  return { head, body, limbs, blink, ring };
}

export function makeChild(world) {
  const node = world.place.nodes.ldn_boy;
  if (!node) return;
  const { root, body, head, limbs, blink, ring } = clay(world, 'Red wellies', child, { warmth: 0.49 });
  const show = closeup(world, root, [node], 19);
  let age = 0,
    old = 0,
    landed = 1,
    crouch = 0;
  return (dt) => {
    if (!show(node, 0, 0.09)) return;
    const t = world.calm ? 0 : world.clock.cinema ? world.clock.elapsed : (age += dt);
    const h = Math.max(0, Math.min(1, (node.matrix.elements[13] - node.userData.rest.elements[13]) / 0.37));
    if (old > 0.001 && h <= 0.001 && !world.calm) {
      crouch = 1;
      landed = 0;
      const [x, y, z] = node.matrixWorld.elements.slice(12, 15);
      world.look.burst?.('water', 13, { x, y: y + 0.06, z }, { wide: 0.4, out: 1.2, up: 1.25 });
    }
    old = h;
    landed += dt;
    ring.visible = landed < 0.71;
    if (ring.visible) {
      const u = landed / 0.71;
      const swell = 0.31 + 1.45 * u;
      ring.position.y = -0.012 - 0.37 * h - 0.008 * u * u;
      ring.scale.set(swell, 1 - u, swell * 0.745);
    }
    crouch *= Math.exp(-8 * dt);
    const hop = Math.sqrt(h),
      rock = 0.5 * Math.sin(t * 3.3),
      bend = 0.034 + 0.397 * crouch;
    // The boot tips catch the pavement before his knees straighten.
    const plant = 0.393 * Math.cos(bend) + 0.093 * Math.sin(bend);
    body.position.y = plant;
    body.rotation.x = 0.082 + 0.209 * crouch - 0.15 * hop;
    body.rotation.y = -0.78 + 0.066 * rock;
    body.rotation.z = 0.038 * rock * (1 - hop);
    head.rotation.set(0.134 - 0.337 * hop + 0.23 * rock + 0.175 * crouch, -0.18 + 0.22 * rock, -0.04 - 0.055 * rock);
    if (!world.calm) blink(t);
    for (const { s, arm, leg, boot } of limbs) {
      arm.rotation.x = -0.175 - 0.374 * hop + 0.13 * rock * s;
      arm.rotation.y = s * (0.156 + 0.342 * hop);
      arm.rotation.z = s * (0.28 + (1.65 + 0.21 * s) * hop + 0.3 * crouch + 0.1 * rock * s);
      leg.rotation.x = -bend - hop * (0.235 + 0.29 * s) - body.rotation.x;
      leg.rotation.z = s * (0.055 + 0.11 * hop) - body.rotation.z;
      boot.rotation.x = 2 * bend + hop * (0.76 - 0.14 * s);
    }
  };
}
