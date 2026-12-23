// Life in the places: what moves there, and what happens when the car comes near, honks, or bumps into something.
//
// A place module exports create(ctx) and returns any of these:
//   tick(dt, near)      in every frame while the car is around. near: 0 far away, 1 right there
//   enter(), leave()    the car has come to the place, or has left it
//   begin()             the visitor was in the air, and now flies down to the car, which stands around here
//   honk(distance)      the horn, heard from this many meters
//   bump(solid, speed)  the car has hit something that belongs to the place
//
// Life is decoration. If something goes wrong in one place, only this place stands still, and the visit goes on.
import * as T from 'three';
import * as animals from './animals.js';
import * as child from './child.js';
import * as church from './church.js';
import * as finish from './finish.js';
import * as forest from './forest.js';
import * as hack from './hack.js';
import * as isles from './isles.js';
import * as market from './market.js';
import * as pure from './pure.js';
import * as redo from './redo.js';
import * as river from './river.js';
import * as shed from './shed.js';
import * as shop from './shop.js';
import * as start from './start.js';
import * as top from './top.js';
import * as town from './town.js';
import * as valley from './valley.js';
import * as west from './west.js';

const MODULES = { animals, child, church, finish, forest, hack, isles, market, pure, redo, river, shed, shop, start, top, town, valley, west };
const AROUND = 52, THERE = 9;                          // meters between the car and the edge of a place. From further away it is one mesh that stands still, see afar.js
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
 *   car, road, solids   see drive.js, road.js and solids.js
 *   play(name, { at })  lets a sound be heard from a point
 *   add(object)         puts something new into the picture
 *   look, lamplight     for modules that make copies, see loose.js
 *   sees(point, r)      is a ball of this radius in the picture right now?
 *   calm                the visitor prefers less motion
 */
export function makeLife(stage, world) {
  const { car } = world, lives = [], point = new T.Vector3();
  const report = (place, error) => console.error(`Nothing moves in "${place.name}" from now on.`, error);

  function awaken(place) {
    const module = MODULES[place.name];
    if (!module) return;
    const words = {
      ...world, stage, place,
      /** The part with this name, or undefined if the model has none. */
      part: name => place.nodes[name] && makeMovable(place.nodes[name]),
      /** All parts whose names start like this, in order. */
      parts: start => Object.keys(place.nodes).filter(name => name.startsWith(start)).sort().map(name => makeMovable(place.nodes[name])),
      /** Where the model has marked a point, as a vector, or undefined. */
      spot: name => place.spots.find(({ id }) => id === name)?.p,
      /** Are the parts drawn one by one right now? From further away the whole place is one mesh, and nothing in it moves. */
      apart: () => place.view?.near ?? true,
    };
    try { lives.push({ place, life: module.create(words), there: false, distance: Infinity }); } catch (error) { report(place, error); }
  }

  /** Lets one place do something, with up to two things to know. A place that fails is never asked again. */
  function ask(one, what, first, second) {
    try { one.life[what]?.(first, second); } catch (error) { one.life = {}; report(one.place, error); }
  }

  /** Meters between the car and the edge of a place. Animals stand in many places, so their module looks for itself. */
  const distanceTo = place => (place.alone ? 0 : place.box.distanceToPoint(point.copy(car)));
  for (const place of stage.places) awaken(place);
  stage.on('place', ({ place, fine }) => { if (!fine) awaken(place); });

  return {
    /** Call once per frame. */
    tick(dt) {
      if (dt < SHORTEST) return;
      for (const one of lives) {
        one.distance = distanceTo(one.place);
        const there = one.distance < THERE;
        if (there !== one.there) { one.there = there; ask(one, there ? 'enter' : 'leave'); }
        if (one.distance < AROUND) ask(one, 'tick', dt, 1 - one.distance / AROUND);
      }
    },
    begin() { for (const one of lives) if (distanceTo(one.place) < AROUND) ask(one, 'begin'); },
    honk() { for (const one of lives) if (one.distance < AROUND) ask(one, 'honk', one.distance); },
    bump(solid, speed) { for (const one of lives) if (one.place.name === solid.place) ask(one, 'bump', solid, speed); },
  };
}
