// Shadows of the sun and the moon.
//
// The island stands still, so its shadows are drawn once, and again only when the light has turned a little or a new place has arrived.
// That takes a while, so it is spread over several frames, into a second map that then fades in over the first.
// The car and everything else that moves near it have a small, sharp map of their own that is drawn in every frame.
import * as T from 'three';

const FADE = .6;                                       // seconds in which a new map replaces the old one
const REACH = 13;                                      // meters around the car that the small map covers
const TALL = 14;                                       // hardly anything on the island is higher than this above its ground
const LIFT = .05;                                      // shadows start this many meters behind what throws them, so that surfaces do not shade themselves
const FRESH = 4;                                       // sending a shape to the graphics card for the first time takes about as long as drawing it this many times
const RICH = { triangles: 250000, objects: 40 }, PLAIN = { triangles: 25000, objects: 8 };       // of the large map per frame
const DIM = .015;                                      // light weaker than this throws no visible shadow
const ELSEWHERE = .6;                                  // radians: if the light has turned this far while a map is being drawn, nobody needs that map any more

const paint = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
const triangles = ({ geometry: { index, attributes, userData }, count = 1 }) => (userData.whole ?? (index ?? attributes.position).count) / 3 * count;

/** A shadow map: a depth picture, and the camera that takes it from where the light is. */
function makeMap(size) {
  const depthTexture = new T.DepthTexture(size, size, T.UnsignedShortType);
  depthTexture.compareFunction = T.LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = T.LinearFilter;
  // every picture needs a color part too, so take the smallest there is
  const target = new T.WebGLRenderTarget(size, size, { format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture });
  const camera = new T.OrthographicCamera();
  return { target, camera, matrix: new T.Matrix4(), toward: new T.Vector3(0, 1, 0), size };
}

/** Turns the camera of a map so that it looks along the light. */
function turn({ camera, toward }, light) {
  toward.copy(light);
  camera.position.copy(light).multiplyScalar(100);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
}

/** Sets which part of the island a map covers: a box in the camera's own directions. */
function frame({ camera, matrix }, { min, max }) {
  Object.assign(camera, { left: min.x, right: max.x, bottom: min.y, top: max.y, near: -max.z, far: -min.z });
  camera.updateProjectionMatrix();
  matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5 - LIFT / (max.z - min.z), 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
}

/** Is an object to be seen, with everything it is part of? */
const isShown = object => { for (let o = object; o; o = o.parent) if (!o.visible) return false; return true; };

/** Copies of meshes that share shape and position with them, so that the light's camera can draw them without touching the scene. */
function makeCopies(culled) {
  const scene = new T.Scene(), copies = new Map(), pairs = [];
  scene.matrixWorldAutoUpdate = false;
  return {
    scene, pairs,
    of(mesh) {
      if (copies.has(mesh)) return copies.get(mesh);
      const copy = mesh.isInstancedMesh ? new T.InstancedMesh(mesh.geometry, paint, 0) : new T.Mesh(mesh.geometry, paint);
      if (mesh.isInstancedMesh) copy.instanceMatrix = mesh.instanceMatrix;
      copy.matrixWorld = mesh.matrixWorld;
      if (!mesh.isBatchedMesh) copy.onBeforeRender = mesh.onBeforeRender;           // a batch leaves out what is not in the picture, a shadow needs all of it
      copy.frustumCulled = culled && !mesh.isInstancedMesh;
      copies.set(mesh, copy);
      pairs.push({ mesh, copy });
      scene.add(copy);
      return copy;
    },
  };
}

/**
 * size: pixels of the large map.
 * casters: more objects that throw shadows, such as the trees of a look. They may grow over time.
 * Meshes with userData.moves go into the small map. Those with userData.shadow === false throw none.
 */
