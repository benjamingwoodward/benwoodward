// The underpainting: one closed coat of dark, rich paint on every model. It fills the gaps between the strokes, and it is what the water mirrors.
import * as T from 'three';
import { TILE } from './brushes.js';
import { GLASS, SIGN } from './materials.js';

/** The drawing under all paint: ink blue paper, a fine grid, height lines on the ground. Lines keep their width on the screen, and leave before they get too close. */
export const PAPER = /* glsl */`
uniform vec3 uPaper, uLine;
float rule(float x, float w) { float d = abs(fract(x - .5) - .5), p = fwidth(x); return (1. - smoothstep(w * .5, w * .5 + 1., d / max(p, 1e-5))) * (1. - smoothstep(.07, .20, p)); }
vec3 paper(vec3 P, vec3 N, float heights) {
  vec3 a = abs(N); vec2 q = a.y > a.x && a.y > a.z ? P.xz : a.x > a.z ? P.zy : P.xy; float fine = max(rule(q.x, .6), rule(q.y, .6)), wide = max(rule(q.x / 5., .9), rule(q.y / 5., .9));
  float far = exp(-distance(P, cameraPosition) * .010), ink = fine * .13 * far + wide * .22 * (.3 + .7 * far); ink = max(ink, heights * max(rule(P.y * 2., .7) * .34 * far, rule(P.y / 2.5, 1.2) * .75));
  float grain = noise(q * 5.) * .5 + noise(q * 23.) * .5;
  return uPaper * (.72 + .34 * max(N.y, 0.) + .10 * N.x + .22 * (grain - .5)) + uLine * ink * .55;
}
/* The open sea: depth lines around the coast. depth: meters from the shore. */
vec3 chart(vec3 P, float depth) {
  vec3 c = paper(P, vec3(0., 1., 0.), 0.) + uLine * rule(depth / 4. + noise(P.xz * .05) * .35, .8) * step(.5, depth) * exp(-depth * .012) * .30;
  return mix(c, uPaper * .8 + tone(uHaze) * .16, smoothstep(100., 700., distance(P, cameraPosition)));
}`;

/** One coat of paint made of strokes that all have a single color. m: place on the surface in meters, x runs along the strokes. For fragment shaders. */
export const COAT = /* glsl */`
uniform sampler2D uCoatA, uCoatB;
struct Coat { vec2 off, id, slope; float streak; };        /* off: from here to the middle of this stroke, in meters. id: two random numbers of this stroke */
Coat coatAt(vec2 m, float size) {
  vec2 q = m / (${TILE.toFixed(1)} * size); vec4 a = texture2D(uCoatA, q), b = texture2D(uCoatB, q);
  return Coat((a.rg - .5) * .25 * ${TILE.toFixed(1)} * size, a.ba, b.rg * 2. - 1., b.b);
}
/* Light on the thickness of the paint. X and Y: which way the coat runs in space. */
float embossed(vec2 slope, vec3 P, vec3 X, vec3 Y, float sun) {
  vec3 V = normalize(cameraPosition - P), room = normalize(uUpward * .8 - uRight * .55 + V * .5), L = normalize(mix(room, uSun, sun * .8));
  return dot(slope, vec2(dot(L, X), dot(L, Y)));
}`;

const VERTEX = /* glsl */`
attribute vec4 way; attribute vec2 coat; varying vec3 vWay; varying vec2 vCoat;
void main() {
  carry(); vWay = mat3(modelMatrix) * way.xyz; vCoat = coat; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  #ifdef USE_INSTANCING
  vWay = mat3(modelMatrix * instanceMatrix) * way.xyz;
  #endif
}`;

const FRAGMENT = /* glsl */`
varying vec3 vWay; varying vec2 vCoat;
void main() {
  /* every stroke of the coat takes its light at its middle C, so shadows end in strokes, not in lines */
  vec3 N = normalize(vN), X = normalize(vWay - N * dot(vWay, N) + 1e-4), Y = cross(N, X), V = normalize(cameraPosition - vP);
  int kind = int(vMat + .5); vec3 q = (uCarM * vec4(vP, 1.)).xyz; bool calm = kind == ${SIGN} || abs(q.x) < 1.05 && abs(q.z) < 2.45 && q.y > -.1 && q.y < 2.2;       // letters and the car stay clean
  Coat k = coatAt(vCoat, 1.); vec3 C = vP + X * k.off.x + Y * k.off.y, c; float sun = sunAt(C, N), loose = calm ? .10 : .3;
  vec3 a = calm ? toLinear(vTint) * (.94 + .10 * k.id.y) : turnHue(toLinear(vTint), (k.id.x - .5) * .3, 1.12) * (.70 + .34 * k.id.y), M = normalize(N + X * (k.id.x - .5) * loose + Y * (k.id.y - .5) * loose);
  if (kind == 11) c = lacquer(a, vP, N, vSky, vLamp, sun, .35);
  else if (kind == ${GLASS}) c = darkGlass(vP, N, vSky, vLamp);
  else c = mixed(a, vP, M, vSky, vLamp, sun, vGlow);
  if (vGloss > .3 && kind != 11 && kind != ${GLASS}) c += around(reflect(-V, N), vP) * vSky * (vGloss - .3) * (.10 + 1.1 * pow(1. - max(dot(N, V), 0.), 4.));
  c = tone(fogged(c, vP)); float e = embossed(k.slope, vP, X, Y, sun) * (calm ? .4 : 1.); c *= 1. + e * (e > 0. ? .5 : .4);
  gl_FragColor = vec4(mix(paper(vP, N, 0.), c, step(.42, arrived(C, k.id.y))), 1.);
}`;

export const underMaterial = ({ stage, U, GLSL }) => new T.ShaderMaterial({
  uniforms: U, vertexShader: stage.VERTEX + VERTEX, fragmentShader: `${GLSL.LIT}${stage.VARYING}${GLSL.PAPER}${COAT}${FRAGMENT}`,
});
