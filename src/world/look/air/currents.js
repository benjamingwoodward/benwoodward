// The wind over the island. Every craft and flock is animated in world space
// so a visitor can watch the same movement from shore or from the road.
import * as T from 'three';
import { location } from '../../route.js';
import { garden } from './currents-garden.js';
import { glider } from './currents-glider.js';
import { airmail } from './currents-airmail.js';
import { windpump } from './currents-windpump.js';
import { kite, balloon } from './currents-fabric.js';
import { flock } from './currents-flight.js';
import { cutter, swan } from './currents-water.js';

export function makeCurrents(kit) {
  const { height } = kit.stage.ground;
  const page = glider(kit);
  const expanded = kit.stage.ground.info.road.length > 4800;
  const relocate = (s, pt) => (expanded ? location(s, pt) : pt);
  const land = (s, x, z) => {
    const [u, , v] = relocate(s, [x, 0, z]);
    return [u, v];
  };
  const [kx, kz] = land(80, -42, -106.5);
  const [gx, gy, gz] = expanded ? [-126, 10.3, -305] : [-56, 10.3, -151];
  const group = new T.Group(),
    models = [
      cutter(kit, ...(expanded ? [-118, -311] : [-48, -157]), -1.14, 1.13),
      cutter(kit, ...(expanded ? [-238, -225] : [-134, -103]), -0.57, 0.83, 0x157e98),
      flock(kit, 'gull', [gx, gy, gz], 12, 5.1, 0.54),
      kite(kit, [kx, height(kx, kz), kz], 1),
      balloon(kit, relocate(235, [78, 19, -143]), 1.14, 0.4, [0xb93136, 0xe85437, 0x12999a, 0xfab735]),
      balloon(kit, relocate(730, [-17, 31, 151]), 1, 2.9, [0x37568b, 0xf18e4b, 0xfbc46b, 0x2d8d96]),
      garden(kit, ...land(80, -41.41, -105.77)),
      garden(kit, ...land(175, 21.22, -107.57), false, true),
      garden(kit, ...land(875, 44.5, 112.18), true),
      windpump(kit, ...land(875, 97.4, 126.4)),
      airmail(kit),
      page,
      flock(kit, 'hawk', relocate(610, [54, 22, 48]), 7.7, 4.15, 0.65, 0.94),
      flock(kit, 'pigeon', relocate(1202, [-38, 47.3, -73]), 7, 4.6, 0.71, 1),
      swan(kit, 0.79, 1.17),
      swan(kit, 1.65, 0.98),
    ];
  group.name = 'Wind and water';
  for (const { mesh } of models) group.add(mesh);
  let reach = 1;
  return {
    group,
    far: true,
    quality(level) {
      reach = [0.61, 0.77, 0.91, 1][level];
    },
    update({ camera, time, calm, s }) {
      // The director and the aircraft must see the same instant. A seek,
      // pause or playback-rate change keeps every other motion in sync too.
      const elapsed = kit.U.cinemaTime;
      const t = calm ? 0 : (elapsed ?? time);
      const breeze = calm
        ? 0
        : elapsed == null
          ? kit.U.uLean.value.length()
          : 0.5 + 2.1 * (0.5 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.113 + 1.7)) ** 3;
      for (const model of models) model.update(t, camera, reach, breeze);
      if (s < (expanded ? 3463 : 1242)) page.mesh.visible = false;
    },
  };
}
