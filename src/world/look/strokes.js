// How one stroke of paint is drawn: a flat dab in space that lies on the thing it paints, takes its light once, and has a relief of thick paint.
import * as T from 'three';
import { ATLAS, DAB } from './brushes.js';
import { define, FADE, FAR, LEAST, LOOSE, SLANT, SUBJECT, UNPACK } from './pack.js';
import { CORNER } from './shapes.js';
import { FETCH } from './store.js';

/** One stroke before it is placed. Both triangles start at the lower left corner and end at the upper right one, see `leads` below. */
export const QUAD = new T.PlaneGeometry(1, 1);
QUAD.setIndex([2, 0, 1, 2, 3, 1]);

/** Lets the first corner of a triangle speak for all of it, where the browser can do that. Most graphics cards are built that way, and Safari needs a lot of memory for the other one. */
export function firstCornerLeads(renderer) {
  const more = renderer.getContext().getExtension('WEBGL_provoking_vertex');
  more?.provokingVertexWEBGL(more.FIRST_VERTEX_CONVENTION_WEBGL);
}

/** Puts one corner of a stroke on the screen. For vertex shaders. Shared by everything that is painted. */
export const PLACE = /* glsl */`
varying vec2 vUv;
${ATLAS}
/* Color and light are the same for a whole stroke, and one corner of each triangle hands them over (flat varyings): the first or the last. Which of them is up to the graphics card, and what
   the browser says about it need not be true. A corner without a color makes the stroke black. So both of them work it out, and only the other two need not. */
bool leads() { return position.x * position.y > 0.; }
/* Detail where the eye goes: toward the edges of the picture the smallest strokes are broader, and there are fewer of them. 1 in the middle. E: from the stroke to the eye. */
float loose(vec3 E, float dist) { float c = dot(E, vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) / dist; return 1. + ${LOOSE} * (1. / max(c * c, ${SLANT}) - 1.); }
/* A stroke takes half a second to grow or to go, no matter how fast the camera moves. Returns its size, 0 to 1. left: how far it is from the edge of the range in which it can be
   seen, in meters for example. way: how far it gets in half a second. most: it may take no more than that, or it would never be complete. */
float slowly(float left, float way, float most) { return clamp(left / max(min(way, most), .001), 0., 1.); }
/* A stroke is a flat dab at P that runs along D. It leans toward the viewer where the surface turns away, so outlines break up,
   but it sorts as if it lay on the surface (lift: meters above it). k: the corner. S: comes back as the direction across the stroke. */
void place(vec3 P, vec3 N, vec3 D, float len, float wid, vec2 k, float lift, float lean, out vec3 S) {
  vec3 E = cameraPosition - P; float dist = length(E); vec3 V = E / dist; float facing = dot(N, V);
  vec3 Q = mix(N * sign(facing + 1e-4), V, lean + (1. - lean) * pow(max(1. - abs(facing), 0.), 2.5));    // rounding can bring a facing above 1
  S = cross(Q, D); S /= max(length(S), 1e-4);
  vec3 A = P + D * len * k.x + S * wid * k.y, r = A - cameraPosition; float far = length(r); r /= far;
  /* where the ray through this corner would meet the surface */
  float c = dot(r, N), t = dot(P + N * lift - cameraPosition, N) / (abs(c) < 1e-3 ? 1e-3 : c), R = .5 * len + wid;
  float close = facing > 0. && N.y > .7 ? R : mix(wid, R, smoothstep(.08, .3, facing));    // the side of a board, seen from its edge: its plane goes on toward the viewer, the board does not
  t = t < 0. ? far + R : clamp(t, far - close, far + R);
  vec4 q = projectionMatrix * viewMatrix * vec4(A, 1.), z = projectionMatrix * viewMatrix * vec4(cameraPosition + r * (t - .012 - lift * .5), 1.);
  q.z = z.z / z.w * q.w; gl_Position = q;
}
#ifndef LANDING
/* A stroke flies in from above, turning, and settles where it belongs. away: 1 far, 0 landed. r: random numbers of the stroke. */
vec3 landing(vec4 r, float away) { return vec3(sin(r.w * 40.) * 1.5, 2. + 3. * r.w, cos(r.w * 40.) * 1.5) * away; }
vec3 tumble(vec4 r, float away) { return vec3(sin(r.x * 30. + away * 6.), cos(r.y * 30. + away * 5.), sin(r.z * 21.)) * away * 1.5; }
/* Right in front of the eye a stroke on its way would be a dark bar across the picture. So close it stays small until it lands. Returns its size there, 0 to 1. C: where it is now */
float modest(vec3 C, float away) { return mix(1., smoothstep(3., 9., distance(cameraPosition, C)), smoothstep(0., .12, away)); }
#endif
`;

/** The table of copies: how many there are in one row of the texture, and how many texels each has. */
export const COPIES = 128, texelsOf = free => 4 + (free ? 1 + free : 0);

/* Leaves and twigs move a little. */
const SWAY = 'void bend(inout Stroke s) { if (s.wind > 0.) s.P += s.wind * vec3(sin(uTime * 1.1 + s.P.x * .6 + s.P.z * .4), .25 * sin(uTime * 1.7 + s.P.x), cos(uTime * .9 + s.P.z * .5)) * .10; }';
const LIGHT = 'void light(Stroke s, float away) { shade(s, away); }';

