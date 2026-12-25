// The page of the giant notebook waits for a car. Whoever drives onto it becomes a drawing: the car slides apart into all its parts, in straight lines, like in an old workshop manual,
// and then everything flies home. One screw is left over. Everybody who ever took something apart knows this screw. The pencil asks itself whether the car needs it, "prob not",
// and right after that the exhaust drops off. Every third time it is the spare wheel that comes home to the wrong place. A hop of the car puts all of that right again.
import * as T from 'three';
import { makeJump, makeSpring, smooth, wrap } from '../places/motion.js';
import { makeSoft } from '../soft.js';
import { makeExhaust } from './exhaust.js';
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
const WALKS = { from: 34, to: 44, far: 1.5, hop: .5, high: .16 };                                // while a car passes on the road, between these two x of the island, the paper car goes along for as many meters to both sides as there is paper, in hops of that length and height

// The show
const PULLS = 5.6, CLICK = .8;                         // how strongly the drawing pulls the car in, and seconds until it sits in it
const HANGS = .42, CLOSER = .5;                        // meters: what has no wheels under it any more hangs this high. For visitors who prefer less motion the camera stays behind the car, so the parts go only so much of their way
const LEAVES = .15, BEATS = .048, SLIDES = .75;        // seconds until the first part leaves, between two of them, and until one is out there
const STILL = .9;                                      // seconds in which nothing moves
const FIRST = .16, FASTER = .86, LID = .34;            // seconds between the first two clacks, how much shorter every next pause is, and how long the roof waits as the last one
const HURRIES = .42;                                   // seconds in which everything is home if somebody wants to drive on
const CALLS = .2, HOLDS = 3;                           // seconds that a pedal is pressed for that, and as long if it was pressed already when the page took the car
const SHAKES = [.2, .7], NEARS = .35, LOSES = .9;      // seconds after the lid: the car shakes itself, the camera comes closer, and something falls out
const SILENT = .55, SEES = 1.05, LATER = .5;           // seconds of silence after the last word, then the exhaust drops, and so long everybody looks at it. Whoever did not wait for that hears it behind them so many seconds later
const LASTS = 22;                                      // seconds of driving, then everything is tight again, also without a hop
const LENS = 30, EYES = {                              // degrees, and where the camera stands on the page, in a wide picture and in a tall one: far for the parts, near for a screw on the paper, rear for what drops off behind the car, and nose for a wheel that sits there
  wide: { far: { at: [5.4, 6.7, 8.4], look: [0, 1.35, 0] }, near: { at: [-.5, 4.9, 6.9], look: [-.7, .15, 1.75] }, rear: { at: [-1.9, 4, 6.3], look: [-1.75, .25, 1.35] }, nose: { at: [6.2, 3.5, 5.6], look: [1.9, .75, .35] } },
  tall: { far: { at: [10.2, 14.1, 9.7], look: [.1, 1.4, 0] }, near: { at: [-.35, 8, 8.4], look: [-.75, .1, 1.2] }, rear: { at: [-.7, 7.7, 8.1], look: [-.85, .2, 1.1] }, nose: { at: [7.7, 4.5, 7.4], look: [1.9, .75, .35] } },
};
const FRONT = .6;                                      // radians: about there the camera stands in front of the page, 0 is in the middle
const RISES = 7;                                       // meters: so much higher the paper planes of the notebook fly meanwhile, or they would cross the picture

