// The visit: the island from the air, down to the car, along the road from chapter to chapter, and up again at the summit.
// Everything that changes the course of it goes through here, so the picture, the interface, the hands and the sound always agree.
//
// The states, as the interface knows them (ui/hud.js):
//   loading   the island is being drawn             fly    the camera is on its way to the car
//   island    seen from the air, ready to drive     drive  behind the car
//   end       the summit: from the air once more
import { across, down, shotOf } from './flights.js';
import { ageAt, story } from './story.js';

const PAINTED = 38, PLACE = 54;                        // meters around the car that are finished: on the road, and at a ring, where the whole place should be
const TOUCH = 12;                                      // meters of new road between two sounds of the brush
const DRAWN = 1700, WET = 900;                         // milliseconds that the drawing has for itself before the paint comes, and the paint before the road is open
const PATIENCE = 6000;                                 // milliseconds to wait for the first places, then the road is open anyway
const BEGIN = /^(Arrow(Up|Left|Right)|Key[WAD])$/;     // keys that begin the drive. The down arrow still scrolls to the article
const PULL = 24;                                       // pixels to pull on the picture with a finger, for the same
const SILENT = ['start', 'top'];                       // the sign at the start and the ending page say it already
const BEFORE = 7;                                      // meters: a jump ends this far before the ring
const LOST = 3.5, TOLD = 6, MOVED = 4;                 // seconds without moving until a hint comes, seconds that the other one stays, meters after which both are understood
const REST = 1.2;                                      // seconds that the car stands still at the summit before the ending comes
const LOW = 5, HIGH = 50;                              // meters that the camera is above the car when the island begins to sound far away, and when it does completely

const pause = ms => new Promise(done => setTimeout(done, ms));
const share = v => (v > 0 ? Math.min(v, 1) : 0);

/**
 * canvas: the picture. hud, input, sound, tale, screen: see ui/hud.js, input.js, sound.js, story.js, screen.js.
 * calm: the visitor prefers less motion.
 */
