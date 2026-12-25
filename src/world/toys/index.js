// The island plays back. A toy is something that does something with whoever drives around here: it picks the car up, throws it, turns the island to night.
//
// All of this is loaded after the camera has landed behind the car for the first time, because nobody needs it earlier. A toy module exports create(world) and
// returns any of these:
//   at, r                    where it is: a point with x and z, and how many meters around it the toy is awake. Without them it is awake everywhere
//   tick(dt, distance)       in every frame while it is awake, or as long as it is on (see world.begin). distance: meters between the car and `at`
//   enter(), leave()         the car comes near, or is far away again
//   honk(distance, rhythm)   the horn. rhythm: the name of the rhythm that this press has completed, see horn.js
//   hop(distance)            the car hops
//   bump(solid, speed)       the car has hit something solid
//   typed(word)              somebody has typed one of its words, see `words`
//   words                    [word, ...], in small letters. Only with letters that do nothing else while somebody drives: b c f g i j k l o p q t u v x y z
//   things                   [{ at, r, touch(at), stays, first, name }]: balls that answer when somebody touches or clicks them. at: a point { x, y, z }. At the view of a
//                            place every tap lets the car drive on, but not one on a thing that says stays: true. This tap may also begin something there, see world.begin.
//                            first: true: this one answers for the view, so chalk circles it there, see hints.js. false: never any chalk around it, because it rides on the car.
//                            name: if there are several that each deserve a circle
//   beyond                   true: it waits behind the end of the road, so after the ending the car is not turned round
//   rest()                   the visitor goes somewhere else, or the drive is over: everything is as it was, at once
//
// What there is to discover, told like a chapter of the visitor's own story ('Then you came too close'), stands in words.js. A toy says that it has been found with world.found(id).
//
// Toys are decoration. If something goes wrong in one of them, only this one is gone, and the visit goes on.
import * as T from 'three';
import * as apart from './apart.js';
import * as arm from './arm.js';
import * as bear from './bear.js';
import * as bike from './bike.js';
import { makeBoards } from './boards.js';
import * as boat from './boat.js';
import { makeCopies } from './copies.js';
import * as covered from './covered.js';
import { makeFinds } from './finds.js';
import * as front from './front.js';
import { makeHints } from './hints.js';
import { makeRhythms } from './horn.js';
import * as parcel from './parcel.js';
import { makeRack } from './rack.js';
import * as rub from './rub.js';
import * as spark from './spark.js';
import { makeWords } from './typed.js';
import * as views from './views.js';
import { FINDS } from './words.js';

const TOYS = { bear, apart, rub, spark, arm, parcel, front, boat, bike, covered, views };
const SHORTEST = 1e-4;                                 // seconds, as in ../places/index.js
const PASSED = 2;                                      // meters behind a spot that has tempted the car, see tempt in ../auto.js
const LINE = 4.4;                                      // seconds that a line of words stands there, see note in ../ui/hud.js, and a breath
const NEARBY = 70;                                     // meters between the car and a toy: from here on its models are loaded, one pack after the other. A phone could not build all of them at once
const QUIET = 1.5, CALM = 4;                           // seconds between two of them, and while the car drives by itself: whoever only watches needs a breath. Never two jokes at once

