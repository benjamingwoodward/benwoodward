// Strokes on a grid. The ground and the water have far too many strokes to store, so the graphics card works out each one from the number of
// its cell. Cells come in tiles of 8 x 8. In every frame this file picks the tiles that can be seen, from all stroke sizes together,
// and has them drawn with one call, the nearest first.
import * as T from 'three';
import { BLOCK, makeBlocks, nearestFirst, outside, sidesOf } from './block.js';
import { PAINT_LAYER } from './crowd.js';
import { thriftOf } from './thrift.js';
export { define } from './pack.js';

const SIDE = 8, TILES = 4096;                          // cells along the side of a tile, and tiles per picture at most
const REACH = 2.6;                                     // cells. So far a stroke may stick out of its tile
const PAINTED = .5;                                    // about this share of the cells gets a stroke, the others are too small or one too many

/** For the vertex shader, after PLACE of strokes.js: the size of the cells, the number of this cell, a rank from 0 to 1 that is spread evenly over neighbors, and `fit`. */
export const CELL = /* glsl */`
attribute vec3 tile; uniform float uThin, uWidest, uAbove; uniform vec3 uBefore;
float cellSize() { return tile.z; }
ivec2 cellId() { int n = int(position.z); return ivec2(tile.xy) + ivec2(n % ${SIDE}, n / ${SIDE}); }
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

export class Field {
  /**
   * sizes: cells in meters. wide: how wide a stroke is, in cells. least: the smallest width on the screen, in thousandths of the picture's height.
   * low, high: the heights between which everything lies. edge: how far the field reaches from the middle of the island.
   * land: { info, heights }, the ground. With it, tiles know how high they lie. wet: this is water, and stays off the land.
   */
  constructor(material, { sizes, wide, least, low, high, edge, land = null, wet = false }) {
    Object.assign(this, { wide, least, low, high, land, wet, thrift: thriftOf(material.uniforms), group: new T.Group() });
    this.blocks = makeBlocks(material, 'tile', Float32Array, 3, TILES);
    this.blocks.mesh.layers.set(PAINT_LAYER);
    this.group.add(this.blocks.mesh);
    this.grids = sizes.map(size => { const span = size * SIDE, half = Math.ceil(edge / span), count = half * 2; return { size, span, half, count, heights: new Float32Array(count * count * 2).fill(NaN) }; });
    this.seen = { size: new Float32Array(TILES), x: new Float32Array(TILES), z: new Float32Array(TILES), far: new Float32Array(TILES), order: new Uint32Array(TILES) };
    this.sides = new Float64Array(20);
    this.last = new T.Vector3(1e6, 0, 0);
  }

  /** Between which heights a tile lies. If there is nothing to paint, the lower one is above the upper one. */
  survey({ size, span, half, count, heights }, i, j, k) {
    let low = this.low, high = this.high;
    if (this.land) {
      const { info: { n, size: wide }, heights: land } = this.land, step = wide / n, column = x => Math.floor((x + wide / 2) / step), row = z => Math.floor((wide / 2 - z) / step);
      const x = (i - half) * span, z = (j - half) * span, a = column(x - size), b = column(x + span + size), c = row(z + span + size), d = row(z - size), inside = a >= 0 && c >= 0 && b < n && d < n;
      let least = inside ? Infinity : -9, most = -Infinity;
      for (let q = Math.max(c, 0); q <= Math.min(d, n - 1); q++) for (let p = Math.max(a, 0); p <= Math.min(b, n - 1); p++) { const h = land[q * n + p]; if (h < least) least = h; if (h > most) most = h; }
      if (this.wet ? least > .12 : most < -.2) { low = 1; high = 0; } else if (!this.wet) { low = Math.max(least, -.3); high = most; }
    }
    heights[k] = low; heights[k + 1] = high;
  }

  /** Finds the tiles that the camera can see. px: size on the screen of one meter at one meter distance. arrival: see drawing/arrival.js. Returns how many. */
  collect({ x, y, z }, px, arrival) {
    const { seen, sides, wide, least, thrift } = this, most = this.blocks.most;
    let n = 0;
    for (const grid of this.grids) {
      const { size, span, half, count, heights } = grid, far = size * wide * px / (.7 * least * thrift.thin.value), near = size * wide * px / (thrift.widest.value * 2.2), ring = size * REACH;
      const i0 = Math.max(0, Math.floor((x - far) / span) + half), i1 = Math.min(count - 1, Math.floor((x + far) / span) + half), j0 = Math.max(0, Math.floor((z - far) / span) + half), j1 = Math.min(count - 1, Math.floor((z + far) / span) + half);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = (j * count + i) * 2;
        if (heights[k] !== heights[k]) this.survey(grid, i, j, k);
        const low = heights[k], high = heights[k + 1];
        if (low > high) continue;
        // the closest and the farthest point of the tile
        const cx = (i - half + .5) * span, cz = (j - half + .5) * span, cy = (low + high) / 2, dx = Math.abs(x - cx), dy = Math.abs(y - cy), dz = Math.abs(z - cz), h = span / 2, v = (high - low) / 2;
        const ax = Math.max(dx - h, 0), ay = Math.max(dy - v, 0), az = Math.max(dz - h, 0), close = ax * ax + ay * ay + az * az, distant = (dx + h) * (dx + h) + (dy + v) * (dy + v) + (dz + h) * (dz + h);
        if (close > far * far || distant < near * near || outside(sides, cx, cy, cz, Math.sqrt(2 * h * h + v * v) + ring)) continue;
        if (arrival && arrival.reached(cx, cz, h * 1.5) <= 0) continue;
        if (n === most) return n;
        seen.size[n] = size; seen.x[n] = (i - half) * SIDE; seen.z[n] = (j - half) * SIDE; seen.far[n++] = Math.sqrt(close);
      }
    }
    return n;
  }

  /** Call once per frame, before the picture. Returns the number of strokes. */
  update(camera, px, arrival) {
    const eye = camera.position, { seen, thrift, blocks } = this, jumped = eye.distanceToSquared(this.last) > 25;
    this.last.copy(eye);
    sidesOf(camera, this.sides);
    let n = this.collect(eye, px, arrival);
    if (thrift.weigh(this.group.name || 'field', n * BLOCK * PAINTED, jumped)) n = this.collect(eye, px, arrival);
    nearestFirst(seen.far, n, seen.order);
    const tiles = blocks.next();
    for (let i = 0; i < n; i++) { const k = seen.order[i]; tiles[i * 3] = seen.x[k]; tiles[i * 3 + 1] = seen.z[k]; tiles[i * 3 + 2] = seen.size[k]; }
    blocks.show(n);
    return this.count = n * BLOCK;
  }

  dispose() { this.blocks.dispose(); }
}
