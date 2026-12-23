// Work in the background: a few files at a time, the most urgent first.
import { work } from './worker.js';

const BREAK = 5000;                                    // milliseconds without work until the helpers go home. Each holds many megabytes for as long as it is there
const AGAIN = 300;                                     // milliseconds until it looks again whether anybody wants the files

/** Somebody who does one job at a time: a background worker, or this very thread where the browser allows no worker. */
function makeHelper() {
  let worker = null, current = null, allowed = true;
  const come = () => {
    try {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => { const { resolve, reject } = current; current = null; if (data.error) reject(new Error(data.error)); else resolve(data.parts); };
      worker.onerror = event => {                      // the worker did not start
        event.preventDefault();
        worker = null;
        allowed = false;
        if (current) work(current.job).then(current.resolve, current.reject);
      };
    } catch { allowed = false; /* the main thread helps out */ }
  };
  come();
  return {
    run(job) {
      if (!worker && allowed) come();
      return worker ? new Promise((resolve, reject) => { current = { job, resolve, reject }; worker.postMessage(job); }) : work(job);
    },
    leave() { worker?.terminate(); worker = null; },
  };
}

/** `count` is how many files may be on their way at the same time. As long as `wanted()` says no, no new one is begun. */
export function makeFiles(count = 3, wanted = () => true) {
  const helpers = Array.from({ length: count }, makeHelper), free = [...helpers], waiting = [];
  let stopped = false, idle = 0, later = 0;

  const leave = () => { for (const helper of helpers) helper.leave(); };
  const next = () => {
    clearTimeout(later);
    if (stopped || !free.length || !waiting.length) return;
    if (!wanted()) { later = setTimeout(next, AGAIN); return; }
    clearTimeout(idle);
    let first = 0, least = Infinity;
    waiting.forEach(({ urgency }, i) => { const u = urgency(); if (u < least) { least = u; first = i; } });
    const { job, resolve, reject } = waiting.splice(first, 1)[0], helper = free.pop();
    helper.run(job).then(resolve, reject).finally(() => { free.push(helper); next(); if (free.length === count) idle = setTimeout(leave, BREAK); });
    next();
  };

  return {
    /** Loads and unpacks one file. `urgency()` is asked every time a helper is free; the smallest number goes first. Whoever asks for many at once has all of them in line before the first one leaves. */
    load: (job, urgency = () => 0) => new Promise((resolve, reject) => { waiting.push({ job, urgency, resolve, reject }); queueMicrotask(next); }),
    /** Is there anything left to do? */
    get busy() { return waiting.length > 0 || free.length < count; },
    stop() { stopped = true; waiting.length = 0; clearTimeout(idle); clearTimeout(later); leave(); },
  };
}
