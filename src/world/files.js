// Work in the background: a few files at a time, the most urgent first.
import { work } from './worker.js';

/** Somebody who does one job at a time: a background worker, or this very thread where the browser allows no worker. */
function makeHelper() {
  let worker = null, current = null;
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { if (data.error) current.reject(new Error(data.error)); else current.resolve(data.parts); };
    worker.onerror = event => {                        // the worker did not start
      event.preventDefault();
      worker = null;
      if (current) work(current.job).then(current.resolve, current.reject);
    };
  } catch { /* the main thread helps out */ }
  return {
    run: job => worker ? new Promise((resolve, reject) => { current = { job, resolve, reject }; worker.postMessage(job); }) : work(job),
    stop: () => worker?.terminate(),
  };
}

/** `count` is how many files may be on their way at the same time. */
export function makeFiles(count = 3) {
  const helpers = Array.from({ length: count }, makeHelper), free = [...helpers], waiting = [];
  let stopped = false;

  const next = () => {
    if (stopped || !free.length || !waiting.length) return;
    let first = 0, least = Infinity;
    waiting.forEach(({ urgency }, i) => { const u = urgency(); if (u < least) { least = u; first = i; } });
    const { job, resolve, reject } = waiting.splice(first, 1)[0], helper = free.pop();
    helper.run(job).then(resolve, reject).finally(() => { free.push(helper); next(); });
    next();
  };

  return {
    /** Loads and unpacks one file. `urgency()` is asked every time a helper is free; the smallest number goes first. */
    load: (job, urgency = () => 0) => new Promise((resolve, reject) => { waiting.push({ job, urgency, resolve, reject }); next(); }),
    /** Is there anything left to do? */
    get busy() { return waiting.length > 0 || free.length < count; },
    stop() { stopped = true; waiting.length = 0; for (const helper of helpers) helper.stop(); },
  };
}
