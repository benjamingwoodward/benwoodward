// The visit: the island from the air, down to the car, along the road from chapter to chapter, and up again at the summit.
// Everything that changes the course of it goes through here, so the picture, the interface, the hands and the sound always agree.
//
// The states, as the interface knows them (ui/hud.js):
//   loading   the sheet shows a line drawing         fly    the camera is on its way to the car
//   island    seen from the air, ready to drive      drive  behind the car
//   end       the summit: from the air once more
//
// The island itself is a drawing too, and looks just like the one on the sheet when it takes its place. Paint comes only where somebody drives.
import { END, SILENT, makeArrival } from './arrival.js';
import { across, down, shotOf } from './flights.js';
import { ageAt, story, TOWN } from './story.js';
import { makeTouch } from './touch.js';

const SPOT = 7, PAINTED = 38, PLACE = 54;              // meters around the car that are painted: before anybody drives, on the road, and at a ring, where it is the whole place
const START = 46, STARTS = 12;                         // meters that are painted where the road begins, and how long that is
const TOUCH = 12;                                      // meters of new road between two sounds of the brush
const PATIENCE = 60000, HURRY = 4000;                  // milliseconds that the drawing of the page waits for places that are still loading: usually, as long as somebody looks at it, and once somebody wants to drive
const DRIVE = /^(Arrow\w+|Key[WASD])$/;                // the keys that drive
const BEGIN = { island: /^(Arrow\w+|Key[WASD]|PageDown)$/, end: /^(Arrow(Up|Left|Right)|Key[WAD])$/ };                   // and those that begin the drive. On the first screen whatever somebody does means that, also what usually scrolls
const PULL = 24;                                       // pixels to pull on the picture with a finger, for the same
const BEFORE = 7, BEHIND = 2;                          // meters: a jump ends this far before the ring, and at the summit behind it, because only there everything is in the picture
const LANE = 1.1;                                      // meters from the middle of the road to the middle of a lane
const TAPS = ['touch', 'mouse'];                       // two quick taps on the island begin the flight, so they do not end it
const LOST = .6, PATIENT = 10, MOVED = 4;              // seconds at rest until the visitor is told how to drive, and until the car sets off by itself, if that is of no use to them. And meters by hand that count as a drive
const KNOWS = 25;                                      // meters by hand after which they know how. One push brings the car 7 meters forward, and whoever gave it may still wonder what to do
const ROLL = 60;                                       // pixels to turn the mouse wheel until that means "go on"
const TOLD = 6;                                        // seconds that the hint stays that tells how to take the wheel back
const RING = 4;                                        // the car has arrived when it stops less than so many meters before the last ring
const HALT = 3;                                        // m/s2: many come with the key still down. They are stopped before the end of the road, this softly
const REST = 1.2, LULL = 2.5;                          // seconds at rest until the drive is over: up there, and before the ring, where somebody watches how the paint runs over the island
const VIEW = 4.8, LONGEST = 9;                         // seconds at rest until the camera rises, because that picture deserves a look, and until it does so even if the car finds no rest
const LOOK = 2;                                        // more seconds of that for those who have come by air and may still want to drive
const NOTHING = { steer: 0, gas: 0, brake: 0, hop: false, horn: false }, BRAKES = { ...NOTHING, brake: 1 };                // hands off, and a foot on the brake
const WAVE = 4;                                        // seconds between the moment when the paint sets off over the whole island and the one when the camera rises
const FIT = .3;                                        // seconds after a change of the window in which the picture from the air is at its new place at once
const CRAWL = .05;                                     // m/s: slower than this the car stands
const NEAR = 16, FAR = 80;                             // meters from the camera to the car when the island begins to sound far away, and when it does completely. On the road it is never more than 16

const pause = ms => new Promise(done => setTimeout(done, ms));
const share = v => (v > 0 ? Math.min(v, 1) : 0);

/**
 * canvas: the picture. hud, input, sound, tale, screen: see ui/hud.js, input.js, sound.js, story.js, screen.js.
 * calm: the visitor prefers less motion.
 */
