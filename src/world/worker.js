// Fetches, unzips and unpacks files in the background, so that the picture never stops while something loads.
import { unpackLand, unpackPieces } from './unpack.js';

/** Downloads a gzipped file and unzips it. */
async function fetchBytes(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return new Uint8Array(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** Every buffer inside an object, however deep. */
const buffersOf = value => (ArrayBuffer.isView(value) ? [value.buffer] : value && typeof value === 'object' ? Object.values(value).flatMap(buffersOf) : []);

/** What to unpack: { url, pieces, step } for a place, { url, land, info } for the ground. Returns a list of parts. */
export async function work({ url, pieces, step, land, info }) {
  const bytes = await fetchBytes(url);
  return land ? [unpackLand(bytes, land, info)] : unpackPieces(bytes, pieces, step);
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