/**
 * What every toy gets:
 *   car, road, ground, solids, floor, props     see ../drive.js, ../road.js, ../ground.js and ../solids.js
 *   drive                    to do something with the car: push, hold, free, flip, mood, see `for toys` in ../drive.js. on(event, …): land, hit, splash …
 *   play(name, { at, volume, pitch })           lets a sound be heard from a point, see ../sound.js
 *   hush(yes)                the music is silent, or comes back
 *   look, stage, lamplight, sees, add           as for the places, see ../places/index.js
 *   place(name)              what the module of a place has got and given: { part, parts, spot, life, … }, or undefined as long as it is not there
 *   bring(pack, counts)      copies of small models, see copies.js. They come when the car is near enough
 *   glass                    what is added to this group sticks to the glass that the visitor looks through, see copies.js
 *   put(object)              something of one's own in the picture, a three.js object with materials from look.material. Returns what takes it away again
 *   twin()                   a second car that looks the same, see car.js. It is there at once
 *   board(thing, {…})        words or numbers that change, on one of these models, see boards.js
 *   panel(place, id, guest)  a board that the island has already shows something else for a while, see borrow in ../panels.js
 *   wear(seat, thing, {…})   something rides on the car, and sways, see rack.js
 *   worn(seat)               what rides on that seat of the car right now, or undefined
 *   headlights(strength)     0 to 1, null: as usual, they come on in the dark
 *   later(seconds, fn)       calls fn after so many seconds in which the visit went on. Returns a function that takes that back. rest() does it too
 *   watch(shot)              the camera looks from aside for a moment, see watch in ../chase.js. Returns what ends it, or null
 *   shake(k)                 a knock that the camera feels, 0 to 1
 *   bare(circles)            in these circles, a list of { x, z, r }, the island is its own blueprint again, also the car if it stands there. No list: the paint comes back
 *   picture(fn)              calls fn(canvas, spot) right after the next picture has been drawn, the only moment in which it can be copied from the canvas.
 *                            spot({ x, y, z }): where this point is on it, { x, y } in its own pixels
 *   hour(s)                  the light and the weather of another road meter, null: as usual
 *   calm                     the visitor prefers less motion
 *   weak                     (it changes) this device draws only the least
 *   here                     (it changes) { s, side, distance }: where the car is along the main road
 *   first                    the name of the toy that somebody has come for, see ../shortcuts.js. It is there before the car can move
 *   hands                    (it changes) { steer, gas, brake, horn, hop }: what the visitor wants the car to do right now, also while a toy holds it. steer: -1 to 1, 1 is to the right
 *   free                     (it changes) may a toy begin something with the car now? Not while somebody reads, looks at the view of a place, or lets the car drive by itself
 *   rides                    (it changes) the car drives by itself right now, and nobody reads or looks at the view of a place
 *   tempt(spot)              asks the car that drives by itself to come closer, { s, side, slow }, see tempt in ../auto.js. With slow: 0 it stands there until the toy says null: not any more
 *   begin(end, rides)        a toy asks to have the car and the camera for itself. Returns null if it may not, or else a function that says that it is done. end(): it has to stop right now.
 *                            rides: true if it may also take a car that drives by itself. That goes on afterwards. A thing that has just been touched may always begin.
 *                            The function takes the seconds of quiet that follow: 0 if another toy shall go on with what this one has begun
 *   say(words)               one line of words on the screen, at once
 *   found(id, said)          somebody has found this surprise, see words.js. Only the first time ever is told, as soon as nothing goes on any more. said: true: never, the toy has words of its own
 */
