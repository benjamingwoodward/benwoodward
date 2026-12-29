// Window displays sit behind the mullions, with a different trade on each sill.
// The little things share the same palette in the school shop and the city.
import { PI, pair, lit, metal, vary } from './kit.js';

export const wood = 0xb97746,
  pine = 0xe2b477,
  dark = 0x603e36,
  black = 0x322f39;
export const iron = metal(0x3f454c),
  brass = metal(0xd59e53),
  steel = metal(0xa1adb4);
export const paper = 0xffefd3,
  gold = 0xe9a445,
  red = 0xb64438,
  green = 0x286665,
  blue = 0x416289;
const paints = [0xd25941, 0x357a7b, 0xe8ad49, 0x42597b, 0x784355, 0x7ba38a, 0xffdeb4];

export function parcel(k, x, y, z, w = 0.44, h = 0.28, d = 0.33, box = 0xce9152) {
  k.box(x, y + h / 2, z, w, h, d, box);
  k.box(x - 0.078 * w, y + h / 2, z, w * 0.093, h + 0.007, d + 0.006, paper);
  k.box(x, y + h / 2, z, w + 0.006, h + 0.012, d * 0.092, paper);
  k.box(x + w * 0.23, y + h * 0.63, z + d * 0.5, 0.24 * w, 0.29 * h, 0.01, 0xfdf6dd);
}

export function sack(k, x, y, z, s = 0.94) {
  k.ball(x, y + 0.31 * s, z, 0.33 * s, 0.396 * s, 0.296 * s, 0xe9d3a8, 0.07);
  k.ball(x + 0.052 * s, y + 0.68 * s, z, 0.128 * s, 0.13 * s, 0.104 * s, paper, -0.16, 0, -0.36);
  k.pole(x + 0.034 * s, y + 0.606 * s, z, 0.099 * s, 0.041 * s, red);
  k.ball(x, y + 0.35 * s, z + 0.226 * s, 0.127 * s, 0.117 * s, 0.035 * s, green);
  k.box(x, y + 0.35 * s, z + 0.261 * s, 0.147 * s, 0.023 * s, 0.012, paper);
}

export function shelf(k, trade, x, y, z, w, rows = 2) {
  const { box, ball, pole, random: r } = k;
  const shelfHeight = trade === 'cartons' ? 0.41 : 0.32;
  for (let j = 0; j < rows; j++) {
    const v = y + j * shelfHeight;
    box(x, v - 0.035, z, w, 0.058, 0.261, wood);
    box(x, v - 0.056, z + 0.113, w, 0.043, 0.042, pine);
    const count = Math.max(
      1,
      Math.round(
        w / ({ books: 0.085, bread: 0.29, bottles: 0.114, yarn: 0.182, papers: 0.31, cartons: 0.4, electrics: 0.22 }[trade] ?? 0.19),
      ),
    );
    for (let i = 0; i < count; i++) {
      const a = x + w * ((i + 0.5) / count - 0.5),
        c = paints[(i + 2 * j) % paints.length],
        b = z + 0.029 * r();
      const width = w / count;
      if (trade === 'bread') {
        ball(a, v + 0.071, b, 0.133, 0.092, 0.109, i % 2 ? 0xd89341 : 0xc97738, 0.05, 0.39);
        k.grade(0, () => {
          for (let n = -1; n <= 1; n++) box(a + n * 0.049, v + 0.133, b + 0.024, 0.014, 0.014, 0.097, 0xffd68b, 0.32, -0.12);
        });
      } else if (trade === 'books') {
        const h = 0.153 + r() * 0.106;
        box(a, v + h * 0.5, b, 0.91 * width, h, 0.147, c, 0, 0, i === 0 ? 0.122 : 0);
        k.grade(0, () => {
          box(a, v + h - 0.046, b + 0.074, width * 0.68, 0.014, 0.005, paper);
        });
      } else if (trade === 'bottles') {
        const glass = i % 3 ? metal(0x3f8573) : metal(0xcc6c33);
        pole(a, v + 0.078, b, 0.043, 0.16, glass);
        pole(a, v + 0.182, b, 0.023, 0.063, glass);
        pole(a, v + 0.21, b, 0.026, 0.013, brass);
        pole(a, v + 0.084, b, 0.045, 0.058, paper);
      } else if (trade === 'yarn') {
        ball(a, v + 0.084, b, 0.095, 0.092, 0.105, c, 0, 0.22, 0.43);
        box(a, v + 0.085, b + 0.08, 0.04, 0.124, 0.026, paper, -0.15, 0.35, 0.2);
      } else if (trade === 'papers') {
        box(a, v + 0.065, b, width * 0.87, 0.13, 0.183, paper, 0, 0.06 * ((i % 3) - 1));
        box(a, v + 0.103, b, width * 0.91, 0.016, 0.19, c);
      } else if (trade === 'cartons') {
        parcel(k, a, v, b, width * 0.94, 0.2 + r() * 0.15, 0.262);
      } else if (trade === 'electrics') {
        box(a, v + 0.083, b, width * 0.91, 0.155, 0.181, i % 2 ? green : iron);
        pole(a, v + 0.084, b + 0.089, 0.042, 0.036, steel, PI / 2);
        pole(a, v + 0.084, b + 0.11, 0.028, 0.016, black, PI / 2);
        box(a + 0.056, v + 0.134, b + 0.094, 0.018, 0.018, 0.018, lit(red));
      } else {
        pole(a, v + 0.08, b, 0.072, 0.167, c);
        pole(a, v + 0.168, b, 0.073, 0.025, brass);
        box(a, v + 0.069, b + 0.067, 0.103, 0.059, 0.014, 0xffdd9d);
      }
    }
  }
}

