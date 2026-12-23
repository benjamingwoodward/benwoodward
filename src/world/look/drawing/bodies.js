// From the air only the big bodies of a place count: walls, roofs, chimneys, stones. Posts, bars and boards are left out.
// Plain arrays in, plain arrays out: this runs in the background worker, and the drawing on the page is made with it as well (scripts/draw-island.mjs).

export const STONE = 5;                                // the number of the material in the models
const STEEP = .75;                                     // faces that look up more than this are level

/** Corners at the same place get the same number: that of the first one there. */
function weld(position) {
  const count = position.length / 3, first = new Int32Array(count), mask = 2 ** Math.ceil(Math.log2(count * 2 + 2)) - 1, table = new Int32Array(mask + 1).fill(-1), at = i => Math.round(position[i] * 1000);
  for (let i = 0; i < count; i++) {
    const x = at(i * 3), y = at(i * 3 + 1), z = at(i * 3 + 2);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask, j;
    while ((j = table[h]) >= 0 && (at(j * 3) !== x || at(j * 3 + 1) !== y || at(j * 3 + 2) !== z)) h = (h + 1) & mask;
    if (j < 0) table[h] = j = i;
    first[i] = j;
  }
  return first;
}

/**
 * The big bodies of a piece: [{ index, wide, high, top, material }]. A body is what hangs together.
 * index: its triangles, as corners of the piece. Corners at the same place have the same number. wide: how wide it is on average, high: from its lowest to its highest point, top: where that is, all in meters.
 * narrow: a post or a board is narrower than that. small: square meters, all of its faces together. material: the number in the model.
 */
export function bigBodies({ position, index, tint }, { narrow = .35, small = 1.5 } = {}) {
  const count = position.length / 3, corner = weld(position), owner = corner.slice(), area = new Float32Array(count), low = new Float32Array(count * 3).fill(Infinity), high = new Float32Array(count * 3).fill(-Infinity), sum = new Int32Array(count);
  const find = i => { while (owner[i] !== i) i = owner[i] = owner[owner[i]]; return i; };
  for (let i = 0; i < index.length; i += 3) {
    const body = find(index[i]);
    owner[find(index[i + 1])] = body;
    owner[find(index[i + 2])] = body;
  }
  for (let i = 0; i < index.length; i += 3) {
    const o = find(index[i]), a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
    for (const p of [a, b, c]) for (let k = 0; k < 3; k++) {
      if (position[p + k] < low[o * 3 + k]) low[o * 3 + k] = position[p + k];
      if (position[p + k] > high[o * 3 + k]) high[o * 3 + k] = position[p + k];
    }
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2], vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    area[o] += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    sum[o] += 3;
  }
  const bodies = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const o = find(index[i]);
    if (!bodies.has(o)) {
      const wide = area[o] / 2 / Math.hypot(...[0, 1, 2].map(k => high[o * 3 + k] - low[o * 3 + k]));
      bodies.set(o, area[o] > small && wide > narrow ? { index: new Uint32Array(sum[o]), wide, high: high[o * 3 + 1] - low[o * 3 + 1], top: high[o * 3 + 1], material: tint ? tint[index[i] * 4 + 3] : 0, filled: 0 } : null);
    }
    const body = bodies.get(o);
    if (body) for (let k = 0; k < 3; k++) body.index[body.filled++] = corner[index[i + k]];
  }
  return [...bodies.values()].filter(Boolean).map(({ filled, ...body }) => body);
}

/** A rough rock of the hill. It has no outline that a pen could follow, see hill.js. The low ones on the shore have one. */
export const isRock = ({ index, high, top, material }) => material === STONE && high > 1.5 && top > 3 && index.length > 150;

/** The same bodies without their level faces. What is left are the triangles that can cross the ground, see feet.js. */
export function steepOnly({ position }, bodies) {
  const isSteep = (a, b, c) => {
    const [ux, uy, uz, vx, vy, vz] = [b, c].flatMap(q => [0, 1, 2].map(k => position[q * 3 + k] - position[a * 3 + k])), y = uz * vx - ux * vz;
    return Math.abs(y) < STEEP * Math.hypot(uy * vz - uz * vy, y, ux * vy - uy * vx);
  };
  return bodies.map(body => ({ ...body, index: body.index.filter((_, i, all) => { const t = i - i % 3; return isSteep(all[t], all[t + 1], all[t + 2]); }) }));
}
