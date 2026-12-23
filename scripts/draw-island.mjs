// Draws the island as an engineer would: thin lines, seen from where the visit begins, and nothing hidden shows through.
// The first screen draws these lines while the island itself is loading, and the map is made of them. There are two drawings, one for wide
// screens and one for upright ones, see src/world/ui/air.js. Run it again when something on the island has moved:
//   npm run drawing [folder with the world files] [target]
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { noteIsland } from '../src/world/look/drawing/notes.js';
import { beside, planOf } from '../src/world/look/drawing/plan.js';
import { KIND } from '../src/world/look/drawing/table.js';
import { story } from '../src/world/story.js';
import { AWAY, eyeOf, onPaper, VIEWS } from '../src/world/ui/air.js';
import { heightReader, unpackLand, unpackPieces } from '../src/world/unpack.js';

const folder = process.argv[2] ?? 'public/world', target = process.argv[3] ?? 'src/data/island-lines.json';
const json = async name => JSON.parse(await readFile(`${folder}/${name}`, 'utf8'));
const open = async name => new Uint8Array(gunzipSync(await readFile(`${folder}/${name.split('?')[0]}`)));
const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const clamp = (v, low, high) => Math.min(Math.max(v, low), high);
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * The part of the view that is drawn: enough for all windows of that shape. fine: pixels per meter. coarse: how much detail is left out, 1 for none.
 * meter: how large a meter is on a usual screen, in thousandths of its height. Writing that nobody could read there is left out.
 */
const SHEETS = {
  wide: { left: -150, top: -78, width: 300, height: 160, fine: 12, coarse: 1, meter: 9.3 },
  tall: { left: -92, top: -128, width: 184, height: 262, fine: 9, coarse: 1.9, meter: 2.9 },
};
const LEVEL = 2.5, SQUARE = 5;                         // meters between two lines of equal height, and between the lines of the grid on the ground
const STEP = 3;                                        // meters of road between two points of its middle line
/** Which buildings belong to a chapter, by their names in places.json. */
const BUILDINGS = { finland: ['town', 'church', 'market', 'river', 'bridge'] };

const [NOTHING, LAND, HOUSE, ROCK, TREE] = [0, 1, 2, 3, 4];
/** Neighboring pixels belong to one surface if it does not bend more than `crease` (the cosine) and does not jump by more than `step` meters. smallest: in square meters. */
const SURFACES = { [NOTHING]: { smallest: 1.4 }, [LAND]: { crease: -1, step: 1.2, smallest: 2.8 }, [HOUSE]: { crease: .8, step: .3, smallest: .62 }, [ROCK]: { crease: .8, step: .6, smallest: 1.5 }, [TREE]: { crease: -1, step: .22, smallest: .17 } };

// ---------------------------------------------------------------- the island

const island = await json('island.json'), index = await json('places.json'), places = Object.entries(index.places).filter(([name, place]) => !place.alone && name !== 'test');
const land = unpackLand(await open(index.land.file), index.land, island), height = heightReader(island, land.heights);
const chapterOf = name => story.find(({ id }) => id === name || BUILDINGS[id]?.includes(name))?.id;
const triangles = ({ position, index }) => range(0, index.length - 3, 3).map(i => [0, 1, 2].map(k => [...position.subarray(index[i + k] * 3, index[i + k] * 3 + 3)]));

/** Rings of eight corners on top of each other: [height, radius], in shares of `tall`. */
function turned(at, tall, rings) {
  const ring = ([h, r]) => range(0, 8, 1).map(k => [at[0] + Math.sin(k * Math.PI / 4) * r * tall, at[1] + h * tall, at[2] + Math.cos(k * Math.PI / 4) * r * tall]), faces = [];
  for (let i = 1; i < rings.length; i++) { const a = ring(rings[i - 1]), b = ring(rings[i]); for (let k = 0; k < 8; k++) faces.push([a[k], a[k + 1], b[k]], [a[k + 1], b[k + 1], b[k]]); }
  return faces;
}

