// A pocket-sized shop, immediately before we see a street of large ones.
// Its entire stock fits into the red backpack on a school bench.
import { PI, pair, smooth, blockwork, vary } from './kit.js';
import { paper, wood, pine, dark, brass, iron, gold, red, green, blue, flowers } from './goods.js';
import { vine, urn, hedge, verge, wall } from './edges.js';
import { projecting, sandwich, festoon, hangingBaskets, pediment } from './fronts.js';
import { nameplate, awning } from './houses.js';
import { person } from './people.js';
import { lane, tree } from './lane.js';

const warm = 0xedc380,
  plum = 0x87414a,
  jade = 0x2c6e65;
const jelly = [0xcf443e, 0xf7ad39, 0x6aa464, 0xed7534, 0xe7858b];
function bear(k, x, y, z, c, a = 1) {
  const { ball } = k;
  const part = (dx, dy, dz, w, h, d) => ball(x + dx * a, y + dy * a, z + dz * a, w * a, h * a, d * a, c);
  part(0, 0.059, 0, 0.049, 0.067, 0.046);
  part(0, 0.136, 0, 0.055, 0.048, 0.054);
  for (const s of pair) {
    part(s * 0.041, 0.166, 0, 0.024, 0.025, 0.027);
    part(s * 0.031, 0.011, 0.021, 0.027, 0.023, 0.029);
    part(s * 0.038, 0.081, 0.028, 0.024, 0.021, 0.024);
  }
}
function candy(k, x, y, z, turn, c) {
  k.at(x, y, z, turn, () => {
    k.pole(0, 0, 0, 0.047, 0.12, c, 0, 0, PI / 2);
    for (const s of pair) {
      k.box(s * 0.074, 0, 0, 0.039, 0.057, 0.06, paper, 0.321);
      k.box(s * 0.097, 0, 0, 0.026, 0.074, 0.081, c, 0.521);
    }
  });
}
function backpack(k) {
  const { box, ball } = k;
  box(0, 0.182, 0, 0.405, 0.376, 0.251, 0xb93f3b);
  ball(0, 0.367, 0, 0.236, 0.073, 0.136, 0xb94134);
  ball(0, 0.389, 0.011, 0.19, 0.071, 0.116, 0x543039);
  box(0, 0.139, 0.141, 0.353, 0.197, 0.094, 0xe59543);
  box(0, 0.212, 0.194, 0.327, 0.024, 0.026, wood);
  box(0.108, 0.181, 0.206, 0.031, 0.046, 0.021, brass);
  for (const s of pair) {
    k.line(
      [
        [s * 0.124, 0.352, -0.081],
        [s * 0.23, 0.38, -0.17],
        [s * 0.291, 0.184, -0.13],
        [s * 0.226, 0.05, -0.094],
        [s * 0.142, 0.059, -0.096],
      ],
      0.029,
      red,
    );
    k.ball(s * 0.121, 0.409, 0.036, 0.063, 0.061, 0.057, s === 1 ? gold : green);
  }
  bear(k, 0.021, 0.399, 0.027, 0xe78a33, 0.659);
}
function atRecess(k) {
  const { box, ball, hinge } = k;
  k.at(0.342, 0, 0.05, -0.089, () => {
    box(0, 0.477, 0, 2.482, 0.094, 0.587, pine);
    for (const s of pair) {
      box(0.959 * s, 0.25, 0.017, 0.14, 0.571, 0.443, dark);
      box(0.959 * s, 0.262, 0.017, 0.197, 0.091, 0.484, wood);
    }
    box(0, 0.231, 0.011, 2.176, 0.104, 0.118, dark);
    k.at(0.537, 0.521, -0.047, -0.398, () => backpack(k));
    box(-0.502, 0.559, 0.025, 0.714, 0.065, 0.458, 0xedca88);
    for (let j = 0; j < 8; j++) candy(k, -0.792 + (j % 4) * 0.174, 0.633, 0.153 - 0.211 * Math.floor(j / 4), j * 0.786, jelly[j % 5]);
  });
  // The giver and recipient stand on opposite sides of the bag. A paper
  // coin wrapper and a single red packet change hands at the bell.
  const pass = (t) => smooth(734.4, 742.1, t.s);
  function exchange(giver) {
    return (side, t, point) => {
      if (side !== 1) return false;
      const u = giver ? Math.min(0.541, pass(t)) : Math.max(0.459, pass(t));
      point.set(-0.329 + 0.051 * u, 0.918 + 0.086 * Math.sin(u * PI), -0.111 + 0.353 * u + (giver ? -0.048 : 0.048));
      return true;
    };
  }
  person(k, -0.717, 0, -0.275, 1.067, {
    role: 'youngBen',
    grip: exchange(true),
    shirt: blue,
    hat: gold,
    height: 0.792,
    gesture: (t) => 1.084 + 0.193 * Math.sin(pass(t) * PI),
    nod: (t) => 0.141 * Math.cos(t.time),
  });
  person(k, -0.118, 0, 0.487, -2.723, {
    role: 'buyer',
    grip: exchange(false),
    shirt: green,
    height: 0.747,
    bag: true,
    gesture: (t) => 0.92 + 0.378 * pass(t),
    nod: (t) => 0.204 * Math.sin(t.time * 2.346),
  });
  hinge(
    -0.341,
    0.89,
    -0.139,
    0,
    (o, t) => {
      const u = pass(t);
      o.position.set(-0.329 + 0.051 * u, 0.918 + 0.086 * Math.sin(u * PI), -0.111 + 0.353 * u);
      o.rotation.z = 0.143 - 0.291 * u;
    },
    () => {
      box(0, 0, 0, 0.106, 0.151, 0.042, red);
      box(0, 0.061, 0, 0.114, 0.027, 0.049, paper);
      ball(0, -0.014, 0.018, 0.038, 0.036, 0.016, gold);
    },
  );
  person(k, 1.923, 0, 0.075, -1.109, {
    role: 'queue',
    shirt: plum,
    height: 0.683,
    bag: true,
    hat: red,
    gesture: (t) => 0.937 + 0.391 * Math.sin(t.time * 2.66),
    nod: (t) => -0.268 * 0.54 * Math.sin(t.time),
  });
}

