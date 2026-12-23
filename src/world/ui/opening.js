// The opening. While the island loads, a line drawing of it is made on blue paper. Then the island itself takes its place and looks just the
// same, so nobody sees it happen.
import { secondsUntil, toldAfter } from './telling.js';

const SLOWEST = 1 / 1.8, HURRY = 1 / .9;               // shares of the drawing per second at most: so long as the island loads, and once it waits
const FADE = 600;                                      // milliseconds in which the drawing gives way, as in drawing.css. In as many the road and the ticks run to their end when the island is there
const PEN = 1.1, THINNEST = .85;                       // how wide a line is: in decimeters of the island, and in pixels at least, as in ../look/drawing/sheet.js

/** reduced: the visitor asked for less motion. clear(): called when nothing covers the island any more. Returns { loading(share), begin(), finish(), measure(), stop() }. */
export function makeOpening(section, hud, { reduced, clear }) {
  const drawing = hud.querySelector('.drawing'), lit = hud.querySelector('.lit');
  let drawn = reduced ? 1 : +getComputedStyle(drawing).getPropertyValue('--drawn'), aim = Math.max(drawn, .3), last = performance.now(), frame = 0, timer = 0, covered = true;
  let ready = 0, told = 0;                             // when the island was there, and how much of the story was told by then

  /** The clock that tells the story, see telling.js. Its hands are animations of the style sheet: `told` moves the sentence, `told-…` the road and the ticks. */
  const hands = name => hud.getAnimations({ subtree: true }).filter(({ animationName }) => animationName?.startsWith(name));
  /** Each hand begins when the page has got that far. From here on all of them show the second of the one that is furthest. Returns that second. */
  function together() {
    const all = hands('told'), seconds = Math.max(0, ...all.map(({ currentTime }) => currentTime / 1000));
    for (const hand of all) hand.currentTime = 1000 * seconds;
    return seconds;
  }

  /** Draws on, a little with every frame, until the island is there and the drawing is complete. */
  function draw(now) {
    const live = ready && section.dataset.state === 'live', share = ready ? Math.min(Math.max(now - ready, 0) / FADE, 1) : 0;
    drawn = Math.min(drawn + (now - last) / 1000 * (live ? HURRY : SLOWEST), live ? 1 : aim);
    last = now;
    drawing.style.setProperty('--drawn', drawn.toFixed(4));
    if (ready) for (const hand of hands('told-')) hand.currentTime = 1000 * secondsUntil(told + (1 - told) * share * share * (3 - 2 * share));          // the sentence fades meanwhile. Rushing by, it would only draw the eye away
    if (!timer && live && drawn >= 1) fade();
    if (!timer || share < 1) frame = requestAnimationFrame(draw);
  }
  drawing.style.animation = 'none';                    // the style sheet began to draw before this script was here
  together();
  draw(last);

  /** The drawing gives way. */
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
    /** How much of the island has arrived, from 0 to 1. The story does not go by this, but by its clock. Only where nothing may move the ticks show it. */
    loading(share) { aim = Math.max(aim, share); lit.style.setProperty('--told', share); },
    /** The island is there. It may take the place of the drawing as soon as that is complete. */
    begin() {
      ready = performance.now();
      told = toldAfter(together());
      hud.dataset.loaded = '';
    },
    /** The visitor drives already: nobody waits for the last lines. */
    finish() {
      cancelAnimationFrame(frame);
      if (!timer) fade();
      uncover();
    },
    stop,
    /** The window has another size. The lines stay as wide as those of the island. */
    measure() {
      if (!ready) together();                             // a phone that was turned shows the other drawing, and the road on that one starts anew
      for (const svg of drawing.querySelectorAll('.draft')) {
        const { width, height } = svg.getBoundingClientRect(), box = svg.viewBox.baseVal;
        if (width) drawing.style.setProperty('--pen', Math.max(PEN, THINNEST / Math.min(width / box.width, height / box.height)).toFixed(3));
      }
    },
  };
}
