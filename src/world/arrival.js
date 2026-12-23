// Coming to a place. The first time the car eases down like a driver who wants to look around, and picks up again by itself, and the card stays until
// there was time to read it, even if the car is gone by then. From the second time on the road is a race track. But who lets go to read may always do
// that: the car comes to rest, and the card stays until it drives on.
import { story as chapters } from '../data/story.ts';
import { AFTER, BEFORE, story } from './story.js';

export const SILENT = ['start', 'top'];                // these have no card: the sign at the start and the ending page say it already
const STROLL = 4;                                      // m/s, where there is something new to see
const PART = .4;                                       // for this part of the time that a card needs, the car takes it easy. The rest is read on the way
const CLOSE = 14;                                      // meters: if the next place is no further away than this, it does not pay to speed up before it
const LONGEST = 17;                                    // seconds: more time than this no card gets
const GLANCE = 3;                                      // seconds that a card is left open in any case
const AGAIN = .5;                                      // seconds of gas after which somebody who had let go really drives on. A short correction is not enough
const INSIDE = 5;                                      // meters before the end of a place where a car stands at the latest whose driver has let go at the ring
export const END = 455;                                // here the drive is over, in meters along the road, because from here the picture at the summit is at its best

const count = words => words.join(' ').split(/\s+/).length;

/** Seconds it takes to look at the photos of a place and to read its card. */
export function readingTime(id) {
  const { title, text, numbers, photos } = chapters.find(chapter => chapter.id === id);
  return Math.min(2 + count([title, text, ...numbers.flatMap(({ value, label }) => [value, label])]) / 4 + Math.min(photos.length, 2), LONGEST);
}

const read = story.filter(({ id }) => !SILENT.includes(id));                                      // the places with a card

/** Where the car comes to rest when somebody lets go: at every place with a card, and at the end of the road. */
const places = [...read.map(({ s }) => ({ from: s - BEFORE + INSIDE, to: s + AFTER - INSIDE })), { from: story.at(-1).s - BEFORE, to: END }];

/** Where the car takes it easy for each place, in meters along the road: from where its card opens, and the more there is to read, the longer. */
const sights = read.map(({ id, s }, i) => {
  const from = Math.max(s - BEFORE, i ? read[i - 1].s + AFTER : 0);
  return { id, from, to: from + STROLL * PART * readingTime(id), speed: STROLL };
});
sights.forEach((sight, i) => { const next = sights[i + 1]; if (next?.from - sight.to < CLOSE) sight.to = next.from; });

/** hud, tale: see ui/hud.js and story.js. */
export function makeArrival({ hud, tale }) {
  let drive = null, here = null;                       // the car, and the last place that the visitor has seen for the first time and has not finished reading about
  let card = null, open = 0, unread = 0;               // the place whose card is open, for how many seconds already, and in how many it can have been read
  let behind = false, rested = false, gas = 0;         // the car has left that place; nobody drove for a while since the card has come; for how long somebody did lately, up to AGAIN

  const lookOut = () => { if (drive) drive.sights = sights.filter(({ id }) => id === here || !tale.reached.has(id)); };

  /** The card is gone or has been read, so nothing holds the car back any more. */
  function done() {
    here = null;
    lookOut();
  }

  function putAway() {
    if (!card) return;
    card = null;
    done();
    hud.card(null);
  }

  tale.on('enter', id => {
    if (SILENT.includes(id)) return;
    behind = false;
    if (id === card) return;                           // it has only turned round
    card = id;
    open = unread = 0;
    rested = false;
    done();
    hud.card(id);
  });
  tale.on('first', id => {
    if (id !== card) return;
    here = id;
    unread = readingTime(id);
    lookOut();
  });
  tale.on('leave', () => { behind = true; });
  hud.on('card', () => { card = null; done(); });

  return {
    /** The card goes, whether it has been read or not. */
    putAway,
    /** Another car, because a new island is there. drive: from makeDrive. */
    follow(next) { drive = next; drive.places = places; lookOut(); },
    /**
     * Call once per frame. busy: a photo is open. driver: who gives gas, forward or backward: 'auto', or what the visitor does it with, see input.kind.
     * Null while the car rolls or stands: then somebody may be reading, and the card stays. It goes when the car is driven on and has left the place, but not
     * before there was time to read it. Only for a thumb it goes earlier, because it lies just where a thumb wants to be.
     */
    update(dt, busy, driver) {
      const pauses = busy || hud.busy && (!driver || driver === 'auto');                         // the time does not run while the visitor is doing something with the card
      gas = driver ? Math.min(gas + dt, AGAIN) : Math.max(gas - dt / 3, 0);
      rested ||= !gas;
      open += dt;
      if (!pauses) unread -= dt;
      if (here && unread <= 0) done();
      if (gas < AGAIN) return;
      if (behind && unread <= 0 && !pauses || driver === 'touch' && rested && open > GLANCE) putAway();
    },
  };
}
