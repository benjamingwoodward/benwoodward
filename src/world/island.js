// The island as something to drive on: the picture, the car, the camera, loose things, and life in the places.
// All of it hangs on the graphics card, so it is built as one piece, and once more if the browser takes the card away.
import { story as chapters } from '../data/story.ts';
import { makeAuto } from './auto.js';
import { makeChase } from './chase.js';
import { makeDrive } from './drive.js';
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

/** The bare shapes without paint, to compare. */
const createPlainLook = async stage => (await import('./look/plain.js')).createLook(stage);

/** Seconds that "Drive for me" waits at a ring: long enough to look at the photos and read the card. */
const restAt = id => { const { text, photos } = chapters.find(chapter => chapter.id === id); return 3 + text.split(' ').length / 4 + Math.min(photos.length, 2); };
const STOPS = story.slice(1, -1).map(({ id, s }) => ({ id, s, wait: restAt(id) }));

/**
 * Resolves when the first picture can be drawn.
 *   phone, calm: a small device, a visitor who prefers less motion
 *   spot: where the car was left last time, { x, y, z, yaw, s }
 *   play: lets a sound be heard, see sound.js
 *   plain: show it without the paint
 *   Everything else goes to openStage.
 */
export async function openIsland(canvas, { phone, calm, spot, play, plain, ...options }) {
  const view = await openView(canvas, plain ? createPlainLook : createLook, { phone, base: BASE, spot, ...options }), { stage, look, lamplight } = view, { ground, camera } = stage;
  const road = makeRoad(ground.info), surface = await loadSurface(BASE, ground.info, road), places = stage.known.map(({ name, entry }) => ({ name, ...entry }));
  const drive = makeDrive({ ground, road, surface, ...collect(places) }), { car, props, solids } = drive;
  const chase = makeChase(camera, { ground, solids, road, calm }), overview = makeOverview(camera, { calm }), auto = makeAuto({ road, drive, stops: STOPS });
  drive.calm = calm;
  props.seen = chase.sees;
  look.follow?.({ drive, road });
  if (spot) drive.put(spot.x, spot.z, spot.yaw, spot.y); else drive.place(HOME.s, HOME.side);

  const sees = ({ x, y, z }, radius) => chase.sees(x, y, z, radius);
  const life = makeLife(stage, { car, road, solids, play, add: view.add, look, lamplight, sees, calm }), loose = makeLoose({ props, lamplight, look }), panels = makePanels({ stage, look, phone });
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
    if (solid.crown) look.shake?.(solid.at, Math.min(speed / 8, 1));
  });
  stage.loadFine(look.dress);

  let at = road.nearest(car.x, car.z, spot?.s), jumped = true, cuts = car.cuts, honking = false, quality = null, size = '';
  stage.carModel.pose(car);

  return {
    view, stage, look, road, drive, car, chase, overview, auto, camera, life,
    /** Where the car is along the main road, also when it has taken a side lane: { s, side, distance }. */
    get at() { return at; },
    /** Where the car stands, to put it there again later. */
    get spot() { return { x: car.x, y: car.y, z: car.z, yaw: car.yaw, s: at.s }; },
    get quality() { return quality; },
    /** width, height: the size on the page. How sharp the picture can be is found out here. */
    resize(width, height) {
      if (size === (size = `${width} ${height}`)) return;
      const fit = ({ level, scale }) => { view.quality(level); view.resize(Math.round(width * scale), Math.round(height * scale), scale); };
      if (quality) quality.apply = fit; else quality = makeQuality(stage.renderer.getContext(), phone, fit);
    },
    /** Moves everything on by dt seconds. hands: from makeInput().read(). waits: "Drive for me" stays where it is. */
    move(dt, hands, waits = false) {
      drive.step(dt, auto.read(waits ? 0 : dt, hands));
      if (car.cuts !== cuts) { cuts = car.cuts; jumped = true; }
      at = road.nearest(car.x, car.z, jumped ? undefined : at.s);
      stage.carModel.pose(car);
      if (hands.horn && !honking) life.honk();
      honking = hands.horn;
      life.tick(dt);
      loose.update(camera);
      panels.update(dt, car, at.s, ageAt(at.s));
    },
    /** One picture. time: seconds since the beginning. lands: the camera is on its way to the car. */
    draw(time, dt, lands) { view.draw(time, dt, at.s, jumped, lands); jumped = false; },
    stop() { view.stop(); },
  };
}
