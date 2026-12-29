// Shadows of the sun and the moon.
//
// The island stands still, so its shadows are drawn once for every light, and again only when a new place has arrived.
// That takes a while, so it is spread over several frames: first what stands near the car, then the rest. There are two maps for it.
// One is in use, and meanwhile the other one is drawn for the light that comes next. When that light is there, it fades in over the first.
// The car and everything else that moves near it have a small, sharp map of their own that is drawn in every frame.
import * as T from 'three';

const FADE = .6;                                       // seconds in which a new map replaces the old one
const REACH = 13;                                      // meters around the car that the small map covers
const SMALL = .24;                                     // meters: what moves and is not even twice as long as this throws no shadow, such as the ears of an animal
const TALL = 14;                                       // hardly anything on the island is higher than this above its ground
const LIFT = .05;                                      // shadows start this many meters behind what throws them, so that surfaces do not shade themselves
const FRESH = 4;                                       // sending a shape to the graphics card for the first time takes about as long as drawing it this many times
const RICH = { triangles: 250000, objects: 40 }, PLAIN = { triangles: 16000, objects: 8 };       // of the large map per frame
const AHEAD = .5, HURRY = 5;                           // times as much: as long as nobody waits for the map, and at most when the sun has to wait for its shadows
const DIM = .015;                                      // light weaker than this throws no visible shadow
const NEAR = 45;                                       // meters around the car: once everything in there is drawn, a map can be used, and the rest follows
const CLOSE = .32;                                     // radians: nobody notices that shadows belong to a sun that is so far away from the real one

// one for single things and one for those that are there many times: three.js looks for the shader again whenever a material changes between the two
const [paint, many] = [0, 1].map(() => new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }));
const triangles = ({ geometry: { index, attributes, userData }, count = 1 }) => (userData.whole ?? (index ?? attributes.position).count) / 3 * count;

/**
 * A picture that holds nothing but depth. Three.js gives every picture a color part as well, which would take half as much memory again
 * and which nobody looks at. So this one brings a frame of its own.
 */
function makeDepthPicture(renderer, size) {
  const gl = renderer.getContext(), frame = gl.createFramebuffer(), depthTexture = new T.DepthTexture(size, size, T.UnsignedShortType);
  depthTexture.compareFunction = T.LessEqualCompare;
  depthTexture.minFilter = depthTexture.magFilter = T.LinearFilter;
  depthTexture.needsUpdate = true;
  renderer.initTexture(depthTexture);
  renderer.state.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, renderer.properties.get(depthTexture).__webglTexture, 0);
  gl.drawBuffers([gl.NONE]);
  renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
  const target = new T.WebGLRenderTarget(size, size, { depthTexture });
  renderer.setRenderTargetFramebuffer(target, frame);
  return target;
}

