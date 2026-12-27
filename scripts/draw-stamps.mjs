// Draws the stamps of the passport, one for each of the ten places on the road. What a stamp shows is the place itself: the lines come from the models of the island, seen from the side that suits them.
// This makes src/data/stamps.json, and two pictures in public/island: the island's lines of equal height, which lie faintly on every sheet of paper, and the worn ink.
// The signs of the places off the road are in src/data/finds.ts. Run it again when a building on a stamp or the shape of the island has changed:
//   npm run stamps [-- <folder with the world files>]
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import sharp from 'sharp';
import { chapters } from '../src/data/chapters.ts';
import { contour } from '../src/world/look/drawing/contour.js';
import { plantsOf, sunkIn } from '../src/world/look/trees/planting.js';
import { onArc, onLine } from '../src/world/ui/lettering.js';
import { heightReader, unpackLand, unpackPieces } from '../src/world/unpack.js';
import { lengthOf, range, simplify } from './drawing/paper.mjs';
import { drawSubject } from './drawing/subject.mjs';

const [folder = 'public/world', target = 'src/data/stamps.json'] = process.argv.slice(2);
const json = async name => JSON.parse(await readFile(`${folder}/${name}`, 'utf8')), open = async name => new Uint8Array(gunzipSync(await readFile(`${folder}/${name.split('?')[0]}`)));
const RAD = Math.PI / 180, ALL = [-300, 300, -20, 100, -300, 300];

// ---------------------------------------------------------------- the models

const island = await json('island.json'), index = await json('places.json'), land = unpackLand(await open(index.land.file), index.land, island), ground = { info: island, heights: land.heights, height: heightReader(island, land.heights) };
const places = Object.entries(index.places).map(([name, place]) => ({ name, ...place })), loaded = new Map();
for (const { spots } of places) for (const spot of spots) { const [x, y, z] = spot.at; spot.p = { x, y, z }; }
const sunk = sunkIn(places);

/** A moving part where it stands at first. at and rot are given in the directions of Blender, as in toIsland in src/world/solids.js. */
function placed(piece, nodes, id) {
  const position = piece.position.slice();
  for (let node = nodes[id]; node; node = nodes[node.parent]) {
    const [rx, ry, rz] = node.rot.map(v => v * RAD);
    for (let i = 0; i < position.length; i += 3) {
      let a = position[i], b = -position[i + 2], c = position[i + 1];
      [b, c] = [b * Math.cos(rx) - c * Math.sin(rx), b * Math.sin(rx) + c * Math.cos(rx)];
      [a, c] = [a * Math.cos(ry) + c * Math.sin(ry), c * Math.cos(ry) - a * Math.sin(ry)];
      [a, b] = [a * Math.cos(rz) - b * Math.sin(rz), a * Math.sin(rz) + b * Math.cos(rz)];
      position[i] = a + node.at[0]; position[i + 1] = c + node.at[1]; position[i + 2] = -b + node.at[2];
    }
  }
  return { ...piece, position };
}
async function load(name) {
  if (loaded.has(name)) return loaded.get(name);
  const { big, step, nodes, spots } = places.find(place => place.name === name), pieces = unpackPieces(await open(big.file), big.pieces, step);
  const parts = Object.entries(nodes).flatMap(([node, { big = [] }]) => big.map(i => ({ node, ...(node === 'static' ? pieces[i] : placed(pieces[i], nodes, node)) }))), all = { parts, plants: plantsOf({ name, spots }, ground, sunk) };
  loaded.set(name, all);
  return all;
}

// ---------------------------------------------------------------- the shapes, in pixels as they are on a laptop

