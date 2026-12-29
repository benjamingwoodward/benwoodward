// Fast XZ clearance queries for the new scenery. Cover every road and every
// side lane, including hairpins, the overpass, and the path to the chapel.
import { districts } from '../route.js';
import { seeds, sides } from './studio.js';

const streets = [
  [142, 192],
  [458, 500],
  [724, 765],
  [1767, 1811],
  [2257, 2295],
  [2625, 2664],
  [3204, 3245],
  [3769, 3803],
];
const village = districts.map(([, , a, b, s]) => [s - 2, s + b - a + 2]);
const hash = (x, z) => x * 1000 + z;
const cell = (x) => Math.floor(x / 12);
// Same protected union as the terrain builder. Leave room for overhanging limbs.
const protectedLots = [
  [-32.8, -59.4, 45.2, 74.6],
  [-55, -32, 27, -16],
  [35, -59, 62, -16],
  [61, -78, 86, -48],
];
export const protectedGround = (x, z) =>
  protectedLots.some(([l, t, r, b]) => Math.hypot(Math.max(0, l - x, x - r), Math.max(0, t - z, z - b)) < 20);

// Blocks and independent lane entrances keep their original views and trees.
// New trees occupy the back of the hill or the clear road between blocks.
export function acre(road, height) {
  const grid = new Map();
  function insert(x, z, w, r, zone, lane) {
    const p = { x, z, w, zone, lane };
    for (let j = cell(x - r); j <= cell(x + r); j++)
      for (let k = cell(z - r); k <= cell(z + r); k++) {
        const h = hash(j, k);
        if (!grid.has(h)) grid.set(h, []);
        grid.get(h).push(p);
      }
  }
  // Clearings for the little workshops, family scenes and the hilltop views.
  for (const [station, side, radius] of [
    [373, -6, 6],
    [588, -6, 6],
    [671, -6, 4],
    [872, -6, 5],
    [1669, -6, 8],
    [1681, -6, 6],
    [2071, -7, 9],
    [2482, -7, 9],
    [2590, -8, 6],
    [2908, 7, 9],
    [2920, 7, 5],
    [3354, -7, 9],
    [3400, -6, 8],
  ]) {
    const { x, z } = road.at(station, side);
    insert(x, z, 0, radius, radius);
  }
  for (const [start, end] of [
    [3340, 3370],
    [3386, 3413],
  ]) {
    for (let s = start; s <= end; s += 2) {
      const { x, z } = road.at(s, -7.2);
      insert(x, z, 0, 4.12, 4.12);
    }
  }
  for (const [s, u, r] of [
    [1618.3, -9, 5],
    [1618.3, -15, 5.98],
    [3539, 8.8, 3.76],
  ]) {
    const { x, z } = road.at(s, u);
    insert(x, z, 0, r, r);
  }
  for (let j = 0; j < road.points.length; j += 4) {
    const [x, z, , w] = road.points[j],
      s = j * 0.5;
    const zone = village.some(([a, b]) => s >= a && s <= b)
      ? 24
      : streets.some(([a, b]) => s >= a && s <= b)
        ? 16
        : s > 230 && s < 319
          ? 10
          : s > 2986 && s < 3076
            ? 7.6
            : 0;
    insert(x, z, w, Math.max(13, zone), zone || undefined);
  }
  for (const lane of Object.values(road.lanes))
    for (let j = 0; j < lane.points.length; j += 3) {
      const [x, z, , w] = lane.points[j];
      insert(x, z, w, 12, undefined, true);
    }
  function clear(x, z, padding = 0, border = false) {
    if (protectedGround(x, z)) return false;
    for (const p of grid.get(hash(cell(x), cell(z))) ?? []) {
      const r = p.zone ?? p.w + padding + 0.18 + (p.lane && !border ? 3.75 : 0);
      if ((x - p.x) ** 2 + (z - p.z) ** 2 < r * r) return false;
    }
    return true;
  }
  // A lower resolution nearest-station table is sufficient for choosing
  // broad patches of colour. It is only needed far from the road.
  const colors = [];
  for (let j = 0; j < road.points.length; j += 32) {
    const [x, z] = road.points[j];
    colors.push([x, z, j * 0.5]);
  }
  function climate(x, z) {
    let s = 0,
      d = Infinity;
    for (const [u, v, t] of colors) {
      const q = (x - u) ** 2 + (z - v) ** 2;
      if (q < d) {
        d = q;
        s = t;
      }
    }
    return s;
  }
  function land(s, u) {
    const p = road.at(s, u);
    p.y = height(p.x, p.z);
    return p;
  }
  return { clear, climate, land };
}

