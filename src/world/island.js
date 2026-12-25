// The island as something to drive on: the picture, the car, the camera, loose things, and life in the places.
// All of it hangs on the graphics card, so it is built as one piece, and once more if the browser takes the card away.
import { readingTime } from './arrival.js';
import { makeAuto } from './auto.js';
import { makeBehind } from './behind.js';
import { makeChase } from './chase.js';
import { makeDrive } from './drive.js';
import { makeFilm, TOUR } from './film.js';
import { createLook } from './look/index.js';
import { makeLoose } from './loose.js';
import { makeOverview } from './overview.js';
import { makePanels } from './panels.js';
import { makeLife } from './places/index.js';
import { makeQuality } from './quality.js';
import { makeRoad } from './road.js';
import { collect } from './solids.js';
import { ageAt, story } from './story.js';
import { loadSurface } from './surface.js';
import { openView } from './view.js';

const BASE = '/world';
const HOME = { s: 4, side: 1.1 };                      // where the car is parked at the beginning
const START = 12;                                      // the first so many meters of the road, where the film of the first flight ends

const STOPS = story.slice(1, -1).map(({ id, s }) => ({ id, s, wait: readingTime(id) }));          // "Drive for me" waits at every ring until the card can have been read

/**
 * Resolves when the first picture can be drawn.
 *   phone, calm: a small device, a visitor who prefers less motion
 *   frugal: as little memory as possible, see main.js
 *   lower: so many steps less than the device seems to be able to do, see quality.js
 *   spot: where the car was left last time, { x, y, z, yaw, s }, or where it waits on the road, { s, side, toy }, see shortcuts.js
 *   play, hush: lets a sound be heard, lets the music be silent, see sound.js
 *   Everything else goes to openStage.
 */
