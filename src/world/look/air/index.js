// The air of the painting: everything that floats, glows, falls and is left behind. All of it is made of strokes, like the rest.
//
//   const air = makeAir(kit);            kit: see ../index.js
//   scene.add(air.group, air.sky);       sky (stars, moon, northern lights) is seen by the mirror under the water, group is not
//   air.follow({ drive, road });         once, when there is a car to follow
//   air.dress(part);                     for every part of the world that arrives: its lamps and chimneys
//   air.update(camera, time, dt);        once per frame, before anything is drawn
//   air.burst('confetti', 120, point);   throws something into the air, see spray.js
//   air.shed(tree);                      shakes a tree, one of the solids, so that it loses snow, leaves or whatever it carries, see shaken.js
//   air.chalk.draw(point, r);            draws a circle of chalk around something that answers a finger, see circled.js. Also chalk.follow(point, r) and chalk.wipe()
//   air.wave(degrees);                   a wave of light runs through the northern lights, see aurora.js
import * as T from 'three';
import { makeAurora } from './aurora.js';
import { makeBeams } from './beams.js';
import { makeCircled } from './circled.js';
import { makeCurrents } from './currents.js';
import { makeFire } from './fire.js';
import { makeHalos } from './halos.js';
import { makeLeaves } from './leaves.js';
import { makeMarks } from './marks.js';
import { makeRain } from './rain.js';
import { makeRings } from './ring.js';
import { makeShaken } from './shaken.js';
import { makeSkids } from './skids.js';
import { makeSmoke } from './smoke.js';
import { makeSnow } from './snow.js';
import { makeSpray } from './spray.js';
import { makeStars } from './stars.js';
import { makeStorm } from './storm.js';
import { makeTracks } from './tracks.js';
import { makeTrails } from './trails.js';
import { makeWind } from './wind.js';

const PAUSE = 150;                                     // milliseconds before each of the things that come late

export function makeAir(kit) {
  const { U, renderer } = kit, group = new T.Group(), sky = new T.Group();
  U.uPixel = { value: 1 };                             // the size of one real pixel, in thousandths of the picture's height
  U.uDark = { value: 0 };                              // 0 by day, 1 when the lamps are what gives light
  U.uCalm = { value: 0 };                              // 1 for visitors who prefer less motion
  const wind = makeWind(kit), tracks = makeTracks(kit), spray = makeSpray(kit), shaken = makeShaken(kit, spray), circled = makeCircled(kit), aurora = makeAurora(kit);
  const storm = makeStorm(kit);
  const things = [storm, makeStars(kit), aurora, makeSnow(kit), makeRain(kit), makeSmoke(kit), makeHalos(kit), makeBeams(kit), makeFire(kit), makeLeaves(kit), makeSkids(kit), makeTrails(kit, spray, shaken), spray, circled, makeCurrents(kit)];
  const now = { camera: null, time: 0, dt: 0, calm: false, car: null, s: 0 };                       // what every thing is told. s: the road meter where the car is, or where it left the road
  const join = thing => (thing.far ? sky : group).add(thing.group), end = root => root.traverse(({ geometry, material }) => { geometry?.dispose(); material?.dispose(); });
  let ride = null, pictures = 0, gone = false;
  group.name = 'air';
  sky.name = 'night sky';
  for (const thing of things) if (thing.group && !thing.late) join(thing);

  /**
   * What is seen only in winter, at night or after a slide comes when the first pictures are there, so that nobody has to wait until its shaders are translated.
   * It comes one by one, because some browsers stop for each of them.
   */
  const bringLate = async camera => {
    for (const thing of things.filter(({ late }) => late)) {
      await new Promise(done => setTimeout(done, PAUSE));
      if (gone) return;
      const fine = await renderer.compileAsync(thing.group, camera, group.parent).then(() => true, () => false);
      if (gone) return end(thing.group);
      if (fine) join(thing);                           // otherwise the island does without it
    }
  };

  return {
    group, sky, tracks: tracks.scene, weather: storm.weather,
    burst: spray.burst, shed: shaken, chalk: circled, wave: aurora.wave,
    follow(what) { ride = what; for (const thing of things) thing.follow?.(what); },
    dress(part) { for (const thing of things) thing.dress?.(part); },
    update(camera, time, dt) {
      const car = ride?.drive.car ?? null;
      Object.assign(now, { camera, time, dt, car, calm: !!ride?.drive.calm });
      if (car && car.line === ride.road) now.s = car.s;
      storm.shade(now);
      const dark = Math.min(Math.max((U.uLamp.value / (U.uLamp.calm ?? 1) - .5) / .8, 0), 1);
      U.uDark.value = dark * dark * (3 - 2 * dark);
      U.uCalm.value = now.calm ? 1 : 0;
      wind.update(camera, time, dt, now.calm);
      if (car) tracks.update(car, dt);
      for (const thing of things) thing.update?.(now);
      if (++pictures === 3) bringLate(camera);
    },
    /** level: 0 (weak phone) to 3 (strong computer). */
    quality(level) { tracks.quality(level); for (const thing of things) thing.quality?.(level); },
    resize(width, height) { U.uPixel.value = 1000 / height; },
    dispose() {
      gone = true;
      tracks.dispose();
      end(group);
      end(sky);
    },
  };
}
