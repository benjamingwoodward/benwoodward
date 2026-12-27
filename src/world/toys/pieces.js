// The car in pieces, for a toy that takes it apart. There is no second model for that: the body of the car is one shape, but it was put together from many that do not touch
// each other, such as doors, bumpers and the roof. Here it is found out what hangs together, and sorted by where it sits into the parts that a mechanic would take off.
import * as T from 'three';
import { factsOf, geometryOf } from '../place.js';
import { MAT } from '../glsl.js';

const CAR = 'defender';                                // the pack of the car
const SAME = .003;                                     // meters: two corners closer than that are one
const SKIN = '6,6,8';                                  // the color of the dark skin behind the panels. It lies there in scraps, so it is not worth showing
const THICK = .006;                                    // meters between the two sides of a sheet of metal
const INSIDE = { door: [184, 118, 58], roof: [198, 188, 172] }, BARE = [62, 62, 68];               // nobody has ever seen the other side of the panels, so the model has none. Here are its colors
const SLICE = 1500;                                    // corners or triangles until it looks at the clock again

/** The numbers of the body, once more: the page has thrown them away after the graphics card had them, see letGo in ../place.js. */
async function loadBody({ known, files, base, phone }) {
  const { files: { big }, entry, step } = known.find(({ name }) => name === CAR);
  const all = await files.load({ url: `${base}/${big.file}`, pieces: big.pieces, step, facts: factsOf(CAR, entry, 'big', { phone }) }), body = entry.nodes.static.big.map(k => all[k]);
  return Object.fromEntries(['position', 'normal', 'tint', 'sky', 'lamp', 'way', 'coat', 'index'].map(name => [name, joined(body, name)]));
}

/** The body is too large for one shape, so the file has it in two halves. */
function joined(halves, name) {
  const lists = halves.map(half => half[name]), all = new (name === 'index' ? Uint32Array : lists[0].constructor)(lists.reduce((sum, { length }) => sum + length, 0));
  let to = 0, corners = 0;
  lists.forEach((list, k) => { all.set(name === 'index' && corners ? Uint32Array.from(list, i => i + corners) : list, to); to += list.length; corners += halves[k].position.length / 3; });
  return all;
}

/** Which part something belongs to that has its middle there: meters to the right, up, and to the back from the middle of the car on the ground. l and r: on its left and on its right side. */
function partAt(x, y, z) {
  const side = x < 0 ? 'l' : 'r', out = Math.abs(x);
  if (y > 1.69) return z > 1.9 ? 'spoiler' : 'roof';
  if (y > 1.25) {
    if (y < 1.28) return null;                         // the strip below the windows is longer than the doors
    if (z < -.45 && out < .85) return 'shield';
    return z < .26 ? `door_f${side}` : z < 1.15 ? `door_r${side}` : `quarter_${side}`;
  }
  if (z < -.75 && out < .7 && y > 1) return 'hood';
  if (z < -1.6) return y > .85 ? 'grille' : 'bumper';
  if (z > 1.9) return y > .8 ? 'lamps' : 'tail';
  if (out < .7) return null;
  if (y < .45) return `sill_${side}`;
  return z < -.7 ? `fender_${side}` : z < .24 ? `door_f${side}` : z < 1.16 ? `door_r${side}` : `quarter_${side}`;
}

