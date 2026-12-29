// The supports are located in metres along the road, as are the deck, ironwork
// and lamps. The arch seen from below is the one the visitor drives over later.
import { workshop, choose, glow, lerp, move, mix, seeds, sides, tau } from './studio.js';

const chalk = 0xe3cfad,
  limestone = 0xae9482,
  violet = 0x79677a,
  brick = 0x95504b,
  blue = 0x3a505a,
  soot = 0x373947,
  brass = 0xc2944a,
  cream = 0xffedc5,
  rust = 0xb84835,
  oak = 0x86543c;
const rock = [0x8a7a78, 0x927d78, 0xa68d7a, 0x947771, 0x786877];
const wood = [0xa56946, 0xa36e51, 0x975e47, 0x96553c, 0x835344, 0xaa7659];
const blocks = [0xc9ad8c, 0xc5a994, 0xbe9b85, 0xb49380];

function span(road) {
  const width = (s) => road.width(s) * 0.5;
  function at(s, side, h) {
    const { x, y, z } = road.at(s, side);
    return [x, y + h, z];
  }
  const edge = (s, e, offset, h) => at(s, e * (width(s) + offset), h);
  function strip(b, a, c, l, r, h, d, tint) {
    b.skin(
      [a, c].map((t) => [at(t, l, h), at(t, r, h), at(t, r, d), at(t, l, d)]),
      tint,
    );
  }
  return { width, at, edge, strip };
}

function lantern(b, base, tall) {
  const p = (h) => move(base, 0, h, 0);
  if (tall) {
    b.profile(
      base,
      [
        [0, 0.19],
        [0.12, 0.19],
        [0.19, 0.135],
        [0.61, 0.107],
        [0.74, 0.072],
        [2.69, 0.054],
      ],
      blue,
      6,
    );
    b.profile(
      base,
      [
        [0.62, 0.15],
        [0.71, 0.15],
        [0.78, 0.083],
      ],
      brass,
      6,
    );
    b.profile(
      base,
      [
        [2.53, 0.07],
        [2.61, 0.157],
        [2.71, 0.173],
      ],
      brass,
      6,
    );
  }
  const low = tall ? 2.7 : 0;
  b.profile(
    p(low),
    [
      [0, 0.21],
      [0.07, 0.21],
      [0.45, 0.28],
      [0.57, 0.32],
      [0.8, 0.07],
      [0.91, 0],
    ],
    (i) => [soot, glow(0xffc566), brass, blue, brass, brass][i],
    6,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6,
      u = Math.sin(a),
      v = Math.cos(a);
    b.rod(move(p(low), u * 0.21, 0.06, v * 0.21), move(p(low), u * 0.281, 0.454, v * 0.281), 0.019, soot, 3);
  }
}

// Laying the road in short swept sections keeps the lane edges and the surface
// under all four tyres aligned through the downhill bends in the timber pier.
function surface(road, a, z, timber, b) {
  const { at, edge, width } = span(road),
    rand = seeds(2735);
  const count = Math.ceil((z - a + 2) / (timber ? 0.237 : 0.5));
  for (let j = 0; j < count; j++) {
    const A = lerp(a - 1, z + 1, j / count),
      B = lerp(a - 1, z + 1, (j + 1) / count);
    const line = (c, h, l, r) => b.face(c, at(A, l, h), at(A, r, h), at(B, r, h), at(B, l, h));
    const w = width(A),
      sign = timber ? 0.49 : 0.57;
    b.skin(
      [A, B].map((s) => [edge(s, -1, sign, 0.006), edge(s, 1, sign, 0.006), edge(s, 1, sign, -0.265), edge(s, -1, sign, -0.265)]),
      (_, side) => (side === 0 ? (timber ? choose(rand, wood) : 0x756c70) : side === 2 ? soot : timber ? oak : limestone),
    );
    if (timber) {
      b.face(
        0x4d3440,
        edge(A, -1, 0.48, 0.012),
        edge(A, 1, 0.48, 0.012),
        edge(A + 0.014, 1, 0.48, 0.012),
        edge(A + 0.014, -1, 0.48, 0.012),
      );
      for (const e of sides) {
        if (rand() > 0.65) {
          const r = e * (w - 0.18);
          line(soot, 0.014, r, r + 0.043);
        }
      }
    } else {
      for (const e of sides) {
        const u = e * (w - 0.18);
        line(chalk, 0.014, u, u + e * 0.059);
      }
      if (j % 9 < 4) line(0xdfbf7c, 0.014, -0.05, 0.05);
    }
  }
  // Finish each cut end, including the short overlap with the approach.
  for (const s of [a - 1, z + 1])
    b.face(timber ? oak : limestone, edge(s, -1, 0.49, -0.27), edge(s, 1, 0.49, -0.27), edge(s, 1, 0.49, 0.005), edge(s, -1, 0.49, 0.005));
}

