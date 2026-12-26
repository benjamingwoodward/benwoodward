// What still water shows: the same scene seen by a camera under the surface.
import * as T from 'three';
import { MIRROR_LAYER } from './place.js';

const HALF = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);          // from -1..1 to 0..1

/**
 * mirrored(camera) -> { camera, matrix }. Draw the scene with that camera into a texture. In the water shader:
 *   vec4 m = uMirrorM * vec4(P, 1.); vec3 c = texture2D(uMirror, m.xy / m.w).rgb;      add ripples to m.xy / m.w
 * Everything below the water is cut off. Small detail is left out, and every place is one simple shape.
 */
export function makeMirror() {
  const twin = new T.PerspectiveCamera(), matrix = new T.Matrix4(), answer = { camera: twin, matrix };
  const target = new T.Vector3(), up = new T.Vector3(), water = new T.Plane(), cut = new T.Vector4(), corner = new T.Vector4();
  twin.userData.rough = true;
  twin.layers.enable(MIRROR_LAYER);
  return camera => {
    camera.updateMatrixWorld();
    const { x, y, z } = camera.position;
    target.set(0, 0, -1).applyQuaternion(camera.quaternion).add(camera.position);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    twin.near = camera.near; twin.far = camera.far;
    twin.position.set(x, -y, z);
    twin.up.set(up.x, -up.y, up.z);
    twin.lookAt(target.x, -target.y, target.z);
    twin.updateMatrixWorld(true);
    twin.projectionMatrix.copy(camera.projectionMatrix);
    matrix.copy(HALF).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse);

    // Tilt the near plane of the camera onto the water (Lengyel: Oblique View Frustum Depth Projection and Clipping).
    water.normal.set(0, 1, 0); water.constant = -.01;
    water.applyMatrix4(twin.matrixWorldInverse);
    const e = twin.projectionMatrix.elements;
    cut.set(water.normal.x, water.normal.y, water.normal.z, water.constant);
    corner.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cut.multiplyScalar(2 / cut.dot(corner));
    e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w;
    twin.projectionMatrixInverse.copy(twin.projectionMatrix).invert();
    return answer;
  };
}

/**
 * How much of the picture is water with land mirrored in it, from 0 to 1. Drawing the mirror picture costs a lot, and on most of
 * the road the only water in sight is the open sea, which mirrors nothing but the sky.
 */
export function makeReflectionMeter(ground) {
  const ROWS = 5, COLUMNS = 8, STEP = 3, REACH = 130, STEEP = .4;                      // whoever looks down into water steeper than this sees the bottom, not a mirror
  const eye = new T.Vector3(), ray = new T.Vector3();
  const edge = ground.info.size / 2 - 1, isLand = (x, z) => Math.abs(x) < edge && Math.abs(z) < edge && ground.height(x, z) > .3;
  /** Follows a ray to the water and up again. True if land is behind the water, low enough to show in it. */
  const meetsLand = () => {
    if (ray.y > -.004 || ray.y < -STEEP) return false;
    const down = eye.y / -ray.y, flat = Math.hypot(ray.x, ray.z);
    if (down > 400) return false;
    for (let t = STEP; t < down; t += STEP) if (ground.height(eye.x + ray.x * t, eye.z + ray.z * t) > eye.y + ray.y * t + .05) return false;      // ground, not water
    for (let t = down + STEP / 2; (t - down) * flat < REACH; t += STEP) {
      const x = eye.x + ray.x * t, z = eye.z + ray.z * t, rise = (t - down) * -ray.y;
      if (isLand(x, z) && ground.height(x, z) + 12 > rise) return true;
    }
    return false;
  };
  return camera => {
    let hits = 0;
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) {
      ray.set((i + .5) / COLUMNS * 2 - 1, (j + .5) / ROWS * 2 - 1, .5).unproject(camera).sub(eye).normalize();
      if (meetsLand()) hits++;
    }
    return hits / (ROWS * COLUMNS);
  };
}
