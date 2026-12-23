// Draws all strokes that were found in advance. They lie in one long list on the graphics card. In every frame this file decides which parts of
// the list can be seen, and how much of each, and has them drawn with a single call, the nearest first.
//
// A model is a set of strokes that is stored once. A copy is one place on the island where it stands. Every chunk of a copy is judged on its own.
import * as T from 'three';
import { BLOCK, makeBlocks, nearestFirst, outside, sidesOf } from './block.js';
import { CHUNK, SAMPLE } from './chunks.js';
import { FADE, FAR, reachCode, SUBJECT } from './pack.js';
import { fitShapes } from './shapes.js';
import { makeStore } from './store.js';
import { COPIES, firstCornerLeads, strokeMaterial, texelsOf } from './strokes.js';
import { thriftOf } from './thrift.js';

/** Strokes live here, so that the mirrored picture can leave them out. */
export const PAINT_LAYER = 2;

const RUNS = 16384;                                    // blocks per picture, at most
const PARTS = 8;                                       // lanes that a stroke can fall into near the camera, see strokes.js
const ARRIVE = .9;                                     // seconds until strokes that come late have settled

/**
 * room: strokes that can be stored. places: chunks of copies that can stand on the island. cell: size of a chunk in meters.
 * kind: its name on the bill, see thrift.js, and in FAR, see pack.js. free, bend, light: see strokeMaterial. uniforms: what those two need.
 */
