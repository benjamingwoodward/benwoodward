// What somebody does on the island, for Ben's page about the visits: how they drive, and what they reach. It only listens, and changes nothing.
// The beacon in components/VisitCounter.astro asks for it with world.trip() and sends all of it again each time, so nothing here has to wait or to try twice.
// What the facts mean is in lib/trip.ts.
import { toText } from '../lib/way.ts';

const STEP = 3;                                        // meters from one point of the way to the next. Twice as many each time when there are too many of them
const MOST = 1199;                                     // points. One more is where the car is now. An odd number, so that the last one stays when every second one goes
const STOP = 4, CRAWL = .05;                           // seconds: where the car stands longer than this, there is a point as well. m/s: slower than this it stands
const ASTIR = .3;                                      // meters: closer than this to the last point it is still the same place
const BESIDE = 13;                                     // meters from the road. Farther away nobody is anywhere along it
const AGAIN = 1000;                                    // milliseconds without a bump until the next one counts. Who scrapes along a wall has hit it once
const FASTEST = 240;                                   // pictures per second

/**
 * section: <section id="world">. input, sound, tale, visit: as in main.js.
 * watch(passed, island): call once per picture. passed: seconds since the last one.
 */
export function makeTrip(section, { input, sound, tale, visit }) {
  const facts = {}, stays = {}, finds = new Set(), rates = new Uint32Array(FASTEST + 1);               // stays: the seconds at every place. finds: see toys/words.js. rates: how many pictures came at each pace
  const way = new Float32Array(3 * MOST);              // x, z and when the car came there
  let points = 0, step = STEP, x = 0, z = 0;           // how many there are, and where the car was at the last one
  let clock = 0, still = 0;                            // seconds in which the island could be seen, and since the car has come to rest
  let car = null, cuts = 0, moved = false;             // moved: somebody has put it elsewhere, which is not driving
  let place = null, bumped = -Infinity, broken = false;
  const found = new Set();                             // the places off the road, see data/finds.ts
  let beside = null;                                   // who tells about them

  const add = (fact, much = 1) => { facts[fact] = (facts[fact] ?? 0) + much; };

  tale.on('enter', id => { place = id; stays[id] ??= 0; });
  tale.on('leave', () => { place = null; });
  input.on('horn', () => { if (visit.state === 'drive') add('horns'); });

  /** Another island, after the graphics card was gone, has another car. */
  function follow(drive) {
    ({ car } = drive);
    ({ cuts } = car);
    drive.on('hop', () => add('hops'));
    drive.on('splash', () => add('splashes'));
    drive.on('hit', () => {
      const now = performance.now();
      if (now - bumped > AGAIN) add('hits');
      bumped = now;
    });
  }

  /** The same with whoever tells what is found off the road. */
  function listen({ finds }) {
    if (!finds || finds === beside) return;
    beside = finds;
    beside.on('found', ({ id }) => found.add(id));
  }

  /** Every second point goes, and from now on they come half as often. */
  function thin() {
    points = (points + 1) / 2;
    for (let i = 0; i < points; i++) way.copyWithin(3 * i, 6 * i, 6 * i + 3);
    step *= 2;
  }

  function mark(itself) {
    if (car.carried || car.cuts !== cuts) { ({ cuts } = car); moved = true; still = 0; }
    const far = points ? Math.hypot(car.x - x, car.z - z) : Infinity;
    if (car.carried || far < (moved || still > STOP ? ASTIR : step)) return;
    if (points && !moved) add(itself ? 'self' : 'driven', far);
    ({ x, z } = car);
    moved = false;
    if (points === MOST) thin();
    way.set([x, z, points ? clock - still : clock], 3 * points++);
  }

  function look(passed, { at, auto, drive, quality, toys }) {
    const { state } = visit, now = performance.now();
    if (drive.car !== car) follow(drive);
    if (place) stays[place] += passed;
    clock += passed;
    if (state !== 'loading') facts.ready ??= now;
    if (state === 'fly') facts.press ??= now;
    if (visit.ended) facts.end ??= now;
    facts.level = quality.level;
    for (const id of toys?.finds ?? []) finds.add(id);
    if (state !== 'drive') return;
    facts.sound ||= sound.playing;
    facts.s = at.s;
    if (at.distance < BESIDE) facts.far = Math.max(facts.far ?? 0, at.s);
    if (visit.drives) rates[Math.min(Math.round(1 / passed), FASTEST)]++;
    still = Math.abs(car.speed) < CRAWL ? still + passed : 0;
    mark(auto.active);
  }

  /** Half of the pictures came faster than this, and half slower. */
  function median() {
    let left = rates.reduce((sum, count) => sum + count, 0) / 2, rate = -1;
    while (left > 0) left -= rates[++rate];
    return rate < 0 ? undefined : rate;
  }

  /** The last point is always where the car is now. The clock is rounded and not the steps, otherwise what they lose would add up. */
  function written() {
    let text = '', last = Math.round(way[2] * 10);
    const put = (x, z, time) => { const now = Math.round(time * 10); text += toText(x, z, (now - last) / 10); last = now; };
    for (let i = 0; i < 3 * points; i += 3) put(way[i], way[i + 1], way[i + 2]);
    if (points) put(car.x, car.z, clock);
    return text || undefined;
  }

  section.trip = () => ({ ...facts, fps: median(), reached: Object.entries(stays), found: [...found], finds: [...finds], way: written() });

  return {
    watch(passed, island) {
      if (broken) return;
      try { listen(island); look(passed, island); } catch (error) {    // the drive goes on whatever happens in here
        broken = true;
        globalThis.reportError?.(error);
      }
    },
  };
}
