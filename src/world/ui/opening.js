// The opening. The page begins with a drawing that the owner made as a child. It comes alive, and its bolt draws the plan of the island on the next sheet (alive/index.js). Or, in older browsers,
// a pencil draws a line from there to the next sheet, where the plan draws itself while the island loads (components/world/Lead.astro has both). Then the island itself takes the place of its plan and looks just the same, so nobody sees it happen.
import { secondsUntil, toldAfter } from './telling.js';

const SLIDES = 1.9;                                    // seconds until the paper slides, as in drawing.css. Before that nobody sees the plan
const SLOWEST = 1 / 1.8, HURRY = 1 / .9;               // shares of the plan per second at most: so long as the island loads, and once it waits
const REST = 1.6, QUICK = .9, SWIFT = .65;             // seconds in which the pencil draws the rest of the road when the island is there: for all of it, at least, and after the animated drawing
const REQUESTED = .3;                                  // finish the last lines promptly after a visitor asks to drive
const FADE = 400;                                      // milliseconds in which the plan gives way, as in drawing.css
const PEN = 1.1, THINNEST = .85;                       // how wide a line is: in decimeters of the island, and in pixels at least, as in ../look/drawing/sheet.js

const smooth = t => t * t * (3 - 2 * t);

/** reduced: the visitor asked for less motion. clear(): called when nothing covers the island any more. Returns { loading(share), begin(), finish(), measure(), stop() }. */
export function makeOpening(section, hud, { reduced, clear }) {
  const drawing = hud.querySelector('.drawing'), lit = hud.querySelector('.lit'), { lead } = drawing;
  let drawn = reduced ? 1 : +getComputedStyle(drawing).getPropertyValue('--drawn'), aim = Math.max(drawn, .3), last = performance.now(), frame = 0, timer = 0, covered = true;
  let ready = false, told = -1, share = 0;               // the island is there. How much of the road was drawn by then, and how much of the rest is

  /** The clock of the first screen, see telling.js. Its hands are animations of the style sheet: `told-…` move the road, the pencil and the ticks. */
  const hands = () => hud.getAnimations({ subtree: true }).filter(({ animationName }) => animationName?.startsWith('told-'));
  /** Each hand begins when the page has got that far. From here on all of them show the time of the one that is furthest. Returns for how many seconds the pencil has been on the road. */
  function together() {
    const all = hands(), time = Math.max(0, ...all.map(({ currentTime }) => currentTime));
    for (const hand of all) hand.currentTime = time;
    return Math.max(time / 1000 - lead.long(), 0);
  }

  /** Draws on, a little with every frame, until the island is there and its plan is complete. */
  function draw(now) {
    const time = lead.time() / 1000, slid = time === Infinity, live = ready && slid && section.dataset.state === 'live';
    const before = last;
    const requested = !!hud.dataset.wish;
    if (requested) lead.hurry();
    const rate = live ? (requested ? 1 / REQUESTED : HURRY) : SLOWEST;
    if (reduced || time >= SLIDES) drawn = Math.min(drawn + (now - before) / 1000 * rate, live ? 1 : aim);
    last = now;
    drawing.style.setProperty('--drawn', drawn.toFixed(4));
    if (live && told < 0) told = toldAfter(together());
    if (told >= 0) {
      const duration = requested ? REQUESTED : 'alive' in drawing.dataset ? SWIFT : reduced ? QUICK : Math.max(QUICK, REST * (1 - told));
      share = Math.min(share + (now - before) / 1000 / duration, 1);
      for (const hand of hands()) hand.currentTime = 1000 * (lead.long() + secondsUntil(told + (1 - told) * smooth(share)));
    }
    if (share > .8) drawing.dataset.lifts = '';
    if (!timer && live && drawn >= 1 && (share >= 1 || reduced)) fade();
    if (!timer) frame = requestAnimationFrame(draw);
  }
  drawing.style.animation = 'none';                    // the style sheet began to draw before this script was here
  together();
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
  function stop() { cancelAnimationFrame(frame); clearTimeout(timer); }

  return {
    /** How much of the island has arrived, from 0 to 1. The pencil does not go by this, but by its clock. Only where nothing may move the ticks show it. */
    loading(share) { aim = Math.max(aim, share); lit.style.setProperty('--told', share); },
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
      if (!ready) together();                             // a phone that was turned shows the other plan, and the road on that one starts anew
      for (const svg of drawing.querySelectorAll('.draft')) {
        const { width, height } = svg.getBoundingClientRect(), box = svg.viewBox.baseVal;
        if (width) drawing.style.setProperty('--pen', Math.max(PEN, THINNEST / Math.min(width / box.width, height / box.height)).toFixed(3));
      }
    },
  };
}
