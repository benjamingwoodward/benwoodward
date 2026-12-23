// The underpainting: one closed coat of dark, rich paint on every model. It fills the gaps between the strokes, and it is what the water mirrors.
import * as T from 'three';
import { TILE } from './brushes.js';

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
void main() { carry(); vWay = mat3(modelMatrix) * way.xyz; vCoat = coat; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;

const FRAGMENT = /* glsl */`
varying vec3 vWay; varying vec2 vCoat;
void main() {
  /* every stroke of the coat takes its light at its middle C, so shadows end in strokes, not in lines */
  vec3 N = normalize(vN), X = normalize(vWay - N * dot(vWay, N) + 1e-4), Y = cross(N, X), V = normalize(cameraPosition - vP);
  Coat k = coatAt(vCoat, 1.); vec3 C = vP + X * k.off.x + Y * k.off.y; float sun = sunAt(C, N);
  vec3 a = turnHue(toLinear(vTint), (k.id.x - .5) * .3, 1.12) * (.70 + .34 * k.id.y);
  vec3 c = mixed(a, vP, normalize(N + X * (k.id.x - .5) * .3 + Y * (k.id.y - .5) * .3), vSky, vLamp, sun, vGlow);
  if (vGloss > .3) c += around(reflect(-V, N), vP) * vSky * (vGloss - .3) * (.10 + 1.1 * pow(1. - max(dot(N, V), 0.), 4.));
  c = tone(fogged(c, vP)); float e = embossed(k.slope, vP, X, Y, sun); c *= 1. + e * (e > 0. ? .5 : .4);
  gl_FragColor = vec4(mix(paper(vP, N, 0.), c, step(.42, arrived(C, k.id.y))), 1.);
}`;

export const underMaterial = ({ stage, U, GLSL }) => new T.ShaderMaterial({
  uniforms: U, vertexShader: stage.VERTEX + VERTEX, fragmentShader: `${GLSL.LIT}${stage.VARYING}${GLSL.PAPER}${COAT}${FRAGMENT}`,
});