export async function openIsland(canvas, { phone, frugal, lower, calm, spot, play, hush = () => {}, ...options }) {
  const tour = calm || frugal || spot?.s > START ? null : TOUR;                          // no film for those who prefer less motion, where memory is short, and for a car that stands somewhere else
  const view = await openView(canvas, createLook, { phone, frugal, base: BASE, spot, tour, ...options }), { stage, look, lamplight } = view, { ground, camera } = stage;
  const road = makeRoad(ground.info), surface = await loadSurface(BASE, ground.info, road), places = stage.known.map(({ name, entry }) => ({ name, ...entry }));
  const drive = makeDrive({ ground, road, surface, ...collect(places) }), { car, props, solids } = drive;
  const chase = makeChase(camera, { ground, solids, road, calm }), overview = makeOverview(camera, { calm }), auto = makeAuto({ road, drive, stops: STOPS });
  drive.calm = calm;
  props.seen = chase.sees;
  look.follow?.({ drive, road });
  if (spot?.x === undefined) drive.place((spot ?? HOME).s, (spot ?? HOME).side); else drive.put(spot.x, spot.z, spot.yaw, spot.y);

  const sees = ({ x, y, z }, radius, far) => chase.sees(x, y, z, radius, far), behind = makeBehind({ camera, floor: drive.floor, solids });
  const life = makeLife(stage, { car, road, solids, play, add: view.add, look, lamplight, sees, calm }), loose = makeLoose({ props, lamplight, look }), panels = makePanels({ stage, look, phone, frugal });
  view.add(loose.group);
  const pack = stage.places.find(({ name }) => name === 'props');
  if (pack) loose.show(pack.models);
  stage.on('place', ({ name, models }) => { if (name === 'props') loose.show(models); });
  stage.on('painted', ({ name, models }) => { if (name === 'props') loose.paint(models); });
  stage.on('missing', name => {
    if (name === 'props') loose.show([]);
    for (const solid of solids.all) if (solid.place === name) solid.off = true;       // nothing invisible may stand in the way
  });

  drive.on('land', speed => chase.shake(speed / 14));
  drive.on('hit', (speed, solid) => {
    chase.shake(speed / 12);
    if (!solid) return;
    life.bump(solid, speed);
    toys?.bump(solid, speed);
    if (solid.crown) look.shake?.(solid.at, Math.min(speed / 8, 1));
  });
  stage.loadFine(look.dress);
  const film = makeFilm({ stage, look, road, car, chase, panels });

  let at = road.nearest(car.x, car.z, spot?.s), jumped = true, cuts = car.cuts, honking = false, size = { width: 0, height: 0, above: 0, below: 0 };
  let toys = null, wakes = null, hour = null, stopped = false, weak = false;           // hour: the road meter whose light toys have borrowed
  stage.carModel.pose(car);
  const quality = makeQuality(stage.renderer.getContext(), { frugal, lower }, ({ level, scale }) => {
    weak = level < 1;
    view.quality(level);
    loose.quality(level);
    view.resize(size, scale);
  });

  /** Loads what plays with the visitor, see toys/index.js. say(words): shows a line of words. Resolves when that is there, and what the address of the page names is ready. */
  const wake = say => wakes ??= import('./toys/index.js').then(({ makeToys }) => {
    if (stopped) return;
    toys = makeToys({
      stage, look, lamplight, sees, behind, add: view.add, renew: view.renew, headlights: view.headlights, panel: panels.borrow, car, road, drive, auto, play, hush, chase, life, calm, say,
      hour(s) { if (s !== null) look.foresee?.([s]); hour = s; }, weak: () => weak, here: () => at, first: spot?.toy,
    });
    return toys.ready;
  }).catch(error => console.warn('The island does not play today:', error));                   // it is as beautiful without
  drive.on('hop', () => toys?.hop());

  return {
    view, stage, look, road, drive, car, chase, overview, auto, camera, behind, life, quality, film, wake,
    /** What plays with the visitor. Null until it is there, see wake. */
    get toys() { return toys; },
    /** Somebody has come for one of the surprises, see shortcuts.js. */
    named: !!spot?.toy,
    /** The road meter whose light and weather count now: that of the car, unless a toy has borrowed another one. */
    get hour() { return hour ?? at.s; },
    /** Where the car is along the main road, also when it has taken a side lane: { s, side, distance }. */
    get at() { return at; },
    /** Where the car stands, to put it there again later. */
    get spot() { return { x: car.x, y: car.y, z: car.z, yaw: car.yaw, s: at.s }; },
    /** The size on the page: { width, height, above, below }, see screen.js. */
    resize({ width, height, above, below }) {
      if (width === size.width && height === size.height && above === size.above && below === size.below) return;
      size = { width, height, above, below };
      quality.resize(width, above + height + below);
    },
    /** Moves everything on by dt seconds. hands: from makeInput().read(). waits: "Drive for me" stays where it is. plays: toys may begin something with the car. views: the visitor looks at the view of a place. */
    move(dt, hands, waits = false, plays = false, views = false) {
      drive.step(dt, auto.read(waits ? 0 : dt, hands));
      if (dt > 0) solids.rest();
      if (car.cuts !== cuts) { cuts = car.cuts; jumped = true; }
      at = road.nearest(car.x, car.z, jumped || car.held ? undefined : at.s);
      stage.carModel.pose(car);
      if (hands.horn && !honking) { life.honk(); toys?.honk(); }
      honking = hands.horn;
      life.tick(dt);
      toys?.tick(dt, plays, hands, views);
      loose.update(camera);
      panels.update(dt, car, at.s, ageAt(at.s));
    },
    /** The light of the place where the car stands, at once. That takes a moment, so nobody should be looking. */
    cut() { jumped = true; view.cut(at.s, false, true); },
    /**
     * One picture. time: seconds since the beginning. lands: the camera is on its way to the car. ended: the drive is over, and it is morning.
     * scene: where the light comes from if not from the place of the car, { s, soon, haste }, see film.js.
     */
    draw(time, dt, lands, ended, { s = hour ?? at.s, soon, haste } = {}) {
      toys?.settle(camera);
      view.draw(time, dt, s, jumped, lands, ended, { soon, haste, leaps: chase.jumped });
      jumped = false;
      toys?.pictured(stage.renderer.domElement, camera);
    },
    stop() { stopped = true; toys?.stop(); view.stop(); },
  };
}
