// Between the last university shop and the fork, the college buildings give
// way to cast iron and brick. Keep the long view of the Exchange down the road.
import { workshop, sides, glow, tau, seeds } from './studio.js';
import { rig } from '../look/air/currents-rig.js';
import { libraryTrim, shopTrim, ironwork } from './exchange.js';

const iron = 0x253642,
  bronze = 0x93653b,
  brass = 0xdba852,
  cream = 0xf7dfa8,
  stone = 0xd6b996,
  teal = 0x285453,
  lit = glow(0xffca70, 0.39);

// Local x runs along the facade, z points out to the pavement. Work from the
// same datum for the whole row, even where the terrain drops away behind it.
function frontage(ctx, b, s, side, rise) {
  const p = ctx.road.at(s, side),
    yaw = p.yaw - Math.sign(side) * tau * 0.25,
    u = Math.cos(yaw),
    v = Math.sin(yaw);
  const at = (x, y, z) => [p.x + x * u + z * v, p.y + rise + y, p.z + z * u - x * v];
  function box(x, y, z, w, h, d, c) {
    b.box(at(x, y, z), [w, h, d], c, yaw);
  }
  function block(x, z, w, h, d, c) {
    box(x, h * 0.5 - 1.1, z, w, h + 2.2, d, c);
    const base = at(x, 0, z),
      top = base[1] + h;
    base[1] = ctx.height(base[0], base[2]);
    ctx.solids?.add({ at: base, ax: [u, 0, -v], w, d, h: top - base[1] });
  }
  // Front and return windows share one drawing. The returns face the driver
  // on the way in and on the way back down the street.
  function pane(wall, x, y, z, w, h, c) {
    const point = (a, b) => at(x + (wall ? 0 : a), y + b, z + (wall ? a : 0));
    b.face(c, point(-w / 2, 0), point(w / 2, 0), point(w / 2, h), point(-w / 2, h));
  }
  return { b, at, box, block, pane, withBrush: brush => frontage(ctx, brush, s, side, rise) };
}

// A semicircular fanlight, cut stone surround and a wedge-shaped keystone.
function arch({ b, at, box, pane }, x, y, r, frame, glass) {
  const ring = (j, radius, z) => at(x + radius * Math.cos(j * tau / 24), y + radius * Math.sin(j * tau / 24), z);
  const base = at(x, y - 0.023, 0.063);
  pane(false, x, 0.17, 0.068, 2 * r, y - 0.17, glass);
  for (let j = 0; j < 12; j++) {
    const a = ring(j, r, 0.063),
      d = ring(j + 1, r, 0.063);
    b.face(glass, base, a, d);
    if (j % 2 === 0 && j) b.rod(at(x, y, 0.115), ring(j, r, 0.115), 0.029, iron, 4);
    b.face(j % 3 ? frame : stone, ring(j, r, 0.144), ring(j + 1, r, 0.144), ring(j + 1, r + 0.197, 0.144), ring(j, r + 0.197, 0.144));
  }
  for (const e of sides) box(x + e * (r + 0.096), y / 2, 0.096, 0.192, y, 0.15, frame);
  box(x, y + r + 0.085, 0.173, 0.247, 0.337, 0.212, cream);
  box(x, y, 0.121, r * 2, 0.096, 0.086, iron);
  box(x, y / 2, 0.119, 0.079, y, 0.093, iron);
}

