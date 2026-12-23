// The island as something to drive on: the picture, the car, the camera, loose things, and life in the places.
// All of it hangs on the graphics card, so it is built as one piece, and once more if the browser takes the card away.
import { makeAuto } from './auto.js';
import { makeChase } from './chase.js';
import { makeDrive } from './drive.js';
import { createLook } from './look/plain.js';
import { makeLoose } from './loose.js';
import { makeOverview } from './overview.js';
import { makeLife } from './places/index.js';
import { makeQuality } from './quality.js';
import { makeRoad } from './road.js';
import { collect, trunk } from './solids.js';
import { story } from './story.js';
import { loadSurface } from './surface.js';
import { openView } from './view.js';

const BASE = '/world';
const HOME = { s: 4, side: 1.1 };                      // where the car is parked at the beginning
const PAINTED = 38;                                    // meters around the car that are finished
const RESTS = { start: 0, finland: 11, redo: 11 };     // seconds that "Drive for me" waits at a ring, where there is more or less to read than usual

/** What the car can bump into and drive on: walls, trunks, bridges, jetties. */
function collectSolids(places) {
  const { solids, floors } = collect(places.map(({ name, entry }) => ({ name, ...entry })));
  for (const { name, trees } of places) for (const tree of trees) solids.push({ ...trunk(tree), place: name });
  return { solids, floors };
}

/** Puts down the loose things that the places ask for with spots like `prop_parcel`. */
function scatter({ props, floor }, places) {
  for (const { spots } of places) for (const { id, p: { x, y, z }, f: [fx, , fz] } of spots) {
    const kind = id.startsWith('prop_') && id.slice(5);
    if (!kind) continue;
    const under = floor.height(x, z, Infinity);
    props.add(kind, x, z, { yaw: Math.atan2(-fx, -fz), y: Math.max(y, under) });
  }
}

/**
 * Resolves when the first picture can be drawn.
 *   phone, calm: a small device, a visitor who prefers less motion
 *   spot: where the car was left last time, { x, y, z, yaw }
 *   play: lets a sound be heard, see sound.js
 *   Everything else goes to openStage.
 */
export async function openIsland(canvas, { phone, calm, spot, play, ...options }) {
  const view = await openView(canvas, createLook, { phone, base: BASE, s: HOME.s, ...options }), { stage, look } = view, { ground, camera, known } = stage;
  const road = makeRoad(ground.info), surface = await loadSurface(BASE, ground.info, road);
  const drive = makeDrive({ ground, road, surface, ...collectSolids(known) }), { car, props } = drive;
  const chase = makeChase(camera, { ground, solids: drive.solids, road, calm }), overview = makeOverview(camera, { calm });
  const auto = makeAuto({ road, drive, stops: story.map(({ id, s }) => ({ id, s, wait: RESTS[id] ?? 8 })) });
  drive.calm = calm;
  props.seen = chase.sees;
  scatter(drive, known);
  if (spot) drive.put(spot.x, spot.z, spot.yaw, spot.y); else drive.place(HOME.s, HOME.side);

  const pack = stage.places.find(({ name }) => name === 'props'), shapes = Object.fromEntries((pack?.models ?? []).map(mesh => [mesh.name, mesh.geometry]));
  const loose = makeLoose({ props, shapes, lamplight: view.lamplight, dress: look.dress });
  view.add(loose.group);
  const life = makeLife(stage, { car, play, add: view.add });
  drive.on('hit', (speed, solid) => solid && life.bump(solid, speed));
  // Where a place did not load, nothing invisible may stand in the way.
  stage.on('missing', name => { for (const solid of drive.solids.all) if (solid.place === name) solid.off = true; });

  let at = road.nearest(car.x, car.z), jumped = true, cuts = car.cuts, quality;
  const pose = () => stage.carModel.pose(car);
  pose();

  return {
    view, road, drive, car, chase, overview, auto, life,
    /** Where the car is along the main road, also when it has taken a side lane: { s, side, distance }. */
    get at() { return at; },
    get quality() { return quality; },
    /** width, height: the size on the page. Works out how sharp the picture can be. */
    resize(width, height) {
      const fit = (scale, level) => { look.quality(level); view.resize(Math.round(width * scale), Math.round(height * scale), scale); };
      if (quality) quality.again(fit); else quality = makeQuality(stage.renderer.getContext(), phone, ({ level, scale }) => fit(scale, level));
    },
    /** Moves the car by what the hands do, and everything that lives on the island. */
    move(dt, hands) {
      drive.step(dt, auto.read(dt, hands));
      if (hands.horn) life.honk();
      if (car.cuts !== cuts) { cuts = car.cuts; jumped = true; }
      at = road.nearest(car.x, car.z, jumped ? undefined : at.s);
      pose();
      life.tick(dt);
      loose.update(camera);
    },
    /** Draws a picture. time: seconds since the beginning. cover: how much of the picture lies under paper, { right, bottom }. */
    draw(time, dt, cut = false) {
      look.arrive(car.x, car.z, PAINTED);
      view.draw(time, dt, at.s, jumped || cut);
      jumped = false;
    },
    stop() { view.stop(); },
  };
}
