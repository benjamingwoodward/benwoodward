// How far the paint has to run from one spot of the island to every other one. On land it runs freely, water slows it down, and it hardly ever
// crosses it. So the town on the other side of the river has to wait until the car is on the bridge.

/** The map: so many cells to each side, each so many meters wide. It ends 20 meters beyond the island. */
export const STEP = 1.25, MARGIN = 20;
export let CELLS = 160, HALF = CELLS * STEP / 2, COUNT = CELLS * CELLS;
/** Call it before anything else, on the page and in the worker. size: of the island in meters. */
export function setSize(size) { CELLS = (size + 2 * MARGIN) / STEP; HALF = CELLS * STEP / 2; COUNT = CELLS * CELLS; ROUND = HALF - 40; SQUARE = HALF - 5; }
export const SEA = 1;
const LAND = 0, BRIDGE = 2;
const WATER = 1.5, WADE = 60, BOARD = 16;              // a meter of water counts as so many meters of land, the way out of it as so many more, and the way onto a bridge
let ROUND = 60, SQUARE = 95;                         // meters from the middle of the island: up to here the wave is a circle, and from here on it has the shape of the map

/** The column of a cell at x, or its row at z. Whatever is outside the map counts as its edge. */
export const cell = v => Math.min(Math.max(Math.floor((v + HALF) / STEP), 0), CELLS - 1);
/** Where the middle of cell number i is. */
export const xOf = i => (i % CELLS + .5) * STEP - HALF, zOf = i => (Math.floor(i / CELLS) + .5) * STEP - HALF;
/** Visits the numbers of all cells in a square around (x, z). */
export const around = (x, z, r, visit) => { for (let j = cell(z - r); j <= cell(z + r); j++) for (let i = cell(x - r); i <= cell(x + r); i++) visit(j * CELLS + i); };

/** What each cell is. height(x, z): of the ground. roads: lists of [x, z, height, half width]. Where they cross water there is a bridge. */
export function kindsOf(height, roads) {
  const kind = new Uint8Array(COUNT).fill(SEA);
  for (let i = 0; i < COUNT; i++) if (height(xOf(i), zOf(i)) > .05) around(xOf(i), zOf(i), 2, k => { kind[k] = LAND; });       // houses stand with their feet in the river
  for (const road of roads) for (const [x, z, , half] of road) around(x, z, half, k => { if (kind[k] === SEA) kind[k] = BRIDGE; });
  return kind;
}

/** kind: from kindsOf. */
export function makeSpread(kind) {
  const way = new Float32Array(COUNT);
  return {
    /** How many meters away each cell is, as measure() or wave() has found it. */
    way,
    /** Measures the way of the paint from (x, z) to each cell, up to `far` meters. The map is swept there and back until nothing gets shorter. */
    measure(x, z, far) {
      const west = cell(x - far), east = cell(x + far), north = cell(z - far), south = cell(z + far);
      way.fill(Infinity);
      way[cell(z) * CELLS + cell(x)] = 0;
      for (let quiet = 0, side = 1; quiet < 2; side = -side) {
        let shorter = false;
        for (let b = side > 0 ? north : south; b >= north && b <= south; b += side) for (let a = side > 0 ? west : east; a >= west && a <= east; a += side) {
          const to = b * CELLS + a, before = way[to], slow = STEP * (kind[to] === SEA ? WATER : 1);
          let best = before;
          for (let k = 0; k < 4; k++) {                // the four neighbors that this sweep has just passed
            const p = a + (k ? k - 2 : -1) * side, q = b - (k ? side : 0), from = q * CELLS + p;
            if (p < west || p > east || q < north || q > south) continue;
            const toll = kind[from] === kind[to] || kind[to] === SEA ? 0 : kind[from] === SEA ? WADE : kind[to] === BRIDGE ? BOARD : 0;
            best = Math.min(best, way[from] + (k & 1 ? 1.414 : 1) * slow + toll);
          }
          if (best < before - .01) { way[to] = best; shorter = true; }
        }
        quiet = shorter ? 0 : quiet + 1;
      }
    },
    /** The same for a wave that nothing holds up. It gets to the edge of the map everywhere at the same time, because there the open sea takes over. */
    wave(x, z) {
      for (let i = 0; i < COUNT; i++) {
        const a = xOf(i), b = zOf(i), side = Math.max(Math.abs(a), Math.abs(b)), t = Math.min(Math.max((side - ROUND) / (SQUARE - ROUND), 0), 1);
        const circle = Math.hypot(a - x, b - z);
        way[i] = circle + (side - circle) * t * t * (3 - 2 * t);
      }
    },
  };
}
