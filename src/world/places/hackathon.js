import { distance as roadMeter } from '../route.js';
// The eighth chapter, see art/chapters/places/hackathon.py: a hall full of people who have nine minutes left. Row by row their screens go out, and then every lamp as far as one can see, until one laptop is
// all the light there is. It asks one thing. Whoever taps, or waits, gets it back: the rows, the stage, and then everything at once. People, cup and billboard change by themselves, see ../acts.js. Here is the
// power, what the two screens show (../screens.js), what one hears of it, and what answers. And 130 meters earlier there is one lit billboard in the dark, long before anything else has any paint.
import { makeCalendar } from './calendar.js';
import { mountAward } from './award.js';
import * as T from 'three';
import { SCREENS } from '../screens.js';

const RING = 'hackathon';
const STUCK = 1.45, FAILS = 1.8, CLOCK = 2.5, CUT = 2.62, DARK = 2.9, ASKS = 3.2, STEADY = 4.75, PRESS = 6, BACK = 6.1, STAGE = 7, BOOKS = 7.95, CUP = 8.55, LIGHT = 8.6, OVER = 9.5;      // seconds after the stop, see hackathon.py
const FLICKERS = [[2.42, 2.46], [2.53, 2.58]], FLOOD = .55;                // seconds: the lamps warn before they go, and so long the light takes to the horizon when it comes back
const ROWS = [10.9, 3], PACE = [.75, .7];              // meters behind the laptop: where the last row begins, and before the first one. Seconds from one to the other when they go out, and when they come back
const FAR = 170, HALF = .6;                            // meters: there is no lamp farther away. How dark it gets in a flicker
const NOTES = [0, 4, 7, 12], STRIDE = 1.95;            // half tones: every row that comes back is a note higher, and each one that goes out was lower than the last. Meters between two rows
const PAPER = [1, .74, .42, 9.5], WIDE = [.80, .88, 1, 21];                // the light of the laptop, and that of the screen above the stage: color, and how far it reaches in meters
const BOARD = [roadMeter(932), roadMeter(1050)], ROUND = 9, SWITCH = .13, FLARE = 2.6;               // road meters between which the billboard is the only thing there is, so many meters around it. Seconds from one of its lamps to the next, and how much brighter one burns then
const HARD = 4.6, FAST = 6, EXIT = [roadMeter(1036), roadMeter(1070)];       // m/s2, m/s and road meters: who brakes like that there has seen it too late
const BUSYDAYS = 2.6, FREE = [8, 20, 3, 13];           // seconds that a call on the big screen takes when somebody asks for one, and the days that are left for it
const WAITS = 55, BUSY = 600, LEAVES = 2.5;            // seconds: the clock on the wall counts from ten minutes on, and from there again as long as nobody has come. Meters: who is so far from the ring has driven on
const AFTER = 99;                                      // seconds: when everything has happened
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t), ramp = (t, from, long) => smooth(clamp((t - from) / long)), mix = (a, b, t) => a + (b - a) * t, up = half => 2 ** (half / 12);

