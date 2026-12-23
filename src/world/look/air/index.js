// The air of the painting: everything that floats, glows, falls and is left behind. All of it is made of strokes, like the rest.
//
//   const air = makeAir(kit);            kit: see ../index.js
//   scene.add(air.group, air.sky);       sky (stars, moon, northern lights) is seen by the mirror under the water, group is not
//   air.follow({ drive, road });         once, when there is a car to follow
//   air.dress(part);                     for every part of the world that arrives: its lamps, windows and chimneys
//   air.update(camera, time, dt);        once per frame, before anything is drawn
import * as T from 'three';
import { makeAurora } from './aurora.js';
import { makeSnow } from './snow.js';
import { makeStars } from './stars.js';
import { makeTracks } from './tracks.js';
import { makeWind } from './wind.js';

export function makeAir(kit) {
  const { U } = kit, group = new T.Group(), sky = new T.Group(), wind = makeWind(kit), tracks = makeTracks(kit);
  const things = [makeStars(kit), makeAurora(kit), makeSnow(kit)];
  let drive = null;
  U.uPixel = { value: 1 };                             // the size of one real pixel, in thousandths of the picture's height
  group.name = 'air';
  sky.name = 'night sky';
  for (const thing of things) (thing.far ? sky : group).add(thing.group);

  return {
    group, sky,
    follow(ride) { drive = ride.drive; for (const thing of things) thing.follow?.(ride); },
    dress(part) { for (const thing of things) thing.dress?.(part); },
    update(camera, time, dt) {
      const calm = !!drive?.calm;
      wind.update(camera, time, dt, calm);
      if (drive) tracks.update(drive.car, Math.max(1 - U.uSnow.value * 3, 0) * .4, dt);
      for (const thing of things) thing.update?.({ camera, time, dt, calm });
    },
    /** level: 0 (weak phone) to 3 (strong computer). */
    quality(level) { tracks.quality(level); for (const thing of things) thing.quality?.(level); },
    resize(width, height) { U.uPixel.value = 1000 / height; },
    dispose() {
      tracks.dispose();
      for (const thing of things) thing.dispose?.();
      for (const root of [group, sky]) root.traverse(({ geometry, material }) => { geometry?.dispose(); material?.dispose(); });
    },
  };
}