function clock({ b, at, box }) {
  // Project the two-faced clock into the sightline from the campus shops.
  const x = 3.85,
    y = 3.82,
    z = 1.18;
  box(x, y + 0.87, 0.914, 0.132, 0.119, 1.82, iron);
  b.rod(at(x, y + 1.7, 0), at(x, y + 0.88, 1.52), 0.042, iron);
  b.rod(at(x - 0.129, y, z), at(x + 0.129, y, z), 0.831, iron, 24, 0.831, true);
  for (const e of sides) {
    b.rod(at(x + e * 0.13, y, z), at(x + e * 0.17, y, z), 0.761, brass, 24, 0.761, true);
    b.rod(at(x + e * 0.174, y, z), at(x + e * 0.183, y, z), 0.666, glow(0xffebbc, 0.34), 24, 0.666, true);
    const hand = (angle, length) => at(x + e * 0.212, y + Math.cos(angle) * length, z + e * Math.sin(angle) * length);
    for (let j = 0; j < 12; j++) b.rod(hand(j * tau / 12, j % 3 ? 0.53 : 0.44), hand(j * tau / 12, 0.614), 0.026, iron, 4);
    b.rod(hand(0, 0), hand(1.04, 0.468), 0.034, iron, 5);
    b.rod(hand(0, 0), hand(-0.89, 0.35), 0.048, iron, 5);
  }
}

function windows({ box, pane }, x, y, wall, z, glass, trim) {
  const layer = (offset, bottom, w, h, color) =>
    pane(wall, x + wall * offset, y + bottom, z + (wall ? 0 : offset), w, h, color);
  layer(0.038, 0, 1.22, 1.77, iron);
  for (const e of sides) {
    pane(wall, x + (wall ? wall * 0.074 : e * 0.269), y + 0.086, z + (wall ? e * 0.269 : 0.074), 0.475, 1.579, glass);
  }
  layer(0.108, 1.124, 1.154, 0.057, iron);
  layer(0.068, 1.791, 1.477, 0.162, trim);
  box(x + wall * 0.102, y - 0.074, z + (wall ? 0 : 0.102), wall ? 0.238 : 1.446, 0.142, wall ? 1.446 : 0.238, trim);
}

function readingRoom(ctx, detail) {
  const b = workshop(),
    f = frontage(ctx, b, 1824, -6.04, 0.735),
    { box, block, at, pane } = f;
  block(0, -3.73, 10.88, 7.71, 7.46, 0xa95a42);
  box(0, -0.831, 0.045, 10.94, 1.626, 0.538, 0x9e8269);
  for (let j = 0; j < 3; j++) box(0, -0.55 - 0.072 * j, 0.254 + j * 0.331, 10.97, 1.1 - 0.144 * j, 0.365, stone);
  for (let j = -2; j <= 2; j++) {
    const x = j * 2.067;
    arch(f, x, 2.509, 0.761, cream, j ? glow(0x4b5856, 0.067) : lit);
    if (j) {
      // Books stacked inside the dark arches, behind the muntins.
      for (let row = 0; row < 4; row++) {
        const y = 0.36 + row * 0.5;
        for (let i = 0; i < 7; i++) {
          const color = [0xce7543, 0x939d82, 0xeeeecc, 0xd0a46a, 0x5d7886][(13 + i + row + j) % 5];
          pane(false, x - 0.588 + i * 0.197, y, 0.095, 0.144, 0.22 + ((i * 3 + row) % 5) * 0.03, glow(color, 0.068));
        }
        box(x, y - 0.04, 0.136, 1.513, 0.076, 0.105, bronze);
      }
    } else {
      for (const e of sides) box(x + e * 0.378, 0.52, 0.145, 0.685, 1.025, 0.139, teal);
    }
    windows(f, x, 4.72, 0, 0, j % 2 ? 0x9db7b0 : glow(0xffc981, 0.17), stone);
  }
  for (const e of sides) {
    box(e * 5.255, 3.675, 0.017, 0.376, 7.35, 0.402, stone);
    for (let j = 0; j < 3; j++) {
      const z = -1.38 - j * 2.27;
      windows(f, e * 5.44, 4.72, e, z, j === 1 ? lit : 0x758d99, stone);
      windows(f, e * 5.44, 1.12, e, z, 0x485c6e, stone);
    }
  }
  for (const y of [3.94, 7.052, 7.534]) box(0, y, -3.73, 11.326, 0.177, 7.953, cream);
  for (let j = -12; j <= 12; j++) box(j * 0.433, 7.339, 0.084, 0.186, 0.271, 0.225, stone);
  const eave = (y, w, d) => [at(-w, y, 0.21 - d), at(w, y, 0.21 - d), at(w, y, -7.65 + d), at(-w, y, -7.65 + d)];
  b.skin([eave(7.62, 5.609, 0), eave(9.273, 3.945, 2.871)], 0x3f7371, true);
  for (let j = -6; j <= 6; j++) b.rod(at(j * 0.808, 7.627, 0.211), at(j * 0.612, 9.29, -2.67), 0.048, teal, 4);
  clock(f);
  libraryTrim(f.withBrush(detail));
  ctx.display('The reading room', b, 154);
}

