// The little boy on the floor follows the model car. His pencil stops
// moving just as his father lets go of the chassis.
import { Vector3 } from 'three';
import { seat } from './still-cast.js';
import { clay, joint, FIGURE } from './clay.js';
import { portrait } from './portrait.js';
import { smooth } from './motion.js';

const at = new Vector3(...seat);
const skin = '#dc9f7a',
  saffron = '#ffbf32',
  butter = '#ffda68',
  cuff = '#d88626',
  denim = '#35537a',
  ink = '#324056',
  paper = '#fff5d9',
  graphite = '#34415a',
  brick = '#b64c30';

function study(root, part) {
  root.position.copy(at);
  root.rotation.y = 1.395;
  const b = part(root, FIGURE);
  // Seated cross-legged on the slope, one ankle tucked under a knee.
  b.ball([0, 0.165, 0.027], [0.169, 0.115, 0.149], denim);
  for (const s of [-1, 1]) {
    const hip = [s * 0.075, 0.177, 0.043],
      knee = [s * 0.22, 0.21, 0.236],
      ankle = [-s * 0.087, 0.155 - s * 0.035, 0.319];
    b.shaft(hip, knee, 0.093, denim, 0.071);
    b.ball(knee, [0.073, 0.075, 0.078], denim, null, 8);
    b.shaft(knee, ankle, 0.066, denim, 0.049);
    const toe = [-s * 0.16, 0.13 - s * 0.041, 0.322];
    b.shaft(ankle, toe, 0.054, paper, 0.042);
    b.ball(toe, [0.086, 0.039, 0.047], paper, [0, s * 0.36, 0], 8);
    b.ball([toe[0], toe[1] - 0.029, toe[2]], [0.096, 0.02, 0.049], brick, [0, s * 0.36, 0], 8);
    b.shaft([ankle[0] + s * 0.021, ankle[1], 0.316], ankle, 0.057, '#577498', 0.056);
  }
  b.loft(
    [
      [0.16, 0.149, 0.144],
      [0.226, 0.165, 0.152],
      [0.302, 0.153, 0.137],
      [0.41, 0.138, 0.121],
      [0.514, 0.153, 0.123, -0.009],
      [0.57, 0.162, 0.109, -0.014],
      [0.611, 0.103, 0.084, -0.022],
      [0.64, 0.061, 0.058, -0.033],
    ],
    saffron,
    14,
  );
  b.loft(
    [
      [0.19, 0.161, 0.151],
      [0.223, 0.168, 0.155],
    ],
    cuff,
    12,
  );
  b.loft(
    [
      [0.593, 0.078, 0.063, -0.017],
      [0.68, 0.054, 0.052, -0.04],
      [0.719, 0.046, 0.048, -0.045],
    ],
    skin,
    10,
  );
  b.ball([0, 0.544, -0.094], [0.173, 0.1, 0.094], saffron, [-0.61, 0, 0]);
  b.wire(
    [
      [-0.047, 0.591, 0.101],
      [-0.141, 0.61, 0.033],
      [-0.139, 0.626, -0.062],
      [0.002, 0.624, -0.142],
      [0.14, 0.626, -0.062],
      [0.14, 0.61, 0.033],
      [0.047, 0.591, 0.101],
    ],
    0.025,
    butter,
  );
  for (const s of [-1, 1]) {
    b.wire(
      [
        [s * 0.047, 0.594, 0.119],
        [s * 0.055, 0.54, 0.125],
        [s * 0.048, 0.448 + s * 0.02, 0.124],
      ],
      0.0055,
      paper,
      4,
    );
    b.ball([s * 0.048, 0.448 + s * 0.02, 0.124], 0.01, brick, null, 6);
    const elbow = [s * 0.194, 0.372, 0.06];
    b.ball([s * 0.147, 0.523, 0.006], [0.063, 0.071, 0.069], saffron, null, 9);
    b.shaft([s * 0.147, 0.523, 0.006], elbow, 0.066, saffron, 0.056);
    b.ball(elbow, 0.057, cuff, null, 8);
    if (s > 0) {
      b.shaft(elbow, [0.177, 0.406, 0.233], 0.06, saffron, 0.054);
      b.shaft([0.177, 0.406, 0.224], [0.172, 0.41, 0.247], 0.054, cuff, 0.053);
      b.ball([0.154, 0.413, 0.272], [0.036, 0.033, 0.052], skin, null, 8);
      b.ball([0.135, 0.428, 0.273], [0.017, 0.022, 0.03], skin, null, 6);
    }
  }
  const pad = joint(root, 0, 0.357, 0.304, 0.025),
    page = part(pad);
  pad.rotation.x = 0.424;
  page.box([0, 0, 0], [0.363, 0.021, 0.243], brick, 0.006);
  page.box([0, 0.013, 0], [0.344, 0.008, 0.224], paper);
  for (let i = -4; i < 5; i++) page.box([0.033 * i, 0.017, 0], [0.001, 0.002, 0.216], '#b1c8cb');
  for (let i = -3; i < 4; i++) page.box([0, 0.017, 0.033 * i], [0.34, 0.002, 0.001], '#b1c8cb');
  for (const s of [-1, 1]) {
    page.box([0, 0.018, s * 0.045], [0.152, 0.002, 0.003], ink);
    page.box([s * 0.076, 0.018, 0], [0.003, 0.002, 0.09], ink);
    for (const j of [-1, 1]) page.box([s * 0.05, 0.019, j * 0.052], [0.037, 0.002, 0.012], ink);
  }
  const arm = joint(root, -0.194, 0.372, 0.06),
    a = part(arm, FIGURE);
  a.shaft([0, 0, 0], [0.063, 0.037, 0.157], 0.058, saffron, 0.051);
  a.shaft([0.063, 0.037, 0.157], [0.074, 0.039, 0.174], 0.052, cuff, 0.052);
  a.ball([0.103, 0.044, 0.19], [0.043, 0.037, 0.033], skin, null, 8);
  a.ball([0.126, 0.058, 0.171], [0.024, 0.016, 0.017], skin, null, 6);
  a.shaft([0.14, 0.028, 0.206], [0.021, 0.174, 0.135], 0.009, brick);
  a.shaft([0.14, 0.028, 0.206], [0.153, 0.014, 0.214], 0.009, graphite, 0.002);
  a.shaft([0.021, 0.174, 0.135], [0.027, 0.167, 0.139], 0.01, paper);
  const head = joint(root, 0, 0.643, 0.061);
  head.scale.set(1.04, 1.07, 1.05);
  const blink = portrait(part(head, FIGURE), {
    role: 'sketch',
    skin,
    hair: '#713923',
    style: 'side',
    child: true,
    freckles: true,
    expression: 'delighted',
  });
  return { head, blink, arm };
}

