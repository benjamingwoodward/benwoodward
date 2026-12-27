// Life in the places: what moves there, and what happens when the car comes near, honks, or bumps into something.
//
// A place module exports create(ctx) and returns any of these:
//   tick(dt, near)      in every frame while the car is around. near: 0 far away, 1 right there
//   enter(), leave()    the car has come to the place, or has left it
//   begin()             the visitor was in the air, and now flies down to the car, which stands around here
//   honk(distance, answered)   the horn, heard from this many meters. Whoever answers it returns true, and then nobody else does. answered: somebody closer already has
//   bump(solid, speed)  the car has hit something that belongs to the place
//   touch               { 'arm claw': (name, at) => ... }: somebody touches a part whose name begins like one of these. name: which part, at: the point
//   things              [{ at, r, touch(at) }]: the same for what is no part of the model. A ball around the point `at`. With photo: 'drawing' instead of touch, this photo opens. stays: at a ring the car does not drive on then
//   onward()            somebody taps anywhere or presses Enter, because they want to go on. Returns true if that has meant something else here
//   stands              [{ at, r, after, view, paints, begins }]: who has been standing still so near to the point `at` (r: in meters) for so many seconds sees this view, like those of the chapters,
//                       see ../views.js. begins(): the camera is on its way there
//
// Life is decoration. If something goes wrong in one place, only this place stands still, and the visit goes on.
import * as T from 'three';
import { viewOf } from '../views.js';
import * as animals from './animals.js';
import * as arctic from './arctic.js';
import * as cities from './cities.js';
import * as campfire from './campfire.js';
import * as city from './city.js';
import * as crossroads from './crossroads.js';
import * as frame from './frame.js';
import * as hackathon from './hackathon.js';
import * as maproom from './maproom.js';
import * as market from './market.js';
import * as mountains from './mountains.js';
import * as newyork from './newyork.js';
import * as observatory from './observatory.js';
import * as snowtown from './snowtown.js';
import * as texas from './texas.js';
import * as workshop from './workshop.js';

const MODULES = { animals, ch_frame: frame, ch_london: cities, ch_shanghai: cities, ch_vancouver: cities, ch_harbor: maproom, ch_workshop: workshop, ch_market: market, ch_arctic: arctic, ch_snowtown: snowtown, ch_mountains: mountains, ch_newyork: newyork, ch_crossroads: crossroads, ch_desert: texas, ch_hackathon: hackathon, ch_city: city, ch_observatory: observatory, ch_campfire: campfire };                           // what moves in the designers' places is in the models themselves, see ../acts.js
const AROUND = 52, CLOSE = 26, THERE = 9;              // meters between the car and the edge of a place. From further away it is one mesh that stands still, see afar.js. CLOSE: a touch gets an answer
const SHORTEST = 1e-4;                                 // seconds. A new window size draws the same moment again: no time has passed, so nobody can work out a speed

/** The axes of a model as in Blender (x to the right, y into the depth, z up), seen from here. */
const AXES = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 0, -1), z: new T.Vector3(0, 1, 0) };

/** A part of a model that can be moved. All angles and distances count from where it rests. */
function makeMovable(object) {
  const place = object.position.clone(), turned = object.quaternion.clone(), step = new T.Quaternion();
  object.matrixAutoUpdate = true;
  return {
    object,
    /** Turns it around its own axis: 'x', 'y' or 'z', in radians. */
    turn(axis, angle) { object.quaternion.copy(turned).multiply(step.setFromAxisAngle(AXES[axis], angle)); },
    /** Moves it by meters: x east, y up, z south. */
    move(x, y, z) { object.position.set(place.x + x, place.y + y, place.z + z); },
  };
}

/**
 * world: what every module gets, besides the words for its own place below.
 *   car, drive, road, solids   see drive.js, road.js and solids.js
 *   chase               the camera behind the car, see ../chase.js
 *   play(name, { at })  lets a sound be heard from a point
 *   sound               { hush, still, shelter, lower }: what the music, the machines, the wind and the horn do here, see ../sound.js
 *   finds               { open(id), knows(id) }: which places off the road stand open in this visit, and which ones somebody has found at any time, see ../finds.js. What a module does when its place
 *                       is found is its `found(id)`
 *   parcel              what rides in the trunk, see ../parcel.js
 *   hands               (it changes) { steer, gas, brake }: what the visitor wants the car to do right now, also while something else holds it
 *   note(id)            something has happened to the visitor that belongs into the passport, see data/notes.ts
 *   copies              small models of packs that nobody has met yet, see ../toys/copies.js
 *   add(object)         puts something new into the picture
 *   look, lamplight     for modules that make copies, see loose.js
 *   sees(point, r)      is a ball of this radius in the picture right now?
 *   calm                the visitor prefers less motion
 *   acts                what moves by itself, see ../acts.js
 *   clock               see ../clock.js
 *   say(text, how)      puts a sentence into the picture, see ../ui/beats.js. For what somebody does here by themselves: the story itself is in chapters.ts
 *   talk                { ask(text, answers, choose, { gone, begins }), close, open }: somebody asks something, and the visitor can answer, see ../ui/replies.js. Null in tests
 *   hour(s)             the light of road meter s shines on the island, until hour(null)
 *   cue(when, s, run)   calls run() when something has begun so many seconds ago, see clock.js
 */
