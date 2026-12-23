// How a stroke of paint is kept: 24 bytes, written here and read again in the shader. No three.js, because the painter uses this in the background worker.
import { makeChunks } from './chunks.js';

/** The smallest width of a stroke on the screen, in thousandths of the picture's height. Farther away there are fewer strokes, not smaller ones. */
export const LEAST = 4.6;

/**
 * The distance is painted more broadly: this many meters farther away the smallest stroke is twice as wide, and so on. That begins behind what the
 * picture is about: a few meters in front of a driver, and behind the island for somebody who sees it from the air.
 */
export const FADE = 160, SUBJECT = 2;                  // SUBJECT: as a multiple of the camera's height above the ground

/** Detail where the eye goes: toward the edges of the picture the smallest strokes are broader. cos: of the angle between a stroke and the middle of the picture. */
export const LOOSE = .9, SLANT = .4, looseAt = cos => 1 + LOOSE * (1 / Math.max(cos * cos, SLANT) - 1);

/**
 * Far away only some strokes are left, those with a low rank. They grow, so that they still cover what all of them did, but only up to a limit. Before
 * they get there they fade out, and what lies under them is enough. A tree far away is a few dabs of paint, but a wall has edges that nothing should cross.
 *   grow          how many times wider they may become
 *   wide, long    how large they may become, in meters
 *   longer        this share of the growth goes into the length, too
 *   above         how many times broader they are when the camera looks at the whole island from high above
 *   stay          strokes with a lower rank never leave, because nothing lies under the crown of a birch. Only broad ones may have such a rank: a thin one would grow into a pole
 *   times, most   where a level has broader strokes than a strong computer: how many times wider they may become there, and how wide in meters. Otherwise
 *                 a slender spruce would be a pile of blobs
 */
export const FAR = {
  models: { grow: 2.2, wide: 1.2, long: 4.5, longer: .4, above: 1, stay: 0, times: 100, most: 100 },
  trees: { grow: 16, wide: 1.5, long: 3, longer: .75, above: 1.6, stay: .02, times: 3, most: .45 },
  flowers: { grow: 8, wide: .16, long: .8, longer: .75, above: 1.6, stay: 0 },  // petals and heart leave together, and before the blossom is as large as a plate
};
/** How wide the stroke with the lowest rank is on the screen when it has faded, compared with the smallest one, as a square. */
const leastOf = (width, length, { grow, wide, long, longer }) => 1 / Math.max(1.2, Math.min(grow, wide / width, (long / length - 1 + longer) / longer)) ** 2;
/** The highest rank that can still be seen where a stroke is `seen` times as wide on the screen as the smallest one, 0 to 1. far: see FAR. */
export const rankAt = (seen, width, length, far) => { const least = leastOf(width, length, far); return seen >= 1 ? 1 : Math.max(0, (seen * seen - least) / (1 - least)); };

/* What a stroke is made of, in bits:
     0  x 12, z 12, reach 8                  the place inside the box of its chunk
     1  y 12, normal 10 + 10                 the normal on an octahedron that is folded flat
     2  direction 10, length 8, width 8, brush 5
     3  lift 8, material 4, wind 4, gloss 8, glow 8
     4  color 24, sky green 7
     5  sky red 6, sky blue 6, lamp red 6, green 7, blue 6
   Reach, length and width are logarithms, so that small ones are as exact as large ones: the largest is 1024 times the smallest. */
const REACH = .0014, LENGTH = .012, WIDTH = .006, LIFT = .16, OCTAVES = 10, CODE = 255 / OCTAVES;
const code = (v, least) => Math.max(0, Math.min(255, Math.round(Math.log2(Math.max(v, 1e-9) / least) * CODE)));
const byte = v => (v <= 0 ? 0 : v >= 255 ? 255 : v + .5 | 0);

