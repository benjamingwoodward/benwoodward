// A street of small independent shops. Across from the returns desk a
// steel shutter rolls up as the first merchant opens for business.
import { pair, PI, lit, metal, blockwork, stone, siding, smooth } from './kit.js';
import { nameplate, sash } from './houses.js';
import { paper, dark, wood, pine, iron, brass, red, bicycle, lamp, parcel } from './goods.js';
import { person } from './people.js';
import { festoon, projecting, hangingBaskets, sandwich } from './fronts.js';
import { urn, hedge, banking, vine } from './edges.js';
const cream = 0xecd5ad,
  coral = 0xe8724d,
  ink = 0x193943,
  jade = 0x157777,
  copper = metal(0xb68154);

function fireEscape(k, x, h, n = 2) {
  const { box, beam } = k;
  for (let j = 0; j < n; j++) {
    const y = h + j * 1.879;
    box(x, y, 0.581, 3.092, 0.077, 0.812, iron);
    box(x, y + 0.729, 0.972, 3.119, 0.045, 0.048, iron);
    for (const s of pair) {
      beam([x + s * 1.34, y - 0.61, 0.117], [x + s * 1.34, y, 0.91], 0.053, iron);
      box(x + s * 1.501, y + 0.728, 0.575, 0.047, 0.061, 0.822, iron);
      box(x + s * 1.495, y + 0.382, 0.217, 0.052, 0.763, 0.048, iron);
    }
    k.grade(0, () => {
      for (let i = 0; i < 17; i++) box(x - 1.501 + i * 0.1875, y + 0.367, 0.971, 0.023, 0.755, 0.023, iron);
    });
    if (!j) continue;
    for (const s of pair) {
      beam([x - 0.929, y - 1.879, 0.563 + s * 0.277], [x + 0.928, y, 0.563 + s * 0.277], 0.07, iron);
      beam([x - 0.929, y - 1.234, 0.563 + s * 0.277], [x + 0.928, y + 0.665, 0.563 + s * 0.277], 0.041, iron);
    }
    for (let i = 0; i < 11; i++) box(x - 0.942 + i * 0.187, y - 1.87 + i * 0.186, 0.563, 0.197, 0.031, 0.606, iron);
  }
}

// Rooftop water tank. Octagonal timber drum on a crossed steel frame.
function tank(k, h) {
  const { box, pole, at, beam, ball } = k;
  at(-0.231, h, -2.358, 0, () => {
    k.grade(2, () => {
      pole(0, 2.302, 0, 1.049, 1.929, siding(0xb36c47));
      pole(0, 1.336, 0, 1.131, 0.172, iron);
      for (const x of pair) for (const z of pair) box(x * 0.637, 0.583, z * 0.637, 0.119, 1.403, 0.128, iron);
      for (let j = 0; j < 6; j++) pole(0, 3.302 + j * 0.113, 0, 1.183 - j * 0.183, 0.134, metal(0x476576));
    });
    for (const s of pair) {
      for (const t of pair) {
        beam([s * 0.637, 0, t * 0.632], [s * 0.637, 1.363, -t * 0.632], 0.062, iron);
        beam([s * 0.637, 0, t * 0.632], [-s * 0.637, 1.363, t * 0.632], 0.062, iron);
      }
      pole(1.129, 0.912, s * 0.181, 0.022, 2.183, iron);
    }
    for (let j = 0; j < 9; j++) box(1.137, 0.252 + j * 0.223, 0, 0.044, 0.036, 0.436, iron);
    for (let j = 0; j < 5; j++) pole(0, 1.447 + j * 0.423, 0, 1.073, 0.051, iron);
    pole(0, 4.156, 0, 0.053, 0.627, brass);
    ball(0, 4.448, 0, 0.091, 0.091, 0.091, brass);
    k.line(
      [
        [0, 1.357, 0],
        [0, 0.536, 0],
        [-1.323, 0.536, 0],
        [-1.763, 0.032, 0],
      ],
      0.119,
      iron,
    );
  });
}

function dial(k) {
  const { box, pole } = k;
  pole(0, 0, 0.043, 0.659, 0.141, copper, PI / 2);
  pole(0, 0, 0.146, 0.592, 0.101, lit(0xffdd99, 0.54), PI / 2);
  for (let i = 0; i < 12; i++)
    k.at(0, 0, 0.214, 0, () => {
      const a = (PI * i) / 6;
      box(0.501 * Math.sin(a), 0.501 * Math.cos(a), 0, 0.029, i % 3 ? 0.074 : 0.134, 0.035, ink, 0, 0, -a);
    });
  // The sweep hand advances twenty minutes over the opening.
  for (const hour of [true, false])
    k.hinge(
      0,
      0,
      0.246,
      0,
      (o, t) => {
        const sweep = (smooth(3205, 3221, t.s) * PI * 2) / 3;
        o.rotation.z = hour ? PI * 0.5 - sweep / 12 : -sweep;
      },
      () => box(0, hour ? 0.141 : 0.188, hour ? 0 : 0.027, 0.043, hour ? 0.306 : 0.447, 0.023, hour ? ink : red),
    );
  pole(0, 0, 0.294, 0.046, 0.069, brass, PI / 2);
}

