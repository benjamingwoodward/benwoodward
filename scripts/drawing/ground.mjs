// The ground of the island as small as possible, for draw-island.mjs. The page with the visitors puts their drives onto the drawing with it: they are kept
// without heights, and from the air a road on a hill lies elsewhere on the paper than one by the sea.
import { range, simplify } from './paper.mjs';

const STEP = 3;                                        // meters of road between two points of its middle line, as on the map
const SQUARE = 2.5, HALF = 80, LOW = -3, FINE = .08;   // meters: one square of the grid, how far it reaches from the middle, and the height of 0 and of one step
const SLACK = .4;                                      // meters that the coast may be off

/** road: x, z and height of its middle, a point every 3 meters, in decimeters. coast: x and z, once around. heights: rows from north to south, one byte per point. */
export function groundOf({ road, length, coast }, height) {
  const deci = v => Math.round(v * 10), last = road.length - 1, count = 2 * HALF / SQUARE + 1, middle = coast.length >> 1;
  const heights = Uint8Array.from({ length: count ** 2 }, (_, i) => Math.min(Math.max(Math.round((height(i % count * SQUARE - HALF, Math.floor(i / count) * SQUARE - HALF) - LOW) / FINE), 0), 255));
  return {
    road: range(0, length + STEP - .01, STEP).flatMap(s => { const [x, z, y] = road[Math.min(Math.round(s / length * last), last)]; return [x, z, y].map(deci); }),
    coast: [coast.slice(0, middle + 1), [...coast.slice(middle), coast[0]]].flatMap(half => simplify(half, SLACK).slice(0, -1)).flat().map(deci),
    grid: { half: HALF, square: SQUARE, low: LOW, fine: FINE, heights: Buffer.from(heights).toString('base64') },
  };
}
