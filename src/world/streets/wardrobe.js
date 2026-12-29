// Cast notes. The same boy recurs in his school cap, his older brother's
// blue jacket and a shirt and tie. The ages of the other residents range
// from the youngest at the sweet shop to the two long-time neighbours.
import { PI, pair, vary } from './kit.js';

const cream = 0xffeacb,
  wheat = 0xe2a544,
  ink = 0x29364b,
  plum = 0x6f3046,
  teal = 0x1c706b,
  brick = 0xbe4c36,
  brown = 0x71402b,
  navy = 0x25384f;
const faces = [
  // skin, hair
  [0xf0b38e, 0x613528],
  [0xa05a3f, 0x33202b],
  [0xcd815d, 0x40242a],
  [0xffbf91, 0xbb6039],
  [0xecac87, 0xd09849],
  [0x935441, 0x221a2b],
  [0xc37652, 0x232134],
  [0xf2b790, 0xede0c7],
  [0xa35d47, 0xab9280],
  [0xda8d60, 0x392228],
  [0xe6a576, 0x37292d],
  [0xbd7552, 0x955131],
];

// swatch, haircut, eye study, accessory, contrast, trousers, build, hat
const cast = {
  driver: [0, 'wave', 1, 'stripe', cream, navy, 0.91, 'cap'],
  youngBen: [0, 'part', 1, 'stripe', wheat, navy, 0.97, 'cap'],
  buyer: [5, 'puffs', 2, 'smock', wheat, 0x62404c, 0.92],
  queue: [2, 'tail', 3, 'scarf', cream, teal, 0.87, 'beret'],
  pupilA: [4, 'wave', 2, 'stripe', wheat, teal, 0.91],
  pupilB: [5, 'curl', 1, 'stripe', brick, ink, 0.95],
  pupilC: [6, 'braid', 3, 'collar', cream, 0x6b3f3a, 0.92, 'cap'],
  pupilD: [3, 'bob', 2, 'smock', cream, navy, 0.91],
  father: [0, 'part', 5, 'vest', 0xb67951, 0x4f4a4a, 1.09],
  mother: [2, 'bun', 6, 'scarf', wheat, plum, 0.964],
  little: [4, 'curl', 1, 'stripe', cream, navy, 0.94, 'beret'],
  balcony: [6, 'braid', 7, 'scarf', brick, plum, 0.92],
  baker: [1, 'curl', 6, 'apron', cream, navy, 1.17, 'toque'],
  neighbor: [3, 'bob', 4, 'scarf', wheat, 0x544047, 1.05, 'beret'],
  postmaster: [9, 'part', 10, 'apron', 0x5d8f97, navy, 1.09, 'cap'],
  mechanic: [1, 'crop', 8, 'overalls', wheat, navy, 1.16, 'cap'],
  robot: [0, 'part', 4, 'collar', wheat, navy, 0.92],
  flyer: [3, 'bob', 8, 'scarf', cream, 0x6a4440, 1, 'aviator'],
  porter: [6, 'part', 4, 'stripe', cream, navy, 1.02, 'beanie'],
  courier: [2, 'curl', 7, 'stripe', wheat, navy, 0.943, 'helmet'],
  swimmer: [6, 'tail', 6, 'stripe', cream, 0x434a62, 1.03, 'cap'],
  student: [0, 'part', 6, 'stripe', cream, ink, 0.951],
  reader: [3, 'braid', 5, 'collar', cream, navy, 0.922],
  professor: [8, 'crop', 11, 'tie', brick, navy, 1.132],
  finance: [0, 'part', 4, 'tie', plum, ink, 0.99],
  analyst: [6, 'bun', 5, 'lapel', 0xe8a63f, navy, 0.984],
  optimist: [4, 'wave', 6, 'stripe', cream, 0x38566b, 1],
  home: [0, 'part', 7, 'collar', wheat, navy, 0.99],
  partner: [6, 'bob', 6, 'scarf', cream, ink, 0.98],
  rancher: [8, 'crop', 10, 'scarf', brick, 0x314e64, 1.148, 'straw'],
  porch: [9, 'bun', 8, 'collar', cream, 0x693d47, 1.072],
  grandson: [3, 'wave', 1, 'stripe', teal, navy, 0.919],
  parent: [4, 'wave', 7, 'collar', wheat, 0x624337, 1.096],
  sales: [0, 'part', 4, 'polo', cream, 0x495463, 1, 'cap'],
  waiting: [1, 'puffs', 8, 'scarf', 0x669d8b, navy, 1.017],
  nurse: [9, 'bun', 6, 'apron', 0xebebd3, 0x407d7e, 0.934],
  exchange: [3, 'wave', 4, 'scarf', cream, plum, 0.945],
  doctor: [0, 'part', 5, 'tie', brick, ink, 1.07],
  operator: [4, 'tail', 5, 'lapel', brick, navy, 0.963],
  returns: [6, 'crop', 7, 'polo', wheat, ink, 1.048, 'cap'],
  founder: [5, 'puffs', 6, 'apron', 0x8ab5a5, navy, 0.979],
  associate: [2, 'bob', 7, 'lapel', wheat, navy, 1.014],
  ben: [0, 'part', 4, 'lapel', 0x617c91, navy, 1.011],
  bookseller: [1, 'bun', 5, 'apron', 0xd79b55, ink, 1.083],
  clerk: [11, 'wave', 4, 'apron', teal, navy, 1.07],
  shopper: [6, 'curl', 5, 'collar', wheat, 0x364a5c, 0.97],
  traveler: [7, 'bun', 10, 'scarf', 0x865468, plum, 0.948],
  helper: [2, 'crop', 8, 'stripe', cream, navy, 1.04],
  watcher: [0, 'part', 4, 'collar', cream, navy, 1.01],
  friend: [11, 'wave', 8, 'scarf', wheat, 0x344560, 0.987, 'beanie'],
};

