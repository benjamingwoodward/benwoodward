// Small performances on the open road. Set the front step relative to the
// carriageway. Foundations continue under it to meet the sloping ground.
import { block, pair, lit, stone, siding, shingle } from '../streets/kit.js';
import { dark, iron, paper, pine, wood, brass, flowers } from '../streets/goods.js';
import { nameplate } from '../streets/houses.js';

export const ink = 0x253746,
  sea = 0x25696d,
  wine = 0x883b39,
  chalk = 0xe6dcc5,
  spruce = 0x324e46;
export function scene(ctx, title, s, offset, yaw, draw) {
  const p = ctx.road.at(s, offset);
  block(
    ctx,
    title,
    (k) =>
      k.at(p.x, p.y + 0.1, p.z, p.yaw - (Math.sign(offset) * Math.PI) / 2 + yaw, () => {
        k.yard = (w, d) => {
          const c = k.point(),
            u = k.point(1, 0, 0).sub(c);
          (ctx.yards ??= []).push({ at: c.toArray(), ax: u.toArray(), w, d });
        };
        draw(k);
      }),
    3,
  );
}

export function plinth(k, w, d, h = 1.7) {
  const { box, grade, solid } = k;
  k.yard(w, d);
  box(0, -h / 2, 0, w, h, d, stone(0x776e65));
  box(0, -0.09, 0, w + 0.12, 0.156, d + 0.11, 0xb4a394);
  grade(0, () => {
    for (let j = 0; j < Math.ceil(w / 0.44); j++) {
      const n = Math.ceil(w / 0.44);
      box(w * ((j + 0.5) / n - 0.5), -0.011, 0, w / n - 0.014, 0.023, d + 0.118, j % 4 === 1 ? 0xd1bfab : 0xc4b39f);
    }
  });
  solid(0, -h + 0.02, 0, w, d, h + 0.07, 'stone');
}

// An enamel fascia with gilt pinstriping, recessed lettering and its own
// gooseneck downlight. Angle the blade towards the approaching driver.
export function fascia(k, word, x, y, z, w, c, serif = true) {
  const { box, at, beam, grade, gleam } = k;
  at(x, y, z, 0, () => {
    const h = Math.min(0.87, w * 0.26);
    box(0, 0, 0, w + 0.112, h + 0.08, 0.143, dark);
    box(0, 0, 0.066, w, h, 0.064, c);
    for (const s of pair) {
      box(0, s * (h / 2 - 0.049), 0.101, w - 0.072, 0.021, 0.01, brass);
      box(s * (w / 2 - 0.045), 0, 0.101, 0.021, h - 0.092, 0.01, brass);
    }
    nameplate(
      k,
      word,
      0,
      0,
      0.109,
      Math.min(h * 0.58, (w - 0.31) / (word.length * (serif ? 1.19 : 1.02))),
      paper,
      serif,
    );
    grade(0, () => {
      for (const s of pair) {
        const u = w * s * 0.34;
        beam([u, h * 0.5, -0.062], [u, h * 0.5 + 0.27, 0.27], 0.035, iron);
        box(u, h * 0.5 + 0.24, 0.24, 0.25, 0.089, 0.25, iron);
        box(u, h * 0.5 + 0.18, 0.236, 0.211, 0.04, 0.206, lit(0xffd29f, 0.46));
        gleam(u, h * 0.5 + 0.17, 0.24, 0.36);
      }
    });
  });
}

export function windowPane(k, x, y, z, w, h, frame = chalk, glow = 0.42) {
  k.box(x, y, z, w + 0.16, h + 0.148, 0.1, dark);
  k.box(x, y, z + 0.04, w, h, 0.065, lit(0xffca81, glow));
  for (const s of [-1, 0, 1]) {
    k.box(x + s * w * 0.5, y, z + 0.092, 0.05, h + 0.09, 0.043, frame);
    k.box(x, y + s * h * 0.5, z + 0.092, w + 0.07, 0.053, 0.047, frame);
  }
  k.box(x, y - h * 0.5 - 0.072, z + 0.07, w + 0.259, 0.135, 0.25, frame);
}

