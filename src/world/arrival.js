// Coming to a ring with the hands on the wheel. The car eases down like a driver who wants to look around, rolls on to the ring by itself and stands there, and meanwhile the
// camera leaves it for a view of the place, see `view` in ../data/chapters.ts. Whoever presses a key or pulls again drives on at once. And whoever has never let go drives on by
// themselves, as soon as there was time to look. That happens once in every visit, from both sides. When the car drives by itself, auto.js does all of this.
import { AFTER, BEFORE, story } from './story.js';

const INSIDE = 5;                                      // meters before the end of a place where a car stands at the latest whose driver has let go behind the ring
const TAKES = 4.5, SPARE = 1, BRAKES = 2.4;            // meters before a ring where the car takes over, or as many as it needs to stand in time, and some more. It brakes this hard, in m/s2
const ROLLS = .5, LEAST = .5;                          // m/s and meters: slower than this it does not come to a ring, and closer than this it is there already
const EDGE = .5;                                       // meters beside the road that still count as on the ring
const STANDS = .05;                                    // m/s
const LOOKS = 1, FIRST = 2.2;                          // seconds that somebody gets to see of the view who has never let go: usually, and at the first visit, if the place does not ask for more
const INSISTS = 1;                                     // seconds: a press before the view is there was still meant for the road, unless it lasts so long
const SHORT = .6, PAUSE = 1, BREATH = .5;              // seconds: who presses only so long and again after less than this pause drives like that, and nobody has really let go for a breath. For the view it is the same as if they pressed all the time
const GLIMPSE = 1.6;                                   // seconds that everybody gets to see of the last view
const PRESSED = .2, LET_GO = .06;                      // from here on a pedal or the wheel counts as pressed, and from here on as let go

/** Where the car comes to rest when somebody lets go: at every place. */
const places = story.map(({ s }) => ({ from: s - BEFORE + INSIDE, to: s + AFTER - INSIDE }));

const summit = story.at(-1);

/** tale: see story.js. */
export function makeArrival({ tale }) {
  let island = null, enough = false;                   // enough: at the end of the road somebody has seen enough
  let at = null, seen = null;                          // the place where the car is held at the ring, and the one whose view has been shown last
  let isNew = false, shown = false;                    // it is the first visit; the camera goes to the view or is there
  let insists = null, time = 0, from = 0, to = 0, taps = false;                                 // since when somebody presses before the view is there; when a pedal was pressed last and when it was let go; and whether that goes on and off
  const down = { gas: false, brake: false, steer: false }, still = { steer: 0, gas: 0, brake: 0, hop: false, horn: false };     // what the hands hold down, and what the car gets meanwhile

  tale.on('enter', () => { isNew = false; });
  tale.on('first', () => { isNew = true; });
  tale.on('leave', () => see(null));

  /** The view of this place has been shown, so the car does not stop there again. */
  function see(id) {
    seen = id;
    if (island) island.drive.rings = story.filter(place => place.id !== seen).map(({ s }) => s);
  }

  /** The ring that the car is about to reach. It comes from both sides, also backward. */
  function reaches() {
    const place = tale.current, { car, road, at: { s, side, on } } = island;
    if (!place || !on || place.id === seen || Math.abs(side) > road.width(place.s) / 2 + EDGE) return null;
    const along = car.speed * Math.cos(car.yaw - road.at(s).yaw), left = (place.s - s) * Math.sign(along), fast = Math.abs(along);
    return fast < ROLLS || left < LEAST || left > Math.max(fast * fast / 2 / BRAKES + SPARE, TAKES) ? null : place;
  }

  /** The car is in good hands: it goes to the ring by itself and stands there. */
  function hold(place) {
    at = place;
    shown = enough = false;
    insists = null;
    see(place.id);
    island.drive.stop = place.s;
  }

  /** The car is free again, and the camera comes back behind it. */
  function driveOn() {
    if (!at) return;
    at = null;
    island.drive.stop = null;
    island.hold(null);
  }

  /** Is this pressed now, and was it not a moment ago? */
  function pressed(what, by) {
    const was = down[what];
    down[what] = Math.abs(by) > (was ? LET_GO : PRESSED);
    return down[what] && !was;
  }

  const drives = () => down.gas || down.brake, looked = () => island.chase.there > (isNew ? at.looks ?? FIRST : LOOKS);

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
    if (at.id === summit.id && !down.brake) { enough ||= chase.there > GLIMPSE; return; }                       // behind the last ring there is no road any more
    if (what === 'wheel' ? drives() : taps) return;
    if (chase.there) driveOn(); else if (what === 'pedal' && down[car.speed < 0 ? 'brake' : 'gas']) insists ??= time;
  }

  /** Moves the visit at the ring on. busy: nobody looks at the view right now. */
  function look(busy) {
    const { car, chase } = island;
    if (!shown && (!chase.calm || Math.abs(car.speed) < STANDS)) { shown = true; island.hold(at); }           // who prefers less motion sees the picture change once, when the car stands
    if (!drives()) insists = null;
    if (busy || !drives() || at.id === summit.id && !down.brake) return;
    if (insists !== null && time - insists > INSISTS || looked()) driveOn();
  }

  return {
    /** Another island, because this is the first one or the graphics card was taken away. See island.js. */
    follow(next) {
      island = next; at = null;
      island.drive.places = places;
      see(seen);
      island.auto.on('wait', ({ id }) => see(id));     // whoever takes the wheel there has seen the place already
      island.auto.on('end', () => hold(summit));       // the car has come to the end by itself. The view stays until everything has been said
    },
    /** The visitor is somewhere else now, for example in the air. */
    leave: driveOn,
    /** What the car gets of what the hands want: everything, or as long as it is held at a ring only the horn and a hop. At the view a new press sets it free at once. */
    hands(wishes) {
      const what = listen(wishes), { hop, horn } = wishes;
      if (at && what) press(what);
      return at ? Object.assign(still, { hop, horn }) : wishes;
    },
    driveOn,
    /** Somebody keeps a pedal down, so in a moment they drive on. */
    get hurries() { return drives(); },
    /** Somebody taps on the picture: at a view that means "go on". Returns false if there is none. */
    tap() {
      if (!at || !island.chase.there) return false;
      if (at.id === summit.id) enough = true; else driveOn();
      return true;
    },
    /** The car is held at a ring. */
    get holds() { return !!at; },
    /** Somebody at the end of the road wants to go on, although not everything has been said. */
    get enough() { return !!at && enough; },
    /** And there was time to look at the view. */
    get looked() { return !!at && looked(); },
    /** Call once per frame. busy: a photo is open, or something plays with the car. */
    update(dt, busy) {
      time += dt;
      if (island.auto.active) return;
      if (at) look(busy); else { const place = reaches(); if (place) hold(place); }
    },
  };
}
