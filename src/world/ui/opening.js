// The animated chart hands over a completed route. Without the worker the
// pencil follows it instead. Both finish the ticks when the island is ready.
import { secondsUntil, toldAfter } from './telling.js';

const REST = 1.6, QUICK = .9;                           // seconds to draw the remaining road on the static plan
const HOLD = .28;                                      // settle briefly on the traced road
const FADE = 400;                                      // milliseconds in which the plan gives way, as in drawing.css
const PEN = 1.1, THINNEST = .85;                       // how wide a line is: in decimeters of the island, and in pixels at least, as in ../look/drawing/sheet.js

const smooth = t => t * t * (3 - 2 * t);

/** reduced: the visitor asked for less motion. clear(): called when nothing covers the island any more. Returns { loading(share), begin(), finish(), measure(), stop() }. */
export function makeOpening(section, hud, { reduced, clear }) {
  const drawing = hud.querySelector('.drawing'), lit = hud.querySelector('.lit'), { lead } = drawing;
  let last = performance.now(), frame = 0, timer = 0, covered = true, clocks = [];
  let ready = false, told = -1, share = 0;               // the island is there. How much of the road was drawn by then, and how much of the rest is

  /** The clock of the first screen, see telling.js. Its hands are animations of the style sheet: `told-…` move the road, the pencil and the ticks. */
  const hands = () => {
    const prefix = lead.long() ? 'told-ticks-' : 'told-';
    return hud.getAnimations({ subtree: true }).filter(({ animationName }) => animationName?.startsWith(prefix));
  };
  /** Each hand begins when the page has got that far. From here on all of them show the time of the one that is furthest. Returns for how many seconds the pencil has been on the road. */
  function together() {
    clocks = hands();
    const time = Math.max(0, ...clocks.map(({ currentTime }) => currentTime));
    for (const hand of clocks) hand.currentTime = time;
    return Math.max(time / 1000 - lead.long(), 0);
  }

  /** Draws on, a little with every frame, until the island is there and its plan is complete. */
  function draw(now) {
    const live = ready && lead.time() === Infinity && section.dataset.state === 'live';
    const elapsed = told < 0 ? 0 : Math.max(0, now - last);
    last = now;
    if (live && reduced) return fade();
    if (live && told < 0) told = Math.min(1, toldAfter(together()));
    if (told >= 0) {
      const duration = lead.long() ? (hud.dataset.wish ? .1 : HOLD) : (hud.dataset.wish ? .3 : Math.max(QUICK, REST * (1 - told)));
      share = Math.min(share + elapsed / 1000 / duration, 1);
      const time = 1000 * (lead.long() + secondsUntil(told + (1 - told) * smooth(share)));
      for (const hand of clocks) hand.currentTime = time;
    }
    if (share > .8 && !lead.long() && !('lifts' in drawing.dataset)) drawing.dataset.lifts = '';
    if (!timer && live && share >= 1) fade();
    if (!timer) frame = requestAnimationFrame(draw);
  }
  if (!reduced) together();
  draw(last);

  /** The plan gives way. */
  function fade() {
    hud.dataset.live = '';
    timer = setTimeout(() => { stop(); hud.dataset.ready = ''; uncover(); }, reduced ? 0 : FADE);
  }
  function uncover() {
    if (!covered) return;
    covered = false;
    clear();
  }
  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    clocks = [];
    if (lead.time() !== Infinity) lead.skip();
  }

  return {
    /** How much of the island has arrived, from 0 to 1. The pencil does not go by this, but by its clock. Only where nothing may move the ticks show it. */
    loading(share) { lit.style.setProperty('--told', share); },
    /** The island is there. It may take the place of its plan as soon as that is complete. */
    begin() { ready = true; hud.dataset.loaded = ''; },
    /** The visitor drives already: nobody waits for the last lines. */
    finish() {
      cancelAnimationFrame(frame);
      if (lead.time() !== Infinity) lead.skip();
      if (!timer) fade();
      uncover();
    },
    stop,
    /** The window has another size. The lines stay as wide as those of the island. */
    measure() {
      if (!timer && !reduced) together();                 // a phone that was turned shows the other plan, and the road on that one starts anew
      for (const svg of drawing.querySelectorAll('.draft')) {
        const { width, height } = svg.getBoundingClientRect(), box = svg.viewBox.baseVal;
        if (width) drawing.style.setProperty('--pen', Math.max(PEN, THINNEST / Math.min(width / box.width, height / box.height)).toFixed(3));
      }
    },
  };
}
