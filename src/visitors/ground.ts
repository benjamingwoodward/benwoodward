// The island as far as a drive needs it: the road, the coast and how high the ground is. From this a spot of the island becomes a spot on the drawing.
import island from "../data/island-ground.json";
import { AWAY, eyeOf, VIEWS } from "../world/ui/air.js";

export type ViewName = keyof typeof VIEWS;
/** Spots on the drawing, one after the other: meters to the right and down from its middle. */
export type Paper = Float32Array;

export const STEP = 3; // meters of road between two points of its middle line, as in scripts/drawing/ground.mjs
const ON_ROAD = 3.5; // meters from the middle of the road within which a spot is as high as the road
const { road: deci, coast, grid } = island;
const count = deci.length / 3, side = (2 * grid.half) / grid.square + 1;
const roadX = Float32Array.from({ length: count }, (_, i) => deci[i * 3] / 10), roadZ = roadX.map((_, i) => deci[i * 3 + 1] / 10), roadY = roadX.map((_, i) => deci[i * 3 + 2] / 10);
const heights = Uint8Array.from(atob(grid.heights), letter => letter.charCodeAt(0));

export const LONG = (count - 1) * STEP;

/** Where on the road is this spot? s: meters from the start, away: meters from its middle. */
export function nearest(x: number, z: number) {
  let best = 0, away = Infinity;
  for (let i = 0; i < count - 1; i++) {
    const ax = roadX[i], az = roadZ[i], dx = roadX[i + 1] - ax, dz = roadZ[i + 1] - az;
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
    if (d < away) [best, away] = [i + t, d];
  }
  return { s: best * STEP, away: Math.sqrt(away) };
}

const alongRoad = (line: Float32Array, s: number) => {
  const at = Math.min(Math.max(s / STEP, 0), count - 1.001), i = Math.floor(at);
  return line[i] + (line[i + 1] - line[i]) * (at - i);
};
/** Meters above the sea. The road is told apart, because the squares of the grid are wider than it is. */
export function heightAt(x: number, z: number, near = nearest(x, z)) {
  if (near.away < ON_ROAD) return alongRoad(roadY, near.s);
  const u = Math.min(Math.max((x + grid.half) / grid.square, 0), side - 1.001), v = Math.min(Math.max((z + grid.half) / grid.square, 0), side - 1.001), i = Math.floor(u), k = Math.floor(v), f = u - i, g = v - k;
  const at = (a: number, b: number) => heights[(k + b) * side + i + a];
  return Math.max(grid.low + grid.fine * ((at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) + (at(0, 1) * (1 - f) + at(1, 1) * f) * g), 0);
}

/** Puts spots of the island onto one of the two drawings: as onPaper() in world/ui/air.js, for many at once. */
export function toPaper(name: ViewName, xs: ArrayLike<number>, ys: ArrayLike<number>, zs: ArrayLike<number>): Paper {
  const { look, right, up, ahead } = eyeOf(VIEWS[name]), paper = new Float32Array(xs.length * 2);
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i] - look[0], y = ys[i] - look[1], z = zs[i] - look[2], k = AWAY / (AWAY + x * ahead[0] + y * ahead[1] + z * ahead[2]);
    paper[i * 2] = (x * right[0] + y * right[1] + z * right[2]) * k;
    paper[i * 2 + 1] = -(x * up[0] + y * up[1] + z * up[2]) * k;
  }
  return paper;
}

/** The middle of the road, a point every three meters. */
export const roadOn = (name: ViewName) => toPaper(name, roadX, roadY, roadZ);
export const coastOn = (name: ViewName) => {
  const xs = coast.filter((_, i) => !(i % 2)).map(v => v / 10), zs = coast.filter((_, i) => i % 2).map(v => v / 10);
  return toPaper(name, xs, xs.map(() => 0), zs);
};
/** Where the road is on a drawing, s meters from its start. */
export const spotOn = (road: Paper, s: number): [number, number] => {
  const at = Math.min(Math.max(s / STEP, 0), road.length / 2 - 1.001), i = Math.floor(at), t = at - i;
  return [road[i * 2] + (road[i * 2 + 2] - road[i * 2]) * t, road[i * 2 + 1] + (road[i * 2 + 3] - road[i * 2 + 1]) * t];
};