/** Everything that can be seen: { kind, chapter, faces }. */
const things = [{ kind: LAND, faces: triangles(land) }];
for (const [name, { nodes, big, step }] of places) {
  const pieces = big ? unpackPieces(await open(big.file), big.pieces, step) : [];
  things.push({ kind: name === 'rock' ? ROCK : HOUSE, chapter: chapterOf(name), faces: (nodes.static?.big ?? []).flatMap(i => triangles(pieces[i])) });
}
const trunk = [[0, .025], [.46, .02]], round = [trunk, [[.42, 0], [.5, .15], [.68, .2], [.86, .14], [.96, 0]]];
const trees = { spruce: [6.2, trunk, [[.14, .21], [.58, .02]], [[.4, .17], [.8, .02]], [[.64, .12], [1, 0]]], pine: [6.4, ...round], birch: [5.6, ...round], oak: [5, ...round] };
for (const { id, at } of places.flatMap(([, { spots }]) => spots)) {
  const [tall, ...parts] = trees[id.match(/^tree_(\w+)/)?.[1]] ?? [];
  if (tall) things.push({ kind: TREE, faces: parts.flatMap(rings => turned(at, tall, rings)) });
}

/**
 * The site plan and its lettering, line for line as in the live drawing (src/world/look/drawing), which takes the place of this one.
 * { part, weight, reach, points } in meters of the island, and for letters { at, pen }: where they stand, and their points on the sheet.
 */
const plan = [], table = {
  add(flat, { part = 'note', weight, reach, kind }) {
    plan.push({ part, weight, reach, dashed: kind === KIND.axis, points: range(0, flat.length - 3, 3).map(i => flat.slice(i, i + 3)) });
    return table;
  },
  stroke(at, from, to, { weight, reach }) {
    const last = plan.at(-1), end = last.at === at && last.weight === weight && last.pen.at(-1);
    if (end && Math.hypot(end[0] - from[0], end[1] - from[1]) < 1e-3) last.pen.push(to); else plan.push({ part: 'letters', weight, reach, at, pen: [from, to] });
  },
}, ground = { info: island, heights: land.heights, height };
planOf(table, ground);
noteIsland(table, ground);

/** How wide such a line is on the page, compared with one of weight 1, and how strong it is. The same rule is in look/drawing/ribbons.js. */
function lookOf({ part, weight }) {
  if (part === 'letters') return [1, .35 + .6 * weight];
  const t = clamp((weight - .3) / .16, 0, 1), firm = t * t * (3 - 2 * t);
  return [.8 + .8 * firm, Math.min(weight * 2, 1) * (1 - firm) + firm];
}

// ---------------------------------------------------------------- lines on paper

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
/** More points on a line in space, half a meter apart, so that it can be hidden in part. */
const dense = points => points.flatMap((p, i) => {
  const q = points[i + 1], n = q && Math.max(Math.ceil(Math.hypot(...minus(q, p)) * 2), 1);
  return q ? range(0, n - 1, 1).map(k => p.map((v, a) => v + (q[a] - v) * k / n)) : [p];
});
/** The dashes of an axis: each 3.4 meters, of which 2.4 are line. */
function dashes(points) {
  const parts = [], stride = 3.4;
  let way = stride * .2, on = -1;
  dense(points).forEach((p, i, all) => {
    if (i) way += Math.hypot(...minus(p, all[i - 1]));
    const dash = Math.floor(way / stride);
    if (way / stride - dash > .7) return;
    if (dash !== on) { parts.push([]); on = dash; }
    parts.at(-1).push(p);
  });
  return parts;
}
const lengthOf = line => line.reduce((sum, [x, y], i) => i ? sum + Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) : 0, 0);
const deci = ([x, y]) => [Math.round(x * 10), Math.round(y * 10)];
/** As path data in decimeters. Each point is written as far as it is from the one before, and the lines go from left to right. */
function write(lines) {
  let out = '';
  for (const line of lines.toSorted((a, b) => Math.min(...a.map(p => p[0])) - Math.min(...b.map(p => p[0])))) {
    const points = line.map(deci), steps = points.slice(1).map(([x, y], i) => [x - points[i][0], y - points[i][1]]).filter(([x, y]) => x || y);
    if (steps.length) out += `M${points[0].join(' ')}l${steps.map(step => step.join(' ')).join(' ')}`.replaceAll(' -', '-');
  }
  return out;
}

// ---------------------------------------------------------------- one drawing