export function makeVisit({ canvas, hud, input, sound, tale, screen, calm }) {
  let island = null, state = 'loading', free = hud.free(), age = -1, reading = false, charted = false;
  let still = 0, driven = 0, told = null, toldFor = 0; // since the car was taken over: seconds at rest, meters by hand; the hint that shows
  let finished = false, bloom = Infinity, newest = 0;  // the whole island is painted; seconds until that happens; the last road meter with a sound of the brush
  let playing = false;
  const inAir = () => state !== 'fly' && state !== 'drive', wish = {}, where = {};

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

  /** From the air everything is painted. On the road, only what the visitor has reached so far. */
  function paint(all = calm || inAir()) {
    const { look, car, road } = island;
    finished = all;
    bloom = Infinity;
    if (all) return look.arrive('all');
    look.arrive('here', car.x, car.z);
    for (const { id, s } of story) if (tale.reached.has(id)) { const { x, z } = road.at(s); look.arrive(x, z, PAINTED); }
  }

  // ---------------------------------------------------------------- between the air and the road

  /** The camera flies to the car. Then the visitor drives, or if they would rather watch, the car does it alone. */
  function fly({ shots, seconds }, alone) {
    const leaves = inAir();
    tale.leave();
    go('fly');
    if (leaves) { paint(); if (sound.wanted !== false) listen(true); }
    still = driven = 0;
    island.chase.fly(shots, seconds).then(arrived => {
      if (!arrived || state !== 'fly') return;         // another flight has begun, or the visitor is back in the air
      go('drive');
      if (alone) island.auto.start();
    });
  }

  function begin(alone = false) {
    if (state === 'island' || state === 'end') fly(down(island.overview.view, island.car), alone);
  }

  function rise(next) {
    tale.leave();
    island.auto.stop();
    island.overview.rise(island.chase.view);
    go(next);
    paint();
  }

  /** From the map, the road line or the ending: over the island to another chapter. */
  function jump(id) {
    if (state === 'loading') return;
    const { s } = story.find(chapter => chapter.id === id), { auto, camera, drive } = island, alone = auto.active, from = shotOf(camera);
    auto.stop();
    drive.place(Math.max(s - BEFORE, 4), 1.1);
    fly(across(from, island.car), alone);
  }

  // ---------------------------------------------------------------- sound

  /** Turns the sound on or off. The button always shows what can really be heard. */
  async function listen(yes) {
    if (!yes) sound.mute(true); else if (!await sound.start()) hud.note('sound');
    hud.sound(playing = sound.playing);
  }

  // ---------------------------------------------------------------- hints

  function tell(hint) {
    if (hint === told) return;
    hud.hint(hint);
    told = hint; toldFor = 0;
  }

  function giveHints(dt) {
    const { auto, car } = island, speed = Math.abs(car.speed);
    toldFor += dt;
    if (told === 'auto' && (!auto.active || toldFor > TOLD)) tell(null);
    if (auto.active) return;
    still = speed < .3 ? still + dt : 0;
    driven += speed * dt;
    if (told === 'drive' && driven > MOVED) tell(null);
    if (!told && driven < MOVED && still > LOST) tell('drive');
  }

  // ---------------------------------------------------------------- what others say

  hud.on('free', rect => { free = rect; });
  hud.on('drive', () => begin());
  hud.on('auto', () => begin(true));
  hud.on('skip', () => island.chase.skip());
  hud.on('jump', jump);
  hud.on('read', () => { if (!inAir()) rise('island'); });
  hud.on('sound', listen);
  hud.on('map', open => { charted = open; sound.play('map'); });
  hud.on('photo', open => { reading = open; shareHands(); sound.play(open ? 'open' : 'close'); });
  for (const button of ['drive', 'auto', 'skip', 'read', 'jump']) hud.on(button, () => sound.play('button'));

  tale.on('enter', id => {
    const until = sound.music.reach(id);               // at the summit the whole island gets painted, together with the music
    if (id === 'top' && !finished) bloom = until;
    if (SILENT.includes(id)) return;
    hud.card(id);
    sound.play('open');
  });
  tale.on('leave', () => hud.card(null));
  tale.on('first', id => {
    hud.stamp(id);
    sound.play('stamp');
    sound.play('paint', { amount: 1 });
  });

  input.on('go', () => { hud.map(false); if (state === 'fly') island.chase.skip(); });
  input.on('enter', () => begin());
  input.on('tap', () => begin());
  input.on('sound', () => listen(!sound.playing));
  input.on('rescue', () => { if (state === 'drive') island.drive.rescue(); });
  input.on('look', (yaw, up) => island.chase.look(yaw, up));

  const keydown = ({ code, target, ctrlKey, metaKey, altKey, repeat }) => {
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
      sound.info = island.stage.ground.info;
      sound.follow(island.drive);
      sound.music.reach([...tale.reached]);
      island.auto.on('start', () => tell('auto'));
      island.auto.on('end', () => rise('end'));
      if (state === 'loading') return;
      if (!inAir()) go('drive');
      paint();
    },

    /** The first picture is there. The island is drawn, then painted, and then the road is open. */
    async open() {
      sound.play('draw', { amount: 1 });
      await Promise.all([pause(calm ? 0 : DRAWN), Promise.race([island.stage.nearby, pause(PATIENCE)])]);
      await pause(sound.play('bloom') * 1000);         // the paint comes with the music, if there is any
      paint();
      if (!calm) await pause(WET);
      go('island');
    },

    /** The visitor has left for the article below. When they come back, the island is seen from the air again. */
    away() { if (!inAir()) rise('island'); },

    /** Call once per frame. Moves the car, the story and the camera on by dt seconds. */
    update(dt) {
      const { auto, camera, car, chase, look, overview } = island, { stick } = input, { width, height } = screen;
      if (inAir() && stick && Math.abs(stick.dx) > PULL) begin();
      island.move(dt, input.read(), reading);
      const { at } = island, now = ageAt(at.s);

      if (state === 'drive') {
        tale.update(at);
        giveHints(dt);
        if (tale.current === 'top' && !auto.active && driven > MOVED && still > REST) rise('end');
      }
      hud.where(at.s);
      if (charted) hud.car(car.x, car.z, car.yaw);
      if (now !== age) hud.age(age = now);

      if ((bloom -= dt) <= 0) paint(true);
      if (!finished) {
        look.arrive(car.x, car.z, tale.current ? PLACE : PAINTED);
        if (at.s > newest + TOUCH) { newest = at.s; sound.play('paint', { amount: .3 }); }
      }
      chase.update(dt, car, Object.assign(wish, { right: share(1 - (free.x + free.w) / width), bottom: share(1 - (free.y + free.h) / height), auto: auto.active }));
      if (inAir()) overview.update(dt, screen, free);

      sound.update(dt, car, Object.assign(where, { s: at.s, far: share((camera.position.y - car.y - LOW) / (HIGH - LOW)) }));
      if (sound.playing !== playing) hud.sound(playing = sound.playing);
    },

    stop() { removeEventListener('keydown', keydown); },
  };
}
