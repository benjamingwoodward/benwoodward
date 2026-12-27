// When a place off the road is found. Whoever stands still there for a moment has found it. Driving past is not finding, and nothing ever tells anybody that there is something to be found, or how much
// is left. What a place then does is in its own module, see places/: it opens, and stays like that for the rest of the visit, also when the page is loaded again.
import { finds } from '../data/finds.ts';
import { makeMemory } from './memory.js';

const SLOW = 1.2, MOMENT = .5;                         // m/s: slower than that somebody stands, and for so many seconds they have to
const LEVEL = 2.6;                                     // meters: who drives below a place, or flies over it, is not there
const KNOWN = .3, QUIET = .6;                          // so much of its call is left where somebody has been before, and so much of it there is for everybody else at first
const PRESSES = .9;                                    // seconds after that the stamp comes. First the place does something
const memory = makeMemory('island-open');              // which places stand open, until the tab is closed

/** passport: see passport.js. say: see places/index.js. clock: see clock.js. winter: the road meter where the winter ends. Returns what the places get to know, and what the island calls. */
export function makeFinds({ car, passport, say, clock, winter = Infinity }) {
  const known = memory.recall(), open = new Set(finds.map(({ id }) => id).filter(id => Array.isArray(known) && known.includes(id))), runs = { found: [], stamp: [] }, soon = [];
  let here = null, stood = 0;
  const tell = (what, ...how) => { for (const run of runs[what]) run(...how); };
  const isAt = ({ at: [x, y, z], reach }) => Math.hypot(car.x - x, car.z - z) < reach && Math.abs(car.y - y) < LEVEL;

  return {
    /** Was somebody there in this visit? Then the place stands open. */
    open: id => open.has(id),
    /** Was somebody there at any time? Then nobody has to be called there any more. */
    knows: id => open.has(id) || passport.has(id),
    /** How much of its call a place gives, 0 to 1, see calls.js. Who has come through the whole winter without turning off anywhere is called with all there is. */
    calls: id => (open.has(id) || passport.has(id) ? KNOWN : !open.size && clock?.s > winter ? 1 : QUIET),
    /** Has nobody been anywhere in this visit? */
    get none() { return !open.size; },
    /** The place where the car is right now, or null. */
    get here() { return here; },
    /** 'found': run(find) at once, in every visit. 'stamp': run(find) a little later, when it is new in the passport. */
    on(what, run) { runs[what].push(run); },
    /** Call once per frame. */
    update(dt) {
      const now = car.carried || car.held ? null : finds.find(isAt) ?? null;
      stood = now && now === here && (now.rolls || Math.abs(car.speed) < SLOW) ? stood + dt : 0;
      here = now;
      if (now && stood > MOMENT && !open.has(now.id)) {
        const { id, words, says } = now;
        open.add(id);
        memory.remember([...open]);
        tell('found', now);
        if (passport.stamp(id)) soon.push({ seconds: PRESSES, run: () => tell('stamp', now) });
        if (words && says) soon.push({ seconds: says, run: () => here === now && say(words, { aside: true }) });          // whoever has left again would not know what it means
      }
      for (const one of soon) if ((one.seconds -= dt) <= 0) one.run();
      if (soon.length) soon.splice(0, Infinity, ...soon.filter(({ seconds }) => seconds > 0));
    },
  };
}
