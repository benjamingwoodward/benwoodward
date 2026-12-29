// The stage: loads the island and builds everything that can be seen, except how it looks.
// A look (see view.js) brings the materials, the trees, the water and the sky, and draws the picture.
//
// The ground comes first. Then the places arrive one after the other, the closest to the car first: their big shapes, their small detail,
// and in a second round the brush strokes for both, if the look paints.
import * as T from 'three';
import { terrain } from '../data/terrain.js';
import { makeCar, wheelsOf } from './car.js';
import { makeDoze } from './doze.js';
import { download } from './download.js';
import { makeEvents } from './events.js';
import { makeFiles } from './files.js';
import { COMMON, MAT, VARYING, VERTEX } from './glsl.js';
import { makeGround } from './ground.js';
import { END } from './look/beyond.js';
import { makeMirror, makeReflectionMeter } from './mirror.js';
import { addPieces, chooseList, CLOSE_LAYER, factsOf, FINE_LAYER, makePlace } from './place.js';
import { GAP, makeRoad } from './road.js';
import { makeSight } from './sight.js';
import { loadSurface } from './surface.js';

const CAR = 'defender';
const MAPS = { color: 'ground-color', mixA: 'ground-mix-a', mixB: 'ground-mix-b', shade: 'ground-shade', lamps: 'ground-lamps', shore: 'shore' };
const SMALLER = ['color', 'shore'], GRAY = ['shore'];  // of which of them somebody wants smaller versions, and which are gray. All others would only fill the memory with that
const HALF = ['lamps'];                                // so soft that a phone needs only every second pixel
const CELLS = [.12, .4], PHONE_CELLS = [.2, .5, 1], CAR_CELLS = [.06, .15];      // how much simpler a place is from afar, see afar.js. The car also throws its shadow with that shape
const SHORT = { animals: [.04], props: [.05] };  // the same up close, for weak devices. Only where it saves much, and never where there are letters: nobody could read them any more
const THIN = [.08, .3];                                // the same for the designers' places, but only from some way off and from farther away, see sight.js
const SCATTERED = 90;                                  // meters: rocks and signposts stand all over the island, so some are always near. As one shape they would be of no use
const LARGE = 25;                                      // meters: what moves and is smaller than this is not drawn from afar
const SEEN = 250;                                      // a thing is drawn up to this many times its own size away. Beyond that it is a speck
const AT_ONCE = 60000;                                 // new triangles per frame, so that sending them to the graphics card does not show
const NEAR = 20;                                       // meters from the car to a place that must not be missing in the first picture
const LATER = { big: 0, fine: 30, bigPaint: 25, finePaint: 35 };       // what loads first. A place this many meters closer to the car overtakes
const TOUR = 20, LATE = 8;                             // the places of the tour load as if they were so many meters away from the car: right after those that stand around it. LATE: and for each list so many more
const FIRST = -1;                                      // but its first scene comes before everything else, because nothing moves until it is here
const AGAIN = [10, 20, 40, 80];                        // seconds until a place that did not come is asked for once more, and once more
const PATIENCE = 4000, DOUBT = 100;                    // so often the graphics card is asked whether its shaders are ready, every 10 ms. An old computer may need 20 seconds for all of them. And so often after a no

const json = url => download(url, answer => answer.json());

/** A picture used as data: no color conversion. It covers the whole map, north up. The page forgets it as soon as the graphics card has it. */
async function picture(url, smaller, gray, half) {
  let image = new Image();
  image.src = URL.createObjectURL(await download(url, answer => answer.blob()));
  await image.decode();
  URL.revokeObjectURL(image.src);
  if (half) {
    const { width, height } = image, less = Object.assign(document.createElement('canvas'), { width: width / 2, height: height / 2 });
    less.getContext('2d').drawImage(image, 0, 0, less.width, less.height);
    image = less;
  }
  const texture = new T.Texture(image);
  texture.colorSpace = T.NoColorSpace; texture.needsUpdate = true;
  if (smaller) texture.anisotropy = 4; else { texture.minFilter = T.LinearFilter; texture.generateMipmaps = false; }
  if (gray) texture.format = T.RedFormat;
  texture.onUpdate = () => { texture.source.data = null; texture.onUpdate = null; };
  return texture;
}

