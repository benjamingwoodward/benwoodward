// Lays the strokes on one face: a few long pulls where a painter would put a second touch. On large planes, and along their edges.
import { BRUSH, FIGURE, NOTICED, SNOW } from './materials.js';
import { FACE } from './faces.js';
import { chart, hit, look, room, spot } from './map.js';
import { sidesOf } from './rim.js';
import { cast, patch, rgb, roll, shift } from './wander.js';

/** Numbers that fill a square evenly, no matter where one stops. So a face stays evenly covered when only some of its strokes are drawn. */
const STEP_U = .7548776662, STEP_W = .5698402910;
const part = v => v - Math.floor(v);

/** Ranks from 0 to 1: high ones disappear first with distance. Edges stay longest, then come the large strokes, then the small ones. */
const RIM = [.01, .45], LARGE = [.06, .84], SMALL = [.3, .7];
const rankOf = q => (q === 'rim' ? RIM : q ? SMALL : LARGE);
/** Which share of the strokes of a layer has a rank below `cap`. q: the number of the layer, or 'rim'. */
export const shareOf = (q, cap) => { const [from, range] = rankOf(q); return Math.max(0, Math.min(1, (cap - from) / range)); };

const STICK = .18;                                     // so much of its width an edge stroke sticks out over the edge, so that no edge looks cut with a knife
const DARK = 80, OPEN = 150;                           // how much sky an edge must see (0 to 255) to catch light

/** Long and short side by side, from .45 to 1.8 of the usual length. The average is about 1. */
const uneven = () => { const r = roll(); return .45 + 1.35 * r * Math.sqrt(r); };

/**
 * How layer q of a material is arranged on a face. Returns null if it does not fit there.
 * columns: strokes run in this many, side by side. courses: every stroke is a stone. count: strokes for the box around the face. all: about how many of them will lie on it.
 */
export function plan(how, q, faces, at) {
  const LU = faces[at + FACE.u + 1] - faces[at + FACE.u], LW = faces[at + FACE.w + 1] - faces[at + FACE.w], area = faces[at + FACE.area], layer = how.layers[q];
  if (how.up !== undefined) {                          // the car: up to three long strokes on the planes that look up, nothing else
    if (faces[at + 1] < how.up || area < how.least) return null;
    const few = Math.max(1, Math.min(3, LW / layer.width | 0));
    return { layer, LU, LW, width: Math.min(LW, layer.width), length: LU * .85, columns: few, courses: false, count: few, all: few };
  }
  if (q && LW < layer.width * 1.7) return null;
  const width = LW < layer.width * 1.5 ? LW / Math.max(1, Math.round(LW / layer.width)) * .95 : layer.width, length = Math.min(layer.length, LU * 1.02);
  const pitch = how.pitch && q === 0 ? how.pitch : 0, columns = Math.max(1, Math.round(LW / (pitch || width * .84))), courses = pitch > 0 && layer.length < pitch * 3;
  const count = layer.cover * LU * LW / (length * width);
  return { layer, LU, LW, width, length, columns, courses, count, all: count * Math.min(1.02, area / (LU * LW) + .02) };
}
/** About how many edge strokes a face will get. */
export const rimOf = ({ rim }, faces, at) => (rim ? rim.cover * 1.4 * (faces[at + FACE.u + 1] - faces[at + FACE.u] + faces[at + FACE.w + 1] - faces[at + FACE.w]) / rim.length : 0);

const p = new Float64Array(3), n = new Float64Array(3), d = new Float64Array(3);
let out, how, material, dx, dy, dz, sx, sy, sz, nx, ny, nz;

/**
 * One stroke around (u, w) that runs in direction (cu, su) on the face, if there is something to paint. broad: its width. rank: see above.
 * side: how far it may reach over the face sideways, or -1 if it stays where it is.
 */
