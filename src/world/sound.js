// Everything you can hear on the island: music that grows with the story, the car, the places around it, and small sounds for what you touch.
// Nothing is downloaded, every sound is worked out from numbers when it is needed. The parts are in sound/: make.js and its recipes make recordings,
// song.js is the written music, and music.js, ride.js, around.js, spots.js and paint.js play them through one mixing desk.
import { Around, nightAt, winterAt } from './sound/around.js';
import { Desk } from './sound/desk.js';
import { recordings } from './sound/ensemble.js';
import { Music } from './sound/music.js';
import { Paint } from './sound/paint.js';
import { Ride } from './sound/ride.js';
import { Shelf } from './sound/shelf.js';
import { Spots } from './sound/spots.js';

const MEMORY = 'island-sound';                         // where the browser remembers whether the visitor wants sound
const FADE = .22;                                      // seconds
const AWAY = 700;                                      // milliseconds without a picture, then the island is out of sight: scrolled away, hidden or stopped
const PATIENCE = 800;                                  // milliseconds that a browser gets to wake its audio system up
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'];
const TOUCH = { button: .10, open: .13, close: .11, turn: .12, map: .15, stamp: .28 };                 // the sounds of the interface, and how loud

const recall = () => { try { return { on: true, off: false }[localStorage.getItem(MEMORY)] ?? null; } catch { return null; } };
const remember = on => { try { localStorage.setItem(MEMORY, on ? 'on' : 'off'); } catch { /* private windows forbid it, which is fine */ } };
/** The picture calls the sound in every frame, and must go on whatever happens in here. The browser's console still hears about it. */
const safely = (work, otherwise) => (...all) => { try { return work(...all); } catch (error) { globalThis.reportError?.(error); return otherwise; } };

/**
 * context, shelf: your own, for tests.
 *
 *   info                island.json, so that sounds know where they come from. Set it as soon as it is there
 *   wanted              what the visitor chose on an earlier visit: true, false, or null if they never did. If true, sound begins with the first click or key
 *   playing             whether it can be heard now
 *   start()             begins. Has to be called from inside a click or a key press, otherwise the browser waits for the next one.
 *                       Resolves to false where there is no sound at all
 *   mute(yes)           fades out, or in again. The choice is remembered
 *   update(dt, car, where)   in every frame. car: see drive.js. where: { s: meters along the main road, far: 0 behind the car to 1 high above the island },
 *                       and if somebody knows better than the road: night, winter (0 to 1), wind
 *   play(name, { volume, pitch, pan, at, amount })   volume and pitch: 1 is as it was meant. at: a point { x, y, z } it is heard from, for what happens on
 *                       the island. pan: -1 left to 1 right, for the rest. amount: 0 to 1, for draw and paint. The names are listed under `sounds`
 *   music.reach(ids)    the car has reached a place, or several. May be called before start(), and again for the same place.
 *                       Returns the seconds until the paint should set off for 'top', else 0. 2.25 seconds later everybody plays
 *   follow(drive)       lets landings, bumps, hops and splashes be heard
 *   dispose()
 */
export function makeSound({ context: given, shelf: filled } = {}) {
  const reached = new Set();
  let info = null, context, desk, music, ride, around, spots, paint, shelf;
  let on = false, heard, seen = -AWAY, woken = 0, watch, resting, energy = 0;

  /** The first recordings are made as soon as the island is there, so that already the first click can be heard. */
  function prepare() {
    shelf ??= filled ?? new Shelf();
    shelf.ask('button', ...recordings('piano'), ...Ride.recordings.slice(0, 5), ...Around.recordings.slice(0, 2), ...Paint.recordings.slice(0, 6));
  }
  /** Builds everything. Only when it is wanted: until then there is no sound system that could use up a battery. */
  function open() {
    prepare();
    context = given ?? new AudioContext({ latencyHint: 'interactive' });
    desk = new Desk(context, shelf);
    shelf.ask(...Object.keys(TOUCH));
    music = new Music();
    music.reach([...reached]);
    music.attach(desk);
    paint = new Paint(desk, music);
    ride = new Ride(desk);
    around = new Around(desk, music, info);
    spots = new Spots(desk, music, around);
    shelf.ask(...Paint.recordings, ...Ride.recordings, ...Around.recordings, ...Spots.recordings);
    if (given) return;
    context.addEventListener('statechange', back);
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
  const back = () => { if (heard) wake(); };           // somebody else has stopped it
  const gesture = () => { back(); if (!context && recall()) sound.start(); };
  if (!given) {
    for (const event of GESTURES) addEventListener(event, gesture, { passive: true, capture: true });
    document.addEventListener('visibilitychange', settle);
  }

  // ---------------------------------------------------------------- what play() knows, besides everything in the places

  const touch = Object.entries(TOUCH).map(([name, loud]) => [name, ({ volume = 1, pitch, pan }) => desk.play(name, { volume: loud * volume, pitch, pan, hall: .12 })]);
  const sounds = {
    ...Object.fromEntries(touch),
    draw: ({ amount }) => paint.draw(amount),
    paint: ({ amount }) => paint.paint(amount),
    dawn: () => paint.dawn(),
    horn: () => ride.horn(),
  };

  const sound = {
    sounds: [...Object.keys(sounds), ...Spots.names],
    get info() { return info; },
    set info(value) { info = value; around?.settle(info); if (recall() !== false) prepare(); },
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
    update: safely((dt, car, where = {}) => {
      seen = performance.now();
      if (on && !heard) settle();
      if (!heard) return;
      const s = where.s ?? car.s ?? 0, { far = 0, night = nightAt(s), winter = winterAt(s), wind } = where, moving = Math.min(1, Math.abs(car.speed) / 3.5);
      const { x, y, z, yaw, speed, throttle = 0 } = car;
      if (!Number.isFinite(dt + x + y + z + yaw + speed + throttle + s + far + night + winter)) return;                // one broken number would stay in here for good
      energy += (moving - energy) * Math.min(1, dt / (moving > energy ? 1.5 : 4));                // the band notices that the car goes, and forgives a short stop
      ride.update(dt, car, far);
      around.update(dt, car, { s, far, night, winter, wind });
      spots.update(dt);
      music.tick(s, energy, night);
      desk.darken(night);
    }),
    play: safely((name, options = {}) => {
      const { at, volume = 1, pitch = 1, pan = 0, amount = 0, seconds = 0 } = options;
      if (!heard || !Number.isFinite(volume + pitch + pan + amount + seconds)) return;
      if (sounds[name] && !at) sounds[name](options); else spots.play(name, options);
    }),
    music: {
      reach: safely(ids => { for (const id of [ids].flat()) reached.add(id); const wait = music?.reach(ids) ?? 0; return heard ? wait : 0; }, 0),
    },
    follow(drive) { for (const event of ['land', 'hit', 'prop', 'hop', 'splash', 'rescue']) drive.on(event, safely((...facts) => { if (heard) ride[event](...facts); })); },
    dispose() {
      clearInterval(watch);
      clearTimeout(resting);
      on = heard = false;
      shelf?.dispose();
      if (given) return;
      for (const event of GESTURES) removeEventListener(event, gesture, { capture: true });
      document.removeEventListener('visibilitychange', settle);
      context?.removeEventListener('statechange', back);
      context?.close();
    },
  };
  return sound;
}
