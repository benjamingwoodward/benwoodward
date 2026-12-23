// Draws the island as an engineer would: thin lines, seen from where the visit begins, and nothing hidden shows through.
// The first screen draws these lines while the island itself is loading. Run it again when something on the island has moved:
//   node scripts/draw-island.mjs [folder with the world files]
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { heightReader, unpackLand, unpackPieces } from '../src/world/unpack.js';

const folder = process.argv[2] ?? 'public/world', target = process.argv[3] ?? 'src/data/island-lines.json';
const json = async name => JSON.parse(await readFile(`${folder}/${name}`, 'utf8'));
const open = async name => new Uint8Array(gunzipSync(await readFile(`${folder}/${name.split('?')[0]}`)));
const island = await json('island.json'), index = await json('places.json');

// ---------------------------------------------------------------- the eye: as in src/world/overview.js, on a wide screen

const ANGLE = -.55, TILT = 27 * Math.PI / 180, MIDDLE = 5, AWAY = 250;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const forward = [-Math.sin(ANGLE) * Math.cos(TILT), -Math.sin(TILT), -Math.cos(ANGLE) * Math.cos(TILT)], right = [Math.cos(ANGLE), 0, -Math.sin(ANGLE)];
const up = [-Math.sin(ANGLE) * Math.sin(TILT), Math.cos(TILT), -Math.cos(ANGLE) * Math.sin(TILT)];
/** Where a point of the island appears: x to the right and y down, in meters at the middle of the island, and how far away it is. */
function see([x, y, z]) {
  const p = [x, y - MIDDLE, z], far = AWAY + dot(p, forward), k = AWAY / far;
  return [dot(p, right) * k, -dot(p, up) * k, far];
}

// ---------------------------------------------------------------- what stands in front: a picture of distances

const FINE = 9, LEFT = -95, TOP = -52, W = 190 * FINE, H = 104 * FINE, depth = new Float32Array(W * H).fill(Infinity);
const pixel = ([x, y, far]) => [(x - LEFT) * FINE, (y - TOP) * FINE, far];
function fill(a, b, c) {
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (!area) return;
  const x0 = Math.max(Math.floor(Math.min(a[0], b[0], c[0])), 0), x1 = Math.min(Math.ceil(Math.max(a[0], b[0], c[0])), W - 1);
  const y0 = Math.max(Math.floor(Math.min(a[1], b[1], c[1])), 0), y1 = Math.min(Math.ceil(Math.max(a[1], b[1], c[1])), H - 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area;
    if (u < -.01 || v < -.01 || u + v > 1.01) continue;
    const far = u * a[2] + v * b[2] + (1 - u - v) * c[2];
    if (far < depth[y * W + x]) depth[y * W + x] = far;
  }
}
const corner = (position, i) => [position[i * 3], position[i * 3 + 1], position[i * 3 + 2]];
function fillMesh({ position, index }) { for (let i = 0; i < index.length; i += 3) fill(...[0, 1, 2].map(k => pixel(see(corner(position, index[i + k]))))); }
/** Is anything in front of this point? slack: how far behind the nearest surface it may lie, in meters. */
function hidden(point, slack) {
  const [x, y, far] = pixel(see(point)), column = Math.round(x), row = Math.round(y);
  let behind = -Infinity;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) behind = Math.max(behind, depth[(row + j) * W + column + i] ?? Infinity);
  return far > behind + slack;
}

const land = unpackLand(await open(index.land.file), index.land, island), height = heightReader(island, land.heights);
fillMesh(land);
const buildings = [], rocks = [];
for (const [name, { nodes, big, step, alone }] of Object.entries(index.places)) {
  if (alone || !big || name === 'test') continue;
  const pieces = unpackPieces(await open(big.file), big.pieces, step);
  for (const i of nodes.static?.big ?? []) { fillMesh(pieces[i]); (name === 'rock' ? rocks : buildings).push(pieces[i]); }
}

// ---------------------------------------------------------------- lines

/** Drops points that lie within `slack` of a straight line between their neighbors. */
function simplify(line, slack) {
  if (line.length < 3) return line;
  const [ax, ay] = line[0], [bx, by] = line.at(-1), length = Math.hypot(bx - ax, by - ay);
  let far = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const [x, y] = line[i], off = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
    if (off > far) [far, at] = [off, i];
  }
  return far <= slack ? [line[0], line.at(-1)] : [...simplify(line.slice(0, at + 1), slack).slice(0, -1), ...simplify(line.slice(at), slack)];
}
/** The parts of a line that can be seen, as it appears on the paper. */
function seen(points, { slack = .5, keep = () => true, shortest = .6 } = {}) {
  const runs = [[]];
  for (const point of points) if (keep(point) && !hidden(point, slack)) runs.at(-1).push(see(point)); else if (runs.at(-1).length) runs.push([]);
  return runs.filter(run => run.length > 1 && Math.hypot(run.at(-1)[0] - run[0][0], run.at(-1)[1] - run[0][1]) + run.length * .02 > shortest).map(run => simplify(run, .07));
}
const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const onGround = (x, z, lift = .05) => [x, Math.max(height(x, z), 0) + lift, z];

