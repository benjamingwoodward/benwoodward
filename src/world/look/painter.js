// The painter looks at a model, decides for each face which way it runs, and puts a few long strokes on it: on large planes and along their edges.
// All the rest is told by the underpainting. No three.js in here and in all the files it needs, because the background worker calls it.
import { makeClutter } from './clutter.js';
import { findLines } from './drawing/lines.js';
import { FACE, findFaces } from './faces.js';
import { lay, plan, rimOf, shareOf } from './lay.js';
import { GLASS, howOf, SIGN, SMALL, tableOf } from './materials.js';
import { ANYWHERE, capOf, distanceTo, islandFacts } from './outlook.js';
import { FAR, Strokes } from './pack.js';
import { dice, rgb } from './wander.js';
export { dice, FAR, islandFacts, rgb, Strokes };

const LEAST_AREA = SMALL * SMALL / 2, FINEST = .004;   // square meters. A face has to have more than this to get strokes, and one that is painted with a fine brush more than the second
const BEFORE = .25;                                    // meters: what is farther from a piece does not stand in front of it

/** What the background worker calls first, together with the shapes: how the underpainting runs, and the lines of the drawing. facts: see factsOf in ../place.js. again: the lines are there already. */
export function drawPiece(piece, { place, number, fine }, again = false) {
  const { way, coat } = findFaces(piece, tableOf(place));
  return { way, coat, lines: fine || again ? null : findLines(piece, number + 1, way) };
}

/** The strokes of all pieces in a file, as crowd.js wants them. facts: see factsOf in ../place.js. island: from islandFacts. */
export function paintPart(pieces, facts, island = ANYWHERE) {
  const jobs = pieces.map((piece, i) => {
    const { place, node, windows, panels = [] } = facts[i], table = tableOf(place);
    if (node.startsWith('clear')) return null;
    const found = findFaces(piece, table, FINEST), faces = wanted(piece, found, table);
    return { piece, found, node, faces, openings: around(piece, [...windows, ...panels]), far: faces.map(({ f }) => viewOf(piece, found, f, facts[i], island)) };
  });

  // if that makes more strokes than this place may have, the smallest ones have to be larger
  const room = island.rooms[facts[0]?.place] ?? Infinity;
  let thin = island.thin;
  for (let tries = 0, sum = 0; tries < 12 && (sum = countOf(jobs, thin)) > room; tries++) thin *= Math.max(1.02, Math.sqrt(sum / room));

  const clutter = {};
  return jobs.map((job, i) => {
    if (!job?.faces.length) return null;
    const { piece, found, node, faces, openings, far } = job, { number, fine } = facts[i], before = clutter[node] ??= makeClutter([...jobs.filter(other => other?.node === node), ...lettersBefore(node, jobs, facts)]), out = new Strokes(faces.length * 4, FAR.models);
    faces.forEach(({ f, how }, k) => lay(out, piece, found, f, how, { caps: capsOf(how, found.faces, f, far[k], thin), seed: number + (fine ? 1000 : 0), openings, clutter: before(piece, found, f) }));
    return out.count ? out.finish() : null;
  });
}

/** The lowest and the highest corner of a cloud of points. */
function boxOf(P, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]) {
  for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
  return { lo, hi };
}

/** Those windows and panels that can lie on this piece. */
function around({ position }, openings) {
  const { lo, hi } = boxOf(position);
  return openings.filter(({ at, w, h }) => at.every((v, k) => v > lo[k] - BEFORE - (w + h) / 2 && v < hi[k] + BEFORE + (w + h) / 2));
}

