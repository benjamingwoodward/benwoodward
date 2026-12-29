// The classroom and the copy room are still lit, one with evening students
// and one with an abandoned job working its way through the machine.
import { PI, pair, block, lit, metal } from './kit.js';
import { paper, wood, pine, black, red, green, gold, brass, iron, chair, bookPile, bench, lamp, rack } from './goods.js';
import { address, roof, door, arch } from './houses.js';
import { person } from './people.js';
import { lane, tree, fence, bed } from './lane.js';

const brick = 0x984636,
  stone = 0xe8cb9d,
  slate = 0x42505c;

function lecture(k, x, late) {
  const { box, pole, beam, ball, shade, grade } = k;
  shade(0.51, late ? 0.78 : 1.16, () => {
    // Two chalkboards. In one room a lesson in interest, in the other an
    // unexpected inflection in the line and two points to compare.
    box(x, 1.537, -3.574, 4.184, 1.602, 0.124, pine);
    box(x, 1.537, -3.483, 4.077, 1.507, 0.087, 0x28504a);
    box(x, 0.788, -3.362, 4.181, 0.067, 0.204, pine);
    const chartX = x - 0.541,
      baseline = 1.072;
    box(chartX + 0.84, baseline, -3.43, 2.066, 0.021, 0.021, paper);
    box(chartX + 0.031, baseline + 0.361, -3.43, 0.022, 1.065, 0.026, paper);
    let prev;
    for (let i = 0; i < 12; i++) {
      const u = i / 11,
        y = late ? 0.39 + 0.255 * Math.sin(u * 5.83 + 0.51) + 0.215 * u : 0.111 + 0.731 * u * u;
      const p = [chartX + u * 1.618, baseline + y, -3.421];
      if (prev) beam(prev, p, 0.022, late ? gold : paper);
      if (i === 4 || i === 10) ball(...p, 0.036, 0.036, 0.016, late ? paper : gold);
      prev = p;
    }
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++)
        box(x - 1.61 + 0.197 * i, 1.91 - j * 0.156, -3.433, 0.05 + 0.12 * k.random(), 0.018, 0.014, paper, 0, 0, 0.15 * k.random());
    for (const a of pair) {
      const u = x + 0.922 * a;
      box(u, 0.762, -1.092, 1.388, 0.082, 0.662, pine);
      for (const s of pair) box(u + 0.565 * s, 0.391, -1.091, 0.068, 0.783, 0.533, iron);
      chair(k, u, 0.044, -0.538, PI, slate);
      bookPile(k, u + 0.368, 0.809, -1.162, a === 1 ? 3 : 2);
      box(u - 0.139, 0.81, -1.016, 0.213, 0.016, 0.296, paper, 0, 0.171);
      box(u - 0.05, 0.824, -1.016, 0.019, 0.02, 0.193, red, 0, 0.267);
    }
    lamp(k, x - 1.641, 2.086, -2.111);
    box(x, 2.854, -1.781, 1.999, 0.111, 0.497, lit(0xffd582, 0.69));
    person(k, x + (late ? 0.931 : -0.917), 0.016, -0.606, PI - 0.173, {
      seated: true,
      skin: late ? 2 : 0,
      shirt: late ? green : red,
      gesture: (t) => 0.58 + 0.184 * Math.sin(t.time * 1.34),
      nod: (t) => 0.189 * Math.cos(0.933 * t.time),
    });
    if (!late)
      person(k, x - 1.027, 0.032, -2.842, 0.645, {
        coat: slate,
        shirt: paper,
        skin: 1,
        gesture: (t) => 1.13 + 0.427 * Math.sin(t.time * 1.81),
        nod: (t) => 0.54 * Math.sin(t.time * 0.641),
      });
  });
  for (const s of pair) box(x + 1.915 * s, 1.519, 0.012, 0.633, 3.193, 0.421, brick);
  box(x, 0.274, -0.144, 3.34, 0.521, 0.329, brick);
  box(x, 2.889, -0.039, 3.333, 0.507, 0.329, stone);
  for (let j = 0; j <= 4; j++) box(x + (j - 2) * 0.798, 1.57, 0.034, 0.069, 2.17, 0.086, slate);
  for (const y of [0.524, 2.052, 2.63]) box(x, y, 0.043, 3.23, 0.066, 0.093, slate);
  box(x, 0.528, 0.075, 3.45, 0.125, 0.38, stone);
  for (let j = 0; j < 3; j++) {
    const u = x + (j - 1) * 1.27;
    box(u, 4.17, 0.023, 0.98, 1.709, 0.161, stone);
    box(u, 4.17, 0.117, 0.832, 1.522, 0.053, metal(late ? 0x525f73 : 0x445870));
    box(u, 4.17, 0.157, 0.033, 1.547, 0.043, stone);
    for (const s of pair) box(u, 4.17 + 0.292 * s, 0.849 - 0.69, 0.855, 0.032, 0.038, stone);
  }
}