export function flowers(k, x, y, z, w, bloom = red) {
  const { random: r, box, ball } = k;
  box(x, y - 0.08, z, w, 0.175, 0.254, 0x95523c);
  box(x, y - 0.02, z, w + 0.034, 0.04, 0.288, 0xd58052);
  for (let i = 0; i < w * 8; i++) {
    const a = x + (r() - 0.5) * w,
      b = z + 0.136 * (r() - 0.5);
    ball(a, y + 0.064, b, 0.12, 0.1 + r() * 0.088, 0.108, r() > 0.42 ? 0x456836 : 0x719446, 0.2, 0.076, r() - 0.5);
    if (bloom && i % 2) ball(a, y + 0.138, b + 0.062, 0.068, 0.06, 0.07, i % 3 ? bloom : paper);
  }
}

export function bikeWheel(k, x, y, z, r = 0.32, tyre = black, spoke = .009) {
  const { beam } = k;
  let last;
  for (let i = 0; i <= 16; i++) {
    const a = (i * PI) / 8,
      point = [x + r * Math.cos(a), y + r * Math.sin(a), z];
    if (i) beam(last, point, 0.044, tyre, 0.04);
    if (i % 2) beam([x, y, z], point, spoke, steel);
    last = point;
  }
  k.pole(x, y, z, 0.051, 0.11, steel, PI / 2);
}

/** A step-through frame. Front wheel to the right, rear carrier and kickstand. */
export function bicycle(k, x, y, z, paint, loaded = false, spin) {
  const { beam, box } = k;
  k.at(x, y, z, 0, () => {
    for (const s of pair) {
      if (spin) {
        k.hinge(
          s * 0.528,
          0.341,
          0,
          0,
          (o, t) => (o.rotation.z = spin(t)),
          () => {
            bikeWheel(k, 0, 0, 0);
            // A pair of amber reflectors follow the spokes.
            for (const side of pair) box(0.216 * side, 0.089 * side, 0, 0.061, 0.027, 0.029, gold, 0, 0, 0.393);
          },
        );
      } else bikeWheel(k, s * 0.528, 0.341, 0);
    }
    const seat = [-0.163, 0.77, 0],
      middle = [-0.051, 0.31, 0],
      head = [0.388, 0.83, 0],
      rear = [-0.528, 0.341, 0];
    for (const [a, b] of [
      [seat, rear],
      [seat, middle],
      [rear, middle],
      [middle, head],
      [head, [0.528, 0.341, 0]],
      [head, seat],
    ])
      beam(a, b, 0.041, paint);
    beam(seat, [-0.183, 0.938, 0], 0.038, steel);
    beam(head, [0.36, 1.031, 0], 0.043, steel);
    k.line(
      [
        [0.301, 1, -0.294],
        [0.38, 1.052, -0.159],
        [0.38, 1.052, 0.16],
        [0.301, 1, 0.294],
      ],
      0.018,
      iron,
    );
    box(-0.181, 0.93, 0, 0.244, 0.061, 0.15, dark);
    k.pole(-0.048, 0.313, 0, 0.11, 0.056, iron, PI / 2);
    box(-0.55, 0.731, 0, 0.466, 0.044, 0.241, iron);
    beam(rear, [-0.706, 0.732, 0], 0.019, iron);
    if (loaded) {
      parcel(k, -0.562, 0.763, 0, 0.501, 0.432, 0.37, 0xe4b479);
      for (const s of pair) {
        box(-0.562 + s * 0.162, 0.944, 0, 0.027, 0.466, 0.393, dark);
        box(-0.562 + s * 0.162, 0.901, 0.198, 0.039, 0.053, 0.009, brass);
      }
      k.ball(0.434, 0.893, 0, 0.072, 0.052, 0.053, iron);
      k.ball(0.492, 0.893, 0, 0.023, 0.042, 0.043, lit(0xffd894, 0.44));
    } else beam(middle, [0.032, 0.02, 0.157], 0.018, iron);
  });
}

