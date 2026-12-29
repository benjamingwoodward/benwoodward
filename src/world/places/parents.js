import { location } from '../route.js';
const local = p => location(174, p);
// A first test drive in the shadow of the big drawing. The original boy and
// his clipboard stay exactly where they were, at the end of the plank track.
import { clay, joint, lit, steel, wood } from './clay.js';
import { books, person } from './neighbors.js';
import { smooth } from './motion.js';

const at = local([-21.472, 5.481, -110.064]),
  slate = '#344758',
  amber = '#f3b53c',
  paper = '#fff7db';
const oak = wood('#c38754'),
  walnut = wood('#8a5337'),
  steelBlue = steel('#557286');

function stool(b, x, z, h) {
  b.shaft([x, h - 0.066, z], [x, h, z], 0.251, oak, 0.247, 12);
  for (let i = 0; i < 3; i++) {
    const t = (i * 2 * Math.PI) / 3,
      dx = Math.cos(t),
      dz = Math.sin(t);
    b.shaft([x + 0.221 * dx, -0.25, z + 0.221 * dz], [x + 0.136 * dx, h - 0.048, z + 0.136 * dz], 0.023, walnut);
  }
}

function table(b) {
  for (let i = 0; i < 8; i++) b.box([0, 0.513, (i - 3.5) * 0.085], [1.344, 0.042, 0.082], i % 3 ? oak : wood('#d7a86c'));
  for (const s of [-1, 1]) {
    b.box([s * 0.537, 0.455, 0], [0.048, 0.079, 0.561], walnut);
    for (const t of [-1, 1]) {
      b.shaft([s * 0.575, -0.281, t * 0.29], [s * 0.5, 0.481, t * 0.177], 0.028, steelBlue);
      b.shaft([s * 0.524, 0.223, t * 0.232], [s * 0.343, 0.495, t * 0.233], 0.011, steelBlue);
    }
  }
  // Graph paper and an early diagram of the same chassis. Pencil shavings,
  // crocodile leads, a measuring rule and a box of assorted spare wheels.
  b.box([-0.301, 0.54, 0.056], [0.5, 0.009, 0.456], paper);
  for (let i = 0; i < 13; i++) b.box([-0.528 + i * 0.038, 0.546, 0.056], [0.0012, 0.002, 0.457], '#91b7cd');
  for (let i = 0; i < 11; i++) b.box([-0.3, 0.546, -0.134 + i * 0.038], [0.5, 0.002, 0.0012], '#91b7cd');
  for (const i of [-1, 1]) {
    b.box([-0.3, 0.548, 0.062 + i * 0.083], [0.256, 0.003, 0.004], slate);
    b.box([-0.3 + i * 0.128, 0.548, 0.062], [0.004, 0.003, 0.166], slate);
    for (const s of [-1, 1]) b.box([-0.3 + s * 0.087, 0.548, 0.062 + i * 0.099], [0.059, 0.003, 0.02], slate);
  }
  // The motor, battery and the two leads. On the drawing they stop just
  // short of one another. On the working car beside it they meet.
  for (const i of [-1, 1]) {
    b.box([-0.317, .549, .062 + i * .032], [.095, .002, .003], slate);
    b.box([-.317 + i * .0475, .549, .062], [.003, .002, .064], slate);
    b.box([-.236, .549, .062 + i * .027], [.063, .002, .003], slate);
    const ink = i > 0 ? slate : '#b04639';
    b.wire([[-.236,.55,.062 + i * .027],[-.237,.55,.062 + i * .051],[-.277,.55,.062 + i * .051]], .002, ink);
    b.wire([[-.317,.55,.062 + i * .032],[-.317,.55,.062 + i * .051],[-.3,.55,.062 + i * .051]], .002, ink);
  }
  b.box([-.292,.551,.062], [.017,.002,.003], '#b04639');
  b.box([-.292,.551,.062], [.003,.002,.017], '#b04639');
  b.box([-.342,.551,.062], [.017,.002,.003], slate);
  b.shaft([-0.469, 0.557, 0.246], [-0.277, 0.557, 0.206], 0.009, amber);
  b.shaft([-0.277, 0.557, 0.206], [-0.24, 0.547, 0.198], 0.009, slate, 0.002);
  b.box([-0.022, 0.554, 0.233], [0.392, 0.012, 0.042], wood('#ecd0a1'), 0.002);
  for (let i = 0; i < 16; i++) b.box([-0.183 + i * 0.023, 0.562, 0.226], [0.0015, 0.002, i % 5 ? 0.009 : 0.022], slate);
  b.box([0.357, 0.551, -0.214], [0.466, 0.022, 0.174], slate);
  b.box([0.357, 0.559, -0.214], [0.457, 0.019, 0.161], steelBlue);
  for (let i = 0; i < 3; i++) {
    const x = 0.188 + i * 0.099;
    b.hoop([x, 0.581, -0.217], 0.031, 0.011, '#282634', [Math.PI / 2, 0, 0], 12);
    b.shaft([x, 0.57, -0.217], [x, 0.589, -0.217], 0.018, steel('#b6bec0'));
  }
  for (const s of [-1, 1]) {
    b.wire(
      [
        [0.167, 0.548, 0.137],
        [0.247, 0.59, 0.031],
        [0.404, 0.567, -0.035],
        [0.468, 0.609, -0.149 + s * 0.051],
      ],
      0.006,
      s > 0 ? '#ba4132' : slate,
    );
    b.box([0.471, 0.614, -0.156 + s * 0.047], [0.074, 0.018, 0.026], steelBlue);
  }
  books(b, [-0.404, 0.54, -0.234], 2);
}

