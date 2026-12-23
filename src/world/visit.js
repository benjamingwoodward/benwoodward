// The visit: the island from the air, down to the car, along the road from chapter to chapter, and up again at the summit.
// Everything that changes the course of it goes through here, so the picture, the interface, the hands and the sound always agree.
//
// The states, as the interface knows them (ui/hud.js):
//   loading   the sheet shows a line drawing         fly    the camera is on its way to the car
//   island    seen from the air, ready to drive      drive  behind the car
//   end       the summit: from the air once more
//
// The island itself is a drawing too, and looks just like the one on the sheet when it takes its place. Paint comes only where somebody drives.
import { Vector3 } from 'three';
import { across, down, shotOf } from './flights.js';
import { ageAt, chapterAt, story } from './story.js';

const SPOT = 7, PAINTED = 38, PLACE = 54;              // meters around the car that are painted: before anybody drives, on the road, and at a ring, where it is the whole place
const TOUCH = 12;                                      // meters of new road between two sounds of the brush
const PATIENCE = 60000, HURRY = 4000;                  // milliseconds that the drawing of the page waits for places that are still loading: usually, and once somebody wants to drive
const BEGIN = /^(Arrow(Up|Left|Right)|Key[WAD])$/;     // keys that begin the drive. The down arrow still scrolls to the article
const PULL = 24;                                       // pixels to pull on the picture with a finger, for the same
const SILENT = ['start', 'top'];                       // the sign at the start and the ending page say it already
const BEFORE = 7;                                      // meters: a jump ends this far before the ring
const LOST = 3.5, AGAIN = 40;                          // seconds without moving until the visitor is told how to drive, and until they are told a second time
const TOLD = { drive: 12, auto: 6 }, MOVED = 4;        // seconds that the hints stay, and meters after which the first one is understood
const RING = 4, END = 455;                             // the car has arrived when it stops less than so many meters before the last ring, and at this road meter in any case, because many come with the key still down
const REST = 1.2, LONGEST = 4;                         // seconds that the car stands still up there before the ending comes, and until it comes even if the car finds no rest
const NOTHING = { steer: 0, gas: 0, brake: 0, hop: false, horn: false }, BRAKES = { ...NOTHING, brake: 1 };                // hands off, and a foot on the brake
const WAVE = 4;                                        // seconds between the moment when the paint sets off over the whole island and the one when the camera rises
const LOW = 5, HIGH = 50;                              // meters that the camera is above the car when the island begins to sound far away, and when it does completely

const pause = ms => new Promise(done => setTimeout(done, ms));
const share = v => (v > 0 ? Math.min(v, 1) : 0);

/**
 * canvas: the picture. hud, input, sound, tale, screen: see ui/hud.js, input.js, sound.js, story.js, screen.js.
 * calm: the visitor prefers less motion.
 */
