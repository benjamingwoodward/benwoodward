// Turns the files that art/split.py wrote back into numbers a graphics card understands.
// Plain arrays in, plain arrays out: this runs in a background worker, away from the loop that draws.

/** Small negative numbers were stored as small odd ones. */
const unzig = v => (v >>> 1) ^ -(v & 1);

/** Adds up differences of two bytes each. `at` is where the low bytes start, `high` where the high bytes start. */
function sum16(bytes, at, high, count, out, offset, stride, low, step) {
  for (let i = 0, v = 0, k = offset; i < count; i++, k += stride) {
    v = (v + unzig(bytes[at + i] | bytes[high + i] << 8)) & 65535;
    out[k] = low + v * step;
  }
}

/** Adds up differences of one byte each, into every fourth byte of `out`. */
function sum8(bytes, at, count, out, offset) {
  for (let i = 0, v = 0, k = offset; i < count; i++, k += 4) { v = (v + bytes[at + i]) & 255; out[k] = v; }
}

/** Baked light in 64 steps: green as differences, then how far red and blue are from green. */
function light(bytes, green, red, blue, count, out) {
  const scale = 255 / 63;
  for (let i = 0, v = 0, k = 0; i < count; i++, k += 4) {
    v = (v + bytes[green + i]) & 255;
    out[k] = ((v + bytes[red + i]) & 255) * scale;
    out[k + 1] = v * scale;
    out[k + 2] = ((v + bytes[blue + i]) & 255) * scale;
  }
}

/** Which corners make a triangle: differences of three bytes each, `rows` apart. */
function sum24(bytes, at, rows, count, out) {
  for (let i = 0, v = 0; i < count; i++) {
    v += unzig(bytes[at + i] | bytes[at + rows + i] << 8 | bytes[at + rows * 2 + i] << 16);
    out[i] = v;
  }
}

/**
 * The pieces of a place. The file is one table with a row per corner, written column by column. Per corner afterwards:
 *   position 3 floats in the node's own space
 *   normal   3 signed bytes (+1 unused)
 *   tint     color (sRGB), alpha: material number / 255
 *   sky      how much open sky it sees, tinted by what stands around it; alpha: gloss
 *   lamp     light from lamps and windows, stored as the square root (1 means 6); alpha: glow
 */
export function unpackPieces(bytes, pieces, step) {
  const rows = pieces.reduce((n, p) => n + p.nv, 0), corners = pieces.reduce((n, p) => n + p.ni, 0);
  let row = 0, corner = 0;
  return pieces.map(({ nv, ni, lo, origin = lo, leftBank }) => {
    const column = k => k * rows + row;
    const position = new Float32Array(nv * 3), normal = new Int8Array(nv * 4);
    const tint = new Uint8Array(nv * 4), sky = new Uint8Array(nv * 4), lamp = new Uint8Array(nv * 4);
    const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    for (let axis = 0; axis < 3; axis++) sum16(bytes, column(axis * 2), column(axis * 2 + 1), nv, position, axis, 3, origin[axis], step);
    // The duck pond and the frozen lake share one packed piece.
    if (leftBank) for (let k = 0; k < position.length; k += 3) {
      if (position[k] < 0) { position[k] += leftBank[0]; position[k + 2] += leftBank[1]; }
    }
    sum8(bytes, column(6), nv, sky, 3);                   // gloss
    sum8(bytes, column(7), nv, lamp, 3);                  // glow
    for (let k = 0; k < 3; k++) { sum8(bytes, column(8 + k), nv, normal, k); sum8(bytes, column(12 + k), nv, tint, k); }
    sum8(bytes, column(11), nv, tint, 3);                 // material
    light(bytes, column(15), column(16), column(17), nv, sky);
    light(bytes, column(18), column(19), column(20), nv, lamp);
    sum24(bytes, rows * 21 + corner, corners, ni, index);
    row += nv; corner += ni;
    return { position, normal, tint, sky, lamp, index };
  });
}

/** Height of the ground at any browser coordinate. `heights` is a grid of n x n points over `size` meters, south to north. */
export const heightReader = ({ n, size }, heights) => (x, z) => {
  const u = Math.min(Math.max((x + size / 2) / size * n - .5, 0), n - 1.001);
  const v = Math.min(Math.max((size / 2 - z) / size * n - .5, 0), n - 1.001);
  const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * n + i;
  return (heights[k] * (1 - f) + heights[k + 1] * f) * (1 - g) + (heights[k + n] * (1 - f) + heights[k + n + 1] * f) * g;
};

