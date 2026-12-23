// Everything you can hear on the island: music that grows with the story, the car, the places around it, and small sounds for what you touch.
// Nothing is downloaded, every sound is worked out from numbers when it is needed. The parts are in sound/: make.js and its recipes make recordings,
// score.js is the written music, and music.js, ride.js, around.js and paint.js play them through one mixing desk.
import { Around } from './sound/around.js';
import { Desk } from './sound/desk.js';
import { Music } from './sound/music.js';
import { Paint } from './sound/paint.js';
import { Ride } from './sound/ride.js';
import { Shelf } from './sound/shelf.js';

const MEMORY = 'island-sound';                         // where the browser remembers whether the visitor wants sound
const FADE = .22;                                      // seconds
const AWAY = 700;                                      // milliseconds without a picture, then the island is out of sight: scrolled away, hidden or stopped
const PATIENCE = 800;                                  // milliseconds that a browser gets to wake its audio system up
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
const TOUCH = { button: .10, open: .13, close: .11, turn: .12, map: .15, stamp: .28 };                 // the sounds of the interface, and how loud

const recall = () => { try { return { on: true, off: false }[localStorage.getItem(MEMORY)] ?? null; } catch { return null; } };
const remember = on => { try { localStorage.setItem(MEMORY, on ? 'on' : 'off'); } catch { /* private windows forbid it, which is fine */ } };

/**
 * context, shelf: your own, for tests.
 *
 *   info                island.json, so that sounds know where they come from. Set it as soon as it is there
 *   wanted              what the visitor chose on an earlier visit: true, false, or null if they never did. If true, sound begins by itself with the first click or key
 *   playing             whether it can be heard now
 *   start()             begins. Has to be called from inside a click or a key press, otherwise the browser waits for the next one. Resolves to false where there is no sound at all
 *   mute(yes)           fades out, or in again. The choice is remembered
 *   update(dt, car, where)   in every frame. car: see drive.js. where: { s: meters along the main road, far: 0 behind the car to 1 high above the island },
 *                       and if somebody knows better than the road: night, winter (0 to 1), wind
 *   play(name, { volume, pitch, pan, at, amount })   at: a point { x, y, z } it is heard from. The names are listed under `sounds`.
 *                       draw and paint take an amount from 0 to 1. bloom returns the seconds until the fullest moment
 *   music.reach(ids)    the car has reached a place, or several. May be called before start(), and again for the same place. Returns the seconds until the fullest moment for 'top', else 0
 *   follow(drive)       lets landings, bumps, hops and splashes be heard
 *   dispose()
 */