export function create(world) {
  const { car, drive, place, play, look, calm, cue, clock, hand, spot, sound, sees } = world;
  const calendar = makeCalendar(world);
  mountAward(world);
  const time = clock.since(RING, 'ring', true), laptop = spot('laptop'), deep = spot('deep'), stage = spot('stage'), middle = spot('middle'), screen = spot('screen'), shelf = spot('case'), prize = spot('winner');
  // The post is on the hillside but the catwalk and its four lamps hang
  // into the camera's path as it swings round the next bend.
  world.chase.overhead(world.road.nearest(prize.x, prize.z).s + 2, prize.y - 3.5, 3.2);
  const into = new T.Vector3().subVectors(deep, laptop).setY(0).normalize(), glow = laptop.clone().addScaledVector(into, -.45).add(new T.Vector3(0, .12, 0)), row = i => laptop.clone().addScaledVector(into, 4 + i * STRIDE);
  const people = [hand('sit'), hand('stand')], prizes = [hand('third')], speaker = [hand('last')];
  const board = spot('board'), lamps = place.lamps.filter(({ p }) => p.distanceTo(board) < 7).sort((a, b) => a.p.x - b.p.x);
  let pressed = false, eager = false, lit = false, silent = false, settled = false, began = 0, went = -1, seen = false, shown = false, flares = -9, call = -9, calls = 0, fast = 0, brakes = 0;

  // ---------------------------------------------------------------- power

  /** Who has power at second t, as look.power wants it, or null for everybody. */
  function grid(t) {
    if (t < FAILS || t > LIGHT + FLOOD) return null;
    if (calm) return { into, much: ramp(t, CLOCK, .8) * (1 - ramp(t, STAGE, .8)) };                      // one soft change down and one up
    const flicker = FLICKERS.some(([a, b]) => t > a && t < b);
    const lamps = t < CUT ? flicker ? 0 : FAR : t < LIGHT ? FAR * (1 - clamp((t - CUT) / (DARK - CUT))) ** 3 : FAR * clamp((t - LIGHT) / FLOOD) ** 2;
    const screens = t < DARK ? mix(...ROWS, clamp((t - FAILS) / PACE[0])) : t < LIGHT ? mix(ROWS[1], ROWS[0], clamp((t - BACK) / PACE[1])) : FAR;
    return { into, much: flicker ? HALF : 1, lamps, screens };
  }
  /** The light of whatever still shines: the laptop, and then the screen above the stage. */
  function shines(t) {
    const own = ramp(t, calm ? CLOCK : CUT, .5) * (1 - ramp(t, STAGE - .1, .1)), wide = ramp(t, STAGE, .3) * (1 - ramp(t, LIGHT, .5)), on = t < LIGHT + 1 && (own > 0 || wide > 0);
    if (own > 0 && on) look.flame?.(glow, own * (pressed || t > PRESS ? 1.25 : 1.05 + .10 * Math.sin(began * 5)), PAPER); else if (on) look.flame?.(stage, .95 * wide, WIDE);
    if (!on && lit) look.flame?.(null);
    lit = on;
  }

  // ---------------------------------------------------------------- the one laptop

  const waits = t => t >= CLOCK && t < LIGHT && Math.abs(clock.s - clock.meter(RING)) < LEAVES;
  /** Somebody presses the button. It goes down at once, and what comes then waits until the camera has come to rest. */
  function press() {
    const t = time();
    if (pressed || t >= PRESS) return;
    if (t < ASKS) { eager = true; return; }
    pressed = true; went = began;
    play('clack', { at: laptop, volume: .8, pitch: 1.2 });
  }
  function hurries(t) {
    if (t < 0 || t > LIGHT) { eager = pressed = false; return; }
    // During the brief edit the car takes the exit behind the camera.
    // Its speed mustn't trigger the early floodlight or its sound.
    if (clock.cinema === 'short') return;
    if (eager && t > ASKS + .3) { eager = false; press(); }
    if (pressed && t < PRESS && t > STEADY && began - went > .3) clock.hurry(RING, PRESS);
    if (t > CUT && Math.abs(car.speed) > 1 && Math.abs(clock.s - clock.meter(RING)) > LEAVES) { clock.hurry(RING, LIGHT); play('floodlight', { at: middle, volume: .7 }); }    // nobody has to drive on in the dark
  }

  /** After the win everybody may see how it works: a tap, somebody calls, and one more day is taken. */
  function demo() { if (began - call < BUSYDAYS) return; call = began; calls++; play('rings', { at: screen, volume: .6 }); }

  /** What both screens show. */
  function screens(t, dt) {
    const s = SCREENS, on = t >= STAGE, late = t - STAGE;
    s.left = t < 0 ? BUSY - began % WAITS : Math.max(s.left - dt, 1);
    s.hall = t < CLOCK ? 'clock' : on ? 'medbook' : 'off';
    s.talks = calm || !on || t > BOOKS + 1 ? 0 : ramp(t, STAGE, .2) * (1 - ramp(t, BOOKS - .25, .3));
    s.booked = on ? calm ? 1 : clamp((t - BOOKS) / .35) : 0;
    s.next = on ? calm ? 3 : clamp((t - BOOKS - .6) / 1.2) * 3 : 0;
    s.day = calls ? FREE[(calls - 1) % FREE.length] : FREE.at(-1);
    const u = began - call;
    if (u < BUSYDAYS && t > OVER) {
      const rang = s.booked = calm ? 1 : clamp((u - 1.5) / .35); s.talks = calm ? 0 : ramp(u, .35, .2) * (1 - ramp(u, 1.3, .25)); s.next = calm ? 3 : clamp((u - 1.9) / .6) * 3;
      if (rang > 0 && u - dt <= 1.5) play('booked', { at: screen });
    }
    s.press = pressed ? 1 - .5 * ramp(began, went + .16, .12) : t >= PRESS && t < BACK ? 1 : 0;
    s.laptop = t < STUCK ? 'works' : t < ASKS ? 'stuck' : pressed ? began - went < .3 ? 'again' : t < STAGE ? 'runs' : 'done' : t < BACK ? 'again' : late < 0 ? 'runs' : 'done';
  }

  // ---------------------------------------------------------------- the billboard

  /** Both boards get their paint when the car is still far away, the second one after the win, so there is one warm light in a dark drawing. And the lamps of the first come on one after the other, then and whenever somebody honks. */
  function shows(t) {
    if (t < 0) shown = false; else if (!shown && t > OVER) { shown = true; look.arrive?.('also', prize.x, prize.z, ROUND); }
    if (clock.s < BOARD[0] - 20) seen = false;
    if (!seen && clock.s > BOARD[0] && clock.s < BOARD[1]) { seen = true; look.arrive?.('also', board.x, board.z, ROUND); flares = began + .5; }
    const u = began - flares;
    if (u < 2.4) lamps.forEach((lamp, i) => { const late = u - i * SWITCH; lamp.level = late < 0 || calm ? 1 : 1 + FLARE * Math.exp(-3.4 * late); if (late >= 0 && late - (began - ticked) < 0) play('lamp', { at: lamp.p, pitch: up(NOTES[i % 4]) }); });
    else if (lamps[0]?.level !== 1) for (const lamp of lamps) lamp.level = 1;
    ticked = began;
  }
  let ticked = 0;
  const flare = () => { if (began - flares > .8) flares = began; };
  /** Whoever has seen it too late steps on the brakes, and so does the car when it drives by itself. */
  function stops(dt) {
    const v = Math.abs(car.speed), slower = dt > 0 ? (fast - v) / dt : 0;
    brakes = mix(brakes, slower, Math.min(1, dt * 9)); fast = v;
    if (brakes > HARD && v > FAST && clock.s > EXIT[0] && clock.s < EXIT[1] && began - squealed > 4) { squealed = began; play('brakes', { at: car }); }
  }
  let squealed = -9;

  // ---------------------------------------------------------------- what one hears

  if (!calm) {
    [3, 2, 1, 0].forEach((i, k) => cue(RING, FAILS + .1 + k * PACE[0] / 4, () => play('goesout', { at: row(i), pitch: up(NOTES[i]) })));
    cue(RING, CUT, () => play('blackout', { at: middle }));
  }
  cue(RING, ASKS, () => play('asks', { at: laptop }));
  cue(RING, PRESS, () => { if (!pressed) play('clack', { at: laptop, volume: .8, pitch: 1.2 }); });
  NOTES.forEach((note, i) => cue(RING, BACK + .05 + i * PACE[1] / 3.8, () => play('comesback', { at: row(i), pitch: up(note) })));
  cue(RING, STAGE, () => play('presents', { at: screen }));
  cue(RING, BOOKS, () => play('booked', { at: screen }));
  cue(RING, CUP, () => play('trophy', { at: shelf }));
  cue(RING, LIGHT, () => { play('floodlight', { at: middle }); play('applause', { at: middle }); });
  /** In the dark nobody types, and one small fan is all there is to hear. */
  function listens(t) { const quiet = !calm && t > CUT + .06 && t < OVER; if (quiet !== silent) sound?.hush(silent = quiet, quiet ? .03 : .5); sound?.still(RING, t > CUT && t < LIGHT); sound?.still('fan', !(t > CUT && t < LIGHT)); }

  // ---------------------------------------------------------------- people

  /** Nobody cheers forever. As soon as nobody looks they sit down again and work on the next thing. And for whoever prefers less motion everything changes just once. */
  function stands(t) {
    if (t < 0) settled = false; else if (t > OVER && !settled && !sees(middle, 11)) settled = true;
    for (const one of people) if (one) one.time = settled ? 0 : calm ? t < STAGE ? 0 : AFTER : null;
    if (calm) for (const one of [...prizes, ...speaker]) if (one) one.time = t < STAGE ? 0 : AFTER;
  }

  // ---------------------------------------------------------------- what answers

  const always = [calendar.thing, { at: laptop, r: .75, stays: true, touch: () => { if (waits(time())) press(); else play('key', { at: laptop }); } }, { at: board, r: 4.5, touch: flare }];
  const won = [...always, { at: screen, r: 3.4, stays: true, touch: demo }, { at: shelf, r: 1.6, stays: true, photo: 'first-place' }, { at: prize, r: 5, photo: 'billboard' }];
  drive.on('hop', () => { if (waits(time())) press(); });
  return {
    get things() { return time() > OVER ? won : always; },
    tick(dt) {
      calendar.tick(dt);
      const t = time();
      began += dt;
      if (t < 0) pressed = eager = false;                // the map has taken somebody back to before it, and everything happens once more
      hurries(t); look.power?.(laptop, grid(t)); shines(t); screens(t, dt); listens(t); stands(t); shows(t); stops(dt);
    },
    leave() { look.power?.(null); if (lit) look.flame?.(null); if (silent) sound?.hush(false, .5); lit = silent = false; },
    /** A tap anywhere, or Enter. In the dark there is only one thing to do. */
    onward() { if (!waits(time())) return false; press(); return true; },
    /** The horn. In front of the billboard its lamps answer. */
    honk() { if (waits(time())) { press(); return true; } if (Math.hypot(car.x - board.x, car.z - board.z) > 30) return false; flare(); return true; },
  };
}
