// How much the device can do: a first guess, and then what the clock says.
//
// The size of the picture goes first, because that saves the most and is noticed the least. Only then the look has to give something up.
// Every step takes a while and a step that did not work is not tried again soon, so nothing flickers back and forth.

const STEPS = [1, .85, .7, .58];                       // how large the picture is, compared to the best the screen can show
const SLOW = 1 / 47, SMOOTH = 1 / 56;                  // seconds per frame: above the first is too slow, below the second there may be room for more
const JUDGE = 1.2;                                     // seconds of slow frames before something changes
const TRUST = 9;                                       // seconds of smooth frames before trying for more

/** The name of the graphics card, as far as the browser tells. */
function cardOf(gl) {
  const more = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** A small screen that is used with a finger. */
export const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

/** 0 (weak phone) to 3 (strong computer). */
function guess(gl, phone) {
  const card = cardOf(gl), cores = navigator.hardwareConcurrency ?? 4, memory = navigator.deviceMemory ?? 8;
  if (/swiftshader|llvmpipe|basic render|software/i.test(card)) return 0;
  if (phone) return cores >= 6 && memory >= 4 ? 1 : 0;
  if (/intel(?!.*arc)|mali|adreno/i.test(card)) return cores >= 8 ? 2 : 1;
  return memory >= 8 ? 3 : 2;
}

/**
 * gl: the WebGL context. apply({ level, scale }): called when something has to change.
 * level: for the look, 0 to 3. scale: real pixels per pixel of the page.
 */
export function makeQuality(gl, phone, apply) {
  const sharp = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2), best = guess(gl, phone);
  let level = best, step = level === 0 ? 2 : 0, time = 1 / 60, slow = 0, smooth = 0, wait = TRUST, rest = 0;
  const say = () => apply({ level, scale: sharp * STEPS[step] });

  /** One step down (-1) or up (1). Returns false if there is none. */
  const change = way => {
    if (way < 0) { if (step < 2) step++; else if (level > 0) level--; else if (step < STEPS.length - 1) step++; else return false; }
    else if (step > 2) step--; else if (level < best) level++; else if (step > 0) step--; else return false;
    say();
    rest = .5;                                         // the change itself costs time, which says nothing about the new setting
    return true;
  };

  say();
  return {
    /** Call once per frame with the seconds since the last one. */
    measure(dt) {
      if (rest > 0) { rest -= dt; return; }
      if (dt > .25) return;                            // the browser was busy with something else
      time += (dt - time) * .06;
      slow = time > SLOW ? slow + dt : Math.max(slow - dt, 0);
      smooth = time < SMOOTH ? smooth + dt : 0;
      if (slow > JUDGE) { change(-1); wait = Math.min(wait * 2, 120); slow = smooth = 0; time = 1 / 60; }
      else if (smooth > wait) { change(1); smooth = 0; }
    },
    /** Is even the smallest setting too much for this device? */
    get hopeless() { return level === 0 && step === STEPS.length - 1 && time > 1 / 14; },
    get level() { return level; },
    get seconds() { return time; },
  };
}