const [FRAME, INNER, PICTURE, FOLDS, LETTERS] = [2.6, 1.1, 1.7, 1, 1.5], INSET = 7, CRUMB = 22, FEW = 11;       // how wide the lines are, how far the inner one lies inside the outer one, how long the way around something has to be that stands alone, and how many lines a part has at most in the drive
const ellipse = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0${-2 * rx} 0`;
const box = (w, h, r, d) => r ? `M${d + r} ${d}h${w - 2 * (d + r)}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * (d + r)}a${r} ${r} 0 0 1${-r} ${r}h${2 * (d + r) - w}a${r} ${r} 0 0 1${-r}${-r}v${2 * (d + r) - h}a${r} ${r} 0 0 1 ${r}${-r}z` : `M${d} ${d}h${w - 2 * d}v${h - 2 * d}h${2 * d - w}z`;
const poly = points => `M${points.map(p => p.map(v => +v.toFixed(1)).join(' ')).join('L')}z`;
const octagon = (size, d) => { const c = size * .29, k = d * .414; return poly([[c + k, d], [size - c - k, d], [size - d, c + k], [size - d, size - c - k], [size - c - k, size - d], [c + k, size - d], [d, size - c - k], [d, c + k]]); };
/** A triangle that stands on its longest side, with corners that are a little cut. */
const triangle = (w, h, d) => { const slope = Math.hypot(h, w / 2) / (w / 2), top = d * slope, side = d * (slope + h / (w / 2)) / (h / (w / 2)); return poly([[w / 2 - 4, top + 4 * h / (w / 2)], [w / 2 + 4, top + 4 * h / (w / 2)], [w - side, h - d], [side, h - d]]); };

/** Every stamp: its size, how much askew it stands, its frame, where name and day are written, and what it shows. parts: from back to front, see drawSubject. foot: where the middle of its lower edge is. fills: how wide it is. tree: not a building but the tallest spruce there, or the one after that. aside: not in the drive, where the stamp is small. */
const STAMPS = {
  // the towers of two of the six homes, and the plane that went between them
  harbor: {
    size: [236, 236], turn: -7, frame: d => ellipse(118, 118, 117 - d, 117 - d), name: { arc: [118, 118, 87], size: 16, apart: .42 }, day: { arc: [118, 118, 101], size: 11, apart: .36, below: true },
    parts: [
      { of: 'ch_harbor', nodes: ['airplane'], box: ALL, from: 60, tilt: 25, size: 2, narrow: .2, small: 1, foot: [110, 91], fills: 66 },
      { of: 'ch_shanghai', box: ALL, from: -30, tilt: 5, narrow: 1.2, small: 16, least: .045, most: 30, foot: [160, 178], fills: 84 },
      { of: 'ch_london', box: ALL, from: 40, tilt: 5, narrow: 1.1, small: 12, least: .045, most: 32, foot: [86, 180], fills: 100 },
    ],
  },
  workshop: {
    size: [256, 190], turn: 4, frame: d => box(256, 190, 0, d + 1.3), name: { line: [128, 37], size: 15, apart: .46 }, day: { line: [128, 172], size: 11, apart: .36 },
    parts: [{ of: 'ch_workshop', nodes: ['racer*'], box: ALL, from: 50, tilt: 22, size: 5, narrow: .3, small: 1, least: .035, most: 60, foot: [128, 150], fills: 150 }],
  },
  market: {
    size: [284, 206], turn: -5, frame: d => ellipse(142, 103, 141 - d, 102 - d), name: { arc: [142, 103, 113, 74], size: 14, apart: .34 }, day: { arc: [142, 103, 126, 87], size: 11, apart: .32, below: true },
    parts: [{ of: 'ch_market', box: [45, 80, 3, 20, -130, -106], from: -30, tilt: 12, narrow: .6, small: 4, least: .03, most: 64, foot: [142, 151], fills: 188 }],
  },
  arctic: {
    size: [240, 240], turn: 5, frame: d => ellipse(120, 120, 119 - d, 119 - d), name: { arc: [120, 120, 89], size: 15, apart: .5 }, day: { arc: [120, 120, 103], size: 11, apart: .36, below: true },
    parts: [
      { of: 'ch_snowtown', tree: 1, foot: [184, 158], fills: 27 },
      { of: 'ch_snowtown', tree: 0, foot: [62, 162], fills: 38 },
      { of: 'ch_arctic', box: [-9, 5, 2.2, 30, 30, 48], from: -40, tilt: 14, foot: [126, 172], fills: 100 },
      { of: 'ch_snowtown', tree: 2, foot: [83, 176], fills: 25 },
    ],
  },
  mountains: {
    size: [274, 240], turn: -4, frame: d => triangle(274, 240, d + 1.3), name: { line: [137, 197], size: 15, apart: .42 }, day: { line: [137, 218], size: 11, apart: .36 },
    parts: [
      { of: 'ch_mountains', box: [86, 110, 14, 60, -14, 20], from: 40, tilt: 14, narrow: 1, small: 6, least: .05, most: 24, foot: [139, 169], fills: 92 },
      { of: 'ch_mountains', box: [54, 79, 12, 14.4, 3, 29], from: 20, tilt: 20, narrow: 1, small: 20, foot: [110, 177], fills: 92 },
    ],
  },
  crossroads: {
    size: [304, 188], turn: 3, frame: d => box(304, 188, 26 - d * .8, d + 1.3), name: { line: [152, 34], size: 14, apart: .5 }, day: { line: [152, 170], size: 11, apart: .36 },
    parts: [
      { of: 'ch_newyork', box: [-200, 0, -5, 90, 60, 110], from: 84, tilt: 10, narrow: 1.2, small: 8, least: .035, most: 74, foot: [186, 154], fills: 124 },
      { of: 'ch_newyork', box: [-200, 0, -5, 90, 119, 140], from: 84, tilt: 10, narrow: .3, small: 1, size: 2, least: .03, most: 30, foot: [76, 151], fills: 46 },
    ],
  },
  desert: {
    size: [232, 232], turn: -6, frame: d => octagon(232, d + 1.3), name: { line: [116, 45], size: 15, apart: .5 }, day: { line: [116, 204], size: 11, apart: .36 },
    parts: [
      { of: 'ch_desert', box: [103, 112.4, 14, 40, 116.6, 128], from: 60, tilt: 8, narrow: .25, small: .8, rim: false, least: .03, foot: [57, 177], fills: 40, aside: true },
      { of: 'ch_desert', nodes: ['h2', 'd2'], box: ALL, from: 30, tilt: 14, narrow: .3, small: 1, least: .04, most: 34, foot: [134, 178], fills: 138 },
    ],
  },
  hackathon: {
    size: [210, 248], turn: 6, frame: d => box(210, 248, 0, d + 1.3), name: { line: [105, 38], size: 15, apart: .36 }, day: { line: [105, 230], size: 11, apart: .36 },
    parts: [{ of: 'ch_hackathon', nodes: ['winner'], box: ALL, from: 90, tilt: 4, size: 2, narrow: .7, small: 6, least: .015, most: 30, foot: [105, 412], fills: 170, until: 208 }],
  },
  city: {
    size: [308, 200], turn: -3, frame: d => box(308, 200, 26 - d * .8, d + 1.3), name: { line: [154, 36], size: 16, apart: .8 }, day: { line: [154, 181], size: 11, apart: .36 },
    parts: [{ of: 'ch_city', box: [-48, 0, 28, 50, -84, -42], from: 115, tilt: 12, narrow: .9, small: 5, least: .03, most: 76, foot: [154, 164], fills: 236 }],
  },
  observatory: {
    size: [244, 244], turn: 7, frame: d => ellipse(122, 122, 121 - d, 121 - d), name: { arc: [122, 122, 92], size: 14, apart: .34 }, day: { arc: [122, 122, 105], size: 11, apart: .36, below: true },
    parts: [{ of: 'ch_observatory', box: [-68, -56, 41, 60, -53, -41], from: -20, tilt: 12, narrow: .3, small: 1, foot: [122, 180], fills: 122 }],
  },
};

// ---------------------------------------------------------------- one stamp

/** The lines of all parts, in pixels: [{ kind, line }]. What a nearer part covers is left out of those behind it. most: no more than so many lines of each part. */
async function picture(parts, most) {
  const drawn = [];
  for (const { of, nodes, tree, foot: [fx, fy], fills, until = Infinity, ...how } of parts) {
    const { parts: all, plants } = of ? await load(of) : { parts: [], plants: [] }, isOne = node => !nodes || nodes.some(name => name.endsWith('*') ? node.startsWith(name.slice(0, -1)) : node === name);
    const spruces = tree === undefined ? plants : [plants.filter(({ kind }) => kind === 'spruce').sort((a, b) => b.high - a.high)[tree]];
    const subject = tree !== undefined ? drawSubject([], spruces, { box: ALL, from: 0, tilt: 8, trees: 0 }) : drawSubject(all.filter(({ node }) => isOne(node)), plants, { ...how, most: Math.min(most, how.most ?? 120) }), scale = fills / subject.width, left = fx - fills / 2, top = fy - subject.height * scale;
    const covers = ([x, y]) => [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([dx, dy]) => subject.covers((x + dx - left) / scale, (y + dy - top) / scale)) && y < until;
    const cut = (line, gone) => {
      const pieces = [];
      let piece = null;
      line.forEach((p, i) => {
        const q = line[i + 1], count = q ? Math.max(Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / .5), 1) : 1;
        for (let k = 0; k < count; k++) { const now = q ? p.map((v, n) => v + (q[n] - v) * k / count) : p; if (gone(now)) piece = null; else if (piece) piece.push(now); else pieces.push(piece = [now]); }
      });
      return pieces.filter(one => lengthOf(one) > 2.4).map(one => simplify(one, .25));
    };
    for (const each of drawn) each.lines = each.lines.flatMap(line => cut(line, covers));
    for (const kind of ['rim', 'outer', 'inner']) drawn.push({ kind, lines: (subject[kind] ?? []).map(line => line.map(([x, y]) => [left + x * scale, top + y * scale])).filter(line => kind !== 'rim' || lengthOf(line) > CRUMB).flatMap(line => until < Infinity ? cut(line, ([, y]) => y > until) : [line]) });
  }
  return drawn;
}
/** Path data, from point to point, in halves of a pixel or of a meter: so all numbers are whole ones. fine: how many parts of one instead of two, and then with so many digits. */
function path(lines, fine = 2, digits = 0) {
  const number = v => +(v * fine).toFixed(digits);
  return lines.map(line => {
    const [first, ...rest] = line.map(p => p.map(number));
    let [x, y] = first;
    return `M${first.join(' ')}l${rest.map(([a, b]) => { const step = [a - x, b - y].map(v => +v.toFixed(digits)); [x, y] = [a, b]; return step.join(' '); }).join(' ')}`.replaceAll(' -', '-');
  }).join('');
}

/** The same with a soft hand: every point only pulls the line toward it. For what lies large on a sheet. */
const soft = lines => lines.map(line => {
  const closed = Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 1, points = (closed ? line.slice(0, -1) : line).map(p => p.map(v => v * 2)), middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let at = (closed ? middle(points.at(-1), points[0]) : points[0]).map(Math.round), text = `M${at.join(' ')}`;
  points.forEach((p, i) => {
    const next = points[i + 1] ?? (closed ? points[0] : p), to = middle(p, next).map(Math.round), pull = p.map(Math.round);
    text += `q${[pull[0] - at[0], pull[1] - at[1], to[0] - at[0], to[1] - at[1]].join(' ')}`;
    at = to;
  });
  return text.replaceAll(' -', '-') + (closed ? 'z' : '');
}).join('');

/** The stamp as it comes down in the drive, for a moment and in white: smaller, so with fewer lines, and without words. In a square of 96, as in src/data/finds.ts. */
async function mark({ size: [w, h], frame, parts }) {
  const k = 91 / Math.max(w, h), to = ([x, y]) => [(x - w / 2) * k + 48, (y - h / 2) * k + 48], few = (await picture(parts.filter(({ aside }) => !aside), FEW)).flatMap(({ kind, lines }) => lines.filter(line => lengthOf(line) * k > (kind === 'rim' ? 16 : 9)));
  // the picture may be larger here, because no name stands above it
  const all = few.flat(), [x0, y0, x1, y1] = [Math.min(...all.map(p => p[0])), Math.min(...all.map(p => p[1])), Math.max(...all.map(p => p[0])), Math.max(...all.map(p => p[1]))], grows = Math.min(1.16, w * .8 / (x1 - x0)), middle = [(x0 + x1) / 2, (y0 + y1) / 2];
  const sits = w / h < 1.05 && frame(0).endsWith('z') && parts[0].of === 'ch_mountains' ? .62 : .5, lines = few.map(line => simplify(line.map(([x, y]) => to([w / 2 + (x - middle[0]) * grows, h * sits + (y - middle[1]) * grows])), .5));
  return { frame: frame(0).replace(/([a-zA-Z])([^a-zA-Z]*)/g, (_, c, rest) => c + scaled(c, rest, k, w, h)), sign: path(lines, 1, 1) };
}
/** The numbers behind one letter of path data, made smaller. Only capital letters say where something is. */
function scaled(letter, rest, k, w, h) {
  const numbers = (rest.match(/-?[\d.]+/g) ?? []).map(Number), at = [48 - w / 2 * k, 48 - h / 2 * k];
  if (letter === 'a') return numbers.map((v, i) => [2, 3, 4].includes(i % 7) ? v : +(v * k).toFixed(1)).join(' ');
  return numbers.map((v, i) => +(v * k + (letter === letter.toUpperCase() ? at[i % 2] : 0)).toFixed(1)).join(' ');
}

// ---------------------------------------------------------------- the island from above, for the paper and for the way of a visitor

const SIDES = [-170, 170], COAST = .25, LEVEL = 6, FEWER = 2;                          // meters: the part of the island that is drawn, how high the coast lies, and from one line of equal height to the next. Of so many points of the ground one is asked
const { n, size } = island, meter = size / n, wide = size / 2;
const linesAt = (level, slack, least) => contour((i, j) => land.heights[j * FEWER * n + i * FEWER], n / FEWER, n / FEWER, level)
  .map(line => line.map(([i, j]) => [(i * FEWER + .5) * meter - wide, wide - (j * FEWER + .5) * meter])).filter(([p]) => p.every(v => v > SIDES[0] && v < SIDES[1])).filter(line => lengthOf(line) > least).map(line => simplify(line, slack));
const coast = linesAt(COAST, .5, 60).sort((a, b) => lengthOf(b) - lengthOf(a)), heights = range(LEVEL, island.hhi, LEVEL).flatMap(level => linesAt(level, .7, 34));

/** The next island as it is seen from the summit: the first lines of its coast, its hill and its trees, for the frame on the last page. Its size is that of a stamp. */
const FAR = { w: 304, h: 188, fills: 236, foot: 140 };
const far = (await json('next.json')).filter(({ points }) => points[0] < -170 && points.length > 24).map(({ points }) => range(0, points.length - 3, 3).map(i => [-points[i + 2], -points[i + 1] - .25 * points[i]]));
const ends = [0, 1].map(axis => far.flat().map(p => p[axis])).flatMap(all => [Math.min(...all), Math.max(...all)]), large = FAR.fills / (ends[1] - ends[0]);
const next = { w: FAR.w, h: FAR.h, lines: path(far.map(line => line.map(([x, y]) => [(x - (ends[0] + ends[1]) / 2) * large + FAR.w / 2, FAR.foot + (y - ends[3]) * large]))) };

// ---------------------------------------------------------------- worn ink

/** A stamp never presses evenly. This is where the ink is thin, and where a grain of the paper stayed white. It repeats without a border. */
async function ink(side = 384) {
  const random = (x, y, seed) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); };
  const soft = (x, y, cells, seed) => {
    const u = x / side * cells, v = y / side * cells, i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), at = (p, q) => random(p % cells, q % cells, seed);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  const data = Buffer.alloc(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const cloud = .6 * soft(x, y, 5, 1) + .4 * soft(x, y, 13, 2), grain = .55 * soft(x, y, 96, 3) + .45 * soft(x, y, 170, 4), thin = Math.min(Math.max((cloud - .46) / .3, 0), 1), gone = Math.min(Math.max((grain - (.775 - .19 * thin)) / .06, 0), 1);
    data[(y * side + x) * 4 + 3] = Math.round((1 - .3 * thin) * (1 - .82 * gone) * 15) * 17;
  }
  return sharp(data, { raw: { width: side, height: side, channels: 4 } }).png({ palette: true, colours: 16, compressionLevel: 9, effort: 10 }).toBuffer();
}

// ---------------------------------------------------------------- all of it

const stamps = {};
for (const { id } of chapters) {
  const { size: [w, h], turn, frame, name, day, parts } = STAMPS[id], lines = await picture(parts, 120), of = kinds => path(lines.filter(({ kind }) => kinds.includes(kind)).flatMap(({ lines }) => lines));
  stamps[id] = { w, h, turn, frame: frame(0), inner: frame(INSET), rim: of(['rim']), lines: of(['outer', 'inner']), name, day, mark: await mark(STAMPS[id]) };
}
const { road } = JSON.parse(await readFile('src/data/island-ground.json', 'utf8')), middle = simplify(range(0, road.length / 3 - 1, 1).map(i => [road[i * 3] / 10, road[i * 3 + 1] / 10]), .3);
await writeFile(target, JSON.stringify({ coast: soft(coast), road: middle.flat().map(v => Math.round(v * 2)), next, stamps }));
const [low, high] = SIDES, side = (high - low) * 2;
await writeFile('public/island/heights.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="${low * 2} ${low * 2} ${side} ${side}"><path d="${soft([...coast, ...heights])}" fill="none" stroke="#14306f" stroke-opacity=".13" stroke-width="1.1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`);
await writeFile('public/island/ink.png', await ink());
