// Draws the sheets of the map: the island as it lies in the sea, and for every chapter what stands there. Both have the same view as the first screen, one for wide windows and one for upright ones, see
// src/world/ui/air.js. The lines of the chapters are kept apart, because the map begins as an empty sheet: a place is only drawn when somebody has been there, see src/world/ui/map.js.
// This makes public/island/map-wide.svg and map-tall.svg. Run it again when something on the island has moved:
//   npm run map [-- <folder with the world files>]
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { chapters } from '../src/data/chapters.ts';
import { bigBodies, isRock, steepOnly } from '../src/world/look/drawing/bodies.js';
import { contour } from '../src/world/look/drawing/contour.js';
import { crownOf, drawCrowns } from '../src/world/look/drawing/crowns.js';
import { drawFoot } from '../src/world/look/drawing/feet.js';
import { drawHill, topsOf } from '../src/world/look/drawing/hill.js';
import { outlinesOf } from '../src/world/look/drawing/outlines.js';
import { ISLETS } from '../src/world/look/drawing/sheet.js';
import { liesFlat, SNOW } from '../src/world/look/drawing/snow.js';
import { noteIsland } from '../src/world/look/drawing/notes.js';
import { KIND } from '../src/world/look/drawing/table.js';
import { plantsOf, sunkIn } from '../src/world/look/trees/planting.js';
import { chapterAt } from '../src/world/story.js';
import { VIEWS } from '../src/world/ui/air.js';
import { heightReader, unpackLand, unpackPieces } from '../src/world/unpack.js';
import { outline, range } from './drawing/paper.mjs';
import { relief } from './drawing/relief.mjs';
import { drawSheet } from './drawing/sheet.mjs';

const [folder = 'public/world'] = process.argv.slice(2);
const json = async name => JSON.parse(await readFile(`${folder}/${name}`, 'utf8')), open = async name => new Uint8Array(gunzipSync(await readFile(`${folder}/${name.split('?')[0]}`)));

/** Houses that belong to a chapter, although another part of the road comes closer to them. */
const BELONGS = { ch_harbor: 'harbor', ch_shanghai: 'harbor', ch_london: 'harbor', ch_vancouver: 'harbor', ch_workshop: 'workshop', ch_market: 'market', ch_arctic: 'arctic', ch_snowtown: 'arctic', ch_mountains: 'mountains', ch_crossroads: 'crossroads', ch_newyork: 'crossroads', ch_desert: 'desert', ch_hackathon: 'hackathon', ch_city: 'city', ch_observatory: 'observatory' };
const LEVEL = 5, FEW = 2;                              // meters between two lines of equal height, and every so many points of the ground one is asked
const WATER = [[3.4, .8], [8.4, 1.8], [15.4, 3.2]], FINE = 2, SEA = 600;                                         // the lines in the water: how many meters from the coast, and how calm. Points for a meter to find them with, and so many decimeters of sea beyond the edges
const LEAST = 2000;                                     // square decimeters: a smaller rock is only a dot in the water
const CUTS = { wide: [-3400, -2125, 6800, 4250], tall: [-3120, -4492, 6240, 12480] };                                // as in components/world/Map.astro

const island = await json('island.json'), index = await json('places.json'), land = unpackLand(await open(index.land.file), index.land, island), ground = { info: island, heights: land.heights, height: heightReader(island, land.heights) };
const places = Object.entries(index.places).filter(([, place]) => !place.alone).map(([name, place]) => ({ name, ...place }));
for (const { spots } of places) for (const spot of spots) { const [x, y, z] = spot.at; spot.p = { x, y, z }; }
const near = ([x, , z]) => Math.hypot(x, z) < ISLETS * island.size;

const { road } = JSON.parse(await readFile('src/data/island-ground.json', 'utf8')), middle = range(0, road.length / 3 - 1, 1).map(i => [road[i * 3] / 10, road[i * 3 + 1] / 10]);
/** The chapter whose stretch of road is the nearest. */
const chapterOf = ([x, , z]) => { let best = 0, least = Infinity; middle.forEach(([a, b], i) => { const far = (a - x) ** 2 + (b - z) ** 2; if (far < least) [best, least] = [i, far]; }); return chapterAt(best * 3).id; };

