// Fetches, unzips and unpacks files in the background, so that the picture never stops while something loads.
// The painter works here too. First it finds the lines of every shape, and in a second round its brush strokes.
import { joinPieces, lighten } from './afar.js';
import * as painter from './look/painter.js';
import { composeSky } from './look/skies.js';
import { paintPlant } from './look/trees/species.js';
import { cutIntoPatches } from './patches.js';
import { unpackLand, unpackPieces } from './unpack.js';

/** What a look may ask for without a file. Each gets a list of what it wants to know. */
const CHORES = { sky: composeSky, plant: paintPlant };

/** Downloads a gzipped file and unzips it. again: it was here a moment ago, so the browser still has a copy. */
async function fetchBytes(url, again) {
  const answer = await fetch(url, { cache: again ? 'force-cache' : 'default' });
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return new Uint8Array(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** Every buffer inside an object, however deep. */
const buffersOf = value => (ArrayBuffer.isView(value) ? [value.buffer] : value && typeof value === 'object' ? Object.values(value).flatMap(buffersOf) : []);

/**
 * Does one job. Returns a list of plain objects full of arrays, one for each piece in the file.
 *   { url, land, info, places, phone }   the ground, and what the painter has to know about the whole island
 *   { url, pieces, step, facts, join, light }   the shapes of a place, with the lines of the drawing. join: one more, all of them together.
 *                                        light: each with a shorter list of triangles too. For both see afar.js
 *   { ..., facts, island, paint: true }  the brush strokes for the same shapes
 *   { sky } or { plant }                 one of the painted skies, see skies.js, or one tree or flower, see species.js
 * facts: what the painter should know about each piece, see factsOf in place.js. island: comes from the first of these jobs.
 */
export async function work({ url, land, info, places, phone, pieces, step, facts, join, light, island, paint, ...others }) {
  for (const name in CHORES) if (others[name]) return [CHORES[name](...others[name])];
  const bytes = await fetchBytes(url, paint);
  if (land) {
    const ground = unpackLand(bytes, land, info);
    return [{ heights: ground.heights, patches: cutIntoPatches(ground), island: painter.islandFacts?.(info, ground.heights, places, phone) }];
  }
  const shapes = unpackPieces(bytes, pieces, step);
  if (paint) return painter.paintPart(shapes, facts, island);
  const drawn = shapes.map((shape, i) => ({ ...shape, ...painter.drawPiece(shape, facts[i]) }));
  return [...light ? drawn.map(piece => lighten(piece, light)) : drawn, ...join ? [joinPieces(drawn, facts, join)] : []];
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async ({ data: job }) => {
    try {
      const parts = await work(job);
      self.postMessage({ parts }, buffersOf(parts));   // handed over, not copied
    } catch (error) {
      self.postMessage({ error: String(error?.message ?? error) });
    }
  };
}