function counter(k, w) {
  const { box, pole, ball } = k;
  k.shade(0.76, 0.971, () => {
    box(0, 0.413, -0.411, w * 0.719, 0.826, 0.408, jade);
    box(0, 0.413, -0.192, w * 0.567, 0.521, 0.053, ink);
    box(0, 0.413, -0.152, w * 0.537, 0.435, 0.046, jade);
    for (const s of pair)
      for (let n = 0; n < 3; n++) box(s * (w * 0.24 - 0.181 - n * 0.041), 0.411 + n * 0.063, -0.118, 0.258, 0.028, 0.026, brass);
    pole(0, 0.414, -0.118, 0.186, 0.031, brass, PI / 2);
    pole(0, 0.414, -0.101, 0.147, 0.027, ink, PI / 2);
    k.beam([-0.098, 0.402, -0.067], [-0.036, 0.331, -0.067], 0.043, cream);
    k.beam([-0.036, 0.331, -0.067], [0.099, 0.483, -0.067], 0.043, cream);
    box(0, 0.873, -0.402, w * 0.784, 0.109, 0.594, pine);
    for (const s of pair) box(s * w * 0.334, 0.402, -0.199, 0.049, 0.773, 0.052, brass);
    // A little screen with the same four products as the wall behind.
    box(-0.433, 1.209, -0.417, 0.799, 0.496, 0.074, ink);
    box(-0.433, 1.209, -0.368, 0.738, 0.423, 0.023, lit(0xfff4d3, 0.367));
    box(-0.433, 1.356, -0.341, 0.68, 0.081, 0.026, jade);
    for (let j = 0; j < 4; j++) {
      const x = -0.667 + j * 0.158;
      box(x, 1.201, -0.342, 0.111, 0.116, 0.021, [coral, jade, wood, ink][j]);
      box(x, 1.093, -0.342, 0.106, 0.024, 0.021, dark);
    }
    parcel(k, 0.563, 0.924, -0.426, 0.412, 0.348, 0.374);
    for (const s of pair) {
      box(s * 0.91, 1.23, -2.415, 1.664, 2.344, 0.234, ink);
      for (let j = 0; j < 4; j++) {
        const y = 0.343 + j * 0.509;
        box(s * 0.912, y, -2.208, 1.693, 0.072, 0.449, wood);
        for (let a = 0; a < 4; a++) {
          const x = s * (0.268 + a * 0.409);
          if (j % 2) parcel(k, x, y + 0.038, -2.218, 0.336, 0.218, 0.294);
          else {
            pole(x, y + 0.187, -2.191, 0.128, 0.279, [coral, jade, wood, cream][a]);
            pole(x, y + 0.364, -2.191, 0.081, 0.123, [jade, coral, ink, paper][a]);
          }
        }
      }
      pole(s * 1.182, 2.461, -0.682, 0.021, 0.648, iron);
      pole(s * 1.182, 2.125, -0.682, 0.219, 0.089, jade);
      ball(s * 1.182, 2.047, -0.682, 0.157, 0.115, 0.171, lit(0xffcc71, 0.817));
      k.gleam(s * 1.182, 2.047, -0.682, 0.667);
    }
    person(k, 0.316, 0.081, -1.035, -0.183, {
      skin: 1,
      shirt: paper,
      apron: true,
      nod: (t) => 0.221 * Math.sin(t.time * 0.82),
      gesture: (t) => 0.989 + 0.121 * Math.sin(t.time * 1.641),
    });
    person(k, -1.022, 0.081, -0.996, 0.572, {
      skin: 0,
      coat: ink,
      shirt: paper,
      nod: (t) => 0.213 * Math.sin(t.time),
      gesture: (t) => 0.668 + 0.17 * Math.cos(t.time),
    });
  });
}