function cistern({ at, box, b }, x, h) {
  const z = -3.503;
  for (const e of sides) {
    for (const q of sides) {
      box(x + e, h + 0.875, z + q, 0.149, 1.75, 0.149, iron);
      b.rod(at(x + e, h, z + q), at(x - e, h + 1.75, z + q), 0.051, iron, 4);
    }
    box(x, h + 1.75, z + e, 3.271, 0.184, 0.195, iron);
  }
  const base = at(x, h + 1.84, z);
  b.profile(base, [[0, 1.449], [3.28, 1.61]], (_, i) => [0xb26e41, 0xa6653d, 0xcb8d56][i % 3], 18);
  for (const y of [0.26, 0.63, 1.47, 2.437, 3.02]) {
    const r = 1.483 + y * 0.05;
    b.profile(base, [[y, r], [y + 0.059, r]], iron, 18);
  }
  b.profile(base, [[3.21, 1.748], [3.339, 1.748], [4.561, 0]], 0x4d6967, 18);
}

function fireEscape({ at, box, b }, x, floors) {
  // Alternate the direction of the stairs between landings. A painted
  // stringer and open treads leave the windows legible through the ironwork.
  for (let j = 0; j < floors; j++) {
    const y = 3.914 + 2.659 * j,
      sign = j % 2 ? -1 : 1;
    box(x, y, 0.695, 5.376, 0.154, 1.394, iron);
    for (const e of sides) {
      b.rod(at(x + e * 2.25, y - 0.788, 0.065), at(x + e * 2.25, y, 1.29), 0.056, iron, 4);
      box(x + e * 2.63, y + 0.452, 1.359, 0.088, 0.915, 0.084, iron);
      box(x + e * 2.63, y + 0.931, 0.72, 0.07, 0.079, 1.343, iron);
    }
    box(x, y + 0.932, 1.36, 5.399, 0.083, 0.081, iron);
    for (let i = -9; i <= 9; i++) b.rod(at(x + i * 0.26, y, 1.36), at(x + i * 0.26, y + 0.929, 1.36), 0.026, iron, 4);
    if (j + 1 === floors) continue;
    for (const z of [0.268, 1.214]) b.rod(at(x - sign * 1.735, y, z), at(x + sign * 1.735, y + 2.659, z), 0.077, iron, 4);
    for (let i = 1; i <= 12; i++) box(x + sign * (i / 13 - 0.5) * 3.47, y + i * 2.659 / 13, 0.754, 0.304, 0.069, 1.037, iron);
  }
}

function canopy({ at, b }, x, w, color) {
  for (let i = 0; i < 15; i++) {
    const start = x + (i / 15 - 0.5) * w,
      end = start + w / 15,
      tint = i % 2 ? cream : color;
    b.face(tint, at(start, 3.006, 0.087), at(end, 3.006, 0.087), at(end, 2.593, 1.194), at(start, 2.593, 1.194));
    b.face(tint, at(start, 2.593, 1.194), at(end, 2.593, 1.194), at(end, 2.392, 1.194), at(start, 2.392, 1.194));
  }
  for (const e of sides) b.rod(at(x + e * w * 0.49, 2.064, 0), at(x + e * w * 0.49, 2.573, 1.173), 0.034, brass, 5);
}

