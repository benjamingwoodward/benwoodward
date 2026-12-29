// Everything that can be seen, as one thing: the stage, its light and shadows, and the look that draws them.
//
// A look decides how everything is drawn, see look/index.js. createLook(stage) gets the stage and returns:
//   scene                   where others may add their objects
//   casters                 its own objects that throw shadows (trees)
//   lights, air, morning    its lights along the road, optional: one for the island seen from the air, and one for that after the ending, see light.js
//   material(vertex, fragment, options)   for others who bring their own shapes. The fragment shader may use everything in COMMON, and
//                           lit(color, P, N, sky, lamp, glow)   how a surface of this color looks at P, with the haze in front of it
//                           arrived(P, rnd)                     0 to 1: is the point finished, or still a sketch?
//                           put(color, alpha)                   the end of every shader. All colors are linear
//   dress(part)             gives new meshes their materials; may take its time and return a promise. See makePart in stage.js.
//                           mesh.userData.lines holds what drawPiece in painter.js has found
//   paint(part)             optional: the same part a second time, now with mesh.userData.strokes, what paintPart has found
//   warm()                  optional: translates all shaders in the background, resolves when that is done
//   resize(w, h, dpr)       the picture has a new size, in real pixels
//   quality(level)          0 (weak phone) to 3 (strong computer)
//   render(camera, time, dt, jumped)   jumped: the camera is somewhere else than a moment ago
//   follow({ drive, road }) optional, called once: what the car does, for tracks and spray
//   arrive(x, z, radius)    everything inside this circle shall be finished, the rest may still be a sketch. Called in every frame
//   foresee(meters)         optional: the light of these road meters will be needed soon, although the car is not there
//   arrive('all')           everything shall be finished
//   arrive('here', x, z, radius)   from now on exactly this circle is finished, and those told right after it. The rest is a sketch (again)
//   finish()                optional: the sketch itself is complete at once, no line is still being drawn
//   shake(at, strength, way)   optional: something has hit the tree at this point, from 0 to 1. way: [x, z], where the push goes. Without it, the way of the car
//   shed(tree)              optional: this tree, one of the solids, loses snow or leaves, see look/air/shaken.js
//   burst(kind, count, at, options)   optional: throws confetti, snow or drops into the air, see look/air/spray.js
//   dispose()
// No shader may use more than 16 textures: that is all WebGL 2 promises, and iPhones have no more. The one of the ground uses 14.
import * as T from 'three';
import { makeLamplight } from './lamplight.js';
import { makeLight } from './light.js';
import { restForGood } from './place.js';
import { makeShadow } from './shadow.js';
import { breathe, openStage } from './stage.js';

const ROAD = 30, AIR = 70;                             // meters above the sea: up to here the camera has the light of the road, and from here on that of the air

/** Sends the pictures of the ground to the graphics card, one after the other, so that the first picture does not have to wait for all of them. */
async function sendMaps({ maps, renderer }) {
  for (const map of Object.values(maps)) if (map.image) { await breathe(); renderer.initTexture(map); }
}

/**
 * Resolves when the first picture can be drawn. What loads slowly joins later, without a pause.
 *   createLook  see above
 *   phone       a small device
 *   frugal      as little memory as possible, see main.js
 *   casters     more objects that throw shadows
 * The other options go to openStage.
 */
