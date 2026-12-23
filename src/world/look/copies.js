// Where the strokes stand. A model is a set of strokes that is stored once, a copy is one place on the island where it stands. For every chunk of a
// copy the graphics card has an entry in a table: how to get from the chunk to the island. This file keeps the table, also for things that move.
import * as T from 'three';
import { CHUNK } from './chunks.js';
import { widthOf } from './pack.js';
import { COPIES, texelsOf } from './strokes.js';

/** What the processor has to know about a chunk on the island: a ball around it (4 numbers), the direction it faces (3), low and limit, see chunks.js. */
export const BALL = 9;
const MOVES = 1 << 15;                                 // the mark of a copy that moves. In a block it stands next to the place, see strokes.js
const REST = 120;                                      // frames without moving, and it counts as a part of the landscape again
const STRAY = .3, ROUGH = 14;                          // meters that wind moves a stroke. And how far its rough place can be from the exact one, in steps of its chunk
const WIDE = Float64Array.from({ length: 256 }, (_, code) => widthOf(code << 18));       // meters

const length = (x, y, z) => Math.sqrt(x * x + y * y + z * z);          // Math.hypot leaves garbage behind
const shown = object => { for (let o = object; o; o = o.parent) if (!o.visible) return false; return true; };

/** places: how many chunks of copies can stand on the island. free: how many vec4 of its own every copy has. */
export function makeCopies(places, free) {
  const texels = texelsOf(free), rows = Math.ceil(places / COPIES), table = new Float32Array(rows * COPIES * texels * 4), sheet = new T.DataTexture(table, COPIES * texels, rows, T.RGBAFormat, T.FloatType);
  const balls = new Float64Array(places * BALL), whole = new Float64Array(places * 4), list = [], spare = [];
  let used = 0;
  sheet.needsUpdate = true;

  /** Finds `n` places in a row in the table. */
  const reserve = n => {
    const k = spare.findIndex(s => s.count === n);
    if (k >= 0) return spare.splice(k, 1)[0].first;
    if (used + n > rows * COPIES) return -1;
    used += n;
    return used - n;
  };

  /** Writes down where the chunks of a copy are now, and in `whole` a ball around all of them. */
  const stand = copy => {
    const { model: { chunks }, matrix: { elements: m }, first, count, lamp, numbers } = copy, size = length(m[0], m[1], m[2]) || 1;
    for (let i = 0; i < count; i++) {
      const c = i * CHUNK.size, x = chunks[c + CHUNK.x], y = chunks[c + CHUNK.y], z = chunks[c + CHUNK.z], step = chunks[c + CHUNK.step], t = (first + i) * texels * 4, b = (first + i) * BALL;
      const u = chunks[c + CHUNK.middle], v = chunks[c + CHUNK.middle + 1], w = chunks[c + CHUNK.middle + 2], p = chunks[c + CHUNK.facing] / size, q = chunks[c + CHUNK.facing + 1] / size, r = chunks[c + CHUNK.facing + 2] / size;
      for (let k = 0; k < 3; k++) {
        const a = m[k], d = m[4 + k], e = m[8 + k];
        table[t + k * 4] = a * step; table[t + k * 4 + 1] = d * step; table[t + k * 4 + 2] = e * step; table[t + k * 4 + 3] = a * x + d * y + e * z + m[12 + k];
        balls[b + k] = a * u + d * v + e * w + m[12 + k];
        balls[b + 4 + k] = a * p + d * q + e * r;
      }
      balls[b + 3] = chunks[c + CHUNK.radius] * size;
      balls[b + 7] = chunks[c + CHUNK.low] * size + balls[b + 4] * m[12] + balls[b + 5] * m[13] + balls[b + 6] * m[14];
      balls[b + 8] = chunks[c + CHUNK.limit];
      table[t + 12] = lamp[0]; table[t + 13] = lamp[1]; table[t + 14] = lamp[2]; table[t + 15] = size;
      if (free) { table[t + 16] = m[12]; table[t + 17] = m[13]; table[t + 18] = m[14]; for (let k = 0; k < free * 4; k++) table[t + 20 + k] = numbers[k] ?? 0; }
      sheet.addUpdateRange(t, texels * 4);
    }
    copy.size = size;
    sheet.needsUpdate = true;
    let x = 0, y = 0, z = 0, r = 0;
    for (let b = first * BALL; b < (first + count) * BALL; b += BALL) { x += balls[b] / count; y += balls[b + 1] / count; z += balls[b + 2] / count; }
    for (let b = first * BALL; b < (first + count) * BALL; b += BALL) r = Math.max(r, length(balls[b] - x, balls[b + 1] - y, balls[b + 2] - z) + balls[b + 3]);
    whole[first * 4] = x; whole[first * 4 + 1] = y; whole[first * 4 + 2] = z; whole[first * 4 + 3] = r;
  };

  return {
    /** The table, the balls around the chunks, the balls around whole copies (x, y, z and radius, at the first place of the copy), and all copies. */
    sheet, balls, whole, list,
    get used() { return used; },
    /**
     * Puts a stored model somewhere. Returns null if there is no room left. lamp: lamplight that falls on it. numbers: up to 4 * free, for the shader.
     * owner: a mesh that it moves with, and hides with, or something that is not a mesh and only hides it, with `visible`. number: which of its instances, if it has any. From one picture to the next an instance can stand for
     * another animal, so all of them have the same random numbers (salt). Otherwise the strokes of an animal would change whenever it gets another number.
     */
    put(model, matrix, { lamp = [0, 0, 0], numbers = [], owner = null, number = -1 } = {}) {
      const count = model.chunks.length / CHUNK.size, first = reserve(count);
      if (first < 0) return null;
      const copy = { model, first, count, matrix, lamp, numbers, owner, number, was: new T.Matrix4().copy(matrix), size: 1, salt: number < 0 && model.copies ? 1 + model.copies % 31 : 0, born: -1, mark: 0, rest: 0 };
      model.copies++;
      list.push(copy);
      stand(copy);
      return copy;
    },
    /** Changes the matrix, lamp or numbers of a copy. */
    set(copy, more) {
      Object.assign(copy, more);
      if (more.matrix) copy.matrix = more.matrix.clone();
      stand(copy);
    },
    remove(copy) {
      list.splice(list.indexOf(copy), 1);
      spare.push({ first: copy.first, count: copy.count });
    },
    /** Something that moves takes its strokes along. Returns false while it is hidden, or while its owner draws fewer instances. */
    follow(copy) {
      const { owner, number, matrix, was } = copy;
      if (!owner) return true;
      if (!owner.isObject3D) return owner.visible;
      if (!shown(owner) || number >= owner.count) return false;
      if (number >= 0) {
        matrix.fromArray(owner.instanceMatrix.array, number * 16).premultiply(owner.matrixWorld);
        copy.lamp = owner.geometry.attributes.lampThere?.array.subarray(number * 3, number * 3 + 3) ?? copy.lamp;
      } else matrix.copy(owner.matrixWorld);
      if (was.equals(matrix)) { if (copy.mark && ++copy.rest > REST) copy.mark = 0; return true; }
      copy.mark = MOVES;
      copy.rest = 0;
      was.copy(matrix);
      stand(copy);
      return true;
    },
    /**
     * Looks at some strokes near the eye. How many lanes does the widest of those in the picture need, see strokes.js? 0: none is in the picture.
     * place: of their chunk. model, block, from, count: which strokes. view: the eye, the sides of the picture (see sidesOf in block.js), and how many
     * lanes a stroke needs that is one meter wide and one meter away. Whole numbers and objects only, because every other number would leave garbage.
     */
    lanes(place, { rough, blocks }, block, from, count, { eye, sides, lanes }) {
      const t = place * texels * 4, size = table[t + 15], out = -blocks[block * 2 + 1] * size - STRAY, off = ROUGH * length(table[t], table[t + 4], table[t + 8]);
      const a = table[t] * 16, b = table[t + 1] * 16, c = table[t + 2] * 16, d = table[t + 4] * 16, e = table[t + 5] * 16, f = table[t + 6] * 16, g = table[t + 8] * 16, h = table[t + 9] * 16, i = table[t + 10] * 16;
      const x = table[t + 3] - eye.x, y = table[t + 7] - eye.y, z = table[t + 11] - eye.z;
      let most = 0;
      for (let n = from; n < from + count; n++) {
        const word = rough[n], u = (word & 255) + .47, v = (word >>> 16 & 255) + .47, w = (word >>> 8 & 255) + .47, p = a * u + b * v + c * w + x, q = d * u + e * v + f * w + y, r = g * u + h * v + i * w + z;
        if (sides[0] * p + sides[1] * q + sides[2] * r < out || sides[4] * p + sides[5] * q + sides[6] * r < out || sides[8] * p + sides[9] * q + sides[10] * r < out || sides[12] * p + sides[13] * q + sides[14] * r < out) continue;
        const looks = WIDE[word >>> 24] / Math.max(Math.sqrt(p * p + q * q + r * r) - off, .01);
        if (looks > most) most = looks;
      }
      return most && Math.max(Math.ceil(most * size * lanes), 1);
    },
    dispose() { sheet.dispose(); },
  };
}