function prototype(base, part) {
  const truck = joint(base, 0.177, 0.66, 0.028),
    b = part(truck);
  // A modest little car. Four wheels on shared axles, the wire connecting
  // motor to battery and a cutout for a steering column. It can roll.
  const wheels = [];
  for (const s of [-1, 1]) {
    b.shaft([s * 0.152, 0, -0.145], [s * 0.152, 0, 0.145], 0.014, steelBlue);
    for (const side of [-1, 1]) {
      const wheel = joint(truck, 0.152 * s, 0, 0.142 * side),
        tire = part(wheel);
      tire.hoop([0, 0, 0], 0.066, 0.019, '#292d35', null, 16);
      tire.shaft([0, 0, -0.015], [0, 0, 0.015], 0.053, steel('#bfc5cd'), 0.053, 12);
      tire.shaft([0, 0, 0.014 * side], [0, 0, 0.028 * side], 0.025, '#c84d3c');
      for (let i = 0; i < 4; i++)
        tire.box(
          [0.037 * Math.sin((i * Math.PI) / 2), 0.037 * Math.cos((i * Math.PI) / 2), side * 0.018],
          [0.009, 0.009, 0.008],
          slate,
        );
      wheels.push(wheel);
    }
  }
  b.box([0, 0.015, 0], [0.465, 0.043, 0.224], walnut, 0.009);
  b.box([-0.11, 0.067, 0], [0.21, 0.072, 0.19], amber, 0.014);
  b.box([0.073, 0.065, 0], [0.132, 0.058, 0.154], slate, 0.007);
  b.shaft([0.17, 0.076, -0.075], [0.17, 0.076, 0.096], 0.042, steelBlue);
  for (const s of [-1, 1]) {
    b.ball([-0.229, 0.061, 0.068 * s], 0.025, lit('#ffefaa'));
    b.wire(
      [
        [0.164, 0.11, 0.051 * s],
        [0.123, 0.169, 0.054 * s],
        [0.086, 0.094, 0.039 * s],
      ],
      0.006,
      s > 0 ? slate : '#c43d32',
    );
  }
  b.shaft([-0.049, 0.067, 0], [-0.021, 0.151, 0], 0.006, steelBlue);
  b.hoop([-0.021, 0.152, 0], 0.043, 0.006, '#303035', [Math.PI * 0.372, 0, 0], 13);
  return { truck, wheels };
}

