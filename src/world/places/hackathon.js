// The eighth chapter, see art/chapters/places/hackathon.py: a hall full of people who have nine minutes left. Row by row their screens go out, and then every lamp as far as one can see, until one laptop is
// all the light there is. It asks one thing. Whoever taps, or waits, gets it back: the rows, the stage, and then everything at once. People, cup and billboard change by themselves, see ../acts.js. Here is the
// power, what the two screens show (../screens.js), what one hears of it, and what answers.
import * as T from 'three';
import { SCREENS } from '../screens.js';

const RING = 'hackathon';
const STUCK = 1.45, FAILS = 1.8, CLOCK = 2.5, CUT = 2.62, DARK = 2.9, ASKS = 3.2, STEADY = 4.75, PRESS = 6, BACK = 6.1, STAGE = 7, BOOKS = 7.95, CUP = 8.55, LIGHT = 8.6, OVER = 9.5;      // seconds after the stop, see hackathon.py
const FLICKERS = [[2.42, 2.46], [2.53, 2.58]], FLOOD = .55;                // seconds: the lamps warn before they go, and so long the light takes to the horizon when it comes back
const ROWS = [10.9, 3], PACE = [.75, .7];              // meters behind the laptop: where the last row begins, and before the first one. Seconds from one to the other when they go out, and when they come back
const FAR = 170, HALF = .6;                            // meters: there is no lamp farther away. How dark it gets in a flicker
const NOTES = [0, 4, 7, 12], STRIDE = 1.95;            // half tones: every row that comes back is a note higher, and each one that goes out was lower than the last. Meters between two rows
const PAPER = [1, .74, .42, 9.5], WIDE = [1, .86, .66, 25];                // the light of the laptop, and that of the screen above the stage: color, and how far it reaches in meters
const WAITS = 55, BUSY = 600, LEAVES = 2.5;            // seconds: the clock on the wall counts from ten minutes on, and from there again as long as nobody has come. Meters: who is so far from the ring has driven on
const AFTER = 99;                                      // seconds: when everything has happened
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = t => t * t * (3 - 2 * t), ramp = (t, from, long) => smooth(clamp((t - from) / long)), mix = (a, b, t) => a + (b - a) * t, up = half => 2 ** (half / 12);

export function create({ car, drive, play, look, calm, cue, clock, hand, spot, sound, sees }) {
  const time = clock.since(RING, 'ring', true), laptop = spot('laptop'), deep = spot('deep'), stage = spot('stage'), middle = spot('middle'), screen = spot('screen'), shelf = spot('case');
  const into = new T.Vector3().subVectors(deep, laptop).setY(0).normalize(), glow = laptop.clone().addScaledVector(into, -.45).add(new T.Vector3(0, .12, 0)), row = i => laptop.clone().addScaledVector(into, 4 + i * STRIDE);
  const people = [hand('sit'), hand('stand')], prizes = [hand('third')], speaker = [hand('last')];
  let pressed = false, eager = false, lit = false, silent = false, settled = false, began = 0, went = -1;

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
    if (own > 0 && on) look.flame?.(glow, own * (pressed || t > PRESS ? 1.25 : 1.05 + .10 * Math.sin(began * 5)), PAPER); else if (on) look.flame?.(stage, 1.5 * wide, WIDE);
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
    if (eager && t > ASKS + .3) { eager = false; press(); }
    if (pressed && t < PRESS && t > STEADY && began - went > .3) clock.hurry(RING, PRESS);
    if (t > CUT && Math.abs(car.speed) > 1 && Math.abs(clock.s - clock.meter(RING)) > LEAVES) clock.hurry(RING, LIGHT);         // nobody has to drive on in the dark
  }

  /** What both screens show. */
  function screens(t, dt) {
    const s = SCREENS, on = t >= STAGE, late = t - STAGE;
    s.left = t < 0 ? BUSY - began % WAITS : Math.max(s.left - dt, 1);
    s.hall = t < CLOCK ? 'clock' : on ? 'medbook' : 'off';
    s.talks = calm || !on || t > BOOKS + 1 ? 0 : ramp(t, STAGE, .2) * (1 - ramp(t, BOOKS - .25, .3));
    s.booked = on ? calm ? 1 : clamp((t - BOOKS) / .35) : 0;
    s.next = on ? calm ? 3 : clamp((t - BOOKS - .6) / 1.2) * 3 : 0;
    s.press = pressed ? 1 - .5 * ramp(began, went + .16, .12) : t >= PRESS && t < BACK ? 1 : 0;
    s.laptop = t < STUCK ? 'works' : t < ASKS ? 'stuck' : pressed ? began - went < .3 ? 'again' : t < STAGE ? 'runs' : 'done' : t < BACK ? 'again' : late < 0 ? 'runs' : 'done';
  }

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

  drive.on('hop', () => { if (waits(time())) press(); });
  return {
    things: [{ at: laptop, r: .75, stays: true, touch: () => { if (waits(time())) press(); else if (time() > OVER || time() < 0) play('key', { at: laptop }); } }],
    tick(dt) {
      const t = time();
      began += dt;
      hurries(t); look.power?.(laptop, grid(t)); shines(t); screens(t, dt); listens(t); stands(t);
    },
    leave() { look.power?.(null); if (lit) look.flame?.(null); if (silent) sound?.hush(false, .5); lit = silent = false; },
    /** A tap anywhere, or Enter. In the dark there is only one thing to do. */
    onward() { if (!waits(time())) return false; press(); return true; },
    honk() { if (!waits(time())) return false; press(); return true; },
  };
}
