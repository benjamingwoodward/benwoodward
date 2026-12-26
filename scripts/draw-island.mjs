// Draws the island as an engineer would: thin lines, seen from where the visit begins, and nothing hidden shows through.
// The first screen draws these lines while the island itself is loading, and the map is made of them. There are two drawings, one for wide
// screens and one for upright ones, see src/world/ui/air.js. When the island is there, its own drawing takes the place of this one. Nobody should
// see that, so both are made of the same lines (src/world/look/drawing). Where the island cannot run, a still picture of them stays.
// While the island loads, the first screen only draws its plan: what lies on the ground, as flat as paper. The island begins like that as well, and then it stands up (rise.js).
// This makes src/data/island-lines.json, src/data/island-plan.json, the pictures in public/island, and src/data/island-ground.json, with which the page with the visitors
// puts their drives onto the same drawing. Run it again when something on the island has moved:
//   npm run drawing [-- <folder with the world files> [<folder of the site, to write somewhere else>]]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { bigBodies, isRock, steepOnly } from '../src/world/look/drawing/bodies.js';
import { contour } from '../src/world/look/drawing/contour.js';
import { crownOf, drawCrowns } from '../src/world/look/drawing/crowns.js';
import { drawFoot } from '../src/world/look/drawing/feet.js';
import { drawHill, topsOf } from '../src/world/look/drawing/hill.js';
import { noteIsland } from '../src/world/look/drawing/notes.js';
import { outlinesOf } from '../src/world/look/drawing/outlines.js';
import { planOf } from '../src/world/look/drawing/plan.js';
import { THIN } from '../src/world/look/drawing/rise.js';
import { ISLETS } from '../src/world/look/drawing/sheet.js';
import { liesFlat, SNOW } from '../src/world/look/drawing/snow.js';
import { KIND } from '../src/world/look/drawing/table.js';
import { plantsOf, sunkIn } from '../src/world/look/trees/planting.js';
import { VIEWS } from '../src/world/ui/air.js';
import { heightReader, unpackLand, unpackPieces } from '../src/world/unpack.js';
import { groundOf } from './drawing/ground.mjs';
import { range } from './drawing/paper.mjs';
import { drawPoster } from './drawing/poster.mjs';
import { drawSheet } from './drawing/sheet.mjs';

const [folder = 'public/world', site = '.'] = process.argv.slice(2);
const json = async name => JSON.parse(await readFile(`${folder}/${name}`, 'utf8'));
const open = async name => new Uint8Array(gunzipSync(await readFile(`${folder}/${name.split('?')[0]}`)));

const LEVEL = 5, SQUARE = 10;                          // meters between two lines of equal height, and between the lines of the grid on the ground, as in src/world/look/drawing/sheet.js
const DRY = .07;                                       // meters above the water from which on the ground has a grid

const island = await json('island.json'), index = await json('places.json'), land = unpackLand(await open(index.land.file), index.land, island);
const ground = { info: island, heights: land.heights, height: heightReader(island, land.heights) };
const places = Object.entries(index.places).filter(([, place]) => !place.alone).map(([name, place]) => ({ name, ...place }));
for (const { spots } of places) for (const spot of spots) { const [x, y, z] = spot.at; spot.p = { x, y, z }; }          // as the page hands them to the trees
const near = ([x, , z]) => Math.hypot(x, z) < ISLETS * island.size;        // everything farther out belongs to other islands

/** Everything that can hide a line: { land, position, index }, and trees: { crown, at, high }. */
const things = [{ land: true, ...land }];
/**
 * All lines: { part, kind, weight, reach, left, right, points } in meters of the island. What stands upright on the sheet, trees and letters, has
 * { at, middle, pen } instead of points: where it stands, and its points to the right and up. More about kind and so on in table.js.
 */
const lines = [];
/** The modules of the drawing fill this as if it were a LineTable. fixed: does it belong to the ground or the sheet? Everything else must stand on the island. */
const tableOf = (part, fixed) => ({
  add(flat, look) {
    const points = range(0, flat.length - 3, 3).map(i => flat.slice(i, i + 3));
    if (fixed || near(points[0])) lines.push({ part, kind: KIND.plain, ...look, points });
    return this;
  },
  stroke(at, from, to, look) {
    const last = lines.at(-1), end = last?.at === at && last.weight === look.weight && last.pen.at(-1);
    if (end && Math.hypot(end[0] - from[0], end[1] - from[1]) < 1e-3) last.pen.push(to); else lines.push({ part, kind: KIND.note, ...look, at, pen: [from, to] });
  },
});

