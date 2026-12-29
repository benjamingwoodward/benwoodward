// The ground is one large mesh, and from the road more than half of it lies outside the picture. So it is cut into patches, and only those
// in front of the camera are drawn, the far ones with fewer triangles. The file keeps triangles that are neighbors on the island together:
// any stretch of it is one patch. Plain arrays, no three.js.

const COUNT = 112;
const CELL = 2.65;                                     // meters: in the simple version of a patch, corners this close to each other become one
const WIDE = 1024;                                     // more cells than there are in any direction

/** Keeps the triangles of a list, but only the corners that they use. corners: { position, normal }. */
function pick(corners, index) {
  const number = new Map(), triangles = index.map(corner => { if (!number.has(corner)) number.set(corner, number.size); return number.get(corner); });
  const used = [...number.keys()], take = list => Float32Array.from({ length: used.length * 3 }, (_, i) => list[used[Math.floor(i / 3)] * 3 + i % 3]);
  return { position: take(corners.position), normal: take(corners.normal), index: triangles };
}

/** The same triangles, simpler. Corners for which fixed() is true stay, because a neighbor needs them too. */
function simplify({ position }, index, fixed, cellSize) {
  const cells = new Map(), left = [];
  const goal = corner => {
    if (fixed(corner)) return corner;
    const i = corner * 3;
    const x = Math.floor(position[i] / cellSize), y = Math.floor(position[i + 1] / cellSize), z = Math.floor(position[i + 2] / cellSize);
    const cell = x + WIDE * (z + WIDE * y);
    if (!cells.has(cell)) cells.set(cell, corner);
    return cells.get(cell);
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = goal(index[i]), b = goal(index[i + 1]), c = goal(index[i + 2]);
    if (a !== b && b !== c && c !== a) left.push(a, b, c);
  }
  return Uint32Array.from(left);
}

/** Every tier keeps the same shared corners, even where a nearby slope meets the horizon. */
export function cutIntoPatches({ position, normal, index }) {
  const corners = { position, normal }, share = Math.ceil(index.length / 3 / COUNT) * 3, owner = new Int32Array(position.length / 3).fill(-1), SHARED = -2;
  index.forEach((corner, i) => { const patch = Math.floor(i / share); if (owner[corner] !== patch) owner[corner] = owner[corner] === -1 ? patch : SHARED; });
  const fixed = corner => owner[corner] === SHARED;
  return Array.from({ length: COUNT }, (_, k) => index.slice(k * share, (k + 1) * share)).filter(({ length }) => length).map(triangles => {
    const rough = simplify(corners, triangles, fixed, CELL);
    return { fine: pick(corners, triangles), rough: pick(corners, rough), horizon: pick(corners, simplify(corners, rough, fixed, 2 * CELL)) };
  });
}