// ---------------------------------------------------------------- everything that has a line, or hides one. The same steps as in draw-island.mjs. rocks: the bare land
const things = [{ land: true, ...land }], rocks = [things[0]], base = [], own = Object.fromEntries(chapters.map(({ id }) => [id, []]));
/** to: the lines among which these belong, or those of the nearest chapter. far: also when they are out on the sea. */
const tableOf = (part, to, far) => ({
  add(flat, look) {
    const points = range(0, flat.length - 3, 3).map(i => flat.slice(i, i + 3));
    if (far || near(points[0])) (to ?? own[chapterOf(points[0])]).push({ part, kind: KIND.plain, ...look, points });
    return this;
  },
  stroke(at, from, end, look) {
    const lines = to ?? own[chapterOf(at)], last = lines.at(-1), tip = last?.at === at && last.weight === look.weight && last.pen.at(-1);
    if (tip && Math.hypot(tip[0] - from[0], tip[1] - from[1]) < 1e-3) last.pen.push(end); else lines.push({ part, kind: KIND.note, ...look, at, pen: [from, end] });
  },
});
const { n, size } = island, meter = size / n;
for (const level of range(LEVEL, island.hhi, LEVEL)) for (const line of contour((i, j) => land.heights[j * FEW * n + i * FEW], n / FEW, n / FEW, level)) {
  const points = line.map(([i, j]) => [(i * FEW + .5) * meter - size / 2, level, size / 2 - (j * FEW + .5) * meter]);
  if (near(points[0])) base.push({ part: 'heights', kind: KIND.plain, reach: 1e3, points });
}
noteIsland({ add: tableOf('note', base, true).add, stroke: tableOf('letters', base, true).stroke });
const sunk = sunkIn(places);
for (const { name, nodes, big, step, spots } of places) {
  const pieces = big ? unpackPieces(await open(big.file), big.pieces, step) : [], tops = [], to = own[BELONGS[name]], outlines = tableOf('outlines', to);
  for (const i of nodes.static?.big ?? []) {
    const piece = pieces[i], bodies = bigBodies(piece), solid = bodies.filter(body => !isRock(body)), flat = new Set(solid.filter(({ index, material }) => material === SNOW && liesFlat(piece.position, index, ground)));
    things.push({ ...piece, index: piece.index.filter((_, k) => near(piece.position.slice(piece.index[k - k % 3] * 3, piece.index[k - k % 3] * 3 + 3))) });
    for (const { body, from, to: end, ...look } of outlinesOf(piece, solid, i + 1)) if (!flat.has(body)) outlines.add([...from, ...end], look);
    for (const body of steepOnly(piece, solid.filter(body => !flat.has(body)))) drawFoot(outlines, piece.position, body, ground);
    rocks.push({ ...piece, index: bodies.filter(isRock).flatMap(({ index }) => [...index]).filter((_, k, all) => near(piece.position.slice(all[k - k % 3] * 3, all[k - k % 3] * 3 + 3))) });
    tops.push(topsOf(piece, bodies.filter(isRock)));
  }
  drawHill(tableOf('cliffs', base), tops.filter(Boolean), ground);
  const plants = plantsOf({ name, spots }, ground, sunk).filter(({ x, z }) => near([x, 0, z]));
  drawCrowns(tableOf('crowns', to), plants);
  for (const plant of plants) { const crown = crownOf(plant); if (crown) things.push({ crown, at: [plant.x, plant.y, plant.z], high: plant.high }); }
}

// ---------------------------------------------------------------- on paper

