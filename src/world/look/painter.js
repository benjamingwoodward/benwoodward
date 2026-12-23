// The painter looks at a model, decides for each face which way it runs, and lays strokes along it: boards in columns, stones in courses,
// snow down the slope, thin trims in one confident pull. Only plain arrays here, no three.js, so that this can run in a background worker.
import { findLines } from './drawing/lines.js';
import { BRUSH, CAR, GLASS, MATERIALS, SNOW } from './materials.js';

/** The smallest width of a stroke on the screen, in thousandths of the picture's height. Farther away there are fewer strokes, not smaller ones. */
export const LEAST = 4.6;

/** Random numbers that are the same in every visit. */
export const dice = seed => () => {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const rgb = hex => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };

const byte = v => Math.max(0, Math.min(255, v)), root = v => byte(Math.sqrt(v / 4) * 255 + .5);

/** A color (0 to 255) with its hue turned by a, its strength scaled by s and its lightness by v. */
export function shift([r, g, b], a, s, v, out) {
  const y = (.299 * r + .587 * g + .114 * b) * v, i = (.596 * r - .274 * g - .322 * b) * s * v, q = (.211 * r - .523 * g + .312 * b) * s * v;
  const k = Math.cos(a), l = Math.sin(a), I = i * k - q * l, Q = i * l + q * k;
  out[0] = byte(y + .956 * I + .621 * Q);
  out[1] = byte(y - .272 * I - .647 * Q);
  out[2] = byte(y - 1.106 * I + 1.703 * Q);
  return out;
}

/** Collects strokes. Per stroke: 4 floats (place, reach), 16 bytes (shape, color, baked light) and 8 signed bytes (normal, direction). */
export class Strokes {
  constructor(room = 4096) { this.count = 0; this.grow(room); }

  grow(room) {
    const { count, places, bytes, turns } = this;
    this.room = room;
    this.places = new Float32Array(room * 4); this.bytes = new Uint8Array(room * 16); this.turns = new Int8Array(room * 8);
    if (count) { this.places.set(places.subarray(0, count * 4)); this.bytes.set(bytes.subarray(0, count * 16)); this.turns.set(turns.subarray(0, count * 8)); }
  }

  /**
   * p, n, d: place, normal and direction. brush: one of BRUSH plus 0 to 3. lift: meters above the surface, up to .16, decides what lies on top.
   * color: 0 to 255. sky, lamp: baked light, 0 to 255, with gloss and glow. rank: 0 to 1, strokes with a high rank go first with distance. wind: how much it moves.
   */
  add(p, n, d, length, width, brush, lift, color, material, sky, gloss, lamp, glow, rank, wind = 0) {
    if (this.count >= this.room) this.grow(this.room * 2);
    const k = this.count++;
    this.places.set([p[0], p[1], p[2], width / (LEAST * Math.sqrt(Math.max(rank, .004)))], k * 4);
    this.bytes.set([root(length), root(width), brush, byte(lift / .16 * 255), byte(color[0]), byte(color[1]), byte(color[2]), material, sky[0], sky[1], sky[2], gloss, lamp[0], lamp[1], lamp[2], glow], k * 16);
    this.turns.set([n[0] * 127, n[1] * 127, n[2] * 127, 0, d[0] * 127, d[1] * 127, d[2] * 127, wind * 127], k * 8);
  }

  /** Copies all strokes of another collection, turned by `angle` around the upright axis, scaled and moved. lamp: the lamp light at the new place. */
  stamp(from, angle, size, x, y, z, lamp) {
    while (this.count + from.count > this.room) this.grow(this.room * 2);
    const c = Math.cos(angle), s = Math.sin(angle), start = this.count, grow = Math.sqrt(size), { places, bytes, turns } = this;
    bytes.set(from.bytes.subarray(0, from.count * 16), start * 16);
    turns.set(from.turns.subarray(0, from.count * 8), start * 8);
    for (let k = 0; k < from.count; k++) {
      const a = from.places[k * 4], b = from.places[k * 4 + 2], P = (start + k) * 4, B = (start + k) * 16, D = (start + k) * 8;
      places[P] = x + (a * c + b * s) * size;
      places[P + 1] = y + from.places[k * 4 + 1] * size;
      places[P + 2] = z + (b * c - a * s) * size;
      places[P + 3] = from.places[k * 4 + 3] * size;
      bytes[B] = byte(bytes[B] * grow); bytes[B + 1] = byte(bytes[B + 1] * grow);
      for (let q = 0; q < 3; q++) bytes[B + 12 + q] = lamp[q];
      for (const o of [0, 4]) { const u = turns[D + o], w = turns[D + o + 2]; turns[D + o] = u * c + w * s; turns[D + o + 2] = w * c - u * s; }
    }
    this.count += from.count;
  }
}

