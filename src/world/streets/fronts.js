// Individual variations on the shallow street frontage. A bay has its own
// sill and return panes. The roof behind a dormer extends to the back garden.
import { PI, pair, lit, blockwork, shingle, glass } from './kit.js';
import { brass, iron, gold, green, dark, paper, pine, red, wood } from './goods.js';
import { sash, nameplate, door } from './houses.js';

export function bay(k, x, y, w, h, paint, trim, bright = true) {
  const { box, beam } = k;
  const sill = y + 0.107,
    depth = 0.426,
    base = paint;
  const pane = 0.61 * w,
    hip = (w - pane) * 0.5;
  for (const yo of [y - 0.069, y + h + 0.118]) {
    box(x, yo, 0.293, pane + 0.129, 0.133, 0.538, trim);
    box(x, yo - 0.072, 0.282, pane + 0.217, 0.067, 0.591, base);
    for (const s of pair)
      box(x + s * (w + pane) * 0.25, yo, 0.318, Math.hypot(hip, depth) + 0.089, 0.168, 0.119, trim, 0, s * Math.atan2(depth, hip));
  }
  const height = h - 0.083;
  box(x, sill + height * 0.5, 0.489, pane, height, 0.086, bright ? lit(0xf0ad66, 0.248) : glass);
  for (const s of pair) {
    box(x + pane * 0.5 * s, sill + height * 0.5, 0.536, 0.083, height + 0.168, 0.079, base);
    box(x + pane * 0.235 * s, sill + height * 0.5, 0.53, 0.041, height, 0.051, trim);
    k.at(x + s * (pane + hip) * 0.5, sill, 0.312, s * Math.atan2(depth, hip), () => {
      const a = Math.hypot(hip, depth);
      box(0, height * 0.5, 0, a, height, 0.046, bright ? lit(0xd08349, 0.281) : glass);
      box(0, height * 0.655, 0.039, a, 0.047, 0.054, trim);
      for (const t of pair) box(0, height * (t + 1) * 0.5, 0.022, a + 0.066, 0.087, 0.088, trim);
    });
    beam([x + s * w * 0.436, y - 0.278, 0.112], [x + s * w * 0.31, y - 0.079, 0.48], 0.083, base);
    if (bright) box(x + s * pane * 0.371, y + height * 0.51, 0.537, pane * 0.161, height, 0.023, 0xe8cda5, 0, 0, s * 0.047);
  }
  for (const v of [0.119, 0.648, 1]) box(x, sill + v * height, 0.562, pane + 0.061, 0.047, 0.055, trim);
  if (bright) {
    k.gleam(x, y + 0.479, 0.556, 0.664);
    k.pole(x, y + 0.311, 0.538, 0.021, 0.353, bronze);
    k.ball(x, y + 0.486, 0.554, 0.144, 0.101, 0.049, lit(0xffd06f, 0.553));
  }
}

const bronze = 0xad7641;
export function mansard(k, w, d, h, c, style = 0) {
  const { box, grade, at, pole } = k;
  const top = [0x40495c, 0x47605f, 0x535161][style % 3],
    slope = 0.944,
    high = 1.688;
  grade(2, () => {
    box(0, h + 0.761, -d * 0.5, w - 0.083, 1.533, d - 1.927, shingle(top));
    for (const s of pair) box(0, h + 0.791, -d * 0.5 + s * (d * 0.5 - 0.369), w + 0.133, 0.121, 2.172, shingle(top), s * slope);
    box(0, h + high, -d * 0.5, w + 0.091, 0.146, d - 2.082, top);
    box(0, h + 0.045, 0.094, w + 0.145, 0.199, 0.459, c);
    box(0, h - 0.066, 0.073, w + 0.091, 0.087, 0.334, 0x8b7b69);
    const x = (style % 2 ? 1 : -1) * w * 0.311;
    box(x, h + 1.835, -d * 0.66, 0.712, 1.571, 0.633, blockwork(0x995041));
    box(x, h + 2.549, -d * 0.66, 0.816, 0.203, 0.733, c);
    for (const t of pair) pole(x + t * 0.168, h + 2.783, -d * 0.66, 0.128, 0.343, 0xb66943);
  });
  for (const t of pair)
    at(w * 0.248 * t, h + 0.31, -0.004, 0, () => {
      box(0, 0.419, -0.394, 1.046, 0.975, 0.782, c);
      sash(k, 0, 0.035, 0.071, 0.734, 0.765, 0xf1d6ad, 'loft', t === 1 ? style % 2 : style % 3 === 1, style);
      k.ridge(0, 0.882, -0.333, 1.172, 0.39, 0.908, 0x785442);
      for (const s of pair) box(s * 0.299, 1.077, -0.359, 0.819, 0.081, 1.072, top, 0, 0, -s * 0.592);
    });
}

