// Paint that floats: dabs that always turn their flat side to the viewer. Everything in the air is made of them.
//
// One way of mixing does for paint and for light: `cover` 1 is paint that hides what is behind it, `cover` 0 is light that is added to it.
import * as T from 'three';
import { ATLAS } from '../brushes.js';
import { PAINT_LAYER } from '../crowd.js';
import { QUAD } from '../strokes.js';

/** The widest a stroke may be on the screen, in thousandths of the picture's height. */
const WIDEST = 46;

/** What the air knows, for vertex shaders, after GLSL.LIT: the weather, the wind, and the light that small things catch. */
export const AIR = /* glsl */`
uniform sampler2D uLamps, uLand; uniform vec3 uAhead, uRush, uWind, uDrift, uLean; uniform float uSnow, uLeaves, uPetals, uDark, uCalm, uPixel;
vec2 onIsland(vec2 p) { return vec2(p.x, -p.y) / uIsland + .5; }
float landAt(vec2 p) { return textureLod(uLand, onIsland(p), 0.).x; }
vec3 lampsAt(vec3 P) { return textureLod(uLamps, onIsland(P.xz), 0.).rgb * exp(-max(P.y - landAt(P.xz) - 2., 0.) * .4); }
/* Light that a small thing in the air at P catches: from the sky, from lamps nearby, and from the headlights. */
vec3 caught(vec3 P) {
  vec3 lamp = lampsAt(P), q = (uCarM * vec4(P, 1.)).xyz, warm = lamp * lamp * 10. * uLamp * power(P);
  if (uBeams > 0.) warm += worldBeams(q, normalize(vec3(0., .95, -2.05) - q)) * uBeams * 1.9;
  if (uFlame.w > 0.) warm += uFlamed.rgb * uFlame.w * .8 * smoothstep(uFlamed.w * .78, .6, distance(P, uFlame.xyz));
  return uUp * .85 + uLow * .55 + uSunC * .28 + warm;
}
/* Small eddies, so that neighbors do not move alike. */
vec3 eddy(vec3 P, float s) { return vec3(sin(P.y * .9 + uTime * .70 + s * 6.3), .4 * sin(P.x * .8 + uTime * .50 + s * 9.1), cos(P.x * .7 - uTime * .60 + s * 4.7)); }
/* A direction on the screen: 0 is to the right, a quarter turn is up. */
vec3 onScreen(float a) { return uRight * cos(a) + uUpward * sin(a); }
`;

/** For dabs that turn to the viewer. */
const FLOAT = /* glsl */`
varying vec2 vUv, vAt, vRidge; varying vec3 vC, vC2; varying vec4 vLook;
${ATLAS}
float widest = ${WIDEST.toFixed(1)};     /* a blot without edges does not look like a wide stroke. It may set this higher before it calls dab() */
/* How the dab looks. much: how much paint, 0 to 1. cover: see above. blur: 0 a clear stroke, 1 a soft blot, with vC in the middle and vC2 at the rim. tail: 0 none, 1 lets it run out toward its far end, more makes its near end sharper. */
void look(float much, float cover, float blur, float tail) { vLook = vec4(much, cover, blur, tail); }

/* Sets down one corner of a dab at P that runs along D. pull: meters toward the viewer, or away from there if it is below 0. The whole dab is as far away as its middle, so nothing cuts a line into it. */
void dab(vec3 P, vec3 D, float len, float wid, float n, float flip, float pull) {
  vec3 E = cameraPosition - P; float dist = max(length(E), .01); vec3 V = E / dist, S = cross(V, D); S /= max(length(S), 1e-3);
  wid = min(wid, widest * dist / uPx);
  vec4 q = projectionMatrix * viewMatrix * vec4(P + D * len * position.x + S * wid * position.y, 1.), z = projectionMatrix * viewMatrix * vec4(P + V * min(pull, dist * .5), 1.);
  q.z = z.z / z.w * q.w; gl_Position = q;
  vUv = brush(position.xy, n, flip); vAt = position.xy * 2.;
  vec3 L = normalize(uUpward * .8 - uRight * .55); vRidge = vec2(dot(L, D), dot(L, S) * flip);
}
`;

const FRAGMENT = /* glsl */`
uniform sampler2D uAtlas; varying vec2 vUv, vAt, vRidge; varying vec3 vC, vC2; varying vec4 vLook;
void main() {
  /* at an edge x can lie a little above 1, because a pixel is sampled in more than one place */
  vec4 b = texture2D(uAtlas, vUv); float tail = min(vLook.w, 1.), x = vAt.x * .5 + .5, r = vAt.y * vAt.y + vAt.x * vAt.x * (1. - tail);
  float a = mix(smoothstep(.24, .62, b.a), exp(-r * 2.4) * smoothstep(1., .5, r) * (.70 + .45 * b.b), vLook.z);
  a *= mix(1., smoothstep(0., .22 / max(vLook.w, 1.), x) * pow(max(1. - x, 0.), 1.2) * 1.3, tail) * vLook.x; if (a < .003) discard;
  vec3 c = mix(vC, vC2, mix(b.b, smoothstep(0., .7, r), vLook.z)) * (1. + .45 * dot(b.rg * 2. - 1., vRidge) * (1. - vLook.z));
  gl_FragColor = vec4(c * a, a * vLook.y);
}`;

/** One draw call of `count` things. The vertex shader works everything out from their number alone. */
function makeMesh({ name, count, attributes = {}, layer = PAINT_LAYER, order = 0 }, material) {
  const geometry = new T.InstancedBufferGeometry(), mesh = new T.Mesh(geometry, material);
  geometry.index = QUAD.index.clone();
  geometry.setAttribute('position', QUAD.attributes.position.clone());
  for (const [key, attribute] of Object.entries(attributes)) geometry.setAttribute(key, attribute);
  geometry.instanceCount = count;
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.userData.shadow = false;
  mesh.layers.set(layer);
  return mesh;
}

/** Dabs that float: soft, and see-through at their edges. The vertex shader calls dab() and look() and sets the two pigments vC and vC2. */
export const makeDabs = ({ U, GLSL }, { vertex, ...options }) => makeMesh(options, new T.ShaderMaterial({
  uniforms: U, vertexShader: `${GLSL.LIT}${AIR}${FLOAT}${vertex}`, fragmentShader: FRAGMENT, side: T.DoubleSide, transparent: true, depthWrite: false,
  blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
}));

/** Solid strokes, the same kind that everything else is painted with. The vertex shader calls place() and shade(). */
export const makeStrokes = ({ U, GLSL }, { vertex, ...options }) => makeMesh(options, new T.ShaderMaterial({
  uniforms: U, vertexShader: `${GLSL.LIT}${GLSL.SHADE}${GLSL.PLACE}${AIR}${vertex}`, fragmentShader: GLSL.DAB, side: T.DoubleSide, alphaToCoverage: true,
}));

/** Numbers for a shader. */
export const float = v => (Number.isInteger(v) ? `${v}.` : String(v));
export const vec = (...v) => `vec${v.length}(${v.map(float).join(', ')})`;
