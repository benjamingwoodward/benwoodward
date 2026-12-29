// The ground is one large mesh, and from the road more than half of it lies outside the picture. So it is cut into patches, and only those
// in front of the camera are drawn, the far ones with fewer triangles. The file keeps triangles that are neighbors on the island together:
// any stretch of it is one patch. Plain arrays, no three.js.

export const PATCH_COUNT = 112;
export const PRECISION = 4096; // displacement units per metre
const COUNT = PATCH_COUNT;
const CELL = 2.65; // meters: in the simple version of a patch, corners this close to each other become one
const WIDE = 1024; // more cells than there are in any direction

/** Keeps the triangles of a list, but only the corners that they use. corners: { position, normal }. */
function pick(corners, index, patch, targets = null) {
  const number = new Map(),
    triangles = index.map((corner) => {
      if (!number.has(corner)) number.set(corner, number.size);
      return number.get(corner);
    });
  const used = [...number.keys()],
    take = (list) =>
      Float32Array.from({ length: used.length * 3 }, (_, i) => list[used[Math.floor(i / 3)] * 3 + (i % 3)]);
  // Every fine vertex has a destination in the coarser mesh. Interpolate
  // its normal as well, otherwise a cliff changes colour when the mesh swaps.
  // Two packed normals leave room for the displacement on a phone.
  const normal = new Int8Array(used.length * 3),
    slope = new Int8Array(used.length * 3);
  const collapse = new Int16Array(used.length * 4);
  for (let i = 0; i < used.length; i++) {
    const a = used[i] * 3,
      b = (targets?.get(used[i]) ?? used[i]) * 3;
    for (let axis = 0; axis < 3; axis++) {
      normal[i * 3 + axis] = Math.round(corners.normal[a + axis] * 127);
      slope[i * 3 + axis] = Math.round(corners.normal[b + axis] * 127);
      collapse[i * 4 + axis] = Math.round((corners.position[b + axis] - corners.position[a + axis]) * PRECISION);
    }
    collapse[i * 4 + 3] = patch;
  }
  return { position: take(corners.position), normal, slope, collapse, index: triangles };
}

/** The same triangles, simpler. Corners for which fixed() is true stay, because a neighbor needs them too. */
function simplify({ position }, index, fixed, cellSize) {
  const cells = new Map(),
    targets = new Map(),
    left = [];
  const goal = (corner) => {
    if (fixed(corner)) return corner;
    const i = corner * 3;
    const x = Math.floor(position[i] / cellSize),
      y = Math.floor(position[i + 1] / cellSize),
      z = Math.floor(position[i + 2] / cellSize);
    const cell = x + WIDE * (z + WIDE * y);
    if (!cells.has(cell)) cells.set(cell, corner);
    const dest = cells.get(cell);
    targets.set(corner, dest);
    return dest;
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = goal(index[i]),
      b = goal(index[i + 1]),
      c = goal(index[i + 2]);
    if (a !== b && b !== c && c !== a) left.push(a, b, c);
  }
  return { index: Uint32Array.from(left), targets };
}

/** Every tier keeps the same shared corners, even where a nearby slope meets the horizon. */
export function cutIntoPatches({ position, normal, index }) {
  const corners = { position, normal },
    share = Math.ceil(index.length / 3 / COUNT) * 3,
    owner = new Int32Array(position.length / 3).fill(-1),
    SHARED = -2;
  index.forEach((corner, i) => {
    const patch = Math.floor(i / share);
    if (owner[corner] !== patch) owner[corner] = owner[corner] === -1 ? patch : SHARED;
  });
  const fixed = (corner) => owner[corner] === SHARED;
  return Array.from({ length: COUNT }, (_, k) => index.slice(k * share, (k + 1) * share))
    .filter(({ length }) => length)
    .map((triangles, patch) => {
      const rough = simplify(corners, triangles, fixed, CELL);
      const horizon = simplify(corners, rough.index, fixed, 2 * CELL);
      return {
        fine: pick(corners, triangles, patch, rough.targets),
        rough: pick(corners, rough.index, patch, horizon.targets),
        horizon: pick(corners, horizon.index, patch),
      };
    });
}