// Planted galleries along the verge. Use the original painter for every
// individual that the driver can see branch by branch. It also draws them on
// the pencil sheet and gives them the island's wind, shadows and snow.
export function nursery(trees, solids) {
  const spots = [],
    coppice = [];
  function hero(kind, x, y, z, h, season, n) {
    if (y < 0.18 || spots.length >= 450 || protectedGround(x, z)) return;
    spots.push({ id: 'tree_' + kind, p: { x, y, z }, h, season, n });
    const crown = { spruce: 0.18, pine: 0.3, birch: 0.29, oak: 0.45, bare: 0.12, mesquite: 0.61, poplar: 0.18 }[kind];
    if (crown && h > 3) solids?.add({ m: 'tree', at: [x, y, z], w: 0.397, d: 0, h, crown: h * crown, cone: kind === 'spruce' });
  }
  function plant({ land, clear, phone, height }) {
    const r = seeds(22717);
    // The first rows, on the most important bends, go in before the quieter
    // accents elsewhere. Keep the inside of a reveal and all entries open.
    const rows = [
      [949, 1064, phone ? 9.2 : 4.72, 'late', ['pine', 'spruce', 'spruce', 'bare'], [6.7, 11.7]],
      [858, 924, 4.28, 'autumn', ['birch', 'oak', 'pine'], [5.6, 8.4]],
      [2164, 2256, 6.6, 'summer', ['oak', 'oak', 'mesquite'], [7.9, 10.6]],
      [2442, 2498, 7.3, 'summer', ['oak', 'mesquite'], [6.7, 9.8]],
      [1332, 1419, 4.6, 'winter', ['bare', 'spruce', 'pine'], [5.4, 8.9]],
      [1567, 1646, 5, 'spring', ['juniper', 'pine', 'birch'], [5.8, 8.6]],
      [425, 456, 5.4, 'spring', ['oak', 'birch'], [5.2, 7.7]],
      [593, 706, 7.5, 'spring', ['poplar', 'oak', 'birch'], [6, 9.3]],
      [2001, 2056, 5.9, 'summer', ['poplar', 'oak'], [6.3, 9.2]],
      [2498, 2618, 7.7, 'late', ['pine', 'poplar'], [6.7, 10.4]],
      [2876, 2971, 6.8, 'late', ['poplar', 'pine'], [5.3, 7.8]],
      [3089, 3192, 6.1, 'late', ['pine', 'poplar', 'oak'], [6.7, 9.6]],
      [3373, 3466, 6.9, 'autumn', ['pine', 'birch', 'oak'], [5.8, 8.8]],
      [3508, 3602, 8.4, 'autumn', ['pine', 'juniper'], [4.8, 7.1]],
      [3690, 3751, 7.1, 'autumn', ['pine', 'birch'], [5.3, 8.8]],
      [332, 377, 6.8, 'spring', ['pine', 'birch'], [5.3, 8.8]],
      [1675, 1731, 8.7, 'spring', ['birch', 'oak'], [6.3, 9.1]],
      [2083, 2138, 8.6, 'summer', ['mesquite', 'oak'], [4, 6]],
    ];
    for (const [a, b, step, season, kinds, heights] of rows)
      for (const e of sides) {
        for (let s = a + r() * 3; s < b; s += step * (0.77 + 0.47 * r())) {
          const winter = a === 949,
            shade = a === 2164;
          if (!winter && !shade && r() < 0.15) continue;
          const kind = kinds[Math.floor(r() * kinds.length)];
          // The pasture opens out to the north. A low camera swings wide here
          // to see the sunset through the stand on the opposite verge.
          const side = (shade ? (e < 0 ? 14.8 : 5.4) : 5.61) + r() * (shade ? 1.06 : 2.73) + (a === 858 && e < 0 ? 2 : 0);
          const { x, y, z } = land(s, e * side);
          if (!clear(x, z, 1.34) || y < 0.22) continue;
          if (Math.max(Math.abs(height(x + 1, z) - height(x - 1, z)), Math.abs(height(x, z + 1) - height(x, z - 1))) > 3.24) continue;
          if (e < 0 && s > 2110 && s < 2180) continue;
          if (e === 1 && s > 592 && s < 644) continue;
          if (winter && e === -1 && s > 955 && s < 978) continue;
          const h =
            kind === 'mesquite' ? 3.45 + r() * 1.77 : kind === 'juniper' ? 1.35 + r() * 0.52 : heights[0] + r() * (heights[1] - heights[0]);
          const when = winter && s + 10 * r() > 980 ? 'winter' : season;
          // The return to the ranch looks back across a second stand on
          // the opposite road. Share the hillside's oak models on phones.
          if (phone && a === 2442 && kind === 'oak' && (e < 0 || s < 2457)) {
            coppice.push([x, y, z, s, h]);
            solids?.add({ m: 'tree', at: [x, y, z], w: 0.397, d: 0, h, crown: h * 0.45, cone: false });
          } else hero(kind, x, y, z, h, when, shade && kind === 'oak' ? 1 : undefined);
          if (winter && !phone && r() < 0.51) {
            const q = land(s + r() * 3, e * (side + 2 + r() * 3));
            if (clear(q.x, q.z, 2)) hero('spruce', q.x, q.y, q.z, 7.6 + r() * 5.4, when);
          }
        }
      }
    // Use the last few places for small strokes at the edge of the pavement.
    for (const [a, b, , season] of rows) {
      for (const e of sides)
        for (let s = a + 4; s < b && spots.length < 450; s += 4 + r() * 8) {
          const { x, y, z } = land(s, e * (3.64 + r() * 0.78));
          if (clear(x, z, 0.41))
            hero(a === 949 || a === 1332 ? 'sapling' : r() < 0.6 ? 'lupin' : 'fern', x, y, z, 0.44 + r() * 0.65, season);
        }
    }
    if (spots.length) trees.dress({ name: 'countryside', spots });
  }
  return { hero, plant, coppice };
}