export function rack(k, x, y, z, color = red) {
  k.at(x, y, z, 0, () => {
    for (let i = 0; i < 3; i++) {
      const u = (i - 1) * 0.56;
      k.line(
        [
          [-0.32, 0, u],
          [-0.32, 0.524, u],
          [-0.23, 0.665, u],
          [0.23, 0.665, u],
          [0.32, 0.524, u],
          [0.32, 0, u],
        ],
        0.027,
        steel,
      );
    }
    bicycle(k, 0.066, 0, 0.083, color);
  });
}

export function cart(k, x, y, z, yaw = 0, flour = false) {
  const { box, beam } = k;
  k.at(x, y, z, yaw, () => {
    for (const s of pair) {
      bikeWheel(k, -0.061, 0.331, s * 0.412, 0.31, dark);
      box(0, 0.682, s * 0.346, 1.19, 0.292, 0.067, wood);
      box(0.248, 0.731, s * 0.345, 1.76, 0.051, 0.072, pine);
      for (const t of pair) box(t * 0.48, 0.697, s * 0.366, 0.057, 0.431, 0.071, iron);
    }
    box(0, 0.511, 0, 1.202, 0.107, 0.72, dark);
    box(-0.558, 0.688, 0, 0.074, 0.29, 0.688, pine);
    beam([0.48, 0.496, 0], [0.58, 0, 0], 0.083, wood);
    if (flour) {
      sack(k, -0.252, 0.555, 0);
      sack(k, 0.212, 0.555, 0, 0.83);
    } else {
      parcel(k, -0.234, 0.573, 0, 0.52, 0.327, 0.529);
      parcel(k, 0.21, 0.574, 0, 0.342, 0.52, 0.47);
      parcel(k, -0.249, 0.904, 0, 0.421, 0.217, 0.352);
    }
  });
}

export function chair(k, x, y, z, turn = 0, c = wood) {
  const { box } = k;
  k.at(x, y, z, turn, () => {
    for (const s of pair) {
      box(s * 0.174, 0.445, -0.17, 0.045, 0.89, 0.045, c, -0.057);
      box(s * 0.174, 0.226, 0.167, 0.044, 0.45, 0.044, c, 0.06);
    }
    box(0, 0.48, 0, 0.439, 0.062, 0.446, c);
    box(0, 0.807, -0.189, 0.41, 0.149, 0.039, c);
    box(0, 0.677, -0.182, 0.403, 0.043, 0.04, c);
  });
}
export function bench(k, x, y, z, yaw = 0, c = wood) {
  const { box } = k;
  k.at(x, y, z, yaw, () => {
    for (const s of pair) {
      box(0.73 * s, 0.432, -0.23, 0.05, 0.86, 0.05, iron, -0.076);
      box(0.73 * s, 0.207, 0.163, 0.05, 0.407, 0.049, iron);
      box(0.73 * s, 0.38, -0.022, 0.057, 0.079, 0.512, iron);
    }
    for (let i = 0; i < 3; i++) box(0, 0.441, i * 0.141 - 0.172, 1.88, 0.051, 0.127, vary(c, 1 - i * 0.042));
    for (let i = 0; i < 2; i++) box(0, 0.639 + 0.137 * i, -0.244 - 0.011 * i, 1.88, 0.126, 0.048, c, -0.076);
  });
}

export function bookPile(k, x, y, z, n = 3) {
  for (let i = 0; i < n; i++)
    k.at(x, y + i * 0.048, z, 0.115 * Math.sin(i * 5), () => {
      k.box(0, 0.022, 0, 0.192, 0.041, 0.249, paints[(i + 2) % paints.length]);
      k.box(0.008, 0.023, 0.008, 0.186, 0.027, 0.241, paper);
    });
}

export function lamp(k, x, y, z, tall = false) {
  const { box, pole, ball } = k;
  k.gleam(x, y, z, tall ? 1.16 : 0.845);
  if (tall) {
    pole(x, y / 2, z, 0.057, y, iron);
    pole(x, 0.283, z, 0.112, 0.567, iron);
    for (const h of [0.08, 0.51, y - 0.317, y - 0.184]) pole(x, h, z, 0.136, 0.062, iron);
    box(x, y - 0.296, z, 0.857, 0.041, 0.042, iron);
  } else {
    box(x, y - 0.249, z - 0.176, 0.048, 0.048, 0.386, iron);
    box(x, y - 0.126, z - 0.328, 0.139, 0.53, 0.069, iron);
  }
  box(x, y + 0.025, z, 0.22, 0.365, 0.221, lit(0xffc76d, 0.91));
  box(x, y + 0.256, z, 0.375, 0.075, 0.375, iron);
  box(x, y - 0.189, z, 0.286, 0.062, 0.286, iron);
  ball(x, y + 0.308, z, 0.268, 0.134, 0.268, iron);
  ball(x, y + 0.456, z, 0.045, 0.074, 0.045, brass);
  for (const s of pair) for (const t of pair) box(x + s * 0.121, y + 0.014, z + t * 0.121, 0.025, 0.381, 0.025, iron, 0, 0, -0.07 * s);
}
