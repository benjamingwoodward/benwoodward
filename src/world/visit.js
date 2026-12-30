import { projection } from './voyage/projection.js';
// The visit: the island from the air, down to the car, along the road from chapter to chapter, and up again at the summit.
// Everything that changes the course of it goes through here, so the picture, the interface, the hands and the sound always agree.
//
// The states, as the interface knows them (ui/hud.js):
//   loading   the sheet shows a line drawing         fly    the camera is on its way to the car
//   island    seen from the air, ready to drive      drive  behind the car
//   end       the drive is over: first the last ring once more, then the whole island from the air
//
// The island itself is a drawing too, and looks just like the one on the sheet when it takes its place. Paint comes only where somebody drives.
import { opening, START } from '../data/chapters.ts';
import { finds } from '../data/finds.ts';
import { makeArrival } from './arrival.js';
import { across, down, shotOf } from './flights.js';
import { LANE } from './island.js';
import { RISES } from './look/drawing/rise.js';
import { ageAt, story } from './story.js';
import { passport } from './passport.js';
import { makeTouch } from './touch.js';

const SPOT = 7, PAINTED = 38;                          // meters around the car that are painted before anybody drives, and around each ring where the visitor was
const PATIENCE = 60000, HURRY = 4000;                  // milliseconds that the drawing of the page waits for what is still loading: usually, as long as somebody looks at it, and once somebody wants to drive
const DRIVE = /^(Arrow\w+|Key[WASD])$/;                // the keys that drive
const BEGIN = { island: /^(Arrow\w+|Key[WASD]|PageDown)$/, end: /^(Arrow(Up|Left|Right)|Key[WAD])$/ };                   // and those that begin the drive. On the first screen whatever somebody does means that, also what usually scrolls
const PULL = 24;                                       // pixels to pull on the picture with a finger, for the same
const TAPS = ['touch', 'mouse'];                       // two quick taps on the island begin the flight, so they do not end it
const LOST = .6, PATIENT = 8;                          // seconds at rest until the visitor is told how to drive, and until the car sets off by itself, if that is of no use to them
const KNOWS = 25;                                      // meters by hand after which they know how. One push brings the car 7 meters forward, and whoever gave it may still wonder what to do
const ROLL = 60;                                       // pixels to turn the mouse wheel until that means "go on"
const TWICE = 600;                                     // milliseconds between two taps that both count in the flight. Two quick ones belong together
const TOLD = 6;                                        // seconds that the hint stays that tells how to take the wheel back
const HOME = 9;                                        // meters around the start of the road that belong to the driveway
const GREETS = 1.5;                                    // seconds before its end the first flight comes to the Defender
const LEAVES = .72;                                    // seconds before its end from which on nobody has to skip a flight any more
const DRAWS = 9;                                       // seconds after the last words begin: a pen starts to draw the next island, while the camera comes to rest
const STAYS = 3.8;                                     // seconds that the view of the last ring stays with the last words, until the camera rises
const NOTHING = { steer: 0, gas: 0, brake: 0, hop: false, horn: false };                   // hands off
const FIT = .3;                                        // seconds after a change of the window in which the camera is at its new place at once
const CRAWL = .05;                                     // m/s: slower than this the car stands
const CHANGES = .5;                                    // m/s: so slow is it between two gears
const LIVELY = 15;                                     // seconds at a ring in which things still move so much that every picture counts
const NEAR = 16, FAR = 80;                             // meters from the camera to the car when the island begins to sound far away, and when it does completely. On the road it is never more than 16
const summit = story.at(-1);

const pause = ms => new Promise(done => setTimeout(done, ms));
const share = v => (v > 0 ? Math.min(v, 1) : 0);

/**
 * canvas: the picture. hud, input, sound, tale, screen, clock: see ui/hud.js, input.js, sound.js, story.js, screen.js and clock.js.
 * calm: the visitor prefers less motion. rides: they have come to watch, so the car drives by itself from the first landing on, see shortcuts.js.
 */