function brokerage(f, x) {
  // Two analysts looking at the same history. The gold years agree, then
  // one forecast climbs while its neighbour falls.
  const { box, pane } = f;
  for (const sign of sides) {
    const centre = x + sign * 2.684;
    box(centre, 1.686, 0.126, 3.63, 2.063, 0.242, bronze);
    box(centre, 1.686, 0.247, 3.474, 1.936, 0.06, 0x162e38);
    for (let j = 0; j < 4; j++) pane(false, centre, 1 + j * 0.439, 0.307, 3.32, 0.02, 0x436066);
    for (let j = 0; j < 12; j++) {
      const history = j < 7,
        y = history ? [0.274, 0.416, 0.333, 0.61, 0.79, 0.58, 0.877][j] : 0.877 + (j - 6) * sign * 0.135,
        color = history ? lit : sign === 1 ? glow(0x7bdec1, 0.27) : glow(0xff8265, 0.32);
      pane(false, centre + (j - 5.5) * 0.271, 0.887, 0.338, 0.172, y, color);
    }
  }
}

function commercialRow(ctx, detail) {
  const b = workshop(),
    f = frontage(ctx, b, 1834, 7.61, 0.682),
    fine = f.withBrush(detail),
    { at, block, box, pane } = f,
    rng = seeds(1834);
  const glass = () => [0x315163, 0x647e87, 0x967458, 0x9da6a7, lit][Math.floor(rng() * 5)];
  // A single continuous, level sidewalk carries the three buildings across
  // the dip inside the bend. It sits behind the existing steel road rail.
  block(0, -2.846, 31.116, 0, 9.618, 0x978477);
  for (let i = 0; i < 29; i++) box((i - 14) * 1.069, 0.04, 0.973, 1.047, 0.091, 1.997, i % 3 ? stone : 0xc5ac94);
  for (const e of sides) {
    for (let j = 0; j < 9; j++) {
      const x = e * (15.756 + j * 0.361),
        top = -0.078 - j * 0.157;
      box(x, (top - 2) / 2, 0.383, 0.364, 2 + top, 2.994, stone);
      box(x, top, 0.383, 0.37, 0.064, 3.039, 0xe2c49f);
    }
  }
  // Build up the retaining wall with planters where the pavement is
  // highest above the road. Leave the brokerage windows in full view.
  for (const x of [-11.5, -7.3, 7.6, 12.1]) {
    box(x, -0.482, 2.109, 3.636, 1.651, 0.683, 0x8b4d3c);
    box(x, 0.326, 2.109, 3.69, 0.137, 0.734, stone);
    for (let i = 0; i < 8; i++) {
      const u = x - 1.431 + 0.407 * i;
      b.profile(at(u, 0.353, 2.143), [[0, 0.287], [0.234, 0.397], [0.329 + rng() * 0.214, 0.147]], i % 2 ? 0x637942 : 0x415f4b, 6);
      b.profile(at(u - 0.059, 0.648, 2.434), [[0, 0.119], [0.117, 0.039]], i % 3 ? 0xcd5b3e : 0xefa738, 5);
    }
  }
  for (const [x, width, floors, brick, trim, end] of [
    [10.217, 9.581, 2, 0xb17453, 0xe6ca9d, 1],
    [0.4, 10.031, 3, 0x995042, 0xf7d8a9, 0],
    [-9.818, 10.39, 4, 0xc59975, 0x733f36, -1],
  ]) {
    const h = 4.91 + 2.659 * floors;
    block(x, -3.61, width, h, 7.22, brick);
    for (const level of [3.365, h - 0.768, h - 0.143]) {
      box(x, level, -3.61, width + 0.17, 0.224, 7.968, trim);
    }
    for (let j = -8; j <= 8; j++) box(x + j * width / 18, h - 0.388, 0.14, 0.219, 0.433, 0.308, trim);
    for (let j = 0; j < floors; j++) {
      const y = 4.237 + j * 2.659;
      for (let i = -2; i <= 2; i++) {
        windows(f, x + i * width / 5, y, 0, 0, glass(), trim);
        // The back of the terrace shows on the walk up the hill.
        pane(false, x + i * width / 5, y, -7.27, 1.052, 1.692, glass());
      }
      if (end) for (let k = 0; k < 3; k++) windows(f, x + end * width / 2, y, end, -1.346 - k * 2.27, glass(), trim);
    }
    box(x, 1.652, 0.073, width - 0.10, 3.174, 0.128, end ? teal : iron);
    for (let k = -3; k <= 3; k++) {
      const u = x + k * width / 7;
      pane(false, u, k ? 0.613 : 0.122, 0.172, width / 7 - 0.182, k ? 1.731 : 2.285, k ? glass() : lit);
      // Leave a hand's breadth behind the exterior mullions for the window displays.
      const z = end ? 0.363 : 0.211;
      box(u, 1.472, z, 0.048, 1.774, 0.063, bronze);
      if (end) {
        box(u, 1.918, z + 0.017, width / 7 - 0.095, 0.085, 0.078, teal);
        box(u, 0.575, z + 0.015, width / 7 - 0.13, 0.093, 0.072, bronze);
        if (!k) for (const side of sides) box(u + side * 0.138, 1.012, z + 0.052, 0.056, 0.345, 0.085, brass);
      }
    }
    for (const e of sides) {
      const col = x + e * (width / 2 - 0.263);
      box(col, 1.691, 0.228, 0.417, 3.225, 0.467, trim);
      box(col, 0.356, 0.211, 0.496, 0.537, 0.543, stone);
      box(col, 3.06, 0.232, 0.491, 0.191, 0.521, stone);
      box(x + e * width * 0.351, h + 0.514, -5.483, 0.761, 1.165, 0.817, brick);
      box(x + e * width * 0.351, h + 1.049, -5.483, 0.875, 0.16, 0.931, trim);
    }
    if (end) {
      canopy(f, x, width - 1.04, end === 1 ? teal : 0xab4c38);
      shopTrim(fine, x, width, end);
      for (let j = 0; j < 3; j++) windows(f, x + end * width / 2, 1.016, end, -1.346 - j * 2.27, glass(), trim);
    } else {
      brokerage(f, x);
      cistern(f, x, h);
      fireEscape(f, x, floors);
      ironwork(fine, x, width, floors);
    }
  }
  ctx.display('The two forecasts', b, 181);
}

