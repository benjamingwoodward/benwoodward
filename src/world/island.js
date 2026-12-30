// The island as something to drive on: the picture, the car, the camera, loose things, and what moves in the places.
// All of it hangs on the graphics card, so it is built as one piece, and once more if the browser takes the card away.
import { chapters, detour, pace, START as HOME } from '../data/chapters.ts';
import { streets } from './streets/index.js';
import { countryside } from './countryside/index.js';
import { makeActs } from './acts.js';
import { makeAuto } from './auto.js';
import { makeBehind } from './behind.js';
import { makeChase } from './chase.js';
import { makeDrive } from './drive.js';
import { makeReturnGuide } from './return-guide.js';
import { makeReturnLine } from './return-line.js';
import { makeReturnPath } from './return-path.js';
import { makeFilm, TOUR } from './film.js';
import { glancesAlong } from './glances.js';
import { makeIndicator } from './indicator.js';
import { DAWN } from './look/hours.js';
import { createLook } from './look/index.js';
import { makeLoose } from './loose.js';
import { makeOverview } from './overview.js';
import { makePanels } from './panels.js';
import { makeParcel } from './parcel.js';
import { makeCalls } from './calls.js';
import { makeFinds } from './finds.js';
import { passport } from './passport.js';
import { makeLife } from './places/index.js';
import { makeQuality } from './quality.js';
import { collect } from './solids.js';
import { ageAt } from './story.js';
import { makeCopies } from './toys/copies.js';
import { looksOf, viewOf } from './views.js';
import { openView } from './view.js';

const BASE = '/world';
export const LANE = 1.1;                               // meters from the middle of the road to the middle of a lane
const LANDS = 14;                                      // meters before a ring where the map puts the car
const START = 12;                                      // the first so many meters of the road, where the first flight ends
const PAINTED = 31, PLACE = 46, WIDE = 36;             // metres around the car, at a ring and on the opening bend
const NEAR = 20;                                       // meters before and after a ring that belong to the place
const SEEN = [41, 52], EXPECTS = 33;                   // metres around the subject on phones and elsewhere, and how far before the ring the paint starts
// The far shore below the lighthouse has no road to bring it into colour.
// The nearest bend is 115 m away, outside this circle.
const FAR_SHORE = { x: -173, z: 97, radius: 88 };
const LEVEL = 2.2;                                     // meters: a car so far above or below a road is not on it. The road crosses itself twice
const RESTS = .8, AT = 5;                              // seconds that somebody has to stand, and meters around a ring, until the camera shows the place once more
const THERE = .85, LATE = 3, READS = 4;                // by hand, a ring begins when the camera has come so far toward its view, or when the car has stood for so many seconds. If somebody is still reading, it waits for so many more
const LEAVES = -Infinity;                              // whoever has just left a view does not want it back, until the car has moved
const SOFT = 8, BACK = [.2, 1.6], HOLDS = 12;          // at the exit that "Drive for me" misses: in so many meters the camera comes to rest, in this time it is behind the car again, and so many meters before the exit it stays
const DIMS = 8;                                        // meters before and after the border of a chapter in which its lamps go down
const CALM = .34, TOP = [18, 45];                      // so much light all other lamps give once the car stands on the summit, and so many meters from there it ends
const FADES = 30;                                      // meters before the ring where a night has gone by: from here on back it is night again
const LENDS = 6, SLOWLY = .6;                         // whoever asks for the light of another hour gets it slowly: for so many seconds the light changes so many times as fast as usual
const summit = chapters.at(-1);

const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * Resolves when the first picture can be drawn.
 *   phone, calm: a small device, a visitor who prefers less motion
 *   frugal: as little memory as possible, see main.js
 *   lower: so many steps less than the device seems to be able to do, see quality.js
 *   clock: see clock.js. It goes on when the island has to be built again
 *   spot: where the car was left last time, { x, y, z, yaw, s }, or where it waits on the road, { s, side }, see shortcuts.js
 *   play: lets a sound be heard. sound: { hush, still, shelter, lower }, all of them see sound.js
 *   say(text, how): puts a sentence into the picture, see ui/beats.js
 *   Everything else goes to openStage.
 */
