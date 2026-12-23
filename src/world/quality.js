// How much the device can do: a first guess, and then what the clock says.
//
// Paint costs mostly surface: every stroke lies on top of others. So the size of the picture and the number of strokes go up and down
// together, on one ladder. Every step takes a while, and a step that did not work is not tried again soon, so nothing flickers back and forth.

/** From the least to the most: the level of the look, 0 to 3, and how sharp the picture is, compared to the best the screen can show. */
const LADDER = [[0, .58], [0, .7], [1, .7], [1, .85], [1, 1], [2, 1], [3, 1]];
const SLOW = 1.28, SMOOTH = 1.07;                      // times the pace of the screen: above the first something has to change, below the second there may be room for more
const FAR = 2;                                         // when it is this many times too slow, two steps at once
const JUDGE = 1.2;                                     // seconds of slow frames before something changes
const TRUST = 9;                                       // seconds of smooth frames before trying for more
const TRIES = 3, SAVING = 1 / 22;                      // when this many steps did not help, the screen itself is slow to save the battery. But it is never slower than this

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
function guess(card, phone) {
  const cores = navigator.hardwareConcurrency ?? 4, memory = navigator.deviceMemory ?? 8;
  if (/swiftshader|llvmpipe|basic render|software/i.test(card)) return [1, 1];
  if (phone) return [/apple/i.test(card) || cores >= 6 && memory >= 4 ? 3 : 1, 4];       // Apple does not tell how many cores there are
  const shares = /intel(?!.*arc)|mali|adreno|radeon(\(tm\))? (vega|graphics)|uhd|iris/i.test(card);         // a small card that shares its memory with the rest of the computer
  return shares || memory < 8 ? [3, 5] : [5, 6];
}

/**
 * gl: the WebGL context. apply({ level, scale }): called when something has to change.
 * level: for the look, 0 to 3. scale: real pixels per pixel of the page.
 */
export function makeQuality(gl, phone, apply) {
  const sharp = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2), card = cardOf(gl), [first, top] = guess(card, phone);
  let rung = first, pace = 1 / 60, time = pace, slow = 0, smooth = 0, wait = TRUST, rest = 0, tries = 0, before = 0;
  const setting = () => ({ level: LADDER[rung][0], scale: sharp * LADDER[rung][1] }), say = () => apply(setting());

  const climb = steps => {
    const next = Math.min(Math.max(rung + steps, 0), top);
    if (next === rung) return;
    rung = next;
    say();
    rest = .5;                                         // the change itself costs time, which says nothing about the new setting
  };

  /** Asks for less. If that has not helped so far, it was not the device: everything goes back, and the slow pace is accepted. */
  const ease = () => {
    if (tries === 0) before = time;
    if (tries++ < TRIES || time < before * .92 || time > SAVING) return climb(time > pace * FAR ? -2 : -1);
    pace = time;
    climb(tries - 1);
    tries = 0;
  };

  say();
  return {
    /** Another way to apply it, because the page has a new size. It is applied at once. */
    set apply(next) { apply = next; say(); },
    /** Call once per frame with the seconds since the last one. */
    measure(dt) {
      if (rest > 0) { rest -= dt; return; }
      if (dt > .25) return;                            // the browser was busy with something else
      time += (dt - time) * .06;
      slow = time > pace * SLOW ? slow + dt : Math.max(slow - dt, 0);
      smooth = time < pace * SMOOTH ? smooth + dt : 0;
      if (slow > JUDGE) { ease(); wait = Math.min(wait * 2, 120); slow = smooth = 0; time = pace; }
      else if (smooth > wait) { climb(1); smooth = tries = 0; }
    },
    /** Asks for as little as possible, at once. */
    least() { rung = 0; wait = TRUST; say(); },
    card,
    get level() { return setting().level; },
    get scale() { return setting().scale; },
    /** Seconds per frame, on average. */
    get seconds() { return time; },
  };
}