function promenade(ctx) {
  const b = workshop();
  // Lay the kerb and paving on the actual shoulder. The road widens by
  // half a metre and the left verge climbs into a bank under the trees.
  function p(s, offset, rise) {
    const { x, y, z } = ctx.land(s, -(ctx.road.width(s) / 2 + offset));
    return [x, y + rise, z];
  }
  function section(s, i, j, bottom, top) {
    return [p(s, i, bottom), p(s, i, top), p(s, j, top), p(s, j, bottom)];
  }
  for (let s = 1811; s < 1855; s++) {
    const ends = [s, s + 0.984];
    b.skin(ends.map(u => section(u, 0.298, 0.519, -0.382, 0.262)), 0xdcc5a4, true);
    b.skin(ends.map(u => section(u, 0.519, 2.621, -0.312, 0.291)), s % 3 ? 0xb69b81 : 0xc7aa91, true);
    if (s < 1831) continue;
    b.skin(ends.map(u => section(u, 2.466, 2.797, -0.442, 0.518)), 0xa06653, true);
    b.skin(ends.map(u => section(u, 2.404, 2.859, 0.502, 0.64)), stone, true);
    for (const h of [0.718, 1.346]) b.rod(p(s, 2.625, h), p(s + 1, 2.625, h), 0.038, iron, 4);
    for (const k of [0, 0.25, 0.5, 0.75]) b.rod(p(s + k, 2.625, 0.613), p(s + k, 2.625, 1.419), 0.029, iron, 4);
  }
  for (const s of [1815, 1831, 1837, 1843, 1849, 1855]) {
    const [x, y, z] = p(s, 2.625, 0),
      yaw = ctx.road.at(s).yaw;
    b.box([x, y + 0.552, z], [0.653, 1.927, 0.637], 0x985b48, yaw);
    for (const h of [0.371, 1.487]) b.box([x, y + h, z], [0.779, 0.148, 0.769], cream, yaw);
    if (s === 1837 || s === 1849) continue;
    b.profile([x, y, z], [[1.554, 0.276], [1.686, 0.276], [1.96, 0.095], [3.21, 0.067], [3.308, 0.206]], iron, 6);
    b.profile([x, y, z], [[3.26, 0.16], [3.53, 0.282], [3.818, 0.234]], glow(0xffdb89, 0.57), 8);
    b.profile([x, y, z], [[3.783, 0.347], [3.851, 0.345], [4.06, 0.073], [4.183, 0]], teal, 8);
    for (const i of sides) for (const j of sides)
      b.rod([x + i * 0.119, y + 3.284, z + j * 0.119], [x + i * 0.213, y + 3.813, z + j * 0.213], 0.023, iron, 4);
  }
  ctx.display('The lamp walk', b, 128);
}