export function costume(opts) {
  const [swatch, style, expression, cut, accent, trousers, build, cap] = cast[opts.role] ?? [
    opts.skin ?? 0,
    'part',
    4,
    'collar',
    cream,
    navy,
    1,
  ];
  const [skin, hair] = faces[swatch];
  return {
    skin,
    hair,
    style,
    expression,
    cut,
    accent,
    trousers,
    build,
    cap,
    child: expression <= 3,
    hat: opts.hat,
    bag: opts.bag,
    coat: opts.coat,
    shirt: opts.shirt ?? teal,
    cloth: opts.coat || opts.shirt || teal,
    seated: opts.seated,
    side: swatch % 2 ? 1 : -1,
    role: opts.role,
  };
}

// Smooth, hand-coloured ovals use the same batch as other moving pieces.
// Their normals run around the surface instead of across a plane.
export const soft = (k, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => k.ball(x, y, z, w, h, d, [c, 18, 0], rx, ry, rz);
export function head(k, c) {
  const { hair, skin, style, cap, hat, child, side, expression } = c;
  const b = (...p) => soft(k, ...p),
    warm = vary(skin, 0.877),
    tip = vary(hair, 1.348),
    base = vary(hair, 0.806);
  const width = child ? 0.148 : 0.142,
    cheek = c.role === 'rancher' || c.role === 'baker' ? 1.084 : 1;
  k.portrait(0, 0.154, 0.005, width * cheek, 0.179, 0.146, skin, expression);
  for (const s of pair) {
    b(0.135 * s, 0.144, -0.008, 0.036, 0.051, 0.035, skin, 0, 0, -s * 0.207);
    b(0.142 * s, 0.148, 0.015, 0.02, 0.032, 0.013, warm);
  }
  // Just a hint of the bridge. The small upward tip picks up the sky.
  b(0, 0.129, 0.147, 0.024, 0.039, 0.022, skin, 0.041);
  b(0, 0.116, 0.159, 0.026, 0.021, 0.018, vary(skin, 1.048));
  b(0, 0.201, -0.072, 0.165, 0.193, 0.134, base, -0.221);
  for (const s of pair) b(0.126 * s, 0.214, -0.037, 0.036, 0.078, 0.094, hair, 0.127, 0, -s * 0.052);
  if (style === 'bob' || style === 'bun' || style === 'braid' || style === 'tail') {
    for (const s of pair) {
      b(s * 0.111, 0.142, -0.067, 0.067, 0.19, 0.112, hair, 0.321, 0, s * 0.133);
      if (style === 'bob') {
        b(s * 0.146, 0.118, -0.012, 0.042, 0.154, 0.098, hair, 0.013, 0, s * 0.056);
        b(s * 0.156, 0.05, -0.021, 0.052, 0.061, 0.091, tip, 0.075, 0, s * 0.37);
      }
    }
    if (style === 'bun') {
      b(0.038, 0.318, -0.173, 0.099, 0.112, 0.103, base);
      b(0.027, 0.35, -0.167, 0.098, 0.091, 0.091, hair, 0.156, 0, 0.331);
      b(0.061, 0.382, -0.129, 0.051, 0.055, 0.067, tip, 0.517, 0.026, -0.462);
      b(0.042, 0.283, -0.143, 0.112, 0.028, 0.099, c.accent, 0.413);
    }
    if (style === 'tail') {
      b(0, 0.219, -0.205, 0.064, 0.056, 0.052, c.accent);
      b(0.017, 0.101, -0.232, 0.079, 0.163, 0.084, hair, -0.202, 0.151, 0.021);
      b(0.049, -0.018, -0.25, 0.06, 0.087, 0.064, base, -0.345, 0.168, 0.26);
    }
    if (style === 'braid')
      for (const s of pair) {
        for (let i = 0; i < 6; i++)
          b(
            s * (0.147 + 0.012 * Math.sin(3 * i)),
            0.09 - i * 0.044,
            -0.055 + i * 0.007,
            0.046 - i * 0.002,
            0.049,
            0.046,
            i % 2 ? hair : tip,
          );
        b(s * 0.146, -0.154, -0.021, 0.051, 0.024, 0.049, brick);
      }
  }
  if (style === 'curl' || style === 'puffs' || style === 'crop') {
    const n = style === 'crop' ? 7 : 12;
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * i) / n,
        s = Math.sin(a),
        v = Math.cos(a),
        r = style === 'crop' ? 0.049 : 0.069 + 0.013 * Math.sin(i * 3.1);
      b(s * 0.116, 0.255 + 0.047 * v + 0.013 * Math.sin(i * 2), v * 0.108 - 0.008, r, r * 0.958, r, i % 3 ? hair : tip);
    }
    if (style === 'puffs')
      for (const s of pair) {
        b(0.184 * s, 0.281, -0.097, 0.104, 0.116, 0.113, hair);
        for (let j = 0; j < 4; j++)
          b(0.185 * s + 0.062 * Math.sin(j * 1.573), 0.289 + 0.068 * Math.cos(j * 1.573), -0.058, 0.059, 0.067, 0.064, j % 2 ? tip : hair);
        b(0.161 * s, 0.233, -0.019, 0.047, 0.028, 0.036, c.accent);
      }
  } else {
    // Asymmetric part, overlapping locks and a thin sunlit crest.
    b(-side * 0.046, 0.287, 0.059, 0.134, 0.082, 0.106, hair, -0.224, 0, side * 0.301);
    b(side * 0.098, 0.268, 0.044, 0.072, 0.074, 0.111, base, 0.22, -side * 0.31, -side * 0.47);
    b(-side * 0.091, 0.272, 0.119, 0.094, 0.027, 0.04, tip, -0.159, 0, 0.403 * side);
    b(-side * 0.044, 0.301, 0.122, 0.086, 0.037, 0.041, hair, 0.201, 0, 0.369 * side);
    if (style === 'wave' || child) {
      b(side * 0.037, 0.254, 0.126, 0.043, 0.062, 0.033, hair, 0.186, 0, side * 0.364);
      b(side * 0.118, 0.195, 0.062, 0.037, 0.072, 0.043, tip, 0.112, 0, -side * 0.286);
    }
  }
  if (expression >= 9 && style === 'crop') {
    for (const s of pair) b(0.032 * s, 0.082, 0.138, 0.04, 0.016, 0.016, hair, 0.085, 0, -s * 0.177);
    b(0, 0.014, 0.099, 0.062, 0.035, 0.033, base);
  }
  if (c.role === 'exchange') {
    // The earpieces, spring band and mouthpiece travel with the head.
    for (const s of pair) {
      b(.166 * s, .15, -.007, .049, .079, .073, ink);
      b(.197 * s, .15, -.007, .026, .054, .049, wheat);
      k.line([[s * .182, .183, -.007], [s * .166, .311, -.018],
        [s * .107, .378, -.023], [0, .401, -.026]], .014, ink);
    }
    k.line([[-.186, .142, .01], [-.161, .057, .118], [-.063, .065, .183]], .009, ink);
    b(-.055, .067, .183, .029, .024, .024, ink);
  }
  if (!hat || !cap) return;
  const brim = vary(hat, 0.747);
  if (cap === 'beret') {
    b(0.032, 0.369, -0.011, 0.202, 0.093, 0.181, hat, 0, 0.041, -0.161);
    b(-0.012, 0.45, -0.006, 0.027, 0.036, 0.029, brim);
    b(-0.005, 0.314, 0.023, 0.182, 0.027, 0.176, brim, 0.029);
  } else if (cap === 'toque') {
    b(0, 0.332, -0.006, 0.181, 0.091, 0.174, cream);
    for (let i = -1; i <= 1; i++) b(0.101 * i, 0.426, 0.018, 0.101, 0.115, 0.152, hat);
  } else if (cap === 'straw') {
    b(0, 0.294, 0.012, 0.269, 0.034, 0.26, hat, 0.056);
    b(0, 0.372, -0.017, 0.172, 0.111, 0.165, hat);
    b(0, 0.337, -0.01, 0.174, 0.037, 0.162, brown);
  } else if (cap === 'beanie') {
    b(-0.017, 0.358, -0.008, 0.181, 0.158, 0.178, hat, 0.034, 0, 0.157);
    b(0, 0.306, 0, 0.198, 0.064, 0.194, brim, 0.031);
    b(-0.061, 0.499, -0.02, 0.055, 0.055, 0.052, wheat);
  } else if (cap === 'helmet') {
    b(0, 0.327, -0.003, 0.213, 0.143, 0.206, hat, 0.044);
    b(0, 0.275, 0.057, 0.211, 0.031, 0.182, brim, 0.064);
    for (let i = -1; i <= 1; i++) b(0.071 * i, 0.435 - 0.014 * i * i, 0.069, 0.019, 0.028, 0.09, ink, 0.439);
    for (const s of pair) k.beam([s * 0.163, 0.294, 0.029], [s * 0.072, 0.044, 0.047], 0.016, ink);
  } else {
    b(0, 0.336, -0.007, 0.178, 0.098, 0.181, hat);
    b(0, 0.299, 0.142, 0.161, 0.025, 0.114, brim, 0.032);
    b(0, 0.313, 0.143, 0.159, 0.017, 0.118, hat, 0.011);
    b(0, 0.338, 0.159, 0.026, 0.024, 0.01, cream);
    b(0.001, 0.428, -0.027, 0.023, 0.023, 0.026, brim);
    if (cap === 'aviator') for (const s of pair) b(s * 0.16, 0.195, -0.027, 0.046, 0.086, 0.074, brown);
  }
}

