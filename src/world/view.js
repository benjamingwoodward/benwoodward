// Everything that can be seen, as one thing: the stage, its light and shadows, and the look that draws them.
import * as T from 'three';
import { makeLamplight } from './lamplight.js';
import { makeLight } from './light.js';
import { makeShadow } from './shadow.js';
import { openStage } from './stage.js';

const ROAD = 30, AIR = 70;                             // meters above the sea: up to here the camera has the light of the road, and from here on that of the air

/**
 * Resolves when the first picture can be drawn. What loads slowly joins later, without a pause.
 *   createLook  see look/plain.js
 *   phone       a small device
 *   casters     more objects that throw shadows
 * The other options go to openStage.
 */
export async function openView(canvas, createLook, { phone = false, ...options } = {}) {
  const stage = await openStage(canvas, { phone, helpers: phone ? 2 : 4, fineFrom: phone ? 24 : 36, ...options }), { U, camera, renderer, car } = stage;
  const look = await createLook(stage), casters = [...look.casters], light = makeLight(U, look.lights, look.air), lamplight = makeLamplight(stage.maps, stage.ground.info);
  const shadow = makeShadow(stage, { size: phone ? 2048 : 4096, casters });
  const sky = new T.Vector3(), lamp = new T.Vector3();
  let first = true;
  stage.on('place', part => { if (!part.fine) shadow.refresh(); });
  stage.on('planted', shadow.refresh);
  const warm = look.warm?.();                          // shaders are translated in the background while the shapes are on their way
  await stage.load(look.dress);
  await (warm ?? renderer.compileAsync(look.scene, camera));
  if (look.paint) stage.paint(look.paint);

  /** The car takes the light of the ground it stands on. */
  const lightCar = share => {
    lamplight(car.position.x, car.position.z, sky, lamp);
    U.uCarSky.value.lerp(sky, share);
    U.uCarLamp.value.lerp(lamp, share);
    U.uCarM.value.copy(car.matrixWorld).invert();
  };

  /** How much of the light is that of the air. On the way down that of the road is the goal from the first moment, so that its sun and its shadows are there when the camera arrives. */
  const high = lands => (lands ? 0 : T.MathUtils.smoothstep(camera.position.y, ROAD, AIR));

  /** The light of another place at once, with its shadows. */
  const cut = s => { light.cut(s, high()); shadow.drawAll(light.next[0]); };

  return {
    stage, look, light, shadow, lamplight, cut,
    /** Adds an object to the picture. It may move, and it throws shadows. */
    add(object) { look.scene.add(object); casters.push(object); shadow.refresh(); },
    /** level: 0 to 3, how much the device can do, see quality.js. */
    quality(level) { for (const part of [stage, shadow, look]) part.quality(level); },
    /** w, h: size in real pixels. dpr: real pixels per pixel of the page. */
    resize(w, h, dpr) {
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      look.resize(w, h, dpr);
    },
    /** One picture. s: the road meter whose light it is. jumped: the camera is somewhere else than a moment ago. lands: it is on its way down to the road. */
    draw(time, dt, s, jumped = false, lands = false) {
      renderer.info.reset();
      camera.updateMatrixWorld();
      if (first) cut(s);
      first = false;
      U.uTime.value = time;
      lightCar(jumped ? 1 : 1 - Math.exp(-dt * 8));
      light.update(dt, s, shadow, high(lands));
      shadow.update(dt, light.next);
      stage.sight.update(camera, jumped);
      look.render(camera, time, dt, jumped);
    },
    /** Often the graphics card is gone already. Whatever goes wrong with one part then, the others still have to end. */
    stop() {
      for (const end of [() => look.dispose?.(), shadow.dispose, stage.stop]) try { end(); } catch (error) { console.warn('Something was left behind:', error); }
    },
  };
}