function confectioner(k, w) {
  projected(k, w);
  // Candy-striped counter posts and a trio of glass-fronted bins.
  for (const s of pair) {
    const x = s * (w * 0.5 - 0.193);
    k.pole(x, 1.116, 0.216, 0.114, 2.264, paper);
    for (let j = 0; j < 8; j++) k.pole(x, 0.173 + j * 0.267, 0.216, 0.124, 0.112, red, 0, 0, -0.354);
  }
  k.box(0.421, 0.514, 0.412, 2.413, 0.121, 0.471, pine);
  for (const s of pair) k.box(0.422 + s * 1.082, 0.264, 0.412, 0.129, 0.522, 0.338, dark);
  for (let j = 0; j < 3; j++) {
    const x = -0.298 + j * 0.714;
    k.box(x, 0.68, 0.384, 0.667, 0.188, 0.449, wood);
    k.box(x, 0.743, 0.384, 0.69, 0.062, 0.472, pine);
    for (let n = 0; n < 4; n++) bear(k, x + (n - 1.5) * 0.137, 0.791, 0.471, jelly[(j + n) % 5], 0.927);
    k.box(x, 0.672, 0.644, 0.281, 0.131, 0.046, paper);
    k.box(x, 0.672, 0.673, 0.188, 0.025, 0.029, plum);
  }
}
function projected(k, w) {
  projecting(k, -w * 0.343, 3.157, 'sweet', plum);
  sandwich(k, 1.623, 0.005, 0.722, 'GUMMIES', -0.675, plum);
  for (const s of pair) flowers(k, s * w * 0.342, 3.061, 0.164, 0.927, 0xd45747);
}