/* Soft bumps in space, so that neighbors share a tint and a surface gets warm and cool patches. */
const chance = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
function patches(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = ease(x - i), b = ease(y - j), c = ease(z - k);
  const floor = h => mix(mix(chance(i, j, h), chance(i + 1, j, h), a), mix(chance(i, j + 1, h), chance(i + 1, j + 1, h), a), b);
  return mix(floor(k), floor(k + 1), c);
}

const CELLS = 128, map = new Int32Array(CELLS * CELLS);

/**
 * Finds the strokes of one piece of a model, in the piece's own space.
 *   piece   { position, normal (x4), tint, sky, lamp, index }, see unpack.js
 *   holes   windows as in places.json, whose glass stays free of wall paint
 *   dense   1 for the full number of strokes
 *   table   how each material is painted, see materials.js
 * Returns { strokes, way, coat }: the last two are attributes for the underpainting, which way strokes run at a corner, and meters along and across them.
 */
export function paintPiece({ position: P, normal: N, tint: C, sky: S, lamp: La, index: I }, { seed = 1, dense = 1, holes = [], fine = false, table = MATERIALS } = {}) {
  const out = new Strokes(), random = dice(seed), corners = P.length / 3, triangles = I.length / 3;
  const way = new Int8Array(corners * 4), coat = new Float32Array(corners * 2), owner = new Float32Array(corners);

  // which triangles touch each corner
  const from = new Uint32Array(corners + 1), touch = new Uint32Array(I.length);
  for (const v of I) from[v + 1]++;
  for (let v = 0; v < corners; v++) from[v + 1] += from[v];
  const next = from.slice();
  for (let i = 0; i < I.length; i++) touch[next[I[i]]++] = i / 3 | 0;

  // the direction and the size of each triangle
  const flat = new Float32Array(triangles * 4);
  for (let t = 0; t < triangles; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-12;
    flat.set([x / l, y / l, z / l, l / 2], t * 4);
  }

  const done = new Uint8Array(triangles), face = new Uint32Array(triangles);
  const col = [0, 0, 0], tint = [0, 0, 0], sky = [0, 0, 0], lamp = [0, 0, 0], p = [0, 0, 0], n = [0, 0, 0], d = [0, 0, 0];
  for (let first = 0; first < triangles; first++) {
    if (done[first] || flat[first * 4 + 3] < 1e-7) continue;

    // grow a face: neighbors that bend less than about 33 degrees from the first triangle
    const nx = flat[first * 4], ny = flat[first * 4 + 1], nz = flat[first * 4 + 2];
    let size = 0, area = 0, mx = 0, my = 0, mz = 0;
    face[size++] = first; done[first] = 1;
    for (let head = 0; head < size; head++) {
      const t = face[head], w = flat[t * 4 + 3];
      area += w; mx += flat[t * 4] * w; my += flat[t * 4 + 1] * w; mz += flat[t * 4 + 2] * w;
      for (let c = 0; c < 3; c++) for (let v = I[t * 3 + c], k = from[v]; k < from[v + 1]; k++) {
        const u = touch[k];
        if (!done[u] && flat[u * 4] * nx + flat[u * 4 + 1] * ny + flat[u * 4 + 2] * nz > .84) { done[u] = 1; face[size++] = u; }
      }
    }
    const l = Math.hypot(mx, my, mz); mx /= l; my /= l; mz /= l;
    const start = I[first * 3], material = C[start * 4 + 3], how = table[material] ?? table[0], body = how.up !== undefined;

    // try edges as the side of a box around the face, and keep the tightest box. Its long side is a.
    let best = 1e9, ax = 0, ay = 0, az = 0, long = 0, short = 0;
    const step = Math.max(1, size / 24 | 0), few = Math.max(1, size / 40 | 0) | 1;
    for (let q = 0; q < size && q < step * 24; q += step) {
      for (let c = 0; c < 3; c++) {
        const a = I[face[q] * 3 + c] * 3, b = I[face[q] * 3 + (c + 1) % 3] * 3;
        let x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2];
        const o = x * mx + y * my + z * mz; x -= o * mx; y -= o * my; z -= o * mz;
        const m = Math.hypot(x, y, z); if (m < 1e-4) continue;
        x /= m; y /= m; z /= m;
        const bx = my * z - mz * y, by = mz * x - mx * z, bz = mx * y - my * x;
        let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9;
        for (let k = 0; k < size * 3; k += few) {
          const v = I[face[k / 3 | 0] * 3 + k % 3] * 3, u = P[v] * x + P[v + 1] * y + P[v + 2] * z, w = P[v] * bx + P[v + 1] * by + P[v + 2] * bz;
          if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w;
        }
        const s = (u1 - u0 + .001) * (w1 - w0 + .001); if (s >= best * .999) continue;
        best = s;
        if (u1 - u0 >= w1 - w0) { ax = x; ay = y; az = z; long = u1 - u0; short = w1 - w0; } else { ax = bx; ay = by; az = bz; long = w1 - w0; short = u1 - u0; }
      }
      if (size <= 2 && q > 0) break;
    }
    if (best > 1e8) continue;

    // d: which way the strokes run, s: across them. Slim parts always follow their long side.
    const slim = long > short * 2.6 && short < .34;
    let dx = ax, dy = ay, dz = az;
    if (!slim && Math.abs(my) < .94 && how.along !== 'long') {
      dx = my * mx; dy = my * my - 1; dz = my * mz;
      const m = Math.hypot(dx, dy, dz); dx /= m; dy /= m; dz /= m;
      if (how.along === 'level') [dx, dy, dz] = [my * dz - mz * dy, mz * dx - mx * dz, mx * dy - my * dx];
    }
    if (body && Math.abs(mz) < .95) { const m = Math.sqrt(1 - mz * mz); dx = -mz * mx / m; dy = -mz * my / m; dz = m; }      // along the car
    const sx = my * dz - mz * dy, sy = mz * dx - mx * dz, sz = mx * dy - my * dx;
    let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9;
    for (let k = 0; k < size; k++) for (let c = 0; c < 3; c++) {
      const v = I[face[k] * 3 + c], X = P[v * 3], Y = P[v * 3 + 1], Z = P[v * 3 + 2], u = X * dx + Y * dy + Z * dz, w = X * sx + Y * sy + Z * sz;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (w < w0) w0 = w; if (w > w1) w1 = w;
      if (area < owner[v]) continue;                   // a corner that several faces share belongs to the largest
      owner[v] = area; coat[v * 2] = u; coat[v * 2 + 1] = w; way.set([dx * 127, dy * 127, dz * 127, 0], v * 4);
    }
    const LU = u1 - u0, LW = w1 - w0;
    if (body && (my < how.up || area < how.least) || material === GLASS || area < .0012 || LW < .012 || LU < .012 || fine && area < .012) continue;

    // a small map of the face, so that strokes know where it ends
    const cell = Math.max(Math.min(LW / 5, LU / 5, .09), LU / (CELLS - 1), LW / (CELLS - 1)), gu = Math.min(CELLS, Math.ceil(LU / cell)), gw = Math.min(CELLS, Math.ceil(LW / cell));
    map.fill(0, 0, gu * gw);
    const U = v => (P[v * 3] * dx + P[v * 3 + 1] * dy + P[v * 3 + 2] * dz - u0) / cell, W = v => (P[v * 3] * sx + P[v * 3 + 1] * sy + P[v * 3 + 2] * sz - w0) / cell;
    for (let k = 0; k < size; k++) {
      const t = face[k], a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2], xa = U(a), ya = W(a), xb = U(b), yb = W(b), xc = U(c), yc = W(c), D = (yb - yc) * (xa - xc) + (xc - xb) * (ya - yc);
      if (Math.abs(D) < 1e-9) continue;
      const i1 = Math.min(gu - 1, Math.max(xa, xb, xc) | 0), j1 = Math.min(gw - 1, Math.max(ya, yb, yc) | 0);
      for (let j = Math.max(0, Math.min(ya, yb, yc) | 0); j <= j1; j++) for (let i = Math.max(0, Math.min(xa, xb, xc) | 0); i <= i1; i++) {
        const x = i + .5 - xc, y = j + .5 - yc, e = ((yb - yc) * x + (xc - xb) * y) / D, f = ((yc - ya) * x + (xa - xc) * y) / D;
        if (e > -.04 && f > -.04 && e + f < 1.04) map[j * gu + i] = t + 1;
      }
    }
    if (area > .2) for (const { at, r, u: up, w: wide, h: high } of holes) {
      const ox = r[1] * up[2] - r[2] * up[1], oy = r[2] * up[0] - r[0] * up[2], oz = r[0] * up[1] - r[1] * up[0];
      if (Math.abs(ox * mx + oy * my + oz * mz) < .9) continue;
      if (Math.abs((at[0] - P[start * 3]) * mx + (at[1] - P[start * 3 + 1]) * my + (at[2] - P[start * 3 + 2]) * mz) > .14) continue;
      const u = at[0] * dx + at[1] * dy + at[2] * dz - u0, w = at[0] * sx + at[1] * sy + at[2] * sz - w0, upright = Math.abs(up[0] * dx + up[1] * dy + up[2] * dz) > .7;
      const hu = (upright ? high : wide) / 2, hw = (upright ? wide : high) / 2;
      for (let j = Math.max(0, (w - hw) / cell | 0); j <= Math.min(gw - 1, (w + hw) / cell); j++) for (let i = Math.max(0, (u - hu) / cell | 0); i <= Math.min(gu - 1, (u + hu) / cell); i++) map[j * gu + i] = 0;
    }
    const hit = (u, w) => { const i = (u - u0) / cell | 0, j = (w - w0) / cell | 0; return u >= u0 && w >= w0 && i < gu && j < gw ? map[j * gu + i] : 0; };

    // lay the strokes, from large to small
    const detail = 1 - Math.min(1, Math.max(0, (Math.min(LU, LW) - .08) / .35));
    how.layers.forEach((y, q) => {
      if (q && (LW < y.width * 1.7 || area < .05)) return;
      const w = LW < y.width * 1.5 ? LW / Math.max(1, Math.round(LW / y.width)) * 1.12 : y.width, len = body ? LU * .85 : Math.max(Math.min(y.length, LU * 1.02), Math.min(w * .8, LU * 1.02 + w));
      const pitch = how.pitch && !slim && q === 0 ? how.pitch : w * .84, columns = body ? Math.max(1, Math.min(3, LW / y.width | 0)) : Math.max(1, Math.round(LW / pitch)), wide = LW / columns;
      const single = body || columns === 1 && q === 0, count = y.cover * dense * LU / len * (q === 0 ? 1 : .84);
      for (let j = 0; j < columns; j++) {
        const m = single ? Math.max(1, Math.round(LU / len)) : Math.floor(count + random()), phase = random();
        for (let i = 0; i < m; i++) {
          const u = u0 + (i + (single ? .5 : (phase + random() * .8) % 1)) / m * LU;
          let v = w0 + (j + .5 + (random() - .5) * (how.pitch && q === 0 ? .12 : .9)) * wide, t = hit(u, v);
          if (!t) continue;
          let ln = len * (body ? .82 + .35 * random() : .62 + .7 * random()), wd = w * (.82 + .36 * random());
          if (columns === 1) { v = w0 + LW * (.5 + (random() - .5) * .08); wd = w * (.95 + .1 * random()); if (q === 0 && !body) ln = LU / m * (1.12 + .1 * random()); }

          // shorten it where the face ends
          let a = 0, b = 0;
          const o = y.over * ln;
          while (a < ln / 2 && hit(u - a, v)) a += cell;
          while (b < ln / 2 && hit(u + b, v)) b += cell;
          const s0 = u - Math.min(a + o - cell * .5, ln / 2), s1 = u + Math.min(b + o - cell * .5, ln / 2), uc = (s0 + s1) / 2;
          ln = Math.max(s1 - s0, wd * .7);
          if (columns > 1) {
            let e = 0, f = 0;
            const g = y.over * wd;
            while (e < wd / 2 && hit(u, v - e)) e += cell;
            while (f < wd / 2 && hit(u, v + f)) f += cell;
            if (e + g < wd / 2) v += wd / 2 - e - g;
            if (f + g < wd / 2) v -= wd / 2 - f - g;
          }

          // color and baked light come from the triangle under its middle
          t = (hit(uc, v) || t) - 1;
          const A = I[t * 3], B = I[t * 3 + 1], E = I[t * 3 + 2], xc = U(E), yc = W(E), xa = U(A) - xc, ya = W(A) - yc, xb = U(B) - xc, yb = W(B) - yc;
          const x = (uc - u0) / cell - xc, z = (v - w0) / cell - yc, D = yb * xa - xb * ya || 1e-9;
          const e = Math.min(1, Math.max(0, (yb * x - xb * z) / D)), f = Math.min(1 - e, Math.max(0, (xa * z - ya * x) / D)), g = 1 - e - f;
          const at = (data, stride, k) => data[A * stride + k] * e + data[B * stride + k] * f + data[E * stride + k] * g;
          const high = at(P, 3, 0) * mx + at(P, 3, 1) * my + at(P, 3, 2) * mz;
          for (let k = 0; k < 3; k++) { col[k] = at(C, 4, k); sky[k] = at(S, 4, k); lamp[k] = at(La, 4, k); n[k] = at(N, 4, k); }
          p[0] = uc * dx + v * sx + high * mx; p[1] = uc * dy + v * sy + high * my; p[2] = uc * dz + v * sz + high * mz;
          const nl = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= nl; n[1] /= nl; n[2] /= nl;

          // a little crooked, but flat on the surface
          const turn = (random() + random() - 1) * y.turn * (slim ? .25 : 1), ct = Math.cos(turn), st = Math.sin(turn);
          d[0] = dx * ct + sx * st; d[1] = dy * ct + sy * st; d[2] = dz * ct + sz * st;
          const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d[0] -= n[0] * dn; d[1] -= n[1] * dn; d[2] -= n[2] * dn;
          const dl = (Math.hypot(d[0], d[1], d[2]) || 1) * (random() < .5 ? -1 : 1); d[0] /= dl; d[1] /= dl; d[2] /= dl;

          // the color wanders, and now and then another one is mixed in
          const patch = patches(p[0] * .9, p[1] * .9, p[2] * .9) - .5, hue = (random() + random() - 1 + patch * .9) * y.hue, value = 1 + (random() + random() - 1 + patch * .7) * y.value;
          if (q < 2 && how.accents.length && random() < .045) { const other = rgb(how.accents[random() * how.accents.length | 0]), k = .30 + .3 * random(); for (let c = 0; c < 3; c++) col[c] += (other[c] - col[c]) * k; }
          shift(col, hue, 1 + (random() - .4) * .22, value, tint);
          if (material === SNOW) { const k = (random() - .5 + patch) * 9; tint[0] = Math.min(255, tint[0] + k); tint[2] = Math.min(255, tint[2] - k * .8); }

          // small built things are painted with closed brushes, so that they stay whole
          const row = slim && LW < .22 ? (random() < .6 ? BRUSH.loaded : BRUSH.long) : y.brushes[random() * y.brushes.length | 0], brush = ln > wd * 2.2 || row === BRUSH.knife ? row : BRUSH.dab;
          const lift = .012 + .010 * q + .022 * detail + .008 * random(), rank = q === 0 ? random() * .85 + .02 : .1 + .9 * random();
          out.add(p, n, d, ln, wd, brush + (random() * 4 | 0), lift, tint, material, sky, at(S, 4, 3), lamp, at(La, 4, 3), rank);
        }
      }
    });
  }
  return { strokes: out, way, coat };
}

const tableOf = place => (place === 'defender' ? CAR : MATERIALS);

/** What the background worker calls first, together with the shapes: how the underpainting runs. facts: see factsOf in ../place.js. */
export function drawPiece(piece, { number, fine, windows, place }) {
  const { way, coat } = paintPiece(piece, { seed: number + 1, dense: 0, holes: windows, fine, table: tableOf(place) });
  return { way, coat, lines: fine ? null : findLines(piece, number + 1) };
}

/** And later: the strokes of all pieces in a file. */
export function paintPart(pieces, facts) {
  return pieces.map((piece, i) => {
    const { number, fine, windows, phone, node, place } = facts[i];
    if (node.startsWith('clear')) return null;
    const { count, places, bytes, turns } = paintPiece(piece, { seed: number + 1, dense: phone ? .6 : 1, holes: windows, fine, table: tableOf(place) }).strokes;
    return { count, places: places.slice(0, count * 4), bytes: bytes.slice(0, count * 16), turns: turns.slice(0, count * 8) };
  });
}