// the coast, and the lines in the water around it
const coast = [...island.coast, island.coast[0]].map(([x, z]) => [x, 0, z]);
const toCoast = (x, z) => { let best = Infinity; for (let i = 0; i < coast.length; i += 2) best = Math.min(best, (coast[i][0] - x) ** 2 + (coast[i][2] - z) ** 2); return Math.sqrt(best); };
const isLand = ([x, , z]) => height(x, z) > .02;

// a grid of five meters lies over everything
const grid = [], sea = [];
for (const k of range(-90, 90, 5)) for (const flip of [false, true]) {
  const points = range(-90, 90, .75).map(t => flip ? onGround(t, k) : onGround(k, t));
  grid.push(...seen(points, { keep: isLand, shortest: 2 }));
}

// the road and its lanes: both edges
const edges = line => [-1, 1].map(side => line.map(([x, z, , half], i) => {
  const [ax, az] = line[Math.max(i - 1, 0)], [bx, bz] = line[Math.min(i + 1, line.length - 1)], l = Math.hypot(bx - ax, bz - az) || 1;
  return onGround(x - (bz - az) / l * side * half, z + (bx - ax) / l * side * half, .12);
}));
const road = edges(island.road).flatMap(line => seen(line, { slack: .8 }));
const lanes = Object.values(island.lanes).flatMap(({ line }) => edges(line)).flatMap(line => seen(line, { slack: .8 }));
const stream = edges(island.stream).flatMap(line => seen(line, { slack: .8 }));

/** Where a mesh is cut by the planes axis = k * step, as short pieces joined to lines. */
function slices({ position, index }, axis, step) {
  const lines = [], ends = new Map(), name = (p, k) => `${k}:${p.map(v => v.toFixed(2)).join()}`;
  for (let i = 0; i < index.length; i += 3) {
    const points = [0, 1, 2].map(k => corner(position, index[i + k])), values = points.map(p => p[axis] / step);
    for (let k = Math.ceil(Math.min(...values)); k <= Math.max(...values); k++) {
      const cut = [];
      for (let j = 0; j < 3; j++) { const u = values[j] - k, v = values[(j + 1) % 3] - k; if (u < 0 !== v < 0) cut.push(points[j].map((c, n) => c + (points[(j + 1) % 3][n] - c) * u / (u - v))); }
      if (cut.length < 2) continue;
      const [a, c] = cut, before = ends.get(name(a, k)), after = ends.get(name(c, k));
      ends.delete(name(a, k)); ends.delete(name(c, k));
      let line = before && before !== after ? before : [a];
      if (line === before && name(line.at(-1), k) !== name(a, k)) line.reverse();
      if (after && after !== before) { if (name(after[0], k) !== name(c, k)) after.reverse(); line.push(...after); after.dead = true; } else line.push(c);
      if (line !== before) lines.push(line);
      ends.set(name(line[0], k), line); ends.set(name(line.at(-1), k), line);
    }
  }
  return lines.filter(line => !line.dead);
}
const cliffs = rocks.flatMap(rock => [[0, 5], [2, 5], [1, 2.5]].flatMap(([axis, step]) => slices(rock, axis, step))).flatMap(line => seen(line, { slack: .25, shortest: 1.6 }));

