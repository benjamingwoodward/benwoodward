// Strokes on a grid. The ground and the water have far too many strokes to store, so the graphics card works out each one from the number of
// its cell. Cells come in tiles of 8 x 8. In every frame this file picks the tiles that can be seen, from all stroke sizes together, and has them
// drawn with one call, the nearest first. Many tiles are only needed in part, so they are drawn in quarters.
import * as T from 'three';
import { makeBlocks, nearestFirst, outside, sidesOf } from './block.js';
import { PAINT_LAYER } from './crowd.js';
import { thriftOf } from './thrift.js';
export { define } from './pack.js';

const SIDE = 8, TILES = 4096;                          // cells along the side of a tile, and tiles per picture at most
const QUARTER = SIDE * SIDE / 4, ALL = 5;              // cells in a quarter. And how many heights a tile knows: its own, and those of its four squares
const SLIM = .55;                                      // flowers are so much narrower than other strokes. That is how much closer they may come before they are too large
const REACH = 2.6;                                     // cells. So far a stroke may stick out of its tile
const PAINTED = .5;                                    // about this share of the cells gets a stroke, the others are too small or one too many

/** For the vertex shader, after PLACE of strokes.js: the size of the cells, the number of this cell, a rank from 0 to 1 that is spread evenly over neighbors, and `fit`. */
export const CELL = /* glsl */`
attribute vec3 tile; uniform float uThin, uWidest, uAbove; uniform vec3 uBefore;
float cellSize() { return tile.z; }
/* The last three bits of tile.x tell which quarter this is. 0 to 3: one of its four squares. 4 to 7: cells from all over the tile, first those with the lowest ranks */
ivec2 cellId() {
  int n = int(position.z); ivec2 at = ivec2(tile.xy); int part = at.x & 7; at.x -= part;
  if (part < 4) return at + ivec2(part & 1, part >> 1) * ${SIDE / 2} + ivec2(n % ${SIDE / 2}, n / ${SIDE / 2});
  n += (part - 4) * ${QUARTER}; for (int b = 0; b < 3; b++) { int j = (n >> (4 - 2 * b)) & 1, i = ((n >> (5 - 2 * b)) & 1) ^ j; at += ivec2(i, j) << b; } return at;
}
float cellRank(ivec2 c) { int v = 0; for (int b = 0; b < 4; b++) { int i = (c.x >> b) & 1, j = (c.y >> b) & 1; v |= (((i ^ j) << 1) | j) << (2 * (3 - b)); } return (float(v) + .5) / 256.; }
/* Seen from a flat angle strokes stand up toward the eye, so they cover each other more and more. Which share of them is still enough?
   cover: how often they would cover the ground if one looked straight down. facing: dot(N, V). lean: as in place(). most: how many layers there may be. */
float enough(float cover, float facing, float lean, float most) { facing = clamp(facing, .04, 1.); return most / (cover * mix(1., 1. / facing, lean + (1. - lean) * pow(1. - facing, 2.5))); }
/* By how much a stroke has to grow so that it suits the picture. 0: leave it out, it is still too small, one too many, or already so large that finer ones have taken over.
   wide: its width on the screen. least, most: how wide strokes of this kind may be, all in thousandths of the picture's height. share: see \`enough\`.
   rank: see cellRank. pick: a random number, so that neighbors do not leave together. much: comes back as 0 to 1, how far it has left already. */
float fit(float wide, float least, float most, float share, float rank, float pick, out float much) {
  least *= uThin; most = min(most * (.7 + .6 * pick), uWidest * 1.1); much = smoothstep(.8, 1.25, wide / most);
  float size = smoothstep(0., .12, wide / least - .7 - .3 * rank) * smoothstep(0., .15, share * 1.15 - rank) * max(1., least / wide) * (1. - much * much); if (size <= 0.) return 0.;
  /* it can be seen from \`first\` to \`last\`, and a third of that is the most it may take to grow. The large ones also go slowly. For the finest ones nothing would take over */
  vec2 p = (vec2(cellId()) + .5) * cellSize(); vec3 P = vec3(p.x, cameraPosition.y - uAbove, p.y);              /* about where it is, that will do */
  float dist = distance(P, cameraPosition), way = abs(distance(P, uBefore) - dist), first = dist * wide / (least * (.7 + .3 * rank)), last = dist * wide / (most * 1.25);
  return size * slowly(first - dist, way, (first - last) / 3.) * (cellSize() > .5 ? slowly(dist - last, way, (first - last) / 5.) : 1.);
}
`;

/** The same for the processor. */
export const enough = (cover, facing, lean, most) => { facing = Math.min(Math.max(facing, .04), 1); return most / (cover * (1 + (1 / facing - 1) * (lean + (1 - lean) * (1 - facing) ** 2.5))); };

const ball = new Float64Array(4);                      // see `outside` in block.js

