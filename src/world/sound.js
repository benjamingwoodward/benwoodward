// Everything you can hear on the island: music that grows with the story, the car, the places around it, and small sounds for what you touch.
// There are no audio files, every sound is worked out from numbers when it is needed. The parts are in sound/: make.js and its recipes make recordings,
// song.js is the written music, and music.js, ride.js, around.js, spots.js, paint.js and film.js play them through one mixing desk. device.js looks after the sound system.
// As long as nobody wants to hear anything, there is no sound system, no recording and nothing that runs.
import { Around, nightAt, winterAt } from './sound/around.js';
import { Desk } from './sound/desk.js';
import { Device, insist, isWeak } from './sound/device.js';
import { recordings } from './sound/ensemble.js';
import { Film } from './sound/film.js';
import { Music } from './sound/music.js';
import { Paint } from './sound/paint.js';
import { Ride } from './sound/ride.js';
import { Shelf } from './sound/shelf.js';
import { Spots } from './sound/spots.js';

const MEMORY = 'island-sound';                         // where the browser remembers whether the visitor wants sound
const FADE = .22, HURRY = .025;                        // seconds. When the page is hidden there is no time to lose, a phone stops everything at once
const AWAY = 1200;                                     // milliseconds without a picture, then the island is out of sight: scrolled away or stopped
const PATIENCE = 800;                                  // milliseconds that a browser gets to wake its sound system up
const RARELY = 15000;                                  // milliseconds between two sound systems, if the device does not give anything to hear. Each of them holds up the picture for a moment
const LEAST = 2;                                       // how light it can get, see below
const TOUCH = { button: .10, open: .13, close: .11, turn: .12, map: .15, stamp: .28 };                 // the sounds of the interface, and how loud

const recall = () => { try { return { on: true, off: false }[localStorage.getItem(MEMORY)] ?? null; } catch { return null; } };
const remember = on => { try { localStorage.setItem(MEMORY, on ? 'on' : 'off'); } catch { /* private windows forbid it, which is fine */ } };
/** The picture calls the sound in every frame, and must go on whatever happens in here. The browser's console still hears about it. */
const safely = (work, otherwise) => (...all) => { try { return work(...all); } catch (error) { globalThis.reportError?.(error); return otherwise; } };
/** For tests: a sound system that needs no care. */
const steady = context => ({ context, runs: true, wake() {}, sleep() {}, close() {} });

/**
 * light: 0 everything, 1 for a phone or a slow computer: smaller recordings and fewer players in the crowd, 2 as little as possible. It gets lighter by
 * itself if the device cannot keep up. context, shelf: your own, for tests.
 *
 *   info                island.json, so that sounds know where they come from. Set it as soon as it is there
 *   wanted              what the visitor has chosen, also on an earlier visit: true, false, or null if they never did
 *   playing             whether something can be heard now
 *   start()             begins. Has to be called from inside a click or a key press, otherwise the browser waits for the next one.
 *                       Resolves to false where there is no sound at all
 *   mute(yes)           fades out, or in again. The choice is remembered
 *   update(dt, car, where)   in every frame. car: see drive.js. where: { s: meters along the main road, far: 0 behind the car to 1 high above the island },
 *                       and if somebody knows better than the road: night, winter (0 to 1), wind. afloat: 1 while the sea carries the car
 *   film(t, camera)     before update(), in every picture of the film of the first flight. t: its seconds so far. Whoever stops calling it has ended the film
 *   play(name, { volume, pitch, pan, at, amount })   volume and pitch: 1 is as it was meant. at: a point { x, y, z } it is heard from, for what happens on
 *                       the island. pan: -1 left to 1 right, for the rest. amount: 0 to 1, for draw and paint. The names are listed under `sounds`
 *   hush(yes, soft)     the music goes silent, while everything else is still heard, or comes back within a second. The visitor's choice stays as it is. soft: how gently, in seconds
 *   still(place, yes)   the machines of this place do not run yet, or they do
 *   shelter(share)      so much of the wind is still heard, 0 to 1
 *   rest(yes)           the motor is off while the car stands
 *   lower(yes)          the horn is ashamed of itself, because somebody drives beside a church
 *   music.reach(ids)    the car has reached a place, or several. May be called before start(), and again for the same place.
 *                       Returns the seconds until the paint should set off for 'observatory', else 0. 2.25 seconds later everybody plays
 *   follow(drive)       lets landings, bumps, hops and splashes be heard
 *   dispose()
 */