export function pediment(k, w, h, c, trim, high = 0.756) {
  const half = w * 0.5,
    pitch = Math.atan2(high, half);
  k.ridge(0, h, 0.117, w, high, 0.318, c);
  k.box(0, h, 0.214, w + 0.096, 0.134, 0.37, trim);
  for (const s of pair) k.box(s * w * 0.251, h + high * 0.5, 0.211, Math.hypot(high, half) + 0.217, 0.117, 0.457, trim, 0, 0, -s * pitch);
}

export function projecting(k, x, y, face, accent = green) {
  const { box, beam, pole, ball } = k;
  box(x, y + 0.421, 0.68, 0.052, 0.066, 1.261, iron);
  box(x, y + 0.377, 0.119, 0.151, 0.678, 0.083, iron);
  beam([x, y + 0.646, 0.121], [x, y + 0.401, 0.753], 0.039, iron);
  ball(x, y + 0.421, 1.344, 0.062, 0.063, 0.063, brass);
  for (const s of pair) pole(x, y + 0.274, 0.793 + s * 0.216, 0.014, 0.341, brass);
  k.at(x, y - 0.126, 0.791, PI * 0.5, () => {
    pole(0, 0, 0, 0.459, 0.068, bronze, PI / 2);
    pole(0, 0, 0, 0.423, 0.073, accent, PI / 2);
    for (const s of pair)
      k.at(0, 0, 0.041 * s, s === 1 ? 0 : PI, () => {
        if (face === 'loaf') {
          ball(0, 0, 0.019, 0.328, 0.187, 0.054, gold, 0, 0, 0.174);
          for (let i = -1; i <= 1; i++) box(i * 0.134, 0.024 + 0.029 * i, 0.061, 0.043, 0.171, 0.026, paper, 0, 0, 0.618);
        } else if (face === 'book') {
          for (const t of pair) {
            box(0.141 * t, -0.027, 0.016, 0.296, 0.373, 0.039, red, 0, 0, 0.159 * t);
            box(0.126 * t, 0.009, 0.047, 0.237, 0.295, 0.039, paper, 0, 0, 0.159 * t);
            for (let i = -1; i <= 1; i++) box(0.124 * t, 0.029 + 0.046 * i, 0.081, 0.148, 0.014, 0.013, dark, 0, 0, 0.159 * t);
          }
        } else if (face === 'tea') {
          pole(0.167, 0, 0.014, 0.111, 0.043, paper, PI / 2);
          pole(0.176, 0, 0.04, 0.073, 0.041, accent, PI / 2);
          ball(-0.039, -0.008, 0.052, 0.219, 0.146, 0.045, paper);
          box(-0.031, 0.049, 0.051, 0.431, 0.156, 0.051, paper);
          box(-0.014, -0.179, 0.021, 0.512, 0.047, 0.047, paper);
          k.line(
            [
              [-0.096, 0.159, 0.034],
              [-0.144, 0.216, 0.034],
              [-0.081, 0.31, 0.034],
            ],
            0.016,
            gold,
          );
        } else if (face === 'post') {
          box(0, 0, 0.021, 0.547, 0.357, 0.037, paper);
          for (const t of pair) beam([0.241 * t, 0.153, 0.056], [0, -0.052, 0.056], 0.032, accent);
        } else if (face === 'sweet') {
          pole(0, 0, 0.019, 0.199, 0.038, paper, PI / 2);
          for (const t of pair)
            for (let i = 0; i < 4; i++) box(t * (0.198 + i * 0.033), 0, 0.013, 0.053, 0.109 + i * 0.038, 0.067, 0xe67667);
        } else {
          for (const t of pair) {
            pole(t * 0.167, 0, 0.014, 0.156, 0.038, paper, PI / 2);
            pole(t * 0.167, 0, 0.029, 0.111, 0.038, accent, PI / 2);
          }
          box(0, 0.043, 0.042, 0.109, 0.043, 0.031, paper);
        }
        for (let j = 0; j < 8; j++) {
          const a = (j * PI) / 4;
          ball(Math.sin(a) * 0.392, Math.cos(a) * 0.392, 0.014, 0.018, 0.018, 0.017, pine);
        }
      });
  });
}

