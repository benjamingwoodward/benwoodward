// One long list of strokes on the graphics card. New ones are sent over in small portions, so that no frame has too much to do.
import * as T from 'three';

const WIDE = 1024;                                     // strokes per row of the texture
const AT_ONCE = 20000;                                 // strokes per frame, about half a megabyte

/** For vertex shaders: the words of stroke n, see pack.js. The second half is only needed for strokes that are really drawn. */
export const FETCH = /* glsl */`
uniform highp usampler2D uPaintA, uPaintB;
uvec4 paintA(int n) { return texelFetch(uPaintA, ivec2(n % ${WIDE}, n / ${WIDE}), 0); }
uvec2 paintB(int n) { return texelFetch(uPaintB, ivec2(n % ${WIDE}, n / ${WIDE}), 0).xy; }
`;

/** room: how many strokes fit in. */
export function makeStore(renderer, room) {
  const rows = Math.ceil(room / WIDE), at = new T.Vector2(), holes = [{ from: 0, count: rows * WIDE }], waiting = [];
  /* The memory is only reserved here. Nothing is sent, and nothing is kept on this side. */
  const reserve = (format, name) => { const t = new T.DataTexture(null, WIDE, rows, format, T.UnsignedIntType); t.internalFormat = name; t.source.dataReady = false; t.needsUpdate = true; return t; };
  const a = reserve(T.RGBAIntegerFormat, 'RGBA32UI'), b = reserve(T.RGIntegerFormat, 'RG32UI');

  /** Sends the strokes from `done` on, as far as they fill one rectangle of the texture. Returns how many those were. */
  const send = (job, most) => {
    const to = job.from + job.done, x = to % WIDE, left = Math.min(job.count - job.done, most), full = x === 0 ? left / WIDE | 0 : 0, n = full ? full * WIDE : Math.min(left, WIDE - x);
    for (const [words, size, texture] of [[job.a, 4, a], [job.b, 2, b]]) {
      const sheet = new T.DataTexture(words.subarray(job.done * size, (job.done + n) * size), full ? WIDE : n, full || 1, texture.format, T.UnsignedIntType);
      renderer.copyTextureToTexture(sheet, texture, null, at.set(x, to / WIDE | 0));
    }
    return n;
  };

  return {
    /** How many strokes it holds. */
    get used() { return rows * WIDE - holes.reduce((n, { count }) => n + count, 0); },
    uniforms: { uPaintA: { value: a }, uPaintB: { value: b } },
    /** Finds room for a finished collection. Returns { from, ready }, or nothing if the store is full. `ready` becomes true when all of it has arrived. */
    put({ count, a, b }) {
      const hole = holes.find(h => h.count >= count);
      if (!hole) return null;
      const job = { from: hole.from, count, done: 0, a, b, ready: false };
      hole.from += count; hole.count -= count;
      waiting.push(job);
      return job;
    },
    /** Gives the room back. */
    drop(job) {
      if (!job.ready) waiting.splice(waiting.indexOf(job), 1);
      holes.push({ from: job.from, count: job.count });
      holes.sort((p, q) => p.from - q.from);
      for (let i = holes.length - 1; i > 0; i--) if (holes[i - 1].from + holes[i - 1].count === holes[i].from) { holes[i - 1].count += holes[i].count; holes.splice(i, 1); }
    },
    /** Sends the next portion. Call once per frame. */
    work(most = AT_ONCE) {
      while (waiting.length && most > 0) {
        const job = waiting[0], n = send(job, most);
        job.done += n; most -= n;
        if (job.done === job.count) { job.ready = true; job.a = job.b = null; waiting.shift(); }
      }
      return waiting.length;
    },
    dispose() { a.dispose(); b.dispose(); },
  };
}