function study(root, part) {
  root.position.set(...at);
  const b = part();
  table(b);
  stool(b, 0.915, -0.148, 0.559);
  stool(b, -0.423, -0.805, 0.709);
  const father = person(part, root, {
    job: 'father',
    resting: [1],
    expression: 'smile',
    grip: ['push'],
    gaze: -0.34,
    at: [0.915, 0.098, -0.148],
    yaw: -1.094,
    seated: true,
    hair: 'brown',
    style: 'side',
    glasses: true,
    shirt: '#566f8d',
    trim: '#ccddda',
    pants: '#8a6044',
    hands: [
      [-0.13, 0.702, 0.602],
      [0.207, 0.575, 0.337],
    ],
    elbows: [
      [-0.252, 0.771, 0.314],
      [0.261, 0.734, 0.171],
    ],
  });
  const mother = person(part, root, {
    job: 'mother',
    resting: [0, 1],
    expression: 'delighted',
    gaze: 0.34,
    at: [-0.423, 0.244, -0.805],
    yaw: 0.178,
    seated: true,
    style: 'bun',
    hair: 'brown',
    shirt: '#3e8178',
    trim: '#ebca91',
    pants: '#454863',
    hands: [
      [-0.206, 0.648, 0.376],
      [0.204, 0.694, 0.31],
    ],
    elbows: [
      [-0.229, 0.743, 0.211],
      [0.224, 0.787, 0.11],
    ],
  });
  const notes = part(mother.root);
  notes.box([0, 0.659, 0.343], [0.392, 0.027, 0.291], '#bf5941', 0.01, [0.13, 0, 0]);
  notes.box([0, 0.67, 0.343], [0.374, 0.026, 0.285], paper, 0, [0.13, 0, 0]);
  notes.shaft([-0.11, 0.714, 0.267], [0.153, 0.679, 0.41], 0.008, amber);
  // A green tackle box with a lift-out tray and a few loose tools.
  const box = joint(root, 0.719, -0.052, 0.532, -0.466),
    tools = part(box);
  tools.box([0, 0.124, 0], [0.493, 0.22, 0.246], '#376961', 0.026);
  tools.box([0, 0.239, 0], [0.451, 0.019, 0.212], slate);
  tools.box([0, 0.351, -0.145], [0.494, 0.231, 0.044], '#51897c', 0.014, [-0.26, 0, 0]);
  tools.box([0, 0.196, 0.132], [0.072, 0.07, 0.012], steelBlue);
  tools.shaft([-0.119, 0.249, 0.012], [0.183, 0.267, 0.073], 0.012, steelBlue);
  tools.shaft([-0.117, 0.249, 0.012], [-0.023, 0.256, 0.031], 0.026, '#be4635');
  return { father, mother, ...prototype(root, part) };
}

export function makeParents(world) {
  const { root, father, mother, truck, wheels } = clay(world, 'The first test drive', study, { range: 108, warmth: 0.39 });
  world.solids.add({
    at,
    w: 2.5,
    d: 1.38,
    h: 1.35,
    m: 'wood',
    place: world.place.name,
  });
  let passed = 0;
  function tick(dt) {
    if (world.calm) return;
    const t =
      world.clock.cinema === 'full' || world.clock.reading ? world.clock.elapsed - (world.clock.elapsed >= 104 ? 112 : 82) : (passed += dt) % 12;
    const goes = smooth(1.64, 4.23, t) * (1 - smooth(9, 11, t)),
      push = smooth(0.44, 1.81, t) * (1 - smooth(2, 3.5, t));
    truck.position.set(0.181 - 0.38 * goes, 0.626, 0.023 + 0.041 * goes);
    for (const wheel of wheels) wheel.rotation.z = 4.47 * goes;
    const glance = smooth(4.5, 5.76, t) * (1 - smooth(7.2, 8.16, t));
    father.blink(t);
    mother.blink(t + 0.78);
    father.spine.rotation.set(0.085 * push - 0.022 * glance, -0.124 * glance, 0.034 * push);
    mother.spine.rotation.set(0.032 * push, 0.066 * glance, -0.041 * glance);
    father.arms[0].joint.rotation.x = 0.036 * push;
    father.arms[0].joint.rotation.y = 0.036 * push;
    father.arms[0].joint.rotation.z = -0.039 * goes;
    father.head.rotation.set(0.56 - 0.345 * goes - 0.21 * glance, -0.26 - 0.07 * push - 0.46 * glance, 0.045 * Math.sin(t * 2.03));
    mother.head.rotation.set(0.402 - 0.197 * glance + 0.054 * Math.sin(t * 1.92), 0.332 - 0.34 * goes + 0.63 * glance, -0.068 - 0.089 * glance);
  }
  const here = root.position.clone();
  here.y += 0.71;
  const touch = () => {
    passed = 0.75;
    world.play('whirr', { at: here, pitch: 1.41, volume: 0.32 });
  };
  return { tick, thing: { at: here, r: 0.95, touch } };
}
