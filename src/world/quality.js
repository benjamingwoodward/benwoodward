// How much the device can do: first a guess, from the name of its graphics card, and then what the clock says.
//
// Paint costs mostly surface: every stroke lies on top of others. So the size of the picture and the number of strokes go up and down
// together, on one ladder for all devices. Going down is quick. Going up takes a while, and a step that did not work is hardly tried
// again, so nothing swings back and forth.
import { cardOf, deviceNow, speedOf } from './cards.js';

const FAST = 1 / 60, EVEN = 1 / 30;                    // seconds per picture that everybody should have. Who cannot keep up with that gets half as many, but evenly
/** From the least to the most: the level of the look, 0 to 3, how many million pixels the picture may have, and its pace. */
const LADDER = [
  [0, .2, EVEN], [0, .34, EVEN], [0, .34, FAST], [0, .5, FAST], [1, .5, FAST], [1, .75, FAST],
  [1, 1.25, FAST], [1, 1.8, FAST], [2, 2.4, FAST], [2, 3.8, FAST], [2, 6, FAST], [3, 6, FAST],
];
/** Where a device begins on the ladder, and how high it may ever climb, by how fast its card seems to be. Rather begin too low: a picture that gets richer is not noticed, one that stutters is. */
const RANGES = {
  phone: { slow: [2, 6], middle: [4, 6], fast: [5, 6] },
  tablet: { slow: [3, 7], middle: [5, 9], fast: [7, 10] },
  computer: { slow: [5, 9], middle: [6, 10], fast: [10, 11] },
};
const NOBODY = [2, 2], FRUGAL = [1, 2];                // without a graphics card, and where memory is short
const SHARP = { phone: 1.75, tablet: 2, computer: 2 }; // real pixels per pixel of the page. Nobody would see more of them
const SHAPES = [.2, .25, .5, .65];                     // what the shapes of each level cost, compared to a million pixels
const WAITS = { [FAST]: .0095, [EVEN]: .026 };         // seconds between two pictures at least. Where a screen shows 120 or 144 per second, every other one is enough and saves half the power
const SLOW = 1.28, SMOOTH = 1.07;                      // times the pace: above the first something has to change, below the second there may be room for more
const LAST = 24, MOST = [.6, .4];                      // of so many frames, the ones that took longer than this share do not count: something was unpacked in them, or sent to the graphics card. Even more so while things arrive
const JUDGE = 1.5, UNEVEN = .25, STEPS = 3;            // seconds of frames that are just too slow before something changes, and by how many steps at most. When only some of them are slow, time counts for less
const TRUST = 9, BACK = 3, LATER = 15, AGAIN = 120;    // seconds of smooth frames before one step up. Back to where it began it goes sooner, after something was too much later, and to that very step much later
const FAILS = 2;                                       // a step that was too much so many times is never tried again
const LONGEST = .25;                                   // seconds that a frame counts at most, so that a single one changes nothing
const HOPELESS = 1 / 15, PITY = 10;                    // seconds per picture that make driving no fun, and seconds of such pictures at the lowest step until the page may say so
const IDLE = 12, GOOD = 2;                             // so many frames with nothing to do tell how fast the screen itself is. All but so many of them may have been held up by something else
const TRIES = 3, ROW = 6, SAVING = [1 / 42, 1 / 28];   // a screen can become slow later, to save the battery, and shows 30 or 40 per second: then so many steps in a row, no more than so many seconds apart, do not help, and it is always about this slow
const STORY = 40;                                      // steps that it remembers for stats.js
const OTHER = 1.2;                                     // the window has another size if it is so many times as large as before. The address bar of a phone comes and goes all the time

/** Remembers how long the last frames took, in seconds. */
function makeClock() {
  const frames = new Float32Array(LAST), sorted = new Float32Array(LAST);
  let next = 0, sum = 0;
  return {
    get mean() { return sum / LAST; },
    /** No more than this, for so large a share of them. */
    most(share) { sorted.set(frames); sorted.sort(); return sorted[Math.floor(LAST * share)]; },
    add(seconds) { sum += seconds - frames[next]; frames[next] = seconds; next = (next + 1) % LAST; },
    /** As if all of them had taken this long. */
    restart(seconds) { frames.fill(seconds); sum = seconds * LAST; },
  };
}

/**
 * gl: the WebGL context. frugal: never more than the least. lower: so many steps below the guess.
 * apply({ level, scale }): called when something has to change, for the first time by resize(). level: for the look, 0 to 3. scale: real pixels per pixel of the page.
 */
