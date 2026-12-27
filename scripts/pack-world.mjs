// Packs the island for the web. What art/split.py writes is made for the painters: every named part is a piece of its own, and surprises that wait for their chapter are in it too.
// Here the pieces become as few as possible, the parts that move get to know how far they go, and every chapter of the road learns where its light begins.
//
//   npm run world -- <folder with the world of art/split.py> [<folder to write to>]
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { gunzipSync, gzipSync } from 'node:zlib';
import * as T from 'three';
import { chapters } from '../src/data/chapters.ts';
import { merge } from './merge-pieces.mjs';

const [from, to = 'public/world'] = process.argv.slice(2);
if (!from) throw new Error('Which world? npm run world -- <folder with the world of art/split.py>');
const json = async name => JSON.parse(await readFile(`${from}/${name}`, 'utf8')), kilobytes = bytes => `${Math.round(bytes / 1024)} KB`;
const PICTURES = ['ground-color', 'ground-mix-a', 'ground-mix-b', 'ground-shade', 'ground-lamps', 'shore'];
/** Packs that are loaded when somebody asks for them: the parcel and the trunk it rides in (src/world/parcel.js), what tips over in Texas (src/world/places/texas.js), and what the surprises need (src/world/toys). Those that are not on the new island yet stay at home. */
const LATER = ['trunk', 'street', 'yard'];

const island = await json('island.json'), index = await json('places.json');
for (const region of island.regions) region.from = chapters.find(({ id }) => id === region.id).from;

// ---------------------------------------------------------------- what moves

const turn = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), back = turn.clone().invert();                // from the axes of the models to those of the island, as in src/world/place.js
const restOf = ({ at, rot }) => new T.Matrix4().makeTranslation(...at).multiply(turn).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot.map(v => v * Math.PI / 180), 'ZYX'))).multiply(back);
const restIn = nodes => { const rest = id => restOf(nodes[id]).premultiply(nodes[id].parent ? rest(nodes[id].parent) : new T.Matrix4()); return rest; };

/** Which parts of a place move? Those that an act does more with than change their light, and all that hangs on them. They get `moves`, and `reach`: how many meters they get away from where they rest. What is drawn line by line (ink) has to be a shape of its own too. */
function markMoving({ nodes, acts = [], big }) {
  const rest = restIn(nodes), own = {};
  const radius = id => Math.max(0, ...(nodes[id].big ?? []).map(k => Math.hypot(...[0, 1, 2].map(a => Math.max(Math.abs(big.pieces[k].lo[a]), Math.abs(big.pieces[k].hi[a]))))), ...Object.keys(nodes).filter(other => nodes[other].parent === id).map(other => Math.hypot(...nodes[other].at) + radius(other)));
  for (const { node, do: what, points, keys = [], reach: far = 0 } of acts) {
    if (!nodes[node] || node === 'static' || what === 'count') continue;
    const goes = key => key.at?.some(v => v), turns = key => key.rz || key.rx || key.ry, hides = key => (key.k ?? 1) !== 1 || (key.show ?? 1) < .5 || key.ink < 1;
    if (what === 'keys' && !keys.some(key => goes(key) || turns(key) || hides(key))) continue;
    let reach = Math.max(far, ...keys.map(key => Math.hypot(...key.at ?? [0])));
    if (what === 'path') { const home = new T.Vector3().setFromMatrixPosition(rest(node)); reach = Math.max(...points.map(([x, y, z]) => home.distanceTo(new T.Vector3(x, z, -y)))); }
    if (what !== 'keys' || keys.some(turns)) reach += 2 * radius(node);
    own[node] = Math.max(own[node] ?? 0, reach);
  }
  let count = 0;
  for (const id in nodes) {
    let moves = false, reach = 1;
    for (let up = id; up; up = nodes[up].parent) if (up in own) { moves = true; reach += own[up]; }
    if (moves) { Object.assign(nodes[id], { moves: 1, reach: Math.ceil(reach) }); count++; }
  }
  return count;
}

// ---------------------------------------------------------------- the packs

const files = new Map();
/** Keeps a pack for later. Browsers hold on to it for a year, so its address changes with what is in it. */
const keep = (name, bytes) => { files.set(name, bytes); return `${name}?${createHash('sha1').update(bytes).digest('hex').slice(0, 8)}`; };
const raw = name => readFile(`${from}/${name.split('?')[0]}`);

index.land.file = keep('land.bin', await raw(index.land.file));
const rows = [];
for (const [name, entry] of Object.entries(index.places)) {
  if (entry.later && !LATER.includes(name)) { delete index.places[name]; continue; }
  const chapter = name.startsWith('ch_'), moving = chapter ? markMoving(entry) : 0, before = entry.big?.pieces.length;
  for (const part of ['big', 'fine']) {
    if (!entry[part]) continue;
    const packed = await raw(entry[part].file), whole = chapter && part === 'big' ? gzipSync(merge(entry, gunzipSync(packed), restIn(entry.nodes)), { level: 9 }) : packed;
    entry[part].file = keep(`places/${name}.${part}.bin`, whole);
    entry[part].bytes = whole.length;
  }
  rows.push(`${name.padEnd(15)} ${kilobytes((entry.big?.bytes ?? 0) + (entry.fine?.bytes ?? 0)).padStart(7)}${chapter ? `, ${before} pieces are ${entry.big?.pieces.length} now, ${entry.acts?.length ?? 0} acts, ${moving} parts move, ${entry.solids?.length ?? 0} solids` : ''}`);
}

/* Everything is there, so nothing old may stay. */
await mkdir(`${to}/places`, { recursive: true });
for (const name of await readdir(`${to}/places`)) if (!files.has(`places/${name}`)) await rm(`${to}/places/${name}`);
for (const [name, bytes] of files) await writeFile(`${to}/${name}`, bytes);
for (const name of PICTURES) await copyFile(`${from}/${name}.webp`, `${to}/${name}.webp`);
await writeFile(`${to}/island.json`, JSON.stringify(island));
await writeFile(`${to}/places.json`, JSON.stringify(index));
console.log(rows.join('\n'));
console.log(`${files.size} packs, ${kilobytes([...files.values()].reduce((sum, { length }) => sum + length, 0))}`);
