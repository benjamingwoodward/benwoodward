// Finds the lines at which a grid of numbers has a certain value: the shore, for example, is where the height of the ground is 0.

/**
 * at(i, j): the value at a point of the grid. Returns lists of points [[i, j], ...], also between the points of the grid. A closed line ends where it started.
 */
export function contour(at, columns, rows, level) {
  // The line enters and leaves a cell through its sides. Each side has a number, and `joined` knows the sides that a line runs on to.
  const joined = new Map(), join = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) if (joined.has(p)) joined.get(p).push(q); else joined.set(p, [q]); };
  const across = (i, j) => (j * columns + i) * 2, down = (i, j) => (j * columns + i) * 2 + 1;
  const read = (row, j) => { for (let i = 0; i < columns; i++) row[i] = at(i, j) > level; return row; };
  let above = read(new Uint8Array(columns), 0), below = new Uint8Array(columns);
  for (let j = 1; j < rows; j++) {
    read(below, j);
    for (let i = 1; i < columns; i++) {
      const a = above[i - 1], b = above[i], c = below[i], d = below[i - 1];
      if (a === b && b === c && c === d) continue;
      const sides = [];
      if (a !== b) sides.push(across(i - 1, j - 1));
      if (b !== c) sides.push(down(i, j - 1));
      if (c !== d) sides.push(across(i - 1, j));
      if (d !== a) sides.push(down(i - 1, j - 1));
      join(sides[0], sides[1]);
      if (sides.length > 2) join(sides[2], sides[3]);
    }
    [above, below] = [below, above];
  }
  const pointOn = side => {
    const upright = side % 2, k = (side - upright) / 2, i = k % columns, j = (k - i) / columns, a = at(i, j), b = upright ? at(i, j + 1) : at(i + 1, j), t = (level - a) / (b - a);
    return upright ? [i, j + t] : [i + t, j];
  };
  const lines = [], follow = first => {
    const line = [pointOn(first)];
    for (let side = first, next; (next = joined.get(side).pop()) !== undefined; side = next) {
      const back = joined.get(next);
      back.splice(back.indexOf(side), 1);
      line.push(pointOn(next));
    }
    lines.push(line);
  };
  for (const [side, others] of joined) if (others.length === 1) follow(side);          // lines that end at the border of the grid
  for (const [side, others] of joined) if (others.length) follow(side);
  return lines;
}
