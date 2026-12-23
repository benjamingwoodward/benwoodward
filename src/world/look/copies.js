// Where the strokes stand. A model is a set of strokes that is stored once, a copy is one place on the island where it stands. For every chunk of a
// copy the graphics card has an entry in a table: how to get from the chunk to the island. This file keeps the table, also for things that move.
import * as T from 'three';
import { CHUNK } from './chunks.js';
import { COPIES, texelsOf } from './strokes.js';

/** What the processor has to know about a chunk on the island: a ball around it (4 numbers), the direction it faces (3), low, limit and the widest stroke, see chunks.js. */
export const BALL = 10;
const MOVES = 1 << 15;                                 // the mark of a copy that moves. In a block it stands next to the place, see strokes.js
const REST = 120;                                      // frames without moving, and it counts as a part of the landscape again

const shown = object => { for (let o = object; o; o = o.parent) if (!o.visible) return false; return true; };

/** places: how many chunks of copies can stand on the island. free: how many vec4 of its own every copy has. */
export function makeCopies(places, free) {
  const texels = texelsOf(free), rows = Math.ceil(places / COPIES), table = new Float32Array(rows * COPIES * texels * 4), sheet = new T.DataTexture(table, COPIES * texels, rows, T.RGBAFormat, T.FloatType);
  const balls = new Float64Array(places * BALL), list = [], spare = [];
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

  /** Writes down where the chunks of a copy are now. */
  const stand = copy => {
    const { model: { chunks }, matrix: { elements: m }, first, count, lamp, numbers } = copy, size = Math.hypot(m[0], m[1], m[2]) || 1;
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
      balls[b + 9] = chunks[c + CHUNK.widest] * size;
      table[t + 12] = lamp[0]; table[t + 13] = lamp[1]; table[t + 14] = lamp[2]; table[t + 15] = size;
      if (free) { table[t + 16] = m[12]; table[t + 17] = m[13]; table[t + 18] = m[14]; for (let k = 0; k < free * 4; k++) table[t + 20 + k] = numbers[k] ?? 0; }
      sheet.addUpdateRange(t, texels * 4);
    }
    copy.size = size;
    sheet.needsUpdate = true;
  };

  return {
    /** The table, the balls, and all copies. */
    sheet, balls, list,
    get used() { return used; },
    /**
     * Puts a stored model somewhere. Returns null if there is no room left. lamp: lamplight that falls on it. numbers: up to 4 * free, for the shader.
     * owner: a mesh that it moves with, and hides with. number: which of its instances, if it has any. From one picture to the next an instance can stand for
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
    dispose() { sheet.dispose(); },
  };
}