// The pasture opens toward the camera on the left. All five animals share
// one rig. Feet are set individually into the slope, then only the heads
// and tails need to move.
function longhorns(ctx, kit) {
  const b = rig(kit, 'Longhorns at the pasture fence'),
    centre = ctx.land(2164, -8.1),
    dark = 0x39282a,
    milk = 0xf4e3c8,
    joints = [];
  function animal(s, offset, facing, size, color, grazing) {
    const p = ctx.land(s, offset),
      yaw = p.yaw + tau / 4 + facing,
      u = Math.cos(yaw),
      v = Math.sin(yaw),
      calf = size < 0.85;
    const ground = (x, z) => (ctx.height(p.x + size * (x * u + z * v), p.z + size * (z * u - x * v)) - p.y) / size;
    const hinge = (y, z, draw) => b.hinge([p.x - centre.x + z * size * v, p.y - centre.y + y * size, p.z - centre.z + z * size * u], draw);
    const oval = (pt, shape, paint) => b.oval(pt, shape, paint, 7, 4);
    function body() {
      const hoop = ([z, y, w, h]) => !w ? [[0, y, z]] : Array.from({ length: 12 }, (_, j) =>
        [w * Math.sin(j * tau / 12), y + h * Math.cos(j * tau / 12), z]);
      b.skin([
        [-0.855, 1.098], [-0.743, 1.02, 0.278, 0.341], [-0.593, 0.989, 0.366, 0.433],
        [-0.281, 0.979, 0.348, 0.406], [0.078, 0.919, 0.385, 0.429],
        [0.367, 0.984, 0.364, 0.442], [0.573, 1.003, 0.314, 0.433], [0.708, 1.062, 0.218, 0.284], [0.807, 1.08],
      ].map(hoop), (j, i) => {
        const patch = Math.sin(i * 1.83 + s) + Math.cos(j * 1.7 + i * 0.48) * 1.22;
        return patch > 0.77 || (i === 5 || i === 6) && j < 6 ? milk : color;
      });
      for (const e of sides) for (const front of sides) {
        const x = 0.198 * e,
          z = front * 0.532 + e * 0.079,
          low = ground(x, z),
          knee = [x, 0.387 + low * 0.61, z - (front < 0 ? 0.099 : 0.019)];
        b.rod([x, 1.028, z], knee, front < 0 ? 0.174 : 0.147, color, 7, 0.071);
        b.rod(knee, [x, low + 0.089, z], 0.079, milk, 6, 0.051);
        b.rod([x, low + 0.134, z], [x, low - 0.062, z + 0.027], 0.059, dark, 6, 0.091);
        // The animated rig is outside the shadow pass. Paint the small
        // contact mark flush with the slope under each planted hoof.
        b.skin([[[x, low + 0.032, z]], Array.from({ length: 7 }, (_, i) => {
          const a = x + 0.158 * Math.sin(i * tau / 7),
            d = z + 0.19 * Math.cos(i * tau / 7);
          return [a, ground(a, d) + 0.015, d];
        })], 0x725639);
      }
      const tail = hinge(1.247, -0.738, () => {
        b.wire([[0, 1.247, -0.738], [0.048, 1.043, -0.911], [0.038, 0.478, -0.951]], 0.029, color);
        oval([0.038, 0.427, -0.951], [0.062, 0.143, 0.051], dark);
      });
      const neck = hinge(1.092, 0.479, () => {
        const dip = grazing ? 0.932 - ground(0, 0.944) * 1.34 : -0.067;
        b.local([0, 1.092, 0.479], 0, dip, 0, () => {
          b.rod([0, -0.059, 0], [0, 0.204, 0.567], 0.312, color, 9, 0.217);
          oval([0, 0.223, 0.596], [0.228, 0.258, 0.219], milk);
          b.rod([0, 0.224, 0.637], [0, -0.071, 0.936], 0.197, color, 8, 0.128);
          oval([0, -0.092, 0.936], [0.178, 0.113, 0.113], 0xb77a6d);
          for (const e of sides) {
            oval([e * 0.178, 0.244, 0.72], [0.042, 0.049, 0.047], dark);
            oval([e * 0.078, -0.081, 1.026], [0.033, 0.024, 0.018], dark);
            oval([e * 0.273, 0.286, 0.557], [0.177, 0.062, 0.09], color);
            if (calf) continue;
            // Broad ivory horns sweep down, forward and back up to a dark tip.
            const arc = [[0.142, 0.394, 0.559, 0.087], [0.428, 0.446, 0.603, 0.073],
              [0.718, 0.392, 0.677, 0.052], [0.916, 0.494, 0.731, 0.029], [1.016, 0.679, 0.684, 0.002]];
            b.skin(arc.map(([x, y, z, r]) => Array.from({ length: 6 }, (_, j) =>
              [e * x, y + r * Math.sin(j * tau / 6), z + r * Math.cos(j * tau / 6)])), j => j === 3 ? 0x754637 : 0xffedbd);
          }
        });
      });
      joints.push(t => {
        const bite = (grazing ? 0.051 : 0.033) * Math.sin(t * 1.85 + s),
          flick = 0.437 * Math.sin(4 * t + s) * Math.max(0, Math.cos(1.54 * t + s));
        neck(0.171 * Math.sin(t * 0.81 + s), u * bite, -v * bite);
        tail(v * flick, v * flick, u * flick);
      });
    }
    b.local([p.x - centre.x, p.y - centre.y, p.z - centre.z], yaw, 0, 0, body, size);
  }
  animal(2144.8, -8.172, 0.88, 1.24, 0x994127, true);
  animal(2149.3, -6.672, -0.41, 1.19, 0x4b3132, false);
  animal(2151.6, -5.732, -0.918, 0.786, 0xb86a43, false);
  animal(2168.1, -7.168, -0.336, 1.21, 0xaa492c, false);
  animal(2182.2, -8.124, 1.236, 1.23, 0x764032, true);
  b.place(centre.x, centre.y, centre.z);
  ctx.motion(b.finish(24, 121, t => {
    for (const update of joints) update(t);
  }));
}

export function middleDetails(ctx, kit) {
  const details = workshop();
  readingRoom(ctx, details);
  commercialRow(ctx, details);
  ctx.display('Windows along the Exchange', details, 98, false);
  promenade(ctx);
  if (kit) longhorns(ctx, kit);
}
