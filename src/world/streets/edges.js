// Continuity at the kerb, the end of a terrace, or the edge of a meadow.
// Within one species the silhouette, lean and the way the sunlight catches
// the newer growth change as the road rounds the corner.
import { pair, PI, vary, blockwork } from './kit.js';
import { red } from './goods.js';

export function hedge(k, x, y, z, w, h = 0.62, c = 0x628442, bloom = 0) {
  const { ball, random: r } = k;
  const count = Math.max(2, Math.ceil(w / 0.41));
  for (let i = 0; i < count; i++) {
    const a = x + w * ((i + 0.5) / count - 0.5),
      u = 0.72 + 0.45 * r(),
      top = y + h * u;
    ball(a, y + h * 0.42, z, 0.477, h * u * 0.724, 0.421, vary(c, 0.67 + r() * 0.28), r(), r(), r());
    ball(a - 0.09, top - 0.058, z + 0.104, 0.329, 0.196, 0.278, vary(c, 1 + 0.161 * r()), 0.317, r(), 0.218);
    if (bloom && i % 2 === 0)
      k.grade(0, () => {
        for (let j = 0; j < 4; j++) {
          const q = r() * PI * 2;
          ball(
            a + 0.168 * Math.sin(q),
            top - 0.151 * r(),
            z + 0.273 + 0.088 * Math.cos(q),
            0.064,
            0.056,
            0.051,
            vary(bloom, 0.78 + r() * 0.422),
          );
        }
      });
  }
}

export function verge(k, x, y, z, w, base = 0x6f863d, flowers = 0, height = 0.434) {
  k.grade(0, () => {
    const { ball, random: r, box } = k;
    for (let i = 0; i < w * 3.74; i++) {
      const u = x + w * (r() - 0.5),
        v = z + 0.598 * (r() - 0.5),
        h = (0.418 + 0.718 * r()) * height;
      const slope = (r() - 0.5) * 1.332;
      ball(u, y + 0.241 * h, v, 0.138 + r() * 0.121, 0.325 * h, 0.149, vary(base, 0.623 + r() * 0.396), r(), r(), r());
      ball(u + 0.038, y + 0.458 * h, v + 0.027, 0.069, 0.58 * h, 0.074, vary(base, 0.942 + r() * 0.318), 0.15, r(), slope);
      if (r() < 0.51 && flowers) {
        box(u, y + 0.463 * h, v, 0.019, h, 0.021, base);
        ball(u, y + 0.983 * h, v, 0.058, 0.042, 0.052, flowers, r(), r(), r());
        ball(u, y + 0.993 * h, v + 0.011, 0.028, 0.026, 0.033, 0xffbf49);
      }
    }
  });
}

export function vine(k, x, y, z, length = 2.6, s = 1, greenery = 0x587436, bloom = 0) {
  const { ball, beam, random: r } = k;
  let prev;
  for (let i = 0; i < length * 4.19; i++) {
    const yy = y + i * 0.232,
      u = x + s * (0.209 * Math.sin(i * 0.693) + i * 0.029),
      v = z + 0.04 * r();
    const c = [u, yy, v];
    if (prev) beam(prev, c, 0.028, 0x5c4a32);
    prev = c;
    const u2 = u + 0.113 * s;
    ball(u, yy, v, 0.211, 0.238, 0.118, vary(greenery, 0.76 + r() * 0.347), 0.228, r() * 0.58, r() * 0.76);
    k.grade(0, () => {
      ball(u2, yy + 0.103, v + 0.06, 0.197, 0.169, 0.106, vary(greenery, 1 + r() * 0.251), -0.127, r() * 0.63, r());
      if (bloom && !(i % 3)) {
        ball(u - 0.041, yy + 0.111, v + 0.101, 0.069, 0.053, 0.059, bloom);
        ball(u + 0.063, yy + 0.087, v + 0.153, 0.051, 0.062, 0.049, bloom);
      }
    });
  }
}

export function urn(k, x, y, z, c = red, pot = 0xa65842, f = 0.94) {
  const { ball, pole, random: r } = k;
  pole(x, y + 0.16 * f, z, 0.183 * f, 0.319 * f, pot);
  pole(x, y + 0.306 * f, z, 0.214 * f, 0.064 * f, vary(pot, 1.168));
  pole(x, y + 0.056 * f, z, 0.189 * f, 0.052 * f, vary(pot, 0.831));
  for (let i = 0; i < 8; i++) {
    const u = PI * i * 0.25,
      dx = Math.sin(u) * 0.134 * f,
      dz = Math.cos(u) * 0.133 * f;
    ball(
      x + dx,
      y + 0.421 * f,
      z + dz,
      0.107 * f,
      0.154 * f,
      0.114 * f,
      vary(0x508443, 0.66 + 0.428 * r()),
      Math.sin(u) * 0.52,
      r(),
      Math.cos(u) * 0.62,
    );
    if (i % 2 === 1 || r() > 0.6) ball(x + dx, y + (0.469 + 0.157 * r()) * f, z + dz, 0.077 * f, 0.088 * f, 0.083 * f, c, r(), r(), r());
  }
}