export async function openIsland(canvas, { phone, frugal, lower, calm, clock, spot, play, sound, say = () => {}, talk = null, ...options }) {
  const tour = calm || frugal || spot?.s > START ? null : TOUR;           // no first flight for those who prefer less motion, where memory is short, and for a car that stands somewhere else
  const view = await openView(canvas, createLook, { phone, frugal, base: BASE, spot, tour, ...options }), { stage, look, lamplight } = view, { ground, camera, road, surface } = stage, { info } = ground;
  const returnAt = () => returnGuide.target;
  const drive = makeDrive({ ground, road, surface, returnAt, ...collect(stage.known.map(({ name, entry }) => ({ name, ...entry }))) }), { car, props, solids } = drive;
  for (const [start, end] of info.bridges) {
    for (let s = start + .25; s < end; s += .5) {
      const { x, y, z, yaw } = road.at(s);
      const ax = [Math.cos(yaw), 0, -Math.sin(yaw)], w = road.width(s);
      const slope = (road.at(s + .25).y - road.at(s - .25).y) * 2;
      drive.floor.add({ at: [x, y, z], ax, w: w + .65, d: .81, slope, kind: road.kind(s) });
      for (const sign of [-1, 1]) {
        const p = road.at(s, sign * (w / 2 + .34));
        solids.add({ at: [p.x, y, p.z], ax, w: .2, d: .83, h: 1.05, m: 'stone' });
      }
    }
  }
  // Each large paper star in Porvoo has a light at its centre. Give the
  // camera clearance below the points without adding obstacles to the road.
  const stars = stage.known.find(place => place.name === 'ch_snowtown')?.lamps
    .filter(lamp => lamp.r === 6 && lamp.size === .15)
    .map(({ p }) => ({ x: p.x, z: p.z, bottom: p.y - .6 }));
  const chase = makeChase(camera, { ground, solids, overhead: stars, road, calm, cards: glancesAlong(road, chapters) }), overview = makeOverview(camera, { calm });
  const acts = makeActs({ stage, clock, calm }), auto = makeAuto({ road, drive, chapters, pace, detour, clock, returnAt, leftAt: () => at.s, reads: id => island.reads(id) }), views = new Map(chapters.map(({ id, view }) => [id, viewOf(view, { calm })]));
  drive.calm = calm;
  props.seen = chase.sees;
  look.follow?.({ drive, road });
  if (spot?.x === undefined) drive.place(spot?.s ?? HOME, spot?.side ?? LANE); else drive.put(spot.x, spot.z, spot.yaw, spot.y);

  const sees = ({ x, y, z }, radius, far) => chase.sees(x, y, z, radius, far), behind = makeBehind({ camera, floor: drive.floor, solids });
  clock.forget();
  const deal = chapters.find(({ id }) => id === 'market').s, copies = makeCopies({ stage, look, lamplight, sees, add: view.add, renew: view.renew }), parcel = makeParcel({ stage, look, copies, car, drive, chase, play, calm, passed: (spot?.s ?? HOME) > deal });
  let carried = parcel.state;                          // where the parcel was a frame ago
  let borrowed = null, borrows = 0;                    // the road meter whose light a place wants to have instead, see hour in places/index.js, and seconds until the light changes at its usual pace again
  const lend = s => { if (s !== borrowed) { borrowed = s; borrows = LENDS; } };
  const indicator = makeIndicator({ car, model: stage.carModel, play });
  const unlessFilm = run => run && ((...how) => (film?.scene || clock.cinema ? undefined : run(...how)));                          // in the first flight no place speaks
  const met = new Set(), note = id => { met.add(id); passport.note(id); }, wishes = { steer: 0, gas: 0, brake: 0 };               // wishes: what the visitor wants the car to do, for whoever holds it at the moment
  const finds = makeFinds({ car, passport, say: unlessFilm(say), clock, winter: chapters.find(({ id }) => id === 'mountains').from });
  const panels = makePanels({ stage, look, phone, frugal });
  const life = makeLife(stage, { car, drive, chase, road, solids, play, sound, say: unlessFilm(say), talk, hour: unlessFilm(lend), add: view.add, look, lamplight, sees, calm, cue: clock.cue, acts, clock, copies, parcel, panels, finds, hands: wishes, note }), loose = makeLoose({ props, lamplight, look });
  finds.on('found', ({ id }) => life.found(id));
  const calls = makeCalls({ car, finds, play });
  view.add(loose.group);
  const pack = stage.places.find(({ name }) => name === 'props');
  if (pack) loose.show(pack.models);
  stage.on('place', ({ name, models }) => { if (name === 'props') loose.show(models); });
  stage.on('painted', ({ name, models }) => { if (name === 'props') loose.paint(models); });
  const gone = new Set();                              // what would stand on the island if its place had come
  const miss = name => {
    if (name === 'props') loose.show([]);
    for (const solid of solids.all) if (solid.place === name && !solid.off) { solid.off = true; gone.add(solid); }          // nothing invisible may stand in the way
  };
  stage.missing.forEach(miss);
  stage.on('missing', miss);
  /** Such a place has come after all. But nothing in it may close around the car. */
  const stand = () => { for (const solid of gone) if (!stage.missing.has(solid.place) && Math.hypot(solid.x - car.x, solid.z - car.z) > solid.size + 4) { solid.off = false; gone.delete(solid); } };

  drive.on('land', speed => chase.shake(speed / 14));
  drive.on('hit', (speed, solid) => {
    chase.shake(speed / 12);
    if (!solid) return;
    life.bump(solid, speed);
    if (solid.crown) look.shake?.(solid.at, Math.min(speed / 8, 1));
  });
  stage.loadFine(look.dress);
  const film = makeFilm({ stage, car, reveal });
  // The entire approach uses the driveway's sunrise. Prepare the light
  // and shadows while the map is still visible.
  function reveal(wipe) {
    if (wipe) look.wipe();
    look.rise.stand();
    look.arrive('driveway', car.x, car.z, 32);
    jumped = true;
  }

  let at = { ...road.nearest(car.x, car.z, spot?.s ?? HOME), on: true }, heard = at, jumped = true, cuts = car.cuts, honking = false, size = { width: 0, height: 0, above: 0, below: 0 };
  let held = null, ring = null, quiet = null, rests = 0;             // the chapter at whose ring the car is held, see arrival.js, the one whose view belongs in the picture, a quiet place away from the road that has a view too, and for how many seconds the visitor has been standing
  /* What the sea does with whoever drives into it. Most visitors never leave the road, so it is loaded for the first one who does. */
  let sea = null, seas = null, coast = null;           // coast: around this point everything is painted now
  const wakeSea = () => seas ??= import('./sea/index.js').then(({ makeSea }) => {
    sea = makeSea({ car, drive, road, ground, solids, look, stage, chase, play, sound, lamplight, calm, put: copies.put, rings: chapters.map(({ s }) => s), last: () => returnAt() ?? at.s, found: note });
  }).catch(() => {});                                  // without it, a hand brings the car back to the road, see rescue in drive.js
  let place = null, looks = [], looked = 0;            // the chapter that the car is at or comes to, and from where its view looks at it, in a window of which shape
  stage.carModel.pose(car);
  const quality = makeQuality(stage.renderer.getContext(), { frugal, lower }, ({ level, scale }) => { view.quality(level); loose.quality(level); view.resize(size, scale); });

  // ---------------------------------------------------------------- where the car is

  const isOn = ({ s, distance }, spare) => distance < road.width(s) / 2 + spare && Math.abs(road.at(s).y - car.y) < LEVEL;
  /** Where the car is along the main road. Beside it, that stays what it was, because the light and the words belong to the road, and the road crosses itself. */
  function whereabouts() {
    const here = road.nearest(car.x, car.z, at.s, car.y);
    if (Math.abs(here.s - at.s) < 12 && isOn(here, 2.5)) return { ...here, on: true };
    const other = road.nearest(car.x, car.z, undefined, car.y);
    return isOn(other, .3) ? { ...other, on: true } : { s: at.s, side: here.side, distance: here.distance, on: false };
  }

  // ---------------------------------------------------------------- the views of the places, and the paint

  /** The ring whose view belongs in the picture: that of "Drive for me", the one where the car is held, or the one where the visitor stands and looks. */
  function ringNow(dt, { steer, gas, brake }) {
    if (clock.reading) { rests = 0; return null; }
    if (auto.active) { rests = auto.ring ? RESTS + dt : 0; return auto.ring; }                  // at the end of the road the view stays
    rests = Math.abs(car.speed) < .4 && !sea?.busy && !life.busy && !steer && gas < .05 && brake < .05 ? rests + dt : 0;
    // whoever has turned off toward a place looks at that one, also where a ring is near: the desk with the notebook stands right beside one
    return held ?? (rests > RESTS && at.on && !life.stands(Infinity) && chapters.find(({ s }) => Math.abs(s - at.s) < AT) || null);
  }
  function showPlace(dt, hands) {
    const now = ringNow(dt, hands), stand = now || auto.active ? null : life.stands(rests), shown = now ? views.get(now.id) : stand && stand.view;
    if (now !== ring || stand !== quiet) { if (stand && stand !== quiet) stand.begins?.(); ring = now; quiet = stand; chase.show(shown); }
    shown?.fit(size.width / size.height, now ? clock.ring(now.id)?.time ?? 0 : rests - stand.after);
  }

  // ---------------------------------------------------------------- the exit that "Drive for me" misses

  /* The camera stays where the whole billboard can be seen. The car drives on without it, stands, and comes back. So the camera follows a car that nobody sees and that stops there. */
  const other = Object.create(car), stay = detour.at - HOLDS;
  let since = 9, rolled = 0, slower = 0;               // seconds since the car has taken the exit, the road meter of that other car, and how fast it is
  function followed(dt) {
    const misses = auto.detour, { s } = auto;
    if (!misses && since > BACK[1]) return car;
    if (misses) { if (since > 0) rolled = Math.min(s, stay - SOFT); since = 0; } else since += dt;
    const before = rolled, goal = s < stay - SOFT ? s : stay - SOFT * Math.exp((stay - SOFT - s) / SOFT), part = misses ? 1 : 1 - smooth(...BACK, since);
    if (misses) rolled = Math.max(rolled, goal);
    slower = dt ? (rolled - before) / dt : slower;
    const there = road.at(rolled, LANE);
    return Object.assign(other, {
      x: mix(car.x, there.x, part), y: mix(car.y, there.y, part), z: mix(car.z, there.z, part), yaw: car.yaw + wrap(there.yaw - car.yaw) * part,
      line: road, s: mix(at.s, rolled, part), side: mix(car.side, LANE, part), speed: mix(car.speed, slower, part), turn: car.turn * (1 - part), carried: true,
    });
  }

  // ---------------------------------------------------------------- the light

  const dawn = clock.since(null, DAWN.id, true), dawns = clock.meter(DAWN.id);
  /** The road meter whose light it is. At one ring the rest of the night goes by while the car stands, see DAWN in look/hours.js. */
  function hour() {
    const { s } = at, t = dawn(), early = Math.min(s, dawns - DAWN.before), late = s < dawns ? mix(s, dawns + DAWN.after, smooth(dawns - FADES, dawns, s)) : Math.max(s, dawns + DAWN.after);
    return mix(early, late, t < 0 ? +(s > dawns + DAWN.before) : calm ? 1 : smooth(0, DAWN.seconds, t));
  }

  /* The light that the places themselves switch on and off */

  const dims = { light: 1, dark: 0, aurora: 1, calm: 1 };
  function dim(light = 1) {
    const { s } = at;
    dims.light = light; dims.aurora = 1; dims.dark = 0;
    chapters.forEach(({ id, from }, i) => {
      const to = chapters[i + 1]?.from ?? Infinity, part = (from ? smooth(from - DIMS, from + DIMS, s) : 1) * (to < Infinity ? 1 - smooth(to - DIMS, to + DIMS, s) : 1);
      if (part < .001) return;
      const { light, dark, aurora } = acts.light(id);
      dims.light *= mix(1, light, part); dims.dark = Math.max(dims.dark, dark * part); dims.aurora *= mix(1, aurora, part);
    });
    dims.calm = mix(1, CALM, smooth(0, 1, clock.ring(summit.id)?.time ?? 0) * (1 - smooth(...TOP, Math.abs(summit.s - at.s))));
    view.dim(dims);
  }

  const landscape = countryside({ scene: stage.world, road, clock, solids, floor: drive.floor, kit: look.kit, trees: look.trees, phone });
  const streetLife = streets({ island: { stage, view }, road, phone, calm, clock, play, floor: drive.floor });
  // These sets arrive after look.warm() and stay hidden at map height.
  // Start linking their shaders now, before the first street-level frame.
  for (const { group } of [landscape, streetLife]) {
    if (group) stage.renderer.compile(group, camera, look.scene);
  }
  for (const wall of streetLife.solids) solids.add(wall);
  const returnGuide = makeReturnGuide({
    road, car, calm, finish: summit.s,
    pathfinder: makeReturnPath({ drive, car, road }),
    line: makeReturnLine({ look, drive, car, calm, road }),
  });
  const island = {
    returnGuide,
    view, stage, look, road, drive, car, chase, overview, auto, camera, behind, life, finds, quality, film, acts, panels, views, parcel,
    /** A direct start opens on the same sunrise without keeping a map frame for the brush. */
    skipOpening() { reveal(false); },
    /** What happens in the water, see sea/index.js. Null until the car has left the road once. */
    get sea() { return sea; },
    /** What has happened to somebody besides the story, by the names in data/notes.ts. */
    met,
    /** Set by visit.js: is somebody still reading what was said on the way to the stop of this chapter? */
    reads: () => false,
    /** Where the car is along the main road: { s, side, distance, on }. on: false beside it, and then s is the last meter that it was on. Beyond the exit that it misses it is still at the exit. */
    get at() { return heard; },
    /** The chapter whose view is in the picture instead of the car, or null. */
    get ring() { return ring; },
    /** Where the car stands, to put it there again later. */
    get spot() { return { x: car.x, y: car.y, z: car.z, yaw: car.yaw, s: returnGuide.target ?? at.s }; },
    /** The car is held at the ring of this chapter, { id }, so its view belongs in the picture. Null: not any more. */
    hold(chapter) { held = chapter && chapters.find(({ id }) => id === chapter.id); if (!held) rests = LEAVES; },
    /** The size on the page: { width, height, above, below }, see screen.js. */
    resize({ width, height, above, below }) {
      if (width === size.width && height === size.height && above === size.above && below === size.below) return;
      size = { width, height, above, below };
      quality.resize(width, above + height + below);
    },
    /** Puts the car shortly before the ring of a chapter, or to road meter s. The camera stays where it is, see fly in chase.js. */
    goTo(chapter, s = Math.max(chapter.s - LANDS, HOME)) {
      held = ring = null; since = 9; rests = 0;
      returnGuide.reset();
      sea?.rest();
      drive.place(s, LANE);
      cuts = car.cuts; jumped = true;
      at = heard = { ...road.nearest(car.x, car.z, s), on: true };
      clock.jump(chapter, s);
      if (s < deal) parcel.forget();
      auto.again();
    },
    /** Moves everything on by dt seconds. hands: from makeInput().read(). waits: "Drive for me" stays where it is. */
    move(dt, hands, waits = false, reel = null, subject = reel?.pose?.look) {
      Object.assign(wishes, { steer: hands.steer, gas: hands.gas, brake: hands.brake });
      if (reel) {
        const { s, lane, speed } = reel;
        drive.followLine(lane ? road.lanes[detour.lane] : road, lane || s, LANE, speed, dt);
        held = reel.rests ? chapters[reel.index] : null;
      } else drive.step(dt, auto.read(waits ? 0 : dt, hands));
      if (dt > 0) solids.rest();
      if (gone.size) stand();
      if (car.cuts !== cuts) { cuts = car.cuts; jumped = true; if (car.line === road) at = { ...at, s: car.s }; }
      at = reel ? { s: reel.s, side: LANE, distance: LANE, on: true } : whereabouts();
      const route = auto.detour ? { ...at, s: Math.min(at.s, detour.at), on: true } : at;
      // Keep the departure point during the lift back to the route, even
      // when the visitor has just handed the wheel to the automatic driver.
      const guiding = clock.reading && !reel && (!auto.active || car.carried && returnGuide.target !== null);
      heard = returnGuide.track(dt, route, guiding, waits || !!subject || sea?.busy);
      clock.update(waits ? 0 : dt, heard, !reel && !auto.active, !held || (chase.share > THERE || rests > LATE) && (calm || rests > LATE + READS || !island.reads(held.id)));
      // The previous camera may be on the other side of the island.
      // Pose actors near the new stop before the frame's signs are drawn.
      acts.update(dt, reel?.cut ? car : camera.position);
      dim(reel?.pose?.light);
      indicator.tick(dt);
      stage.carModel.pose(car);
      if (hands.horn && !honking) { life.honk(); sea?.honk(); }
      honking = hands.horn;
      finds.update(dt);
      if (!reel && !film?.scene) calls.update(dt, at);
      // A close-up can be across the bay from the car. Wake the actors in
      // the shot without triggering visits, discoveries or other car events.
      life.guest = subject ? [subject[0], subject[2]] : null;
      life.tick(dt);
      if (!at.on || car.wet) wakeSea();
      sea?.tick(dt, hands, !!film?.scene);
      parcel.update(dt);
      if (parcel.state !== carried) { carried = parcel.state; if (carried === 'delivered') note('parcel'); }
      loose.update(camera);
      panels.update(dt, car, at.s, ageAt(at.s), reel?.cut);
      showPlace(dt, hands);
    },
    /** Moves the camera on, after everything else. wish: see chase.js. */
    follow(dt, wish) { chase.update(dt, followed(dt), wish); copies.update(camera); },
    /** Paints what is around the car, and the place that comes next, with the open sea behind it. From the end of the road one sees the whole island. Call it in every frame in which the car is on the road. */
    paint() {
      const next = chapters.find(({ s }) => at.s > s - EXPECTS && at.s < s + NEAR);
      if (next !== place) { place = next; if (place) { const [x, , z] = place.view.look; panels.expect({ x, z }, EXPECTS); } }
      if (ring === summit) { look.arrive('all'); return; }
      look.arrive(car.x, car.z, quiet?.paints ?? (place && Math.abs(place.s - at.s) < NEAR ? PLACE : at.s < START ? WIDE : PAINTED));
      if (sea?.paints) {                               // where the sea ends, the island begins, whatever part of the road that belongs to
        const x = car.x - Math.sin(car.yaw) * 9, z = car.z - Math.cos(car.yaw) * 9;
        if (!coast || Math.hypot(coast.x - x, coast.z - z) > 15) look.arrive('over', (coast = { x, z }).x, z, 40);
        return;
      }
      if (at.s >= 3490 && at.s < 3690 && road.length > 3000) {
        if (coast !== FAR_SHORE) look.arrive('over', FAR_SHORE.x, FAR_SHORE.z, FAR_SHORE.radius);
        coast = FAR_SHORE;
        return;
      }
      coast = null;
      if (film?.scene || !place || place === summit) return;
      const shape = size.width / size.height;
      if (looked !== shape || looks.of !== place) { looked = shape; looks = Object.assign(looksOf(place.view, shape), { of: place }); }
      look.arrive('also', place.view.look[0], place.view.look[2], phone ? SEEN[0] : place.view.paints ?? SEEN[1], looks);
    },
    /** The light of the place where the car stands, at once. That takes a moment, so nobody should be looking. */
    cut() { jumped = true; view.cut(borrowed ?? hour(), false, true); },
    /** One picture. time: seconds since the beginning. lands: the camera is on its way to the car. ended: the drive is over, and it is morning. */
    draw(time, dt, lands, ended) {
      borrows = Math.max(borrows - dt, 0);
      streetLife({ camera, time, dt, s: at.s, car });
      landscape({ camera, time, dt, clock, calm, car, s: at.s });
      view.draw(time, dt, borrowed ?? hour(), jumped, lands, ended, { leaps: chase.jumped, haste: borrows ? SLOWLY : 1 });
      jumped = false;
    },
    stop() { returnGuide.dispose(); streetLife.dispose(); landscape.dispose(); view.stop(); },
  };
  return island;
}
