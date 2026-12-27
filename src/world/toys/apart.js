// In front of the garage the outline of a car is drawn on the pavers, in chalk. Whoever parks in it sees the car as somebody sees it who has drawn machines since childhood: it slides apart into all
// its parts, in straight lines, like in an old workshop manual, and a finger on a part tells its name. Then everything flies home. One screw is left over. Everybody who ever took something apart
// knows this screw. It stays on the pavers.
import * as T from 'three';
import { makeSpring, smooth, wrap } from '../places/motion.js';
import { makeExploded } from './exploded.js';

const clamp = (v, low = 0, high = 1) => Math.min(Math.max(v, low), high), mix = (a, b, t) => a + (b - a) * t;
const YAW = -Math.PI / 2, INSIDE = 2.7, TURNED = .8;   // the outline looks toward the garage. So many meters and radians beside it still count, because nobody parks on a line
const LOADS = 34;                                      // meters from it to the car: from here on its parts get ready
const STANDS = 1.1, LOOKS = 7.5;                       // seconds that the car has to stand there, and that the garage has been open: that comes first, with its sentence
const PARKS = .95;                                     // seconds in which the car is put straight into the outline
const LEAVES = .25, BEATS = .075, SLIDES = .9;         // seconds until the first part leaves, between two of them, and until one is out there
const HANGS = .42;                                     // meters: what has no wheels under it any more hangs this high
const STAYS = 9, LONGER = 5;                           // seconds that everything hangs in the air, and at least so many after the last touch: whoever wants to know what a part is called is not hurried
const FIRST = .17, FASTER = .87, LID = .36, HURRIES = .45;                                    // seconds between the first two clacks, how much shorter every next pause is, how long the roof waits, and in which everything is home if somebody wants to drive on
const SHAKES = [.1, .65], LOSES = .8, OVER = 1.7;      // seconds after the lid: the car shakes itself, something falls out, and it is free again
const SCREW = { from: [-.9, .5, 1.2], to: [-1.62, 1.75], yaw: .7 }, FALLS = 13, ROLLS = 1.1; // where the screw falls out of the car and where it comes to rest, in meters from the middle of the outline, in m/s², and seconds until it lies still
const PAVED = .1;                                      // meters from the ground to the top of the pavers
/** world: see yard.js. stand: the outline, { at: { x, z }, after }, and the view that the camera has as long as `after` is below 0, see `stands` in ../places/index.js. */
export function makeApart({ car, drive, ground, stage, chase, play, put, bring, calm, hands, note, stand }) {
  const OUTLINE = { ...stand.at, yaw: YAW };
  const jolt = makeSpring({ period: .24, calm: .32 }), cos = Math.cos(OUTLINE.yaw), sin = Math.sin(OUTLINE.yaw), point = new T.Vector3();
  let models = null, exploded = null, ready = false, asked = false;
  let phase = null, clock = 0, stood = 0, armed = true, homes = null, slid = 0, landed = 0, shaken = 0, touched = -Infinity, screw = null, falls = null, stay = () => {};

  /** A point beside the car as it stands in the outline, in meters to its right and to its back. */
  const beside = ([right, back]) => ({ x: OUTLINE.x + right * cos + back * sin, z: OUTLINE.z - right * sin + back * cos });
  const gap = () => Math.hypot(car.x - OUTLINE.x, car.z - OUTLINE.z), turned = () => Math.abs(wrap(2 * (car.yaw - OUTLINE.yaw))) / 2;
  const go = next => { phase = next; clock = 0; };
  const twin = () => { const other = stage.carModel.twin(); put(other.group); other.follow(); return other; };

  async function load() {
    asked = true;
    models = await bring({ frame: 1, engine: 1, seats: 1, lining: 1, hub: 1, stick: 40, screw: 1 });
    exploded = makeExploded({ stage, twin, put }, models);
    [screw] = models.screw;
  }

  /** The car is put straight into the outline, whichever way it looks. */
  function park() {
    const goal = { x: OUTLINE.x, z: OUTLINE.z, yaw: OUTLINE.yaw + (Math.abs(wrap(car.yaw - OUTLINE.yaw)) > Math.PI / 2 ? Math.PI : 0) }, from = { x: car.x, y: car.y, z: car.z, yaw: car.yaw }, by = wrap(goal.yaw - car.yaw);
    const high = ground.height(OUTLINE.x, OUTLINE.z) + PAVED;
    const held = drive.hold(t => {
      const k = smooth(0, PARKS, t);
      return phase && { x: mix(from.x, goal.x, k), y: mix(from.y, high, k), z: mix(from.z, goal.z, k), yaw: from.yaw + by * k, roll: shaken };
    }, { loose: 0, stands: true, keeps: Infinity, ends: how => { if (how !== 'dropped' && phase) end(); } });
    if (!held) return;
    armed = false;
    stand.after = -1;                                  // the camera goes to its place, see `stands` in ../places/index.js, and does not wait until the car stands in its
    go('parks');
  }

  /** It is over: the car is whole, and belongs to whoever drives it. */
  function end() {
    phase = null;
    stand.after = Infinity;
    exploded.show(false);
    stage.carModel.shape();
    shaken = 0;
  }

  /** When each part is home again, the last one first, and the roof as the lid. hurry: nearly all of them at once. */
  function sendHome(hurry) {
    const { parts } = exploded;
    let t = hurry ? .05 : .25, pause = FIRST;
    homes = parts.map(({ k }) => ({ was: k }));
    for (let i = parts.length - 1; i >= 0; i--) {
      t += hurry ? HURRIES / parts.length : i ? pause : LID;
      Object.assign(homes[i], { flies: t - (hurry ? .2 : Math.max(.19, pause * 1.4)), lands: t, heard: false });
      pause *= FASTER;
    }
    homes.hurry = hurry;
    landed = 0;
    go('home');
  }

  function drop() {
    const { x, z } = beside(SCREW.to), out = beside([SCREW.from[0], SCREW.from[2]]);
    falls = { t: 0, from: [out.x, car.y + SCREW.from[1], out.z], to: [x, ground.height(x, z) + PAVED + .06, z], heard: false };
    note('apart');
  }
  /** It falls onto the pavers, hops once and rolls a little. */
  function fall(dt) {
    const { from, to } = falls, t = falls.t += dt, part = clamp(t / ROLLS), far = 1 - (1 - part) ** 2.6, down = Math.sqrt(2 * (from[1] - to[1]) / FALLS), left = t - down;
    if (left > 0 && !falls.heard) { falls.heard = true; play('plink', { at: point.fromArray(to) }); }
    screw.visible = true;
    screw.position.set(mix(from[0], to[0], far), left < 0 ? from[1] - FALLS / 2 * t * t : to[1] + (left < .24 ? .4 * left / .24 * (1 - left / .24) : 0), mix(from[2], to[2], far));
    screw.rotation.set((1 - far) * 15, SCREW.yaw + (1 - far) * 3.6, 0, 'YZX');
    if (part === 1) falls = null;
  }

  const allOut = () => LEAVES + (exploded.parts.length - 1) * BEATS + SLIDES;
  const tell = {
    parks() {
      if (clock < PARKS) return;
      play('clack', { at: car, pitch: .7 });
      slid = 0;
      go('apart');
      exploded.pose(0);
      exploded.show(true);
    },
    apart(dt, called) {
      const { parts } = exploded, out = calm ? 0 : allOut();
      parts.forEach((part, i) => { part.k = calm ? .8 : smooth(LEAVES + i * BEATS, LEAVES + i * BEATS + SLIDES, clock); });                         // for those who prefer less motion it is a picture from the manual, at once
      while (slid < parts.length && clock > LEAVES + slid * BEATS) { if (slid % 3 === 0) play('slideup', { at: car, pitch: .7 + slid * .035, volume: .4 }); slid++; }
      const floats = calm ? 0 : .025 * Math.sin((clock - out) * 1.5) * smooth(out, out + 1, clock);
      exploded.pose(HANGS * (calm ? 1 : smooth(LEAVES, out, clock)) + floats, calm ? 0 : smooth(out - .4, out + 1.6, clock) * 2 * Math.PI);
      if (called || clock > Math.max(out + STAYS, touched + LONGER)) sendHome(called || calm);
    },
    home(dt, called) {
      if (called && !homes.hurry) sendHome(true);
      const lasts = Math.max(...homes.map(({ lands }) => lands));
      exploded.parts.forEach((part, i) => {
        const one = homes[i];
        part.k = one.was * (1 - clamp((clock - one.flies) / (one.lands - one.flies)) ** 2.2);
        if (clock < one.lands || one.heard) return;
        one.heard = true;
        landed++;
        jolt.push(1.4);
        play('clack', { at: car, pitch: i ? .8 + landed * .035 : .6, volume: i ? .6 : 1 });
      });
      exploded.pose(HANGS * (1 - smooth(0, lasts, clock)) + jolt.step(dt, 0) * .04);
      if (clock < lasts) return;
      exploded.show(false);
      jolt.push(-6);
      go('whole');
    },
    whole(dt, called) {
      const flat = calm ? 0 : jolt.step(dt, 0), [from, to] = SHAKES;
      stage.carModel.shape(1 - flat * .3, 1 + flat, 1 - flat * .2);
      shaken = calm ? 0 : .055 * Math.sin(clock * 46) * smooth(from, from + .1, clock) * (1 - smooth(to - .25, to, clock));
      if (!screw.visible && clock > (called ? .15 : LOSES)) drop();
      if (called && screw.visible || clock > OVER) end();
    },
  };

  return {
    /** What a finger finds while everything hangs in the air. */
    get things() {
      if (phase !== 'apart' || !calm && clock < allOut() * .8) return [];
      return exploded.names.map(({ says, at }) => ({ at, r: .42, stays: true, label: says, touch() { touched = clock; play('note', { at, pitch: 1 + (at.y - car.y) * .25, volume: .8 }); } }));
    },
    /** opened: for how many seconds the garage has been open, below 0 if it is not. */
    tick(dt, opened) {
      const near = gap();
      if (!asked && near < LOADS) load().catch(error => console.error('The car stays in one piece.', error));
      if (falls) fall(dt);
      if (!exploded) return;
      if (!ready && near < LOADS && !car.held) ready = exploded.work();
      clock += dt;
      if (phase) { tell[phase](dt, clock > .5 && (hands.gas > .3 || hands.brake > .3 || Math.abs(hands.steer) > .5) || phase !== 'apart' && (hands.gas > .3 || hands.brake > .3)); return; }
      if (near > INSIDE + 1.5) armed = true;
      stood = near < INSIDE && turned() < TURNED && Math.abs(car.speed) < .3 && !car.held && !car.carried ? stood + dt : 0;
      if (ready && armed && stood > STANDS && opened > LOOKS && !chase.watches) park();
    },
    rest() { if (phase) drive.free(); },
  };
}
