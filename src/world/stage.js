// The stage: loads the island and builds everything that can be seen, except how it looks.
// A look (see look/plain.js) brings the materials, the trees, the water and the sky, and draws the picture.
//
// The ground comes first. Then the places arrive one after the other: their big shapes, and later their small detail.
import * as T from 'three';
import { makeCar } from './car.js';
import { makeEvents } from './events.js';
import { makeFiles } from './files.js';
import { COMMON, MAT, VARYING, VERTEX } from './glsl.js';
import { makeMirror, makeReflectionMeter } from './mirror.js';
import { addPieces, FINE_LAYER, makePlace } from './place.js';
import { makeSight } from './sight.js';
import { heightReader } from './unpack.js';

const CAR = 'defender';
const MAPS = { color: 'ground-color', mixA: 'ground-mix-a', mixB: 'ground-mix-b', shade: 'ground-shade', lamps: 'ground-lamps', shore: 'shore' };
const PATIENCE = 8000;                                 // if nothing arrives for this many milliseconds, start without the rest
const AT_ONCE = 60000;                                 // new triangles per frame, so that sending them to the graphics card does not show

async function json(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer.json();
}

/** A picture used as data: no color conversion. It covers the whole map, north up. */
async function picture(url) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const texture = new T.Texture(image);
  texture.colorSpace = T.NoColorSpace; texture.minFilter = T.LinearMipmapLinearFilter; texture.anisotropy = 4; texture.needsUpdate = true;
  return texture;
}

/** Everything a shader can ask about the light. light.js and shadow.js change the values, never the objects around them. */
function makeUniforms(maps) {
  const U = {};
  for (const name of ['uSun', 'uSunC', 'uUp', 'uLow', 'uGround', 'uZenith', 'uHorizon', 'uHaze']) U[name] = { value: new T.Vector3() };
  for (const name of ['uShadowM', 'uShadowOldM', 'uShadowCarM', 'uCarM']) U[name] = { value: new T.Matrix4() };
  for (const name of ['uShadow', 'uShadowOld', 'uShadowCar']) U[name] = { value: null };
  for (const name of ['uTime', 'uFog', 'uLamp', 'uShadowTexel', 'uShadowCarTexel', 'uBeams', 'uSnow', 'uLeaves', 'uPetals', 'uAurora', 'uStars']) U[name] = { value: 0 };
  Object.assign(U, { uShadowFade: { value: 1 }, uCarSky: { value: new T.Vector3(1, 1, 1) }, uCarLamp: { value: new T.Vector3() } });
  for (const [key, map] of Object.entries({ uColor: maps.color, uMixA: maps.mixA, uMixB: maps.mixB, uShade: maps.shade, uLamps: maps.lamps, uShore: maps.shore })) U[key] = { value: map };
  return U;
}

function makeGround(info, land) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(land.position, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(land.normal, 3));
  geometry.setIndex(new T.BufferAttribute(land.index, 1));
  geometry.computeBoundingSphere();
  return { info, geometry, heights: land.heights, height: heightReader(info, land.heights) };
}

/** Lets the browser draw a frame. A hidden tab draws none, so do not wait for long. */
const breathe = () => new Promise(done => { const late = setTimeout(done, 60); requestAnimationFrame(() => { clearTimeout(late); done(); }); });

/**
 * Opens the stage on a canvas. Resolves when the ground is here, throws if the browser cannot do WebGL 2.
 *   strict: also throw if there is no graphics card, because then every picture would take ages
 *   helpers: how many files may load at the same time
 *   fineFrom: small detail is drawn up to this many meters away
 *   progress(0..1): is told how much of the first picture has arrived
 */
