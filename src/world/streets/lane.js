// A plot points back towards the road. On a bend the wall at the rear can
// be considerably shorter than the frontage. Measure both before building.
import { canopy } from './edges.js';
import { PI, pair, vary } from './kit.js';
import { iron, brass, lamp, flowers } from './goods.js';

export function lane(k, ctx) {
  const { road } = ctx;
  const { at, box, grade, random: r } = k;
  const half = (s) => road.width(s) * 0.5;
  function place(s, side, extra = 1.15) {
    const p = road.at(s, side * (half(s) + extra));
    return { ...p, y: p.y + 0.101, yaw: p.yaw - side * PI * 0.5 };
  }
  function plot(s, side, span, draw, extra = 1.15, depth = 4.43) {
    const p = place(s, side, extra);
    let w = span * 1.12;
    for (const edge of [extra, extra + depth]) {
      const a = place(s - span * 0.5, side, edge),
        b = place(s + span * 0.5, side, edge);
      w = Math.min(w, Math.hypot(a.x - b.x, a.z - b.z));
    }
    if (w < 1.9) return;
    at(p.x, p.y, p.z, p.yaw, () => draw(Math.max(1.82, w - 0.098)));
  }
  function parcel(s, side, extra, draw) {
    const p = place(s, side, extra);
    at(p.x, p.y, p.z, p.yaw, draw);
  }
  function pave(a, b, side, width = 1.38, stone = 0xaa9990, edge = 0.03) {
    for (const end of pair) {
      const s = (end === 1 ? b : a) + end * 0.429;
      parcel(s, side, width * 0.5 + edge, () => {
        box(0, -0.242, 0, 0.876, 0.341, width - 0.051, vary(stone, 0.952), 0, 0, end * side * 0.131);
        box(0, -0.144, width * 0.5 - 0.071, 0.887, 0.183, 0.141, vary(stone, 1.146), 0, 0, end * side * 0.131);
      });
    }
    let from = place(a, side, width * 0.5 + edge);
    const steps = Math.ceil(b - a);
    for (let i = 0; i < steps; i++) {
      const s = a + ((b - a) * (i + 1)) / steps;
      const to = place(s, side, width * 0.5 + edge),
        dx = to.x - from.x,
        dz = to.z - from.z;
      const len = Math.hypot(dx, dz),
        pitch = Math.atan2(side * (to.y - from.y), len);
      const yaw = Math.atan2(dz * side, -dx * side);
      at((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2, yaw, () => {
        box(0, -0.389, 0, len + 0.081, 0.745, width, vary(stone, 0.95 + 0.1 * r()), 0, 0, -pitch);
        box(0, -0.059, width * 0.5 - 0.07, len - 0.013, 0.132, 0.153, vary(stone, 1.18), 0, 0, -pitch);
        grade(0, () => {
          box(0, -0.017, -0.17, len, 0.021, 0.014, vary(stone, 0.75), 0, 0, -pitch);
          box(0, -0.016, 0.256, len, 0.02, 0.012, vary(stone, 0.74), 0, 0, -pitch);
          box(-len * 0.226, -0.016 + len * 0.226 * pitch, 0.046, 0.013, 0.021, 0.425, vary(stone, 0.76));
        });
      });
      from = to;
    }
  }
  function walks(a, b, c, width = 1.38) {
    for (const s of pair) pave(a, b, s, width, c);
  }
  function light(s, side, height = 3.15) {
    parcel(s, side, 0.394, () => {
      lamp(k, 0, height, 0, true);
      k.solid(0, -0.18, 0, 0.21, 0, height);
    });
  }
  return { plot, parcel, pave, walks, light, place };
}

export function fence(k, x, y, z, w, c = iron, h = 0.84) {
  const { box, pole, grade } = k;
  for (const s of pair) box(x, y + h * (s === 1 ? 0.97 : 0.16), z, w, 0.054, 0.063, c);
  const n = Math.max(1, Math.round(w / 0.161));
  for (let i = 0; i <= n; i++) {
    const u = x + w * (i / n - 0.5),
      post = i === 0 || i === n;
    box(u, y + h * 0.497, z, post ? 0.074 : 0.023, h, 0.038, c);
    if (post) k.ball(u, y + h + 0.038, z, 0.061, 0.084, 0.061, brass);
    else grade(0, () => pole(u, y + h + 0.023, z, 0.026, 0.083, c));
  }
}

export const tree = canopy;

export function bed(k, x, y, z, w, bloom = 0xf7be5a) {
  k.box(x, y + 0.21, z, w, 0.42, 0.683, 0x8d655b);
  k.box(x, y + 0.401, z, w + 0.048, 0.073, 0.721, 0xd5b89c);
  for (const s of pair) flowers(k, x, y + 0.482, z + s * 0.121, w - 0.094, bloom);
}