export function makeVisit({ canvas, hud, input, sound, tale, screen, clock, calm, rides }) {
  let island = null, film = null, touch = null, state = 'loading', free = hud.free(), shade = {}, age = -1, reading = false, charted = false, acts = false;
  let still = 0, driven = 0;                           // seconds at rest and meters by hand, since the car was taken over
  let refused = false;                                 // somebody has switched off that the car drives by itself
  let over = 0, risen = false;                         // for how many seconds the drive has been over, and whether the camera has left the last ring
  let told = null, toldFor = 0, knows = false;         // the hint that shows, and for how long already; the visitor has driven some way, so they know how
  let rolled = 0, urged = 0;                           // how far the mouse wheel has been turned; when somebody has tapped in this flight
  let retake = false;
  let alone = false;                                   // the car drives by itself, or will as soon as it has landed
  let flown = false, greeted = 0;                      // the camera has come down to the car once in this visit; how many of the first words have been said
  let clear = false, finished = null, earned = false;  // nothing covers the island any more; it is painted all over (null: nowhere); it has been once, and then it stays like that for the rest of the visit
  let playing = false;
  let ended = false;                                   // the ending has been there
  let sense = 1, turned = 0;                           // -1 while the front wheels turn the other way than the hands, see toWheels, and how far the hands were turned last
  let wide = 0, tall = 0, fits = 0;                    // the size of the window, and for how many seconds more it counts as new
  let stopped = false;                                 // the island is gone for good
  let whole;                                           // call it when nothing is missing any more in the picture
  const complete = new Promise(done => { whole = done; }), { beats } = hud;
  /** Time stands still while somebody reads the story, because then nothing loads. */
  const DARKENS = .25, BRIGHTENS = .4;                 // seconds
  const dark = () => canvas.style.opacity === '0';     // the island is hidden for a moment, see darken
  const patience = async () => { for (let left = PATIENCE; left > 0 && state === 'loading' && !stopped;) { await pause(500); if (screen.inView) left -= 500; } };
  const inAir = () => state === 'loading' || state === 'island' || state === 'end' && risen, covered = () => reading || charted;               // something lies over the picture
  const wish = {}, where = {}, arrival = makeArrival({ tale });

  const movie = projection({
    canvas, hud, screen, clock, sound, listen, calm,
    begin() { arrival.leave(); tale.leave(); island.hold(null); tell(null); island.look.shade({},true); },
    end() { island.look.shade(shade,true); },
    drive() { refused = true; still = 0; island.hold(null); },
  });

  /** On the road the hands belong to the car. */
  const shareHands = () => input.pause(state !== 'fly' && state !== 'drive' || reading);

  function go(next) {
    state = next;
    hud.show(next);
    movie.show(next === 'drive');
    shareHands();
    if (next === 'drive') input.carryOn();
  }

  /**
   * Only where the visitor has been there is paint, and before the first drive one spot around the car: that is where it begins.
   * All of the island gets painted at the end, and for those who prefer less motion as soon as they are on the road.
   */
  function paint(all = earned || state === 'end' || tale.reached.size === story.length || calm && !inAir()) {
    if (all === finished) return;                      // the rest comes with the car, see paint in island.js
    finished = earned = all;
    if (all) return island.look.arrive('all');
    const { look, car, road } = island;
    // A skipped flight already left the driveway painted. Starting a new
    // clearing wave here would peel it away under a parked car.
    if (!tale.reached.size) return look.arrive(car.x, car.z, SPOT);
    look.arrive('here', car.x, car.z, PAINTED);
    for (const { id, s } of story) if (tale.reached.has(id)) { const { x, z } = road.at(s); look.arrive(x, z, PAINTED); }
  }

  /** The plan on the page has faded away. Until then the island behind it lay there just as flat, so nothing was allowed to move. Now it rises. */
  function uncover(waitForBrush = false) {
    const { rise } = island.look, { x, z } = island.car;
    clear = true;
    rise.begin(x, z);
    island.stage.tell('stirs', RISES);
    if (rise.stands) paint();                          // else see update
    if (!inAir() && !waitForBrush) island.look.arrive('sea');           // the water has its paint from the first flight on, wherever the car is
  }

  // ---------------------------------------------------------------- between the air and the road

  /** yes: the car drives by itself. no: the visitor has the wheel. */
  function letDrive(yes) {
    alone = yes;
    hud.auto(yes);
  }

  /** The camera flies to the car, see chase.js. Then the visitor drives, or if they would rather watch, the car does it by itself. */
  function fly(flight, itself) {
    const leaves = inAir();
    urged = 0;
    tell(null);
    tale.leave();
    arrival.leave();
    island.hold(null);
    island.chase.show(null, true);
    risen = false;
    go('fly');
    letDrive(itself);
    uncover(!!flight.pose);
    if (leaves) island.life.begin();
    if (leaves && sound.wanted !== false) {
      listen(true);
      movie.prepare(location.hash.split('/')[1]);
    }
    still = driven = 0;
    flown = true;
    if (!flight.pose) film?.end();
    island.chase.fly(flight).then(arrived => {
      film?.end();
      if (!arrived || state !== 'fly') return brighten();     // another flight has begun, or the visitor is back in the air
      go('drive');
      const hidden = dark();
      brighten();
      if (hidden) { island.look.arrive('done'); island.look.shade(shade, true); island.cut(); }
      greet(opening.length);
      if (retake) { retake = false; movie.takeWheel(); }
      if (alone) island.auto.start();
      else if (!movie.guided && leaves && !ended) {
        const path = location.hash.split('/')[1];
        if (path === 'full' || path === 'short') movie.start(path);
        else if (island.at.s < START + HOME || (!path && movie.hasProgress)) movie.choose();
      }
    });
  }

  /** The first words, beside the Defender. count: how many of them shall have been said by now. Whoever comes back to a place further up the road has heard them already. */
  function greet(count) {
    if (island.at.s > START + HOME) greeted = opening.length;
    while (greeted < count) beats.say(opening[greeted++]);
  }

  /** Down from the air. The first time, reveal the London driveway from the drawing. */
  function descend() {
    const { car, overview: { view } } = island;
    if (!flown && film?.ready) return Object.assign(film.flight(view), { darken });
    // A memory-limited device or a missing backdrop should not have to
    // render a long descent across the island. Keep return trips as before.
    if (!flown && (island.stage.frugal || film)) {
      island.skipOpening();
      return { ways: [] };
    }
    return down(view, car);
  }

  /** The picture goes dark, so that nobody sees how the camera gets somewhere else. Resolves as soon as it is. */
  function darken() {
    canvas.style.cssText += `;transition: opacity ${DARKENS}s; opacity: 0`;
    return pause(DARKENS * 1000);
  }

  function brighten() {
    if (dark()) requestAnimationFrame(() => requestAnimationFrame(() => { canvas.style.cssText += `;transition: opacity ${BRIGHTENS}s; opacity: 1`; }));
  }

  /** From the air onto the road. again: from the start of it. */
  function begin(again = false) {
    if (state !== 'island' && state !== 'end') return;
    if (state === 'island' && !clear) return hud.wish('drive');                                 // the pencil still draws the road. As soon as it is done, this is called again
    if (!inAir()) return stay();
    if (again) return jump(story[0].id, false, true);
    if (state === 'end') turnRound();
    fly(descend(), rides && !flown);
  }

  /** Does a finger pull on the island from the air? On the first screen it may go anywhere. On the last only to the side, because people look for more to read below it. */
  const pulls = ({ dx, dy }) => state === 'island' ? Math.hypot(dx, dy) > PULL : Math.abs(dx) > Math.max(PULL, Math.abs(dy));

  /** The summit is the end of the road. Whoever comes down again to drive on finds the car turned round on the spot, which nobody sees from the air. So the key that brought it up here leads back through the places. */
  function turnRound() {
    const { drive, road, at: { s, side } } = island;
    drive.place(s, Math.max(-LANE, Math.min(side, LANE)), road.at(s).yaw + Math.PI);
  }

  /** To another chapter: from the map, or once more to the start. The car stands a little before the ring, and the camera flies behind it. */
  function jump(id, itself = alone, home = false) {
    if (movie.playing && !home) {
      const i = story.findIndex(part => part.id === id);
      if (i !== -1) return movie.chapter(i);
      movie.leave();
    }
    if (state === 'loading') return;
    if (!clear) return hud.wish(`jump ${id}`);
    retake = movie.guided;
    const { auto, camera, car, overview } = island, air = inAir();
    auto.stop();
    arrival.leave();
    const off = finds.find(find => find.id === id), chapter = story.find(chapter => chapter.id === (off?.chapter ?? id));          // a place off the road: to the road beside it
    island.goTo(chapter, home ? START : off ? island.road.nearest(off.at[0], off.at[2], chapter.s).s : retake ? chapter.from : undefined);
    beats.clear();
    fly(air ? down(overview.view, car) : across(shotOf(camera), car), itself);
  }

  /** Nobody has to wait for the camera. */
  function skip() {
    if (state !== 'fly') return false;
    island.chase.skip();
    return true;
  }

  /** A tap in the flight may be curiosity, and the film is worth seeing. So the first one only makes the word "Skip" answer. Whoever taps again wants to land. */
  function urge() {
    const now = performance.now();
    if (!urged) { urged = now; hud.urge(); } else if (now - urged > TWICE) skip();
    return 'thing';
  }

  // ---------------------------------------------------------------- sound

  /** Turns the sound on or off. The button always shows what can really be heard. */
  async function listen(yes) {
    if (!yes) sound.mute(true); else if (!await sound.start()) hud.note('sound');
    movie.syncAudio();
    hud.sound(playing = sound.playing);
  }

  // ---------------------------------------------------------------- hints

  /** understood: the one that never has to come again. */
  function tell(hint, understood) {
    if (hint === told && !understood) return;
    hud.hint(hint, understood);
    if (hint !== told) { told = hint; toldFor = 0; }
  }

  /** moves: the hands set the car in motion. Turning the wheel alone does not. */
  function giveHints(dt, moves) {
    const { auto, car } = island, speed = Math.abs(car.speed);
    toldFor += dt;
    if (told === 'auto' && (!auto.active || toldFor > TOLD)) tell(null, 'auto');
    still = speed < .3 && !auto.active && !car.carried && !covered() ? still + dt : 0;
    if (auto.active) return;
    driven += speed * dt;
    if (knows) return;
    if (driven > KNOWS) { knows = true; tell(null, 'drive'); return; }
    if (told === 'drive' && moves) tell(null);         // until then it comes back whenever the car stands
    if (arrival.holds || tale.current === summit) return;
    if (!told && still > LOST) tell('drive');
    if (!calm && !refused && still > PATIENT && !tale.current) auto.start();
  }

  /**
   * Somebody taps on the picture, holds a finger on it, presses Enter or turns the mouse wheel, because they want to go on. At the view of a place the car drives on. On the
   * road it counts as long as they do not know how to drive: the car sets off by itself, and they are told how to take the wheel.
   */
  function goOn() {
    if (state !== 'drive') return false;
    if (movie.playing) { movie.toggle(); return true; }
    if (movie.choosing) { movie.takeWheel(); return true; }
    if (movie.guided && movie.interrupt()) return true;
    const { auto, chase } = island;
    if (island.life.onward()) return true;
    if (auto.active) { if (auto.waits && chase.there) auto.goOn(); return true; }
    if (arrival.tap() || arrival.holds) return true;   // or the view is on its way, and nobody has seen it yet
    if (knows || !still) return false;
    auto.start();
    return true;
  }

  /** What lies there answers a tap. For somebody who does not know yet how to drive it means "go on" as well, unless it has opened something. Returns what it was, for input.js. */
  function tap(x, y) {
    if (hud.deaf) return 'thing';
    if (state === 'fly') return urge();
    if (movie.playing) { movie.toggle(); return 'thing'; }
    const hit = touch?.press(x, y, input.kind === 'touch', state);
    if (hit === 'page' || hit === 'toy') return 'thing';
    if (goOn()) return hit === 'car' ? hit : 'thing';
    return hit || state === 'island' && begin();
  }

  // ---------------------------------------------------------------- the end of the road

  /** Everything has been said at the last ring, or somebody has seen enough. Its view stays with the last words, and the sun rises. */
  function finish() {
    tell(null);
    if (movie.guided || movie.playing) movie.leave(false);
    island.auto.stop();
    arrival.leave();
    island.hold(summit);
    beats.clear();
    over = 0; risen = false; ended = true;
    sound.play('dawn');
    go('end');
    paint();
  }

  /** The camera leaves the last ring, up into the light of the morning. */
  function rise() {
    risen = true;
    tale.leave();
    island.overview.rise(shotOf(island.camera));
    island.hold(null);
    island.chase.cut();
  }

  /** Somebody drives on while the last words still stand there. Nobody is forced to see the end. */
  function stay() {
    island.hold(null);
    go('drive');
  }

  /**
   * Left means left in the picture. While the camera looks at the face of a car that drives backward, the front wheels have to turn the other way for that. But
   * what somebody holds down when the camera swings around keeps its meaning until they let go or change sides, or the car would drive a snake. Only when it sets
   * off forward again, everything is as usual at once. A car that bumps into something and bounces off has not set off.
   */
  function toWheels(hands) {
    const { car: { speed }, chase } = island, gas = hands.gas > .1;
    if (speed > CHANGES && !chase.backs || gas && speed > -CHANGES) sense = 1; else if (hands.steer * turned <= 0) sense = chase.faces && !gas ? -1 : 1;
    turned = hands.steer;
    hands.steer *= sense;
    return hands;
  }

  // ---------------------------------------------------------------- what others say

  hud.on('free', rect => { free = rect; });
  hud.on('shade', ({ atOnce, ...next }) => {
    shade = next;
    if (movie.playing) return;
    island?.look.shade(shade, atOnce);
    if (!atOnce) island?.stage.tell('stirs', 1);
  });
  hud.on('clear', uncover);
  hud.on('drive', () => {
    if (state === 'island' || state === 'end') { begin(risen); return; }
    refused = true;
    if (state === 'drive') island.auto.stop(); else letDrive(false);
  });
  hud.on('auto', () => {
    refused = false;
    if (state !== 'drive') letDrive(true); else island.auto.start();
    if (state === 'drive' && !island.auto.active) jump(story[0].id, true, true);               // from the end of the road it begins again
  });
  hud.on('skip', skip);
  hud.on('onward', () => { if (arrival.holds) arrival.driveOn(); else goOn(); });
  hud.on('jump', id => jump(id));
  hud.on('sound', listen);
  hud.on('map', open => { charted = open; movie.cover(open); sound.play('map'); });
  hud.on('press', () => sound.play('stamp'));
  hud.on('turn', () => sound.play('open'));
  hud.on('grab', finger => input.grab(finger));
  hud.on('photo', open => { reading = open; movie.cover(open); shareHands(); sound.play(open ? 'open' : 'close'); });
  for (const button of ['drive', 'auto', 'skip', 'read', 'jump']) hud.on(button, () => sound.play('button'));

  tale.on('enter', id => passport.stamp(id));
  tale.on('first', id => hud.stamp(id));

  input.on('go', () => {
    if (movie.playing || movie.choosing) movie.takeWheel();
    if (state === 'end' && !risen) return stay();
    hud.map(false);
    skip();
  });
  input.on('hop', () => !TAPS.includes(input.kind) && (skip() || state === 'island' && begin()));
  input.on('enter', () => skip() || state === 'island' && begin() || goOn());
  input.on('interrupt', () => movie.guided && movie.interrupt());
  input.on('tap', tap);
  input.on('held', () => (state === 'fly' ? urge() : goOn()));
  input.on('point', (x, y) => touch?.point(x, y));
  input.on('sound', () => listen(!sound.playing));
  input.on('horn', () => { if (state === 'drive') sound.play('horn'); });
  input.on('rescue', () => { if (state === 'drive') if (arrival.holds) arrival.driveOn(); else island.drive.rescue(); });
  input.on('look', (yaw, up) => { still = 0; island.chase.look(yaw, up); });

  const keydown = ({ code, target, ctrlKey, metaKey, altKey, repeat }) => {
    if (repeat || !screen.visible || ctrlKey || metaKey || altKey || target.closest?.('input, textarea, select, dialog')) return;
    if (state === 'fly' || state === 'drive') { if (code === 'PageDown') goOn(); } else if (BEGIN[state]?.test(code)) begin();
  };
  const wheel = ({ deltaY, deltaMode, ctrlKey }) => {
    if (movie.playing || movie.choosing || ctrlKey || !screen.visible || state !== 'drive' || arrival.holds && !arrival.looked) { rolled = 0; return; }
    if ((rolled += Math.abs(deltaY) * (deltaMode ? 30 : 1)) > ROLL) { rolled = 0; if (!calm) goOn(); }
  };
  addEventListener('keydown', keydown);
  addEventListener('wheel', wheel, { passive: true });
  shareHands();

  return {
    movie,
    get state() { return state; },
    /** The drive has been to its end. From then on the island lies in the light of the morning when it is seen from the air. */
    get ended() { return ended; },
    /** The film pauses behind the map and passport. A free drive can
     * keep moving there, with the car's position shown on the paper. */
    get hidden() { return reading || (charted && movie.paused); },
    /** The film of the first flight runs, or another one that is as long. */
    get films() { return state === 'fly' && !!island.chase.flying?.key; },
    /** Hands are on the car right now. */
    get acts() { return acts; },
    /** The car rolls and nothing lies over the road. */
    get drives() { return state === 'drive' && !covered() && Math.abs(island.car.speed) > CRAWL; },
    /** Neither the car nor the camera moves, or so slowly that nobody sees it, and at the ring nothing goes on any more. */
    get stands() { if (movie.playing) return movie.paused; return inAir() ? state !== 'end' || !island.overview.rises : state === 'drive' && Math.abs(island.car.speed) < CRAWL && !island.chase.swings && !(clock.ring(island.ring?.id)?.time < LIVELY); },

    /** A new island is there: the first one, or another one after the graphics card was taken away. */
    enter(next) {
      island = next;
      movie.attach(next);
      film = island.film;
      island.look.shade(shade, true);
      touch = makeTouch({ island, hud, canvas, play: sound.play });
      age = -1;
      finished = null;
      sound.info = island.stage.ground.info;
      sound.follow(island.drive);
      arrival.follow(island);
      letDrive(false);
      island.finds.on('stamp', find => { hud.found(find); if (!find.quiet) sound.play('stamp'); });
      island.auto.on('start', () => {
        if (movie.choosing || movie.playing || (!movie.guided && island.at.s < START + HOME)) movie.takeWheel();
        letDrive(true);
        tell('auto');
      });
      island.auto.on('stop', () => letDrive(false));
      if (state === 'loading') { island.look.rise.lie(); island.stage.complete.then(whole); return; }                  // also when the graphics card was away for a moment: the island that is there now counts
      island.look.finish?.();                          // the drawing was complete already
      if (state === 'fly') go('drive'); else if (state === 'end') island.overview.rise(shotOf(island.camera));
      if (clear) uncover();
    },

    /** The first picture is there. As soon as nothing is missing in it, it takes the place of the drawing, and the road is open. wish: resolves when somebody wants to drive. */
    async open(wish) {
      sound.play('draw', { amount: 1 });
      const within = (time, ...all) => Promise.race([Promise.all(all), pause(time)]);
      await Promise.race([complete, patience(), wish.then(() => within(HURRY, island.stage.near, film?.complete))]);
      if (stopped) return;
      island.look.finish?.();
      go('island');
    },

    /** Call once per frame. Moves the car, the story and the camera on by dt seconds. */
    update(dt) {
      const { stick } = input, { width, height } = screen, { chase, car, overview, camera } = island;
      if (inAir() && stick && pulls(stick)) begin();
      const wishes = toWheels(input.read());
      const hands = state === 'end' ? NOTHING : movie.guided ? wishes : arrival.hands(wishes);
      const moves = hands.gas > .1 || hands.brake > .1;
      acts = moves || Math.abs(hands.steer) > .1;
      island.auto.talks = beats.waits;
      island.reads = id => !arrival.hurries && beats.early(id);
      if (acts && (movie.choosing || movie.playing)) movie.takeWheel();
      const reel = movie.advance(dt, hands), view = reel ?? movie.view;
      if (reel) dt = reel.dt;
      else if (movie.guided && movie.paused) dt = 0;
      island.move(dt, hands, reading, reel, view?.pose?.look);
      const { at, auto } = island, now = ageAt(at.s), air = inAir();

      if (state === 'drive') {
        tale.update(at);
        if (!reel && !movie.choosing) {
          if (!movie.guided) arrival.update(dt, reading);
          giveHints(dt, moves);
        }
      }
      if (state === 'fly' && chase.flying?.key) {
        const { t, seconds } = chase.flying;
        if (t > seconds - GREETS) greet(1);
        if (t > seconds - LEAVES) hud.lands();                                     // and after it only the car
      }
      hud.rests(arrival.holds && chase.there > 0 && tale.current !== summit && !auto.active);
      if (!reel && !movie.guided) beats.update(state === 'end' ? 0 : dt, at, { quiet: state !== 'drive' && !(state === 'fly' && greeted) || reading, auto: auto.active, speed: Math.abs(car.speed) });
      hud.replies.update();
      if (movie.over) finish();
      if (!reel && !movie.guided && state === 'drive' && !reading && !island.finds.here && (beats.done || arrival.enough)) finish();                        // whoever stands at the telescope or on the bridge by then may stay there
      if (state === 'end' && (over += dt) > STAYS && !risen) rise();
      if (state === 'end' && over > (calm ? STAYS : DRAWS)) island.look.next();

      const off = island.finds.here;                    // a place off the road that stands open, as long as the car stands there
      hud.where(at.s, at.on, arrival.holds && chase.there > 0 ? tale.current?.id : off && Math.abs(car.speed) < 1 && island.finds.open(off.id) ? off.id : null);
      if (charted) hud.car(car.x, car.z, car.yaw, car.y);
      if (now !== age) hud.age(age = now);

      if (width !== wide || height !== tall) { wide = width; tall = height; fits = FIT; }
      const fitting = (fits -= dt) > 0;
      if (fitting && air) chase.cut();
      if (fitting || air && !clear) chase.fit();       // under the drawing the island lies exactly where that shows it
      island.follow(dt, Object.assign(wish, { right: share(1 - (2 * free.x + free.w) / width), bottom: share(1 - (2 * free.y + free.h) / height), auto: auto.active || !!reel, guide: island.returnGuide.opacity, air, shot: view?.pose, cut: view?.cut }));
      if (inAir()) overview.update(dt, screen, free, clear);
      if (state === 'end' && risen) hud.beside(overview.next);
      if (clear && finished === null && island.look.rise.stands) paint();
      // The flyover and guided cutaways can look far beyond the wheels.
      // Fade the aerial view back to the road's own paint as we land.
      const openingShot = film?.scene?.id;
      const fullColour = openingShot === 'coast' || !!reel || (movie.guided && !!view?.pose);
      island.look.arrive('film', fullColour, car.x, car.z, PAINTED, openingShot === 'home');
      if (!reel && !finished && !inAir() && island.look.rise.stands) island.paint();

      touch.update(dt, reading ? null : state);
      if (state === 'fly' && chase.flying?.key) sound.film(chase.flying.t, camera, chase.flying.key.id);
      const subject = view?.pose?.look, m = camera.matrixWorld.elements;
      const away = d => share((d - NEAR) / (FAR - NEAR));
      sound.update(dt, car, Object.assign(where, {
        s: at.s, afloat: +!!island.sea?.afloat, paused: movie.paused,
        wake: view?.pose?.wake ?? 0,
        yaw: Math.atan2(-m[2], m[0]), far: away(camera.position.distanceTo(car)), subject,
        subjectFar: subject && away(Math.hypot(m[12] - subject[0], m[13] - subject[1], m[14] - subject[2])),
      }));
      if (sound.playing !== playing) hud.sound(playing = sound.playing);
    },

    stop() { movie.stop(); stopped = true; removeEventListener('keydown', keydown); removeEventListener('wheel', wheel); },
  };
}