/** The corners of closed shapes: from path data, without the smallest of them, and back. */
const ringsOf = d => d.split('M').filter(Boolean).map(ring => {
  const [first, ...steps] = ring.replace(/z$/, '').split('l'), points = [first.match(/-?[\d.]+/g).map(Number)];
  for (const step of steps) { const v = step.match(/-?[\d.]+/g).map(Number); for (let i = 0; i < v.length; i += 2) points.push([points.at(-1)[0] + v[i], points.at(-1)[1] + v[i + 1]]); }
  return points;
}).filter(points => Math.abs(points.reduce((sum, [x, y], i) => sum + x * points.at(i - 1)[1] - points.at(i - 1)[0] * y, 0)) / 2 > LEAST);
const shapeOf = rings => rings.map(points => `M${points[0].join(' ')}l${points.slice(1).map(([x, y], i) => `${x - points[i][0]} ${y - points[i][1]}`).join(' ')}z`).join('').replaceAll(' -', '-');
/** The lines in the water around the coast, as on old charts. */
function waterOf(rings, cut) {
  const [left, top, width, height] = [cut[0] - SEA, cut[1] - SEA, cut[2] + 2 * SEA, cut[3] + 2 * SEA], k = FINE / 10, W = Math.ceil(width * k), H = Math.ceil(height * k), far = new Float32Array(W * H).fill(Infinity);
  for (let y = 0; y < H; y++) {                        // inside: zero
    const at = y / k + top, cuts = rings.flatMap(ring => ring.flatMap(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; return ay > at !== by > at ? [ax + (at - ay) / (by - ay) * (bx - ax)] : []; })).sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.max(Math.ceil((cuts[i] - left) * k), 0); x <= Math.min((cuts[i + 1] - left) * k, W - 1); x++) far[y * W + x] = 0;
  }
  const pull = (i, j, step) => { if (far[j] + step < far[i]) far[i] = far[j] + step; }, D = Math.SQRT2;
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; pull(i, i - 1, 1); pull(i, i - W, 1); pull(i, i - W - 1, D); pull(i, i - W + 1, D); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; pull(i, i + 1, 1); pull(i, i + W, 1); pull(i, i + W + 1, D); pull(i, i + W - 1, D); }
  return WATER.map(([meters, calm]) => outline(i => far[i] < meters * FINE, W, H, calm, 200).map(ring => curve(ring.map(([x, y]) => [x / k + left, y / k + top]))).join(''));
}
/** A closed line with a soft hand: every point only pulls the line toward it. */
function curve(points) {
  const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let at = middle(points.at(-1), points[0]).map(Math.round), text = `M${at.join(' ')}`;
  points.forEach((p, i) => { const to = middle(p, points[(i + 1) % points.length]).map(Math.round), pull = p.map(Math.round); text += `q${[pull[0] - at[0], pull[1] - at[1], to[0] - at[0], to[1] - at[1]].join(' ')}`; at = to; });
  return `${text.replaceAll(' -', '-')}z`;
}
const pathsOf = lines => lines.map(([part, width, strong, d]) => `<path class="${part}" d="${d}" style="--weight:${width};--strong:${strong}"/>`).join('');
for (const [name, view] of Object.entries(VIEWS)) {
  const began = Date.now(), sheet = (lines, more) => drawSheet(name, view, { ground, things, lines, windows: [], ...more }), terrain = sheet([], { things: rocks, relief }), coast = ringsOf(terrain.ground), { lines, trees } = sheet(base, { shades: true }), drawn = {};          // the land is what was there before anybody built or planted anything
  for (const id in own) drawn[id] = pathsOf(sheet(own[id]).lines);
  const text = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${CUTS[name].join(' ')}"><g class="water">${waterOf(coast, CUTS[name]).map(d => `<path d="${d}"/>`).join('')}</g><path class="land" d="${shapeOf(coast)}"/>${terrain.wash}<path class="trees" d="${trees}"/><g class="base">${pathsOf(lines)}</g>${Object.entries(drawn).map(([id, paths]) => `<g data-place="${id}">${paths}</g>`).join('')}</svg>`;
  await writeFile(`public/island/map-${name}.svg`, text);
  console.log(`${name}: ${(text.length / 1024).toFixed(1)} KB in ${((Date.now() - began) / 1000).toFixed(0)} s, ${Object.entries(drawn).map(([id, { length }]) => `${id} ${(length / 1024).toFixed(1)}`).join(', ')}`);
}
