// Draws all strokes that were found in advance. They lie in one long list on the graphics card. In every frame this file decides which parts of
// the list can be seen, and how much of each, and has them drawn with a single call, the nearest first.
//
// A model is a set of strokes that is stored once. A copy is one place on the island where it stands. Every chunk of a copy is judged on its own.
import * as T from 'three';
import { makeBlocks, nearestFirst, outside, sidesOf } from './block.js';
import { BROAD, CHUNK, SAMPLE } from './chunks.js';
import { BALL, makeCopies } from './copies.js';
import { FADE, FAR, looseAt, reachCode, SUBJECT } from './pack.js';
import { fitShapes } from './shapes.js';
import { makeStore } from './store.js';
import { strokeMaterial } from './strokes.js';
import { thriftOf } from './thrift.js';

/** Strokes live here, so that the mirrored picture can leave them out. */
export const PAINT_LAYER = 2;

// The painter targets 140k / 700k model strokes (outlook.js). Leave extra
// space for window paint and rounding. Trees have their own store.
export const MODEL_STROKES = { phone: 180000, computer: 748000 };

const RUNS = 16384;                                    // blocks per picture, at most
const PARTS = 8;                                       // lanes that a stroke can fall into near the camera, see strokes.js
const ARRIVE = .9;                                     // seconds until strokes that come late have settled

/**
 * room: strokes that can be stored. places: chunks of copies that can stand on the island. cell: size of a chunk in meters.
 * kind: its name on the bill, see thrift.js, and in FAR, see pack.js. free, bend, light: see strokeMaterial. uniforms: what those two need.
 */
