// The first time at a place. The car eases down like a driver who wants to look around, and picks up again by itself. The card stays until there was
// time to read it, even if the car is gone by then. From the second time on, and for those who come from the other side, the road is a race track.
import { story as chapters } from '../data/story.ts';
import { AFTER, BEFORE, story } from './story.js';

export const SILENT = ['start', 'top'];                // these have no card: the sign at the start and the ending page say it already
const STROLL = 4;                                      // m/s, where there is something new to see
const PART = .4;                                       // for this part of the time that a card needs, the car takes it easy. The rest is read on the way
const CLOSE = 14;                                      // meters: if the next place is no further away than this, it does not pay to speed up before it
const LONGEST = 17;                                    // seconds: more time than this no card gets
const GLANCE = 3;                                      // seconds that a card is left open in any case

const count = words => words.join(' ').split(/\s+/).length;

/** Seconds it takes to look at the photos of a place and to read its card. */
export function readingTime(id) {
  const { title, text, numbers, photos } = chapters.find(chapter => chapter.id === id);
  return Math.min(2 + count([title, text, ...numbers.flatMap(({ value, label }) => [value, label])]) / 4 + Math.min(photos.length, 2), LONGEST);
}

/** Where the car takes it easy for each place, in meters along the road: from where its card opens, and the more there is to read, the longer. */
const sights = story.filter(({ id }) => !SILENT.includes(id)).map(({ id, s }, i, places) => {
  const from = Math.max(s - BEFORE, i ? places[i - 1].s + AFTER : 0);
  return { id, from, to: from + STROLL * PART * readingTime(id), speed: STROLL };
});
sights.forEach((sight, i) => { const next = sights[i + 1]; if (next?.from - sight.to < CLOSE) sight.to = next.from; });

/** hud, tale: see ui/hud.js and story.js. */
export function makeArrival({ hud, tale }) {
  let drive = null, here = null;                       // the car, and the last place that the visitor has seen for the first time
  let open = 0, unread = 0, behind = false;            // seconds since the card has opened, seconds until it can have been read, and whether the car has left it behind

  const lookOut = () => { if (drive) drive.sights = sights.filter(({ id }) => id === here || !tale.reached.has(id)); };

  /** The visitor has seen enough of this place, so nothing holds the car back any more. */
  function done() {
    here = null;
    unread = 0;
    behind = false;
    lookOut();
  }

  tale.on('enter', id => {
    if (SILENT.includes(id)) return;
    done();
    open = 0;
    hud.card(id);
  });
  tale.on('first', id => {
    if (SILENT.includes(id)) return;
    here = id;
    unread = readingTime(id);
    lookOut();
  });
  tale.on('leave', () => {
    behind = unread > 0;
    if (!behind) hud.card(null);
  });
  hud.on('card', done);

  return {
    /** Another car, because a new island is there. drive: from makeDrive. */
    follow(next) { drive = next; lookOut(); },
    /** The card goes, whether it has been read or not. */
    putAway() { done(); hud.card(null); },
    /** The visitor puts the thumb down again to drive on. The card lies just where a thumb wants to be, so now it goes, unless it has only just come. */
    driveOn() { if (open > GLANCE) this.putAway(); },
    /** Call once per frame. busy: a photo is open. */
    update(dt, busy) {
      if (busy || hud.busy) return;                    // the time does not run while the visitor is doing something with the card
      open += dt;
      unread -= dt;
      if (!here || unread > 0) return;
      if (behind) hud.card(null);
      done();
    },
  };
}
