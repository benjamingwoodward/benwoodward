// From far away nobody can see that a board has rounded edges. So every piece gets a second, shorter list of triangles, found in the background
// while it is unpacked: corners that lie within a hand's breadth, face the same way and have the same color become one.
// Plain arrays, no three.js.
//
// Both lists travel as one: first all triangles, then the coarse ones.

const HAND = .15;                                      // meters

/** What makes two corners alike: the cell of space they lie in (ten bits per axis), and which way they face, their color and their material. */
function kindsOf({ position, normal, tint }, count) {
  const cell = new Int32Array(count), kind = new Int32Array(count), low = [Infinity, Infinity, Infinity];
  for (let i = 0; i < count * 3; i++) low[i % 3] = Math.min(low[i % 3], position[i]);
  const step = axis => i => (position[i * 3 + axis] - low[axis]) / HAND & 1023, x = step(0), y = step(1), z = step(2);
  for (let i = 0, k = 0; i < count; i++, k += 4) {
    cell[i] = x(i) | y(i) << 10 | z(i) << 20;
    kind[i] = Math.round(normal[k] / 127) + 1 | Math.round(normal[k + 1] / 127) + 1 << 2 | Math.round(normal[k + 2] / 127) + 1 << 4
      | tint[k] >> 5 << 6 | tint[k + 1] >> 5 << 9 | tint[k + 2] >> 5 << 12 | tint[k + 3] << 15;
  }
  return { cell, kind };
}

/**
 * shape: from unpackPieces. Returns its new index, and `whole`: how many of the numbers in there are the complete shape.
 * The coarse triangles come after those. They use the same corners.
 */
export function withCoarse(shape) {
  const { position, index } = shape, count = position.length / 3, { cell, kind } = kindsOf(shape, count);
  const bits = Math.ceil(Math.log2(count + 1)) + 1, slots = new Int32Array(1 << bits).fill(-1), first = new Uint32Array(count);
  for (let i = 0; i < count; i++) {                    // a hash table: every corner finds the first one of its kind
    let at = Math.imul(Math.imul(cell[i], 0x9E3779B1) ^ kind[i], 0x85EBCA6B) >>> 32 - bits;
    while (slots[at] >= 0 && (cell[slots[at]] !== cell[i] || kind[slots[at]] !== kind[i])) at = at + 1 & slots.length - 1;
    if (slots[at] < 0) slots[at] = i;
    first[i] = slots[at];
  }
  const whole = index.length, both = new index.constructor(whole * 2);
  let n = whole;
  both.set(index);
  for (let i = 0; i < whole; i += 3) {
    const a = first[index[i]], b = first[index[i + 1]], c = first[index[i + 2]];
    if (a !== b && b !== c && c !== a) { both[n++] = a; both[n++] = b; both[n++] = c; }
  }
  return { index: both.slice(0, n), whole };
}
