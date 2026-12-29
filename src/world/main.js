// Runs the island in <section id="world">: opens it, draws one picture after the other while somebody can see them, and gets over
// what goes wrong. What the visitor experiences is in visit.js, what can be seen in island.js.
import { chapters, detour, START } from '../data/chapters.ts';
import { isPhone } from './cards.js';
import { makeClock } from './clock.js';
import { makeInput } from './input.js';
import { openIsland } from './island.js';
import { makeMemory } from './memory.js';
import { makePace } from './pace.js';
import { watchScreen } from './screen.js';
import { rides, shortcut } from './shortcuts.js';
import { makeSound } from './sound.js';
import { makeStory, story } from './story.js';
import { makeTrip } from './trip.js';
import { makeHud } from './ui/hud.js';
import { makeVisit } from './visit.js';

const LONGEST = .1;                                    // seconds: after a pause the island goes on where it was, instead of jumping ahead
const TRIAL = 6, SLUGGISH = 150, TOO_SLOW = 300;       // pictures drawn behind the poster, and milliseconds that one takes: from the first number on the island asks for the least at once, from the second on it does not run here
const RETURN = 10000;                                  // milliseconds that the browser has to give the graphics card back
const BREAK = 5000;                                    // a phone takes the card away from every page that nobody looks at. Whoever has come back for less than so many milliseconds sees the result of that
const FAILURES = 5;                                    // pictures in a row that may go wrong
const HIDDEN = .25;                                    // seconds from one picture to the next as long as the drawing of the page covers them
const parked = makeMemory('island-place');             // where the car stands, for whoever reloads the page or comes back to it

const nextFrame = () => new Promise(done => requestAnimationFrame(done));

/** Resolves when somebody has pressed a button although the island is not there yet. The interface remembers which one, see Hud.astro. */
const wishIn = section => new Promise(done => { if (section.querySelector('.hud').dataset.wish) done(); else section.addEventListener('start', done, { once: true }); });

/**
 * Draws a few pictures that nobody sees, so that the first one that counts comes without a hitch. Returns how many milliseconds one takes.
 * In the first half everything goes to the graphics card, and files are unpacked all the time. So the fastest one of the second half counts.
 */
async function rehearse(draw) {
  const took = [];
  for (let i = 0; i < TRIAL; i++) {
    const before = await nextFrame();
    draw();
    took.push(await nextFrame() - before);
  }
  return Math.min(...took.slice(TRIAL / 2));
}

/**
 * Resolves when the first live picture is on the canvas, and rejects where this device cannot do it. The page then keeps its poster.
 * strict: false also accepts devices without a graphics card, for tests.
 * light: the page has ended once while the island ran, probably for want of memory. So from now on it is frugal: smaller pictures of everything, and only the least of the look.
 * Returns { stop() }.
 */
