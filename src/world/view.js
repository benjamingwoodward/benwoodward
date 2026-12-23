// Everything that can be seen, as one thing: the stage, its light and shadows, and the look that draws them.
import * as T from 'three';
import { makeLamplight } from './lamplight.js';
import { makeLight } from './light.js';
import { makeShadow } from './shadow.js';
import { openStage } from './stage.js';

/**
 * Resolves when the first picture can be drawn. What loads slowly joins later, without a pause.
 *   createLook  see look/plain.js
 *   s           the road meter whose light the first picture has
 *   phone       a small device
 *   casters     more objects that throw shadows
 * The other options go to openStage.
 */
export async function openView(canvas, createLook, { phone = false, s = 0, ...options } = {}) {
  const stage = await openStage(canvas, { phone, helpers: phone ? 2 : 4, fineFrom: phone ? 24 : 36, ...options }), { U, camera, renderer, car } = stage;
  const look = await createLook(stage), casters = [...look.casters], light = makeLight(U, look.lights), lamplight = makeLamplight(stage.maps, stage.ground.info);
  const shadow = makeShadow(stage, { size: phone ? 2048 : 4096, budget: phone ? 120000 : 350000, casters });
  const sky = new T.Vector3(), lamp = new T.Vector3();
  stage.on('place', part => { if (!part.fine) shadow.refresh(); });
  const warm = look.warm?.();                          // shaders are translated in the background while the shapes are on their way
  await stage.load(look.dress);
  await (warm ?? renderer.compileAsync(look.scene, camera));
  if (look.paint) stage.paint(look.paint);
  light.cut(s);
  shadow.drawAll();

  /** The car takes the light of the ground it stands on. */
  const lightCar = share => {
    lamplight(car.position.x, car.position.z, sky, lamp);
    U.uCarSky.value.lerp(sky, share);
    U.uCarLamp.value.lerp(lamp, share);
    U.uCarM.value.copy(car.matrixWorld).invert();
  };

  return {
    stage, look, light, shadow, lamplight,
    /** Adds an object to the picture. It may move, and it throws shadows. */
    add(object) { look.scene.add(object); casters.push(object); shadow.refresh(); },
    /** w, h: size in real pixels. dpr: real pixels per pixel of the page. */
    resize(w, h, dpr) {
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      look.resize(w, h, dpr);
    },
    /** One picture. s: the road meter whose light it is. jumped: the camera is somewhere else than a moment ago. */
    draw(time, dt, s, jumped = false) {
      camera.updateMatrixWorld();
      U.uTime.value = time;
      lightCar(jumped ? 1 : 1 - Math.exp(-dt * 8));
      light.update(dt, s, shadow.fits());
      shadow.update(dt);
      stage.sight.update(camera, jumped);
      look.render(camera, time, dt, jumped);
    },
    /** The light of another place at once, with its shadows. */
    cut(s) { light.cut(s); shadow.drawAll(); },
    stop() { look.dispose?.(); shadow.dispose(); stage.stop(); },
  };
}
