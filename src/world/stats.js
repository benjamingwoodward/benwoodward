// Numbers in a corner of the window, to learn how the island runs on a device that nobody here has. Only loaded with ?stats in the address.
const SPAN = 10000;                                    // milliseconds that the numbers look back
const STRETCH = 50;                                    // the list at the end has one entry for this many meters of road
const STYLE = `position: fixed; left: 8px; top: 72px; z-index: 99; margin: 0; padding: 8px 10px; max-width: calc(100vw - 16px); box-sizing: border-box;
  font: 600 14px/1.4 ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; color: #fff; background: rgb(0 0 0 / .72); pointer-events: none`;

/** Measures how long the graphics card works on a picture, where the browser tells. */
function makeCardClock(gl) {
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'), waiting = [];
  let query = null, ms = null;
  return {
    get ms() { return ms; },
    begin() {
      if (!timer || waiting.length > 3) return;
      query = gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
    },
    /** The answer comes some pictures later. */
    end() {
      if (query) { gl.endQuery(timer.TIME_ELAPSED_EXT); waiting.push(query); query = null; }
      while (waiting.length && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) {
        const done = waiting.shift(), took = gl.getQueryParameter(done, gl.QUERY_RESULT) / 1e6;
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) ms = ms === null ? took : ms + (took - ms) * .05;
        gl.deleteQuery(done);
      }
    },
  };
}

/** How often a shape is repeated. Some leave that to the length of their lists. */
const copiesOf = ({ instanceCount, attributes }) => Number.isFinite(instanceCount) ? instanceCount
  : Math.min(...Object.values(attributes).filter(({ isInstancedBufferAttribute, data }) => isInstancedBufferAttribute || data?.isInstancedInterleavedBuffer).map(({ count }) => count));

/** Megabytes that have come over the line: what the page loaded, and what the island's helpers did. */
const loaded = stage => (performance.getEntriesByType('resource').reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0) + stage.bytes) / 1048576;

/**
 * Wraps the function that draws a picture. draw(dt) works as before and is measured from now on.
 * section: the part of the page with the island. island(): the island as it is right now, see island.js.
 */
export function withStats(draw, section, island) {
  const text = document.createElement('pre'), frames = [], stretches = new Map(), counted = new WeakSet();
  let of = null, clock = null, last = 0, shown = 0, first = 0, strokes = 0, work = 0;
  text.style.cssText = STYLE;
  document.body.append(text);

  /** A stroke is one of many copies of a rectangle. Counts those that are really drawn, in all passes. */
  const watch = object => {
    const { geometry } = object;
    if (counted.has(object) || !geometry?.isInstancedBufferGeometry || geometry.index?.count !== 6) return;
    const { onAfterRender } = object;
    object.onAfterRender = (...all) => { strokes += copiesOf(geometry); onAfterRender.apply(object, all); };
    counted.add(object);
  };

  const show = ({ quality, stage, at }) => {
    const { calls, triangles } = stage.renderer.info.render, { width, height } = stage.renderer.domElement;
    const sum = frames.reduce((a, [, ms]) => a + ms, 0), worst = Math.max(...frames.map(([, ms]) => ms)), whole = n => Math.round(n).toLocaleString('en');
    text.textContent = [
      `${whole(1000 * frames.length / sum)} pictures/s, slowest ${whole(worst)} ms`,
      `script ${work.toFixed(1)} ms, card ${clock.ms === null ? 'does not tell' : `${clock.ms.toFixed(1)} ms`}`,
      `level ${quality.level}, scale ${quality.scale.toFixed(2)}, ${width} x ${height}`,
      `${whole(calls)} calls, ${whole(triangles)} triangles, ${whole(strokes)} strokes`,
      quality.card,
      `first picture after ${(first / 1000).toFixed(1)} s, ${loaded(stage).toFixed(1)} MB loaded`,
      `road ${whole(at.s)} m. Pictures/s and slowest ms so far:`,
      [...stretches].sort(([a], [b]) => a - b).map(([k, { n, ms, slowest }]) => `${k * STRETCH}m ${whole(1000 * n / ms)}/${whole(slowest)}`).join('  '),
    ].join('\n');
  };

  return dt => {
    const now = performance.now(), passed = now - last, here = island();
    if (here !== of) { of = here; clock = makeCardClock(here.stage.renderer.getContext()); }
    if (last && passed < 1000) {                       // longer than that is a pause, not a slow picture
      const k = Math.floor(here.at.s / STRETCH), stretch = stretches.get(k) ?? { n: 0, ms: 0, slowest: 0 };
      frames.push([now, passed]);
      stretches.set(k, { n: stretch.n + 1, ms: stretch.ms + passed, slowest: Math.max(stretch.slowest, passed) });
      while (frames[0][0] < now - SPAN) frames.shift();
    }
    last = now;
    if (!first && section.dataset.state === 'live') first = now;
    strokes = 0;
    clock.begin();
    draw(dt);
    clock.end();
    work += (performance.now() - now - work) * .05;
    if (now < shown + 500 || !frames.length) return;
    shown = now;
    here.look.scene.traverse(watch);
    show(here);
  };
}
