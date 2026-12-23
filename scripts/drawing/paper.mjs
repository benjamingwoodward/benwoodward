// Lines on paper: lists of points [x, y] in meters, and at the end the path data that a page can draw. For sheet.mjs.

export const range = (from, to, step) => Array.from({ length: Math.max(Math.floor((to - from) / step + 1e-9) + 1, 0) }, (_, i) => from + i * step);
export const lengthOf = line => line.reduce((sum, [x, y], i) => i ? sum + Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0, 0);
export const deci = ([x, y]) => [Math.round(x * 10), Math.round(y * 10)];
const apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Drops points that lie within `slack` of a straight line between their neighbors. */
export function simplify(line, slack) {
  if (line.length < 3) return line;
  const [ax, ay] = line[0], [bx, by] = line.at(-1), length = Math.hypot(bx - ax, by - ay);
  let far = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = line[i], t = length ? Math.min(Math.max(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length ** 2, 0), 1) : 0, off = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t);
    if (off > far) [far, at] = [off, i];
  }
  return far <= slack ? [line[0], line.at(-1)] : [...simplify(line.slice(0, at + 1), slack).slice(0, -1), ...simplify(line.slice(at), slack)];
}

/** Lines whose ends are closer together than `near` become one, so that the pen does not have to be lifted there. */
export function join(lines, near) {
  const joined = new Set(), cells = new Map(), cellOf = ([x, y]) => [Math.floor(x / near), Math.floor(y / near)];
  const enter = (line, what) => { for (const p of [line[0], line.at(-1)]) { const key = cellOf(p).join(); if (!cells.has(key)) cells.set(key, new Set()); cells.get(key)[what](line); } };
  /** The line that begins or ends closest to p. */
  const closest = p => {
    const [i, j] = cellOf(p);
    let best = null, away = near;
    for (let k = 0; k < 9; k++) for (const line of cells.get([i + k % 3 - 1, j + Math.floor(k / 3) - 1].join()) ?? []) {
      const d = Math.min(apart(line[0], p), apart(line.at(-1), p));
      if (d < away) [best, away] = [line, d];
    }
    return best;
  };
  for (let line of lines) {
    for (let turn = 0; turn < 2; turn++) {             // first at its end, then at its start
      const end = line.at(-1), other = closest(end);
      if (other) {
        joined.delete(other);
        enter(other, 'delete');
        line = [...line, ...(apart(other[0], end) <= apart(other.at(-1), end) ? other : other.toReversed())];
      }
      line = line.toReversed();
    }
    joined.add(line);
    enter(line, 'add');
  }
  return [...joined];
}

/** The order in which a pen draws lines: from the left, and then always on with the one that begins or ends closest to where it is. */
export function inOrder(lines) {
  const rest = new Set(lines), order = [];
  for (let at = [-1e3, 0]; rest.size;) {
    let best = null, away = Infinity;
    for (const line of rest) { const d = Math.min(apart(line[0], at), apart(line.at(-1), at)); if (d < away) [best, away] = [line, d]; }
    rest.delete(best);
    order.push(apart(best[0], at) <= apart(best.at(-1), at) ? best : best.toReversed());
    at = order.at(-1).at(-1);
  }
  return order;
}

/** As path data in decimeters. Each point is written as far as it is from the one before. */
export function write(lines) {
  let out = '';
  for (const line of lines) {
    const points = line.map(deci), steps = points.slice(1).map(([x, y], i) => [x - points[i][0], y - points[i][1]]).filter(([x, y]) => x || y);
    if (steps.length) out += `M${points[0].join(' ')}l${steps.map(step => step.join(' ')).join(' ')}`.replaceAll(' -', '-');
  }
  return out;
}

/** The outline of an area in a picture of W x H pixels, as closed lines of [x, y] in pixels. inside(i): does pixel i belong to it? slack: how far a line may be off. least: how large an area has to be. */
export function outline(inside, W, H, slack, least = (slack * 8) ** 2) {
  const on = new Map(), name = (x, y) => y * (W + 1) + x, is = (x, y) => x >= 0 && y >= 0 && x < W && y < H && inside(y * W + x), rings = [];
  const step = (a, b) => { if (on.has(a)) on.get(a).push(b); else on.set(a, [b]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (is(x, y)) {              // clockwise around every pixel, but only where its neighbor is outside
    if (!is(x, y - 1)) step(name(x, y), name(x + 1, y));
    if (!is(x + 1, y)) step(name(x + 1, y), name(x + 1, y + 1));
    if (!is(x, y + 1)) step(name(x + 1, y + 1), name(x, y + 1));
    if (!is(x - 1, y)) step(name(x, y + 1), name(x, y));
  }
  for (const [start, ways] of on) while (ways.length) {
    const ring = [start];
    do ring.push(on.get(ring.at(-1)).pop()); while (ring.at(-1) !== start);
    const points = ring.map(a => [a % (W + 1) - .5, Math.floor(a / (W + 1)) - .5]), half = points.length >> 1;
    const area = points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + (x * v - u * y) / 2; }, 0);
    if (Math.abs(area) > least) rings.push([...simplify(points.slice(0, half + 1), slack).slice(0, -1), ...simplify(points.slice(half), slack)]);
  }
  return rings;
}