export class Field {
  /**
   * sizes: cells in meters. wide: how wide a stroke is, in cells. least: the smallest width on the screen, in thousandths of the picture's height.
   * low, high: the heights between which everything lies. edge: how far the field reaches from the middle of the island.
   * land: { info, heights }, the ground. With it, tiles know how high they lie. wet: this is water, and stays off the land.
   * share: which share of the cells is enough, as in the shader. facing: how steeply the eye looks at it, 0 to 1. Only for what is flat.
   * aloft: cells larger than this are only for the view from high above. behind(ball, at): does a large wall hide this ball, four numbers from `at` on? See ../walls.js.
   */
  constructor(material, { sizes, wide, least, low, high, edge, land = null, wet = false, share = null, aloft = Infinity, behind = () => false }) {
    Object.assign(this, { wide, least, low, high, land, wet, share, aloft, behind, uAir: material.uniforms.uAir, thrift: thriftOf(material.uniforms), group: new T.Group() });
    this.blocks = makeBlocks(material, 'tile', Float32Array, 3, TILES * 2, QUARTER);
    this.blocks.mesh.layers.set(PAINT_LAYER);
    this.group.add(this.blocks.mesh);
    this.grids = sizes.map(size => { const span = size * SIDE, half = Math.ceil(edge / span), count = half * 2; return { size, span, half, count, near: 0, far: 0, heights: new Float32Array(count * count * ALL * 2).fill(NaN) }; });
    this.seen = { size: new Float32Array(TILES), x: new Float32Array(TILES), z: new Float32Array(TILES), far: new Float32Array(TILES), parts: new Uint8Array(TILES), order: new Uint32Array(TILES) };
    this.sides = new Float64Array(20);
    this.last = new T.Vector3(1e6, 0, 0);
  }

  /** Between which heights a square lies, [low, high]. If there is nothing to paint, the lower one is above the upper one. x, z: its corner. size: of its cells. */
  heightsOf(x, z, span, size) {
    if (!this.land) return [this.low, this.high];
    const { info: { n, size: wide }, heights } = this.land, step = wide / n, column = x => Math.floor((x + wide / 2) / step), row = z => Math.floor((wide / 2 - z) / step);
    const a = column(x - size), b = column(x + span + size), c = row(z + span + size), d = row(z - size), inside = a >= 0 && c >= 0 && b < n && d < n;
    let least = inside ? Infinity : -9, most = -Infinity;
    for (let q = Math.max(c, 0); q <= Math.min(d, n - 1); q++) for (let p = Math.max(a, 0); p <= Math.min(b, n - 1); p++) { const h = heights[q * n + p]; if (h < least) least = h; if (h > most) most = h; }
    return (this.wet ? least > .12 : most < -.2) ? [1, 0] : this.wet ? [this.low, this.high] : [Math.max(least, -.3), most];
  }

  /** Writes down the heights of a tile and of its four squares. */
  survey({ size, span, half, heights }, i, j, k) {
    let low = 1, high = 0;
    for (let part = 0; part < 4; part++) {
      const [a, b] = this.heightsOf((i - half + (part & 1) / 2) * span, (j - half + (part >> 1) / 2) * span, span / 2, size);
      heights[k + 2 + part * 2] = a; heights[k + 3 + part * 2] = b;
      if (a > b) continue;
      [low, high] = low > high ? [a, b] : [Math.min(low, a), Math.max(high, b)];
    }
    heights[k] = low; heights[k + 1] = high;
  }

  /** How far away the closest point of a box is, as a square. -1: it is out of the picture, or all of its strokes are too small or too large. h, v: half of its width and height. */
  close({ x, y, z }, cx, cy, cz, h, v, ring, near, far) {
    const dx = Math.abs(x - cx), dy = Math.abs(y - cy), dz = Math.abs(z - cz), ax = Math.max(dx - h, 0), ay = Math.max(dy - v, 0), az = Math.max(dz - h, 0), close = ax * ax + ay * ay + az * az;
    const distant = (dx + h) * (dx + h) + (dy + v) * (dy + v) + (dz + h) * (dz + h);
    if (close > far * far || distant < near * near) return -1;
    ball[0] = cx; ball[1] = cy; ball[2] = cz; ball[3] = Math.sqrt(2 * h * h + v * v) + ring;
    return outside(this.sides, ball, 0) || this.behind(ball, 0) ? -1 : close;
  }

  /** The quarters of a tile that have to be drawn, one bit for each, see cellId. n: which one in `seen`. */
  parts(eye, { size, span, half, count, heights, near, far }, n) {
    const x = this.seen.x[n] / SIDE, z = this.seen.z[n] / SIDE, k = ((z + half) * count + x + half) * ALL * 2, cx = (x + .5) * span, cz = (z + .5) * span;
    let squares = 0, many = 0;
    for (let part = 0; part < 4; part++) {
      const low = heights[k + 2 + part * 2], high = heights[k + 3 + part * 2];
      if (low > high || this.close(eye, cx + ((part & 1) - .5) * span / 2, (low + high) / 2, cz + ((part >> 1) - .5) * span / 2, span / 4, (high - low) / 2, size * REACH, near * SLIM, far) < 0) continue;
      squares |= 1 << part;
      many++;
    }
    if (!this.share || many < 2) return squares;
    // the lowest ranks are enough where one looks at it from a flat angle, and where its strokes are almost too small. See `fit` and what comes before it in the shader
    const dist = Math.max(this.seen.far[n], .01), needed = Math.min(this.share(Math.min(eye.y / dist, 1)) * 1.15, (far / dist * .7 - .7) / .3), shares = Math.max(0, Math.min(4, Math.ceil(needed * 4)));
    return shares < many ? (1 << shares) - 1 << 4 : squares;
  }