/** Which strokes can be seen from `meters` away if one meter is one wide there: those whose code for the reach is larger than this. */
export const reachCode = meters => Math.log2(meters / REACH) * CODE;
export const lengthOf = word => LENGTH * 2 ** ((word >>> 10 & 255) / CODE), widthOf = word => WIDTH * 2 ** ((word >>> 18 & 255) / CODE), liftByte = lift => byte(lift / LIFT * 255);

const frame = new Float64Array(9);
/** Folds a normal flat. `frame` then holds the normal as the shader will read it back, and two directions across it. */
function fold(x, y, z) {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / s, v = z / s;
  if (y < 0) { const a = u; u = (1 - Math.abs(v)) * (a < 0 ? -1 : 1); v = (1 - Math.abs(a)) * (v < 0 ? -1 : 1); }
  const i = Math.round(u * 511) + 511, j = Math.round(v * 511) + 511;
  u = (i - 511) / 511; v = (j - 511) / 511;
  const w = 1 - Math.abs(u) - Math.abs(v);
  if (w < 0) { u += u < 0 ? -w : w; v += v < 0 ? -w : w; }
  const l = Math.sqrt(u * u + w * w + v * v), a = u / l, b = w / l, c = v / l, side = c < 0 ? -1 : 1, q = -1 / (side + c), r = a * b * q;
  frame[0] = a; frame[1] = b; frame[2] = c;
  frame[3] = 1 + side * a * a * q; frame[4] = side * r; frame[5] = -side * a;
  frame[6] = r; frame[7] = side + b * b * q; frame[8] = -b;
  return i | j << 10;
}

/** Per stroke: place, normal and lift as floats, and five words. The first holds the normal and the reach, the others are finished. */
export const FLOATS = 7, WORDS = 5;

/** Collects strokes. When all are there, `finish` sorts and packs them. */
export class Strokes {
  /** room: about how many there will be. far: what becomes of them far away, see FAR. */
  constructor(room = 1024, far = FAR.trees) { this.count = 0; this.far = far; this.floats = new Float32Array(room * FLOATS); this.words = new Uint32Array(room * WORDS); }

  /**
   * p, n, d: place, normal and direction. brush: one of BRUSH plus 0 to 3. lift: meters above the surface, up to .16, decides what lies on top.
   * color: sRGB, 0 to 255. sky, lamp: baked light, 0 to 255, with gloss and glow. rank: 0 to 1, strokes with a high rank go first with distance.
   * wind: 0 to 1, how much it moves.
   */
  add(p, n, d, length, width, brush, lift, color, material, sky, gloss, lamp, glow, rank, wind = 0) {
    if ((this.count + 1) * WORDS > this.words.length) this.grow();
    const { floats, words } = this, f = this.count * FLOATS, w = this.count++ * WORDS, normal = fold(n[0], n[1], n[2]);
    const angle = Math.atan2(d[0] * frame[6] + d[1] * frame[7] + d[2] * frame[8], d[0] * frame[3] + d[1] * frame[4] + d[2] * frame[5]);
    floats[f] = p[0]; floats[f + 1] = p[1]; floats[f + 2] = p[2]; floats[f + 3] = frame[0]; floats[f + 4] = frame[1]; floats[f + 5] = frame[2]; floats[f + 6] = lift;
    const least = leastOf(width, length, this.far), seen = Math.sqrt(least + (1 - least) * rank);
    words[w] = normal | (rank < this.far.stay ? 255 : code(width / (LEAST * seen), REACH)) << 24;
    words[w + 1] = Math.round((angle / Math.PI + 2) * 512) & 1023 | code(length, LENGTH) << 10 | code(width, WIDTH) << 18 | brush << 26;
    words[w + 2] = material << 8 | Math.min(15, Math.ceil(wind * 15)) << 12 | byte(gloss) << 16 | byte(glow) << 24;
    words[w + 3] = byte(color[0]) | byte(color[1]) << 8 | byte(color[2]) << 16 | byte(sky[1]) >> 1 << 24;
    words[w + 4] = byte(sky[0]) >> 2 | byte(sky[2]) >> 2 << 6 | byte(lamp[0]) >> 2 << 12 | byte(lamp[1]) >> 1 << 18 | byte(lamp[2]) >> 2 << 25;
  }