const STROKE = /* glsl */`
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  int number = int(position.z); if (number > int(run.x >> 24)) return;                                         // this block is not full
  int n = int(run.x & 0xFFFFFFu) + number; uvec4 a = paintA(n); readCopy(int(run.y & 0x7FFFu));
  vec3 P = toWorld(placeOf(a)), E = cameraPosition - P; float dist = length(E), px = uPx / dist, fine = uBroad * (1. + max(dist - SUBJECT * uAbove, 0.) / FADE) * loose(E, dist), thin = uThin * fine;
  float reach = reachOf(a) * size * uPx / thin; if (reach <= dist) return;                                     // too small to see from here
  vec3 q = normalOf(a), N = turned(q); float turn = dot(N, E) / dist; if (turn <= -.12) return;                // on the far side
  /* the same half a second ago. What moves by itself was somewhere else then, too, so it does not count */
  vec3 F = (run.y & 0x8000u) > 0u ? E : uBefore - P; float then = length(F);
  float grow = smoothstep(dist, dist * 1.3, reach) * slowly(reach - dist, abs(then - dist), reach / 3.) * slowly(turn + .12, abs(dot(N, F) / then - turn), .25);
  uint part = (run.y >> 16) & 7u, salt = (run.y >> 19) & 31u; vec4 r = randomOf(a, salt * 8u);
  float here = min((run.y & 0x8000u) > 0u && keeps(P) ? 1. : arrived(P, r.x), float(run.y >> 24) / 255.); if (here <= 0.) return;

  Stroke s = strokeOf(a, paintB(n), P, N, turned(directionOf(a, q)), size, r); s.lamp = max(s.lamp, copyLamp); bend(s); if (s.len <= 0.) return;
  float wide = s.wid * px, big = grow * max(1., min(LEAST * thin / wide, max(LEAST * fine / wide, min(TIMES, MOST / s.wid)))); s.wid *= big; s.len *= mix(1., big, LONGER);

  /* No stroke is wider than uWidest on the screen. A wider one falls apart into 2, 4 or 8 lanes. A new lane opens slowly, so nothing jumps */
  float much = s.wid * px / uWidest, from = 0., share = 1.;
  if (much > 1. || part > 0u) {
    float level = log2(max(much, 1.));
    for (int i = 0; i < 3; i++) {
      float open = .5 * smoothstep(0., 1., level - float(i));
      if (((part >> i) & 1u) == 1u) { from += share * (1. - open); share *= open; } else share *= 1. - open;
    }
    share *= 1. - smoothstep(9., 14., much); if (share < .002) return;
    if (part > 0u) {                                                                                           // the new lanes have a length and a brush of their own
      r = randomOf(a, salt * 8u + part); s.rnd = r; s.brush = floor(s.brush / 4.) * 4. + floor(r.x * 4.);
      float shorter = .28 + .72 * r.y * r.y; s.P += s.D * s.len * (1. - shorter) * (r.z - .5); s.len *= shorter;
    }
    s.P += normalize(cross(N, s.D)) * s.wid * (from + share * .5 - .5); s.wid *= share * mix(1., 1.2, min(level, 1.));
  }

  float away = (1. - here) * (1. - here), flip = r.z < .5 ? 1. : -1.; vec2 k = corner(position.xy, s.brush, flip); vec3 fly = landing(r, away); s.D = normalize(s.D + tumble(r, away)); float shown = modest(s.P + fly, away); if (shown < .02) return; s.len *= shown; s.wid *= shown;
  place(s.P + fly, N, s.D, s.len / .90, s.wid / .74, k, s.lift, .12, s.S);
  vUv = brush(k, s.brush, flip);
  if (leads()) { light(s, away); vRelief *= vec4(1., flip, 1., flip); }
}`;

/**
 * free: how many vec4 of its own every copy has. bend: void bend(inout Stroke s, vec4 free0, ...), moves or colors a stroke before it gets its light,
 * len = 0 leaves it out. light: void light(Stroke s, float away), the light itself. Both may bring lines of their own before them, and both know
 * vec3 foot (where the copy stands) and float size (how large it is). far: one of FAR in pack.js. The uniform
 * uBroad makes all strokes of this material broader.
 */
export function strokeMaterial({ U, GLSL }, uniforms, { free = 0, bend = SWAY, light = LIGHT, far = FAR.trees } = {}) {
  const more = Array.from({ length: free }, (_, i) => i), fetch = i => `texelFetch(uCopies, at + ivec2(${i}, 0), 0)`, texels = texelsOf(free);
  const COPY = /* glsl */`
uniform highp sampler2D uCopies; uniform float uThin, uWidest, uAbove, uBroad; uniform vec3 uBefore; attribute uvec2 run;
vec4 copyX, copyY, copyZ${more.map(i => `, free${i}`).join('')}; vec3 copyLamp, foot; float size;
void readCopy(int n) {
  ivec2 at = ivec2(n % ${COPIES} * ${texels}, n / ${COPIES}); vec4 q = ${fetch(3)};
  copyX = ${fetch(0)}; copyY = ${fetch(1)}; copyZ = ${fetch(2)}; copyLamp = q.rgb; size = q.a; ${free ? `foot = ${fetch(4)}.xyz; ${more.map(i => `free${i} = ${fetch(5 + i)};`).join(' ')}` : ''}
}
vec3 toWorld(vec3 p) { vec4 q = vec4(p, 1.); return vec3(dot(copyX, q), dot(copyY, q), dot(copyZ, q)); }
vec3 turned(vec3 d) { return normalize(vec3(dot(copyX.xyz, d), dot(copyY.xyz, d), dot(copyZ.xyz, d))); }`;
  return new T.ShaderMaterial({
    uniforms: Object.assign(Object.create(U), uniforms), fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true,
    vertexShader: `${define({ LEAST, FADE, SUBJECT, LONGER: far.longer, TIMES: far.times, MOST: far.most })}${GLSL.LIT}${GLSL.SHADE}${PLACE}${CORNER}${UNPACK}${FETCH}${COPY}${bend}\n${light}\n${STROKE.replace('bend(s)', `bend(s${more.map(i => `, free${i}`).join('')})`)}`,
  });
}