  /** Finds the tiles of a grid that the camera can see, and writes them into `seen` from number n on. Returns how many there are then. */
  tiles(eye, grid, n) {
    const { seen, sides, low: floor, high: roof } = this, { x, z } = eye, { size, span, half, count, heights, near, far } = grid, ring = size * REACH;
    const j0 = Math.max(0, Math.floor((z - far) / span) + half), j1 = Math.min(count - 1, Math.floor((z + far) / span) + half);
    for (let j = j0; j <= j1; j++) {
      // the columns of this row that lie between the sides of the picture and are not too far away
      const cz = (j - half + .5) * span, gap = Math.max(Math.abs(z - cz) - span / 2, 0), reach = Math.sqrt(Math.max(far * far - gap * gap, 0));
      let from = (x - reach) / span + half - 1, to = (x + reach) / span + half;
      for (let k = 0; k < 20; k += 4) {
        const a = sides[k], room = (sides[k + 3] + sides[k + 2] * cz + Math.max(sides[k + 1] * floor, sides[k + 1] * roof) + (Math.abs(a) + Math.abs(sides[k + 2])) * span / 2 + ring) / span;
        if (a > 1e-4) from = Math.max(from, half - .5 - room / a); else if (a < -1e-4) to = Math.min(to, half - .5 - room / a); else if (room < 0) to = -1;
      }
      for (let i = Math.max(0, Math.ceil(from)), last = Math.min(count - 1, Math.floor(to)); i <= last; i++) {
        const k = (j * count + i) * ALL * 2;
        if (heights[k] !== heights[k]) this.survey(grid, i, j, k);
        const low = heights[k], top = heights[k + 1];
        if (low > top) continue;
        const cx = (i - half + .5) * span, close = this.close(eye, cx, (low + top) / 2, cz, span / 2, (top - low) / 2, ring, near, far);
        if (close < 0) continue;
        if (n === TILES) return n;
        seen.x[n] = (i - half) * SIDE; seen.z[n] = (j - half) * SIDE; seen.far[n++] = Math.sqrt(close);
      }
    }
    return n;
  }

  /** Finds all that the camera can see. px: size on the screen of one meter at one meter distance. arrival: see drawing/arrival.js. Returns how many tiles. */
  collect(eye, px, arrival) {
    const { seen, wide, least, thrift } = this;
    let n = 0;
    for (const grid of this.grids) {
      const { size, span } = grid, high = size > this.aloft, thin = high ? Math.min(thrift.thin.value, 1) : thrift.thin.value;
      if (high && !this.uAir.value) continue;
      grid.far = size * wide * px / (.7 * least * thin); grid.near = size * wide * px / (thrift.widest.value * 2.2);
      for (let k = n, end = this.tiles(eye, grid, n); k < end; k++) {
        const x = seen.x[k], z = seen.z[k];
        if (arrival && !arrival.reached((x / SIDE + .5) * span, (z / SIDE + .5) * span, span * .75)) continue;       // nothing is painted here yet
        seen.size[n] = size; seen.x[n] = x; seen.z[n] = z; seen.far[n] = seen.far[k];
        seen.parts[n] = this.parts(eye, grid, n++);
      }
    }
    return n;
  }

  /** Call once per frame, before the picture. Returns the number of strokes. */
  update(camera, px, arrival) {
    const eye = camera.position, { seen, thrift, blocks } = this, jumped = eye.distanceToSquared(this.last) > 25;
    this.last.copy(eye);
    sidesOf(camera, this.sides);
    let n = this.collect(eye, px, arrival), drawn = 0;
    if (thrift.weigh(this.group.name || 'field', n * SIDE * SIDE * PAINTED, jumped)) n = this.collect(eye, px, arrival);
    nearestFirst(seen.far, n, seen.order);
    const tiles = blocks.next();
    for (let i = 0; i < n; i++) {
      const k = seen.order[i];
      for (let part = 0, parts = seen.parts[k]; parts && drawn < blocks.most; part++, parts >>= 1) {
        if (!(parts & 1)) continue;
        tiles[drawn * 3] = seen.x[k] + part; tiles[drawn * 3 + 1] = seen.z[k]; tiles[drawn++ * 3 + 2] = seen.size[k];
      }
    }
    blocks.show(drawn);
    return this.count = drawn * QUARTER;
  }

  dispose() { this.blocks.dispose(); }
}