// What the pencil has to say, line by line, in the pixels of Ben's drawing around the screw. It writes with the hand that they had as a child: the letters of the question are traced from
// "need to get second coil off", and the answer is the end of the safety note, see DRAWING in art/places/child.py. That stands on the page behind as well
const NOTE = { x: -2, z: 2.2, yaw: 2.5 * DEGREE }, LETTERS = [.0138, .0145], ORIGIN = [207, 725], PEN = { color: [35, 80, 196], wide: .07, speed: 17 };
const QUESTION = '277,670 278,683 280,695|280,692 282,684 286,679 291,678 295,682 298,689 301,696|309,695 316,692 322,688 322,683 317,681 311,685 310,692 315,697 323,698|333,698 340,696 346,692 346,687 341,684 335,688 334,696 339,702 348,703|369,682 362,682 356,689 354,697 358,703 364,700 369,690|365,661 368,675 369,689 370,703|393,683 395,694 397,704|391,672 391.6,672.6|411,658 417,673 421,689 424,704|403,680 412,675 421,671 430,670|441,676 441,668 444,664 452,661 460,663 463,670 461,677 456,682 453,686 453,691|454,703 454.6,703.6';
const ANSWER = '283,746 286,761 292,774|283,746 290,738 295,740 298,744 299,751 298,755 291,759 287,755|306,735 313,757|307,739 313,730 320,726|329,731 321,735 319,742 321,745 328,748 335,744 336,740 335,734 329,731|335,721 347,756|343,742 351,739 354,741 357,746 357,751 355,755 347,756|377,748 384,750 391,761|388,756 390,746 392,741 398,741 404,749|419,740 413,742 411,746 412,753 416,754 420,755 424,754 428,748 427,742 419,740|431,725 447,753|430,738 450,726|454.7,753.4 455.2,754';
const UNDERLINE = '300,777 340,770 400,769 446,765|320,787 360,781 420,779', STRIKE = '279,763 320,744 362,730|360,741 318,757 288,772';
const CHECK = '0,10 10,22 36,-16', CHECKED = { x: 4.8, z: -1.4, size: [.031, .046] };
const CIRCLE = Array.from({ length: 23 }, (_, i) => { const a = -2.2 - i / 22 * 6.9; return [(.8 + .03 * Math.sin(i * .9)) * Math.cos(a), (.54 + .015 * i / 22) * -Math.sin(a)]; });
const CORNER = { x: -3.75, z: 2.6, lean: [-.16, .1] }, DODGES = 2.3;                              // where the pencil waits, how it is held, and how high it hops if a car comes too close
const WRITES = [.42, .34], PROUD = [0, 0], LISTENS = [-.22, -.12], ASIDE = .25;                   // how it is held while it writes, when it is done, and when something has dropped off at the back of the car. So many meters behind the last word it waits for applause
const FLIES = .45, TAPS = { every: .25, high: .16 };   // seconds that it needs to where the next line begins. While it thinks, it taps on the paper every so many seconds, and lifts so many meters for that
const STROKE = .26;                                    // seconds between two sounds of it
const SPOTS = [[.02, .06, -.35], [-.12, -.24, -.1], [.12, .33, -.2], [-.42, .16, .9], [.42, -.14, -1.1]];                                       // where the screws come to rest, all of them in the same circle, and how they lie there
const DROP = { x: -1.1, y: .5, z: 1.1 }, FALL = 13, ROLLS = 1;                                   // where a screw falls out of the car, in m/s², and seconds until it lies still

export const finds = { apart: 'Then the car had one screw left over' };

