// The underpainting: one closed coat of rich paint on every model. It carries the picture, a few long strokes on top are the second touch. It is also what the water mirrors.
import * as T from 'three';
import { TILE } from './brushes.js';
import { GLASS, METAL, SIGN } from './materials.js';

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
attribute vec4 way; attribute vec2 coat; varying vec3 vWay; varying vec2 vCoat; varying float vSlim;
void main() {
  carry(); vWay = mat3(modelMatrix) * way.xyz; vCoat = coat; vSlim = way.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  #ifdef USE_INSTANCING
  vWay = mat3(modelMatrix * instanceMatrix) * way.xyz;
  #endif
}`;

const FRAGMENT = /* glsl */`
varying vec3 vWay; varying vec2 vCoat; varying float vSlim;
/* The color of the paint. k: the stroke of the coat that lies here, X and Y: along and across it. C: its middle, where it takes its light, so that shadows end in strokes and not in lines.
   edge: 0 on a plane, more on seams and sharp edges. */
vec3 painted(vec3 N, vec3 X, vec3 Y, Coat k, vec3 C, float edge) {
  int kind = int(vMat + .5); vec3 V = normalize(cameraPosition - vP), q = (uCarM * vec4(vP, 1.)).xyz, c; bool car = abs(q.x) < 1.05 && abs(q.z) < 2.45 && q.y > -.1 && q.y < 2.2, calm = car || kind == ${SIGN};       // letters and the car stay clean
  float sun = sunAt(C, N), loose = calm ? .10 : .3, seam = car && kind != ${SIGN} && vGlow < .02 ? vSlim : 0.; bool lacquered = kind == 11 || car && kind == ${METAL}, dark = kind == ${GLASS} && vGlow < .02;
  vec3 a = calm ? toLinear(vTint) * (.94 + .10 * k.id.y) : turnHue(toLinear(vTint), (k.id.x - .5) * .3, 1.12) * (.78 + .30 * k.id.y), M = normalize(N + X * (k.id.x - .5) * loose + Y * (k.id.y - .5) * loose);
  if (lacquered) c = lacquer(a, vP, N, vSky, vLamp, sun, .35, (1. - smoothstep(.25, .8, edge)) * (1. - seam));
  else if (dark) c = darkGlass(vP, N, vSky, vLamp);
  else c = mixed(a, vP, M, vSky, vLamp, sun, vGlow);
  if (vGloss > .3 && !lacquered && !dark) c += around(reflect(-V, N), vP) * vSky * (vGloss - .3) * (.10 + 1.1 * pow(turned(dot(N, V)), 4.));
  if (car) {
    c *= 1. - .75 * seam;                                                                          // light on narrow seams would only sparkle
    c += onBlack(uHorizon) * uLamp * smoothstep(.6, .3, lum(uSunC)) * .5 * pow(turned(dot(N, V)), 5.) * (.15 + .85 * max(N.y, 0.)) * smoothstep(.99, .9, N.y) * (1. - seam);     // by night its outline stands out against the dark road
  }
  float e = embossed(k.slope, vP, X, Y, sun) * (calm ? .4 : 1.);
  return tone(fogged(c, vP)) * (1. + e * (e > 0. ? .5 : .4));
}
void main() {
  vec3 N = normalize(vN), X = normalize(vWay - N * dot(vWay, N) + 1e-4), Y = cross(N, X), c = vec3(0.);
  Coat k = coatAt(vCoat, 1.); vec3 C = vP + X * k.off.x + Y * k.off.y; float here = coated(C, k.id.y, -k.off / vec2(.4, .1)), edge = length(fwidth(N));
  if (here < 1.) c = paper(vP, N, 0., lum(vTint), vSlim);
  if (here > 0.) c = mix(c, painted(N, X, Y, k, C, edge), here);
  gl_FragColor = vec4(c, 1.);
}`;

export const underMaterial = ({ stage, U, GLSL }, options = {}) => new T.ShaderMaterial({
  ...options,
  uniforms: U, vertexShader: stage.VERTEX + VERTEX, fragmentShader: `${GLSL.LIT}${stage.VARYING}${GLSL.PAPER}${COAT}${FRAGMENT}`,
});