export function makeShadow({ renderer, U, ground, groundMesh, world, car }, { size = 4096, casters = [] } = {}) {
  let shown = makeMap(size), next = makeMap(size), job = null, fade = 1, stale = true, most = RICH;
  const small = makeMap(1024), still = makeCopies(false), moving = makeCopies(true);
  const box = new T.Box3(), point = new T.Vector3(), center = new T.Vector3(), sun = U.uSun.value;

  // The browser refuses to draw anything that reads a map which does not exist yet. So all of them are there from the start, even if neither sun nor moon shines in the first picture.
  for (const { target } of [shown, next, small]) renderer.initRenderTarget(target);
  U.uShadow.value = U.uShadowOld.value = shown.target.depthTexture;
  U.uShadowCar.value = small.target.depthTexture;

  // points on the ground and above it, to find out which part of the light's view the island fills
  const land = [];
  for (let x = -76; x <= 76; x += 8) for (let z = -76; z <= 76; z += 8) {
    const y = ground.height(x, z);
    if (y > -.5) land.push(new T.Vector3(x, Math.max(y, 0) - .5, z), new T.Vector3(x, y + TALL, z));
  }

  /** Finds everything that throws a shadow. Glass and small detail do not. Returns what belongs into the large map. */
  const collect = () => {
    const list = [still.of(groundMesh)];
    for (const root of [world, car, ...casters]) root.traverse(object => {
      const { moves, clear, fine, shadow } = object.userData;
      if (!object.isMesh || clear || fine || shadow === false) return;
      if (moves || root === car) moving.of(object); else list.push(still.of(object));
    });
    return list;
  };

  const draw = (map, { scene, pairs }, clear) => {
    const { autoClear } = renderer, before = renderer.getRenderTarget();
    for (const { mesh, copy } of pairs) if (mesh.isInstancedMesh) copy.count = mesh.count;
    renderer.autoClear = false;
    renderer.setRenderTarget(map.target);
    if (clear) renderer.clear();
    renderer.render(scene, map.camera);
    renderer.setRenderTarget(before);
    renderer.autoClear = autoClear;
  };

  /** Starts a new large map for where the light is now. */
  const begin = () => {
    turn(next, sun);
    box.makeEmpty();
    for (const p of land) box.expandByPoint(point.copy(p).applyMatrix4(next.camera.matrixWorldInverse));
    box.max.z += 10;
    frame(next, box);
    const list = collect();
    for (const { copy } of still.pairs) copy.visible = false;
    job = { list, at: 0 };
    stale = false;
  };

  /** Draws the next few objects of the large map. */
  const proceed = ({ triangles: limit, objects }) => {
    const { list, at } = job;
    let end = at;
    for (let sum = 0; end < list.length && sum < limit && end - at < objects; end++) {
      const copy = list[end], fresh = copy.geometry.index?.array;                      // place.js lets go of the numbers once they are there
      copy.visible = true;
      sum += triangles(copy) * (fresh ? FRESH : 1);
    }
    draw(next, still, at === 0);
    for (let i = at; i < end; i++) list[i].visible = false;
    job.at = end;
    if (end < list.length) return;
    [shown, next] = [next, shown];
    job = null;
    fade = 0;
  };

  /** The small map around the car. It moves in steps of whole pixels, otherwise the edges of shadows would crawl. */
  const drawMoving = () => {
    const pixel = 2 * REACH / small.size;
    turn(small, sun);
    center.setFromMatrixPosition(car.matrixWorld).applyMatrix4(small.camera.matrixWorldInverse);
    center.x = Math.round(center.x / pixel) * pixel;
    center.y = Math.round(center.y / pixel) * pixel;
    box.min.copy(center).subScalar(REACH);
    box.max.copy(center).addScalar(REACH);
    frame(small, box);
    for (const { mesh, copy } of moving.pairs) copy.visible = isShown(mesh);
    draw(small, moving, true);
    U.uShadowCar.value = small.target.depthTexture;
    U.uShadowCarM.value.copy(small.matrix);
  };

  const publish = () => {
    const old = fade < 1 ? next : shown;               // the other map may be empty, or half done
    U.uShadow.value = shown.target.depthTexture;
    U.uShadowM.value.copy(shown.matrix);
    U.uShadowOld.value = old.target.depthTexture;
    U.uShadowOldM.value.copy(old.matrix);
    U.uShadowTexel.value = 1 / size;
    U.uShadowFade.value = fade;
  };

  /** How far the light may turn before the shadows are drawn again. The lower it stands, the faster they grow. */
  const patience = () => Math.max(sun.y * 6, .6) * Math.PI / 180;

  return {
    /** Something new stands on the island. */
    refresh() { stale = true; },
    /** Do the shadows belong to where the light comes from now? */
    fits: () => shown.toward.angleTo(sun) < .16,
    /** Everything at once, for the first picture. */
    drawAll() { begin(); proceed({ triangles: Infinity, objects: Infinity }); fade = 1; publish(); },
    /** level: 0 to 3, how much the device can do. */
    quality(level) { most = level > 1 ? RICH : PLAIN; small.camera.userData.rough = level < 2; },
    /** Call once per frame, after the light. */
    update(dt) {
      const { x, y, z } = U.uSunC.value, lit = Math.max(x, y, z) > DIM;
      if (job && next.toward.angleTo(sun) > ELSEWHERE) begin();
      else if (job) proceed(most);
      else if (fade < 1) fade = lit ? Math.min(fade + dt / FADE, 1) : 1;
      else if (stale || shown.toward.angleTo(sun) > patience()) begin();
      publish();
      if (lit) drawMoving();
      U.uShadowCarTexel.value = lit ? 1 / small.size : 0;
    },
    dispose() { for (const { target } of [shown, next, small]) { target.depthTexture.dispose(); target.dispose(); } },
  };
}