export function viaduct({ road, display, hero }) {
  const { width, edge, at, strip } = span(road),
    b = workshop(),
    fine = workshop(),
    rand = seeds(419);
  const a = 2987,
    z = 3075,
    center = (a + z) * 0.5;
  surface(road, a, z, false, b);
  // Six projecting piers, the middle two wide enough to carry a lookout.
  const piers = [a, center - 28, center - 12, center + 12, center + 28, z];
  for (const s of piers) {
    const w = width(s),
      toe = Math.min(-10, -road.at(s).y - 0.7);
    const rectangle = (t, h, l) => [at(s - t, -w - l, h), at(s + t, -w - l, h), at(s + t, w + l, h), at(s - t, w + l, h)];
    b.skin([rectangle(1.95, toe, 1.15), rectangle(1.31, -4.25, 0.79), rectangle(1.31, -2.82, 0.79)], 0x826969, true);
    b.skin(
      [
        rectangle(1.31, -2.83, 0.79),
        rectangle(1.66, -2.64, 1.02),
        rectangle(1.66, -2.43, 1.02),
        rectangle(1.47, -2.31, 0.84),
        rectangle(1.47, -0.27, 0.84),
      ],
      (i) => [violet, chalk, limestone, brick, limestone][i],
    );
    for (const e of sides) {
      const p = (u, d, h) => at(s + u, e * (w + d), h);
      // Stone quoins rising from the chasm, with a rain-darkened plinth.
      for (let h = -3.3; h > toe; h -= 1.23) {
        const k = (h + 3) / (toe + 3),
          side = 1.29 + 0.64 * k;
        const band = (y, d) => [p(-side, d, y), p(side, d, y), p(side + 0.05, d - 0.19, y), p(-side - 0.05, d - 0.19, y)];
        fine.skin([band(h, 0.84 + 0.36 * k), band(h - 1.19, 0.852 + 0.36 * k)], choose(rand, rock));
      }
    }
    // Projecting pediment and corbel over each buttress.
    b.skin([rectangle(1.51, -0.54, 0.95), rectangle(1.65, -0.42, 1.185), rectangle(1.65, -0.13, 1.185)], limestone, true);
  }

  for (let k = 1; k < piers.length; k++) {
    const left = piers[k - 1],
      right = piers[k],
      middle = (left + right) * 0.5;
    const R = (right - left) * 0.5 - 1.19,
      steps = k === 3 ? 31 : 19;
    // Each radial stone is traced along the deck, so the intrados stays
    // continuous even where a span bends in plan. The larger centre span
    // leaves both the bicycle and the lower carriageway clear.
    for (let j = 0; j < steps; j++) {
      const start = (j * Math.PI) / steps,
        end = ((j + 1) * Math.PI) / steps,
        key = (steps - 1) / 2 === j;
      function arc(u, d, e, offset = 0) {
        const s = middle - Math.cos(u) * (R + d);
        return edge(s, e, 0.42 + offset, (R + d) * Math.sin(u) - R - 1.83);
      }
      const from = middle - R * Math.cos(start),
        to = middle - R * Math.cos(end);
      b.face(choose(rand, rock), arc(start, 0, 1), arc(start, 0, -1), arc(end, 0, -1), arc(end, 0, 1));
      b.face(soot, edge(from, -1, 0.42, -0.24), edge(from, 1, 0.42, -0.24), edge(to, 1, 0.42, -0.24), edge(to, -1, 0.42, -0.24));
      const stone = key ? chalk : choose(rand, blocks);
      for (const e of sides) {
        b.face(0x9f6859, arc(start, 0, e), arc(end, 0, e), edge(to, e, 0.42, -0.22), edge(from, e, 0.42, -0.22));
        const border = (u, over) => [arc(u, -0.12, e, over), arc(u, key ? 1.26 : 0.81, e, over)];
        b.skin([border(start, 0.018), border(end, 0.018)], stone, false, false);
        const outline = (u) => [
          arc(u, -0.14, e, -0.068),
          arc(u, -0.14, e, key ? 0.28 : 0.152),
          arc(u, key ? 1.29 : 0.84, e, key ? 0.28 : 0.152),
          arc(u, key ? 1.29 : 0.84, e, -0.04),
        ];
        fine.skin([outline(start + 0.002), outline(end - 0.002)], stone, true);
      }
      for (const t of [-0.62, 0.62]) {
        const joint = (u) => [
          at(middle - Math.cos(u) * R, t, R * Math.sin(u) - R - 1.83),
          at(middle - Math.cos(u) * R, t + 0.084, R * Math.sin(u) - R - 1.914),
        ];
        fine.skin([joint(start), joint(end)], 0xb38c72, false, false);
      }
    }
    // A carved masonry belt, cobbled kerb and a low iron parapet with gaps
    // to look back down into the gorge.
    const n = Math.ceil((right - left) / 1.7);
    for (let i = 0; i < n; i++) {
      const a = lerp(left, right, i / n),
        z = lerp(left, right, (i + 1) / n),
        w = width(a);
      for (const e of sides) {
        strip(b, a, z, e * (w + 0.36), e * (w + 0.63), -0.17, -0.55, chalk);
        strip(b, a, z, e * (w + 0.14), e * (w + 0.58), 0.18, -0.04, limestone);
        const post = edge(a, e, 0.357, 0.15);
        const large = i === 0;
        b.profile(
          post,
          [
            [0, large ? 0.37 : 0.116],
            [large ? 0.99 : 0.84, large ? 0.305 : 0.086],
          ],
          large ? brick : blue,
          4,
        );
        if (large) {
          b.box(edge(a, e, 0.366, 1.174), [0.69, 0.17, 0.72], chalk, road.at(a).yaw);
          lantern(fine, edge(a, e, 0.365, 1.255), false);
        }
        for (const h of [0.48, 0.96])
          b.rod(edge(a, e, 0.37, h), edge(z, e, 0.37, h), h === 0.96 ? 0.073 : 0.039, h === 0.96 ? brass : blue, 4);
        for (let d = 1; d < 4; d++) {
          const s = lerp(a, z, d / 4);
          fine.rod(edge(s, e, 0.37, 0.18), edge(s, e, 0.37, 0.954), 0.024, blue, 4);
        }
      }
    }
  }
  // The familiar single pine grows from a stone pocket out over the pier.
  const s = center + 12,
    w = width(s);
  const ring = (h, r) =>
    Array.from({ length: 10 }, (_, i) => at(s + r * Math.sin((i * tau) / 10), -w - 0.76 - r * 0.84 * Math.cos((i * tau) / 10), h));
  b.skin(
    [ring(-4.72, 0.42), ring(-1.57, 1.28), ring(0.28, 1.28), ring(0.35, 1.36), ring(0.51, 1.36)],
    (i) => [brick, brick, limestone, chalk, 0x624a43][i],
    true,
  );
  const [x, y, zp] = at(s, -w - 1, 0.51);
  hero('pine', x, y, zp, 7.25, 'late', 1);
  display('Five spans over the pine road', b, 209);
  display('Cut stone, lanterns and ironwork', fine, 62, false);
}