export function create(world) {
  const { car, drive, solids, floor, ground, stage, play, watch, shake, begin, found, calm } = world;
  const page = new T.Group(), note = new T.Group(), goal = { x: PAGE.x, y: PAGE.y, z: PAGE.z, yaw: PAGE.yaw - HALF }, cos = Math.cos(PAGE.yaw), sin = -Math.sin(PAGE.yaw);
  const jolt = makeSpring({ period: .24, calm: .32 }), pops = makeSpring({ period: .5, calm: .38 }), fright = makeJump();      // how far the car goes down when a part comes home, how far the paper car stands up, and the pencil when something drops
  const closer = makeSoft(), turns = makeSoft();       // how far the camera has come closer, and from there to the back of the car
  const room = makeSoft(), walks = makeSoft(), middle = new T.Vector3();                         // how far the paper planes have made room, and how far the paper car has gone along with somebody
  let models = null, exploded = null, stray = null, exhaust = null, hand = null, ready = false;   // the car in parts, its spare wheel, its exhaust, and who moves the pencil
  let phase = null, clock = 0, shaken = 0;             // what happens right now, one of `tell`, for how many seconds already, and how far the car leans while it shakes itself
  let over = null, back = null, armed = true, tired = 0;                                          // what ends the show and the view from aside, has the car been somewhere else since the last time, and seconds until it may play again
  let bowed = 0, folded = true, covered = false;       // the paper car: seconds since it has bowed, does it lie down for a real one, and is it under that
  let homes = null, slid = 0, landed = 0, lost = null;                                            // when every part is home again, how many have left, how many are home, and what is left over by now: a 'screw' or the spare 'wheel'
  let released = false, wants = 0;                     // has the pedal been let go since the page took the car, and for how many seconds is it pressed
  let count = 0, screws = 0, writes = null, falls = null, driven = 0;                           // how often it has played, how many screws lie there, what the pencil is writing, the screw that has not come to rest yet, and for how many seconds the car has been driving with something loose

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

  world.bring('toys_apart', { frame: 1, engine: 1, seats: 1, lining: 1, hub: 2, cutout: 1, outline: 1, stick: 40, screw: SPOTS.length, exhaust: 1, ruler: 1, pencil: 1 }).then(all => {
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
    exhaust = makeExhaust(world, all.exhaust[0]);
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
    const hops = calm ? 0 : clamp(Math.abs(walks.speed)), step = Math.PI * x / WALKS.hop;
    cutout.rotation.set(-HALF * (1 - up), 0, .07 * hops * Math.cos(step));
    cutout.position.set(x, .03 + WALKS.high * hops * Math.abs(Math.sin(step)), .95);
    cutout.visible = up > .03 || !covered;
  }

  // ---------------------------------------------------------------- the pencil and the screws

  const draw = (lines, more) => { const one = makeLines(lines, { ...PEN, material: exploded.ink, ...more }); one.draw(0); note.add(one.mesh); return one; };
  const word = text => draw(readLines(text, LETTERS, ORIGIN));

  /** What it draws the first, the second time and so on: [seconds that it thinks before, lines]. */
  const THINKS = [
    () => [[.8, draw([CIRCLE])], [.12, word(QUESTION)], [.8, word(ANSWER)]],
    () => [[1.4, word(UNDERLINE)]],
    () => [[1.5, draw(readLines(CHECK, CHECKED.size).map(line => line.map(([x, z]) => [x + CHECKED.x, z + CHECKED.z])), { speed: 6 })]],
    () => [[1.4, word(STRIKE)]],                       // now it is sure
  ];

  /** When it draws what. until: then it leaves for the next one. */
  function plan(lines) {
    let ends = 0;
    const list = lines.map(([thinks, one]) => { const begins = ends + thinks; ends = begins + one.seconds; return { one, begins, ends, until: Infinity }; });
    list.slice(1).forEach(({ begins }, i) => { list[i].until = begins - FLIES; });
    return { t: 0, list, ends: Math.max(ends, ROLLS) };
  }

  /** The pencil waits in its corner, and hops out of the way of a car. */
  function stay(dt) {
    const { x, z, lean } = CORNER;
    hand.step(dt, 'waits', { x, z, up: DODGES * smooth(3.4, 2.2, Math.hypot(across() - x, down() - z)) }, lean);
  }

  /** It writes. While it thinks about the next line it taps on the paper, and after the last one it stays there until the show is over. */
  function write(dt) {
    if (!writes) { stay(dt); return; }
    const t = writes.t += dt, { list } = writes, now = list.find(({ until }) => t < until), often = (since, every) => Math.floor((t - since) / every) > Math.floor((t - dt - since) / every);
    for (const { one, begins } of list) one.draw(t - begins);
    if (!phase && t > writes.ends) writes = null;
    if (!now || !writes || t < list[0].begins - FLIES) { stay(dt); return; }
    const { one, begins, ends, until } = now, at = one.draw(t - begins), c = Math.cos(NOTE.yaw), s = Math.sin(NOTE.yaw);
    let { x, up } = at, lean = WRITES;
    if (t < begins) up = .12;
    else if (t < ends) { if (often(begins, STROKE)) play('pencil', { at: PAGE, pitch: .95 + .3 * Math.random(), volume: .8 }); }
    else if (until < Infinity) {
      up = TAPS.high * Math.abs(Math.sin(Math.PI * (t - ends) / TAPS.every));
      if (often(ends, TAPS.every)) play('tick', { at: PAGE, pitch: 1.6, volume: .6 });
    } else {
      x += ASIDE;
      up = .08 + fright.step(dt);
      lean = exhaust.isLoose ? LISTENS : PROUD;
    }
    hand.step(dt, one, { x: NOTE.x + x * c + at.z * s, z: NOTE.z + at.z * c - x * s, up }, lean);
  }

  /** Something is left over: one more screw, or the spare wheel. */
  function lose() {
    lost = misses() ? 'wheel' : 'screw';
    writes = plan(THINKS[count]?.() ?? []);
    if (lost === 'wheel') stray.go(1, calm ? 1.6 : .85);
    else {
      const [x, z, yaw] = SPOTS[screws % SPOTS.length], c = Math.cos(NOTE.yaw), s = Math.sin(NOTE.yaw), dx = DROP.x - NOTE.x, dz = DROP.z - NOTE.z;
      falls = { screw: models.screw[screws % SPOTS.length], t: 0, from: [dx * c - dz * s, dz * c + dx * s], to: [x, z], yaw, hops: 0 };
      screws++;
    }
    count++;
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
  const misses = () => count % 3 === 2;                // every third time no screw is left over, but the spare wheel comes home to the wrong place
  let aims = 'near';                                   // where the camera goes in the end, see EYES

  /** Where the camera is, 'at', and where it looks, 'look'. */
  function seen(what) {
    const { far, [aims]: near, rear } = EYES[stage.camera.aspect < 1 ? 'tall' : 'wide'];
    return outside(far[what].map((v, k) => mix(mix(v, near[what][k], closer.value), rear[what][k], turns.value)));
  }

  function end() {
    back?.();
    over?.();
    back = over = phase = null;
    exploded.show(false);
    stage.carModel.shape();
    shaken = driven = 0;
    tired = TIRED;
    if (lost === 'screw' && !exhaust.isLoose) exhaust.drop(LATER);
  }

  /** What has come loose goes back to its place. */
  function tighten() {
    driven = 0;
    exhaust.mend();
    if (stray.astray) stray.go(0, .55);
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
    armed = released = false;
    lost = null;
    wants = shaken = 0;
    closer.set(0);
    turns.set(0);
    jolt.set(0);
    aims = misses() ? 'nose' : 'near';
    if (stray.astray) stray.go(0, CLICK * .8);
    exhaust.mend();
    // The camera swings around with the car, behind it or, for whoever drives backward, in front of it. It has to stay on this side of the page, because behind that one sees nothing but its
    // back. So the car turns that way, even if the other one is shorter
    const { position } = stage.camera, before = Math.sin(car.yaw) * (position.x - car.x) + Math.cos(car.yaw) * (position.z - car.z) < 0, swings = yaw => wrap(yaw + (before ? Math.PI : 0) - FRONT);
    const from = { x: car.x - goal.x, y: car.y, z: car.z - goal.z, yaw: calm ? wrap(car.yaw - goal.yaw) : swings(car.yaw) - swings(goal.yaw) }, { vx, vz, turn } = car, seconds = calm ? CLICK * 2 : CLICK, pulls = calm ? PULLS / 2 : PULLS;
    const comes = (gap, speed, t) => (gap + (speed + pulls * gap) * t) * Math.exp(-pulls * t) * (1 - smooth(seconds * .6, seconds, t));
    drive.hold(t => ({ x: goal.x + comes(from.x, vx, t), z: goal.z + comes(from.z, vz, t), y: mix(from.y, goal.y, smooth(0, .3, t)), yaw: goal.yaw + comes(from.yaw, turn, t), roll: shaken }),
      { loose: 0, stands: true, keeps: Infinity, ends: how => { if (how !== 'dropped' && phase) end(); } });
    go('comes');
  }

  /** When each part is home again, the last one first, and the roof as the lid. hurry: nearly all of them at once. */
  function sendHome(hurry) {
    const { parts } = exploded;
    let t = hurry ? .05 : .22, pause = FIRST;
    homes = parts.map(({ k }) => ({ was: k }));
    for (let i = parts.length - 1; i >= 0; i--) {
      t += hurry ? HURRIES / parts.length : i ? pause : LID;
      Object.assign(homes[i], { flies: t - (hurry ? .2 : Math.max(.17, pause * 1.35)), lands: t, heard: false, stays: misses() && parts[i].name === 'spare' });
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
      if (misses()) stray.hang(.85);
      exploded.show(false);
      shake(.35);
      jolt.push(-6);
      go('whole');
    },
    whole(dt, called) {
      const flat = jolt.step(dt, 0), [from, to] = SHAKES;
      stage.carModel.shape(1 - flat * .3, 1 + flat, 1 - flat * .2);
      shaken = calm ? 0 : .055 * Math.sin(clock * 46) * smooth(from, from + .1, clock) * (1 - smooth(to - .25, to, clock));
      closer.follow(clock > NEARS ? 1 : 0, .8, dt);
      if (!lost && (called || clock > LOSES)) lose();
      if (!lost) return;
      const since = writes.t - writes.ends;            // the last word
      if (lost === 'screw' && since > SILENT && !exhaust.isLoose) {
        exhaust.drop();
        fright.go(3);
        jolt.push(2);
      }
      turns.follow(exhaust.isLoose ? 1 : 0, .7, dt);
      if (called || since > SILENT + (lost === 'screw' ? SEES : 0)) drive.free();
    },
  };

  return {
    at: { x: PAGE.x, z: PAGE.z },
    get r() { return exhaust?.isLoose || stray?.astray ? Infinity : AWAKE; },
    /** The paper car, for a finger. */
    get things() { return page.visible && models && stands() ? [{ at: middle.fromArray(outside([walks.value, 1.05, .95])), r: 1.9, stays: true, touch: bow }] : []; },
    leave() { page.visible = false; if (models) models.ruler[0].visible = false; },
    honk(distance) { if (distance < HEARS && models) bow(); },
    /** What has come loose is tight again. */
    hop() {
      if (phase || !models) return;
      exhaust.hop();
      if (stray.astray) stray.go(0, .55);
    },
    tick(dt, distance) {
      if (!models) return;
      clock += dt;
      tired = Math.max(tired - dt, 0);
      stray.tick(dt);
      exhaust.tick(dt);
      if (!phase && (exhaust.isLoose || stray.astray) && Math.hypot(car.vx, car.vz) > 2) driven += dt;
      if (driven > LASTS) tighten();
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
      armed = false;                                   // until the car is somewhere else
      if (!models) return;
      if (falls) fall(ROLLS);
      if (writes) { for (const { one } of writes.list) one.draw(Infinity); writes = null; }
      stray.rest();
      exhaust.rest();
      hand.set('waits', CORNER, CORNER.lean);
    },
  };
}