/** Read the wheel surfaces while the worker prepares the terrain. Once uploaded, the ground textures forget their images. */
async function groundPictures(base, info, phone) {
  const pictures = await Promise.all(Object.entries(MAPS).map(async ([key, file]) => {
    const texture = await picture(`${base}/${file}.webp`, SMALLER.includes(key), GRAY.includes(key), phone && HALF.includes(key));
    return [key, texture];
  }));
  const maps = Object.fromEntries(pictures), road = makeRoad(info);
  return { maps, road, surface: await loadSurface(maps, info, road) };
}

/** Everything a shader can ask about the light. light.js and shadow.js change the values, never the objects around them. */
function makeUniforms(maps, info) {
  const U = { uIsland: { value: info.size } };
  for (const name of ['uSun', 'uSunC', 'uUp', 'uLow', 'uGround', 'uZenith', 'uHorizon', 'uHaze']) U[name] = { value: new T.Vector3() };
  for (const name of ['uShadowM', 'uShadowOldM', 'uShadowCarM', 'uCarM', 'uSpareM']) U[name] = { value: new T.Matrix4() };
  for (const name of ['uShadow', 'uShadowOld', 'uShadowCar']) U[name] = { value: null };
  for (const name of ['uTime', 'uFog', 'uLamp', 'uShadowTexel', 'uShadowCarTexel', 'uBeams', 'uSnow', 'uLeaves', 'uPetals', 'uAurora', 'uStars']) U[name] = { value: 0 };
  Object.assign(U, { uShadowFade: { value: 1 }, uCarSky: { value: new T.Vector3(1, 1, 1) }, uCarLamp: { value: new T.Vector3() } });
  for (const [key, map] of Object.entries({ uColor: maps.color, uMixA: maps.mixA, uMixB: maps.mixB, uShade: maps.shade, uLamps: maps.lamps, uShore: maps.shore })) U[key] = { value: map };
  return U;
}

/** The boxes of everything in a place that stands still. */
const stillBoxes = ({ nodes, big, alone }) => (alone || !big ? [] : (nodes.static?.big ?? []).map(k => big.pieces[k]));

/** How far the still shapes of a place are from a point. Things that are moved or repeated are needed everywhere, so they count as near. */
function distanceTo(entry, x, z) {
  const boxes = stillBoxes(entry);
  return boxes.length ? Math.min(...boxes.map(({ lo, hi }) => Math.hypot(Math.max(lo[0] - x, x - hi[0], 0), Math.max(lo[2] - z, z - hi[2], 0)))) : 5;
}

const isScattered = entry => { const boxes = stillBoxes(entry); return [0, 2].some(k => Math.max(...boxes.map(({ hi }) => hi[k])) - Math.min(...boxes.map(({ lo }) => lo[k])) > SCATTERED); };

/** Things that stand in many places, such as parcels and animals. Whoever makes the copies (see loose.js) also has them dressed and painted. */
const isCopied = ({ alone, name }) => alone && name !== CAR;

/** Lets the browser draw a frame. A hidden tab draws none, so do not wait for long. */
export const breathe = () => new Promise(done => { const late = setTimeout(done, 60); requestAnimationFrame(() => { clearTimeout(late); done(); }); });

/**
 * Firefox cannot say whether a program is ready, and three.js would stand still at the first use of each. There, a fence behind the last program tells.
 * What three.js wants to know about a program is fetched at once, because later every question waits for all that is being drawn.
 * Returns whether this is such a browser: it translates one shader after the other, and answers nothing until it is through.
 */