export function makeVisit({ canvas, hud, input, sound, tale, screen, calm }) {
  let island = null, state = 'loading', free = hud.free(), age = -1, reading = false, charted = false;
  let still = 0, driven = 0;                           // seconds at rest and meters by hand, since the car was taken over
  let climbs = false, over = false, rest = 0;          // the car is on its way to the summit; the drive is over; for how many seconds already
  let told = null, toldFor = 0, patience = LOST;       // the hint that shows, for how long already, and how long the car stands before the next one
  let clear = false, finished = null, earned = false;  // nothing covers the island any more; it is painted all over (null: nowhere); it has been once, and then it stays like that for the rest of the visit
  let bloom = Infinity, wave = 0;                      // seconds until all of it gets painted, and until the camera may rise after that
  let newest = 0, playing = false;                     // the last road meter with a sound of the brush; something can be heard
  let fromRoad = false;                                // the key that is down now went down on the road
  const inAir = () => state !== 'fly' && state !== 'drive', wish = {}, where = {}, point = new Vector3();

  /** On the road the hands belong to the car. Seen from the air, a finger scrolls the page. */
  function shareHands() {
    input.pause(inAir() || reading);
    canvas.style.touchAction = inAir() ? 'pan-y' : 'none';
  }

  function go(next) {
    state = next;
    hud.show(next);
    shareHands();
  }

  /**
   * Only where the visitor has been there is paint, and before the first drive one spot around the car: that is where it begins.
   * All of the island gets painted at the end, and for those who prefer less motion as soon as they are on the road.
   */
  function paint(all = earned || state === 'end' || tale.reached.size === story.length || calm && !inAir()) {
    if (all === finished) return;                      // the rest comes with the car, see update
    const { look, car, road } = island;
    finished = earned = all;
    if (all) return look.arrive('all');
    look.arrive('here', car.x, car.z, tale.reached.size ? PAINTED : SPOT);
    for (const { id, s } of story) if (tale.reached.has(id)) { const { x, z } = road.at(s); look.arrive(x, z, PAINTED); }
  }

  /** The drawing on the sheet has faded away. Until then the island behind it looked exactly the same, so nothing was allowed to move. */
  function uncover() {
    clear = true;
    paint();
  }

  // ---------------------------------------------------------------- between the air and the road

  /** The camera flies to the car. Then the visitor drives, or if they would rather watch, the car does it alone. asked: they have picked this place on the map. */
  function fly({ shots, seconds }, alone, asked = false) {
    const leaves = inAir();
    tell(null);
    tale.leave();
    go('fly');
    uncover();
    if (leaves) island.life.begin();
    if (leaves && sound.wanted !== false) listen(true);
    still = driven = 0;
    climbs = asked;
    over = false;
    island.chase.fly(shots, seconds).then(arrived => {
      if (!arrived || state !== 'fly') return;         // another flight has begun, or the visitor is back in the air
      go('drive');
      if (alone) island.auto.start();
    });
  }

  function begin(alone = false) {
    if (state !== 'island' && state !== 'end') return;
    if (alone && chapterAt(island.at.s) === story.at(-1)) jump(story[0].id, true);             // the car has the whole road behind it, so it begins again
    else fly(down(island.overview.view, island.car), alone);
  }

  function rise(next) {
    tell(null);
    tale.leave();
    island.auto.stop();
    island.overview.rise(island.chase.view, next === 'end');
    if (next === 'end') sound.play('dawn');
    go(next);
    paint();
  }

  /** From the names on the first screen, the map, the road line or the ending: to another chapter. */
  function jump(id, alone = island.auto.active) {
    if (state === 'loading') return;
    const { s } = story.find(chapter => chapter.id === id), { auto, camera, car, drive, overview } = island;
    auto.stop();
    drive.place(Math.max(s - BEFORE, 4), 1.1);
    fly(inAir() ? down(overview.view, car) : across(shotOf(camera), car), alone, true);
  }

  // ---------------------------------------------------------------- sound

  /** Turns the sound on or off. The button always shows what can really be heard. */
  async function listen(yes) {
    if (!yes) sound.mute(true); else if (!await sound.start()) hud.note('sound');
    hud.sound(playing = sound.playing);
  }

  // ---------------------------------------------------------------- hints

  /** understood: it never has to come again. */
  function tell(hint, understood = false) {
    if (hint === told) return;
    hud.hint(hint, understood);
    if (told === 'drive') patience = AGAIN;
    told = hint; toldFor = 0;
  }

  function giveHints(dt) {
    const { auto, car } = island, speed = Math.abs(car.speed);
    toldFor += dt;
    if (told === 'auto' && (!auto.active || toldFor > TOLD.auto)) tell(null, true);
    if (auto.active) return;
    still = speed < .3 ? still + dt : 0;
    driven += speed * dt;
    if (told === 'drive' && driven > MOVED) tell(null, true);
    if (told === 'drive' && toldFor > TOLD.drive) tell(null);
    if (!told && driven < MOVED && still > patience) tell('drive');
  }

  // ---------------------------------------------------------------- the summit

  /** Has the car arrived at the summit? Who comes back from the ending may stay and turn round up there. It counts again after they have left. */
  function arrived() {
    const { s } = island.at, last = story.at(-1);
    if (tale.current?.id !== last.id) climbs = true;
    else return climbs && (s > END || s > last.s - RING && still > REST);
  }

  /** What the hands want. When the drive is over they do not count any more and the car stops by itself, or it would shoot over the hill. The brake is also the reverse gear, so it lets go in time. */
  function readHands() {
    const hands = input.read();
    if (!over) return hands;
    return island.car.speed > 1 ? BRAKES : NOTHING;
  }

  // ---------------------------------------------------------------- what others say

  hud.on('free', rect => { free = rect; });
  hud.on('clear', uncover);
  hud.on('drive', () => begin());
  hud.on('auto', () => begin(true));
  hud.on('skip', () => island.chase.skip());
  hud.on('jump', id => jump(id));
  hud.on('read', () => { if (!inAir()) rise('island'); });
  hud.on('sound', listen);
  hud.on('map', open => { charted = open; sound.play('map'); });
  hud.on('photo', open => { reading = open; shareHands(); sound.play(open ? 'open' : 'close'); });
  for (const button of ['drive', 'auto', 'skip', 'read', 'jump']) hud.on(button, () => sound.play('button'));

  tale.on('enter', id => {
    const until = sound.music.reach(id);               // at the summit the whole island gets painted, together with the music
    if (id === 'top' && !finished) { bloom = until; wave = until + WAVE; }
    if (SILENT.includes(id)) return;
    hud.card(id);
    sound.play('open');
  });
  tale.on('leave', () => { bloom = Infinity; hud.card(null); });
  tale.on('first', id => {
    hud.stamp(id);
    sound.play('stamp');
    sound.play('paint', { amount: 1 });
  });

  input.on('go', () => { hud.map(false); if (state === 'fly') island.chase.skip(); });
  input.on('enter', () => begin());
  input.on('tap', () => begin());
  input.on('sound', () => listen(!sound.playing));
  input.on('horn', () => { if (state === 'drive') sound.play('horn'); });
  input.on('rescue', () => { if (state === 'drive') island.drive.rescue(); });
  input.on('look', (yaw, up) => island.chase.look(yaw, up));

  const keydown = event => {
    const { code, target, ctrlKey, metaKey, altKey, repeat } = event;
    if (!repeat) fromRoad = !inAir(); else if (fromRoad && inAir()) event.preventDefault();        // still held from the drive: it may not scroll the page now
    if (inAir() && screen.visible && BEGIN.test(code) && !repeat && !ctrlKey && !metaKey && !altKey && !target.closest?.('input, textarea, select, dialog')) begin();
  };
  addEventListener('keydown', keydown);
  shareHands();

  return {
    get state() { return state; },

    /** A new island is there: the first one, or another one after the graphics card was taken away. */
    enter(next) {
      island = next;
      age = -1;
      finished = null;
      sound.info = island.stage.ground.info;
      sound.follow(island.drive);
      sound.music.reach([...tale.reached]);
      island.auto.on('start', () => tell('auto'));
      island.auto.on('end', () => { over = true; rest = 0; });
      if (state === 'loading') return;
      if (!inAir()) go('drive');
      if (clear) paint();
    },

    /** The first picture is there. As soon as nothing is missing in it, it takes the place of the drawing, and the road is open. wish: resolves when somebody wants to drive. */
    async open(wish) {
      sound.play('draw', { amount: 1 });
      await Promise.race([island.stage.complete, pause(PATIENCE), wish.then(() => pause(HURRY))]);
      island.look.finish?.();
      go('island');
    },

    /** The visitor has left for the article below. When they come back, the island is seen from the air again. */
    away() { if (!inAir()) rise('island'); },

    /** Call once per frame. Moves the car, the story and the camera on by dt seconds. */
    update(dt) {
      const { auto, camera, car, chase, look, overview } = island, { stick } = input, { width, height } = screen;
      if (inAir() && stick && Math.abs(stick.dx) > PULL) begin();
      island.move(dt, readHands(), reading);
      const { at } = island, now = ageAt(at.s);

      if (state === 'drive') {
        tale.update(at);
        giveHints(dt);
        if (!over && !auto.active && arrived()) { over = true; rest = 0; }
        rest += dt;
        if (over && wave <= 0 && (still > REST || rest > LONGEST)) rise('end');
      }
      hud.where(at.s);
      if (charted) hud.car(car.x, car.z, car.yaw, car.y);
      if (now !== age) hud.age(age = now);

      wave -= dt;
      if ((bloom -= dt) <= 0) paint(true);
      if (!finished && !inAir()) {
        look.arrive(car.x, car.z, tale.current ? PLACE : PAINTED);
        if (at.s > newest + TOUCH) { newest = at.s; sound.play('paint', { amount: .3 }); }
      }
      chase.update(dt, car, Object.assign(wish, { right: share(1 - (2 * free.x + free.w) / width), bottom: share(1 - (2 * free.y + free.h) / height), auto: auto.active }));
      if (inAir()) {
        overview.update(dt, screen, free, clear);
        camera.updateMatrixWorld();
        const { x, y } = point.set(car.x, car.y + 1, car.z).project(camera);
        hud.spot((x + 1) / 2 * width, (1 - y) / 2 * height, overview.angle);
      }

      sound.update(dt, car, Object.assign(where, { s: at.s, far: share((camera.position.y - car.y - LOW) / (HIGH - LOW)) }));
      if (sound.playing !== playing) hud.sound(playing = sound.playing);
    },

    stop() { removeEventListener('keydown', keydown); },
  };
}
