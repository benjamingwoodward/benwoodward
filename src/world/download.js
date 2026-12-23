// Every download of the island: it gets three tries, and one that is stuck counts as failed. While the device is offline, no try counts.

const PAUSES = [600, 3000];                            // milliseconds before the second and the third try
const OFFLINE = 1000;                                  // milliseconds until it looks again whether the connection is back
const SILENCE = 20000;                                 // milliseconds without a single new byte, then a try is stuck

/** One try. */
async function attempt(url, read, options) {
  const stuck = new AbortController();
  let clock = 0;
  const wait = () => { clearTimeout(clock); clock = setTimeout(() => stuck.abort(new Error(`${url} is stuck`)), SILENCE); };
  try {
    wait();
    const { ok, status, headers, body } = await fetch(url, { ...options, signal: stuck.signal });
    if (!ok) throw new Error(`${url} answered ${status}`);
    const watched = body.pipeThrough(new TransformStream({ transform(bytes, out) { wait(); out.enqueue(bytes); } }));
    return await read(new Response(watched, { headers }));
  } finally {
    clearTimeout(clock);
  }
}

/** Downloads a file and returns what `read` makes of the answer, for example answer => answer.json(). options: as for fetch. */
export async function download(url, read, options) {
  for (let failures = 0; ; failures++) {
    try {
      return await attempt(url, read, failures ? { ...options, cache: 'reload' } : options);           // the copy that the browser has kept may be the broken one
    } catch (error) {
      if (navigator.onLine === false) failures--;      // in a tunnel, for example
      else if (failures === PAUSES.length) throw error;
      await new Promise(done => setTimeout(done, PAUSES[failures] ?? OFFLINE));
    }
  }
}