export async function openStage(canvas, { base = '/world', strict = true, helpers = 3, fineFrom = 36, progress = () => {} } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: strict });
  renderer.outputColorSpace = T.LinearSRGBColorSpace;  // the looks do their own color work
  renderer.toneMapping = T.NoToneMapping;
  renderer.info.autoReset = false;                     // count a whole frame, not only its last pass

  // Everything for the first picture starts loading at once, the ground and the car before the rest.
  const files = makeFiles(helpers), { on, tell } = makeEvents();
  const [info, index] = await Promise.all([json(`${base}/island.json`), json(`${base}/places.json`)]);
  const names = Object.keys(index.places);
  const total = names.reduce((sum, name) => sum + (index.places[name].big?.bytes ?? 0), index.land.bytes);
  let arrived = 0;
  const count = ({ bytes }) => { arrived += bytes; progress(arrived / total); };
  /** The arrays for all pieces of one file. Some places have none, because they are only a list of trees. */
  const fetchPieces = async (name, part, urgency) => {
    const { step, [part]: list } = index.places[name];
    return list ? files.load({ url: `${base}/${list.file}`, pieces: list.pieces, step }, urgency) : [];
  };
  const landing = files.load({ url: `${base}/${index.land.file}`, land: index.land, info }, () => -2);
  const big = Object.fromEntries(names.map(name => [name, fetchPieces(name, 'big', () => (name === CAR ? -1 : 0)).then(arrays => { if (arrays.length) count(index.places[name].big); return arrays; })]));
  for (const promise of Object.values(big)) promise.catch(() => {});  // load() below deals with what is missing
  const [[land], ...pictures] = await Promise.all([landing, ...Object.values(MAPS).map(file => picture(`${base}/${file}.webp`))]);
  count(index.land);

  const maps = Object.fromEntries(Object.keys(MAPS).map((key, i) => [key, pictures[i]])), ground = makeGround(info, land);
  const known = names.map(name => makePlace(name, index.places[name], ground));
  const groundMesh = new T.Mesh(ground.geometry), world = new T.Group(), windows = new T.Group(), carModel = makeCar(), sight = makeSight(ground);
  groundMesh.name = 'ground'; world.name = 'world'; windows.name = 'windows';
  const camera = new T.PerspectiveCamera(40, 1.6, .3, 700);
  camera.layers.enable(FINE_LAYER);
  /* What all places have together. Each place has its own share of it too. */
  const lists = { places: [], models: [], lamps: [], spots: [], panels: [], trees: [] };

  /** A part is what arrives at once: the big shapes of a place with everything that belongs to it, or its small detail. */
  const makePart = (place, fine, models) => ({
    name: place.name, place, fine, models,
    windows: fine ? null : place.windows,
    ...Object.fromEntries(['lamps', 'spots', 'panels', 'trees'].map(key => [key, fine ? [] : place[key]])),
  });

  /** Lets the look dress a part and then shows it. One after the other and piece by piece, so that no frame has too much to do. */
  let queue = Promise.resolve();
  const show = (part, dress) => queue = queue.catch(() => {}).then(async () => {
    await dress(part);
    let load = 0;
    for (const mesh of part.models) {
      load += mesh.geometry.index.count / 3;
      if (load > AT_ONCE) { await breathe(); load = 0; }
      mesh.visible = true;
      if (part.place.alone) continue;
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
      if (mesh.userData.moves) box.expandByScalar(4);
      sight.watch(mesh, box, part.fine ? fineFrom : Infinity);
    }
    if (part.windows) { windows.add(part.windows); sight.watch(part.windows, part.place.box); }
    for (const key of ['models', 'lamps', 'spots', 'panels', 'trees']) lists[key].push(...part[key]);
    tell('place', part);
    await breathe();
  });

  const addPart = (place, part, arrays, dress) => {
    let meshes = addPieces(place, part, arrays);
    if (place.name === CAR) meshes = carModel.share(meshes);
    for (const mesh of meshes) mesh.visible = false;
    return show(makePart(place, part === 'fine', meshes), dress);
  };

  const addPlace = async (place, dress) => {
    const arrays = await big[place.name];
    if (place.name === CAR) carModel.fill(place); else if (!place.alone) world.add(place.group);
    lists.places.push(place);
    await addPart(place, 'big', arrays, dress);
  };

  /** Resolves when nothing has arrived for a while. */
  const silence = async () => { for (let before = -1; before !== arrived;) { before = arrived; await new Promise(done => setTimeout(done, PATIENCE)); } };

  return {
    T, renderer, U: makeUniforms(maps), maps, COMMON, VERTEX, VARYING, MAT,
    ground, groundMesh, world, windows, car: carModel.group, carModel, camera, sight, ...lists,
    /** Every place, also those whose shapes are not here yet. `places` holds only what can be seen. */
    known,
    mirrored: makeMirror(), reflections: makeReflectionMeter(ground),
    /** 'place' (part): something new can be seen. 'missing' (name): a file did not come, the world goes on without it. */
    on,
    /** Builds the big shapes of all places. dress(part) comes from the look. Resolves when there is enough for a first picture. */
    async load(dress) {
      const parts = known.map(place => addPlace(place, dress));
      parts.forEach((part, i) => part.catch(() => tell('missing', names[i])));
      await Promise.race([Promise.allSettled(parts), silence()]);
      await parts[names.indexOf(CAR)];                 // without a car there is nothing to drive, so this may fail
    },
    /** Adds the small detail, the closest first. */
    loadFine(dress) {
      for (const place of lists.places) {
        if (!place.files.fine) continue;
        fetchPieces(place.name, 'fine', () => place.name === CAR ? -1 : place.box.distanceToPoint(camera.position))
          .then(arrays => addPart(place, 'fine', arrays, dress))
          .catch(() => {});                            // nobody misses it
      }
    },
    stop() { files.stop(); renderer.dispose(); },
  };
}