/** A shadow map: a depth picture, and the camera that takes it from where the light is. */
function makeMap(renderer, size) {
  const target = makeDepthPicture(renderer, size), camera = new T.OrthographicCamera();
  return { target, camera, matrix: new T.Matrix4(), toward: new T.Vector3(0, 1, 0), size, news: -1, usable: false, whole: false };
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

/** Is an object to be seen, with everything it is part of? What has been taken out of the scene is not. */
const isShown = object => { let top = object; while (top.visible && top.parent) top = top.parent; return top.visible && !!top.isScene; };

/** Copies of meshes that share shape and position with them, so that the light's camera can draw them without touching the scene. */
function makeCopies(culled) {
  const scene = new T.Scene(), copies = new Map(), pairs = [];
  scene.matrixWorldAutoUpdate = false;
  return {
    scene, pairs,
    of(mesh) {
      if (copies.has(mesh)) { const known = copies.get(mesh); known.geometry = mesh.geometry; return known; }      // while it has slept it may have got a new one, see doze.js
      const copy = mesh.isInstancedMesh ? new T.InstancedMesh(mesh.geometry, many, 0) : new T.Mesh(mesh.geometry, paint);
      if (mesh.isInstancedMesh) Object.assign(copy, { instanceMatrix: mesh.instanceMatrix, count: mesh.count });
      copy.matrixWorld = mesh.matrixWorld;
      copy.onBeforeRender = mesh.onBeforeRender;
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
export function makeShadow({ renderer, U, ground, world, car }, { size = 4096, casters = [] } = {}) {
  let shown = makeMap(renderer, size), next = makeMap(renderer, size), job = null, fade = 1, news = 0, most = RICH;                          // news: how often something new has arrived
  const small = makeMap(renderer, Math.min(size / 2, 1024)), still = makeCopies(false), moving = makeCopies(true);
  const known = new WeakSet(), box = new T.Box3(), ball = new T.Sphere(), point = new T.Vector3(), center = new T.Vector3(), sun = U.uSun.value;

  // all shapes share four shaders: with normals or without, and there once or many times. They should be ready before the first map is drawn
  const samples = new T.Group(), full = new T.PlaneGeometry(), bare = new T.BufferGeometry().setAttribute('position', full.attributes.position);
  for (const shape of [full, bare]) samples.add(new T.Mesh(shape, paint), new T.InstancedMesh(shape, many, 1));
  renderer.compileAsync(samples, small.camera).catch(() => {});                              // nobody waits for them: the island can do without shadows

  U.uShadow.value = U.uShadowOld.value = shown.target.depthTexture;
  U.uShadowCar.value = small.target.depthTexture;

  // points on the ground and above it, to find out which part of the light's view the island fills
  const land = [];
  const edge = ground.info.size / 2 - 4; for (let x = -edge; x <= edge; x += 8) for (let z = -edge; z <= edge; z += 8) {
    const y = ground.height(x, z);
    if (y > -.5) land.push(new T.Vector3(x, Math.max(y, 0) - .5, z), new T.Vector3(x, y + TALL, z));
  }

  const isSmall = ({ geometry }) => { if (!geometry.boundingSphere) geometry.computeBoundingSphere(); return geometry.boundingSphere.radius < SMALL; };

  for (const { camera } of [shown, next]) camera.userData.rough = true;                       // only for places that throw the shadow of their one shape, because their pieces sleep: see joinedMesh in place.js

  /** Finds everything that throws a shadow. Glass and small detail do not. Returns what belongs into the large map. */
  const collect = () => {
    const list = ground.parts.map(still.of);
    for (const root of [world, car, ...casters]) root.traverse(object => {
      const { moves, clear, fine, asleep, stands, shadow } = object.userData;
      if (!object.isMesh || clear || fine || asleep || shadow === false && !stands) return;
      if (root === car || moves && !isSmall(object)) moving.of(object); else if (!moves) list.push(still.of(object));
    });
    return list;
  };

  const draw = (map, { scene, pairs }, clear) => {
    const { autoClear } = renderer, before = renderer.getRenderTarget();
    for (const { mesh, copy } of pairs) if (mesh.isInstancedMesh) copy.count = mesh.userData.shadowCount ?? mesh.count;
    renderer.autoClear = false;
    renderer.setRenderTarget(map.target);
    if (clear) renderer.clear();
    renderer.render(scene, map.camera);
    renderer.setRenderTarget(before);
    renderer.autoClear = autoClear;
  };

  /** Meters from the car to an object. The ground is everywhere, and so are trees and stones, which are many in one. */
  const distance = ({ isInstancedMesh, geometry, matrixWorld }) => {
    if (isInstancedMesh || !geometry.boundingSphere) return 0;
    ball.copy(geometry.boundingSphere).applyMatrix4(matrixWorld);
    return ball.distanceToPoint(point.setFromMatrixPosition(car.matrixWorld));
  };

  /** How long an object takes, in triangles. place.js lets go of the numbers of a shape once the graphics card has them. */
  const cost = copy => triangles(copy) * (copy.geometry.index?.array && !known.has(copy.geometry) ? FRESH : 1);

  /** Starts to draw the map that is not in use, for a sun that stands there. */
  const begin = light => {
    turn(next, light);
    box.makeEmpty();
    for (const p of land) box.expandByPoint(point.copy(p).applyMatrix4(next.camera.matrixWorldInverse));
    box.max.z += 10;
    frame(next, box);
    const all = collect().map(copy => ({ copy, far: distance(copy) })).sort((a, b) => a.far - b.far);
    for (const { copy } of still.pairs) copy.visible = false;
    Object.assign(next, { news, usable: false, whole: false });
    job = { map: next, list: all.map(({ copy }) => copy), near: all.filter(({ far }) => far < NEAR).length, at: 0 };
  };

  /** Draws the next objects of the large map: at least one, and then as many as there is time for. share: how many times as much as usual. */
  const proceed = share => {
    const { map, list, near, at } = job, limit = most.triangles * share, objects = most.objects * share;
    let end = at, sum = 0;
    do {
      list[end].visible = true;
      sum += cost(list[end]);
      known.add(list[end].geometry);
      end++;
    } while (end < list.length && sum + cost(list[end]) <= limit && end - at < objects);
    draw(map, still, at === 0);
    for (let i = at; i < end; i++) list[i].visible = false;
    job.at = end;
    map.usable = end >= near;
    map.whole = end === list.length;
    if (map.whole) job = null;
  };

  /** From now on the other map is in use. start: 0 if it fades in, 1 if it is there at once. */
  const swap = start => { [shown, next] = [next, shown]; fade = start; };

  /** Is at least one copy of a mesh close enough to the car for the small map? Three.js finds that out only for things that are there once. */
  const isClose = ({ isInstancedMesh, instanceMatrix, count }) => {
    if (!isInstancedMesh) return true;
    const { array } = instanceMatrix, { 12: x, 14: z } = car.matrixWorld.elements;
    for (let i = 0; i < count * 16; i += 16) if (Math.hypot(array[i + 12] - x, array[i + 14] - z) < REACH * 1.8) return true;
    return false;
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
    for (const { mesh, copy } of moving.pairs) copy.visible = isShown(mesh) && isClose(mesh);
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

  const off = ({ toward }, light) => toward.angleTo(light);                                 // from the sun of a map to another sun
  const belongs = (map, light) => off(map, light) < .01;
  const serves = (map, light) => map.whole && map.news === news && belongs(map, light);
  const lack = light => !serves(shown, light) && !serves(next, light);
  const fit = light => off(shown, light) < CLOSE || next.usable && off(next, light) < CLOSE;

  /** How much of a map to draw in this frame. If the sun waits for it, slow devices draw more at a time. */
  const share = (dt, now) => (!belongs(job.map, now) ? AHEAD : fit(now) ? 1 : Math.min(Math.max(dt * 60, 1), most === PLAIN ? 1.35 : HURRY));

  return {
    /** Something new stands on the island. */
    refresh() { news++; },
    /** Some shapes have just gone. What is being drawn right now has to begin again without them. */
    again() { if (job) { job = null; next.usable = false; news++; } },
    /** Are there shadows for a sun that stands there? */
    fit,
    /** Everything at once, for the first picture. */
    drawAll(light) { begin(light); proceed(Infinity); swap(1); publish(); },
    /** level: 0 to 3, how much the device can do. */
    quality(level) { most = level > 1 ? RICH : PLAIN; small.camera.userData.rough = level < 2; },
    /** Call once per frame, after the light, with the sun whose shadows are needed now, and the one that comes next. */
    update(dt, [now, soon]) {
      const { x, y, z } = U.uSunC.value, lit = Math.max(x, y, z) > DIM;
      if (job && !belongs(job.map, now) && !belongs(job.map, soon)) job = null;
      if (job) proceed(share(dt, now));
      if (fade < 1) fade = lit ? Math.min(fade + dt / FADE, 1) : 1;
      else if (next.usable && off(next, sun) < off(shown, sun) || next.whole && next.news > shown.news && belongs(next, now)) swap(lit ? 0 : 1);
      else if (!job && serves(shown, now)) { if (lack(soon)) begin(soon); }
      else if (!job && lack(now)) begin(now);
      publish();
      if (lit) drawMoving();
      U.uShadowCarTexel.value = lit ? 1 / small.size : 0;
    },
    dispose() { for (const { target } of [shown, next, small]) { target.depthTexture.dispose(); target.dispose(); } },
  };
}