function pull(u, w, cu, su, long, broad, rank, layer, side, lift, light) {
  if (!hit(u, w)) return;
  // shorten it where the face ends or something sits on it, and keep it from sticking out sideways
  const over = layer.over * long, back = room(u, w, -cu, -su, long / 2, over), ahead = room(u, w, cu, su, long / 2, over), half = broad / 2;
  u += cu * (ahead - back) / 2; w += su * (ahead - back) / 2;
  long = back + ahead;
  if (long < broad * 1.2) return;
  if (side >= 0) {
    const left = room(u, w, su, -cu, half, side), right = room(u, w, -su, cu, half, side);
    if (left + right < half) return;
    if (left < half) { u -= su * (half - left); w += cu * (half - left); }
    if (right < half) { u += su * (half - right); w -= cu * (half - right); }
  }
  const t = hit(u, w);
  if (!t) return;
  look(u, w, t - 1);
  const { color, normal, sky, lamp, high, gloss, glow } = spot;
  if (material === FIGURE) for (let i = 0; i < 3; i++) sky[i] = Math.min(sky[i] * NOTICED[0] + NOTICED[1] * 255, 255);
  n[0] = normal[0]; n[1] = normal[1]; n[2] = normal[2];
  p[0] = u * dx + w * sx + high * nx; p[1] = u * dy + w * sy + high * ny; p[2] = u * dz + w * sz + high * nz;

  // a little crooked, but flat on the surface
  const turn = (roll() + roll() - 1) * layer.turn, c = Math.cos(turn), s = Math.sin(turn), a = cu * c - su * s, b = cu * s + su * c;
  d[0] = dx * a + sx * b; d[1] = dy * a + sy * b; d[2] = dz * a + sz * b;
  const o = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
  d[0] -= n[0] * o; d[1] -= n[1] * o; d[2] -= n[2] * o;
  const l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) * (roll() < .5 ? -1 : 1);
  d[0] /= l; d[1] /= l; d[2] /= l;

  // the color wanders, and now and then another one is mixed in. On something dark that is a dark one, or it would look like a piece of paper that got stuck there
  const tone = patch(p[0] * .9, p[1] * .9, p[2] * .9), hue = (roll() + roll() - 1 + tone * .9) * layer.hue;
  if (how.accents.length && roll() < .045) { const other = accent(how), k = .30 + .3 * roll(), as = Math.min(1, (lightness(color) + 26) / lightness(other)); for (let i = 0; i < 3; i++) color[i] += (other[i] * as - color[i]) * k; }
  shift(color, hue, 1 + (roll() - .4) * .22, light * (1 + (roll() + roll() - 1 + tone * .7) * layer.value));
  if (material === SNOW) { const k = (roll() - .5 + tone) * 9; color[0] += k; color[2] -= k * .8; }

  const kind = layer.brushes[roll() * layer.brushes.length | 0], brush = long > broad * 2.2 || kind === BRUSH.knife ? kind : BRUSH.dab;
  out.add(p, n, d, long, broad, brush + (roll() * 4 | 0), (lift + .008 * roll()) * (material === FIGURE ? .3 : 1), color, how.as ?? material, sky, gloss, lamp, glow, rank);
}

/** A few strokes along the outline of the face: that is where a thing gets its form. */
function edge(rim, faces, at, sides, cap) {
  const [low, range] = RIM, half = rim.width * (.5 - STICK), u = k => sides[k] * dx + sides[k + 1] * dy + sides[k + 2] * dz, w = k => sides[k] * sx + sides[k + 1] * sy + sides[k + 2] * sz;
  for (let k = 0; k < sides.length; k += 8) {
    const ua = u(k), wa = w(k), du = u(k + 3) - ua, dw = w(k + 3) - wa, length = Math.hypot(du, dw), cu = du / length, su = dw / length, iu = sides[k + 6], iw = sides[k + 7], start = roll();
    if (!(length > .01)) continue;
    const many = Math.floor(rim.cover * length / rim.length + roll());
    for (let i = 0; i < many; i++) {
      const rank = low + range * (i + roll()) / many, way = length < rim.length * 1.3 ? .5 + (roll() - .5) * .1 : part(start + i * STEP_U), long = Math.min(rim.length * uneven(), length * .98);
      if (rank > cap) continue;
      const x = ua + du * way + iu * half, y = wa + dw * way + iw * half, t = hit(x, y);
      if (!t || !hit(x - cu * long * .3, y - su * long * .3) || !hit(x + cu * long * .3, y + su * long * .3)) continue;
      look(x, y, t - 1);
      if ((spot.sky[0] + spot.sky[1] + spot.sky[2]) / 3 < DARK + (OPEN - DARK) * roll()) continue;           // an inner corner is dark, nobody would put light there
      pull(x, y, cu, su, long, rim.width * (.8 + .4 * roll()), rank, rim, -1, .024, rim.light);
    }
  }
}

