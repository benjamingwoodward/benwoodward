// Two sheets of paper can lie over the picture, one at a time: the map and the passport. Here is which of them lies there, who has the focus, and the keys. What is on them: map.js and passport.js.
// The passport comes as a file of its own, with all its stamps, when somebody has been driving for a moment.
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
  const sheets = { map: hud.querySelector('.chart'), passport: hud.querySelector('.passport') }, timers = {};
  let on = null, opener = null, book = null, coming = null;                    // the paper that lies there, and what had the focus before

  /** Fetches the passport. Without it, an empty sheet lies there, and the next time there is another try. */
  function bring() {
    coming ??= import('./passport.js').then(({ makeBook }) => { book = makeBook(hud, { reduced, trip, tell }); }).catch(error => { coming = null; console.error('The passport did not load.', error); });
    return coming;
  }

  const put = {
    map(open) { if (open) chart.open(line.at); else chart.close(); },
    passport(open, at) { if (open) bring().then(() => { if (on === 'passport') book?.open(at); }); else book?.close(); },
  };

  /** which: 'map', 'passport' or null. at: the id of a stamp that somebody wants to see. */
  function lay(which, at) {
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
    tell('map', !!which);
    if (which || !inside) return;
    rest();
    queueMicrotask(() => { if (hud.dataset.state === 'drive') opener?.focus({ preventScroll: true }); });          // the word "Map" can only take it when it can be seen again. After a jump it is about to go
  }

  // The keys that steer the car do something else on a paper, so the car must not hear of them. All others still drive on, and that takes the paper away.
  function keydown(event) {
    const { code, ctrlKey, metaKey, altKey } = event, step = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code];
    if (!on || !step || ctrlKey || metaKey || altKey || hud.querySelector('dialog[open]')) return;
    event.stopPropagation();
    event.preventDefault();
    if (on === 'passport') book?.turn(step); else chart.step?.(step);
  }
  addEventListener('keydown', keydown, true);

  // ---- a new stamp comes down in the drive as well: when the car stands at the ring, or right after 52 laps
  let waits = null;
  const ends = [
    passport.on(({ id, kind }) => { if (kind === 'place') waits = id; }),
    holder.on(() => { bring().then(() => import('./stamps.js')).then(({ medalMark }) => mark.press(medalMark, 'Fifty-two laps. There is a new page in your passport.')).then(() => tell('press')).catch(() => { /* then only on paper */ }); }),
  ];
  function press(id) {
    waits = null;
    bring().then(() => import('../../data/stamps.json')).then(({ default: { stamps } }) => {
      mark.press({ id, turn: stamps[id].turn, ...stamps[id].mark }, `There is a new stamp in your passport: ${story.find(place => place.id === id).place}.`);
      tell('press');
    }).catch(() => { /* then only on paper */ });
  }

  return {
    get on() { return on; },
    lay,
    /** Call it with every picture. s: meters along the road. */
    where(s) {
      if (!waits) return;
      if (clock.ring(waits)?.time > SETTLED && !on) press(waits); else if (Math.abs(story.find(({ id }) => id === waits).s - s) > LEFT) waits = null;
    },
    /** Somebody drives, so both will be wanted soon. */
    prepare() { chart.prepare(); bring(); },
    stop() { removeEventListener('keydown', keydown, true); for (const end of ends) end(); },
  };
}