export function sandwich(k, x, y, z, title, turn = 0, paint = green) {
  k.at(x, y, z, turn, () => {
    for (const s of pair) k.box(0, 0.427, 0.144 * s, 0.608, 0.897, 0.053, pine, -s * 0.302);
    k.box(0, 0.494, 0.165, 0.547, 0.688, 0.041, paint, -0.302);
    k.box(0, 0.864, 0, 0.671, 0.065, 0.093, wood);
    for (const s of pair) k.box(s * 0.269, 0.421, 0.034, 0.024, 0.044, 0.399, brass);
    for (let i = 0; i < 4; i++) k.box(0, 0.31 + i * 0.059, 0.253 - 0.018 * i, 0.311 + (i % 2) * 0.091, 0.016, 0.016, paper, -0.302);
    nameplate(k, title, 0, 0.654, 0.157, 0.066, paper);
    k.box(0, 0.208, 0.291, 0.419, 0.028, 0.019, gold, -0.302);
  });
}

export function hangingBaskets(k, x, y, z, c = red) {
  for (const s of pair) k.beam([x, y + 0.557, z], [x + s * 0.214, y + 0.098, z], 0.012, iron);
  k.pole(x, y, z, 0.222, 0.19, 0x80503d);
  k.pole(x, y + 0.091, z, 0.245, 0.041, brass);
  for (let j = 0; j < 10; j++) {
    const a = PI * j * 0.2;
    k.ball(x + 0.205 * Math.sin(a), y + 0.147, z + 0.206 * Math.cos(a), 0.137, 0.133, 0.129, 0x529040);
    k.ball(x + 0.235 * Math.sin(a), y + 0.073 + 0.174 * k.random(), z + 0.224 * Math.cos(a), 0.091, 0.081, 0.088, c);
    if (j % 2 === 0) k.ball(x + 0.244 * Math.sin(a), y - 0.037, z + 0.241 * Math.cos(a), 0.101, 0.223, 0.09, 0x49814c, 0.232, a);
  }
}