/* the ground: a grid, and lines of equal height. As in src/world/look/drawing/sheet.js */
const { n, size } = island, FEW = 2, meter = size / n, faint = { kind: KIND.plain, reach: 1e3 }, half = Math.floor(size / 2 / SQUARE) * SQUARE;
for (const at of range(-half, half, SQUARE).flatMap(k => [t => [t, k], t => [k, t]])) {
  let line = null;
  for (const t of range(-half, half, .75)) {
    const [x, z] = at(t), y = ground.height(x, z), p = [x, y + .05, z];
    if (y < DRY || !near(p)) line = null; else if (line) line.points.push(p); else lines.push(line = { part: 'grid', ...faint, points: [p] });
  }
}
for (const level of range(LEVEL, island.hhi, LEVEL)) for (const line of contour((i, j) => land.heights[j * FEW * n + i * FEW], n / FEW, n / FEW, level)) {
  const points = line.map(([i, j]) => [(i * FEW + .5) * meter - size / 2, level, size / 2 - (j * FEW + .5) * meter]);
  if (near(points[0])) lines.push({ part: 'heights', ...faint, points });
}
planOf(tableOf('road', true), ground);
noteIsland({ add: tableOf('note', true).add, stroke: tableOf('letters', true).stroke });

/* what stands on it. The same steps as in dress() of src/world/look/drawing/index.js */
const outlines = tableOf('outlines'), sunk = sunkIn(places);
for (const { name, nodes, big, step, spots } of places) {
  const pieces = big ? unpackPieces(await open(big.file), big.pieces, step) : [], tops = [];
  for (const i of nodes.static?.big ?? []) {
    const piece = pieces[i], bodies = bigBodies(piece), solid = bodies.filter(body => !isRock(body)), flat = new Set(solid.filter(({ index, material }) => material === SNOW && liesFlat(piece.position, index, ground)));
    things.push({ ...piece, index: piece.index.filter((_, k) => near(piece.position.slice(piece.index[k - k % 3] * 3, piece.index[k - k % 3] * 3 + 3))) });
    for (const { body, from, to, ...look } of outlinesOf(piece, solid, i + 1)) if (!flat.has(body)) outlines.add([...from, ...to], look);
    for (const body of steepOnly(piece, solid.filter(body => !flat.has(body)))) drawFoot(outlines, piece.position, body, ground);
    tops.push(topsOf(piece, bodies.filter(isRock)));
  }
  drawHill(tableOf('cliffs'), tops.filter(Boolean), ground);
  const plants = plantsOf({ name, spots }, ground, sunk).filter(({ x, z }) => near([x, 0, z]));
  drawCrowns(tableOf('crowns'), plants);
  for (const plant of plants) { const crown = crownOf(plant); if (crown) things.push({ crown, at: [plant.x, plant.y, plant.z], high: plant.high }); }
}

/** ground: the land as closed shapes. lines: [part, width, strength, path data], where width and strength are shares of a full line. All numbers in paths are decimeters. */
const windows = places.flatMap(place => place.windows).filter(({ at }) => near(at));
const drawings = Object.fromEntries(Object.entries(VIEWS).map(([name, view]) => [name, drawSheet(name, view, { ground, things, lines, windows })]));
/** The same, as flat as the island is before it rises: only what lies on the ground or on the sheet. */
const lie = ([x, y, z]) => [x, Math.min(y, THIN), z], flat = { ...land, position: land.position.map((v, i) => i % 3 === 1 ? Math.min(v, THIN) : v), land: true };
const drawn = lines.filter(({ part }) => !['outlines', 'cliffs', 'crowns'].includes(part)).map(line => ({ ...line, points: line.points?.map(lie) }));
const plans = Object.fromEntries(Object.entries(VIEWS).map(([name, view]) => [name, drawSheet(name, view, { ground: { ...ground, lie }, things: [flat], lines: drawn, windows: [] })]));
const kilobytes = bytes => `${(bytes / 1024).toFixed(1)} KB`;
const files = { 'src/data/island-lines.json': JSON.stringify(drawings), 'src/data/island-plan.json': JSON.stringify(plans), 'src/data/island-ground.json': JSON.stringify(groundOf(island, ground.height)) };
for (const [name, drawing] of Object.entries(drawings)) {
  const parts = Object.entries(Object.groupBy([['ground', drawing.ground], ['map', drawing.map], ...drawing.lines], ([part]) => part)).map(([part, all]) => `${part} ${kilobytes(JSON.stringify(all).length)}`);
  console.log(`${name}: ${kilobytes(JSON.stringify(drawing).length)}, that is ${parts.join(', ')}`);
  for (const [file, picture] of Object.entries(await drawPoster(name, drawing))) {
    files[`public${file}`] = picture;
    console.log(`  ${file} ${kilobytes(picture.length)}`);
  }
}
/* The drawing and its pictures belong together. So they are written at the very end, and nothing has changed if somebody stops this earlier. */
for (const [file, content] of Object.entries(files)) {
  await mkdir(dirname(`${site}/${file}`), { recursive: true });
  await writeFile(`${site}/${file}`, content);
}