export async function start(section, { strict = true, light: frugal = false } = {}) {
  const canvas = section.querySelector('canvas'), wants = query => matchMedia(query).matches;
  const calm = wants('(prefers-reduced-motion: reduce)'), touch = wants('(pointer: coarse)'), phone = isPhone();
  const stats = new URLSearchParams(location.search).has('stats') ? (await import('./stats.js')).makeStats(section) : null;
  const from = shortcut() ?? parked.recall(), clock = makeClock(chapters, { missesAt: detour.at, s: from?.s ?? START });
  const tale = makeStory(), sound = makeSound({ light: frugal ? 2 : undefined }), input = makeInput(canvas), hud = makeHud(section, { story, chapters, clock, reached: [...tale.reached], touch, reduced: calm });
  const screen = watchScreen(canvas, section.querySelector('.hud'), change), visit = makeVisit({ canvas, hud, input, sound, tale, screen, clock, calm, rides: rides() }), pace = makePace(), trip = makeTrip(section, { input, sound, tale, visit }), ears = new AbortController();
  let island = null, frame = 0, last = 0, time = 0, failures = 0, waiting = 0, stopped = false;
  let lost = null;                                     // the graphics card is gone: this is what happens if it does not come back in time
  let since = 0;                                       // when the island began to move, or went on after a break
  let losses = 0;                                      // how often the card has gone while somebody was looking
  let warned = false;                                  // the visitor knows that this device is slow
  let tick = 0, idle = false, covered = false;         // last display tick, whether no frame was drawn, and whether a paper covered the picture

  /** Resolves when the browser gives the graphics card back, and rejects when that takes too long. */
  const cardReturns = () => new Promise((done, reject) => {
    canvas.addEventListener('webglcontextrestored', () => { lost = null; wait(); done(); }, { once: true, signal: ears.signal });
    lost = reject;
    wait();
  });

  /** A phone or a tablet that has lost its graphics card was probably short of memory. So the next island asks for less, and after a second time for the least. */
  const needs = () => ({ phone, frugal: frugal || touch && losses > 1, lower: touch ? losses : 0 });

  /** Builds the island, with the car at a spot. If the browser takes the graphics card away meanwhile, there is a second try as soon as it is back. */
  async function open(spot, again = true) {
    const attempt = new AbortController(), gone = new Promise(done => canvas.addEventListener('webglcontextlost', () => done(null), { once: true, signal: ears.signal }));
    let next = null;
    try {
      next = await Promise.race([openIsland(canvas, { strict, ...needs(), calm, clock, spot, wanted: () => screen.inView, progress: hud.loading, play: sound.play, sound, say: hud.beats.say, talk: hud.replies, signal: attempt.signal }), gone]);
    } finally {
      if (!next) attempt.abort();                      // nothing goes on in the background
    }
    if (stopped) return next?.stop();
    if (!next) {
      if (!again) throw new Error('The graphics card is gone.');
      await cardReturns();
      return open(spot, false);
    }
    island = next;
    island.stage.on('stirs', pace.stir);
    island.resize(screen);
    visit.enter(island);
    section.dispatchEvent(new CustomEvent('island', { bubbles: true, detail: { island, visit, hud, clock, tale, sound, trip, input, picture } }));          // nobody listens but the scripts that test the island, see scripts/island.mjs
  }

  const picture = dt => {
    if (visit.movie.paused) dt = 0;
    time += dt;
    visit.update(dt);
    island.stage.U.cinemaTime = clock.cinema ? clock.elapsed : null;
    island.draw(time, dt, visit.state === 'fly', visit.ended);
  };
  const draw = stats?.watch(picture, () => island) ?? picture;

  // ---------------------------------------------------------------- one picture after the other

  function loop(now) {
    frame = requestAnimationFrame(loop);
    // On uncovering, count only the last display interval. The rest of
    // the gap between the sparse pictures belonged to the pause.
    const hidden = visit.hidden;
    if (covered && !hidden) last = Math.max(last, tick);
    covered = hidden;
    const passed = (now - last) / 1000, { quality } = island, gap = visit.state === 'loading' ? HIDDEN : pace.gap(hidden), waits = passed < Math.max(gap, quality.wait);
    if (waits && idle) quality.rests((now - tick) / 1000);
    tick = now;
    idle = waits;
    if (waits) return;
    last = now;
    try {
      if (gap) quality.wake(); else quality.measure(passed, island.stage.files.busy || visit.films);     // a break says nothing about the device, and the film of the first flight little about the drive
      if (quality.hopeless && !warned && visit.drives) { warned = true; hud.note('slow'); }
      draw(Math.min(passed, LONGEST));
      pace.watch(passed, visit.stands, visit.acts);
      trip.watch(passed, island);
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
    idle = false;
    if (on) { since = last; island.quality.wake(); stats?.wake(); }
  }

  /** The page has another size, or it was hidden or shown. */
  function change() {
    wait();
    if (!island) return;
    if (!screen.visible) {
      visit.movie.suspend();
      park();
    }
    island.resize(screen);
    run();
    if (frame) draw(0);                                // a new size empties the canvas, and so does the way back from the story. So fill it at once
  }

  const park = () => parked.remember(island.spot);
  addEventListener('pagehide', () => { if (island) park(); }, { signal: ears.signal });

  // ---------------------------------------------------------------- when the browser takes the graphics card away

  /** Some browsers keep the card for as long as nobody sees the page. So only the time counts in which somebody does. */
  function wait() {
    clearTimeout(waiting);
    if (lost && screen.visible) waiting = setTimeout(lost, RETURN, new Error('The graphics card did not come back.'));
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();                            // otherwise it never comes back
    if (screen.visible && (!island || last - since > BREAK)) losses++;
    if (!island) return;
    park();
    island.stop();
    island = null;
    run();
    hud.note('lost');
    lost = giveUp;
    wait();
  }, { signal: ears.signal });

  canvas.addEventListener('webglcontextrestored', async () => {
    if (lost !== giveUp) return;                       // an island that was still loading takes care of itself, see open
    lost = null;
    wait();
    try { await open(parked.recall()); hud.note('back'); run(); } catch (error) { giveUp(error); }
  }, { signal: ears.signal });

  function stop() {
    if (stopped) return;
    stopped = true;
    run();
    ears.abort();
    clearTimeout(waiting);
    for (const part of [island, visit, screen, input, hud, pace]) part?.stop();
    sound.dispose();
  }

  /** The island ends here. The page shows the poster again. */
  function giveUp(why) {
    stats?.fail(why);
    stop();
    section.dataset.why = why;
    section.dataset.state = 'off';
    hud.show('still');
  }

  // ---------------------------------------------------------------- the beginning

  try {
    await open(from);
    const trial = () => { if (island) draw(1 / 60); }; // the graphics card may go away at any moment
    if (await rehearse(trial) > SLUGGISH && strict) {
      island?.quality.least();
      if (await rehearse(trial) > TOO_SLOW) throw new Error('This device is too slow for the island.');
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