export function makeCrowd(kit, { room = kit.stage.phone ? 90000 : 170000, places = 4096, cell, kind = 'models', uniforms = {}, free = 0, ...shader } = {}) {
  const { renderer, U } = kit, store = makeStore(renderer, room), thrift = thriftOf(U), texels = texelsOf(free), rows = Math.ceil(places / COPIES);
  const table = new Float32Array(rows * COPIES * texels * 4), sheet = new T.DataTexture(table, COPIES * texels, rows, T.RGBAFormat, T.FloatType);
  sheet.needsUpdate = true;
  firstCornerLeads(renderer, U);
  const far = FAR[kind] ?? FAR.trees, broad = { value: 1 };
  U.uShapes = { value: fitShapes(renderer, U.uAtlas.value) };                      // for all that is painted with this atlas, see CORNER in shapes.js
  const material = strokeMaterial(kit, { ...store.uniforms, ...uniforms, uCopies: { value: sheet }, uBroad: broad }, { free, longer: far.longer, ...shader });

  const blocks = makeBlocks(material, 'run', Uint32Array, 2, RUNS), group = new T.Group();
  group.name = blocks.mesh.name = `${kind} strokes`;
  blocks.mesh.layers.set(PAINT_LAYER);
  group.add(blocks.mesh);

  /* Per place: a ball (4 numbers), the direction it faces (3), low, limit and the widest stroke, all on the island. */
  const BALL = 10, balls = new Float64Array(places * BALL), copies = [], models = new WeakMap(), spare = [];
  const seen = { place: new Uint32Array(places), many: new Uint32Array(places), far: new Float32Array(places), copy: new Array(places), order: new Uint32Array(places), count: 0 };
  const sides = new Float64Array(20), eye = new T.Vector3(), last = new T.Vector3(1e6, 0, 0);
  let used = 0, clock = 0, jump = true, total = 0, drawn = 0;

  /** Finds `n` places in a row in the table. */
  const reserve = n => {
    const k = spare.findIndex(s => s.count === n);
    if (k >= 0) return spare.splice(k, 1)[0].first;
    if (used + n > rows * COPIES) return -1;
    used += n;
    return used - n;
  };

  /** Writes down where the chunks of a copy are now. */
  const stand = copy => {
    const { model: { chunks }, matrix: { elements: m }, first, count, lamp, numbers } = copy, size = Math.hypot(m[0], m[1], m[2]) || 1;
    for (let i = 0; i < count; i++) {
      const c = i * CHUNK.size, x = chunks[c + CHUNK.x], y = chunks[c + CHUNK.y], z = chunks[c + CHUNK.z], step = chunks[c + CHUNK.step], t = (first + i) * texels * 4, b = (first + i) * BALL;
      const u = chunks[c + CHUNK.middle], v = chunks[c + CHUNK.middle + 1], w = chunks[c + CHUNK.middle + 2], p = chunks[c + CHUNK.facing] / size, q = chunks[c + CHUNK.facing + 1] / size, r = chunks[c + CHUNK.facing + 2] / size;
      for (let k = 0; k < 3; k++) {
        const a = m[k], d = m[4 + k], e = m[8 + k];
        table[t + k * 4] = a * step; table[t + k * 4 + 1] = d * step; table[t + k * 4 + 2] = e * step; table[t + k * 4 + 3] = a * x + d * y + e * z + m[12 + k];
        balls[b + k] = a * u + d * v + e * w + m[12 + k];
        balls[b + 4 + k] = a * p + d * q + e * r;
      }
      balls[b + 3] = chunks[c + CHUNK.radius] * size;
      balls[b + 7] = chunks[c + CHUNK.low] * size + balls[b + 4] * m[12] + balls[b + 5] * m[13] + balls[b + 6] * m[14];
      balls[b + 8] = chunks[c + CHUNK.limit];
      balls[b + 9] = chunks[c + CHUNK.widest] * size;
      table[t + 12] = lamp[0]; table[t + 13] = lamp[1]; table[t + 14] = lamp[2]; table[t + 15] = size;
      if (free) { table[t + 16] = m[12]; table[t + 17] = m[13]; table[t + 18] = m[14]; for (let k = 0; k < free * 4; k++) table[t + 20 + k] = numbers[k] ?? 0; }
      sheet.addUpdateRange(t, texels * 4);
    }
    copy.size = size;
    sheet.needsUpdate = true;
  };

  /** Something that moves takes its strokes along. */
  const follow = copy => {
    const { owner, number, matrix, was } = copy, now = owner.matrixWorld;
    if (number >= 0) { matrix.fromArray(owner.instanceMatrix.array, number * 16).premultiply(now); copy.lamp = owner.geometry.attributes.lampThere?.array.subarray(number * 3, number * 3 + 3) ?? copy.lamp; } else matrix.copy(now);
    if (was.equals(matrix)) return;
    was.copy(matrix);
    stand(copy);
  };

  const shown = object => { for (let o = object; o; o = o.parent) if (!o.visible) return false; return true; };

  /** Puts a stored model somewhere. Returns null if there is no room left. */
  const place = (model, matrix, { lamp = [0, 0, 0], numbers = [], owner = null, number = -1 } = {}) => {
    const count = model.chunks.length / CHUNK.size, first = reserve(count);
    if (first < 0) return null;
    const copy = { model, first, count, matrix, lamp, numbers, owner, number, was: new T.Matrix4().copy(matrix), size: 1, salt: model.copies ? 1 + model.copies % 31 : 0, born: -1 };
    model.copies++;
    copies.push(copy);
    stand(copy);
    return copy;
  };

  /** Stores a collection of strokes once, no matter how often it is used. */
  const learn = strokes => {
    let model = models.get(strokes);
    if (model) return model;
    const packed = strokes.finish ? strokes.finish({ cell }) : strokes, job = packed && store.put(packed);
    if (!job) return null;
    models.set(strokes, model = { job, chunks: packed.chunks, reach: packed.reach, broad: packed.broad, copies: 0 });
    return model;
  };

  /** How many strokes of a chunk can be seen if only those with a code above `limit` are large enough. They are sorted, so this is a search. */
  const reaching = ({ chunks, reach }, c, limit) => {
    const count = chunks[c + CHUNK.count], from = chunks[c + CHUNK.samples];
    let low = 0, high = Math.ceil(count / SAMPLE);
    while (low < high) { const middle = (low + high) >> 1; if (reach[from + middle] > limit) low = middle + 1; else high = middle; }
    return Math.min(count, low * SAMPLE);
  };

  /** Collects what can be seen. px: size on the screen of one meter at one meter distance, already scaled to the smallest stroke. Returns the number of strokes. */
  const collect = px => {
    const arrival = kit.arrival, { x, y, z } = eye, subject = SUBJECT * thrift.above.value;
    let n = 0, sum = 0;
    for (const copy of copies) {
      if (!copy.visible) continue;
      const { model, first, count, size } = copy;
      for (let i = 0; i < count; i++) {
        const b = (first + i) * BALL, cx = balls[b], cy = balls[b + 1], cz = balls[b + 2], r = balls[b + 3], dx = x - cx, dy = y - cy, dz = z - cz;
        if (outside(sides, cx, cy, cz, r)) continue;
        const middle = Math.sqrt(dx * dx + dy * dy + dz * dz), far = Math.max(middle - r, .3);
        // turned away: even the stroke that lies lowest does not see the eye in front of it
        if (balls[b + 4] * x + balls[b + 5] * y + balls[b + 6] * z - balls[b + 7] < balls[b + 8] * (middle + r)) continue;
        if (arrival && arrival.reached(cx, cz, r) <= 0) continue;
        const many = reaching(model, i * CHUNK.size, reachCode(far * (1 + Math.max(far - subject, 0) / FADE) / (px * size)));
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
    nearestFirst(far, count, order);
    let n = 0;
    for (let i = 0; i < count && n < RUNS; i++) {
      const k = order[i], { model, first: start, salt, age } = copy[k], c = (place[k] - start) * CHUNK.size, from = model.job.from + model.chunks[c + CHUNK.first], broad = model.chunks[c + CHUNK.samples] / 4;
      const scale = copy[k].size * px / far[k] / thrift.widest.value;
      for (let s = 0; s < many[k]; s += BLOCK) {
        const much = model.broad[broad + s / BLOCK] * scale, parts = much <= 1 ? 1 : Math.min(PARTS, 2 ** Math.ceil(Math.log2(much)));
        for (let part = 0; part < parts && n < RUNS; part++, n++) {
          words[n * 2] = from + s | Math.min(many[k] - s, BLOCK) - 1 << 24;
          words[n * 2 + 1] = place[k] | part << 16 | salt << 19 | age << 24;
        }
      }
    }
    return n;
  };

  /* What was drawn last, for measurements. */
  group.userData.counts = () => ({ strokes: total, blocks: drawn, chunks: seen.count, copies: copies.length, places: used, stored: store.used });

  return {
    group,
    /**
     * Strokes of something that stands on the island. strokes: a collection from pack.js, or what paintPart in painter.js has found.
     * parent: the mesh they belong to. They move with it, and hide with it. Without one, the strokes are in island coordinates.
     */
    add(strokes, parent = null) {
      const model = strokes?.count ? learn(strokes) : null, still = !parent?.isInstancedMesh;
      if (model) for (let i = 0; i < (still ? 1 : parent.instanceMatrix.count); i++) place(model, still && parent ? parent.matrixWorld.clone() : new T.Matrix4(), { owner: parent, number: still ? -1 : i });
    },
    /** Something that stands on the island many times. put({ matrix, lamp, numbers }): one copy. numbers: up to 4 * free, for bend and light. */
    model(strokes) {
      const model = learn(strokes);
      return { put(options) {
        const copy = model && place(model, options.matrix.clone(), options);
        return copy && { set(more) { Object.assign(copy, more); if (more.matrix) copy.matrix = more.matrix.clone(); stand(copy); }, remove() { copies.splice(copies.indexOf(copy), 1); spare.push({ first: copy.first, count: copy.count }); } };
      } };
    },
    /** Call once per frame, before the picture. px: size on the screen of one meter at one meter distance. Returns the number of strokes. */
    update(camera, px) {
      const now = performance.now() / 1000, dt = Math.min(now - clock, .1);
      clock = now;
      eye.setFromMatrixPosition(camera.matrixWorld);
      jump = eye.distanceToSquared(last) > 25; last.copy(eye);
      thrift.rise(Math.max(eye.y - Math.max(kit.stage.ground?.height(eye.x, eye.z) ?? 0, 0), 0), camera.aspect, now, jump);
      broad.value = 1 + (far.above - 1) * thrift.high;
      store.work(jump ? Infinity : undefined);         // the picture changes anyway, so a pause does not show
      sidesOf(camera, sides);
      for (const copy of copies) {
        copy.visible = copy.model.job.ready && (!copy.owner || shown(copy.owner));
        if (!copy.visible) continue;
        if (copy.owner) follow(copy);
        copy.born = copy.born < 0 ? (jump ? 1 : 0) : Math.min(1, copy.born + dt / ARRIVE);
        copy.age = copy.born * 255 | 0;
      }
      // a new view may need fewer strokes at once, a moving one only bit by bit
      const count = () => collect(px / (thrift.thin.value * broad.value));
      total = count();
      for (let i = 0; i < 4 && thrift.weigh(kind, total, jump); i++) total = count();
      blocks.show(drawn = write(px));
      return total;
    },
    quality(level) { thrift.quality(level); },
    dispose() { blocks.dispose(); store.dispose(); sheet.dispose(); material.dispose(); },
  };
}