export function makeSound({ context: given, shelf: filled } = {}) {
  const reached = new Set();
  let info = null, context, desk, music, ride, around, paint, shelf, car = null;
  let on = false, heard, seen = -AWAY, woken = 0, watch, resting, energy = 0;

  /** Builds everything. Only when it is wanted: until then the island costs nothing. */
  function open() {
    context = given ?? new AudioContext({ latencyHint: 'interactive' });
    shelf = filled ?? new Shelf();
    desk = new Desk(context, shelf);
    shelf.ask(...Object.keys(TOUCH));
    music = new Music();
    music.reach([...reached]);
    music.attach(desk);
    paint = new Paint(desk, music);
    ride = new Ride(desk);
    around = new Around(desk, music, info);
    shelf.ask(...Ride.recordings.slice(0, 6), ...Around.recordings.slice(0, 4), ...Paint.recordings, ...Ride.recordings, ...Around.recordings);
    if (given) return;
    context.addEventListener('statechange', wake);
    watch = setInterval(settle, 250);
  }

  // ---------------------------------------------------------------- on and off

  /** Phones take the sound away for a call or a locked screen, and some only give it back after a touch. */
  function wake() {
    if (on && context && context.state !== 'running' && context.state !== 'closed') context.resume?.().catch(() => { /* then with the next touch */ });
  }
  /** Fades to where the volume should be now. Once nothing can be heard, the clockwork stops. */
  function settle() {
    const audible = on && performance.now() - seen < AWAY && !globalThis.document?.hidden;
    if (!context || audible === heard) return;
    heard = audible;
    clearTimeout(resting);
    if (audible) { woken = performance.now(); wake(); }
    desk.ease(desk.volume.gain, audible ? 1 : 0, FADE);
    if (!audible && !given) resting = setTimeout(() => context.suspend(), FADE * 6000);
  }
  const gesture = () => { if (on) { if (heard) wake(); } else if (!context && recall()) sound.start(); };
  if (!given) {
    for (const event of GESTURES) addEventListener(event, gesture, { passive: true, capture: true });
    document.addEventListener('visibilitychange', settle);
  }

  // ---------------------------------------------------------------- everything that play() knows

  const touch = Object.entries(TOUCH).map(([name, loud]) => [name, ({ volume = 1, ...options }) => desk.play(name, { hall: .12, ...options, volume: loud * volume })]);
  const sounds = {
    ...Object.fromEntries(touch),
    draw: ({ amount }) => paint.draw(amount),
    paint: ({ amount }) => paint.paint(amount),
    bloom: () => music.lift(1),
    horn: () => ride.horn(),
    bell: ({ volume = 1, ...options }) => desk.play('bell:59', { hall: .8, ...options, volume: .30 * volume, to: desk.world }),
    /** The finish line: paper streamers pop, and the people cheer. */
    finish({ volume = 1, ...options }) {
      const { now } = desk, common = { ...options, to: desk.world, hall: .3 };
      [0, .09, .31].forEach((late, i) => desk.play('parcel', { ...common, when: now + late, volume: .30 * volume, pitch: 1.7 + i * .2, pan: i - 1 }));
      desk.play('leaves', { ...common, when: now + .08, volume: .16 * volume, pitch: 1.25, rise: .1, fall: 1.6, seconds: .5 });
      desk.play('market', { ...common, when: now + .1, volume: .55 * volume, pitch: 1.3, rise: .5, fall: 2.2, seconds: 1.7 });
    },
  };

  const sound = {
    sounds: Object.keys(sounds),
    get info() { return info; },
    set info(value) { info = value; around?.settle(info); },
    get wanted() { return recall(); },
    get playing() { return on && !!context && (!heard || context.state === 'running' || performance.now() - woken < PATIENCE); },
    async start() {
      try { if (!context) open(); } catch { return false; }
      on = true;
      remember(true);
      wake();                                          // inside the click, even if there is no picture yet
      settle();
      return true;
    },
    mute(yes) {
      if (!yes) return void sound.start();
      on = false;
      remember(false);
      settle();
    },
    update(dt, state, where = {}) {
      car = state;
      seen = performance.now();
      if (on && !heard) settle();
      if (!heard) return;
      const s = where.s ?? car.s ?? 0, moving = Math.min(1, Math.abs(car.speed) / 3.5);
      energy += (moving - energy) * Math.min(1, dt / (moving > energy ? 1.5 : 4));                // the band notices that the car goes, and forgives a short stop
      ride.update(dt, car, where.far);
      around.update(dt, car, { ...where, s });
      music.tick(s, energy, where.night ?? 0);
    },
    play(name, options = {}) {
      if (!heard || !sounds[name]) return 0;
      const { at, ...rest } = options;
      if (at && car) {                                 // further away means quieter, duller, and more of the room
        const [distance, pan] = around.bearing(at.x, at.z, at.y);
        Object.assign(rest, { pan, volume: (rest.volume ?? 1) / (1 + distance / 14), dull: 9000 / (1 + distance / 16) });
      }
      const seconds = sounds[name](rest);
      return typeof seconds === 'number' ? seconds : 0;
    },
    music: {
      reach(ids) { for (const id of [ids].flat()) reached.add(id); return music?.reach(ids) ?? 0; },
    },
    follow(drive) { for (const event of ['land', 'hit', 'prop', 'hop', 'splash', 'rescue']) drive.on(event, (...facts) => { if (heard) ride[event](...facts); }); },
    dispose() {
      clearInterval(watch);
      clearTimeout(resting);
      on = heard = false;
      shelf?.dispose();
      if (given) return;
      for (const event of GESTURES) removeEventListener(event, gesture, { capture: true });
      document.removeEventListener('visibilitychange', settle);
      context?.removeEventListener('statechange', wake);
      context?.close();
    },
  };
  return sound;
}
