// All of the longer island's outdoor sets share the existing light, weather,
// paper, and height field. The old drive has no additional scenery.
import { tide } from './tide.js';
import { outcrops } from './outcrops.js';
import { headland, fireflies } from '../look/air/currents-haze.js';
import { gallery, seeds } from './studio.js';
import { trace } from './trace.js';
import { acre, nursery } from './acre.js';
import { viaduct, quay } from './crossings.js';
import { woods } from './woods.js';
import { ferry, ferryWake } from './ferry.js';
import { testHill } from './test-hill.js';
import { flock } from '../look/air/currents-flight.js';
import { garden } from '../look/air/currents-garden.js';
import { andes } from './andes.js';
import { landmarks } from './landmarks.js';
import { westernDetails } from './western-details.js';
import { middleDetails } from './middle-details.js';
import { easternDetails } from './eastern-details.js';
import { clearings } from './clearings.js';
import { schooner } from './schooner.js';
import { sideLanes } from './sidelanes.js';
import { watch } from './watch.js';

export function countryside({ scene, road, kit, trees, solids, floor, clock, phone = kit.stage.phone }) {
  if (!road || road.length < 3000) return Object.assign(() => {}, { dispose() {} });
  const { height } = kit.stage.ground;
  const art = gallery(kit, scene);
  const ctx = { ...art, ...acre(road, height), ...nursery(trees, solids), road, height, phone, solids, floor };
  viaduct(ctx);
  quay(ctx);
  sideLanes(ctx);
  landmarks(ctx);
  westernDetails(ctx, kit);
  middleDetails(ctx, kit);
  easternDetails(ctx, kit);
  watch(ctx);
  const harbor = kit.stage.known?.find(place => place.name === 'ch_harbor');
  if (harbor) andes(ctx, harbor.entry);
  outcrops(ctx, kit);
  tide(ctx, kit);
  ctx.motion(clearings(ctx, kit));
  ctx.motion(headland(kit, ctx.beacon));
  for (const s of [2915, 3111, 3392]) ctx.motion(fireflies(ctx, kit, s, seeds(s)));
  testHill(ctx, kit);
  ctx.motion(flock(kit, 'gull', [-108, 10.12, -187], 12.7, 7.5, 0.43));
  ctx.motion(flock(kit, 'hawk', [-232, 46.2, -88], 13, 17, 0.39));
  // Bank along the seaward edge of the pasture, above the scrub oaks.
  ctx.motion(flock(kit, 'hawk', [-39.5, 18.74, 290.9], 13.25, 5.98, 0.44, 0.79));
  const pasture = ctx.land(2196, -3.78);
  ctx.motion(garden(kit, pasture.x, pasture.z, true));
  ctx.motion(ferry(kit));
  ctx.motion(ferry(kit, true));
  ctx.motion(ferryWake(kit));
  ctx.motion(schooner(ctx, kit));
  ctx.motion(flock(kit, 'gull', [-267, 9, -221], 10.2, 7, .395, 1.25));
  ctx.plant(ctx);
  const forest = woods(ctx, kit),
    lights = trace(ctx, clock);
  art.root.updateMatrixWorld(true);
  function tick({ camera = kit.stage.camera, time = 0, calm = !!kit.U.uCalm.value, clock }) {
    // At this height the camera sees the flat pencil drawing. Detail from
    // the road would both compete with its lines and waste the flight budget.
    art.root.visible = camera.position.y < 97 || kit.U.uBeyond?.value > 0.98;
    if (!art.root.visible) return;
    forest(camera);
    lights(calm);
    const elapsed = clock?.cinema || clock?.reading ? clock.elapsed : kit.U.cinemaTime;
    art.tick(camera, calm ? 0 : (elapsed ?? time), calm);
  }
  tick.group = art.root;
  tick.dispose = () => {
    forest.dispose();
    art.dispose();
  };
  return tick;
}
