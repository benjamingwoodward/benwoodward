// Fetches, unzips and unpacks files in the background, so that the picture never stops while something loads.
// The painter works here too. First it finds the lines of every shape, and in a second round its brush strokes.
import { joinPieces, lighten } from './afar.js';
import { download } from './download.js';
import * as painter from './look/painter.js';
import { composeSky } from './look/skies.js';
import { survey } from './look/survey.js';
import { paintPlant } from './look/trees/species.js';
import { cutIntoPatches } from './patches.js';
import { prepareTrackBed } from './track-bed.js';
import { unpackLand, unpackPieces } from './unpack.js';
import { prepareScenery } from './places/still-cast.js';

/** What a look may ask for without a file. Each gets a list of what it wants to know. */
const CHORES = { sky: composeSky, plant: paintPlant };

/** Safari can only unzip since version 16.4. Before that it gets a small helper. */
async function unzip(answer) {
  if ('DecompressionStream' in globalThis) return new Uint8Array(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js');
  return gunzipSync(new Uint8Array(await answer.arrayBuffer()));
}

/** Every buffer inside an object, however deep. */
const buffersOf = value => (ArrayBuffer.isView(value) ? [value.buffer] : value && typeof value === 'object' ? Object.values(value).flatMap(buffersOf) : []);

/**
 * Does one job. Returns a list of plain objects full of arrays, one for each piece in the file.
 *   { url, land, info, places, phone }   the ground, what the painter has to know about the whole island, and what the look has to know about the land
 *   { url, pieces, step, facts, join, light }   the shapes of a place, with the lines of the drawing. join: one more, all of them together.
 *                                        light: each with shorter lists of triangles too, for these sizes. For both see afar.js
 *   { ..., again: true }                 the same shapes once more, without the lines, see doze.js
 *   { ..., facts, island, paint: true }  the brush strokes for the same shapes
 *   { sky } or { plant }                 one of the painted skies, see skies.js, or one tree or flower, see species.js
 * facts: what the painter should know about each piece, see factsOf in place.js. island: comes from the first of these jobs.
 * `inTurn(get)` calls get(), which downloads a file, when its turn has come.
 */
export async function work({ url, land, info, places, phone, pieces, step, facts, join, light, again, island, paint, ...others }, inTurn = get => get()) {
  for (const name in CHORES) if (others[name]) return [CHORES[name](...others[name])];
  const bytes = await inTurn(() => download(url, unzip, { cache: paint || again ? 'force-cache' : 'default' }));       // then the file is needed a second time, and the browser still has it
  if (land) {
    const ground = unpackLand(bytes, land, info);
    prepareTrackBed(ground, info, places);
    return [{ heights: ground.heights, patches: cutIntoPatches(ground), island: painter.islandFacts?.(info, ground.heights, places, phone), survey: survey(info, ground, places, phone) }];
  }
  const shapes = unpackPieces(bytes, pieces, step);
  prepareScenery(shapes, facts);
  if (paint) return painter.paintPart(shapes, facts, island);
  const drawn = shapes.map((shape, i) => ({ ...shape, ...painter.drawPiece(shape, facts[i], again) }));
  return [...light ? drawn.map((piece, i) => lighten(piece, light, facts[i].node === 'static', facts[i].phone)) : drawn, ...join ? [joinPieces(drawn, facts, join)] : []];
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  /* One download after the other. When a file is there, the next one leaves first, and only then this one is unpacked: so the line is busy while the processor is. */
  let line = Promise.resolve();
  const inTurn = async get => {
    const bytes = line.then(get);
    line = bytes.catch(() => {});
    await bytes;
    await new Promise(done => setTimeout(done));
    return bytes;
  };

  self.onmessage = async ({ data: { number, ...job } }) => {
    try {
      const parts = await work(job, inTurn);
      self.postMessage({ number, parts }, buffersOf(parts));   // handed over, not copied
    } catch (error) {
      self.postMessage({ number, error: String(error?.message ?? error) });
    }
  };
}