function quad(k) {
  const { box, solid, pole, ball, grade, shade } = k;
  solid(0, -0.528, -1.888, 12.15, 3.91, 6.33, 'stone');
  grade(2, () => {
    box(0, -0.392, -0.26, 12.353, 0.853, 7.256, 0xb49678);
    box(0, 2.745, -3.764, 12.124, 5.52, 0.282, brick);
    box(0, 4.278, -1.889, 12.122, 2.358, 3.741, brick);
    box(0, 1.564, -1.749, 3.231, 3.182, 3.498, brick);
    for (const s of pair) box(5.971 * s, 1.547, -1.918, 0.217, 3.117, 3.813, brick);
  });
  for (const s of pair) lecture(k, 3.776 * s, s === 1);
  box(0, 3.082, 0.134, 12.253, 0.176, 0.317, stone);
  box(0, 5.499, 0.037, 12.291, 0.264, 0.536, stone);
  roof(k, 12.271, 3.876, 5.611, brick, 'brick');
  door(k, 0, 0.096, green, 1.498, 0, true);
  arch(k, 0, 1.77, 0.244, 0.914, 0.162, stone);
  box(0, 4.311, 0.11, 1.966, 2.262, 0.362, stone);
  box(0, 4.337, 0.307, 1.675, 2.019, 0.059, slate);
  pole(0, 4.449, 0.395, 0.719, 0.088, brass, PI / 2);
  pole(0, 4.449, 0.447, 0.59, 0.054, green, PI / 2);
  for (const s of pair) {
    box(0.182 * s, 4.411, 0.496, 0.345, 0.492, 0.062, paper, 0, 0, -s * 0.22);
    for (let j = 0; j < 4; j++) box(0.191 * s, 4.336 + 0.065 * j, 0.537, 0.193, 0.018, 0.037, pine, 0, 0, -s * 0.22);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 2.959;
    pole(x, 1.671, 1.54, 0.141, 3.361, stone);
    for (const y of [0.123, 2.874]) box(x, y, 1.54, 0.482, 0.285, 0.505, stone);
    if (i < 4) arch(k, x + 1.48, 1.793, 1.54, 1.285, 0.193, stone, 0.391);
  }
  box(0, 3.224, 0.955, 12.337, 0.166, 1.953, slate);
  box(0, 3.204, 1.868, 12.422, 0.192, 0.147, stone);
  for (const s of pair) {
    bench(k, 3.852 * s, 0.058, 2.346, 0, wood);
    bed(k, 1.487 * s, 0, 2.704, 1.282, red);
  }
  person(k, 0.404, 0.044, 2.283, 0.748, {
    skin: 3,
    coat: slate,
    shirt: paper,
    bag: true,
    gesture: (t) => 0.656 + 0.104 * Math.cos(t.time * 1.73),
    nod: (t) => 0.261 * Math.sin(t.time * 0.41),
    carry: (k, a) => k.box(0, -0.421, 0.236, 0.239, 0.328, 0.075, red, -0.478),
  });
}

