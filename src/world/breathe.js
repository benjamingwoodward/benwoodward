// Long work has to stop in between, or the page answers nobody: no tap, no key, and the drawing on it stands still.

const PIECE = 12;                                      // milliseconds of work at a time, and then the step that is running comes to its end

/** Lets the browser do what is waiting, and goes on right after that. requestAnimationFrame would wait for the next picture, and a hidden page has none. */
const turn = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(done => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); done(); };
  port2.postMessage(null);
}));

/**
 * For work in many steps: await the returned function between two of them. It lets the browser breathe the first time, and then whenever the last time is a while ago.
 * unwanted(): nobody needs the work any more. Then it never goes on, like a file that nobody loads any more, see files.js.
 */
export function makePause(unwanted = () => false) {
  let since = -Infinity;
  return async () => {
    if (performance.now() - since < PIECE) return;
    await turn();
    if (unwanted()) await new Promise(() => {});
    since = performance.now();
  };
}
