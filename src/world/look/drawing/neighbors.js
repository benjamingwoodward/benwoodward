// Tells how close a line comes to a longer one that runs beside it.
//
// Boards, frames and rounded corners give many lines side by side. From far away only the first of them should be left, or the drawing
// turns white. So every line is asked how much room it has, and later only drawn while that room is wide enough on the screen.
const BESIDE = .95;                                    // two lines run side by side if they differ by less than 18 degrees
const CELLS = 1 << 16;

/** Lines in a grid of cells, each twice as wide as the distance that is searched, so that only the eight cells around a point matter. */
class Grid {
  constructor(near) { this.near = near; this.head = new Int32Array(CELLS).fill(-1); this.next = []; this.piece = []; }

  cell(i, j, k) { return (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & (CELLS - 1); }

  put(piece, x, y, z) {
    const s = this.near * 2, c = this.cell(Math.floor(x / s), Math.floor(y / s), Math.floor(z / s));
    if (this.head[c] >= 0 && this.piece[this.head[c]] === piece) return;
    this.next.push(this.head[c]);
    this.head[c] = this.piece.push(piece) - 1;
  }
}

export class Neighbors {
  /** distances: how far to look, the smallest first. */
  constructor(distances) { this.grids = distances.map(near => new Grid(near)); this.pieces = []; }

  /** Adds a line for the next ones to be compared with. */
  remember({ points }) {
    for (let i = 3; i < points.length; i += 3) {
      const x = points[i - 3], y = points[i - 2], z = points[i - 1], dx = points[i] - x, dy = points[i + 1] - y, dz = points[i + 2] - z, l = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (l < 1e-4) continue;
      const piece = this.pieces.push(x, y, z, dx / l, dy / l, dz / l, l) / 7 - 1;
      for (const grid of this.grids) for (let n = Math.ceil(l / grid.near), k = 0; k <= n; k++) grid.put(piece, x + dx * k / n, y + dy * k / n, z + dz * k / n);
    }
  }

  /** Meters from a point to the closest line that runs in direction (dx, dy, dz) there. Infinity if there is none in the largest distance. */
  closest(x, y, z, dx, dy, dz) {
    const { pieces } = this;
    for (const grid of this.grids) {
      const { near, head, next, piece } = grid, s = near * 2, i = Math.round(x / s), j = Math.round(y / s), k = Math.round(z / s);
      let best = near;
      for (let c = 0; c < 8; c++) for (let n = head[grid.cell(i - (c & 1), j - (c >> 1 & 1), k - (c >> 2))]; n >= 0; n = next[n]) {
        const p = piece[n] * 7, ux = pieces[p + 3], uy = pieces[p + 4], uz = pieces[p + 5];
        if (Math.abs(dx * ux + dy * uy + dz * uz) < BESIDE) continue;
        const px = x - pieces[p], py = y - pieces[p + 1], pz = z - pieces[p + 2], ahead = px * ux + py * uy + pz * uz;
        if (ahead < -near || ahead > pieces[p + 6] + near) continue;
        best = Math.min(best, Math.sqrt(Math.max(px * px + py * py + pz * pz - ahead * ahead, 0)));
      }
      if (best < near) return best;
    }
    return Infinity;
  }

  /** How much room a line has: the widest gap of three points on it, because one free part is enough to see it. */
  room({ points, length }) {
    let widest = 0;
    for (const part of [.5, .15, .85]) {
      let rest = length * part, i = 3, l = 0;
      for (; ; i += 3) {
        l = Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2], points[i + 2] - points[i - 1]) || 1e-6;
        if (rest <= l || i + 3 >= points.length) break;
        rest -= l;
      }
      const dx = (points[i] - points[i - 3]) / l, dy = (points[i + 1] - points[i - 2]) / l, dz = (points[i + 2] - points[i - 1]) / l;
      widest = Math.max(widest, this.closest(points[i - 3] + dx * rest, points[i - 2] + dy * rest, points[i - 1] + dz * rest, dx, dy, dz));
      if (widest === Infinity) break;
    }
    return widest;
  }
}