// The buildings. First every edge where two faces meet at an angle ...
const key = ([x, y, z]) => `${Math.round(x * 200)},${Math.round(y * 200)},${Math.round(z * 200)}`;
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const pieces = [];
for (const { position, index } of buildings) {
  const found = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const points = [0, 1, 2].map(k => corner(position, index[i + k])), keys = points.map(key), n = cross(minus(points[1], points[0]), minus(points[2], points[0])), l = Math.hypot(...n);
    if (l < 1e-6) continue;
    for (let k = 0; k < 3; k++) {
      const a = keys[k], b = keys[(k + 1) % 3], id = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (!found.has(id)) found.set(id, { a: points[k], b: points[(k + 1) % 3], normals: [] });
      found.get(id).normals.push(n.map(v => v / l));
    }
  }
  for (const { a, b, normals } of found.values()) {
    if (normals.length > 1 && normals.every(n => dot(n, normals[0]) > .8)) continue;
    const middle = a.map((v, k) => (v + b[k]) / 2), p = see(a), q = see(b), length = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (length > .16 && !hidden(middle, .3)) pieces.push({ p, q, length, far: see(middle)[2], free: true });
  }
}
// ... then boards, tiles and planks that lie in one line become one line, the longest first, and none is drawn where a line already is
pieces.sort((a, b) => b.length - a.length);
const GAP = 3.6, taken = new Uint8Array(W * H), houses = [];
for (const seed of pieces) {
  if (!seed.free || seed.length < .45) continue;
  const [dx, dy] = [(seed.q[0] - seed.p[0]) / seed.length, (seed.q[1] - seed.p[1]) / seed.length], along = ([x, y]) => (x - seed.p[0]) * dx + (y - seed.p[1]) * dy, off = ([x, y]) => Math.abs((x - seed.p[0]) * dy - (y - seed.p[1]) * dx);
  let from = 0, to = seed.length, covered = seed.length, grown = true;
  const joined = new Set([seed]);
  while (grown) {
    grown = false;
    for (const other of pieces) {
      if (joined.has(other) || Math.abs(other.far - seed.far) > 2.5 || off(other.p) > .2 || off(other.q) > .2) continue;
      const [a, b] = [along(other.p), along(other.q)].sort((u, v) => u - v);
      if (b - a < other.length * .9 || a > to + .5 || b < from - .5) continue;
      covered += Math.max(0, Math.min(from, b) - a) + Math.max(0, b - Math.max(to, a));
      joined.add(other); from = Math.min(from, a); to = Math.max(to, b); grown = true;
    }
  }
  if (to - from < 1.1 || covered < (to - from) * .55) continue;
  const dots = range(from, to, 1 / FINE).map(t => pixel([seed.p[0] + dx * t, seed.p[1] + dy * t])), cell = ([x, y]) => Math.round(y) * W + Math.round(x);
  joined.forEach(piece => { piece.free = false; });
  if (dots.filter(point => taken[cell(point)]).length > dots.length * .4) continue;
  houses.push([from, to].map(t => [seed.p[0] + dx * t, seed.p[1] + dy * t]));
  for (const [x, y] of dots) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j <= GAP * GAP) taken[(Math.round(y) + j) * W + Math.round(x) + i] = 1;
}

// lit windows, and trees
const all = Object.values(index.places).filter(place => !place.alone), windows = [];
for (const { at, r, u, w, h, room, lit, seed } of all.flatMap(place => place.windows)) {
  const out = cross(r, u);
  if (dot(out, forward) > -.12 || room === 'dark' || seed > lit || hidden(at.map((v, k) => v + out[k] * .1), .4)) continue;
  windows.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => see(at.map((v, k) => v + r[k] * w / 2 * x + u[k] * h / 2 * y))));
}
const TALL = { spruce: 6.2, pine: 6.4, birch: 5.6, bare: 5, oak: 5 }, trees = [];
for (const { id, at } of all.flatMap(place => place.spots)) {
  const kind = id.slice(5), h = TALL[kind];
  if (!id.startsWith('tree_') || !h || hidden([at[0], at[1] + h * .8, at[2]], 1)) continue;
  const [x, y] = see(at), up = v => y - v * h * Math.cos(TILT), crown = kind === 'spruce' ? [[-.2, .2], [0, .62], [.2, .2]] : null;
  if (crown) trees.push([[x, y], [x, up(1)]], [[-.21, .22], [0, .6], [.21, .22]].map(([a, b]) => [x + a * h, up(b)]), [[-.15, .52], [0, 1], [.15, .52]].map(([a, b]) => [x + a * h, up(b)]));
  else trees.push([[x, y], [x, up(.45)]], range(0, 8, 1).map(i => [x + Math.sin(i * Math.PI / 4) * h * .2, up(.68 - Math.cos(i * Math.PI / 4) * .27)]));
}
console.log(`${pieces.length} edges, ${houses.length} lines on buildings, ${windows.length} windows, ${trees.length} lines on trees`);

// ---------------------------------------------------------------- the file: decimeters, each point as far as it is from the one before

const deci = v => Math.round(v * 10);
function write(lines) {
  let out = '';
  for (const line of lines) {
    let [x, y] = line[0].map(deci);
    out += `M${x} ${y}l`.replace(' -', '-');
    out += line.slice(1).map(point => { const [u, v] = point.map(deci), step = `${u - x} ${v - y}`.replace(' -', '-'); [x, y] = [u, v]; return step; }).join(' ').replace(/ -/g, '-');
  }
  return out;
}
const lines = { coast: write(seen(coast.flatMap((p, i) => i ? [p] : [p]), { slack: 1.2 })), grid: write(grid), stream: write(stream), road: write(road), lanes: write(lanes), cliffs: write(cliffs), houses: write(houses), trees: write(trees), windows: write(windows) };
await writeFile(target, JSON.stringify(lines));
console.log(Object.entries(lines).map(([name, d]) => `${name} ${(d.length / 1024).toFixed(1)} KB`).join(', '));