export function makeVisit({ canvas, hud, input, sound, tale, screen, calm }) {
  let island = null, film = null, touch = null, state = 'loading', free = hud.free(), shade = {}, age = -1, reading = false, charted = false, acts = false;
  let still = 0, driven = 0;                           // seconds at rest and meters by hand, since the car was taken over
  let eager = !calm;                                   // the car may still set off by itself. It does that once
  let climbs = false, over = false, rest = 0;          // the car is on its way to the summit; the drive is over; for how many seconds already
  let hurried = false;                                 // somebody up there has seen enough
  let told = null, toldFor = 0, knows = false;         // the hint that shows, and for how long already; the visitor has driven some way, so they know how
  let rolled = 0;                                      // how far the mouse wheel has been turned
  let alone = false;                                   // the car drives by itself, or will as soon as it has landed
  let flown = false;                                   // the camera has come down to the car once in this visit
  let clear = false, finished = null, earned = false;  // nothing covers the island any more; it is painted all over (null: nowhere); it has been once, and then it stays like that for the rest of the visit
  let bloom = Infinity, wave = 0;                      // seconds until all of it gets painted, and until the camera may rise after that
  let newest = 0, playing = false;                     // the last road meter with a sound of the brush; something can be heard
  let ended = false;                                   // the ending has been there
  let wide = 0, tall = 0, fits = 0;                    // the size of the window, and for how many seconds more it counts as new
  let stopped = false;                                 // the island is gone for good
  let whole;                                           // call it when nothing is missing any more in the picture
  const complete = new Promise(done => { whole = done; });
  /** Time stands still while somebody reads the story, because then nothing loads. */
  const DARKENS = .25, BRIGHTENS = .4;                 // seconds
  const dark = () => canvas.style.opacity === '0';     // the island is hidden for a moment, see darken
  const patience = async () => { for (let left = PATIENCE; left > 0 && state === 'loading' && !stopped;) { await pause(500); if (screen.inView) left -= 500; } };
  const inAir = () => state !== 'fly' && state !== 'drive', covered = () => reading || charted;               // something lies over the picture
  const wish = {}, where = {}, arrival = makeArrival({ hud, tale });

  /** On the road the hands belong to the car. */
  const shareHands = () => input.pause(inAir() || reading);

  function go(next) {
    state = next;
    hud.show(next);
    shareHands();
    if (next === 'drive') input.carryOn();
  }

  /**
   * Only where the visitor has been there is paint, and before the first drive one spot around the car: that is where it begins.
   * All of the island gets painted at the end, and for those who prefer less motion as soon as they are on the road.
   */
  function paint(all = earned || state === 'end' || tale.reached.size === story.length || calm && !inAir()) {
    if (all === finished) return;                      // the rest comes with the car, see update
    finished = earned = all;
    if (all) return island.look.arrive('all');
    repaint(tale.reached.size ? PAINTED : SPOT);
  }

  /** Paint is only around the car and where the visitor has been. */
  function repaint(radius) {
    const { look, car, road } = island;
    look.arrive('here', car.x, car.z, radius);
    for (const { id, s } of story) if (tale.reached.has(id)) { const { x, z } = road.at(s); look.arrive(x, z, PAINTED); }
    if (tale.reached.has('finland')) look.arrive('also', TOWN.x, TOWN.z, TOWN.radius);
  }

  /** The same at once, while nobody sees the island: in the middle of the film, and when somebody skips it. What it has shown is a drawing again, until the car gets there. */
  function clearAway() {
    if (finished) return;
    repaint(PAINTED);
    island.look.arrive('done');
  }

  /** The drawing on the sheet has faded away. Until then the island behind it looked exactly the same, so nothing was allowed to move. */
  function uncover() {
    clear = true;
    paint();
  }

  // ---------------------------------------------------------------- between the air and the road

  /** yes: the car drives by itself. no: the visitor has the wheel. */
  function letDrive(yes) {
    alone = yes;
    hud.auto(yes);
  }

  /** The camera flies to the car, see chase.js. Then the visitor drives, or if they would rather watch, the car does it by itself. asked: they have picked this place on the map. */
  function fly(flight, itself, asked = false) {
    const leaves = inAir();
    tell(null);
    tale.leave();
    arrival.putAway();
    go('fly');
    letDrive(itself);
    uncover();
    if (leaves) island.life.begin();
    if (leaves && sound.wanted !== false) listen(true);
    still = driven = 0;
    climbs ||= asked;
    over = false;
    flown = true;
    island.chase.fly(flight).then(arrived => {
      if (!arrived || state !== 'fly') return brighten();     // another flight has begun, or the visitor is back in the air
      go('drive');
      const hidden = dark();
      brighten();
      if (hidden) { clearAway(); island.look.shade(shade, true); island.cut(); }
      if (alone) island.auto.start();
    });
  }

  /** Down from the air. The first time it is a film of the island, as long as nothing that it shows is still missing. */
  function descend() {
    const { car, overview: { view } } = island;
    return !flown && film?.ready ? film.flight(view, darken) : down(view, car);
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
    if (again) return jump(story[0].id, false);
    if (state === 'end') turnRound();
    fly(descend(), false);
  }

  /** Does a finger pull on the island from the air? On the first screen it may go anywhere. On the last only to the side, because people look for more to read below it. */
  const pulls = ({ dx, dy }) => state === 'island' ? Math.hypot(dx, dy) > PULL : Math.abs(dx) > Math.max(PULL, Math.abs(dy));

  /**
   * The summit is the end of the road. Whoever comes down again to drive on finds the car turned round on the spot, which nobody sees from the air.
   * So the key that brought it up here leads back through the places, and not past the barrier. The next ending has to be driven to again.
   */
  function turnRound() {
    const { drive, road, at: { s, side } } = island;
    drive.place(s, Math.max(-LANE, Math.min(side, LANE)), road.at(s).yaw + Math.PI);
    climbs = false;
  }

  /** Up from the summit into the light of the morning. */
  function rise() {
    tell(null);
    tale.leave();
    arrival.putAway();
    island.auto.stop();
    island.overview.rise(island.chase.view);
    island.chase.cut();
    ended = true;
    sound.play('dawn');
    go('end');
    paint();
  }

  /** To another chapter: from the map, or once more to the start. */
  function jump(id, itself = alone) {
    if (state === 'loading') return;
    const { s } = story.find(chapter => chapter.id === id), { auto, camera, car, drive, overview } = island;
    auto.stop();
    drive.place(id === 'top' ? s + BEHIND : Math.max(s - BEFORE, 4), LANE);
    fly(inAir() ? down(overview.view, car) : across(shotOf(camera), car), itself, true);
  }

  /** Nobody has to wait for the camera. */
  function skip() {
    if (state !== 'fly') return false;
    island.chase.skip();
    return true;
  }

  // ---------------------------------------------------------------- sound

  /** Turns the sound on or off. The button always shows what can really be heard. */
  async function listen(yes) {
    if (!yes) sound.mute(true); else if (!await sound.start()) hud.note('sound');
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
    still = speed < .3 && !auto.active && !covered() ? still + dt : 0;
    if (auto.active) return;
    driven += speed * dt;
    if (knows) return;
    if (driven > KNOWS) { knows = true; tell(null, 'drive'); return; }
    if (told === 'drive' && moves) tell(null);         // until then it comes back whenever the car stands
    if (nearsEnd()) return;
    if (!told && still > LOST) tell('drive');
    if (eager && still > PATIENT && onTheWay()) auto.start();
  }

  /** The car stands where nothing else is to be seen, and not at a place that somebody has picked on the map. */
  const onTheWay = () => !tale.current || tale.current === story[0];

  /** Somebody taps on the road or turns the mouse wheel, because they do not know yet what else to do: they want to go on, so the car sets off, and they are told how to take the wheel. */
  function goOn() {
    if (state !== 'drive' || calm || knows || over || !still || !onTheWay() || nearsEnd()) return;
    island.auto.start();
    return 'thing';                                    // for input.js: this tap was answered, so the horn does not sound
  }

  // ---------------------------------------------------------------- the summit

  /** Is the car up there, and the ending near? Who comes back from the ending may stay and turn round. It counts again after they have left. */
  const nearsEnd = () => climbs && tale.current?.id === story.at(-1).id;

  /** Has the car arrived at the summit? */
  function arrived() {
    const { s } = island.at, { speed } = island.car;
    if (tale.current?.id !== story.at(-1).id) climbs = true;
    if (!nearsEnd()) return false;
    if (s + speed * speed / 2 / HALT > END) return true;
    if (driven < MOVED) return still > VIEW + LOOK;                                            // it has come by air
    return s > story.at(-1).s - RING && still > REST || bloom <= 0 && wave <= 0 && still > LULL;
  }

  /** The drive is over. If there is still a card, it goes, so that nothing hides the summit. */
  function finish() {
    over = true;
    hurried = false;
    rest = 0;
    arrival.putAway();
  }

  /** Who has seen enough up there presses a key or taps, and the camera rises at once. As long as the car rolls, and a moment longer, that is still meant for driving. */
  function hurry() {
    if (!over || state !== 'drive' || still < REST) return false;
    return hurried = true;                             // it rises with the next picture, so the same key does not bring it down again
  }

  /** What the hands want. When the drive is over they do not count any more, and the car comes to rest by itself. Should it go too far it is braked, or it would shoot over the hill. */
  function readHands() {
    const hands = input.read();
    if (!over) return hands;
    return island.at.s > END + 1 && island.car.speed > 1 ? BRAKES : NOTHING;                  // the brake is also the reverse gear, so it lets go in time
  }

  // ---------------------------------------------------------------- what others say

  hud.on('free', rect => { free = rect; });
  hud.on('shade', ({ atOnce, ...next }) => { shade = next; island?.look.shade(shade, atOnce); if (!atOnce) island?.stage.tell('stirs', 1); });              // where words stand, the picture gets darker
  hud.on('clear', uncover);
  hud.on('drive', () => { if (inAir()) begin(state === 'end'); else if (state === 'drive') island.auto.stop(); else letDrive(false); });
  hud.on('auto', () => { if (state !== 'drive') letDrive(true); else if (climbs) island.auto.start(); else jump(story[0].id, true); });       // from the end of the road it begins again
  hud.on('skip', skip);
  hud.on('jump', id => jump(id));
  hud.on('sound', listen);
  hud.on('map', open => { charted = open; sound.play('map'); });
  hud.on('grab', finger => input.grab(finger));
  hud.on('photo', open => { reading = open; shareHands(); sound.play(open ? 'open' : 'close'); });
  for (const button of ['drive', 'auto', 'skip', 'read', 'jump']) hud.on(button, () => sound.play('button'));

  tale.on('enter', id => {
    const until = sound.music.reach(id);               // at the summit the whole island gets painted, together with the music
    if (id === 'top' && !finished) { bloom = until; wave = until + WAVE; }
    if (!SILENT.includes(id)) sound.play('open');
  });
  tale.on('leave', () => { bloom = Infinity; });
  tale.on('first', id => {
    hud.stamp(id);
    sound.play('stamp');
    sound.play('paint', { amount: 1 });
  });

  input.on('go', () => {
    if (hurry()) return;
    hud.map(false);
    skip();
  });
  input.on('hop', () => hurry() || !TAPS.includes(input.kind) && (skip() || state === 'island' && begin()));
  input.on('enter', () => hurry() || skip() || begin() || goOn());
  input.on('tap', (x, y) => state === 'fly' || hud.deaf || touch?.press(x, y, input.kind === 'touch', state) || hurry() || begin() || goOn());
  input.on('point', (x, y) => touch?.point(x, y));
  input.on('sound', () => listen(!sound.playing));
  input.on('horn', () => { if (state === 'drive') sound.play('horn'); });
  input.on('rescue', () => { if (state === 'drive') island.drive.rescue(); });
  input.on('look', (yaw, up) => { still = rest = 0; island.chase.look(yaw, up); });                // who looks around has not seen enough yet

  const keydown = ({ code, target, ctrlKey, metaKey, altKey, repeat }) => {
    if (repeat || !screen.visible || ctrlKey || metaKey || altKey || target.closest?.('input, textarea, select, dialog')) return;
    if (!inAir()) { if (DRIVE.test(code)) hurry(); else if (code === 'PageDown') goOn(); } else if (BEGIN[state]?.test(code)) begin();
  };
  const wheel = ({ deltaY, deltaMode, ctrlKey }) => {
    if (ctrlKey || !screen.visible || state !== 'drive') { rolled = 0; return; }
    if ((rolled += Math.abs(deltaY) * (deltaMode ? 30 : 1)) > ROLL) { rolled = 0; goOn(); }
  };
  addEventListener('keydown', keydown);
  addEventListener('wheel', wheel, { passive: true });
  shareHands();

  return {
    get state() { return state; },
    /** The drive has been to its end. From then on the island lies in the light of the morning when it is seen from the air. */
    get ended() { return ended; },
    /** An open photo lies over the island, so that hardly anything of it can be seen. */
    get hidden() { return reading; },
    /** Whose light the picture has, if it is not that of the place where the car stands: see film.js. */
    get scene() { return state === 'fly' ? island.chase.flying?.key || undefined : !flown && inAir() ? film?.before : undefined; },
    /** The film of the first flight runs, or another one that is as long. */
    get films() { return state === 'fly' && !!island.chase.flying?.key; },
    /** Hands are on the car right now. */
    get acts() { return acts; },
    /** The car rolls and nothing lies over the road. */
    get drives() { return state === 'drive' && !covered() && Math.abs(island.car.speed) > CRAWL; },
    /** Neither the car nor the camera moves, or so slowly that nobody sees it. When the paint runs over the whole island, there is a lot to see even so. */
    get stands() { return state === 'drive' ? Math.abs(island.car.speed) < CRAWL && wave <= 0 : inAir() && island.overview.angle !== undefined; },

    /** A new island is there: the first one, or another one after the graphics card was taken away. */
    enter(next) {
      island = next;
      film = island.film;
      island.look.shade(shade, true);
      touch = makeTouch({ island, hud, canvas, play: sound.play });
      age = -1;
      finished = null;
      sound.info = island.stage.ground.info;
      sound.follow(island.drive);
      arrival.follow(island.drive);
      sound.music.reach([...tale.reached]);
      letDrive(false);
      island.auto.on('start', () => { eager = false; letDrive(true); tell('auto'); });
      island.auto.on('stop', () => letDrive(false));
      island.auto.on('end', finish);
      if (state === 'loading') { island.stage.complete.then(whole); return; }          // also when the graphics card was away for a moment: the island that is there now counts
      island.look.finish?.();                                                            // the drawing was complete already
      if (!inAir()) go('drive');
      if (clear) paint();
    },

    /** The first picture is there. As soon as nothing is missing in it, it takes the place of the drawing, and the road is open. wish: resolves when somebody wants to drive. */
    async open(wish) {
      sound.play('draw', { amount: 1 });
      await Promise.race([complete, patience(), wish.then(() => Promise.race([Promise.all([island.stage.near, film?.complete]), pause(HURRY)]))]);
      if (stopped) return;
      island.look.finish?.();
      go('island');
    },

    /** Call once per frame. Moves the car, the story and the camera on by dt seconds. */
    update(dt) {
      const { auto, camera, car, chase, look, overview } = island, { stick } = input, { width, height } = screen;
      if (inAir() && stick && pulls(stick)) begin();
      const hands = readHands(), moves = !over && (hands.gas > .1 || hands.brake > .1);        // once the drive is over, somebody else brakes
      acts = moves || Math.abs(hands.steer) > .1;
      island.move(dt, hands, reading);
      const { at } = island, now = ageAt(at.s);

      if (state === 'drive') {
        tale.update(at);
        arrival.update(dt, reading, auto.active ? 'auto' : hands.gas > .1 || hands.brake > .1 && car.speed < -.3 ? input.kind : null);
        giveHints(dt, moves);
        if (!over && !auto.active && arrived()) finish();
        rest = covered() ? 0 : rest + dt;
        if (over && (hurried || wave <= 0 && (still > VIEW || rest > LONGEST))) rise();
      }
      hud.where(at.s);
      if (charted) hud.car(car.x, car.z, car.yaw, car.y);
      if (now !== age) hud.age(age = now);

      if (width !== wide || height !== tall) { wide = width; tall = height; fits = FIT; }
      if ((fits -= dt) > 0 && inAir()) chase.cut();
      wave -= dt;
      if ((bloom -= dt) <= 0) paint(true);
      chase.update(dt, car, Object.assign(wish, { right: share(1 - (2 * free.x + free.w) / width), bottom: share(1 - (2 * free.y + free.h) / height), auto: auto.active }));
      if (inAir()) overview.update(dt, screen, free, clear);
      if (!finished && !inAir()) {
        const filming = !!chase.flying?.key, early = filming && film.inTown(chase.flying.t);
        if (filming && chase.jumped) clearAway();        // nothing but the sky is in the picture
        if (filming && chase.flying.key.haste) hud.lands();          // the morning comes, and after it only the car
        if (early || at.s > TOWN.from && at.s < TOWN.to) look.arrive('also', TOWN.x, TOWN.z, TOWN.radius);
        look.arrive(car.x, car.z, early ? SPOT : tale.current ? PLACE : at.s < STARTS ? START : PAINTED);
        if (at.s > newest + TOUCH) { newest = at.s; sound.play('paint', { amount: .3 }); }
      }

      touch.update(dt, reading ? null : state);
      if (chase.flying?.key && !dark()) sound.film(chase.flying.t, camera);
      sound.update(dt, car, Object.assign(where, { s: this.scene?.s ?? at.s, far: share((camera.position.distanceTo(car) - NEAR) / (FAR - NEAR)) }));
      if (sound.playing !== playing) hud.sound(playing = sound.playing);
    },

    stop() { stopped = true; removeEventListener('keydown', keydown); removeEventListener('wheel', wheel); },
  };
}
