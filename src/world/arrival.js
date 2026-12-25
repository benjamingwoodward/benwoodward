// Coming to a place. The car eases down like a driver who wants to look around, rolls on to the ring by itself and stands there, and meanwhile the camera
// leaves it for a view of the place, see vistas.js. Whoever presses a key or pulls again drives on at once. And whoever has never let go drives on by
// themselves, as soon as there was time to look. That happens once in every visit, from both sides.
//
// The card opens shortly before the ring and stays until there was time to read it, even if the car is gone by then. Who lets go behind the ring may read
// there too: the car comes to rest, and the card stays until it drives on.
import { story as chapters } from '../data/story.ts';
import { closes, opens, story } from './story.js';
import { VISTAS } from './vistas.js';

export const SILENT = ['start', 'top'];                // these have no card: the sign at the start and the ending page say it already. And nobody is held there, see showSummit in visit.js
const LONGEST = 17;                                    // seconds: more time than this no card gets
const GLANCE = 3;                                      // seconds that a card is left open in any case
const AGAIN = .5;                                      // seconds of gas after which somebody who had let go really drives on. A short correction is not enough
const INSIDE = 5;                                      // meters before the end of a place where a car stands at the latest whose driver has let go behind the ring
export const END = 455;                                // here the drive is over, in meters along the road, because from here the picture at the summit is at its best

const TAKES = 4.5, SPARE = 1, BRAKES = 2.4;            // meters before a ring where the car takes over, or as many as it needs to stand in time, and some more. It brakes this hard, in m/s2
const ROLLS = .5, LEAST = .5;                          // m/s and meters: slower than this it does not come to a ring, and closer than this it is there already
const EDGE = .5;                                       // meters beside the road that still count as on the ring
const STANDS = .05;                                    // m/s
const LOOKS = 1, FIRST = 2.2;                          // seconds that somebody gets to see of the view who has never let go: usually, and at the first visit
const INSISTS = 1;                                     // seconds: a press before the view is there was still meant for the road, unless it lasts so long
const SHORT = .6, PAUSE = 1, BREATH = .5;              // seconds: who presses only so long and again after less than this pause drives like that, and nobody has really let go for a breath. For the view it is the same as if they pressed all the time
const PRESSED = .2, LET_GO = .06;                      // from here on a pedal or the wheel counts as pressed, and from here on as let go

const count = words => words.join(' ').split(/\s+/).length;

/** Seconds it takes to look at the photos of a place and to read its card. */
export function readingTime(id) {
  const { title, text, numbers, photos } = chapters.find(chapter => chapter.id === id);
  return Math.min(2 + count([title, text, ...numbers.flatMap(({ value, label }) => [value, label])]) / 4 + Math.min(photos.length, 2), LONGEST);
}

const read = story.filter(({ id }) => !SILENT.includes(id)), views = read.filter(({ id }) => VISTAS[id]);         // the places with a card, and those with a view for which the car stops

/** Where the car comes to rest when somebody lets go: at every place with a card, and at the end of the road. */
const places = [...read.map(chapter => ({ from: opens(chapter) + INSIDE, to: closes(chapter) - INSIDE })), { from: opens(story.at(-1)), to: END }];

