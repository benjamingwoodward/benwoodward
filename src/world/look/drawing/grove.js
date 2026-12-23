// Plants as they are drawn in the landscape. Trees are signs that always face the reader, as on the sheet (crowns.js), but each has the shape of its
// individual: a spruce is a zigzag on both sides, and all other crowns come from clouds.js. Small and leafless plants are lines in space.
import { crownFrom, CROWNS } from './clouds.js';
import { SHORT } from './table.js';

const TIERS = new Set(['spruce', 'sapling']);
const REACH = .055, MIDDLE = .3;                       // per meter of height, see table.js
const AHEAD = 30, STRIDE = 4;                          // a plant is still a drawing when the car is so many meters before it. The road is searched in steps of so many points
const LIMB = .7;                                       // how much of a limb is drawn, so that it stays inside of the crown
const APART = 3.75;                                    // every other bough of a spruce is left out when it is less than 3 pixels away from the next one, see `reach` in table.js

/** The pieces of a line in space that lie between certain heights. */
const between = ([a, b, e, p, q, r], free) => free.flatMap(([low, high]) => {
  const at = y => Math.min(Math.max((y - b) / (q - b || 1), 0), 1), from = at(low), to = at(high), point = t => [a + (p - a) * t, b + (q - b) * t, e + (r - e) * t];
  return Math.abs(to - from) > .01 ? [[...point(from), ...point(to)]] : [];
});

/** The point of the road from which a plant is seen for the last time before the paint reaches it: [x, z]. road: [[x, z, ...], ...], a point every half meter. */
function seenFrom(road, { x, z }) {
  let near = 0, least = Infinity;
  for (let i = 0; i < road.length; i += STRIDE) { const far = (road[i][0] - x) ** 2 + (road[i][1] - z) ** 2; if (far < least) { least = far; near = i; } }
  return road[Math.max(near - AHEAD * 2, 0)];
}

/**
 * Adds the lines of one copy of a plant. table: a LineTable. copy: { kind, plant, x, y, z, turn, size }, see ../trees/index.js. road: see ground.info.
 * plant.lines: [[x, y, z, x, y, z, weight], ...], where 1 is a stem, .6 a limb or an outline, and .3 something fine.
 */
export function drawPlant(table, copy, road) {
  const { kind, plant, x, y, z, turn, size } = copy;
  const c = Math.cos(turn) * size, s = Math.sin(turn) * size, place = (a, b, e) => [x + a * c + e * s, y + b * size, z + e * c - a * s];
  const high = plant.height * size, at = [x, y, z], flat = { reach: high * REACH, middle: high * MIDDLE };
  const space = ([a, b, e, p, q, r], weight, reach) => table.add([...place(a, b, e), ...place(p, q, r)], { weight, reach: Math.hypot(p - a, q - b, r - e) * size / SHORT * reach });
  if (plant.solid && CROWNS.has(kind)) {
    const [ex, ez] = seenFrom(road, copy), { outlines, free } = crownFrom(plant, kind, Math.atan2(x - ex, ez - z) + turn);
    for (const points of outlines) points.forEach((to, i) => table.stroke(at, points.at(i - 1).map(v => v * size), to.map(v => v * size), { ...flat, weight: .8, begin: i / points.length }));      // the pen runs around it
    for (const line of plant.lines) {
      const [a, b, e, p, q, r, weight] = line;
      if (weight === 1) for (const piece of between(line, free)) space(piece, .6, 2);
      if (weight === .3 && kind !== 'pine') space([a, b, e, a + (p - a) * LIMB, b + (q - b) * LIMB, e + (r - e) * LIMB], .3, .5);
    }
  } else if (TIERS.has(kind)) {                        // the boughs to the right and to the left, which lie in the plane z = 0
    const boughs = plant.lines.filter(([, , e, , , r, weight]) => weight < 1 && Math.abs(e) + Math.abs(r) < .01), gap = high / (boughs.length / 4) / APART;
    boughs.forEach(([a, b, , p, q, , weight], i) => table.stroke(at, [a * size, b * size], [p * size, q * size], { ...flat, reach: (i >> 2) % 2 ? Math.min(gap, flat.reach) : flat.reach, weight: weight < .6 ? .3 : .8, begin: i / boughs.length }));
  } else for (const line of plant.lines) space(line, line[6] === 1 ? .6 : line[6], line[6] < .6 ? .5 : 2);
}
