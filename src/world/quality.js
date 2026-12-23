// How much the device can do: a first guess, and then what the clock says.
//
// Paint costs mostly surface: every stroke lies on top of others. So the size of the picture and the number of strokes go up and down
// together, on one ladder. Going down is quick. Going up takes a while, and a step that did not work is hardly tried again, so nothing
// swings back and forth.

/** From the least to the most: the level of the look, 0 to 3, and how sharp the picture is, compared to the best the screen can show. */
const LADDER = [[0, .58], [0, .7], [1, .7], [1, .85], [1, 1], [2, 1], [3, 1]];
const PIXELS = 6e6;                                    // the picture never has more. On a very large screen it is a little softer instead of slow
const FAST = 1 / 60;                                   // seconds per frame that everybody should have
const SLOW = 1.28, SMOOTH = 1.07;                      // times that pace: above the first something has to change, below the second there may be room for more
const GAIN = 1.45;                                     // about how much faster one step makes a picture. A device that is much too slow takes several at once
const LAST = 24, MOST = [.6, .4];                      // of so many frames, the ones that took longer than this share do not count: something was unpacked in them, or sent to the graphics card. Even more so while things arrive
const JUDGE = 1.5, UNEVEN = .25;                       // seconds of frames that are just too slow before something changes. When only some of them are slow, time counts for less
const TRUST = 9, BACK = 3, LATER = 15, AGAIN = 120;    // seconds of smooth frames before one step up. Back to where it began it goes sooner, after something was too much later, and to that very step much later
const FAILS = 2;                                       // a step that was too much so many times is never tried again
const LONGEST = .25;                                   // seconds that a frame counts at most, so that a single one changes nothing
const TRIES = 3, ROW = 6, SAVING = [1 / 36, 1 / 28];   // when so many steps in a row, no more than so many seconds apart, did not help, the screen itself is slow to save the battery. It is always about this slow then

/** Phones with a fast graphics chip. Memory and processor cores say little about it: nearly every phone has six of them. */
const GOOD = /apple|adreno\D*(640|6[5-9]\d|7[2-9]\d|8[2-9]\d)|mali-g(7[78]|7[12]\d)|immortalis|xclipse 9/i;

/** The name of the graphics card, as far as the browser tells. */
function cardOf(gl) {
  const more = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** A small screen that is used with a finger. */
export const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

/**
 * Where on the ladder to begin, and how high a device may ever climb. Rather begin too low: a picture that gets richer is not noticed,
 * one that stutters is.
 */
function guess(gl, card, phone) {
  if (/swiftshader|llvmpipe|basic render|software/i.test(card)) return [1, 1];
  if (phone) return [GOOD.test(card) ? 3 : 1, 4];
  if (matchMedia('(pointer: coarse)').matches) return [2, 5];                          // a tablet: often the chip of a phone, with three times as many pixels to fill
  const shares = /intel(?!.*arc)|mali|adreno|radeon(\(tm\))? (vega|graphics)|uhd|iris/i.test(card);         // a small card that shares its memory with the rest of the computer
  const older = /apple gpu/i.test(card) && !gl.getSupportedExtensions()?.includes('WEBGL_compressed_texture_etc');          // Safari gives every card this name, but only chips by Apple know such textures
  return shares || older || navigator.deviceMemory < 8 ? [3, 5] : [5, 6];
}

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
 * gl: the WebGL context. phone: a small device. frugal: never more than the least. lower: so many steps below the guess. apply({ level, scale }): called when something has to change, for the
 * first time by resize().
 * level: for the look, 0 to 3. scale: real pixels per pixel of the page.
 */
export function makeQuality(gl, { phone, frugal, lower = 0 }, apply) {
  const card = cardOf(gl), [first, highest] = frugal ? [0, 0] : guess(gl, card, phone).map(rung => Math.max(rung - lower, 0));
  const clock = makeClock(), fails = new Uint8Array(LADDER.length);
  let sharp = 1, rung = first, pace = FAST, slow = 0, smooth = 0, rest = 0, since = 0, tries = 0, before = 0, from = first;
  const setting = () => ({ level: LADDER[rung][0], scale: sharp * LADDER[rung][1] }), say = () => apply(setting());

  /** Looks at the clock anew, after a change or a pause. */
  const restart = () => { slow = smooth = 0; rest = .5; clock.restart(pace); };       // what has just changed costs time, which says nothing about how it goes on

  const go = next => {
    next = Math.min(Math.max(next, 0), highest);
    if (next !== rung) { rung = next; say(); }
    since = 0;
    restart();
  };

  /** Asks for less. If that has not helped so far, it was not the device: everything goes back, and the slow pace is accepted. */
  const ease = (time, loads) => {
    if (since > ROW) tries = 0;
    if (!tries++) { before = time; from = rung; }
    if ((tries > TRIES || tries > 1 && !rung) && time > before * .92 && clock.most(.1) > SAVING[0] && time < SAVING[1]) {
      pace = time;
      fails.fill(0);
      return go(from);
    }
    if (!loads) fails[rung]++;
    go(rung - Math.min(Math.max(Math.round(Math.log(time / pace) / Math.log(GAIN)), 1), 3));
  };

  /** Seconds of smooth frames until there is one step more, if there may be one. */
  const patience = () => {
    if (rung === highest || fails[rung + 1] >= FAILS) return Infinity;
    return fails[rung + 1] ? AGAIN : fails.some(n => n) ? LATER : rung < first ? BACK : TRUST;
  };

  clock.restart(pace);
  return {
    /** The island has this size on the page now. Everything is applied anew. */
    resize(width, height) {
      sharp = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2, Math.sqrt(PIXELS / (width * height)));
      fails.fill(0);
      say();
    },
    /** Call once per frame with the seconds since the last one. loads: there is still something on its way. */
    measure(seconds, loads = false) {
      const dt = Math.min(seconds, LONGEST);
      since += dt;
      if (rest > 0) { rest -= dt; return; }
      clock.add(dt);
      const { mean } = clock, most = clock.most(MOST[+loads]), time = loads ? Math.min(most, mean) : mean, much = Math.log(most / pace) / Math.log(SLOW);
      if (much > 1) slow += dt * Math.min(much, 2) / (loads ? 2 : 1);
      else if (!loads && mean > pace * SLOW) slow += dt * UNEVEN;
      else slow = Math.max(slow - dt, 0);
      smooth = mean < pace * SMOOTH ? smooth + dt : 0;
      if (mean < pace * .75) pace = Math.max(mean, FAST);                               // the screen does not save the battery any more
      if (slow > JUDGE) ease(time, loads);
      else if (smooth > patience()) { tries = 0; go(rung + 1); }
    },
    /** The page was hidden and can be seen again. */
    wake: restart,
    /** Asks for as little as possible, at once. */
    least() { go(0); },
    card,
    get level() { return setting().level; },
    get scale() { return setting().scale; },
    /** Seconds per frame, on average. */
    get seconds() { return clock.mean; },
  };
}