/** hud, tale: see ui/hud.js and story.js. */
export function makeArrival({ hud, tale }) {
  let island = null, card = null, open = 0, unread = 0;                                          // the place whose card is open, for how many seconds already, and in how many it can have been read
  let behind = false, rested = false, gas = 0;         // the car has left that place; nobody drove for a while since the card has come; for how long somebody did lately, up to AGAIN
  let at = null, seen = null;                          // the place where the car is held at the ring, and the one whose view has been shown in this visit
  let isNew = false, shown = false;                    // it is the first visit; the camera goes to the view or is there
  let insists = null, time = 0, from = 0, to = 0, taps = false;                                 // since when somebody presses before the view is there; when a pedal was pressed last and when it was let go; and whether that goes on and off
  const down = { gas: false, brake: false, steer: false }, still = { steer: 0, gas: 0, brake: 0, hop: false, horn: false };     // what the hands hold down, and what the car gets meanwhile

  // ---------------------------------------------------------------- the card

  function putAway() {
    if (!card) return;
    card = null;
    hud.card(null);
  }

  tale.on('enter', id => {
    isNew = false;
    if (SILENT.includes(id)) return;
    behind = false;
    if (id === card) return;                           // it has only turned round
    card = id;
    open = unread = 0;
    rested = false;
    hud.card(id);
  });
  tale.on('first', id => {
    isNew = true;
    if (id === card) unread = readingTime(id);
  });
  tale.on('leave', () => { behind = true; see(null); });
  hud.on('card', () => { card = null; driveOn(); });   // whoever has sent the card away has seen the place too

  // ---------------------------------------------------------------- the view

  /** The view of this place has been shown, so the car does not stop there again. */
  function see(id) {
    seen = id;
    if (island) island.drive.rings = views.filter(view => view.id !== seen).map(({ s }) => s);
  }

  /** The ring that the car is about to reach. It comes from both sides, also backward. */
  function reaches() {
    const place = views.find(({ id }) => id === tale.current?.id), { car, road, auto, at: { s, side } } = island;
    if (!place || Math.abs(side) > road.width(place.s) / 2 + EDGE) return null;
    const along = car.speed * Math.cos(car.yaw - road.at(s).yaw), left = (place.s - s) * Math.sign(along), fast = Math.abs(along);
    if (fast < ROLLS || left < LEAST || left > Math.max(fast * fast / 2 / BRAKES + SPARE, TAKES)) return null;
    return place.id !== seen || auto.active ? place : null;
  }

  /** The car is in good hands: it goes to the ring by itself and stands there. */
  function hold(place) {
    at = place;
    shown = false;
    insists = null;
    see(place.id);
    island.drive.stop = place.s;
  }

  /** Takes the camera to the view of the place. atOnce: a flight ends there. */
  function show(atOnce) {
    shown = true;
    island.chase.show(VISTAS[at.id], atOnce);
  }

  /** The car is free again, and the camera comes back behind it. */
  function driveOn(atOnce = false) {
    if (!at) return;
    at = null;
    island.auto.goOn();
    island.drive.stop = null;
    island.chase.show(null, atOnce);
  }

  /** Is this pressed now, and was it not a moment ago? */
  function pressed(what, by) {
    const was = down[what];
    down[what] = Math.abs(by) > (was ? LET_GO : PRESSED);
    return down[what] && !was;
  }

  const drives = () => down.gas || down.brake, looked = () => island.chase.there > (isNew ? FIRST : LOOKS);

  /** Finds out what the hands have just pressed: 'pedal', 'wheel' or null. */
  function listen(wishes) {
    const drove = drives(), fresh = Object.keys(down).filter(what => pressed(what, wishes[what]));
    if (drives() && !drove) { taps = time - to < (to - from < SHORT ? PAUSE : BREATH); from = time; }
    if (!drives() && drove) to = time;
    return fresh.length ? fresh.every(what => what === 'steer') ? 'wheel' : 'pedal' : null;
  }

  /**
   * Somebody has pressed something new, so they want to drive on. While the view is still on its way that only counts for the pedal that leads on, and if it lasts.
   * Whoever steers with a pedal down, or presses on and off, drives like that. For them it is the same as for those who have never let go, see look.
   */
  function press(what) {
    const { car, chase } = island;
    if (what === 'wheel' ? drives() : taps) return;
    if (chase.there) driveOn(); else if (what === 'pedal' && down[car.speed < 0 ? 'brake' : 'gas']) insists ??= time;
  }

  /** Moves the visit at the ring on by dt seconds. busy: nobody looks at the view right now. */
  function look(dt, busy) {
    const { auto, car, chase } = island, stands = Math.abs(car.speed) < STANDS;
    if (!shown && (!chase.calm || stands)) show(false);                                          // who prefers less motion sees the picture change once, when the car stands
    if (auto.active) { if (!busy && stands && shown && !auto.waits) driveOn(); return; }
    if (!drives()) insists = null;
    if (busy || !drives()) return;
    if (insists !== null && time - insists > INSISTS || looked()) driveOn();
  }

  return {
    putAway,
    /** Another island, because this is the first one or the graphics card was taken away. See island.js. */
    follow(next) { island = next; at = null; island.drive.places = places; see(seen); },
    /** The car has been put on the ring of this place, and a flight takes the camera there. */
    land(id) {
      const place = views.find(view => view.id === id);
      if (!place) return;
      hold(place);
      show(true);
    },
    /** The visitor is somewhere else now, for example in the air. The card goes, whether it has been read or not. */
    leave() {
      driveOn(true);
      putAway();
    },
    /**
     * What the car gets of what the hands want: everything, or as long as it is held at a ring only the horn and a hop. At the view a new press sets it free at once.
     * flies: the camera is still on its way there.
     */
    hands(wishes, flies) {
      const what = listen(wishes), { hop, horn } = wishes;
      if (at && what && !flies) press(what);
      return at ? Object.assign(still, { hop, horn }) : wishes;
    },
    driveOn,
    /** Somebody taps on the picture: at a view that means the same as the words "Drive on" on the card. Returns false if there is none. */
    tap() {
      if (!at || !island.chase.there) return false;
      putAway();
      driveOn();
      return true;
    },
    /** The car is held at a ring. */
    get holds() { return !!at; },
    /** And there was time to look at the view. */
    get looked() { return !!at && looked(); },
    /**
     * Call once per frame. busy: a photo is open, or something plays with the car. driver: who gives gas, forward or backward: 'auto', or what the visitor does it with, see input.kind.
     * Null while the car rolls or stands: then somebody may be reading, and the card stays. It goes when the car is driven on and has left the place, but not
     * before there was time to read it. Only for a thumb it goes earlier, because it lies just where a thumb wants to be.
     */
    update(dt, busy, driver) {
      time += dt;
      if (at) look(dt, busy); else { const place = reaches(); if (place) hold(place); }
      const pauses = busy || hud.busy && (!driver || driver === 'auto');                         // the time does not run while the visitor is doing something with the card
      gas = driver ? Math.min(gas + dt, AGAIN) : Math.max(gas - dt / 3, 0);
      rested ||= !gas;
      open += dt;
      if (!pauses) unread -= dt;
      if (gas < AGAIN) return;
      if (behind && unread <= 0 && !pauses || driver === 'touch' && rested && open > GLANCE) putAway();
    },
  };
}