/** The compact mesh in scripts/pack-terrain.mjs. Grid coordinates predict the old integer coordinates.
 * Add the signed corrections before converting to floats so even points between grid samples come back exactly. */
function gridMesh(bytes, { verts, lo, step }, { n, size, tris }, heights, gridStart, position, index) {
  const cell = size / n;
  sum16(bytes, 0, verts, verts, position, 0, 3, 0, 1);
  sum16(bytes, verts * 2, verts * 3, verts, position, 2, 3, 0, 1);
  for (let i = 0; i < verts; i++) {
    const k = i * 3, x = position[k], z = position[k + 2];
    const east = Math.round(((x + .5) * cell - size / 2 - lo[0]) / step[0]) + unzig(bytes[4 * verts + i]);
    const north = Math.round(((z + .5) * cell - size / 2 - lo[1]) / step[1]) + unzig(bytes[5 * verts + i]);
    const up = Math.round((heights[z * n + x] - lo[2]) / step[2]) + unzig(bytes[6 * verts + i] | bytes[7 * verts + i] << 8);
    position[k] = lo[0] + east * step[0];
    position[k + 1] = lo[2] + up * step[2];
    position[k + 2] = -lo[1] - north * step[1];
  }

  // A triangle either names all three corners or borrows a reversed edge from a recent triangle.
  // The remaining corners are distances back from the next new vertex. Zero introduces that vertex.
  const edges = 8 * verts, start = edges + tris, stride = (gridStart - start) / 3;
  let at = start, next = 0;
  const corner = () => {
    const back = bytes[at] | bytes[at + stride] << 8 | bytes[at + stride * 2] << 16;
    at++;
    return back ? next - back : next++;
  };
  for (let i = 0; i < tris; i++) {
    const k = i * 3, code = bytes[edges + i] - 1;
    if (code < 0) {
      index[k] = corner(); index[k + 1] = corner(); index[k + 2] = corner();
    } else {
      const previous = k - 3 * (1 + Math.floor(code / 9)), from = code % 3, to = Math.floor(code / 3) % 3;
      index[k + to] = index[previous + (from + 1) % 3];
      index[k + (to + 1) % 3] = index[previous + from];
      index[k + (to + 2) % 3] = corner();
    }
  }
  if (next !== verts || at !== start + stride) throw new Error('Incomplete terrain mesh');
}

/** The ground: a mesh to draw (x east, y up, z south), the heights to drive on, and for every point of that grid whether something stands on it (covered: 1). */
export function unpackLand(bytes, land, info) {
  const { verts, lo, step, format } = land;
  const { n, size, tris, hlo, hhi } = info;
  const position = new Float32Array(verts * 3), normal = new Float32Array(verts * 3), index = new Uint32Array(tris * 3), heights = new Float32Array(n * n), covered = new Uint8Array(n * n);

  // each height was stored as how far it is from what its west, south and south-west neighbors suggest. Its lowest bit is not part of it: covered
  const at = format === 'grid-v1' ? bytes.length - 2 * n * n : verts * 6 + tris * 9, scale = (hhi - hlo) / 32767, slope = new Int32Array(n);
  for (let j = 0, i = 0; j < n; j++) {
    for (let k = 0, v = 0; k < n; k++, i++) {
      slope[k] += unzig(bytes[at + i] | bytes[at + n * n + i] << 8);
      v += slope[k];
      heights[i] = hlo + (v & ~1) * scale;
      covered[i] = v & 1;
    }
  }

  if (format === 'grid-v1') gridMesh(bytes, land, info, heights, at, position, index);
  else {
    sum16(bytes, 0, verts, verts, position, 0, 3, lo[0], step[0]);
    sum16(bytes, verts * 2, verts * 3, verts, position, 2, 3, -lo[1], -step[1]);
    sum16(bytes, verts * 4, verts * 5, verts, position, 1, 3, lo[2], step[2]);
    sum24(bytes, verts * 6, tris * 3, tris * 3, index);
  }

  // the grid is finer than the mesh, so it knows better how the light falls on a slope
  const height = heightReader(info, heights), e = size / n;
  for (let i = 0; i < verts * 3; i += 3) {
    const x = position[i], z = position[i + 2];
    const a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), length = Math.hypot(a, 2 * e, b);
    normal[i] = a / length; normal[i + 1] = 2 * e / length; normal[i + 2] = b / length;
  }
  return { position, normal, index, heights, covered };
}