export function makeCrowd(kit, { room = kit.stage.phone ? MODEL_STROKES.phone : MODEL_STROKES.computer, places = 4096, cell, kind = 'models', uniforms = {}, free = 0, ...shader } = {}) {
  const { renderer, U } = kit, store = makeStore(renderer, room), copies = makeCopies(places, free), { balls, whole } = copies, thrift = thriftOf(U);
  const far = FAR[kind] ?? FAR.trees, broad = { value: 1 };
  const { shapes, fitted } = fitShapes(renderer, U.uAtlas.value);
  U.uShapes = { value: shapes };                       // for all that is painted with this atlas, see CORNER in shapes.js
  const material = strokeMaterial(kit, { ...store.uniforms, ...uniforms, uCopies: { value: copies.sheet }, uBroad: broad }, { free, far, ...shader });

  const blocks = makeBlocks(material, 'run', Uint32Array, 2, RUNS, BROAD), group = new T.Group();
  group.name = blocks.mesh.name = `${kind} strokes`;
  blocks.mesh.layers.set(PAINT_LAYER);
  group.add(blocks.mesh);

  const models = new WeakMap();
  const seen = { place: new Uint32Array(places), many: new Uint32Array(places), far: new Float32Array(places), copy: new Array(places), order: new Uint32Array(places), count: 0 };
  const view = { eye: new T.Vector3(), sides: new Float64Array(20), lanes: 0 }, back = new T.Vector3(), last = new T.Vector3(1e6, 0, 0), near = new Array(places);
  let clock = 0, jump = true, total = 0, drawn = 0, size = BROAD, around = 0;

  /** Stores a collection of strokes once, no matter how often it is used. */
  const learn = strokes => {
    let model = models.get(strokes);
    if (model) return model;
    const packed = strokes.finish ? strokes.finish({ cell }) : strokes, job = packed && store.put(packed);
    if (!job) return null;
    models.set(strokes, model = { job, rough: packed.rough, chunks: packed.chunks, reach: packed.reach, blocks: packed.blocks, copies: 0 });
    return model;
  };

  /** How many strokes of a chunk can be seen if only those with a code above `limit`, a whole number, are large enough. They are sorted, so this is a search. */
  const reaching = ({ chunks, reach }, c, limit) => {
    const count = chunks[c + CHUNK.count], from = chunks[c + CHUNK.samples];
    let low = 0, high = Math.ceil(count / SAMPLE);
    while (low < high) { const middle = (low + high) >> 1; if (reach[from + middle] > limit) low = middle + 1; else high = middle; }
    return Math.min(count, low * SAMPLE);
  };

  /** Collects the copies that stand in the picture, and where something is painted. Those are few, so few chunks have to be looked at. */
  const survey = () => {
    const { arrival } = kit, { sides } = view, { list } = copies;
    around = 0;
    for (let i = 0; i < list.length; i++) {
      const copy = list[i], at = copy.first * 4;
      if (copy.visible && !outside(sides, whole, at) && (!arrival || arrival.reached(whole[at], whole[at + 2], whole[at + 3]))) near[around++] = copy;
    }
  };

  /** Collects the chunks that can be seen. px: size on the screen of one meter at one meter distance, already scaled to the smallest stroke. Returns the number of strokes. */
  const collect = px => {
    const { arrival } = kit, { eye: { x, y, z }, sides } = view, subject = SUBJECT * thrift.above.value;
    let n = 0, sum = 0;
    for (let k = 0; k < around; k++) {
      const copy = near[k], { model, first, count, size } = copy;
      for (let i = 0; i < count; i++) {
        const b = (first + i) * BALL;
        if (outside(sides, balls, b)) continue;
        const cx = balls[b], cz = balls[b + 2], r = balls[b + 3], dx = x - cx, dy = y - balls[b + 1], dz = z - cz;
        const middle = Math.sqrt(dx * dx + dy * dy + dz * dz), far = Math.max(middle - r, .3);
        // turned away: even the stroke that lies lowest does not see the eye in front of it
        if (balls[b + 4] * x + balls[b + 5] * y + balls[b + 6] * z - balls[b + 7] < balls[b + 8] * (middle + r)) continue;
        if (arrival && !arrival.reached(cx, cz, r)) continue;
        // the point of the ball that is closest to the middle of the picture: `aside` is the angle to the middle of the ball, `half` is the angle that it fills
        const aside = (dx * back.x + dy * back.y + dz * back.z) / middle, half = Math.min(r / middle, 1), rest = Math.sqrt(1 - half * half);
        const edge = aside > rest ? 1 : looseAt(Math.max(aside * rest + Math.sqrt(1 - aside * aside) * half, 0));
        const many = reaching(model, i * CHUNK.size, Math.floor(reachCode(far * (1 + Math.max(far - subject, 0) / FADE) * edge / (px * size))) | 0);
        if (!many) continue;
        seen.place[n] = first + i; seen.many[n] = many; seen.far[n] = far; seen.copy[n++] = copy;
        sum += many;
      }
    }
    seen.count = n;
    return sum;
  };

  /** Writes the list of blocks, the nearest first: what they cover does not have to be painted again behind them. */
  const write = px => {
    const { place, many, far, copy, order, count } = seen, words = blocks.next();
    view.lanes = px / thrift.widest.value;
    nearestFirst(far, count, order);
    let n = 0;
    for (let i = 0; i < count && n < RUNS; i++) {
      const k = order[i], { model, first: start, salt, age, mark } = copy[k], c = (place[k] - start) * CHUNK.size, from = model.chunks[c + CHUNK.first], first = model.chunks[c + CHUNK.samples] * SAMPLE / BROAD;
      for (let s = 0; s < many[k]; s += size) {
        const full = Math.min(many[k] - s, size);
        // most blocks are too far away for lanes, even if all their strokes stood where the chunk is nearest. The others are looked at stroke by stroke
        const block = first + (s / BROAD | 0), lanes = model.blocks[block * 2] * copy[k].size / far[k] * view.lanes <= 1 ? 1 : copies.lanes(place[k], model, block, from + s, full, view);
        for (let part = 0, parts = lanes < 3 ? lanes : lanes < 5 ? 4 : PARTS; part < parts && n < RUNS; part++, n++) {
          words[n * 2] = model.job.from + from + s | full - 1 << 24;
          words[n * 2 + 1] = place[k] | mark | part << 16 | salt << 19 | age << 24;
        }
      }
    }
    return n;
  };

  /* What was drawn last, for measurements. */
  group.userData.counts = () => ({ strokes: total, blocks: drawn, chunks: seen.count, copies: copies.list.length, places: copies.used, stored: store.used });

  return {
    group, fitted,
    /**
     * Strokes of something that stands on the island. strokes: a collection from pack.js, or what paintPart in painter.js has found.
     * parent: the mesh they belong to. They move with it, and hide with it. Without one, the strokes are in island coordinates.
     */
    add(strokes, parent = null) {
      const model = strokes?.count ? learn(strokes) : null, still = !parent?.isInstancedMesh;
      if (model) for (let i = 0; i < (still ? 1 : parent.instanceMatrix.count); i++) copies.put(model, still && parent ? parent.matrixWorld.clone() : new T.Matrix4(), { owner: parent, number: still ? -1 : i });
    },
    /** Something that stands on the island many times. put({ matrix, lamp, numbers }): one copy. numbers: up to 4 * free, for bend and light. */
    model(strokes) {
      const model = learn(strokes);
      return { put(options) {
        const copy = model && copies.put(model, options.matrix.clone(), options);
        return copy && { set: more => copies.set(copy, more), remove: () => copies.remove(copy) };
      } };
    },
    /** Call once per frame, before the picture. px: size on the screen of one meter at one meter distance. Returns the number of strokes. */
    update(camera, px) {
      const now = performance.now() / 1000, dt = Math.min(now - clock, .1);
      clock = now;
      const { eye } = view;
      eye.setFromMatrixPosition(camera.matrixWorld); back.setFromMatrixColumn(camera.matrixWorld, 2);
      jump = eye.distanceToSquared(last) > 25; last.copy(eye);
      thrift.move(eye, Math.max(eye.y - Math.max(kit.stage.ground?.height(eye.x, eye.z) ?? 0, 0), 0), camera.aspect, now, jump);
      broad.value = 1 + (far.above - 1) * thrift.high;
      store.work(jump ? Infinity : undefined);         // the picture changes anyway, so a pause does not show
      sidesOf(camera, view.sides);
      for (const copy of copies.list) {
        copy.visible = copy.model.job.ready && copies.follow(copy);
        if (copy.born === 1 || !copy.model.job.ready) continue;
        // where nobody sees it, there is no need to settle
        copy.born = copy.born < 0 ? (jump || !copy.visible ? 1 : 0) : Math.min(1, copy.born + dt / ARRIVE);
        copy.age = copy.born * 255 | 0;
      }
      survey();
      // a new view may need fewer strokes at once, a moving one only bit by bit
      const count = () => collect(px / (thrift.thin.value * broad.value));
      total = count();
      for (let i = 0; i < 4 && thrift.weigh(kind, total, jump); i++) total = count();
      blocks.show(drawn = write(px), size);
      return total;
    },
    quality(level) {
      thrift.quality(level);
      size = level < 2 ? BROAD / 2 : BROAD;            // places that stay empty cost a phone almost as much as strokes, and small blocks have fewer of them
    },
    dispose() { blocks.dispose(); store.dispose(); copies.dispose(); material.dispose(); },
  };
}