export async function openView(canvas, createLook, { phone = false, frugal = false, ...options } = {}) {
  const stage = await openStage(canvas, { phone, frugal, helpers: frugal ? 1 : phone ? 2 : 4, fineFrom: phone ? 32 : 56, ...options }), { U, camera, renderer, car } = stage;
  const lamplight = await makeLamplight(stage.maps, stage.ground.info);                // before anything is drawn, because then the page forgets these pictures
  const look = await createLook(stage), casters = [...look.casters], light = makeLight(U, look.lights, look.air, look.morning);
  const shadow = makeShadow(stage, { size: frugal ? 1024 : phone ? 2048 : 4096, casters });
  const sky = new T.Vector3(), lamp = new T.Vector3();
  let first = true;
  let dims = null;
  let beams = null;                                    // how bright the headlights are, or null: as the light of the place wants them
  stage.on('place', part => { if (!part.fine) shadow.refresh(); });
  stage.on('planted', shadow.refresh);
  stage.on('wakes', shadow.refresh);
  stage.on('sleeps', shadow.again);
  const warm = look.warm?.();                          // shaders are translated in the background while the shapes are on their way
  warm?.catch(() => {});                               // whoever waits for it below still hears of it
  const sent = sendMaps(stage);
  await stage.load(look.dress);
  await sent;
  await (warm ?? renderer.compileAsync(look.scene, camera));
  if (look.paint) stage.paint(look.paint);

  /** The car takes the light of the ground it stands on. */
  const lightCar = share => {
    lamplight(car.position.x, car.position.z, sky, lamp);
    U.uCarSky.value.lerp(sky, share);
    U.uCarLamp.value.lerp(lamp, share);
    U.uCarM.value.copy(car.matrixWorld).invert();
    if (stage.carModel.spare) U.uSpareM.value.copy(stage.carModel.spare.matrixWorld).invert();
  };

  /** How much of the light is that of the air. On the way down that of the road is the goal from the first moment, so that its sun and its shadows are there when the camera arrives. */
  const high = lands => (lands ? 0 : T.MathUtils.smoothstep(stage.aloft(), ROAD, AIR));

  /** The light of another place at once, with its shadows. lands: the camera will be on the road in the next picture. */
  const cut = (s, ended, lands) => { light.cut(s, high(lands), ended); shadow.drawAll(light.next[0]); };

  return {
    stage, look, light, shadow, lamplight, cut,
    /** Adds a group to the picture. It throws shadows. It stays where it is, and so do its meshes: only their copies move, see loose.js. */
    add(group) { look.scene.add(group); restForGood(group); casters.push(group); shadow.refresh(); },
    /** Something has come into a group that is already there: it throws a shadow as well. */
    renew() { shadow.refresh(); },
    /** The headlights: 0 to 1, or null, then they come on in the dark by themselves. */
    headlights(strength = null) { beams = strength; },
    /** How much of its lamplight the place has switched on, how dark it has made itself, how strong its northern lights are, and how much light all lamps of the island may give: { light, dark, aurora, calm }, 0 to 1. Null: as usual. */
    dim(how) { dims = how; },
    /** level: 0 to 3, how much the device can do, see quality.js. */
    quality(level) { for (const part of [stage, shadow, look]) part.quality(level); },
    /** The size on the page, see screen.js. dpr: real pixels per pixel of the page. The camera is that of the window, and what lies beyond it is added to its picture, see aim() in chase.js. */
    resize({ width, height, above, below }, dpr) {
      const w = Math.round(width * dpr), h = Math.round((above + height + below) * dpr);
      // The dimensions already include the adaptive scale. Set all three
      // together so a rotation never resets the canvas to its old size first.
      renderer.setDrawingBufferSize(w, h, 1);
      camera.aspect = width / height;
      camera.userData.beyond = { above: above / height, below: below / height };
      camera.updateProjectionMatrix();
      look.resize(w, h, dpr, { above, below });
    },
    /**
     * One picture. s: the road meter whose light it is. jumped: the camera is somewhere else than a moment ago. lands: it is on its way down to the road. ended: the drive is over.
     * For the film of the first flight, see film.js: soon: the road meter whose light comes next. haste: so many times as fast the light changes. leaps: the camera is somewhere else, but nobody should notice.
     */
    draw(time, dt, s, jumped = false, lands = false, ended = false, { soon, haste = 1, leaps = false } = {}) {
      renderer.info.reset();
      // From the final aerial view the pen can be over a kilometre away.
      // Keep it in front of the sea's fixed depth (look/beyond.js), then
      // recover the close lens before returning to the car.
      if (ended) {
        const near = .3 + T.MathUtils.smoothstep(camera.position.y, 100, 290);
        if (camera.near !== near) {
          camera.near = near;
          camera.updateProjectionMatrix();
        }
      }
      camera.updateMatrixWorld();
      if (first) cut(s, ended);
      first = false;
      U.uTime.value = time;
      lightCar(jumped ? 1 : 1 - Math.exp(-dt * 8));
      light.update(dt * haste, s, shadow, high(lands), ended, soon);
      U.uLamp.calm = dims?.calm ?? 1;
      if (dims) { U.uLamp.value *= dims.light * dims.calm; U.uAurora.value *= dims.aurora; for (const name of ['uSunC', 'uUp', 'uLow', 'uGround']) U[name].value.multiplyScalar(1 - .8 * dims.dark); }
      if (beams !== null) U.uBeams.value = beams;
      shadow.update(dt, light.next);
      stage.sight.update(camera, jumped || leaps);
      stage.rest(dt, jumped || leaps, U.cinemaTime != null);
      look.render(camera, time, dt, jumped, haste);
    },
    /** Often the graphics card is gone already. Whatever goes wrong with one part then, the others still have to end. */
    stop() {
      for (const end of [() => look.dispose?.(), shadow.dispose, stage.stop]) try { end(); } catch (error) { console.warn('Something was left behind:', error); }
    },
  };
}
