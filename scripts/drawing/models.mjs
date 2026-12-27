// The models of the island as the drawings need them: every piece with its points in meters, the moving parts where they stand at first, and the plants. For draw-stamps.mjs and draw-plates.mjs.
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { plantsOf, sunkIn } from '../../src/world/look/trees/planting.js';
import { heightReader, unpackLand, unpackPieces } from '../../src/world/unpack.js';

const RAD = Math.PI / 180;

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

/** folder: where the world files are. Returns the ground, and load(name) for the models of one place: { parts: [{ node, position, index, tint }], plants }. */
export async function openModels(folder) {
  const json = async name => JSON.parse(await readFile(`${folder}/${name}`, 'utf8')), open = async name => new Uint8Array(gunzipSync(await readFile(`${folder}/${name.split('?')[0]}`)));
  const island = await json('island.json'), index = await json('places.json'), land = unpackLand(await open(index.land.file), index.land, island), ground = { info: island, heights: land.heights, height: heightReader(island, land.heights) };
  const places = Object.entries(index.places).map(([name, place]) => ({ name, ...place })), loaded = new Map();
  for (const { spots } of places) for (const spot of spots) { const [x, y, z] = spot.at; spot.p = { x, y, z }; }
  const sunk = sunkIn(places);
  async function load(name) {
    if (loaded.has(name)) return loaded.get(name);
    const { big, step, nodes, spots } = places.find(place => place.name === name), pieces = unpackPieces(await open(big.file), big.pieces, step);
    const parts = Object.entries(nodes).flatMap(([node, { big = [] }]) => big.map(i => ({ node, ...(node === 'static' ? pieces[i] : placed(pieces[i], nodes, node)) }))), all = { parts, plants: plantsOf({ name, spots }, ground, sunk) };
    loaded.set(name, all);
    return all;
  }
  return { island, land, json, load };
}