export function quay({ road, display }) {
  const a = 232,
    z = 317,
    b = workshop(),
    fine = workshop(),
    { edge } = span(road);
  const rand = seeds(47);
  surface(road, a, z, true, b);
  const n = 20;
  for (let i = 0; i <= n; i++) {
    const s = lerp(a, z, i / n),
      end = lerp(a, z, (i + 1) / n);
    b.rod(edge(s, -1, 0.76, -0.413), edge(s, 1, 0.76, -0.413), 0.26, oak, 4);
    for (const e of sides) {
      const pile = edge(s, e, 0.412, 0.78),
        p = (h) => move(pile, 0, h - 0.78, 0);
      b.rod(p(-pile[1] - 2), pile, 0.235, choose(rand, wood), 7, 0.167, true);
      b.profile(
        p(0.78),
        [
          [0, 0.18],
          [0.074, 0.18],
          [0.113, 0.144],
        ],
        (i) => [blue, brass, brass][i],
        8,
      );
      b.profile(
        p(0.21),
        [
          [0, 0.177],
          [0.129, 0.177],
        ],
        blue,
        7,
      );
      if (i < n) {
        b.rod(p(-0.55), edge(end, e, 0.405, -0.55), 0.205, 0x543f42, 4);
        b.rod(p(-0.55), edge(end, e, 0.405, -2.35), 0.143, 0x674744, 4);
        for (const h of [0.71, 0.36]) {
          const pin = move(pile, 0, h - 0.78, 0),
            tip = edge(end, e, 0.412, h);
          let last = pin;
          for (let j = 1; j <= 6; j++) {
            const m = j / 6,
              here = move(mix(pin, tip, m), 0, -0.19 * 4 * m * (1 - m), 0);
            b.rod(last, here, 0.037, h > 0.6 ? chalk : oak, 3);
            last = here;
          }
        }
      }
      if ((i + (e > 0 ? 2 : 0)) % 5 === 0) lantern(b, p(0.891), true);
      // Lifebelts hand painted in quarters, tied with a coiled harbour rope.
      if (i % 5 === 2) {
        const t = road.at(s).yaw,
          dir = (h) => move(p(h), -0.18 * e * Math.cos(t), 0, 0.18 * e * Math.sin(t));
        const tube = (u) => move(dir(0.527), 0.289 * Math.sin(t) * Math.cos(u), 0.289 * Math.sin(u), 0.289 * Math.cos(t) * Math.cos(u));
        for (let j = 0; j < 24; j++) fine.rod(tube((j * tau) / 24), tube(((j + 1) * tau) / 24), 0.076, j % 6 < 2 ? cream : rust, 6);
      }
    }
  }
  display('The old timber ferry quay', b, 216);
  display('Lifebelts', fine, 46, false);
}