// A sagging cord strung between shopfronts; flags and enamel light shades
// have a common suspension, but move about their own hanging point.
export function festoon(k, ctx, s, h, palette, dip = 0.892) {
  const p = ctx.road.at(s),
    width = ctx.road.width(s) + 2.81,
    n = 18;
  k.at(p.x, p.y, p.z, p.yaw, () => {
    let last;
    for (let i = 0; i <= n; i++) {
      const x = width * (i / n - 0.5),
        v = h - (dip * 4 * i * (n - i)) / n / n;
      if (last) k.beam(last, [x, v, 0], 0.014, iron);
      last = [x, v, 0];
      if (i === 0 || i === n) continue;
      if (i % 2 === 1 && palette) {
        const c = palette[(i >> 1) % palette.length];
        k.hinge(
          x,
          v,
          0,
          0,
          (o, f) => {
            o.rotation.z = PI;
            o.rotation.x = 0.267 * Math.sin(i * 0.71 + 1.77 * f.time);
          },
          () => {
            k.ridge(0, 0, 0, 0.346, 0.404, 0.027, c);
            k.box(0, 0, 0, 0.352, 0.038, 0.042, pine);
          },
        );
      } else {
        k.pole(x, v - 0.065, 0, 0.011, 0.135, iron);
        k.ball(x, v - 0.145, 0, 0.064, 0.079, 0.066, lit(0xffcd67, 0.919));
        if (i % 4 === 0) k.gleam(x, v - 0.144, 0, 0.423);
      }
    }
  });
}

// The visitor sees the end of a terrace long before its front. These
// returns follow the actual plot width, including the tight bend by Press.
export function shopEnd(k, w, kind) {
  const { at, box, beam, ball } = k;
  const side = kind === 'bank' ? -1 : 1,
    press = kind === 'press',
    copy = kind === 'copies',
    trim = copy ? 0xe8c999 : 0xffda9e,
    enamel = press ? 0x21484f : copy ? 0x28405c : 0x33645d,
    h = press ? 7.79 : copy ? 5.029 : 5.115;
  at(side * w * 0.5, 0, -2.215, (side * PI) / 2, () => {
    // Both a side entrance off the pavement and a proper masonry reveal.
    const x = -0.773;
    at(x, 0.043, 0.064, 0, () => {
      door(k, 0, 0.035, enamel, 1.164, 0, true);
      for (const t of pair) {
        box(t * 0.606, 1.086, 0.11, 0.093, 2.193, 0.269, trim);
        box(t * 0.614, 2.144, 0.143, 0.174, 0.174, 0.312, trim);
      }
      for (let j = 0; j < 2; j++) box(0, -0.017 - j * 0.071, 0.178 + 0.291 * j, 1.491 + 0.184 * j, 0.123, 0.349, 0xc39b72);
      box(0, 2.301, 0.231, 1.688, 0.104, 0.827, iron, 0.133);
      box(0, 2.222, 0.625, 1.731, 0.113, 0.091, enamel);
      for (const t of pair) beam([t * 0.618, 1.868, 0.146], [t * 0.618, 2.198, 0.586], 0.063, iron);
      // A warm hooded light under the door canopy.
      box(0, 2.204, 0.383, 0.453, 0.094, 0.213, lit(0xffc96b, 0.803));
      for (const t of pair) box(t * 0.196, 2.196, 0.384, 0.026, 0.141, 0.223, brass);
    });
    sash(k, 0.72, 3.173, 0.101, 1.036, 1.226, trim, 'landing', !copy, 2);
    for (const [u, y] of [
      [0.691, 0.89],
      [-0.871, 3.17],
      [0.72, 3.17],
    ]) {
      box(u, y - 0.068, 0.143, 1.262, 0.131, 0.316, trim);
      box(u, y + (y < 2 ? 1.16 : 1.302), 0.133, 1.263, 0.163, 0.167, trim);
      for (const t of pair) box(u + t * 0.394, y - 0.164, 0.132, 0.107, 0.178, 0.166, wood);
    }
    box(0, 2.691, 0.067, 4.468, 0.14, 0.176, trim);
    box(0, 2.566, 0.037, 4.441, 0.083, 0.121, enamel);
    box(0, h - 0.249, 0.076, 4.533, 0.161, 0.228, enamel);
    for (const t of pair) {
      box(t * 2.054, 2.371, 0.051, 0.176, 4.551, 0.162, trim);
      for (let i = 0; i < 6; i++) box(t * 2.022, 0.661 + 0.724 * i, 0.132, 0.241, 0.187, 0.071, trim);
    }
    box(0.694, 0.714, 0.271, 1.281, 0.243, 0.327, wood);
    box(0.694, 0.827, 0.433, 1.353, 0.069, 0.094, pine);
    for (let j = 0; j < 8; j++) {
      const a = j * 1.74;
      ball(0.142 + j * 0.157, 0.906 + 0.054 * Math.sin(a), 0.303, 0.135, 0.184, 0.137, 0x5b8343, 0.07, a, 0.125);
      ball(0.128 + j * 0.161, 1.006 + 0.059 * Math.sin(a), 0.396, 0.083, 0.092, 0.089, j % 3 ? 0xcb5042 : 0xffba62);
    }
    for (let i = 0; i < 17; i++) {
      const a = i * 0.931,
        u = 1.624 + 0.132 * Math.sin(a);
      ball(u, 0.124 + i * 0.213, 0.151, 0.207, 0.266, 0.096, i % 3 ? 0x577538 : 0x6b8f41, 0.118, 0.157, i % 2 ? 0.547 : -0.34);
      if (i % 2 === 0) ball(u - 0.127, 0.088 + i * 0.209, 0.235, 0.151, 0.194, 0.102, 0x749047, -0.1, 0.22, 0.357);
    }
    if (press) at(0, 6.101, 0, 0, () => pressMark(k));
    if (copy) {
      for (const s of pair) box(s * 0.718, 5.109, -0.107, 1.078, 0.328, 0.317, 0xb48c62);
      box(0, 5.246, -0.129, 1.275, 0.677, 0.338, trim);
      box(0, 5.316, 0.078, 1.117, 0.482, 0.103, enamel);
      nameplate(k, 'COPIES', 0, 5.32, 0.143, 0.137, paper);
    }
  });
}

