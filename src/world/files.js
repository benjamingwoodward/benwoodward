// Work in the background: a few files at a time, the most urgent first.
import { work } from './worker.js';

const JOBS = [2, 2, 1];                                // that each has at a time, with one, two or more helpers. Where there are few, the next file is on its way while one is unpacked. Many would only share the line, and urgent files would wait behind large ones
const BREAK = 5000;                                    // milliseconds without work until the helpers go home. Each holds many megabytes for as long as it is there
const AGAIN = 300;                                     // milliseconds until it looks again whether anybody wants the files

/** Somebody who does the jobs: a background worker, or this very thread where the browser allows no worker. */
function makeHelper() {
  const open = new Map();                              // the jobs that are not done yet, by number
  let worker = null, allowed = true, number = 0;
  const come = () => {
    try {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => {
        const { resolve, reject } = open.get(data.number);
        open.delete(data.number);
        if (data.error) reject(new Error(data.error)); else resolve(data.parts);
      };
      worker.onerror = event => {                      // the worker did not start
        event.preventDefault();
        worker = null;
        allowed = false;
        for (const { job, resolve, reject } of open.values()) work(job).then(resolve, reject);
        open.clear();
      };
    } catch { allowed = false; /* the main thread helps out */ }
  };
  come();
  return {
    jobs: 0,
    run(job) {
      if (!worker && allowed) come();
      if (!worker) return work(job);
      return new Promise((resolve, reject) => { open.set(++number, { job, resolve, reject }); worker.postMessage({ ...job, number }); });
    },
    leave() { worker?.terminate(); worker = null; },
  };
}

/** `count` is how many helpers there are. As long as `wanted()` says no, no new file is begun. */
export function makeFiles(count = 3, wanted = () => true) {
  const helpers = Array.from({ length: count }, makeHelper), most = JOBS[Math.min(count, JOBS.length) - 1], waiting = [];
  let stopped = false, idle = 0, later = 0;

  const isBusy = () => waiting.length > 0 || helpers.some(({ jobs }) => jobs);
  const leave = () => { for (const helper of helpers) helper.leave(); };
  const next = () => {
    clearTimeout(later);
    const helper = helpers.reduce((least, one) => (one.jobs < least.jobs ? one : least));
    if (stopped || !waiting.length || helper.jobs === most) return;
    if (!wanted()) { later = setTimeout(next, AGAIN); return; }
    clearTimeout(idle);
    let first = 0, least = Infinity;
    waiting.forEach(({ urgency }, i) => { const u = urgency(); if (u < least) { least = u; first = i; } });
    const { job, resolve, reject } = waiting.splice(first, 1)[0];
    helper.jobs++;
    helper.run(job).then(resolve, reject).finally(() => { helper.jobs--; next(); if (!isBusy()) idle = setTimeout(leave, BREAK); });
    next();
  };

  return {
    /** Loads and unpacks one file. `urgency()` is asked every time a helper is free; the smallest number goes first. Whoever asks for many at once has all of them in line before the first one leaves. */
    load: (job, urgency = () => 0) => new Promise((resolve, reject) => { waiting.push({ job, urgency, resolve, reject }); queueMicrotask(next); }),
    /** Is there anything left to do? */
    get busy() { return isBusy(); },
    stop() { stopped = true; waiting.length = 0; clearTimeout(idle); clearTimeout(later); leave(); },
  };
}