/** Some triangles as a shape of their own, with both sides. corners: the three corners of each, one after the other. */
function shapeOf({ position, normal, tint, sky, lamp, way, coat }, corners, inside) {
  const from = [], index = [], front = new Map(), back = new Map(), colorOf = i => tint.subarray(i * 4, i * 4 + 3).join();
  const copy = (list, i) => { let to = list.get(i); if (to === undefined) { list.set(i, to = from.length); from.push(list === back ? -i - 1 : i); } return to; };
  for (let t = 0; t < corners.length; t += 3) {
    const [a, b, c] = corners.slice(t, t + 3);
    index.push(copy(front, a), copy(front, b), copy(front, c));
    if (colorOf(a) !== SKIN) index.push(copy(back, a), copy(back, c), copy(back, b));
  }
  const pick = (all, size) => { const mine = new all.constructor(from.length * size); from.forEach((i, to) => { i = i < 0 ? -i - 1 : i; for (let k = 0; k < size; k++) mine[to * size + k] = all[i * size + k]; }); return mine; };
  const shape = { position: pick(position, 3), normal: pick(normal, 4), tint: pick(tint, 4), sky: pick(sky, 4), lamp: pick(lamp, 4), way: pick(way, 4), coat: pick(coat, 2), index: Uint16Array.from(index) };
  from.forEach((i, to) => {
    if (i >= 0) return;
    for (let k = 0; k < 3; k++) {
      shape.normal[to * 4 + k] *= -1;
      shape.position[to * 3 + k] += shape.normal[to * 4 + k] / 127 * THICK;
    }
    if (shape.tint[to * 4 + 3] === MAT.carpaint) shape.tint.set([...inside, MAT.plain], to * 4);
  });
  const { min, max } = new T.Box3().setFromArray(shape.position);
  return geometryOf(shape, { lo: min.toArray(), hi: max.toArray() });
}

/** Takes the body apart, a little with every step. Returns { door_fr: geometry, … } in the end. */
function* split(body) {
  const { position, tint, index } = body, count = position.length / 3, above = Int32Array.from({ length: count }, (_, i) => i), first = new Map(), pieces = new Map(), parts = {};
  const top = i => { while (above[i] !== i) i = above[i] = above[above[i]]; return i; }, cell = v => Math.round(v / SAME) + 1024;
  const join = (a, b) => { above[top(b)] = top(a); };
  // Corners in the same place belong together, and so do those of one triangle
  for (let i = 0; i < count; i++) {
    const spot = cell(position[i * 3]) + 2048 * (cell(position[i * 3 + 1]) + 2048 * cell(position[i * 3 + 2])), same = first.get(spot);
    if (same === undefined) first.set(spot, i); else join(same, i);
    if (i % SLICE === 0) yield;
  }
  for (let t = 0; t < index.length; t += 3) {
    join(index[t], index[t + 1]); join(index[t], index[t + 2]);
    if (t % (SLICE * 3) === 0) yield;
  }
  for (let t = 0; t < index.length; t += 3) {
    const root = top(index[t]);
    let piece = pieces.get(root);
    if (!piece) pieces.set(root, piece = { corners: [], lo: [9, 9, 9], hi: [-9, -9, -9], painted: false });
    for (let n = 0; n < 3; n++) {
      const i = index[t + n];
      piece.corners.push(i);
      for (let k = 0; k < 3; k++) { const v = position[i * 3 + k]; if (v < piece.lo[k]) piece.lo[k] = v; if (v > piece.hi[k]) piece.hi[k] = v; }
    }
    piece.painted ||= tint.subarray(index[t] * 4, index[t] * 4 + 3).join() !== SKIN;
    if (t % (SLICE * 3) === 0) yield;
  }
  for (const { corners, lo, hi, painted } of pieces.values()) {
    const name = painted && partAt((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
    if (name) for (const i of corners) (parts[name] ??= []).push(i);
  }
  for (const [name, corners] of Object.entries(parts)) { yield; parts[name] = shapeOf(body, corners, INSIDE[name.split('_')[0]] ?? BARE); }
  return parts;
}

/** The parts of the car as shapes. Call work() in every frame until it returns them: { door_fr: geometry, … }. It never takes much longer than so many milliseconds. */
export function makePieces(stage) {
  let job = null, parts = null, asked = false;
  return {
    work(most = 2) {
      if (!asked) { asked = true; loadBody(stage).then(body => { job = split(body); }).catch(error => console.error('The car stays in one piece.', error)); }
      for (const start = performance.now(); job && performance.now() - start < most;) {
        const { done, value } = job.next();
        if (done) { parts = value; job = null; }
      }
      return parts;
    },
  };
}