// A shallow pavilion over the entrance, with an actual swinging brass bell
// and a weather vane. From the far end you can watch the children gather.
function belfry(k) {
  const { box, pole, hinge, ball } = k;
  k.ridge(0, 3.148, -0.293, 5.654, 1.126, 1.073, blockwork(0xc5774d));
  pediment(k, 5.618, 3.147, 0xc47e46, paper, 1.137);
  box(0, 4.074, -0.19, 1.923, 0.207, 1.723, jade);
  for (const s of pair)
    for (const t of pair) {
      box(s * 0.753, 4.704, -0.229 + t * 0.623, 0.132, 1.441, 0.157, paper);
      box(s * 0.756, 4.237, -0.229 + t * 0.623, 0.178, 0.226, 0.231, warm);
    }
  box(0, 5.356, -0.232, 2.035, 0.138, 1.721, jade);
  for (let i = 0; i < 7; i++) box(0, 5.477 + i * 0.108, -0.229, 2.021 - i * 0.242, 0.135, 1.741 - i * 0.191, vary(jade, 1 + 0.018 * i));
  pole(0, 6.421, -0.219, 0.043, 0.967, iron);
  ball(0, 6.211, -0.229, 0.144, 0.144, 0.144, brass);
  box(0, 6.583, -0.224, 1.131, 0.047, 0.044, brass);
  for (const s of pair) box(0.465, 6.583 + 0.073 * s, -0.217, 0.271, 0.056, 0.047, brass, 0, 0, -s * 0.563);
  box(-0.418, 6.583, -0.217, 0.232, 0.247, 0.058, brass);
  pole(0, 5.103, -0.183, 0.048, 1.486, iron, 0, 0, PI / 2);
  hinge(
    0,
    5.093,
    -0.184,
    0,
    (o, t) => {
      o.rotation.z = Math.cos(t.time * 6.07) * 0.499 * (smooth(722, 730, t.s) - smooth(743, 748, t.s));
    },
    () => {
      pole(0, -0.137, 0, 0.049, 0.286, iron);
      ball(0, -0.291, 0, 0.221, 0.184, 0.211, brass);
      pole(0, -0.431, 0, 0.226, 0.268, brass);
      pole(0, -0.559, 0, 0.309, 0.103, gold);
      ball(0, -0.667, 0, 0.092, 0.107, 0.087, dark);
    },
  );
  box(0, 3.036, -2.751, 5.678, 0.127, 5.327, 0xa95b39);
  for (const s of pair) {
    box(s * 2.592, 1.584, -3.123, 0.151, 3.175, 0.124, paper);
    hangingBaskets(k, s * 2.286, 2.149, 0.671, red);
  }
}

export function recess(ctx, k) {
  const { parcel: lot, pave } = lane(k, ctx);
  const colors = [0xd95943, 0xf5af42, 0x438584, 0xf9dfaf, 0xcf7939];
  // String the pennants from the upper storey so the view passes under
  // the low point of each garland, even on the downhill bend.
  for (const s of [730.213, 741.697, 749.249]) festoon(k, ctx, s, 5.762, colors, s < 738 ? 0.738 : 0.871);
  for (const side of pair) {
    pave(719.223, 725.458, side, 1.343, 0xb6a184);
    lot(722.388, side, 1.677, () => {
      wall(k, 4.237, 0.44, 0xb86e45, 0xffd29b);
      hedge(k, 0.02, 0.337, -0.324, 4.231, 0.484, 0x678843, 0xf46a3c);
      tree(k, 0.894 * side, 0.021, -0.733, side < 0 ? 0.846 : 0.953, side > 0 ? 0x74a351 : 0x8c9f47);
      verge(k, 0, 0.036, 0.23, 3.943, 0x809b36, 0xffed99, 0.29);
    });
    lot(725.401, side, 1.668, () => {
      urn(k, 0, 0.01, 0.503, red, 0xb95635, 1.287);
    });
  }
  lot(734.451, 1, 1.35, () => belfry(k));
  lot(739.242, -1, 1.266, () => atRecess(k));
  lot(743.574, -1, 1.149, () => confectioner(k, 4.407));
  lot(748.672, -1, 1.182, () => {
    awning(k, 0.494, 0.124, 3.557, jade, 2.21, 0.871);
    vine(k, 2.026, 0.127, 0.206, 3.751, -1, 0x52783b, 0xdd5653);
  });
  lot(754.125, -1, 1.178, () => {
    vine(k, -1.948, 0.041, 0.228, 3.731, 1);
    urn(k, 0.84, 0, 0.528, 0xd8513b);
  });
  lot(753.226, 1, 1.173, () => {
    projecting(k, 1.941, 3.428, 'post', jade);
  });
  for (const s of [739.71, 744.04, 748.39]) {
    lot(s, 1, 1.146, () => {
      const c = s < 741 ? red : s < 746 ? gold : jade;
      for (const a of pair) {
        k.box(a * 1.811, 1.416, 0.012, 0.233, 2.678, 0.418, warm);
        k.box(a * 1.811, 0.194, 0.015, 0.383, 0.407, 0.48, 0xc16e45);
        k.gleam(a * 1.094, 2.246, -0.632, 0.568);
      }
      k.box(0, 3.154, -0.015, 4.23, 0.325, 0.217, c);
      nameplate(k, s < 741 ? 'BREAD' : s < 746 ? 'RIBBONS' : 'PRESERVES', 0, 3.16, 0.133, 0.21, paper);
      hangingBaskets(k, 0, 2.407, 0.318, c);
    });
  }
}