export function makeQuality(gl, { frugal = false, lower = 0 } = {}, apply) {
  const card = cardOf(gl), device = deviceNow(), speed = speedOf(gl), range = frugal ? FRUGAL : speed === 'none' ? NOBODY : RANGES[device][speed].map(rung => Math.max(rung - lower, 0));
  const clock = makeClock(), fails = new Uint8Array(LADDER.length), idle = new Float32Array(IDLE), story = [], [first, highest] = range;
  let rung = first, page = 1, sharp = 1;             // page: million pixels of the page. sharp: the most that can be seen
  let paced = FAST, slow = 0, smooth = 0, weary = 0, rest = 0, time = 0, since = 0, tries = 0, before = 0, from = first, rested = 0, fastest = Infinity;       // paced: what the screen itself allows. fastest: the least that it has taken in idle frames

  const levelOf = r => LADDER[r][0], paceOf = r => Math.max(paced, LADDER[r][2]);
  const scaleOf = r => Math.min(sharp, Math.sqrt(LADDER[r][1] / page)), costOf = r => scaleOf(r) ** 2 * page + SHAPES[levelOf(r)];
  /** The next step up (1) or down (-1) that makes a difference: in a small window some do not. The same one if there is none. */
  const beside = (r, way) => {
    let to = r + way;
    while (to >= 0 && to <= highest && costOf(to) === costOf(r) && paceOf(to) === paceOf(r)) to += way;
    return to >= 0 && to <= highest ? to : r;
  };
  const say = why => {
    story.push(`${time.toFixed(0)} s ${why}: ${levelOf(rung)}/${scaleOf(rung).toFixed(2)}${LADDER[rung][2] === EVEN ? ' at 30' : ''}`);
    if (story.length > STORY) story.shift();
    apply({ level: levelOf(rung), scale: scaleOf(rung) });
  };

  /** Looks at the clock anew, after a change or a pause. */
  const restart = () => { slow = smooth = 0; rest = .5; clock.restart(paceOf(rung)); };        // what has just changed costs time, which says nothing about how it goes on

  const go = (to, why) => {
    if (to !== rung) { rung = to; say(why); }
    since = 0;
    restart();
  };

  /** Asks for less. If that has not helped so far, it was not the device: everything goes back, and the slow pace is accepted. */
  const ease = (took, loads) => {
    if (since > ROW) tries = 0;
    if (!tries++) { before = took; from = rung; }
    const below = beside(rung, -1), last = tries > TRIES || tries > 1 && (below === rung || paceOf(below) > paceOf(rung));
    if (last && took > before * .92 && clock.most(.1) > SAVING[0] && took < SAVING[1]) {
      paced = took;
      fails.fill(0);
      return go(from, 'slow screen');
    }
    if (below === rung) { slow = 0; return; }          // there is nothing less
    if (!loads) fails[rung]++;
    let to = below;                                    // never over the edge to a slower pace at once: only the step before it can tell whether it is the screen
    for (let i = 1; i < STEPS && paceOf(beside(to, -1)) === paceOf(to) && costOf(to) * took > costOf(rung) * paceOf(to); i++) to = beside(to, -1);
    go(to, `${(took * 1000).toFixed(0)} ms`);
  };

  /** Seconds of smooth frames until there is one step more, if there may be one. */
  const patience = () => {
    const above = beside(rung, 1);
    if (above === rung || fails[above] >= FAILS) return Infinity;
    return fails[above] ? AGAIN : fails.some(n => n) ? LATER : rung < first ? BACK : TRUST;
  };

  clock.restart(FAST);
  return {
    /** The island has this size on the page now. Everything is applied anew. */
    resize(width, height) {
      const now = width * height / 1e6;
      if (now > page * OTHER || now < page / OTHER) fails.fill(0);
      page = now;
      sharp = Math.min(devicePixelRatio || 1, SHARP[device]);
      say('size');
    },
    /** Call once per frame with the seconds since the last one. loads: there is still something on its way. */
    measure(seconds, loads = false) {
      const dt = Math.min(seconds, LONGEST), due = paceOf(rung);
      time += dt;
      since += dt;
      if (rest > 0) { rest -= dt; return; }
      clock.add(dt);
      const { mean } = clock, most = clock.most(MOST[+loads]), took = loads ? Math.min(most, mean) : mean, much = Math.log(most / due) / Math.log(SLOW);
      if (much > 1) slow += dt * Math.min(much, 2) / (loads ? 2 : 1);
      else if (!loads && mean > due * SLOW) slow += dt * UNEVEN;
      else slow = Math.max(slow - dt, 0);
      smooth = mean < due * SMOOTH ? smooth + (loads ? 0 : dt) : 0;
      weary = !loads && mean > HOPELESS && beside(rung, -1) === rung ? weary + dt : 0;
      if (mean < paced * .75) paced = Math.max(mean, FAST);                             // the screen does not save the battery any more
      if (slow > JUDGE) ease(took, loads);
      else if (smooth > patience()) { tries = 0; go(beside(rung, 1), 'smooth'); }
    },
    /** Call instead of measure() for a frame in which nothing was drawn, and nothing in the one before: the seconds that it took are the pace of the screen itself. */
    rests(seconds) {
      idle[rested++ % IDLE] = seconds;
      if (rested % IDLE) return;
      const own = idle.sort()[GOOD];
      if (own > SAVING[1] || own > fastest * .9) return;    // no screen is as slow as that, or it was faster before: so something else holds it up
      fastest = own;
      paced = Math.max(own, FAST);
      restart();
    },
    /** The page was hidden and can be seen again. */
    wake: restart,
    /** Asks for as little as possible, at once. */
    least() { go(0, 'least'); },
    /** Not even the least is fast enough here. */
    get hopeless() { return weary > PITY; },
    /** Seconds that should lie between two pictures at least. */
    get wait() { return paced > FAST * SLOW ? 0 : WAITS[LADDER[rung][2]]; },
    /** For the numbers in stats.js: what the device seems to be, and every step so far with its reason. */
    card, kind: `${device}, ${speed}`, story,
    get level() { return levelOf(rung); },
    get scale() { return scaleOf(rung); },
    /** Seconds per frame, on average. */
    get seconds() { return clock.mean; },
  };
}
