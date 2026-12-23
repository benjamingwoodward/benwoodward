// Runs the island in <section id="world">: opens it, draws one picture after the other while somebody can see them, and gets over
// what goes wrong. What the visitor experiences is in visit.js, what can be seen in island.js.
import { makeInput } from './input.js';
import { openIsland } from './island.js';
import { makeMemory } from './memory.js';
import { isPhone } from './quality.js';
import { watchScreen } from './screen.js';
import { makeSound } from './sound.js';
import { makeStory, story } from './story.js';
import { makeHud } from './ui/hud.js';
import { makeVisit } from './visit.js';

const LONGEST = .1;                                    // seconds: after a pause the island goes on where it was, instead of jumping ahead
const TRIAL = 6, TOO_SLOW = 150;                       // pictures drawn behind the poster, and how many milliseconds each may take at most
const RETURN = 10000;                                  // milliseconds that the browser has to give the graphics card back
const FAILURES = 5;                                    // pictures in a row that may go wrong
const HIDDEN = .25;                                    // seconds from one picture to the next as long as the drawing of the page covers them
const parked = makeMemory('island-car');               // where the car stands, for whoever reloads the page or comes back to it

const nextFrame = () => new Promise(done => requestAnimationFrame(done));

/** Resolves when somebody has pressed a button although the island is not there yet. The interface remembers which one, see Hud.astro. */
const wishIn = section => new Promise(done => { if (section.querySelector('.hud').dataset.wish) done(); else section.addEventListener('start', done, { once: true }); });

/** Draws a few pictures that nobody sees, so that the first one that counts comes without a hitch. Tells whether they came fast enough. */
async function rehearse(draw) {
  let slow = 0;
  for (let i = 0; i < TRIAL; i++) {
    const before = await nextFrame();
    draw();
    if (await nextFrame() - before > TOO_SLOW) slow++;
  }
  return slow < TRIAL / 2;
}

/**
 * Resolves when the first live picture is on the canvas, and rejects where this device cannot do it. The page then keeps its poster.
 * strict: false also accepts devices without a graphics card, for tests.
 * Returns { stop() }.
 */
export async function start(section, { strict = true } = {}) {
  const canvas = section.querySelector('canvas'), wants = query => matchMedia(query).matches;
  const calm = wants('(prefers-reduced-motion: reduce)'), touch = wants('(pointer: coarse)'), phone = isPhone();
  const address = new URLSearchParams(location.search), plain = address.get('look') === 'plain';
  const stats = address.has('stats') ? (await import('./stats.js')).makeStats(section) : null;
  const tale = makeStory(), sound = makeSound(), input = makeInput(canvas), hud = makeHud(section, { story, reached: [...tale.reached], touch, reduced: calm });
  const screen = watchScreen(canvas, change), visit = makeVisit({ canvas, hud, input, sound, tale, screen, calm }), ears = new AbortController();
  let island = null, frame = 0, last = 0, time = 0, failures = 0, waiting = 0, lost = false, stopped = false;

  /** Builds the island, with the car at a spot. Rejects when the browser takes the graphics card away meanwhile. */
  async function open(spot) {
    const gone = new Promise((_, reject) => canvas.addEventListener('webglcontextlost', () => reject(new Error('The graphics card is gone.')), { once: true, signal: ears.signal }));
    const next = await Promise.race([openIsland(canvas, { strict, phone, calm, spot, plain, progress: hud.loading, play: sound.play }), gone]);
    if (stopped) return next.stop();
    island = next;
    island.resize(screen.width, screen.height);
    visit.enter(island);
  }

  const picture = dt => {
    time += dt;
    visit.update(dt);
    island.draw(time, dt, visit.state === 'fly');
  };
  const draw = stats?.watch(picture, () => island) ?? picture;

  // ---------------------------------------------------------------- one picture after the other

  function loop(now) {
    frame = requestAnimationFrame(loop);
    const passed = (now - last) / 1000, covered = visit.state === 'loading';
    if (covered && passed < HIDDEN) return;
    last = now;
    try {
      if (covered) island.quality.wake(); else island.quality.measure(passed);
      draw(Math.min(passed, LONGEST));
      failures = 0;
    } catch (error) {
      if (!failures) console.error(error);
      if (++failures === FAILURES) giveUp(error);
    }
  }

  /** Draws only while there is an island and somebody who sees it. */
  function run() {
    const on = !!island && screen.visible && !stopped;
    if (on === !!frame) return;
    cancelAnimationFrame(frame);
    frame = on ? requestAnimationFrame(loop) : 0;
    last = performance.now();
    if (on) island.quality.wake();
  }

  /** The page has another size, or it was hidden or shown. */
  function change() {
    wait();
    if (!island) return;
    if (!screen.visible) park();
    if (!screen.inView) visit.away();
    island.resize(screen.width, screen.height);
    if (frame) draw(0);                                // a new size empties the canvas, so fill it at once
    run();
  }

  const park = () => parked.remember(island.spot);
  addEventListener('pagehide', () => { if (island) park(); }, { signal: ears.signal });

  // ---------------------------------------------------------------- when the browser takes the graphics card away

  /** Some browsers keep the card for as long as nobody sees the page. So only the time counts in which somebody does. */
  function wait() {
    clearTimeout(waiting);
    if (lost && screen.visible) waiting = setTimeout(giveUp, RETURN, 'The graphics card did not come back.');
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();                            // otherwise it never comes back
    if (!island) return;
    park();
    island.stop();
    island = null;
    run();
    hud.note('lost');
    lost = true;
    wait();
  }, { signal: ears.signal });

  canvas.addEventListener('webglcontextrestored', async () => {
    if (!lost) return;
    lost = false;
    wait();
    try { await open(parked.recall()); hud.note('back'); run(); } catch (error) { giveUp(error); }
  }, { signal: ears.signal });

  function stop() {
    if (stopped) return;
    stopped = true;
    run();
    ears.abort();
    clearTimeout(waiting);
    for (const part of [island, visit, screen, input, hud]) part?.stop();
    sound.dispose();
  }

  /** The island ends here. The page shows the poster again. */
  function giveUp(why) {
    stats?.fail(why);
    stop();
    section.dataset.state = 'off';
    hud.show('still');
  }

  // ---------------------------------------------------------------- the beginning

  try {
    await open(parked.recall());
    const trial = () => draw(1 / 60);
    if (!await rehearse(trial) && strict) {
      island.quality.least();
      if (!await rehearse(trial)) throw new Error('This device is too slow for the island.');
    }
  } catch (error) {
    stats?.fail(error);
    stop();
    hud.show('still');
    throw error;
  }
  run();
  visit.open(wishIn(section));
  return { stop };
}