export function makeSound({ context: given, shelf = null, light = isWeak() ? 1 : 0 } = {}) {
  const reached = new Set();
  const quietly = new Set();                             // places whose machines do not run yet
  let info = null, device, desk, music, ride, around, spots, paint, film, sheltered = 1, lowered = false, parked = false;
  let choice = recall(), on = false, hushed = false, heard = null, seen = -AWAY, opened = -RARELY, woken = 0, resting, energy = 0;
  let forecast;

  /** Builds everything. A phone only allows sound inside of a touch, so that comes first. The recordings and the notes may take their time. */
  function open() {
    opened = performance.now();
    device = given ? steady(given) : new Device({ light, tick: settle, wrong, lost });
    device.wake();
    shelf ??= new Shelf();
    shelf.light = light > 0;
    shelf.ask('button', ...recordings('piano', light), ...Film.recordings(light), ...Ride.recordings.slice(0, 5), ...Around.recordings.slice(0, 2), ...Paint.recordings.slice(0, 6));
    desk = new Desk(device.context, shelf, light);
    music = new Music();
    music.reach([...reached]);
    music.attach(desk);
    if (hushed) music.hush(true);
    paint = new Paint(desk, music);
    ride = Object.assign(new Ride(desk), { rests: parked });
    around = new Around(desk, music, info, quietly);
    spots = new Spots(desk, music, around);
    film = new Film(desk, music);
    shelf.plan(...Object.keys(TOUCH), ...Paint.recordings, ...Ride.recordings, ...Around.recordings, ...Spots.recordings);
  }
  function close() {
    clearTimeout(resting);
    device?.close();
    device = heard = null;
  }
  /** Everything anew. The recordings are still there, and the music goes on with its next breath. */
  function reopen() {
    close();
    try { open(); settle(); } catch { close(); }
  }
  /** The device does not give anything to hear any more. */
  function lost() { if (performance.now() - opened > RARELY) reopen(); }
  /** It cannot keep up, or plays at the wrong speed. */
  function wrong() { if (light < LEAST) { light++; reopen(); } }

  // ---------------------------------------------------------------- on and off

  /** Fades to where the volume should be now. Once nothing can be heard, everything stops: the clockwork, the sound system and the worker that makes recordings. */
  function settle() {
    const hidden = !!globalThis.document?.hidden, audible = on && !hidden && performance.now() - seen < AWAY;
    if (!device || audible === heard) return;
    const seconds = hidden ? HURRY : FADE;
    heard = audible;
    clearTimeout(resting);
    desk.ease(desk.volume.gain, audible ? 1 : 0, seconds);
    if (audible) { woken = performance.now(); shelf.reopen(); device.wake(); }
    else resting = setTimeout(() => { device.sleep(); shelf.close(); }, seconds * 6000);
  }
  /** Without a clock that runs, nothing may be written down for later: it would all come at once. */
  const live = () => heard && device.runs;

  // ---------------------------------------------------------------- what play() knows, besides everything in the places

  const touch = Object.entries(TOUCH).map(([name, loud]) => [name, ({ volume = 1, pitch, pan }) => desk.play(name, { volume: loud * volume, pitch, pan, hall: .12 })]);
  const sounds = {
    ...Object.fromEntries(touch),
    draw: ({ amount }) => paint.draw(amount),
    paint: ({ amount }) => paint.paint(amount),
    dawn: () => paint.dawn(),
    horn: () => (lowered ? spots.play('hushed') : ride.horn()),
  };
  const placed = new Set(Spots.names);                     // these can also be heard from somewhere on the island

  const sound = {
    sounds: [...Object.keys(sounds), ...Spots.names],
    get info() { return info; },
    set info(value) { info = value; around?.settle(info); },
    get wanted() { return choice; },
    get playing() { return on && !!device && (!heard || device.runs || performance.now() - woken < PATIENCE); },
    async start() {
      if (choice === false) insist(true);
      try { if (device) device.wake(); else open(); } catch { close(); return false; }
      on = true;
      remember(choice = true);
      woken = performance.now();
      settle();
      return true;
    },
    mute(yes) {
      if (!yes) return void sound.start();
      on = false;
      remember(choice = false);
      insist(false);
      settle();
    },
    update: safely((dt, car, where = {}) => {
      seen = performance.now();
      if (on && !heard) settle();
      if (!live()) return;
      const s = where.s ?? car.s ?? 0, { far = 0, night = nightAt(s), winter = winterAt(s), wind, afloat = 0 } = where, moving = Math.min(1, Math.abs(car.speed) / 3.5);
      const { x, y, z, yaw, speed, throttle = 0 } = car;
      if (!Number.isFinite(dt + x + y + z + yaw + speed + throttle + s + far + night + winter)) return;                // one broken number would stay in here for good
      energy += (moving - energy) * Math.min(1, dt / (moving > energy ? 1.5 : 4));                // the band notices that the car goes, and forgives a short stop
      const scene = film.play(car);
      ride.update(dt, car, scene?.car ?? far);
      around.update(dt, scene?.ear ?? car, { s, far: scene?.far ?? far, night, winter, wind: scene?.wind ?? wind, sheltered, afloat, storm: scene ? null : forecast?.(s) });
      spots.update(dt);
      if (!scene) spots.near(s);
      music.tick(s, energy, night);
      desk.furnish(night);
    }),
    film: safely((t, camera, scene) => { if (live()) film.show(t, camera, scene); }),
    /** Seconds until the next beat of the music, or null while there is none. */
    get beat() { return device && live() ? music.wait : null; },
    play: safely((name, options = {}) => {
      const { at, volume = 1, pitch = 1, pan = 0, amount = 0, seconds = 0 } = options;
      if (!live() || !Number.isFinite(volume + pitch + pan + amount + seconds)) return;
      if (sounds[name] && !(at && placed.has(name))) sounds[name](options); else spots.play(name, options);
    }),
    hush: safely((yes, soft) => { hushed = !!yes; music?.hush(hushed, soft); }),
    still(place, yes) { if (yes) quietly.add(place); else quietly.delete(place); },
    shelter(share = 1) { sheltered = share; },
    weather(read) { forecast = read; },
    lower(yes) { lowered = yes; },
    rest(yes) { parked = !!yes; if (ride) ride.rests = parked; },
    music: {
      reach: safely(ids => { for (const id of [ids].flat()) reached.add(id); const wait = music?.reach(ids) ?? 0; return live() ? wait : 0; }, 0),
    },
    follow(drive) { for (const event of ['land', 'hit', 'prop', 'hop', 'splash', 'rescue']) drive.on(event, safely((...facts) => { if (live()) ride[event](...facts); })); },
    dispose() {
      on = false;
      close();
      shelf?.dispose();
    },
  };
  return sound;
}
