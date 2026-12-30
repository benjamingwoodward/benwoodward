// New street scenes, in the original island's coordinate system and paint.
import * as T from 'three';
import { gaslights } from './surface.js';
import { paint, sharedDetails } from './kit.js';
import { market } from './market.js';
import { city } from './city.js';
import { london } from './london.js';
import { track } from './track.js';
import { opticsLane } from './optics.js';
import { clinic } from './clinic.js';
import { texas } from './texas.js';
import { campus } from './campus.js';
import { workshop } from './workshop.js';
import { encounters } from '../encounters/index.js';

export function streets({ island, road, floor, phone, calm, clock, play, add }) {
  const { stage, view } = island;
  const under = stage.models.find(
    (m) => m.material?.isShaderMaterial && !m.userData.afar && !m.userData.clear && !m.isInstancedMesh,
  ).material;
  const group = new T.Group(),
    material = paint(under, phone),
    solids = [],
    blocks = [];
  const ctx = { shared: phone ? {} : null, group, lights: [], material, solids, blocks, road, floor, phone, calm, clock };
  group.name = 'Streets';
  london(ctx);
  workshop(ctx);
  market(ctx);
  city(ctx);
  track(ctx);
  campus(ctx);
  texas(ctx);
  clinic(ctx);
  opticsLane(ctx);
  encounters(ctx);
  sharedDetails(ctx);
  const glow = gaslights(ctx.lights, under.uniforms);
  const clip = new T.Matrix4(),
    sight = new T.Frustum();
  group.add(glow);
  (add ?? view.add)(group);
  const at = new T.Vector3();
  let last = -100;
  function tick({ s, car, time, dt, camera = stage.camera, elapsed = clock?.elapsed }) {
    // When the island is standing up or visible in a reflection, a shop
    // can contribute paint outside the ordinary view of the street.
    const trim = phone && camera.projectionMatrix && !(under.uniforms.uRise?.value < 9 || under.uniforms.uMirrored?.value > 0);
    if (trim) sight.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const frame = { s, car, time: calm ? 0 : time, dt, elapsed, camera, sight: trim ? sight : null };
    // The halo shader is black beyond 65 m, even on the darkest night.
    glow.visible = ctx.lights.some(({ at }) => at.distanceToSquared(camera.position) < 66 * 66);
    for (const update of blocks) update(frame);
    if (last < 928 && s >= 928 && s - last < 3) {
      const p = road.at(937, -3.144);
      at.set(p.x, p.y + 0.94, p.z);
      play?.('ding', { at, volume: 0.62, pitch: 1.46 });
    }
    last = s;
  }
  tick.group = group;
  tick.solids = solids;
  tick.lights = ctx.lights;
  tick.yards = ctx.yards;
  tick.dispose = () => {
    group.removeFromParent();
    for (const mesh of group.children) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    material.dispose();
  };
  return tick;
}
