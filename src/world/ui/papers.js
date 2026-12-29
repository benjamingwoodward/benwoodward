// Three sheets of paper can lie over the picture, one at a time: the map, the passport, and the page for looking closer at a place. Here is which of them lies there, who has the focus, and the keys.
// What is on them: map.js, passport.js and closer.js. The passport comes as a file of its own, with all its stamps, when somebody has been driving for a moment, and the page when the car stands at a place that has one.
import { passport } from '../passport.js';
import { holder } from '../holder.js';
import { story } from '../story.js';

const GOES = 300;                                      // milliseconds until a paper is gone, as in ui/papers.css
const SETTLED = 1.1;                                   // seconds at a ring until the stamp comes down: the car stands, and the view is there
const LEFT = 60;                                       // meters from a ring where nobody waits for its stamp any more

/**
 * chart: see map.js. line: how far the car is, see line.js. mark: the stamp that comes down in the drive, see mark.js. clock: see ../clock.js. trip(): what trip.js knows.
 * isOpen(): is somebody on the road? rest() takes the focus away from what is about to go, see hud.js.
 */
export function makePapers(hud, { chart, line, mark, clock, trip, isOpen, rest, tell, reduced }) {
  const sheets = { map: hud.querySelector('.chart'), passport: hud.querySelector('.passport'), closer: hud.querySelector('.closer') }, timers = {};
  let on = null, opener = null, book = null, coming = null, page = null, arriving = null;          // the paper that lies there, and what had the focus before

  /** Fetches the passport. Without it, an empty sheet lies there, and the next time there is another try. */
  function bring() {
    coming ??= import('./passport.js').then(({ makeBook }) => { book = makeBook(hud, { reduced, trip, tell }); }).catch(error => { coming = null; console.error('The passport did not load.', error); });
    return coming;
  }

  function bringPage() {
    arriving ??= import('./closer.js').then(({ makeCloser }) => { page = makeCloser(hud, { reduced, tell }); }).catch(error => { arriving = null; console.error('The photos did not load.', error); });
    return arriving;
  }

  const put = {
    map(open) { if (open) chart.open(line.at); else chart.close(); },
    passport(open, at) { if (open) bring().then(() => { if (on === 'passport') book?.open(at); }); else book?.close(); },
    closer(open, at) { if (open) bringPage().then(() => { if (on === 'closer') page?.open(at); }); else page?.close(); },
  };
  /** Under the map and the passport the car drives on. Behind the page for looking closer the island waits. */
  const over = which => which === 'closer' ? 'photo' : 'map';

  /** which: 'map', 'passport', 'closer' or null. at: the id of a stamp that somebody wants to see, or what they want to look closer at. back: the focus returns to the word that has brought the paper. */
  function lay(which, at, back = true) {
    if (which === on || which && !isOpen()) return;
    const was = on, inside = was ? sheets[was].contains(document.activeElement) : (opener = document.activeElement, false);
    on = which;
    if (was) {
      const sheet = sheets[was];
      put[was](false);
      sheet.toggleAttribute(which ? 'data-under' : 'data-leaves', true);          // under the other paper it lies until that has come, so that nobody sees the picture between them
      timers[was] = setTimeout(() => { sheet.hidden = true; }, GOES);
    }
    if (which) {
      const sheet = sheets[which];
      clearTimeout(timers[which]);
      for (const how of ['data-under', 'data-leaves', 'hidden']) sheet.removeAttribute(how);
      put[which](true, at);
      sheet.focus({ preventScroll: true });
    }
    hud.toggleAttribute('data-map', !!which);
    if (!which && inside) giveBack(back);              // before anybody hears of it, because the step back in the history keeps what has the focus then, see lib/back.ts
    if (was && which && over(was) !== over(which)) tell(over(was), false);
    tell(over(which ?? was), !!which);
  }
  function giveBack(back) {
    rest();
    if (back) queueMicrotask(() => { if (hud.dataset.state === 'drive') opener?.focus({ preventScroll: true }); });          // the word "Map" can only take it when it can be seen again. After a jump it is about to go
  }

  /** The Tab key goes around on the paper, because everything else lies under it. */
  function goAround(event) {
    const words = [...sheets[on].querySelectorAll('button, a, [tabindex="0"]')].filter(word => word.tabIndex >= 0 && word.getClientRects().length && getComputedStyle(word).visibility === 'visible'), here = words.indexOf(document.activeElement);
    if (event.shiftKey ? here > 0 : here >= 0 && here < words.length - 1) return;          // the browser knows the way
    event.preventDefault();
    words.at(event.shiftKey ? -1 : 0)?.focus();
  }
  // The keys that steer the car turn the pages of a paper, so the car must not hear of them. The two that drive take the paper away, see hud.js.
  function keydown(event) {
    const { code, ctrlKey, metaKey, altKey } = event, step = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code];
    if (!on || ctrlKey || metaKey || altKey) return;
    if (code === 'Tab') goAround(event);
    if (!step) return;
    event.stopPropagation();
    event.preventDefault();
    if (on === 'map') chart.step(step); else (on === 'passport' ? book : page)?.turn(step);
  }
  addEventListener('keydown', keydown, true);

  // ---- a new stamp comes down in the drive as well: when the car stands at the ring, or right after 52 laps
  // Films collect the same stamps, but their hidden notifications would
  // cover the steering hint and play a stamp sound after a change of scene.
  const watching = () => clock.cinema && !clock.reading;
  let waits = null, pressing = null;
  const ends = [
    passport.on(({ id, kind }) => { if (kind === 'place' && !watching()) waits = id; }),
    holder.on(() => { bring().then(() => import('./stamps.js')).then(({ medalMark }) => mark.press(medalMark, 'Fifty-two laps. There is a new page in your passport.')).then(() => tell('press')).catch(() => { /* then only on paper */ }); }),
  ];
  function press(id) {
    waits = null;
    pressing = id;
    bring().then(() => import('../../data/stamps.json')).then(({ default: { stamps } }) => {
      if (pressing !== id || watching()) return;
      pressing = null;
      mark.press({ id, turn: stamps[id].turn, ...stamps[id].mark }, `There is a new stamp in your passport: ${story.find(place => place.id === id).place}.`);
      tell('press');
    }).catch(() => { /* then only on paper */ });
  }

  return {
    get on() { return on; },
    lay,
    /** Call it with every picture. s: meters along the road. */
    where(s) {
      if (watching()) {
        waits = pressing = null;
        if (mark.shows) mark.stop();
        return;
      }
      if (!waits) return;
      if (Math.abs(story.find(({ id }) => id === waits).s - s) > LEFT) waits = null;
      else if (clock.ring(waits)?.time > SETTLED && !on) press(waits);
    },
    /** Somebody drives, so both will be wanted soon. */
    prepare() { chart.prepare(); bring(); },
    /** The car stands at a place where somebody can look closer. */
    beside(id) { bringPage().then(() => page?.prepare(id)); },
    /** Another size of the window. */
    measure() { page?.measure(); },
    stop() { removeEventListener('keydown', keydown, true); for (const end of ends) end(); },
  };
}