/**
 * strokes: a collection from pack.js. shapes, found: a piece of a model and its faces. f: which face. row: how it is painted, see materials.js.
 * caps: per layer and for the rim, the highest rank that anybody can see. seed: the number of the piece. openings, clutter: see `chart`.
 */
export function lay(strokes, shapes, found, f, row, { caps, seed, openings, clutter }) {
  const { faces } = found, at = f * FACE.size, plans = row.layers.map((_, q) => (caps[q] > 0 ? plan(row, q, faces, at) : null)), sides = row.rim && caps.rim > 0 ? sidesOf(shapes, found, f, row.rim.length * .55) : [];
  if (!plans.some(Boolean) && !sides.length) return;
  chart(shapes, found, f, openings, clutter);
  cast(seed, f);
  out = strokes; how = row; material = faces[at + FACE.material];
  nx = faces[at]; ny = faces[at + 1]; nz = faces[at + 2]; dx = faces[at + 3]; dy = faces[at + 4]; dz = faces[at + 5]; sx = faces[at + 6]; sy = faces[at + 7]; sz = faces[at + 8];
  const u0 = faces[at + FACE.u], w0 = faces[at + FACE.w];

  plans.forEach((made, q) => {
    if (!made) return;
    const { layer, LU, LW, width, length, columns, courses, count } = made, wide = LW / columns, [low, range] = rankOf(q), start = roll(), side = roll(), lift = .010 + .008 * q;
    if (how.up !== undefined) {
      for (let k = 0; k < count; k++) pull(u0 + LU * (.46 + .08 * roll()), w0 + (k + .5) * wide, 1, 0, length * (.82 + .35 * roll()), width * (.95 + .1 * roll()), low + range * k / count, layer, 0, lift, 1);
    } else if (courses) {
      // every stroke is a stone, and some are left out. The next course does not start where this one does
      for (let j = 0; j < columns; j++) for (let u = u0 - length * roll(), i = 0; u < u0 + LU; i++) {
        const long = length * (.55 + 1.35 * roll() ** 2), rank = low + range * part(start + i * STEP_U + j * STEP_W), from = Math.max(u, u0), to = Math.min(u + long, u0 + LU);
        if (roll() < layer.cover && rank <= caps[q] && to - from > wide) pull((from + to) / 2, w0 + (j + .5 + (roll() - .5) * .10) * wide, 1, 0, (to - from) * (.98 + .1 * roll()), wide * (.94 + .16 * roll()), rank, layer, 0, lift, 1);
        u += long;
      }
    } else {
      // evenly spread over the face. The first ones alone already lie all over it, only thinner
      const all = Math.floor(count + roll());
      for (let k = 0; k < all; k++) {
        const rank = low + range * (k + .5) / all, v = part(side + k * STEP_W) * columns, w = how.pitch && q === 0 ? Math.floor(v) + .5 + (roll() - .5) * .12 : v + (roll() - .5) * .3;
        if (rank > caps[q]) break;
        const cross = layer.cross ? (roll() + roll() - 1) * layer.cross : 0;         // touches that cross each other, each fitted into the face in its own direction
        pull(u0 + part(start + k * STEP_U) * LU, w0 + Math.max(.1, Math.min(columns - .1, w)) * wide, Math.cos(cross), Math.sin(cross), length * uneven(), width * (.80 + .4 * roll()), rank, layer, layer.over * width, lift, 1);
      }
    }
  });
  if (sides.length) edge(row.rim, faces, at, sides, caps.rim);
}

const lightness = ([r, g, b]) => .299 * r + .587 * g + .114 * b;
const known = new Map();
/** One of the accents of a material, as numbers. */
function accent({ accents }) {
  if (!known.has(accents)) known.set(accents, accents.map(rgb));
  const list = known.get(accents);
  return list[roll() * list.length | 0];
}