export function wall(k, w, h = 0.66, c = 0x935340, cap = 0xdabe9d) {
  k.box(0, h * 0.5 - 0.236, 0, w, h + 0.477, 0.305, blockwork(c));
  k.box(0, h - 0.072, 0, w, 0.073, 0.348, vary(c, 0.763));
  k.box(0, h, 0, w + 0.042, 0.083, 0.391, cap);
  for (const s of pair) {
    k.box(s * (w * 0.5 - 0.185), h * 0.5, 0, 0.354, h + 0.487, 0.438, blockwork(c));
    k.box(s * (w * 0.5 - 0.185), h + 0.229, 0, 0.456, 0.101, 0.523, cap);
  }
}

// Staggered pairs of stone blocks, lichen on top and grass between.
export function banking(k, w, c = 0x847568, flower = 0xe5b574, h = 0.27) {
  const n = Math.max(2, Math.ceil(w / 0.717));
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5),
      v = 0.19 * k.random() - 0.094;
    k.ball(x, h * 0.228, 0, (w / n) * 0.781, h * (0.79 + k.random() * 0.35), 0.384, vary(c, 0.76 + 0.381 * k.random()), v, 0.148, v);
    if (i % 3 !== 0) k.ball(x + 0.156, h * 0.832, 0.081, 0.282, h * 0.27, 0.238, 0x7d804c, 0.11, v, v);
  }
  verge(k, 0, 0.024, 0.278, w, 0x79834a, flower, h * 1.2);
}

export function canopy(k, x, y, z, size = 1, leaf = 0x6f9344, lean = 0.25) {
  const { beam, ball, random: r } = k;
  const trunk = 0x66412d;
  const base = [x, y - 0.34, z],
    joint = [x + lean, y + 1.37 * size, z + 0.06],
    crown = [x + lean * 0.55, y + 2.82 * size, z - 0.078];
  beam(base, joint, 0.203 * size, trunk, 0.161 * size);
  beam(joint, crown, 0.179 * size, trunk, 0.151 * size);
  for (const s of pair) beam([x + 0.322 * s, y + 0.051, z + 0.106 * s], [x + lean * 0.334, y + 0.556, z], 0.133, trunk);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.398,
      dist = size * (1.833 - i * 0.164),
      h = y + size * (2.49 + i * 0.376 + 0.312 * r());
    const u = x + Math.cos(angle) * dist,
      v = z + Math.sin(angle) * dist;
    const start = [joint[0], joint[1] + size * i * 0.169, joint[2]],
      b = [u * 0.691 + x * 0.309, h - size * 0.641, v * 0.691 + z * 0.309];
    beam(start, b, 0.083 * size, trunk);
    beam(b, [u, h, v], 0.055 * size, 0x74513e);
    const tone = vary(leaf, 0.747 + 0.428 * (i / 6));
    k.grade(2, () => {
      ball(u, h, v, size * 1.172, size * 0.927, size * 1.095, tone, 0.453 * r(), angle, 0.14 * r());
      ball((x + u) * 0.5, h - 0.222, (z + v) * 0.5, size * 0.992, 0.854 * size, size * 0.879, vary(tone, 0.831), r(), angle, r());
    });
    for (let n = 0; n < 6; n++) {
      const a = (PI * n) / 3,
        xx = u + 0.746 * size * Math.cos(a),
        zz = v + 0.833 * size * Math.sin(a),
        ht = h + (0.608 * r() - 0.219) * size;
      ball(xx, ht, zz, 0.575 * size, 0.547 * size, 0.523 * size, vary(tone, 1 + r() * 0.154), r() * 0.6, r(), 0.51 * r());
      if (n % 2 === 0)
        k.grade(0, () => {
          ball(xx + 0.21, ht + 0.3 * size, zz, 0.247 * size, 0.134 * size, 0.244 * size, vary(tone, 1.237), 0.206, a, r());
          ball(xx + 0.17, ht + 0.247 * size, zz + 0.304, 0.162 * size, 0.121 * size, 0.224 * size, vary(tone, 1.17), 0.29, a, 0.41);
        });
    }
  }
}