function copier(k) {
  const { box, hinge } = k;
  box(0, 0.456, 0, 0.851, 0.911, 0.653, 0x9caeae);
  box(0, 0.682, 0.322, 0.677, 0.257, 0.047, black);
  for (let i = 0; i < 3; i++) {
    box(0, 0.119 + 0.161 * i, 0.354, 0.735, 0.145, 0.043, paper);
    box(0, 0.119 + 0.161 * i, 0.381, 0.205, 0.036, 0.047, iron);
  }
  box(0, 0.878, 0, 0.929, 0.142, 0.788, 0xe1ddcf);
  box(0.256, 0.883, 0.414, 0.202, 0.093, 0.073, green);
  box(0, 1.024, 0, 0.876, 0.086, 0.687, slate);
  box(0.256, 0.978, 0.352, 0.194, 0.031, 0.101, lit(0x93f8d7, 0.41));
  for (let n = 0; n < 3; n++) {
    hinge(
      0,
      0.666,
      0.353,
      0,
      (o, f) => {
        const u = (f.time * 0.742 + n / 3) % 1;
        o.position.z = 0.302 + 0.185 * Math.min(1, u * 4);
        o.position.y = 0.662 - 0.192 * Math.max(0, u - 0.184);
        o.rotation.x = 0.34 * u;
      },
      () => box(0, 0, 0, 0.275, 0.016, 0.201, paper),
    );
  }
}

export function campus(ctx) {
  block(ctx, 'The quadrangle', (k) => {
    const { plot, parcel, light, walks } = lane(k, ctx);
    walks(1768, 1811, 0xbda88d, 1.512);
    plot(
      1773.162,
      1,
      5.18,
      (w) => {
        address(k, w, {
          corner: true,
          type: 'flat',
          paint: 0xd4bc91,
          trade: 'papers',
          height: 5.029,
          label: 'COPIES',
          accent: slate,
          style: 3,
        });
        k.at(0.344, 0, 0.649, 0, () => copier(k));
      },
      1.513,
    );
    plot(
      1778.217,
      1,
      4.659,
      (w) =>
        address(k, w, {
          corner: true,
          type: 'brick',
          paint: 0xae5742,
          trade: 'books',
          height: 5.423,
          label: 'BOOKS',
          accent: green,
          room: 'office',
          striped: true,
          style: 1,
        }),
      1.625,
    );
    parcel(1787.368, 1, 4.399, () => quad(k));
    light(1780.603, 1);
    light(1794.582, 1);
    parcel(1796.651, 1, 1.018, () => {
      rack(k, 0, 0, 0, green);
      tree(k, 0.251, 0, -2.18, 1.317, 0x84903b);
    });
    for (let i = 0; i < 6; i++) {
      parcel(1772.22 + i * 4.25, -1, 1.178, () => {
        fence(k, 0, 0, 0, 3.925, iron, 1.007);
        k.box(-1.972, 0.586, 0, 0.367, 1.28, 0.41, brick);
        k.box(-1.972, 1.209, 0, 0.422, 0.177, 0.461, stone);
        if (i % 2 === 0) tree(k, 0.516, 0, -1.652, 1.17, 0x8c963d);
      });
    }
    parcel(1797.258, -1, 1.251, () => {
      bench(k, 0, 0, 0);
      tree(k, -0.518, 0, -1.908, 1.347);
    });
    // One last window holds a keyboard and a glass of water.
    plot(
      1803.279,
      -1,
      6.36,
      (w) => address(k, w, { corner: true, type: 'brick', paint: 0x6b4a49, accent: slate, height: 5.386, style: 2, room: 'office' }),
      1.822,
    );
    parcel(1807.95, -1, 1.555, () => {
      tree(k, 0, 0, -0.33, 1.045, 0x73814a);
      bed(k, 0, 0, 0.669, 1.811, gold);
    });
  });
}