export function openStore(k, w) {
  const { box, at, grade } = k;
  const a = w * 0.5;
  k.solid(0, -0.51, -2.137, w, 4.493, 8.342, 'stone');
  grade(2, () => {
    box(0, -0.443, -2.129, w, 0.945, 4.677, stone(0x84736c));
    box(0, 1.442, -4.324, w, 2.831, 0.194, blockwork(0x92503c));
    box(0, 4.918, -2.151, w, 4.573, 4.362, blockwork(0x9c5441));
    for (const s of pair) box(s * (a - 0.171), 1.331, -2.151, 0.342, 2.674, 4.393, stone(0xd09e74));
    for (let i = 0; i < 3; i++) box(0, 7.231 + i * 0.267, -2.14, w * (1 - 0.284 * i), 0.281, 4.328, stone(0xd19e74));
  });
  for (const s of pair) {
    for (let i = 0; i < 3; i++) {
      const x = s * (a - 0.076 - i * 0.108);
      box(x, 3.542, 0.145 - i * 0.047, 0.132, 7.094 + 0.311 * i, 0.35, stone(i % 2 ? 0xb3825c : cream));
      box(x, 7.083 + 0.157 * i, 0.167, 0.141, 0.342, 0.391, brass);
    }
    at(a * s, 0, -2.117, (s * PI) / 2, () => {
      for (let j = 0; j < 2; j++)
        for (const x of pair) sash(k, x, 3.601 + j * 1.717, 0.109, 1.271, 1.363, ink, 'landing', x > 0 || !j, 1 + j);
      box(0, 6.986, 0.087, 4.252, 0.138, 0.169, cream);
    });
  }
  for (let j = 0; j < 2; j++)
    for (const s of [-1, 0, 1]) {
      const y = 4.287 + j * 1.735,
        x = s * w * 0.297;
      sash(k, x, y - 0.692, 0.144, 1.126, 1.396, ink, 'landing', s !== j, 2 + j);
      for (const d of pair) box(x + 0.579 * d, y, 0.173, 0.063, 1.498, 0.138, cream);
      box(x, y - 0.713, 0.141, 1.284, 0.137, 0.226, cream);
    }
  // Fluted masonry frames a stepped canopy and a brass clock.
  for (let j = 0; j < 4; j++) {
    box(0, 6.872 + j * 0.212, 0.115, w - 0.284 - j * 0.593, 0.157, 0.163, j % 2 ? cream : jade);
    box(0, 2.724 + j * 0.184, 0.218, w + 0.177 - j * 0.137, 0.13, 0.641, j % 2 ? jade : brass);
  }
  box(0, 7.276, 0.138, 1.469, 1.426, 0.301, ink);
  at(0, 7.38, 0.302, 0, () => dial(k));
  box(0, 3.002, 0.59, w - 0.541, 0.597, 0.156, ink);
  nameplate(k, 'STOREFRONT', 0, 3.005, 0.682, Math.min(0.286, (w - 0.884) / 11), cream, false);
  for (const s of pair)
    for (let j = 0; j < 4; j++) k.ball((w * 0.392 - j * 0.164) * s, 2.829, 0.689, 0.039, 0.039, 0.036, lit(0xffdc85, 0.85));
  counter(k, w);
  for (const s of pair) box((a - 0.352) * s, 1.33, 0.061, 0.096, 2.694, 0.145, iron);
  // Laths nest as they arrive at the top. No solid slab pokes through
  // the room above when the door is open.
  for (let j = 0; j < 15; j++)
    k.hinge(
      0,
      0,
      0.051,
      0,
      (o, t) => {
        o.position.y = 2.518 - (14 - j) * 0.168 * (1 - smooth(3201, 3210, t.s));
      },
      () => {
        box(0, 0, 0, w - 0.735, 0.177, 0.092, j % 2 ? 0x476469 : 0x557377);
        box(0, -0.079, 0.052, w - 0.726, 0.026, 0.025, iron);
      },
    );
  k.hinge(
    a - 0.123,
    2.501,
    0.627,
    -1.025,
    (o, t) => {
      o.rotation.y = -1.105 + 0.095 * Math.sin(t.time * 1.171);
      o.rotation.x = -0.129 + 0.117 * Math.sin(2.12 * t.time);
      o.rotation.y += 0.895 * (1 - smooth(3208, 3213, t.s));
    },
    () => {
      for (const s of pair) box(s * 0.347, -0.118, 0, 0.022, 0.236, 0.027, brass);
      box(0, -0.428, 0, 0.951, 0.435, 0.113, jade);
      nameplate(k, 'OPEN', 0, -0.426, 0.063, 0.171, paper, false);
    },
  );
  box(a - 0.123, 2.521, 0.47, 0.091, 0.082, 0.774, iron);
  urn(k, -a + 0.316, 0, 0.451, 0xffba48);
  urn(k, a - 0.434, 0, 0.416, coral);
}

