// What still water shows: a small picture of the island taken by a camera under the surface (see ../mirror.js). The dabs on the water take their
// colors from it. It has only the underpainting in it, because they blur it anyway.
import * as T from 'three';
import { drawable } from './drawable.js';

const WIDER = 1.6;                                     // it shows this much more than the real picture, because the dabs look past its edges
const FADE = .4;                                       // seconds until reflections are there or gone

/** Adds uMirror, uMirrorM and uMirrored to the uniforms U. The shaders that use them are in water.js. */
export function makeReflection({ stage, renderer, U }, scene) {
  const target = new T.WebGLRenderTarget(8, 8, { ...drawable(renderer), generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), wide = new T.PerspectiveCamera();
  const picture = { value: target.texture }, matrix = { value: new T.Matrix4() }, strength = { value: 0 };
  let frame = 0, wanted = 0, empty = true;             // empty: the picture has a new size, so there is nothing in it yet
  Object.assign(U, { uMirror: picture, uMirrorM: matrix, uMirrored: strength });
  return {
    resize(w, h) { target.setSize(Math.max(w >> 2, 8), Math.max(h >> 2, 8)); empty = true; },
    /** Call before the picture itself is drawn. Every second time is enough for water. jumped: the camera is somewhere else than a moment ago. */
    update(camera, dt, jumped) {
      frame++;
      if (jumped || frame % 4 === 0) wanted = stage.reflections(camera) > 0 ? 1 : 0;
      strength.value = jumped ? wanted : Math.min(1, Math.max(0, strength.value + (wanted ? dt : -dt) / FADE));
      if (!strength.value || frame % 2 && !jumped && !empty) return;
      wide.copy(camera, false);
      wide.fov = Math.atan(Math.tan(camera.fov * Math.PI / 360) * WIDER) * 360 / Math.PI;
      wide.updateProjectionMatrix();
      const twin = stage.mirrored(wide);
      matrix.value.copy(twin.matrix);
      picture.value = null;                            // nothing may read this picture while it is drawn
      renderer.setRenderTarget(target);
      renderer.render(scene, twin.camera);
      picture.value = target.texture;
      empty = false;
    },
    dispose() { target.dispose(); },
  };
}
