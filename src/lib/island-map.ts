// The island as a line drawing, made at build time from the same files the world is built from.
// Coordinates are meters: x east, y south, the middle of the island at 0,0.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { ChapterId } from "../data/story";

type Point = [x: number, y: number];
const folder = join(process.cwd(), "public/world");
const island = JSON.parse(await readFile(join(folder, "island.json"), "utf8"));

/** Drops points that lie within `slack` meters of a straight line between their neighbors. */
function simplify(line: Point[], slack: number): Point[] {
  if (line.length < 3) return line;
  const [ax, ay] = line[0];
  const [bx, by] = line[line.length - 1];
  const length = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = line[i];
    const off = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
    if (off > far) [far, at] = [off, i];
  }
  if (far <= slack) return [line[0], line[line.length - 1]];
  return [...simplify(line.slice(0, at + 1), slack).slice(0, -1), ...simplify(line.slice(at), slack)];
}

const at = ([x, y]: Point) => `${+x.toFixed(1)} ${+y.toFixed(1)}`;
const between = ([x, y]: Point, [x2, y2]: Point): Point => [(x + x2) / 2, (y + y2) / 2];

/** A smooth path: it bends at every point and runs through the middle between two of them. */
function draw(line: Point[], closed = false) {
  if (closed) {
    const start = between(line[line.length - 1], line[0]);
    return `M${at(start)}${line.map((point, i) => `Q${at(point)} ${at(between(point, line[(i + 1) % line.length]))}`).join("")}Z`;
  }
  const last = line.length - 1;
  return `M${at(line[0])}${line.slice(1, last).map((point, i) => `Q${at(point)} ${at(i + 2 === last ? line[last] : between(point, line[i + 2]))}`).join("")}${last < 2 ? `L${at(line[last])}` : ""}`;
}
const points = (rows: number[][]): Point[] => rows.map(([x, y]) => [x, y]);
const halved = (line: Point[], slack: number) => {
  // A closed line has no ends to measure from, so it is simplified in two halves.
  const middle = Math.floor(line.length / 2);
  return [...simplify(line.slice(0, middle + 1), slack).slice(0, -1), ...simplify([...line.slice(middle), line[0]], slack).slice(0, -1)];
};

/** Ground heights on a square grid, north first, averaged to about one value per 1.25 meters. */
async function heights() {
  const steps = new Uint16Array(new Uint8Array(gunzipSync(await readFile(join(folder, "height.bin")))).buffer);
  const { n, hlo, hhi } = island;
  const full = new Float32Array(n * n);
  for (let row = 0, i = 0; row < n; row++) for (let column = 0, value = 0; column < n; column++, i++) {
    value = (value + steps[i]) & 65535;
    full[i] = hlo + (value / 65535) * (hhi - hlo);
  }
  const size = n / 4;
  const grid = new Float32Array(size * size);
  for (let i = 0; i < full.length; i++) grid[Math.floor(i / n / 4) * size + Math.floor((i % n) / 4)] += full[i] / 16;
  // Two soft passes take the steps out of the terraces, which would make the lines nervous.
  for (let pass = 0; pass < 2; pass++) {
    const before = grid.slice();
    for (let row = 1; row < size - 1; row++) for (let column = 1; column < size - 1; column++) {
      const i = row * size + column;
      grid[i] = (before[i] * 4 + (before[i - 1] + before[i + 1] + before[i - size] + before[i + size]) * 2 + before[i - size - 1] + before[i - size + 1] + before[i + size - 1] + before[i + size + 1]) / 16;
    }
  }
  return { grid, size, step: island.size / size };
}

/** The line where the ground is `level` meters high, in as many pieces as needed. */
function contour({ grid, size, step }: Awaited<ReturnType<typeof heights>>, level: number): Point[][] {
  const ends = new Map<string, Point[]>();
  const lines = new Set<Point[]>();
  const key = ([x, y]: Point) => `${x.toFixed(3)},${y.toFixed(3)}`;
  const add = (a: Point, b: Point) => {
    const before = ends.get(key(a));
    const after = ends.get(key(b));
    if (before && before === after) { before.push(before[0]); ends.delete(key(a)); ends.delete(key(b)); return; }
    let line: Point[] = [a, b];
    for (const [end, other] of [[a, before], [b, after]] as const) {
      if (!other) continue;
      lines.delete(other); ends.delete(key(other[0])); ends.delete(key(other[other.length - 1]));
      const joined = key(other[0]) === key(end) ? [...other].reverse() : other;
      line = end === a ? [...joined, ...line.slice(1)] : [...line.slice(0, -1), ...[...joined].reverse()];
    }
    lines.add(line); ends.set(key(line[0]), line); ends.set(key(line[line.length - 1]), line);
  };
  const place = (column: number, row: number): Point => [(column + 0.5) * step - island.size / 2, (row + 0.5) * step - island.size / 2];
  for (let row = 0; row < size - 1; row++) for (let column = 0; column < size - 1; column++) {
    const corners = [[column, row], [column + 1, row], [column + 1, row + 1], [column, row + 1]];
    const crossings: Point[] = [];
    corners.forEach(([c, r], i) => {
      const [c2, r2] = corners[(i + 1) % 4];
      const [low, high] = c + r * size < c2 + r2 * size ? [[c, r], [c2, r2]] : [[c2, r2], [c, r]];
      const from = grid[low[1] * size + low[0]] - level;
      const to = grid[high[1] * size + high[0]] - level;
      if (from < 0 === to < 0) return;
      const share = from / (from - to);
      const [x, y] = place(low[0], low[1]);
      const [x2, y2] = place(high[0], high[1]);
      crossings.push([x + (x2 - x) * share, y + (y2 - y) * share]);
    });
    if (crossings.length > 1) add(crossings[0], crossings[1]);
    if (crossings.length > 3) add(crossings[2], crossings[3]);
  }
  return [...lines];
}

const ground = await heights();
const levels = Array.from({ length: 13 }, (_, i) => 1.4 + i * 1.2);
const road = points(island.road);

/** The place on the island that belongs to a chapter. Finland and the marathon share the town. */
const places: Record<ChapterId, string> = {
  start: "start", child: "child", shed: "shed", shop: "shop", hack: "hack",
  finland: "market", run: "church", pure: "spring", redo: "redo", top: "top",
};

/** Where the road passes a chapter, in meters from the start, and the point itself. */
function stop(id: ChapterId) {
  if (id === "top") return { meters: island.length as number, at: road[road.length - 1] };
  const [x, y] = island.places[places[id]].at;
  const distances = road.map(point => Math.hypot(point[0] - x, point[1] - y));
  const nearest = distances.indexOf(Math.min(...distances));
  return { meters: (nearest / (road.length - 1)) * island.length, at: road[nearest] };
}

export const map = {
  /** Leaves room around the island for the lines in the water. */
  box: { x: -84, y: -73, width: 172, height: 152 },
  length: island.length as number,
  coast: draw(halved(points(island.coast), 0.25), true),
  heights: levels.flatMap(level => contour(ground, level)).filter(line => line.length > 16).map(line => draw(simplify(line, 0.3))).join(""),
  road: draw(simplify(road, 0.12)),
  stream: draw(simplify(points(island.stream), 0.1)),
  lanes: Object.values(island.lanes as Record<string, { line: number[][] }>).map(lane => draw(simplify(points(lane.line), 0.12))).join(""),
  stops: Object.fromEntries((Object.keys(places) as ChapterId[]).map(id => [id, stop(id)])) as Record<ChapterId, { meters: number; at: Point }>,
};
