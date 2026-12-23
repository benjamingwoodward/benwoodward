// The painter looks at a model, decides for each face which way it runs, and puts a few long strokes on it: on large planes and along their edges.
// All the rest is told by the underpainting. No three.js in here and in all the files it needs, because the background worker calls it.
import { makeClutter } from './clutter.js';
import { findLines } from './drawing/lines.js';
import { FACE, findFaces } from './faces.js';
import { lay, plan, rimOf, shareOf } from './lay.js';
import { GLASS, howOf, SMALL, tableOf } from './materials.js';
import { ANYWHERE, capOf, distanceTo, islandFacts } from './outlook.js';
import { FAR, Strokes } from './pack.js';
import { dice, rgb } from './wander.js';
export { dice, FAR, islandFacts, rgb, Strokes };

const LEAST_AREA = SMALL * SMALL / 2;                  // square meters. A face has to have more than this to get strokes

/** What the background worker calls first, together with the shapes: how the underpainting runs, and the lines of the drawing. facts: see factsOf in ../place.js. */
export function drawPiece(piece, { place, number, fine }) {
  const { way, coat } = findFaces(piece, tableOf(place));
  return { way, coat, lines: fine ? null : findLines(piece, number + 1, way) };
}

/** The strokes of all pieces in a file, as crowd.js wants them. facts: see factsOf in ../place.js. island: from islandFacts. */
export function paintPart(pieces, facts, island = ANYWHERE) {
  const jobs = pieces.map((piece, i) => {
    const { place, node, windows, panels = [] } = facts[i], table = tableOf(place);
    if (node.startsWith('clear')) return null;
    const found = findFaces(piece, table, LEAST_AREA), faces = wanted(piece, found, table);
    return { piece, found, node, faces, openings: [...windows, ...panels], far: faces.map(({ f }) => viewOf(piece, found, f, facts[i], island)) };
  });

  // if that makes more strokes than this place may have, the smallest ones have to be larger
  const room = island.rooms[facts[0]?.place] ?? Infinity;
  let thin = island.thin;
  for (let tries = 0, sum = 0; tries < 12 && (sum = countOf(jobs, thin)) > room; tries++) thin *= Math.max(1.02, Math.sqrt(sum / room));

  const clutter = {};
  return jobs.map((job, i) => {
    if (!job?.faces.length) return null;
    const { piece, found, node, faces, openings, far } = job, { number, fine } = facts[i], before = clutter[node] ??= makeClutter(jobs.filter(other => other?.node === node)), out = new Strokes(faces.length * 4, FAR.models);
    faces.forEach(({ f, how }, k) => lay(out, piece, found, f, how, { caps: capsOf(how, found.faces, f, far[k], thin), seed: number + (fine ? 1000 : 0), openings, clutter: before(piece, found, f) }));
    return out.count ? out.finish() : null;
  });
}

/** The faces that get strokes, and how they are painted: [{ f, how }]. What is small stays as clear as the underpainting makes it. */
function wanted(piece, { count, faces }, table) {
  const list = [];
  for (let f = 0; f < count; f++) {
    const at = f * FACE.size, material = faces[at + FACE.material], how = howOf(table, material, faces[at + FACE.area], faces[at + 1]);
    if (faces[at + FACE.area] < LEAST_AREA || material === GLASS || !how.layers.length || how.up === undefined && Math.min(faces[at + FACE.u + 1] - faces[at + FACE.u], faces[at + FACE.w + 1] - faces[at + FACE.w]) < SMALL) continue;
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
