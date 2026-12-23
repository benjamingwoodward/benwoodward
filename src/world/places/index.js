// Life in the places: what moves there, and what happens when the car comes near, honks, or bumps into something.
//
// A place module exports create(ctx) and returns any of these:
//   tick(dt, near)      in every frame while the car is around. near: 0 far away, 1 right there
//   enter(), leave()    the car has come to the place, or has left it
//   honk(distance)      the horn, heard from this many meters
//   bump(solid, speed)  the car has hit something that belongs to the place
import * as T from 'three';
import * as church from './church.js';
import * as finish from './finish.js';
import * as isles from './isles.js';
import * as market from './market.js';

const MODULES = { church, finish, isles, market };
const AROUND = 70, THERE = 9;                          // meters between the car and the edge of a place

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

/** car: see drive.js. play(name, { at }): lets a sound be heard from a point. add(object): puts something new into the picture. */
export function makeLife(stage, { car, play, add }) {
  const lives = [], point = new T.Vector3();
  const awaken = place => {
    const module = MODULES[place.name];
    if (!module) return;
    const life = module.create({
      place, stage, car, play, add,
      /** The part with this name, or undefined if the model has none. */
      part: name => place.nodes[name] && makeMovable(place.nodes[name]),
      /** All parts whose names start like this, in order. */
      parts: start => Object.keys(place.nodes).filter(name => name.startsWith(start)).sort().map(name => makeMovable(place.nodes[name])),
      /** Where the model has marked a point, as a vector, or undefined. */
      spot: name => place.spots.find(({ id }) => id === name)?.p,
    });
    lives.push({ place, life, there: false, distance: Infinity });
  };
  for (const place of stage.places) awaken(place);
  stage.on('place', ({ place, fine }) => { if (!fine) awaken(place); });

  return {
    /** Call once per frame. */
    tick(dt) {
      point.copy(car);
      for (const one of lives) {
        const { life, place } = one;
        one.distance = place.box.distanceToPoint(point);
        const there = one.distance < THERE;
        if (there !== one.there) { one.there = there; if (there) life.enter?.(); else life.leave?.(); }
        if (one.distance < AROUND) life.tick?.(dt, 1 - one.distance / AROUND);
      }
    },
    honk() { for (const { life, distance } of lives) if (distance < AROUND) life.honk?.(distance); },
    bump(solid, speed) { lives.find(({ place }) => place.name === solid.place)?.life.bump?.(solid, speed); },
  };
}