  grow() {
    const { floats, words } = this;
    this.floats = new Float32Array(floats.length * 2); this.floats.set(floats);
    this.words = new Uint32Array(words.length * 2); this.words.set(words);
  }

  /** Plain arrays, ready for crowd.js. See makeChunks. */
  finish(options) { return makeChunks(this, options); }
}

/** Numbers that a shader should know by name. */
export const define = numbers => Object.entries(numbers).map(([name, value]) => `#define ${name} ${value.toFixed(3)}\n`).join('');

const f = v => (Number.isInteger(v) ? `${v}.` : String(v));

/** Reads a stroke. a: its first four words, b: the other two. For vertex shaders. */
export const UNPACK = /* glsl */`
float bits(uint word, int from, int many) { return float((word >> from) & ((1u << many) - 1u)); }
float reachOf(uvec4 a) { return ${f(REACH)} * exp2(bits(a.x, 24, 8) / ${CODE}); }
vec3 placeOf(uvec4 a) { return vec3(bits(a.x, 0, 12), bits(a.y, 0, 12), bits(a.x, 12, 12)); }
vec3 normalOf(uvec4 a) {
  vec2 u = (vec2(bits(a.y, 12, 10), bits(a.y, 22, 10)) - 511.) / 511.; float w = 1. - abs(u.x) - abs(u.y), t = max(-w, 0.);
  return normalize(vec3(u.x + (u.x < 0. ? t : -t), w, u.y + (u.y < 0. ? t : -t)));
}
vec3 directionOf(uvec4 a, vec3 n) {
  float side = n.z < 0. ? -1. : 1., q = -1. / (side + n.z), r = n.x * n.y * q, angle = bits(a.z, 0, 10) * ${Math.PI / 512};
  return vec3(1. + side * n.x * n.x * q, side * r, -side * n.x) * cos(angle) + vec3(r, side + n.y * n.y * q, -n.y) * sin(angle);
}
/* P, N and D on the island. size: how much larger than stored. rnd: four random numbers. */
Stroke strokeOf(uvec4 a, uvec2 b, vec3 P, vec3 N, vec3 D, float size, vec4 rnd) {
  Stroke s; s.P = P; s.N = N; s.D = D; s.S = vec3(0.); s.rnd = rnd;
  s.len = size * ${f(LENGTH)} * exp2(bits(a.z, 10, 8) / ${CODE}); s.wid = size * ${f(WIDTH)} * exp2(bits(a.z, 18, 8) / ${CODE}); s.brush = bits(a.z, 26, 5);
  s.lift = bits(a.w, 0, 8) * ${LIFT / 255}; s.mat = bits(a.w, 8, 4); s.wind = bits(a.w, 12, 4) / 15.; s.gloss = bits(a.w, 16, 8) / 255.; s.glow = bits(a.w, 24, 8) / 255.;
  s.color = vec3(bits(b.x, 0, 8), bits(b.x, 8, 8), bits(b.x, 16, 8)) / 255.;
  s.sky = vec3(bits(b.y, 0, 6) / 63., bits(b.x, 24, 7) / 127., bits(b.y, 6, 6) / 63.);
  s.lamp = vec3(bits(b.y, 12, 6) / 63., bits(b.y, 18, 7) / 127., bits(b.y, 25, 6) / 63.);
  return s;
}
/* Random numbers that belong to this stroke. salt: differs from copy to copy. */
vec4 randomOf(uvec4 a, uint salt) {
  uint h = (a.x ^ a.y * 747796405u) + a.z + salt * 2654435769u; h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u; h ^= h >> 22u; uint k = h * 1664525u + 1013904223u; k ^= k >> 15u;
  return vec4(h & 65535u, h >> 16, k & 65535u, k >> 16) / 65535.;
}
`;