const tellWhenReady = gl => {
  const NAME = 'KHR_parallel_shader_compile', READY = 0x91B1, { getExtension, linkProgram, getProgramParameter } = gl;
  const known = gl.getExtension(NAME);
  let fence = null, more = false;
  if (known) return !known.COMPLETION_STATUS_KHR;      // after a loss of the graphics card it is the same `gl` again, and it has learned this already
  gl.getExtension = name => (name === NAME ? {} : getExtension.call(gl, name));
  gl.linkProgram = program => { linkProgram.call(gl, program); more = true; };
  gl.getProgramParameter = (program, what) => {
    if (what !== READY) return getProgramParameter.call(gl, program, what);
    if (more) { more = false; gl.deleteSync(fence); fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
    if (fence && !gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
    getProgramParameter.call(gl, program, gl.LINK_STATUS);
    return true;
  };
  return true;
};

/**
 * Opens the stage on a canvas. Resolves when the ground is here, throws if the browser cannot do WebGL 2.
 *   strict: also throw if there is no graphics card, because then every picture would take ages
 *   phone: a small device
 *   frugal: as little memory as possible. The look finds it here, for the pictures that it makes itself
 *   spot: where the car will stand, { x, z }, or only { s }, so many meters along the road. Without it, at the start of the road
 *   tour: the places that the film of the first flight shows, a list of lists of names, see film.js. Those of the first list load before everything else, the others after what stands around the car, one list after the other
 *   helpers: how many files may load at the same time
 *   fineFrom: small detail is drawn up to this many meters away
 *   progress(0..1): is told how much of the big shapes has arrived
 *   wanted(): does anybody look at the island? If not, it leaves the connection to the rest of the page
 *   signal: ends everything as soon as it is aborted, also before the stage is open
 */
export async function openStage(canvas, { base = '/world', strict = true, phone = false, frugal = false, spot, tour = null, helpers = 3, fineFrom = 36, progress = () => {}, wanted, signal } = {}) {
  // The look draws into pictures of its own and puts only the last one on the canvas. So the canvas needs neither smooth edges nor depth.
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: strict });
  const deaf = tellWhenReady(renderer.getContext());
  renderer.outputColorSpace = T.LinearSRGBColorSpace;  // the looks do their own color work
  renderer.toneMapping = T.NoToneMapping;
  renderer.info.autoReset = false;                     // count a whole picture, not only its last pass. view.js starts again with each
  renderer.debug.checkShaderErrors = !strict;          // three.js would ask the graphics card four times for every shader and wait for each answer. Only tests need that

  // Everything for the first picture starts loading at once, the ground and the car before the rest.
  const files = makeFiles(helpers, wanted), { on, tell } = makeEvents();
  let stopped = false;
  /** Nobody needs the island any more: the helpers go home, and the graphics card gets its memory back. */
  const stop = () => {
    stopped = true;
    files.stop();
    renderer.dispose();
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
  };
  signal?.addEventListener('abort', stop);
  /**
   * Three.js has the same. But that one goes on asking for its shaders after stop(), when nobody knows them any more, and it waits forever.
   * This one rejects when the graphics card refuses a shader or never finishes it. The island would have holes then, so the page keeps its drawing.
   */
  renderer.compileAsync = (...all) => new Promise((done, fail) => {
    const gl = renderer.getContext(), materials = renderer.compile(...all);
    let left = PATIENCE;
    const ask = () => {
      if (stopped) return;
      for (const material of materials) {
        const shader = renderer.properties.get(material).currentProgram;
        if (!shader.isReady()) continue;
        if (gl.getProgramParameter(shader.program, gl.LINK_STATUS) !== false) materials.delete(material);
        else left = Math.min(left, DOUBT);             // a graphics card that goes away says no as well. The page hears of that in a moment, and tries again
      }
      if (!materials.size) done(); else if (left-- > 0) setTimeout(ask, 10); else fail(new Error('The graphics card refuses a shader, or never finishes it.'));
    };
    setTimeout(ask, 10);
  });
  const [info, index] = await Promise.all([json(`${base}/island.json`), json(`${base}/places.json`)]);
  const names = Object.keys(index.places).filter(name => !index.places[name].later), carModel = makeCar(), [x, z] = spot?.x === undefined ? info.road[Math.round((spot?.s ?? 0) / GAP)] : [spot.x, spot.z];
  carModel.group.position.set(x, 0, z);
  // A tab may still have the metadata for an earlier island. Only pair the compact mesh with its own grid.
  const compact = base === '/world' && index.land.file === terrain.source && info.stamp === terrain.stamp;
  let landBytes = compact ? terrain.bytes : index.land.bytes;
  let total = names.reduce((sum, name) => sum + (index.places[name].big?.bytes ?? 0), landBytes);
  let arrived = 0, loaded = 0;
  const count = ({ bytes }) => { arrived += bytes; progress(arrived / total); };
  const toured = new Map((tour ?? []).flatMap((list, i) => list.map(name => [name, i ? TOUR + LATE * (i + 2) : FIRST]))), seen = new Set(), painted = new Set(), missing = new Set();      // the names of all places that can be seen, of those with their strokes, and of those that did not come, for now
  const camera = new T.PerspectiveCamera(40, 1.6, .3, END);
  const far = name => {
    const { x, z } = carModel.group.position, entry = index.places[name];
    const here = Math.min(distanceTo(entry, x, z), toured.get(name) ?? Infinity);
    // Keep the starting queue and its first-frame promise unchanged. Once
    // driving, favour landmarks in the view ahead over equally near ones
    // behind a switchback. This also works after reversing or a camera cut.
    const e = camera.matrixWorld.elements;
    if (here <= NEAR || !e[13]) return here;
    const ahead = distanceTo(entry, e[12] - 50 * e[8], e[14] - 50 * e[10]);
    return Math.min(here, NEAR + ahead);
  };
  /** Small numbers go first. It is asked again and again, because the car moves. */
  const urgencyOf = (name, kind) => () => name === CAR ? -2 : LATER[kind] + far(name);
  /** What a helper has to know about one file of a place, see worker.js. */
  const jobOf = (name, part, copies) => {
    const entry = index.places[name], { file, pieces } = entry[part];
    return { url: `${base}/${file}`, pieces, step: entry.step, facts: factsOf(name, entry, part, { phone, copies }), light: SHORT[name] ?? (part === 'big' && name.startsWith('ch_') ? THIN : undefined) };
  };
  /** Loads one file of a place, 'big' or 'fine', and unpacks it. Some places have no shapes, because they are only a list of trees. */
  const loadPart = async (name, part) => {
    const entry = index.places[name], file = entry[part];
    if (!file) return [];
    const join = part === 'big' && (name === CAR ? CAR_CELLS : !entry.alone && (name.startsWith('ch_') && name !== 'ch_between' || !isScattered(entry)) && (phone ? PHONE_CELLS : CELLS)), copies = name === CAR ? { wheel: wheelsOf(entry) } : {};
    const arrays = await files.load({ ...jobOf(name, part, copies), join }, urgencyOf(name, part));
    loaded += file.bytes;
    return arrays;
  };
  const loadLand = (url, land) => files.load({ url, land, info, places: index.places, phone }, () => -3);
  const original = () => loadLand(`${base}/${index.land.file}`, index.land);
  const landing = compact ? loadLand(terrain.url, { ...index.land, format: 'grid-v1' }).catch(() => {
    // The hashed asset may have disappeared during a deployment. The original is still available.
    total += index.land.bytes - landBytes;
    landBytes = index.land.bytes;
    return original();
  }) : original();
  const big = Object.fromEntries(names.map(name => [name, loadPart(name, 'big').then(arrays => { if (arrays.length) count(index.places[name].big); return arrays; })]));
  for (const promise of Object.values(big)) promise.catch(() => {});  // load() below deals with what is missing
  const [[{ island, ...land }], { maps, road, surface }] = await Promise.all([landing, groundPictures(base, info, phone)]);
  count({ bytes: landBytes });
  loaded += landBytes;

  const ground = makeGround(info, land, phone);
  const known = names.map(name => makePlace(name, index.places[name], ground));
  const world = new T.Group(), windows = new T.Group(), sight = makeSight(ground, phone), meter = makeReflectionMeter(ground);
  world.name = 'world'; windows.name = 'windows';
  /* More than half of all things in the picture are in the places, and three.js would ask each of them in every picture whether it has moved. stirred: see places/index.js */
  world.updateMatrixWorld = () => { for (const place of known) if (place.stirred && !place.alone) { place.stirred = false; place.group.updateMatrixWorld(); } };
  for (const layer of [FINE_LAYER, CLOSE_LAYER]) camera.layers.enable(layer);
  /* What all places have together. Each place has its own share of it too. */
  const lists = { places: [], models: [], lamps: [], spots: [], panels: [], trees: [] };

  /** A part is what arrives at once: the big shapes of a place with everything that belongs to it, or its small detail. */
  const makePart = (place, fine, models) => ({
    name: place.name, place, fine, models,
    windows: fine ? null : place.windows,
    ...Object.fromEntries(['lamps', 'spots', 'panels', 'trees'].map(key => [key, fine ? [] : place[key]])),
  });

  /** How far these are from the eye. For all others the nearest piece counts, see sight.js. */
  const FAR = { [CAR]: eye => eye.distanceTo(carModel.group.position) };
  const parts = [], both = [];                         // all parts that can be seen, and all shapes with two lists of triangles
  let weak = false;                                    // draw the shorter ones?
  let paintNext = null;                                // what to do with a new part, once the look has begun to paint

  /* Only on phones: places far away give their memory back. */
  const doze = phone ? makeDoze({ known: known.filter(({ name }) => name !== CAR), car: carModel.group, toured: name => toured.has(name), unpack: ({ name }) => files.load({ ...jobOf(name, 'big'), again: true }, urgencyOf(name, 'big')), tell: (place, awake) => tell(awake ? 'wakes' : 'sleeps', place) }) : null;

  /** Lets the look dress a part and then shows it. One after the other and piece by piece, so that no frame has too much to do. */
  let queue = Promise.resolve();
  const show = (part, dress) => queue = queue.catch(() => {}).then(async () => {
    if (!isCopied(part.place)) await dress(part);
    if (!part.fine && !part.place.alone) doze?.arrive(part.place);
    if (!part.fine && !part.place.alone) world.add(part.place.group);     // not sooner: the shadow draws all that is in the world, and then the numbers that the look still needs would be gone, see letGo in place.js
    let load = 0;
    for (const mesh of part.models) {
      load += (mesh.geometry.index?.count ?? 0) / 3;
      if (load > AT_ONCE) { await breathe(); load = 0; }
      mesh.visible = true;
      if (part.place.alone) continue;
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld), far = SEEN * box.max.distanceTo(box.min);
      if (mesh.userData.moves) box.expandByScalar((part.place.entry.nodes[mesh.userData.node]?.reach ?? 4) * (part.fine ? 2 : 1));
      sight.watch(mesh, box, part.fine ? Math.min(fineFrom, far) : mesh.userData.acts && far < SEEN * LARGE ? Math.min(far, 60 + far / 10) : far);
    }
    const [joined, ...pieces] = part.models;
    if (!part.fine && !part.place.alone) for (const { userData } of part.models) if (!userData.afar && !userData.clear) { userData.thins = part.name.startsWith('ch_'); userData.single = !joined.userData.afar; }
    if (joined?.userData.afar) part.place.view = sight.join(joined, pieces, FAR[part.name]);
    if (part.windows) { windows.add(part.windows); sight.watch(part.windows, part.place.box); }
    for (const key of ['models', 'lamps', 'spots', 'panels', 'trees']) lists[key].push(...part[key]);
    if (!part.fine) { lists.places.push(part.place); seen.add(part.name); missing.delete(part.name); }
    parts.push(part);
    tell('place', part);
    paintNext?.(part);
    await breathe();
  });

  const addPart = (place, part, arrays, dress) => {
    let meshes = addPieces(place, part, arrays);
    if (place.name === CAR) meshes = carModel.share(meshes);
    for (const mesh of meshes) mesh.visible = false;
    if (SHORT[place.name]) for (const { geometry, userData } of meshes) if (!userData.afar) { both.push(geometry); chooseList(geometry, +weak); }
    return show(makePart(place, part === 'fine', meshes), dress);
  };

  const addPlace = async (place, dress) => {
    const arrays = await big[place.name];
    big[place.name] = Promise.resolve();               // from now on it only tells that they are here, or it would keep all these numbers
    if (place.name === CAR) carModel.fill(place);
    await addPart(place, 'big', arrays, dress);
  };

  /** Has the strokes for a part found in the background, and hands it to the look once more. */
  const paintPart = async (part, paint) => {
    const { name, entry } = part.place, kind = part.fine ? 'fine' : 'big', file = entry[kind];
    if (!file) return;
    const strokes = await files.load({ url: `${base}/${file.file}`, pieces: file.pieces, step: entry.step, facts: factsOf(name, entry, kind, { phone }), island, paint: true }, urgencyOf(name, `${kind}Paint`));
    for (const mesh of part.models) mesh.userData.strokes = strokes[mesh.userData.number];
    if (!isCopied(part.place)) await paint(part);
    if (!part.fine) painted.add(name);
    tell('painted', part);
  };

  let complete = null, near = null, mirrors = true;
  return {
    /** The address of the world's files. */
    base, phone, frugal,
    /** The browser answers nothing while it translates shaders. */
    deaf,
    renderer, U: makeUniforms(maps, ground.info), maps, COMMON, VERTEX, VARYING, MAT,
    /** How high the camera is above the land: above the ground under it, or above the car while that is near. */
    aloft() { const { x, y, z } = camera.position, { position: car } = carModel.group, near = T.MathUtils.smoothstep(Math.hypot(x - car.x, z - car.z), 30, 90); return y - Math.max(ground.height(x, z), car.y * (1 - near), 0); },
    ground, road, surface, groundMesh: ground.mesh, world, windows, car: carModel.group, carModel, camera, sight, ...lists,
    /** For more work in the background, see files.js and worker.js. */
    files,
    /** Every place, also those whose shapes are not here yet. `places` holds only what can be seen. */
    known,
    mirrored: makeMirror(),
    /** How much of the picture shows land mirrored in water, 0 to 1. Always 0 on devices for which that would be too much, and for a camera with userData.mirrors = false. */
    reflections: camera => (mirrors && camera.userData.mirrors !== false ? meter(camera) : 0),
    /** level: 0 to 3, how much the device can do. */
    quality(level) {
      mirrors = level > 1;
      weak = level < 2;
      for (const geometry of both) chooseList(geometry, +weak);
      sight.quality(level);
    },
    /**
     * 'place' (part): something new can be seen. 'painted' (part): its strokes are there too.
     * 'missing' (name): a file did not come, the world goes on without it. 'planted': some trees stand, which come later than the shapes
     * around them. The look has to tell that. 'stirs' (seconds): something changes although nothing moves, so there should be as many pictures
     * as the device can draw, see pace.js. Whoever lets a color fade or a line grow has to tell that.
     * 'sleeps' and 'wakes' (place): its pieces have gone, or are back again, see doze.js.
     */
    on, tell,
    /** Call once per frame. */
    rest(dt, cut, film) { doze?.update(camera.position, dt, cut, film); },
    /**
     * Builds the big shapes of all places. dress(part) comes from the look. Resolves when the car is there: that is enough for a first
     * picture, the others join when they come. `near` resolves when all places around the car are there, `complete` when there are no more.
     */
    async load(dress) {
      const places = known.map(place => addPlace(place, dress));
      /* The connection may have been bad for a moment only. So the car finds the place there when it comes by, or when it comes back */
      const again = async (place, tries = 0) => {
        await new Promise(done => setTimeout(done, AGAIN[Math.min(tries, AGAIN.length - 1)] * 1000));
        if (stopped) return;
        big[place.name] = loadPart(place.name, 'big');
        await addPlace(place, dress).catch(() => again(place, tries + 1));
      };
      places.forEach((place, i) => place.catch(error => {
        if (!signal?.aborted) console.warn(`The island goes on without ${names[i]}:`, error);
        missing.add(names[i]);
        tell('missing', names[i]);
        if (names[i] !== CAR) again(known[i]);
      }));
      complete = Promise.allSettled(places);
      near = Promise.allSettled(places.filter((_, i) => urgencyOf(names[i], 'big')() < NEAR));
      await places[names.indexOf(CAR)];                // without a car there is nothing to drive, so this may fail
    },
    get complete() { return complete; },
    /** The names of all places that did not come. They may still do. */
    missing,
    get near() { return near; },
    /** Can all of these places be seen, and do they have their strokes? Null without a tour. */
    tour: tour && { seen: list => list.every(name => seen.has(name)), painted: list => list.every(name => painted.has(name)) },
    /** Adds the small detail. Nobody misses it where it does not come. */
    loadFine(dress) {
      for (const place of known) if (place.files.fine) big[place.name].then(() => loadPart(place.name, 'fine')).then(arrays => addPart(place, 'fine', arrays, dress)).catch(() => {});
    },
    /** Loads a pack that nobody needs in the beginning: in places.json it says `later`. Such packs hold only models that others copy, see toys/copies.js. Resolves to what makePlace returns. */
    async bring(name) {
      const place = makePlace(name, index.places[name], ground);
      await addPart(place, 'big', await loadPart(name, 'big'));
      return place;
    },
    /** Has the strokes for everything found, now and for all that is still to come. paint(part) comes from the look. */
    paint(paint) {
      paintNext = part => { paintPart(part, paint).catch(error => console.warn(`No paint for ${part.name}:`, error)); };       // it still has its color
      parts.forEach(paintNext);
    },
    /** How much the helpers have downloaded. */
    get bytes() { return loaded; },
    stop,
  };
}