// A signwriter's quill with a carved nib and gilt flourishes, set between
// two enamel shades. Only the projecting lamps catch the last of the sun.
function pressMark(k) {
  const { box, ball, pole, beam } = k;
  const oldGold = 0xcf925a,
    bone = 0xffd9a1,
    ink = 0x285054;
  box(0, 0, 0.061, 4.106, 2.379, 0.133, oldGold);
  box(0, 0, 0.134, 3.963, 2.241, 0.053, ink);
  for (const s of pair) {
    box(1.87 * s, 0, 0.181, 0.033, 2.034, 0.024, bone);
    for (const t of pair) {
      box(s * 0.934, t * 1.014, 0.181, 1.913, 0.034, 0.032, bone);
      pole(1.867 * s, t * 1.017, 0.192, 0.109, 0.055, oldGold, PI / 2);
    }
    for (let j = 0; j < 3; j++) box(s * 1.271 - j * 0.082 * s, 0.377 + j * 0.103, 0.19, 0.704 - j * 0.155, 0.044, 0.037, oldGold);
    const x = 1.184 * s;
    k.line(
      [
        [x, 1.172, 0.073],
        [x, 1.379, 0.254],
        [x, 1.384, 0.612],
        [x, 1.228, 0.776],
      ],
      0.028,
      iron,
    );
    pole(x, 1.16, 0.774, 0.212, 0.108, iron);
    ball(x, 1.1, 0.774, 0.158, 0.117, 0.149, lit(0xffd577, 0.85));
  }
  nameplate(k, 'PRESS', 0, -0.381, 0.182, 0.49, bone);
  beam([-0.596, 0.121, 0.217], [0.623, 0.901, 0.217], 0.055, bone);
  for (let i = 0; i < 7; i++) {
    const x = -0.391 + i * 0.14,
      y = 0.268 + i * 0.089;
    const a = 0.217 * Math.sin(0.327 * i + 0.348);
    beam([x, y, 0.216], [x - 0.022, y + a, 0.213], 0.087, oldGold);
    beam([x, y, 0.214], [x + a, y + 0.017, 0.213], 0.079, bone);
  }
}