function draw(view, { left, top, width, height: high, fine, coarse, meter }) {
  const { look, right, up, ahead } = eyeOf(view), W = width * fine, H = high * fine;

  // the picture: how far away everything is, and which face of which thing is seen
  const depth = new Float32Array(W * H).fill(Infinity), face = new Uint32Array(W * H), faces = [{ thing: { kind: NOTHING }, kind: NOTHING }];
  const pixel = ([x, y, far]) => [(x - left) * fine, (y - top) * fine, far];
  function fill(corners, thing) {
    const normal = cross(minus(corners[1], corners[0]), minus(corners[2], corners[0])), size = Math.hypot(...normal);
    const [a, b, c] = corners.map(p => pixel(onPaper(p, view))), area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!area || !size) return;
    const n = normal.map(v => v / size), into = dot(n, ahead) || 1e-6, id = faces.push({ thing, kind: thing.kind, n, slope: [-dot(n, right) / into / fine, dot(n, up) / into / fine] }) - 1;
    const x0 = Math.max(Math.floor(Math.min(a[0], b[0], c[0])), 0), x1 = Math.min(Math.ceil(Math.max(a[0], b[0], c[0])), W - 1);
    const y0 = Math.max(Math.floor(Math.min(a[1], b[1], c[1])), 0), y1 = Math.min(Math.ceil(Math.max(a[1], b[1], c[1])), H - 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area, v = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area;
      if (u < -.01 || v < -.01 || u + v > 1.01) continue;
      const far = u * a[2] + v * b[2] + (1 - u - v) * c[2], i = y * W + x;
      if (far < depth[i]) { depth[i] = far; face[i] = id; }
    }
  }
  for (const thing of things) for (const corners of thing.faces) fill(corners, thing);
  for (let i = 0; i < W * H; i++) if (face[i] && meet(i, 0, depth[i])[1] < 0) { face[i] = 0; depth[i] = Infinity; }        // what lies under water
  /** Is anything in front of this point? slack: how far behind the nearest surface it may lie, in meters. */
  function hidden(point, slack) {
    const [x, y, far] = pixel(onPaper(point, view)), column = Math.round(x), row = Math.round(y);
    let behind = -Infinity;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) behind = Math.max(behind, depth[(row + j) * W + column + i] ?? Infinity);
    return far > behind + slack;
  }
  /** The point where the eye meets the height y at a pixel, or with a distance the point that is seen there. */
  function meet(i, y, far) {
    const x = (i % W) / fine + left, v = -(Math.floor(i / W) / fine + top), ray = right.map((r, k) => (r * x + up[k] * v) / AWAY + ahead[k]);
    far ??= (y - look[1] + ahead[1] * AWAY) / ray[1];
    return ray.map((r, k) => look[k] - ahead[k] * AWAY + r * far);
  }

  // surfaces: neighboring pixels that lie in one plane belong together, and what is very small belongs to its neighbor
  const kindOf = i => faces[face[i]].kind, eachPair = work => { for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { if (x < W - 1) work(i, i + 1, 0, x, y); if (y < H - 1) work(i, i + W, 1, x, y); } };
  /** How far pixel j lies behind or before the plane of pixel i. across: 0 to the right, 1 down. */
  function jump(i, j, across) {
    const a = faces[face[i]].slope[across], b = faces[face[j]].slope[across], step = depth[j] - depth[i];
    return Math.min(Math.abs(step - a) - Math.abs(a) * .5, Math.abs(step - b) - Math.abs(b) * .5);
  }
  function together(i, j, across) {
    if (face[i] === face[j]) return true;
    const f = faces[face[i]], g = faces[face[j]], { crease, step } = SURFACES[f.kind];
    if (f.kind !== g.kind || (f.kind === TREE && f.thing !== g.thing)) return false;
    return f.kind === NOTHING || (dot(f.n, g.n) > crease && jump(i, j, across) < step);
  }
  const parent = Int32Array.from({ length: W * H }, (_, i) => i), root = i => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  eachPair((i, j, across) => { if (together(i, j, across)) parent[root(i)] = root(j); });
  for (let round = 0; round < 4; round++) {
    const size = new Map(), borders = new Map();
    for (let i = 0; i < W * H; i++) size.set(root(i), (size.get(root(i)) ?? 0) + 1);
    const small = r => size.get(r) < SURFACES[kindOf(r)].smallest * (fine * coarse) ** 2, meets = (a, b) => { if (!borders.has(a)) borders.set(a, new Map()); const m = borders.get(a); m.set(b, (m.get(b) ?? 0) + 1); };
    eachPair((i, j) => { const a = root(i), b = root(j); if (a !== b) { if (small(a)) meets(a, b); if (small(b)) meets(b, a); } });
    for (const [a, others] of borders) parent[root(a)] = root([...others].sort((u, v) => v[1] - u[1])[0][0]);
  }

  /**
   * Follows the borders between pixels. border(i, j, across) says which kind of line lies between two neighbors, or 0.
   * smooth: how often the steps of the pixels are evened out, for lines that are curved. shortest: in meters, for lines that end somewhere alone.
   * slack: how far a line may be off, in meters, for all kinds or for each of them.
   * Returns the lines of each kind. A line goes from one fork to the next and is of the kind that most of it is.
   */
  function trace(border, { smooth = 0, slack = .1, shortest = .7 } = {}) {
    const ways = new Map(), open = new Map(), name = (x, y) => y * (W + 1) + x;     // at every corner of a pixel: all lines that meet there, and those not yet followed
    const link = (a, b, kind) => { for (const map of [ways, open]) { if (!map.has(a)) map.set(a, []); map.get(a).push([b, kind]); } };
    eachPair((i, j, across, x, y) => {
      const kind = border(i, j, across), a = across ? name(x, y + 1) : name(x + 1, y), b = name(x + 1, y + 1);
      if (kind) { link(a, b, +kind); link(b, a, +kind); }
    });
    const lines = [], drop = (a, b) => { const all = open.get(a); all.splice(all.findIndex(([c]) => c === b), 1); }, take = (a, b) => { drop(a, b); drop(b, a); return b; };
    const goesOn = a => ways.get(a).length === 2;
    const follow = a => {
      while (open.get(a).length) {
        const line = [a], votes = [];
        do {
          const [next, kind] = open.get(line.at(-1))[0];
          votes[kind] = (votes[kind] ?? 0) + 1;
          line.push(take(line.at(-1), next));
        } while (goesOn(line.at(-1)) && open.get(line.at(-1)).length);
        lines.push({ line, kind: votes.indexOf(Math.max(...votes.filter(Boolean))) });
      }
    };
    for (const a of ways.keys()) if (!goesOn(a)) follow(a);
    for (const a of ways.keys()) follow(a);            // what is left are closed lines
    const kinds = [];
    for (const { line, kind } of lines) {
      let points = line.map(a => [a % (W + 1), Math.floor(a / (W + 1))]);
      for (let k = 0; k < smooth; k++) points = points.map(([x, y], i) => { const a = points[i - 1], b = points[i + 1]; return a && b ? [(a[0] + 2 * x + b[0]) / 4, (a[1] + 2 * y + b[1]) / 4] : [x, y]; });
      points = simplify(points.map(([x, y]) => [(x - .5) / fine + left, (y - .5) / fine + top]), (slack[kind] ?? slack) * coarse);
      const loose = [line[0], line.at(-1)].some(a => ways.get(a).length === 1);
      if (lengthOf(points) > (loose ? shortest : .15) * coarse) (kinds[kind] ??= []).push(points);
    }
    return kinds;
  }

  /** The outline of an area, as closed lines. inside(i): does this pixel belong to it? smallest: in square meters. */
  function outline(inside, { slack = .12, smallest = 1 } = {}) {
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
      const points = ring.map(a => [(a % (W + 1) - .5) / fine + left, (Math.floor(a / (W + 1)) - .5) / fine + top]), half = points.length >> 1;
      const area = points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + (x * v - u * y) / 2; }, 0);
      if (Math.abs(area) > smallest * coarse ** 2) rings.push([...simplify(points.slice(0, half + 1), slack * coarse).slice(0, -1), ...simplify(points.slice(half), slack * coarse)]);
    }
    return rings;
  }

  /** The parts of a line on the ground that can be seen. */
  function seen(points, { slack = .8, keep = () => true, shortest = .8, off = .07 } = {}) {
    const runs = [[]];
    for (const point of points) if (keep(point) && !hidden(point, slack)) runs.at(-1).push(onPaper(point, view)); else if (runs.at(-1).length) runs.push([]);
    return runs.map(run => simplify(run, off * coarse)).filter(run => run.length > 1 && lengthOf(run) > shortest * coarse);
  }
  const onGround = (x, z, lift = .05) => [x, Math.max(height(x, z), 0) + lift, z];

  // where two surfaces meet: around houses, where two of their faces meet, around trees, and on the rocks
  const apart = (i, j) => root(i) !== root(j), between = (i, j, kind) => kindOf(i) === kind || kindOf(j) === kind;
  const fold = (i, j, across) => kindOf(i) === HOUSE && kindOf(j) === HOUSE && jump(i, j, across) < SURFACES[HOUSE].step;
  const [, outlines, folds, crowns, cliffs] = trace((i, j, across) => !apart(i, j) ? 0 : between(i, j, TREE) ? 3 : between(i, j, HOUSE) ? fold(i, j, across) ? 2 : 1 : between(i, j, ROCK) ? 4 : 0, { slack: [0, .13, .15, .2, .2] });

  // everything that is not water, and the buildings of each chapter, as closed shapes
  const solid = outline(i => [LAND, HOUSE, ROCK].includes(kindOf(i)), { slack: .16 });
  const buildings = Object.fromEntries(story.map(({ id }) => [id, write(outline(i => faces[face[i]].thing.chapter === id, { slack: .25 }))]).filter(([, shape]) => shape));

  // lines of equal height, and a grid, lie over the ground
  const level = Int16Array.from({ length: W * H }, (_, i) => kindOf(i) === LAND ? Math.floor(meet(i, 0, depth[i])[1] / LEVEL) + 10 : 0);
  const [, heights] = trace((i, j) => level[i] && level[j] && level[i] !== level[j] && !apart(i, j), { smooth: 10, slack: .09, shortest: 3 });
  const grid = range(-90, 90, SQUARE).flatMap(k => [t => onGround(t, k), t => onGround(k, t)]).flatMap(at => seen(range(-90, 90, .75).map(at), { keep: ([x, , z]) => height(x, z) > .02, shortest: 2, slack: .5, off: .14 }));

  // the site plan, sorted by how its lines look
  const parts = new Map();
  for (const line of plan) {
    if (line.reach * meter < 1.3) continue;
    const { part, at, pen, points, dashed } = line, look = lookOf(line), name = [part, ...look.map(v => v.toFixed(2))].join(' ');
    let lines = [];
    if (at) { const [x, y, far] = onPaper(at, view); if (!hidden(at, 6)) lines = [simplify(pen.map(([a, b]) => [x + a * AWAY / far, y - b * AWAY / far]), .03)]; }
    else lines = (dashed ? dashes(points) : [dense(points)]).flatMap(part => seen(part, { slack: 1.2, shortest: .4 }));
    if (!parts.has(name)) parts.set(name, [part, ...look.map(v => +v.toFixed(2)), []]);
    parts.get(name)[3].push(...lines);
  }

  // windows with light behind them
  const windows = [];
  for (const { at, r, u, w, h, room, lit, seed } of places.flatMap(([, place]) => place.windows)) {
    const out = cross(r, u);
    if (dot(out, ahead) > -.12 || room === 'dark' || seed > lit || hidden(at.map((v, k) => v + out[k] * .1), .4)) continue;
    windows.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => onPaper(at.map((v, k) => v + r[k] * w / 2 * x + u[k] * h / 2 * y), view)));
  }

  // for the map: the middle of the road, a point every few meters, and the surface of the road as far as it can be seen
  const { road, length } = island, last = road.length - 1, onRoad = (i, side = 0) => beside(road, i, side * road[i][3], ground), surface = [];
  const way = range(0, length + STEP - .01, STEP).map(s => deci(onPaper(onRoad(Math.min(Math.round(s / length * last), last)), view)).join(' ')).join(' ');
  let run = null;
  road.forEach((_, i) => {
    if (hidden(onRoad(i), .8)) run = null; else { if (!run) surface.push(run = [[], []]); run[0].push(onPaper(onRoad(i, -1), view)); run[1].push(onPaper(onRoad(i, 1), view)); }
  });

  const lines = [['grid', .5, .28, grid], ['heights', .7, .45, heights], ...parts.values(), ['cliffs', .8, .6, cliffs], ['folds', .8, .78, folds], ['outlines', 1.2, 1, outlines], ['crowns', .8, .9, crowns], ['windows', 0, 1, windows]];
  return {
    ground: write(solid), lines: lines.map(([part, width, strength, all]) => [part, width, strength, write(all ?? [])]).filter(([, , , path]) => path),
    map: { way, surface: write(surface.filter(([a]) => a.length > 1).map(sides => { const [a, b] = sides.map(side => simplify(side, .07)); return [...a, ...b.reverse()]; })), buildings },
  };
}

/** ground: the land as closed shapes. lines: [part, width, strength, path data], where width and strength are shares of a full line. All numbers in paths are decimeters. */
const drawings = Object.fromEntries(Object.entries(SHEETS).map(([name, sheet]) => [name, draw(VIEWS[name], sheet)]));
await writeFile(target, JSON.stringify(drawings));
for (const [name, { ground, lines, map }] of Object.entries(drawings)) {
  const size = data => (JSON.stringify(data).length / 1024).toFixed(1);
  console.log(`${name}: ground ${size(ground)}, ${lines.map(([part, , strength, path]) => `${part} ${strength} ${size(path)}`).join(', ')}, map ${size(map)}, together ${size(drawings[name])} KB`);
}