export function makeToys(world) {
  const { car, drive, auto, play, chase, life, stage, calm } = world, copies = makeCopies(world), boards = makeBoards(world), rack = makeRack(world), rhythms = makeRhythms();
  const finds = makeFinds(FINDS, words => { lines.push(words); });
  const { chalk } = world.look;
  const hints = makeHints({ touchable, sees: world.sees, covered: () => chase.covered, behind: world.behind, chalk: { ...chalk, draw: (at, r) => { const lasts = chalk.draw(at, r); stage.tell('stirs', lasts); play('pencil', { at, volume: .7 }); return lasts; } }, camera: stage.camera, car });
  const toys = [], ends = [], bared = new Map(), lures = new Map(), wanted = [], lines = [], asked = [], spot = new T.Vector3();
  let time = 0, ended = -QUIET, said = -LINE, on = null, hands = {}, plays = false, hops = false, touched = false, loads = false;            // plays: nobody is reading, nor on the way to somewhere else
  let landed = !world.first;                           // until the car is on the road, only what the first toy needs is loaded

  const words = Object.defineProperties({
    car, road: world.road, ground: stage.ground, solids: drive.solids, floor: drive.floor, props: drive.props, drive, play, look: world.look, stage, lamplight: world.lamplight, sees: world.sees,
    hush: world.hush, add: world.add, place: life.of, put: copies.put, glass: copies.glass, twin, board: boards.board, panel: world.panel, wear: rack.wear, worn: rack.on, headlights: world.headlights, watch: chase.watch, shake: chase.shake, hour: world.hour, calm, say, found: finds.found,
  }, {
    weak: { get: world.weak },
    here: { get: world.here },
    hands: { get: () => hands },
    free: { get: () => plays && !auto.active && !on && time - ended > QUIET },
    rides: { get: () => plays && auto.active && !on && time - ended > QUIET },
  });

  function drop(toy, error) {
    console.error(`"${toy.name}" does not play any more.`, error);
    toy.life = {};
    toy.waits.clear();
    if (on?.toy === toy) finish();
  }

  function twin() {
    const other = stage.carModel.twin();
    copies.put(other.group);
    other.follow();
    return other;
  }

  /** Lets one toy do something. */
  function ask(toy, what, ...all) { try { return toy.life[what]?.(...all); } catch (error) { drop(toy, error); } }

  /** The car that drives by itself hears of the next spot that a toy wants it to come to. */
  function lead() {
    const { s } = world.here();
    let next = null;
    for (const lure of lures.values()) if (lure.s > s - PASSED && !(next?.s < lure.s)) next = lure;
    auto.tempt(next);
  }

  /** Loads the models that a toy near the car has asked for, those of the nearest one first. What somebody has come for goes before everything else. */
  function load() {
    const away = ({ toy: { name, distance } }) => (name === world.first ? -1 : landed ? distance : Infinity);
    const [next] = loads ? [] : asked.filter(one => away(one) < NEARBY).sort((a, b) => away(a) - away(b));
    if (!next) return;
    loads = true;
    asked.splice(asked.indexOf(next), 1);
    next.start().finally(() => { loads = false; });
  }

  function say(words) {
    said = time;
    world.say(words);
  }

  function finish() {
    on = null;
    ended = time;
    drive.free();
  }

  for (const [name, { create }] of Object.entries(TOYS)) {
    const toy = { name, life: {}, there: false, distance: Infinity, waits: new Set(), needs: [] };            // needs: resolve when the models are there that it has asked for
    const later = (seconds, fn) => { const one = { at: time + seconds, fn }; toy.waits.add(one); return () => { toy.waits.delete(one); }; };
    const begin = (end, rides = false) => {
      if (on || !words.free && !(rides && words.rides) && !touched) return null;
      const mine = on = { toy, end };
      return (quiet = QUIET) => { if (on === mine) { on = null; ended = time - QUIET + (quiet && auto.active ? Math.max(quiet, CALM) : quiet); } };
    };
    const bare = (circles = []) => { bared.set(toy, circles); world.look.arrive('bare', [...bared.values()].flat()); };
    const tempt = where => { if (where) lures.set(toy, where); else lures.delete(toy); };
    const picture = fn => { wanted.push({ toy, fn }); };
    const bring = (...all) => { const there = new Promise((come, fail) => { asked.push({ toy, start: () => copies.bring(...all).then(come, fail) }); }); toy.needs.push(there); return there; };
    try { toy.life = create(Object.assign(Object.create(words), { begin, later, bare, tempt, picture, bring })) ?? {}; } catch (error) { drop(toy, error); }
    toys.push(toy);
  }
  const typed = makeWords(toys.flatMap(({ life }) => life.words ?? []), word => { for (const toy of toys) if (toy.life.words?.includes(word)) ask(toy, 'typed', word); });
  ends.push(typed.stop);

  const isNear = ({ distance, life }) => distance < (life.r ?? Infinity);

  /** What answers a touch right now. */
  function touchable() {
    const thingsOf = toy => (toy.life.things ?? []).map(({ at: { x, y, z }, r, touch, stays, first, name = toy.name }) => ({ at: new T.Vector3(x, y, z), r, stays, first, name, touch(point) {
      hints.knows(name);
      touched = true;
      try { touch(point); } catch (error) { drop(toy, error); } finally { touched = false; }
    } }));
    return toys.filter(isNear).flatMap(toy => { try { return thingsOf(toy); } catch (error) { drop(toy, error); return []; } });
  }

  return {
    /** Resolves when the first toy has got everything it needs. */
    ready: Promise.all(toys.find(({ name }) => name === world.first)?.needs ?? []),
    /** Something is going on with the car, or with the camera. */
    get on() { return !!on; },
    get beyond() { return toys.some(({ life }) => life.beyond); },
    /** What the visitor has found: in at most so many lines, and the names of those that have come in this visit, see finds.js. */
    told: finds.told,
    finds: finds.today,
    /** Call once per frame, after the car has moved. may: nobody is reading, nor on the way to somewhere else. views: the visitor looks at the view of a place. */
    tick(dt, may, wishes, views) {
      plays = typed.on = may;
      landed ||= may;
      hands = wishes;
      if (dt < SHORTEST) return;
      time += dt;
      const hopping = hops;
      hops = false;
      for (const toy of toys) {
        for (const one of toy.waits) if (one.at <= time) { toy.waits.delete(one); try { one.fn(); } catch (error) { drop(toy, error); } }
        const { at } = toy.life;
        toy.distance = at ? Math.hypot(at.x - car.x, at.z - car.z) : 0;
        const there = isNear(toy);
        if (there !== toy.there) { toy.there = there; ask(toy, there ? 'enter' : 'leave'); }
        if (hopping && there) ask(toy, 'hop', toy.distance);
        if (there || on?.toy === toy) ask(toy, 'tick', dt, toy.distance);
      }
      if (asked.length) load();
      if (lures.size) lead();
      hints.update(dt, on ? null : views ? 'view' : may ? 'road' : null);
      if (lines.length && plays && !on && time - said > LINE) { say(lines.shift()); play('twinkle'); }
      rack.update(dt);
    },
    /** The camera has moved too, and the next picture may be drawn. */
    settle(camera) {
      copies.update(camera);
      boards.update();
    },
    /** The picture on the canvas is complete. Later it cannot be copied any more. */
    pictured(canvas, camera) {
      if (!wanted.length) return;
      const at = ({ x, y, z }) => { spot.set(x, y, z).project(camera); return { x: (spot.x + 1) / 2 * canvas.width, y: (1 - spot.y) / 2 * canvas.height }; };
      for (const { toy, fn } of wanted.splice(0)) try { fn(canvas, at); } catch (error) { drop(toy, error); }
    },
    /** The car has hopped, see `hop` in ../drive.js. */
    hop() { hops = true; },
    honk() {
      const rhythm = rhythms.press(time);
      for (const toy of toys) if (isNear(toy)) ask(toy, 'honk', toy.distance, rhythm);
    },
    bump(solid, speed) { for (const toy of toys) if (isNear(toy)) ask(toy, 'bump', solid, speed); },
    /** What answers a touch right now, see ../touch.js. */
    touchable,
    /** The visitor flies somewhere else, or the drive is over: everything is as it was. */
    rest() {
      const { end } = on ?? {};
      on = null;
      end?.();
      drive.free();
      lures.clear();
      auto.tempt(null);
      for (const toy of toys) { toy.waits.clear(); ask(toy, 'rest'); }
      rack.clear();
      wanted.length = lines.length = 0;
      world.hush(false);
      if (bared.size) { bared.clear(); world.look.arrive('bare', []); }
      world.hour(null);
      world.headlights(null);
      const { carModel } = stage;
      carModel.shape(); carModel.lift(); carModel.gate(0);
    },
    stop() { for (const end of ends) end(); },
  };
}