export function bodice(k, c) {
  const { skin, child, cloth, shirt, cut, coat, accent, build } = c;
  const b = (...p) => soft(k, ...p),
    w = 0.209 * build,
    shadow = vary(cloth, 0.717),
    rim = vary(cloth, 1.181);
  // The shoulders wrap over a narrower waist. The second flare starts
  // below the belt, so the coat reads from the back as well as the front.
  k.turn(0, 0.246, 0, w, 0.352, 0.148, cloth, 0.041);
  b(0, 0.394, 0.012, w + 0.015, 0.116, 0.159, cloth);
  k.turn(0, 0.043, -0.012, w * 0.937, 0.135, 0.14, cloth, PI);
  b(0, -0.003, -0.014, w * 0.922, 0.074, 0.129, shadow);
  b(0, 0.486, 0.025, 0.074, 0.097, 0.071, skin);
  b(0, 0.458, 0.024, 0.108, 0.049, 0.109, shadow);
  for (const s of pair) b(0.135 * s, 0.358, -0.023, 0.062, 0.147, 0.091, cloth, 0.09, 0, s * 0.151);
  if (coat || cut === 'polo' || cut === 'tie' || cut === 'lapel' || cut === 'collar' || cut === 'vest') {
    b(0, 0.312, 0.153, 0.084, 0.148, 0.027, shirt, 0.106);
    for (const s of pair) {
      b(0.051 * s, 0.421, 0.164, 0.038, 0.053, 0.018, cream, -0.026, 0, -0.641 * s);
      if (coat) b(0.092 * s, 0.302, 0.153, 0.044, 0.157, 0.027, rim, 0.091, 0, -s * 0.368);
    }
    if (cut === 'tie' || cut === 'vest') {
      b(0, 0.289, 0.18, 0.026, 0.127, 0.016, accent, 0.061);
      b(0, 0.398, 0.181, 0.03, 0.031, 0.017, accent);
    }
    if (cut === 'lapel' || cut === 'tie') {
      k.box(-0.119, 0.322, 0.17, 0.064, 0.024, 0.023, cream, 0, 0, 0.104);
      k.box(-0.117, 0.305, 0.171, 0.075, 0.021, 0.023, shadow);
    }
    for (let j = 0; j < 2; j++) b(0.008, 0.058 + j * 0.069, 0.125 + 0.018 * j, 0.011, 0.012, 0.011, j ? wheat : shadow);
  }
  if (cut === 'stripe' || cut === 'smock') {
    for (const [i, y] of [0.159, 0.22, 0.28].entries()) {
      b(0, y, 0.022, w * (0.977 + 0.042 * i), 0.033, 0.145, i === 1 ? accent : rim, 0.01);
    }
    b(0, 0.453, 0.031, 0.123, 0.032, 0.14, accent, 0.214);
  }
  if (cut === 'scarf') {
    b(0, 0.456, 0.026, 0.154, 0.068, 0.131, accent, 0.15, 0.01, 0.116);
    b(0.073, 0.308, 0.147, 0.063, 0.174, 0.039, accent, 0.078, 0, 0.223);
    b(-0.038, 0.357, 0.154, 0.057, 0.094, 0.04, vary(accent, 0.83), 0.131, 0, -0.301);
    b(0.113, 0.192, 0.153, 0.065, 0.019, 0.037, cream, 0.092, 0, 0.221);
  }
  if (cut === 'apron' || cut === 'overalls') {
    const bib = cut === 'apron' ? accent : navy;
    const trim = vary(bib, 0.798);
    for (const s of pair) {
      k.beam([s * 0.098, 0.328, 0.148], [s * 0.128, 0.486, 0.037], 0.033, bib);
      k.beam([s * 0.128, 0.486, 0.037], [s * 0.091, 0.119, -0.132], 0.033, bib);
      b(0.098 * s, 0.326, 0.153, 0.018, 0.022, 0.012, wheat);
    }
    k.box(0, 0.225, 0.145, 0.236, 0.218, 0.026, bib, 0.051);
    k.turn(0, 0.018, 0.021, w * 0.946, 0.237, 0.159, bib, PI + 0.1);
    b(0, 0.096, 0.155, 0.154, 0.031, 0.038, trim);
    k.box(0, 0.006, 0.183, 0.183, 0.094, 0.027, trim, -0.08);
    k.box(0, 0.039, 0.199, 0.184, 0.017, 0.01, bib);
    if (c.role === 'nurse') {
      k.box(0.043, 0.272, 0.176, 0.086, 0.061, 0.014, cream);
      k.box(0.043, 0.275, 0.187, 0.051, 0.014, 0.009, brick);
      k.box(0.043, 0.275, 0.188, 0.015, 0.046, 0.009, brick);
    }
  }
  if (c.bag) {
    const color = child ? brick : brown;
    b(0, 0.202, -0.161, 0.19, 0.256, 0.132, color, -0.121);
    b(0, 0.117, -0.259, 0.154, 0.114, 0.057, vary(color, 1.243));
    b(0, 0.163, -0.279, 0.149, 0.043, 0.036, vary(color, 0.68));
    for (const s of pair) {
      b(s * 0.119, 0.403, 0.015, 0.041, 0.111, 0.147, brown, 0.241);
      k.beam([s * 0.139, 0.463, 0.098], [s * 0.125, 0.193, 0.132], 0.047, brown);
      k.beam([s * 0.125, 0.191, 0.131], [s * 0.184, 0.139, -0.053], 0.037, brown);
      k.box(0.084 * s, 0.129, -0.31, 0.023, 0.094, 0.013, wheat);
    }
  }
}
