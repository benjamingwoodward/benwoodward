// Numbers in a corner of the window, to learn how the island runs on a device that nobody here has. Only loaded with ?stats in the address.
// Two lines while driving. A tap on them shows everything and copies it, to be sent to whoever works on the island.
const SPAN = 10000;                                    // milliseconds that the numbers look back
const STRETCH = 50;                                    // the list at the end has one entry for this many meters of road
const STEPS = 16;                                      // so many of the last steps on the ladder of quality.js
const STANDS = 1000;                                   // milliseconds without a new picture that are a standstill, not a slow picture
const STYLE = `position: fixed; left: 8px; top: 72px; z-index: 99; margin: 0; padding: 6px 10px; border: 0; max-width: calc(100vw - 16px); box-sizing: border-box;
  font: 600 14px/1.4 ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; text-align: left; color: #fff; background: rgb(0 0 0 / .6); cursor: pointer`;

const whole = n => Math.round(n).toLocaleString('en');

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

/** How many brush strokes are in the picture. They are drawn as copies of a small mesh that holds many of them, two triangles each. */
function strokesIn(scene) {
  let sum = 0;
  scene.traverseVisible(({ name, count, geometry }) => {
    if (geometry && name.endsWith('strokes')) sum += Math.min(geometry.instanceCount ?? count ?? 1, geometry._maxInstanceCount ?? Infinity) * geometry.index.count / 6;     // three.js notes down how many copies there are at most
  });
  return sum;
}

/** Megabytes that have come over the line: what the page loaded, and what the island's helpers did. */
const loaded = stage => (performance.getEntriesByType('resource').reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0) + stage.bytes) / 1048576;

/**
 * section: the part of the page with the island. Returns
 *   watch(draw, island)   wraps the function that draws a picture. draw(dt) works as before and is measured from now on.
 *                         island(): the island as it is right now, see island.js
 *   wake()                the island has been standing still on purpose, because nobody saw it
 *   fail(error)           says why there is no island
 */
export function makeStats(section) {
  const box = document.createElement('button'), hud = section.querySelector('.hud'), frames = [], stretches = new Map(), stood = [];
  let of = null, clock = null, last = 0, shown = 0, first = 0, work = 0, all = false, copied = false, beat = 0, freeze = 0, end = '';
  box.type = 'button';
  box.style.cssText = STYLE;
  box.textContent = 'The island is loading.';
  document.body.append(box);

  /** For how long the page itself did not move while the island was loading. */
  const listen = now => {
    if (beat) freeze = Math.max(freeze, now - beat);
    beat = now;
    if (!first) requestAnimationFrame(listen);
  };
  requestAnimationFrame(listen);
  document.addEventListener('visibilitychange', () => { beat = 0; });

  const show = ({ quality, stage, look, at }) => {
    const { calls, triangles } = stage.renderer.info.render, { width, height } = stage.renderer.domElement;
    const sum = frames.reduce((a, [, ms]) => a + ms, 0), worst = Math.max(...frames.map(([, ms]) => ms));
    box.textContent = [
      `${whole(1000 * frames.length / sum)} pictures/s, slowest ${whole(worst)} ms`,
      `level ${quality.level}, ${whole(calls)} calls, ${whole(triangles / 1000)}k triangles`,
      ...all ? [
        `${whole(strokesIn(look.scene))} strokes, ${width} x ${height}, scale ${quality.scale.toFixed(2)}`,
        `script ${work.toFixed(1)} ms, card ${clock.ms === null ? 'does not tell' : `${clock.ms.toFixed(1)} ms`}`,
        `${quality.card} (${quality.kind})`,
        `steps, as level/scale: ${quality.story.slice(-STEPS).join(', ')}`,
        `first picture after ${(first / 1000).toFixed(1)} s, until then the page froze for ${whole(freeze)} ms at most, ${loaded(stage).toFixed(1)} MB loaded`,
        stood.length ? `stood still ${stood.length} times: ${stood.map(ms => `${(ms / 1000).toFixed(1)} s`).join(', ')}` : 'never stood still',
        `road ${whole(at.s)} m. Pictures/s, slowest ms and level so far:`,
        [...stretches].sort(([a], [b]) => a - b).map(([k, { n, ms, slowest, level }]) => `${k * STRETCH}m ${whole(1000 * n / ms)}/${whole(slowest)}/${level}`).join('  '),
        `window ${innerWidth} x ${innerHeight} at ${whole(scrollY)}, screen ${screen.width} x ${screen.height}, picture ${canvas.clientHeight} high, ${devicePixelRatio.toFixed(2)} dots, ${navigator.userAgent}`,
        copied ? 'Copied. Paste it into a message.' : '',
      ] : [],
      end,
    ].filter(Boolean).join('\n');
  };
  box.addEventListener('click', async () => {
    all = !all;
    copied = false;
    if (!of || !frames.length) return;
    show(of);
    if (!all) return;
    try { await navigator.clipboard.writeText(box.textContent); copied = true; } catch { /* then a screenshot has to do */ }
  });

  return {
    watch: (draw, island) => dt => {
      if (hud.dataset.state === 'loading') return draw(dt);                              // it draws behind the drawing of the page, and slowly on purpose
      const now = performance.now(), passed = now - last, here = island();
      if (here !== of) { of = here; clock = makeCardClock(here.stage.renderer.getContext()); }
      if (last && passed >= STANDS) stood.push(passed);
      else if (last) {
        const k = Math.floor(here.at.s / STRETCH), stretch = stretches.get(k) ?? { n: 0, ms: 0, slowest: 0 };
        frames.push([now, passed]);
        stretches.set(k, { n: stretch.n + 1, ms: stretch.ms + passed, slowest: Math.max(stretch.slowest, passed), level: here.quality.level });
        while (frames[0][0] < now - SPAN) frames.shift();
      }
      last = now;
      first ||= now;
      clock.begin();
      draw(dt);
      clock.end();
      work += (performance.now() - now - work) * .05;
      if (now < shown + 500 || !frames.length) return;
      shown = now;
      show(here);
    },
    wake() { last = 0; },
    fail(error) {
      end = `The island has stopped. ${error?.stack ?? error}`;
      box.textContent += `\n${end}`;
    },
  };
}
