// The ground is one large mesh, and from the road more than half of it lies outside the picture. So it is cut into patches, and only those
// in front of the camera are drawn, the far ones with fewer triangles. The file keeps triangles that are neighbors on the island together:
// any stretch of it is one patch. Plain arrays, no three.js.

const COUNT = 32;
const CELL = 1.5;                                      // meters: in the simple version of a patch, corners this close to each other become one
const WIDE = 1024;                                     // more cells than there are in any direction

/** Keeps the triangles of a list, but only the corners that they use. corners: { position, normal }. */
function pick(corners, index) {
  const number = new Map(), triangles = index.map(corner => { if (!number.has(corner)) number.set(corner, number.size); return number.get(corner); });
  const used = [...number.keys()], take = list => Float32Array.from({ length: used.length * 3 }, (_, i) => list[used[Math.floor(i / 3)] * 3 + i % 3]);
  return { position: take(corners.position), normal: take(corners.normal), index: triangles };
}

/** The same triangles, simpler. Corners for which fixed() is true stay, because a neighbor needs them too. */
function simplify({ position }, index, fixed) {
  const cells = new Map(), left = [];
  const goal = corner => {
    if (fixed(corner)) return corner;
    const [x, y, z] = [0, 1, 2].map(k => Math.floor(position[corner * 3 + k] / CELL)), cell = x + WIDE * (z + WIDE * y);
    if (!cells.has(cell)) cells.set(cell, corner);
    return cells.get(cell);
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = goal(index[i]), b = goal(index[i + 1]), c = goal(index[i + 2]);
    if (a !== b && b !== c && c !== a) left.push(a, b, c);
  }
  return Uint32Array.from(left);
}

/** land: from unpackLand. Returns a list of { fine, rough }, both { position, normal, index }. */
export function cutIntoPatches({ position, normal, index }) {
  const corners = { position, normal }, share = Math.ceil(index.length / 3 / COUNT) * 3, owner = new Int32Array(position.length / 3).fill(-1), SHARED = -2;
  index.forEach((corner, i) => { const patch = Math.floor(i / share); if (owner[corner] !== patch) owner[corner] = owner[corner] === -1 ? patch : SHARED; });
  return Array.from({ length: COUNT }, (_, k) => index.slice(k * share, (k + 1) * share)).filter(({ length }) => length).map(triangles => ({
    fine: pick(corners, triangles),
    rough: pick(corners, simplify(corners, triangles, corner => owner[corner] === SHARED)),
  }));
}