export function makeSketchbook(world) {
  const { root, head, arm, blink } = clay(world, 'The first diagram', study, { warmth: 0.33 });
  root.visible = false;
  let passed = 0;
  return (dt) => {
    root.visible = world.stage.camera.position.distanceTo(at) < (root.visible ? 26 : 22);
    if (!root.visible || world.calm) return;
    const t =
      world.clock.cinema === 'full' || world.clock.reading
        ? world.clock.elapsed - (world.clock.elapsed >= 104 ? 112 : 82)
        : (passed += dt) % 12;
    const wait = smooth(0.6, 1.7, t) * (1 - smooth(7.3, 8.9, t));
    const catchEye = smooth(4, 5.4, t) * (1 - smooth(6.2, 7.3, t));
    const track = smooth(1.64, 4.23, t) * (1 - smooth(8, 9, t));
    blink(t + 1.91);
    head.rotation.set(
      0.5 - 0.31 * wait - 0.4 * catchEye + 0.032 * Math.sin(3 * t),
      -0.12 + 0.45 * wait - 0.18 * track + 0.14 * catchEye,
      0.067 * Math.sin(1.71 * t),
    );
    arm.rotation.set(-0.19 * wait + 0.056 * Math.sin(7 * t) * (1 - wait), 0.09 * Math.cos(6 * t) * (1 - wait), 0.044 * Math.sin(4.1 * t));
  };
}