export function makeLife(stage, world) {
  const { car } = world, lives = [], point = new T.Vector3();
  const report = (place, error) => console.error(`Nothing moves in "${place.name}" from now on.`, error);

  let lender = null;                                   // the place that has asked for the light of another hour. Only that one gives it back, or it does by itself when the car is far away
  const lends = place => s => { if (s === null && lender !== place) return; lender = s === null ? null : place; world.hour(s); };

  const known = {};
  function awaken(place) {
    const module = MODULES[place.name];
    if (!module) return;
    const words = known[place.name] = {
      ...world, stage, place, hour: lends(place),
      /** The part with this name, or undefined if the model has none. */
      part: name => place.nodes[name] && makeMovable(place.nodes[name]),
      /** All parts whose names start like this, in order. */
      parts: start => Object.keys(place.nodes).filter(name => name.startsWith(start)).sort().map(name => makeMovable(place.nodes[name])),
      /** For a part that its model moves already, or that has the act 'free': { at, turn } on top of that, see hand in ../acts.js. */
      hand: name => world.acts.hand(place, name),
      /** Where the model has marked a point, as a vector, or undefined. */
      spot: name => place.spots.find(({ id }) => id === name)?.p,
      /** Are the parts drawn one by one right now? From further away the whole place is one mesh, and nothing in it moves. */
      apart: () => place.view?.near ?? true,
    };
    try {
      const life = words.life = module.create(words);
      for (const one of life.stands ?? []) if (!one.view.fit) one.view = viewOf(one.view, world);                       // the same objects, so a place can still change when one of them begins
      lives.push({ place, life, there: false, distance: Infinity });
    } catch (error) { report(place, error); }
    place.stirred = true;
  }

  /** Lets one place do something, with up to two things to know. A place that fails is never asked again. stirred: its parts may be somewhere else now, see stage.js. */
  function ask(one, what, first, second) {
    one.place.stirred = true;
    try { return one.life[what]?.(first, second); } catch (error) { one.life = {}; report(one.place, error); }
  }

  /** Meters between the car and the edge of a place. Animals stand in many places, so their module looks for itself. */
  const distanceTo = place => (place.alone ? 0 : place.box.distanceToPoint(point.copy(car)));
  for (const place of stage.places) awaken(place);
  stage.on('place', ({ place, fine }) => { if (!fine) awaken(place); });

  let guest = null;                                    // the point [x, z] that the film of the first flight looks at. The places around it are awake too
  const toGuest = place => (guest && !place.alone ? place.box.distanceToPoint(point.set(guest[0], place.box.min.y, guest[1])) : Infinity);

  return {
    set guest(at) { guest = at; },
    /** For toys: what the module of a place has got, and `life`, what it has given. Undefined as long as the place is not there. */
    of: name => known[name],
    /** Call once per frame. */
    tick(dt) {
      if (dt < SHORTEST) return;
      for (const one of lives) {
        one.distance = distanceTo(one.place);
        const there = one.distance < THERE;
        if (there !== one.there) { one.there = there; ask(one, there ? 'enter' : 'leave'); }
        const near = Math.min(one.distance, toGuest(one.place));
        if (near < AROUND) ask(one, 'tick', dt, 1 - near / AROUND); else if (one.place === lender) lends(lender)(null);
      }
    },
    /** What somebody sees who has been standing here for so many seconds without doing anything: one of the `stands` of a place, or null. */
    stands(seconds) {
      const near = lives.filter(({ life, distance }) => life.stands && distance < CLOSE).flatMap(({ life }) => life.stands);
      return near.find(({ at, r, after }) => seconds > after && Math.hypot(car.x - at.x, car.z - at.z) < r) ?? null;
    },
    /** Something at a place has the car, and shows it from aside: no view of a place begins now. */
    get busy() { return lives.some(({ life }) => life.busy); },
    /** Somebody has found a place off the road, see ../finds.js: its module opens it. */
    found(id) { for (const one of lives) if (one.life.found) ask(one, 'found', id); },
    begin() { for (const one of lives) if (distanceTo(one.place) < AROUND) ask(one, 'begin'); },
    honk() {
      let answered = false;
      for (const one of [...lives].sort((a, b) => a.distance - b.distance)) if (one.distance < AROUND) answered = ask(one, 'honk', one.distance, answered) || answered;
    },
    /** Somebody wants to go on. Has a place taken that as an answer? */
    onward: () => lives.some(one => one.distance < CLOSE && ask(one, 'onward') === true),
    bump(solid, speed) { for (const one of lives) if (one.place.name === solid.place) ask(one, 'bump', solid, speed); },
    /** What can answer a touch right now, see ../touch.js: { place, node, touch(at) } for a part of a place, { at, r, touch(at) } for a ball. From further away everything is at rest. */
    touchable: () => lives.filter(({ place, distance }) => distance < CLOSE && (place.view?.near ?? true)).flatMap(one => {
      const { place, life: { touch = {}, things = [] } } = one, begins = Object.entries(touch).flatMap(([names, answer]) => names.split(' ').map(name => [name, answer]));
      const safely = answer => at => { try { answer(at); } catch (error) { one.life = {}; report(place, error); } };
      return [...things.map(({ at, r, photo, touch, stays, label }) => ({ at, r, photo, stays, label, touch: touch && safely(touch) })), ...Object.keys(place.nodes).flatMap(node => {
        const answer = begins.find(([name]) => node.startsWith(name))?.[1];
        return answer ? { place, node, touch: safely(at => answer(node, at)) } : [];
      })];
    }),
  };
}
