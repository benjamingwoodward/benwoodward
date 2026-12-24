// The page of the giant notebook waits for a car. Whoever drives onto it becomes a drawing: the car slides apart into all its parts, in straight lines, like in an old workshop manual,
// and then everything flies home. One screw is left over. Everybody who ever took something apart knows this screw.
import * as T from 'three';
import { makeSpring, smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { makeExploded, makeStray } from './exploded.js';
import { clamp, mix } from './moves.js';
import { makeHand, makeLines, readLines } from './scribble.js';

const DEGREE = Math.PI / 180, HALF = Math.PI / 2;
const PAGE = { x: 39.144, y: 2.4, z: 30.376, yaw: -3 * DEGREE, wide: 8.74, deep: 6.36 };           // the lying page: its middle, and how high the paper is. Everything on it is told in meters from there: x to the right, y up, z toward the reader
const CURB = 1.2;                                      // meters: its edges are too high for wheels, so invisible wedges lie before them
const RULER = { x: 42.05, z: 37.2, yaw: .12, long: 4.4, wide: 1.3 };                              // where its lower end lies on the island, beside the road
const AWAKE = 55, LOADS = 24, AROUND = .9;             // meters from the car to the page: something can be seen there, the car's own parts get ready, and so far beside the page still counts
const TIRED = 5;                                       // seconds until it plays again

// The paper car
const BOWS = [4.2, .22], HEARS = 22;                   // it bows every so many seconds, for so long, and also if it hears a horn within so many meters
const WALKS = { from: 34, to: 44, far: 1.5 };          // while a car passes on the road, between these two x of the island, the paper car goes along for as many meters to both sides as there is paper

// The show
const PULLS = 5.6, CLICK = .8;                         // how strongly the drawing pulls the car in, and seconds until it sits in it
const HANGS = .42, CLOSER = .5;                        // meters: what has no wheels under it any more hangs this high. For visitors who prefer less motion the camera stays behind the car, so the parts go only so much of their way
const LEAVES = .15, BEATS = .055, SLIDES = .78;        // seconds until the first part leaves, between two of them, and until one is out there
const STILL = 1;                                       // seconds in which nothing moves
const FIRST = .17, FASTER = .86, LID = .32;            // seconds between the first two clacks, how much shorter every next pause is, and how long the roof waits as the last one
const HURRIES = .42;                                   // seconds in which everything is home if somebody wants to drive on
const CALLS = .2, HOLDS = 3;                           // seconds that a pedal is pressed for that, and as long if it was pressed already when the page took the car
const SHAKES = [.25, .75], LOSES = .8;                 // seconds after the lid: the car shakes itself, and loses something
const LENS = 30, EYES = {                              // degrees, and where the camera stands on the page: for the parts, for what lies on the paper, and for a wheel on the nose. For a wide picture and for a tall one
  wide: { far: { at: [7.6, 10.8, 7.2], look: [.1, 1.4, 0] }, near: { at: [-.2, 4.3, 5.9], look: [-.5, .1, 2.15] }, nose: { at: [6.2, 3.5, 5.6], look: [1.9, .75, .35] } },
  tall: { far: { at: [10.2, 14.1, 9.7], look: [.1, 1.4, 0] }, near: { at: [-.5, 7, 7.5], look: [-.85, .1, 1.2] }, nose: { at: [7.7, 4.5, 7.4], look: [1.9, .75, .35] } },
};
const RISES = 7;                                       // meters: the paper planes make room for it

// What the pencil has to say. The answer is the last words of the safety note on Ben's drawing, line by line as they stand there, see DRAWING in art/places/child.py
const NOTE = { x: -2, z: 2.2, yaw: 2.5 * DEGREE }, LETTERS = [.0165, .0172], ORIGIN = [207, 725], PEN = { color: [35, 80, 196], wide: .07, speed: 10 };
const ANSWER = '297,708 303,722 311,734|297,708 303,699 308,700 312,703 314,710 313,714 307,719 303,716|318,693 329,714|320,697 324,687 331,682|340,686 333,691 332,698 335,701 342,703 348,698 349,694 347,688 340,686|345,675 362,708|356,694 363,690 367,692 370,696 371,701 370,705 362,708|330,745 338,746 346,755|343,751 343,741 344,736 350,735 357,742|371,730 365,733 364,737 366,744 370,745 374,745 378,743 381,737 379,731 371,730|380,714 400,739|381,727 399,712|408,738 408.6,738.6';
const QUESTION = '266,708 270,699 279,697 286,704 283,713 276,720 275,731|275,741 275.6,741.6', UNDERLINE = '300,768 330,772 372,765 416,767|404,776 360,776 318,781';
const CHECK = '0,10 10,22 36,-16', CHECKED = { x: 4.8, z: -1.4, size: [.031, .046] }, STRIKE = '288,716 334,700 382,682|380,691 336,708 293,724';
const CIRCLE = Array.from({ length: 23 }, (_, i) => { const a = -2.2 - i / 22 * 6.9; return [(.8 + .03 * Math.sin(i * .9)) * Math.cos(a), (.54 + .015 * i / 22) * -Math.sin(a)]; });
const CORNER = { x: -3.75, z: 2.6, lean: [-.16, .1] }, WRITES = [.42, .34], DODGES = 2.3;         // where the pencil waits, how it is held, and how high it hops if a car comes too close
const SPOTS = [[.02, .06, -.35], [-.12, -.24, -.1], [.12, .33, -.2], [-.42, .16, .9], [.42, -.14, -1.1]];                                       // where the screws come to rest, all of them in the same circle, and how they lie there
const DROP = { x: -1.1, y: .5, z: 1.1 }, FALL = 13, ROLLS = 1;                                   // where a screw falls out of the car, in m/s², and seconds until it lies still
const LOOKS = 1.3, AFTER = .55;                        // seconds that everybody may look at least, and when the pencil is done

const SQUEAKS = [1.5, 4, 7.5, 12, 19, 29, 42], GOES = 2;                                         // after so many seconds of driving something squeaks, and what is driving, in m/s

export const finds = { apart: 'Then the car had one screw left over' };

export function create(world) {
  const { car, drive, solids, floor, ground, stage, play, watch, shake, begin, found, calm } = world;
  const page = new T.Group(), note = new T.Group(), goal = { x: PAGE.x, y: PAGE.y, z: PAGE.z, yaw: PAGE.yaw - HALF }, cos = Math.cos(PAGE.yaw), sin = -Math.sin(PAGE.yaw);
  const jolt = makeSpring({ period: .24, calm: .32 }), pops = makeSpring({ period: .5, calm: .38 }), closer = makeSoft(), room = makeSoft(), walks = makeSoft(), middle = new T.Vector3();
  let models = null, exploded = null, stray = null, hand = null, ready = false;                  // the car in parts, its spare wheel, and who moves the pencil
  let phase = null, clock = 0, over = null, back = null, armed = true, tired = 0, shaken = 0;
  let bowed = 0, folded = true, covered = false;       // the paper car: seconds since it has bowed, does it lie down for a real one, and is it under that
  let homes = null, slid = 0, landed = 0, released = false, wants = 0, lost = false;
  let count = 0, screws = 0, writes = null, falls = null, squeaks = SQUEAKS.length, driven = 0;  // how often it has played, how many screws lie there, what the pencil is writing, the screw that has not come to rest yet, how often it has squeaked, and seconds of driving

  /** A point of the page on the island, [x, z]. */
  const onPage = (x, z) => [PAGE.x + x * cos - z * sin, PAGE.z + x * sin + z * cos];
  const outside = ([x, y, z]) => { const [a, b] = onPage(x, z); return [a, PAGE.y + y, b]; };
  /** Where the car is on the page. */
  const across = () => (car.x - PAGE.x) * cos + (car.z - PAGE.z) * sin, down = () => (car.z - PAGE.z) * cos - (car.x - PAGE.x) * sin;
  const isOn = around => Math.abs(across()) < PAGE.wide / 2 + around && down() > -PAGE.deep / 2 && down() < PAGE.deep / 2 + around;

  page.position.set(PAGE.x, PAGE.y, PAGE.z);
  page.rotation.y = PAGE.yaw;
  page.visible = false;
  note.position.set(NOTE.x, .02, NOTE.z);
  note.rotation.y = NOTE.yaw;
  page.add(note);
  world.put(page);

  // The page carries the car, and from the meadow its wheels get onto it from three sides. Its own box is a wall for them, and higher than the paper.
  const box = solids.all.find(({ place, d }) => place === 'child' && d === PAGE.deep);
  if (box) box.off = true;
  floor.add({ at: outside([0, 0, 0]), ax: [cos, 0, sin], w: PAGE.wide, d: PAGE.deep, kind: 'paper' });               // no surface that drive.js knows, so no tire leaves rubber on it
  for (const [x, z, ax, w] of [[0, PAGE.deep / 2 + CURB / 2, [cos, 0, sin], PAGE.wide + 1], [PAGE.wide / 2 + CURB / 2, 0, [sin, 0, -cos], PAGE.deep + 1], [-PAGE.wide / 2 - CURB / 2, 0, [-sin, 0, cos], PAGE.deep + 1]]) {
    floor.add({ at: outside([x, -.21, z]), ax, w, d: CURB, slope: .42 / CURB, kind: 'grass' });
  }

  world.bring('toys_apart', { frame: 1, engine: 1, seats: 1, lining: 1, hub: 2, cutout: 1, outline: 1, stick: 40, screw: SPOTS.length, ruler: 1, pencil: 1 }).then(all => {
    const { ruler: [ruler], cutout: [cutout], outline: [outline], pencil: [pencil], hub, screw } = models = all;
    const { x, z, yaw, long, wide } = RULER, low = ground.height(x, z) + .03, high = PAGE.y + .05, pitch = Math.asin((high - low) / long), half = long / 2 * Math.cos(pitch);
    ruler.position.set(x, low, z);
    ruler.rotation.set(pitch, yaw, 0, 'YXZ');
    floor.add({ at: [x - Math.sin(yaw) * half, (low + high) / 2 + .07, z - Math.cos(yaw) * half], ax: [Math.cos(yaw), 0, -Math.sin(yaw)], w: wide, d: half * 2, slope: Math.tan(pitch) });
    ruler.visible = page.visible;
    cutout.position.set(0, .03, .95);
    outline.position.y = .015;
    cutout.visible = outline.visible = pencil.visible = true;
    page.add(cutout, outline, pencil);
    note.add(...screw);
    exploded = makeExploded(world, all);
    stray = makeStray(world, hub[1], () => { play('clack', { at: car, pitch: .65 }); jolt.push(-7); });
    hand = makeHand(pencil);
    hand.set('waits', CORNER, CORNER.lean);
  });

  // ---------------------------------------------------------------- the paper car

  const stands = () => !phase && !folded && bowed > BOWS[1];
  function bow() {
    if (!stands()) return;
    bowed = 0;
    play('fold', { at: PAGE, pitch: 1.2 });
  }

  /** It stands on the page, bows, goes along with whoever passes by, and lies down for a real one. */
  function wait(dt, distance) {
    const { cutout: [cutout] } = models, near = isOn(AROUND + 1.5);
    bowed += dt;
    if (!calm && bowed > BOWS[0]) bowed = 0;
    if (near !== folded) { folded = near; if (distance < AWAKE / 2) play('fold', { at: PAGE, pitch: near ? .8 : 1.1 }); }
    const up = Math.max(pops.step(dt, stands() ? 1 : 0), 0), x = walks.follow(!near && distance < AWAKE / 2 ? (clamp((car.x - WALKS.from) / (WALKS.to - WALKS.from)) * 2 - 1) * WALKS.far : 0, 1.4, dt);
    if (stands()) covered = false;
    cutout.rotation.set(-HALF * (1 - up), 0, calm ? 0 : .05 * Math.sin(x * 9) * clamp(Math.abs(walks.speed)));
    cutout.position.x = x;
    cutout.visible = up > .03 || !covered;
  }

  // ---------------------------------------------------------------- the pencil and the screws

  const draw = (lines, more) => { const one = makeLines(lines, { ...PEN, material: exploded.ink, ...more }); one.draw(0); note.add(one.mesh); return one; };
  const word = text => draw(readLines(text, LETTERS, ORIGIN));

  /** What it draws the first, the second time and so on: [seconds that it thinks before, lines]. */
  const THINKS = [
    () => [[1.4, draw([CIRCLE])], [.15, word(QUESTION)], [.45, word(ANSWER)]],
    () => [[1.4, word(UNDERLINE)]],
    () => [[1.9, draw(readLines(CHECK, CHECKED.size).map(line => line.map(([x, z]) => [x + CHECKED.x, z + CHECKED.z])), { speed: 6 })]],
    () => [[1.4, word(STRIKE)]],                       // now it is sure
  ];

  function write(dt) {
    const { x: ax, z: az } = CORNER, waits = () => hand.step(dt, 'waits', { x: ax, z: az, up: DODGES * smooth(3.4, 2.2, Math.hypot(across() - ax, down() - az)) }, CORNER.lean);
    if (!writes) { waits(); return; }
    const t = writes.t += dt, c = Math.cos(NOTE.yaw), s = Math.sin(NOTE.yaw);
    let ends = 0, next = null;
    for (const [thinks, one] of writes.list) {
      const begins = ends + thinks, spot = one.draw(t - begins);
      ends = begins + one.seconds;
      if (!next && t < ends + .12) next = { one, spot, begins };
    }
    if (t > Math.max(ends, LOOKS) + AFTER) writes = null;
    if (!next || t < next.begins - .55 && next.one === writes?.list[0][1]) { waits(); return; }
    const { one, spot: { x, z, up }, begins } = next;
    if (t > begins && !one.heard) { one.heard = true; play('pencil', { at: PAGE, pitch: 1.1, volume: .8 }); }
    hand.step(dt, one, { x: NOTE.x + x * c + z * s, z: NOTE.z + z * c - x * s, up: up + (t < begins ? .12 : 0) }, WRITES);
  }

  /** Something is left over: one more screw, or the third time the spare wheel. */
  function lose() {
    lost = true;
    writes = { t: 0, list: THINKS[count]?.() ?? [] };
    if (last() === 'nose') stray.go(1, calm ? 1.6 : .85);
    else {
      const [x, z, yaw] = SPOTS[screws % SPOTS.length], c = Math.cos(NOTE.yaw), s = Math.sin(NOTE.yaw), dx = DROP.x - NOTE.x, dz = DROP.z - NOTE.z;
      falls = { screw: models.screw[screws % SPOTS.length], t: 0, from: [dx * c - dz * s, dz * c + dx * s], to: [x, z], yaw, hops: 0 };
      screws++;
    }
    count++;
    squeaks = driven = 0;
    found('apart');
  }

  function fall(dt) {
    if (!falls) return;
    const { screw, from, to, yaw } = falls, t = falls.t += dt, part = clamp(t / ROLLS), far = 1 - (1 - part) ** 2.6, hops = [[Math.sqrt(2 * DROP.y / FALL), 0], [.24, .1], [.13, .03]];
    let left = t, y = 0, i = 0;
    while (i < hops.length && left > hops[i][0]) left -= hops[i++][0];
    if (i === 0) y = DROP.y - FALL / 2 * left ** 2; else if (i < hops.length) y = hops[i][1] * 4 * left / hops[i][0] * (1 - left / hops[i][0]);
    if (i > falls.hops) { falls.hops = i; if (i === 1) play('plink', { at: car }); }
    screw.visible = true;
    screw.position.set(mix(from[0], to[0], far), y - .015, mix(from[1], to[1], far));
    screw.rotation.set((1 - far) * 15, yaw + (1 - far) * 3.6, .08, 'YZX');
    if (part === 1) falls = null;
  }

  // ---------------------------------------------------------------- the show

  const go = next => { phase = next; clock = 0; };
  const last = () => (count % 3 === 2 ? 'nose' : 'near');                                         // where something is left over this time
  let aims = 'near';                                   // where the camera goes for that

  /** Where the camera is, 'at', and where it looks, 'look'. */
  function seen(what) {
    const { far, [aims]: near } = EYES[stage.camera.aspect < 1 ? 'tall' : 'wide'];
    return outside(far[what].map((v, k) => mix(v, near[what][k], closer.value)));
  }

  function end() {
    back?.();
    over?.();
    back = over = phase = null;
    exploded.show(false);
    stage.carModel.shape();
    shaken = 0;
    tired = TIRED;
  }

  /** Does the visitor want to drive on? Whoever has kept the pedal pressed since the page took the car sees the parts in the air first. */
  function isCalled(dt) {
    const { gas, brake } = world.hands, pressed = gas > .3 || brake > .3;
    if (!pressed) released = true;
    wants = pressed ? wants + dt : 0;
    return wants > (released ? CALLS : HOLDS);
  }

  /** The drawing pulls the car in like a magnet, however fast and from wherever it comes. */
  function pull() {
    over = begin(end);
    if (!over) return;
    armed = released = lost = false;
    wants = shaken = 0;
    closer.set(0);
    jolt.set(0);
    aims = last();
    if (stray.astray) stray.go(0, CLICK * .8);
    const from = { x: car.x - goal.x, y: car.y, z: car.z - goal.z, yaw: wrap(car.yaw - goal.yaw) }, { vx, vz, turn } = car, seconds = calm ? CLICK * 2 : CLICK, pulls = calm ? PULLS / 2 : PULLS;
    const comes = (gap, speed, t) => (gap + (speed + pulls * gap) * t) * Math.exp(-pulls * t) * (1 - smooth(seconds * .6, seconds, t));
    drive.hold(t => ({ x: goal.x + comes(from.x, vx, t), z: goal.z + comes(from.z, vz, t), y: mix(from.y, goal.y, smooth(0, .3, t)), yaw: goal.yaw + comes(from.yaw, turn, t), roll: shaken }),
      { loose: 0, stands: true, keeps: Infinity, ends: how => { if (how !== 'dropped' && phase) end(); } });
    go('comes');
  }

  /** When each part is home again, the last one first, and the roof as the lid. hurry: nearly all of them at once. */
  function sendHome(hurry) {
    const { parts } = exploded;
    let t = hurry ? .05 : .3, pause = FIRST;
    homes = parts.map(({ k }) => ({ was: k }));
    for (let i = parts.length - 1; i >= 0; i--) {
      t += hurry ? HURRIES / parts.length : i ? pause : LID;
      Object.assign(homes[i], { flies: t - (hurry ? .2 : Math.max(.17, pause * 1.35)), lands: t, heard: false, stays: last() === 'nose' && parts[i].name === 'spare' });
      pause *= FASTER;
    }
    homes.hurry = hurry;
    landed = 0;
    go('home');
  }

  const allOut = () => LEAVES + (exploded.parts.length - 1) * BEATS + SLIDES;
  const tell = {
    comes() {
      if (clock < (calm ? CLICK * 2 : CLICK)) return;
      play('clack', { at: car, pitch: .7 });
      shake(.2);
      slid = 0;
      covered = true;                                  // the paper car lies flat under the real one, and would only disturb the drawing
      go('apart');
      exploded.pose(0);
      exploded.show(true);
    },
    apart(dt, called) {
      const { parts } = exploded, out = allOut();
      parts.forEach((part, i) => { part.k = (calm ? CLOSER : 1) * smooth(LEAVES + i * BEATS, LEAVES + i * BEATS + SLIDES, clock); });
      while (slid < parts.length && clock > LEAVES + slid * BEATS) { if (slid % 3 === 0) play('slideup', { at: car, pitch: .7 + slid * .035, volume: .5 }); slid++; }
      exploded.pose(HANGS * smooth(LEAVES, out, clock), smooth(out - .4, out + STILL + .4, clock) * 2 * Math.PI);
      if (called || clock > out + STILL) sendHome(called);
    },
    home(dt, called) {
      if (called && !homes.hurry) sendHome(true);
      const lasts = Math.max(...homes.map(({ lands }) => lands));
      exploded.parts.forEach((part, i) => {
        const one = homes[i];
        if (one.stays) return;
        part.k = one.was * (1 - clamp((clock - one.flies) / (one.lands - one.flies)) ** 2.2);
        if (clock < one.lands || one.heard) return;
        one.heard = true;
        landed++;
        jolt.push(1.4);
        play('clack', { at: car, pitch: i ? .8 + landed * .035 : .6, volume: i ? .7 : 1 });
      });
      exploded.pose(HANGS * (1 - smooth(0, lasts, clock)) + jolt.step(dt, 0) * .04);
      if (clock < lasts) return;
      if (last() === 'nose') stray.hang(.85);
      exploded.show(false);
      shake(.35);
      jolt.push(-6);
      go('whole');
    },
    whole(dt, called) {
      const flat = jolt.step(dt, 0), [from, to] = SHAKES;
      stage.carModel.shape(1 - flat * .3, 1 + flat, 1 - flat * .2);
      shaken = calm ? 0 : .055 * Math.sin(clock * 46) * smooth(from, from + .1, clock) * (1 - smooth(to - .25, to, clock));
      closer.follow(clock > LOSES - .1 ? 1 : 0, .8, dt);
      if (!lost && (called || clock > LOSES)) lose();
      if (lost && (called || !writes)) drive.free();
    },
  };

  return {
    at: { x: PAGE.x, z: PAGE.z },
    get r() { return squeaks < SQUEAKS.length || stray?.astray ? Infinity : AWAKE; },
    /** The paper car, for a finger. */
    get things() { return page.visible && models && stands() ? [{ at: middle.fromArray(outside([walks.value, 1.05, .95])), r: 1.9, stays: true, touch: bow }] : []; },
    leave() { page.visible = false; if (models) models.ruler[0].visible = false; },
    honk(distance) { if (distance < HEARS && models) bow(); },
    /** What has come loose is tight again. */
    hop() {
      squeaks = SQUEAKS.length;
      if (stray?.astray && !phase) stray.go(0, .55);
    },
    tick(dt, distance) {
      if (!models) return;
      clock += dt;
      tired = Math.max(tired - dt, 0);
      stray.tick(dt);
      if (squeaks < SQUEAKS.length && !phase && Math.abs(car.speed) > GOES && (driven += dt) > SQUEAKS[squeaks]) {
        squeaks++;
        play('squeak', { at: car, pitch: 1.15 + .3 * Math.random(), volume: .4 });
      }
      page.visible = models.ruler[0].visible = distance < AWAKE;
      if (!page.visible) return;
      if (!ready && world.free && distance < LOADS) ready = exploded.work();
      wait(dt, distance);
      const share = room.follow(phase ? 1 : 0, 1.2, dt), child = world.place('child');
      if (share > .01 && !calm && child) { child.place.stirred = true; for (const { object } of child.parts('plane')) object.position.y += RISES * share; }
      write(dt);
      fall(dt);
      if (phase) {
        back ??= watch({ at: () => seen('at'), look: () => seen('look'), lens: LENS, comes: CLICK + .15, seconds: 25 });
        tell[phase](dt, isCalled(dt));
        return;
      }
      if (!isOn(AROUND + 1.5)) armed = true;
      if (ready && armed && !tired && world.free && isOn(AROUND) && Math.abs(car.size - 1) < .05) pull();
    },
    /** What the pencil has written and what has fallen stays for the rest of the visit, but at once it lies still. */
    rest() {
      if (phase) end();
      tired = 0;
      squeaks = SQUEAKS.length;
      armed = true;
      if (!models) return;
      if (falls) fall(ROLLS);
      if (writes) { for (const [, one] of writes.list) one.draw(Infinity); writes = null; }
      stray.rest();
      hand.set('waits', CORNER, CORNER.lean);
    },
  };
}