// Open front, visible rafters and a solid back wall from the return road.
export function shed(k, w, d, h, paint, roof = ink, open = 0) {
  const { box, grade, beam, solid, gleam } = k;
  plinth(k, w + 0.65, d + 0.97, 2.62);
  solid(0, -0.28, -0.08, w, d, h + 0.27, 'wood');
  box(0, h * 0.5, -d * 0.5, w, h, 0.143, siding(paint));
  k.at(0, 0, -d * 0.5 - 0.09, Math.PI, () => {
    for (const u of [-1, 0, 1]) windowPane(k, u * w * 0.31, 1.719, 0, w * 0.186, 1.298, chalk, 0.43 + 0.13 * u);
    box(0, 0.271, 0, w, 0.573, 0.17, stone(0xa58b72));
    box(0, h - 0.378, 0, w, 0.098, 0.139, pine);
    grade(0, () => {
      for (let i = -6; i <= 6; i++) box((w * i) / 13, h - 0.198, 0.07, 0.126, 0.329, 0.147, dark);
    });
  });
  for (const s of pair) {
    if (s !== open) box(s * (w / 2 - 0.077), h * 0.5, -0.33, 0.14, h, d - 0.64, siding(paint));
    else {
      box(s * (w / 2 - 0.077), 0.338, -0.33, 0.14, 0.676, d - 0.64, siding(paint));
      box(s * (w / 2 - 0.077), h * 0.5, -d * 0.5, 0.168, h, 0.168, paint);
      box(s * (w / 2 - 0.077), h - 0.186, 0, 0.157, 0.372, d, paint);
      beam([s * (w / 2 - 0.08), h - 0.66, d * 0.5], [s * (w / 2 - 0.08), h, d * 0.5 - 0.82], 0.118, paint);
    }
    box(s * (w / 2 - 0.08), h * 0.5, d * 0.5, 0.17, h, 0.17, paint);
    beam([s * (w / 2 - 0.077), h - 0.66, d * 0.5], [s * (w / 2 - 0.74), h, d * 0.5], 0.118, paint);
    box(s * (w / 2 - 0.08), 0.28, d * 0.5, 0.234, 0.562, 0.234, stone(0x857567));
  }
  box(0, h - 0.113, d * 0.5, w, 0.236, 0.163, paint);
  box(0, h + 0.055, 0, w + 0.68, 0.16, d + 0.7, shingle(roof));
  box(0, h + 0.213, 0, w + 0.36, 0.21, d + 0.37, roof);
  box(0, h + 0.351, 0, w + 0.46, 0.11, d + 0.49, 0x90715c);
  box(0, h - 0.076, -0.01, w * 0.78, 0.055, 0.125, lit(0xffcb87, 0.56));
  gleam(0, h - 0.1, 0.02, 1.4);
  grade(0, () => {
    for (let j = 0; j < 7; j++) box(((j - 3) * w) / 7, h - 0.027, 0.17, 0.086, 0.106, d + 0.29, wood);
    for (const s of pair) {
      box(s * (w / 2 + 0.04), h * 0.41, -d * 0.5, 0.088, h * 0.8, 0.089, iron);
      box(s * (w / 2 - 0.378), 0.14, d * 0.5 + 0.158, 0.523, 0.28, 0.431, dark);
      flowers(k, s * (w / 2 - 0.378), 0.28, d * 0.5 + 0.158, 0.46);
    }
  });
}
export function trestle(k, x, z, w, height = 0.87) {
  k.box(x, height - 0.051, z, w, 0.102, 0.88, pine);
  for (const s of pair) {
    const u = x + s * (w * 0.5 - 0.22);
    for (const a of pair) k.beam([u, 0, z + a * 0.423], [u, height, z + a * 0.158], 0.106, dark);
    k.box(u, 0.294, z, 0.081, 0.079, 0.75, wood);
  }
  k.box(x, 0.31, z, w - 0.23, 0.107, 0.084, dark);
}

// Long pitched roof with coloured barge boards. Gables face the lane,
// apart from the little lean-to used to shelter the plane.
export function gable(k, w, d, y, pitch, wall, roof, trim = chalk) {
  const { box, ridge, beam, grade } = k;
  const half = w / 2 + 0.24,
    high = half * pitch,
    angle = Math.atan(pitch);
  const long = half * Math.sqrt(1 + pitch * pitch);
  ridge(0, y, 0, w, w * 0.5 * pitch, d, siding(wall));
  box(0, y + high + 0.022, 0, 0.208, 0.146, d + 0.68, roof);
  for (const s of pair) {
    box(s * half * 0.5, y + high * 0.5, 0, long + 0.114, 0.146, d + 0.55, shingle(roof), 0, 0, -s * angle);
    for (const a of pair)
      beam(
        [s * (half + 0.064), y - 0.061, a * (d * 0.5 + 0.289)],
        [0, y + high + 0.024, a * (d * 0.5 + 0.289)],
        0.138,
        trim,
        0.082,
      );
    grade(0, () => {
      for (let j = 1; j < Math.ceil(long / 0.34); j++) {
        const u = (j * 0.34) / long;
        box(s * half * u, y + high * (1 - u) + 0.065, 0, 0.043, 0.057, d + 0.53, 0x786d66);
      }
    });
  }
}
export function cottage(k, w, d, h, paint, roof = ink) {
  const { box, solid } = k;
  box(0, -1.48, 0, w + 0.14, 3.01, d + 0.16, stone(0x857567));
  solid(0, -0.39, 0, w, d, h + 0.34, 'wood');
  box(0, h / 2, 0, w, h, d, siding(paint));
  box(0, 0.199, 0, w + 0.16, 0.391, d + 0.2, stone(0xa28d74));
  gable(k, w, d, h, 0.53, paint, roof);
  for (const s of pair) {
    for (const v of pair) {
      box(s * (w / 2 - 0.047), h * 0.5, (v * d) / 2, 0.17, h, 0.162, chalk);
      k.at((s * w) / 2, 0, v * d * 0.237, (s * Math.PI) / 2, () => windowPane(k, 0, 1.749, 0, 0.88, 1.32));
    }
    windowPane(k, s * w * 0.295, 1.612, d / 2, 1.03, 1.3);
    windowPane(k, s * w * 0.237, 1.71, -d / 2 - 0.19, 1.17, 1.37);
  }
  windowPane(k, 0, h + 0.46, d / 2, 0.61, 0.719);
  box(0, 1.14, d / 2 + 0.02, 1.22, 2.33, 0.159, chalk);
  box(0, 1.11, d / 2 + 0.098, 1.073, 2.22, 0.083, spruce);
  windowPane(k, 0, 1.547, d / 2 + 0.131, 0.607, 0.72);
  box(0.338, 0.884, d / 2 + 0.179, 0.085, 0.144, 0.12, brass);
  box(w * 0.247, h + 0.913, -d * 0.212, 0.616, 2.58, 0.565, stone(wine));
  box(w * 0.247, h + 2.18, -d * 0.212, 0.761, 0.213, 0.69, stone(0x916357));
}