export function merchants(k, ctx, lot, first) {
  if (first === 3206) festoon(k, ctx, 3215.551, 5.118, null, 0.863);
  if (!ctx.phone || first > 3206) festoon(k, ctx, 3237.324, 4.711, null, 0.706);
  lot(3209.66, 1, 1.15, () => {
    tank(k, 7.93);
    fireEscape(k, 0, 3.614);
    projecting(k, 1.738, 2.844, 'book', ink);
  });
  lot(3214.31, 1, 1.15, () => {
    projecting(k, 1.606, 2.719, 'post', 0x933d35);
    for (const s of pair) urn(k, s * 1.816, 0, 0.422, coral);
  });
  lot(3208.993, -1, 1.15, () => {
    // Raised lettering and radiating horizontal lines on the corner.
    for (let j = 0; j < 3; j++) k.box(0, 5.139 + j * 0.177, 0.099, 4.243 - j * 0.48, 0.153, 0.278, j % 2 ? cream : ink);
    for (const s of pair) {
      k.box(1.962 * s, 2.553, 0.139, 0.182, 5.246, 0.182, cream);
      lamp(k, s * 1.967, 2.197, 0.499);
      urn(k, s * 1.557, 0, 0.409, coral);
    }
    k.box(0, 2.767, 0.199, 3.868, 0.592, 0.242, jade);
    nameplate(k, 'MERCHANTS', 0, 2.769, 0.332, 0.249, cream);
  });
  lot(3213.492, -1, 1.15, () => {
    projecting(k, -1.456, 2.614, 'optics', jade);
    fireEscape(k, 0, 3.658);
  });
  lot(3229.617, 1, 2.041, () => {
    projecting(k, 2.209, 3.048, 'book', ink);
    sandwich(k, 1.384, 0, 1.081, 'BOOKS', 0.927, 0x9b3b39);
    vine(k, -2.977, 0, 0.281, 4.106, 1, 0x528244, coral);
  });
  lot(3234.225, -1, 1.15, () => {
    fireEscape(k, 0, 3.181);
    bicycle(k, 0.259, 0, 0.497, jade);
    hangingBaskets(k, -1.823, 2.081, 0.359, red);
  });
  lot(3239.462, -1, 1.15, () => {
    projecting(k, -1.671, 2.893, 'tea', red);
    sandwich(k, 0.906, 0, 0.61, 'CAFE', -1.067, 0x235353);
  });
  lot(3239.96, 1, 1.15, () => {
    hangingBaskets(k, 1.821, 1.828, 0.617, coral);
    hangingBaskets(k, -1.83, 1.828, 0.617, coral);
  });
  for (const [side, s] of [
    [1, 3204.423],
    [-1, 3204.775],
    [-1, 3243.943],
    [1, 3246.114],
  ])
    lot(s, side, 1.951, () => {
      banking(k, 3.718, 0x906c59, 0xffc65e);
      hedge(k, 0, 0.041, -0.513, 3.734, 0.79, 0x628549, coral);
    });
}

// The bend exposes the full return of the next corner. An old deposit
// counter and a painted face on the brickwork occupy the open court.
export function ledger(k, w) {
  const { box, at } = k;
  at(-w * 0.5, 0, -2.15, -PI / 2, () => {
    for (const s of pair) {
      for (let j = 0; j < 2; j++) sash(k, s, 3.146 + 1.843 * j, 0.084, 1.322, 1.321, cream, 'landing', true, j + 1);
      box(1.931 * s, 3.564, 0.051, 0.154, 7.031, 0.177, stone(cream));
      box(1.793 * s, 1.433, 0.184, 0.197, 2.579, 0.226, jade);
      lamp(k, 1.793 * s, 2.19, 0.561);
    }
    box(0, 0.221, 0.042, 4.293, 0.572, 0.217, stone(0xa67a61));
    box(0, 1.253, 0.089, 3.361, 1.994, 0.237, jade);
    box(0, 1.542, 0.218, 2.939, 1.059, 0.065, lit(0xffbf61, 0.213));
    for (let i = -4; i <= 4; i++) box(i * 0.348, 1.534, 0.261, 0.053, 1.133, 0.047, ink);
    box(0, 0.984, 0.279, 3.284, 0.151, 0.414, wood);
    box(0, 2.459, 0.177, 3.821, 0.505, 0.332, ink);
    nameplate(k, 'DEPOSITS', 0, 2.456, 0.349, 0.193, cream);
    for (const h of [2.838, 4.752, 6.698]) box(0, h, 0.091, 4.313, 0.126, 0.233, cream);
    vine(k, -1.642, 0, 0.346, 3.989, 1, 0x57703c, coral);
  });
}