/** Letters on other nodes that stand right in front of this one, as pieces in its own meters. */
function lettersBefore(node, jobs, facts) {
  const mine = jobs.flatMap((job, i) => job?.node === node ? [i] : []), { matrix: m, place } = facts[mine[0]], { lo, hi } = mine.reduce((box, i) => boxOf(jobs[i].piece.position, box.lo, box.hi), {});
  return jobs.flatMap((job, i) => {
    if (!job || job.node === node) return [];
    const { piece: { position: P, index: I }, found: { faces, start, order, count } } = job, o = facts[i].matrix, position = [];
    let near = false;
    for (let f = 0; f < count; f++) if (faces[f * FACE.size + FACE.material] === SIGN) for (let k = start[f]; k < start[f + 1]; k++) for (let c = order[k] * 3, end = c + 3; c < end; c++) {
      let [x, y, z] = P.subarray(I[c] * 3, I[c] * 3 + 3);
      if (o) [x, y, z] = [o[0] * x + o[4] * y + o[8] * z + o[12], o[1] * x + o[5] * y + o[9] * z + o[13], o[2] * x + o[6] * y + o[10] * z + o[14]];
      if (m) { x -= m[12]; y -= m[13]; z -= m[14]; [x, y, z] = [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z]; }
      position.push(x, y, z);
      near ||= x > lo[0] - BEFORE && y > lo[1] - BEFORE && z > lo[2] - BEFORE && x < hi[0] + BEFORE && y < hi[1] + BEFORE && z < hi[2] + BEFORE;
    }
    if (!near) return [];
    const piece = { position: Float32Array.from(position), index: Uint32Array.from({ length: position.length / 3 }, (_, n) => n), tint: new Uint8Array(position.length / 3 * 4).fill(SIGN) };
    return [{ piece, found: findFaces(piece, tableOf(place), LEAST_AREA) }];
  });
}

/** The faces that get strokes, and how they are painted: [{ f, how }]. What is small stays as clear as the underpainting makes it. */
function wanted(piece, { count, faces }, table) {
  const list = [];
  for (let f = 0; f < count; f++) {
    const at = f * FACE.size, material = faces[at + FACE.material], how = howOf(table, material, faces[at + FACE.area], faces[at + 1]);
    if (faces[at + FACE.area] < (how.least < SMALL ? FINEST : LEAST_AREA) || material === GLASS || !how.layers.length || how.up === undefined && Math.min(faces[at + FACE.u + 1] - faces[at + FACE.u], faces[at + FACE.w + 1] - faces[at + FACE.w]) < (how.least ?? SMALL)) continue;
    list.push({ f, how });
  }
  return list;
}

/** For every layer and the rim: the highest rank of a stroke that anybody can see. */
function capsOf(how, faces, f, far, thin) {
  const wide = faces[f * FACE.size + FACE.w + 1] - faces[f * FACE.size + FACE.w], caps = how.layers.map(({ width, length }) => capOf(Math.min(width, wide), length, far, thin));
  caps.rim = how.rim ? capOf(how.rim.width, how.rim.length, far, thin) : 0;
  return caps;
}

/** About how many strokes that will make. */
function countOf(jobs, thin) {
  let sum = 0;
  for (const job of jobs) job?.faces.forEach(({ f, how }, k) => {
    const { faces } = job.found, caps = capsOf(how, faces, f, job.far[k], thin);
    how.layers.forEach((_, q) => sum += (plan(how, q, faces, f * FACE.size)?.all ?? 0) * shareOf(q, caps[q]));
    sum += rimOf(how, faces, f * FACE.size) * shareOf('rim', caps.rim);
  });
  return sum;
}

/** The distance of a face from the closest spot where it can be seen. */
function viewOf({ position: P, index: I }, { faces, start, order }, f, { matrix: m, alone }, island) {
  const at = f * FACE.size, v = I[order[start[f]] * 3] * 3, wide = Math.max(faces[at + FACE.u + 1] - faces[at + FACE.u], faces[at + FACE.w + 1] - faces[at + FACE.w]) / 2;
  // the middle of the face: halfway along and across, and as high above its plane as its first corner
  const u = (faces[at + FACE.u] + faces[at + FACE.u + 1]) / 2, w = (faces[at + FACE.w] + faces[at + FACE.w + 1]) / 2, high = P[v] * faces[at] + P[v + 1] * faces[at + 1] + P[v + 2] * faces[at + 2];
  let [x, y, z] = [0, 1, 2].map(k => u * faces[at + 3 + k] + w * faces[at + 6 + k] + high * faces[at + k]), [a, b, c] = faces.subarray(at, at + 3);
  if (m) [x, y, z, a, b, c] = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], m[0] * a + m[4] * b + m[8] * c, m[1] * a + m[5] * b + m[9] * c, m[2] * a + m[6] * b + m[10] * c];
  return distanceTo(island, alone, x, y, z, a, b, c, wide);
}
