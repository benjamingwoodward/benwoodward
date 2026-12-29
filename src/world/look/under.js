// The underpainting: one closed coat of rich paint on every model.
// It carries the picture, a few long strokes on top are the second touch. It is also what the water mirrors.
import * as T from 'three';
import { SIZED } from '../glsl.js';
import { GLEAMS } from './gleams.js';
import { PLACES, TILE } from './materials.js';
import { FIGURE, GLASS, METAL, NOTICED, SIGN } from './materials.js';

const ISLETS = .594;                                   // from the middle of the island, as a share of its size. Out there are only the islets

/** One coat of paint made of strokes that all have a single color. m: place on the surface in meters, x runs along the strokes. For fragment shaders. */
export const COAT = /* glsl */`
uniform sampler2D uCoatA, uCoatB;
struct Coat { vec2 off, id, slope; float streak; };        /* off: from here to the middle of this stroke, in meters. id: two random numbers of this stroke */
/* Which stroke lies at q. Close by this is read without blending: between two strokes that would be the middle of neither, and a thin line of a wrong color.
   dx, dy: how q changes from pixel to pixel. */
vec4 strokeAt(vec2 q, vec2 dx, vec2 dy) {
  if (max(dot(dx, dx), dot(dy, dy)) > 2e-5) return textureGrad(uCoatA, q, dx, dy);
  int side = textureSize(uCoatA, 0).x; return texelFetch(uCoatA, ivec2(floor(q * float(side))) & (side - 1), 0);
}
Coat coatAt(vec2 m, float size) {
  vec2 q = m / (${TILE.toFixed(1)} * size); vec4 a = strokeAt(q, dFdx(q), dFdy(q)), b = texture2D(uCoatB, q);
  return Coat((a.rg - .5) * .25 * ${TILE.toFixed(1)} * size, a.ba, b.rg * 2. - 1., b.b);
}
/* Light on the thickness of the paint. studio: from studioAt. X and Y: which way the coat runs in space. */
float embossed(vec2 slope, vec3 studio, vec3 X, vec3 Y, float sun) { return dot(normalize(mix(studio, uSun, sun * .8)), X * slope.x + Y * slope.y); }`;

const VERTEX = /* glsl */`${SIZED}
attribute vec4 way; attribute vec2 coat; varying vec3 vWay; varying vec2 vCoat; varying float vSlim; uniform mat4 uCarM; uniform sampler2D uLand, uWay;
/* Is this less than 20 centimeters above a road? See earth.js for the maps. */
bool onRoad(vec3 P) { vec2 at = vec2(P.x, -P.z) / uIsland + .5; return P.y < textureLod(uLand, at, 0.).x + .2 && textureLod(uWay, at, 0.).w > .8; }
void main() {
  carry(); vWay = mat3(modelMatrix) * way.xyz; vCoat = coat / ${PLACES.toFixed(1)}; vSlim = way.w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  #ifdef USE_INSTANCING
  vWay = mat3(modelMatrix * instanceMatrix) * way.xyz;
  #endif
  // a start line or a mat lies on the strokes of the road, and those stand up a little. So in depth it comes closer to the eye, except under the car
  if (vN.y > .97 && onRoad(vP)) {
    vec2 car = abs((uCarM * vec4(vP, 1.)).xz) - vec2(1.1, 2.5); float up = .3 * smoothstep(0., .6, max(car.x, car.y));
    vec4 closer = projectionMatrix * viewMatrix * vec4(vP + normalize(cameraPosition - vP) * up, 1.); gl_Position.z = closer.z / closer.w * gl_Position.w;
  }
}`;

/* The cover of the spare wheel. Whoever drives has it in front of them all the way, so it carries the owner's monogram, in a ring of ticks like that of the start button.
   Brushed metal: every fine scratch runs around the middle, so light makes two wedges on it that turn while the car turns. */
const BANDS = [[32, 46, 32, 165.7], [32, 165.7, 66.6, 225.6], [66.6, 225.6, 142.7, 225.6], [142.7, 225.6, 174.3, 170.8], [101, 94, 142.6, 94], [142.6, 94, 218.5, 225.6],
  [218.5, 225.6, 268.6, 225.6], [268.6, 225.6, 306.6, 161.8], [306.6, 161.8, 344.6, 225.6], [344.6, 225.6, 394.7, 225.6], [394.7, 225.6, 429.2, 165.7], [429.2, 165.7, 429.2, 94]];
const SPARE = /* glsl */`
uniform mat4 uSpareM;
const vec4 BANDS[${BANDS.length}] = vec4[${BANDS.length}](${BANDS.map(band => `vec4(${band.map(n => n.toFixed(1)).join(', ')})`).join(', ')});       /* the middle lines of design/brand/build-clean-monogram.mjs */
float fine;                                             /* meters that one pixel covers here. main() measures it, because some graphics cards can't inside an if */
/* 1 where the sign is cut into the cover. u: meters from its middle, right and up. */
float engraved(vec2 u) {
  float r = length(u); if (r > .372) return 0.;
  if (r > .30) { float k = atan(u.x, u.y) * ${(48 / (2 * Math.PI)).toFixed(5)}, d = max(abs(fract(k + .5) - .5) / ${(48 / (2 * Math.PI)).toFixed(5)} * r - .0065, abs(r - .338) - .018), w = fine * .6; return 1. - smoothstep(-w, w, d); }
  vec2 p = vec2(u.x / .00112 + 230.6, 136. - u.y / .00112); float d = 1e3, w = fine * 1250.;
  for (int i = 0; i < ${BANDS.length}; i++) { vec2 b = BANDS[i].zw - BANDS[i].xy, q = p - BANDS[i].xy; d = min(d, length(q - b * clamp(dot(q, b) / dot(b, b), 0., 1.))); }
  return 1. - smoothstep(22. - w * .5, 22. + w * .5, d);
}
vec3 spun(vec3 w, vec3 N, vec3 V, vec3 sky, vec3 lamp, float sun, vec2 id) {
  vec2 u = w.xy + (id - .5) * .003; float r = length(u), cut = engraved(u), a = (id.x - .5) * .34, face = smoothstep(.413, .400, length(w.xy));
  vec3 scratch = transpose(mat3(uSpareM)) * vec3(vec2(-u.y, u.x) * cos(a) + u * sin(a), 0.) / max(r, 1e-3);
  float toSun = dot(scratch, normalize(V + uSun)), toSky = dot(scratch, normalize(V + vec3(0., 1.4, 0.)));
  vec3 metal = vec3(.070, .076, .092) * (.86 + .28 * id.y), day = uSunC * sun;
  vec3 c = metal * (day * max(dot(N, uSun), 0.) / (1. + .5 * lum(day)) + skylight(N) * sky * 1.1) + metal * face * (uUp * sky * 1.6 * pow(max(1. - toSky * toSky, 0.), 9.) + day * .55 * pow(max(1. - toSun * toSun, 0.), 40.)) + lamplight(lamp) * power(vP) * metal * .6;
  // Pick out the upper arc of the brushed spare cover under a moonlit sky.
  c += highSky() * dusk() * (.024 + .11 * smoothstep(-.22, .37, w.y) * (1. - .70 * face));
  return c * (1. - .80 * cut) + uUp * sky * .02 * cut;
}`;

const FRAGMENT = /* glsl */`${GLEAMS}${SPARE}
varying vec3 vWay; varying vec2 vCoat; varying float vSlim;
/* The color of the paint. k: the stroke of the coat that lies here, X and Y: along and across it.
   C: its middle, where it takes its light, so that shadows end in strokes and not in lines.
   edge: 0 on a plane, more on seams and sharp edges. */
vec3 painted(vec3 N, vec3 X, vec3 Y, Coat k, vec3 C, float edge) {
  // letters and the car stay clean
  int kind = int(vMat + .5); vec3 V = normalize(cameraPosition - vP), q = (uCarM * vec4(vP, 1.)).xyz, c;
  bool car = abs(q.x) < 1.05 && abs(q.z) < 2.45 && q.y > -.1 && q.y < 2.2, calm = car || kind == ${SIGN};
  // clean: light on narrow seams and edges would only sparkle
  float sun = sunAt(C, N), loose = calm || kind == ${FIGURE} ? .10 : .3, seam = car && kind != ${SIGN} && vGlow < .02 ? vSlim : 0., clean = (1. - smoothstep(.25, .8, edge)) * (1. - seam);
  bool lacquered = kind == 11 || car && kind == ${METAL}, dark = kind == ${GLASS} && vGlow < .02;
  vec3 a = calm || kind == ${FIGURE} ? toLinear(vTint) * (.94 + .10 * k.id.y) : turnHue(toLinear(vTint), (k.id.x - .5) * .3, 1.12) * (.78 + .30 * k.id.y);
  vec3 M = normalize(N + X * (k.id.x - .5) * loose + Y * (k.id.y - .5) * loose);
  vec3 w = (uSpareM * vec4(vP, 1.)).xyz; bool cover = car && kind == ${METAL} && w.z > .10 && w.z < .34 && dot(w.xy, w.xy) < .20;
  if (cover) { vec3 sky = vSky, lamp = vLamp; nearCar(q, N, sky, lamp); c = spun(w, N, V, sky, lamp, sun, k.id); }
  else if (lacquered) c = lacquer(a, vP, N, vSky, vLamp, sun, k.id.x, clean);
  else if (dark) c = darkGlass(vP, N, vSky, vLamp, k.id);
  else c = mixed(a, vP, M, kind == ${FIGURE} ? min(vSky * ${NOTICED[0].toFixed(2)} + ${NOTICED[1].toFixed(2)}, 1.) : vSky, vLamp, sun, vGlow);
  if (vGloss > .3 && !lacquered && !dark) c += around(reflect(-V, N), vP) * vSky * (vGloss - .3) * (.10 + 1.1 * pow(turned(dot(N, V)), 4.));
  if (car) {
    c *= 1. - .75 * seam;
    if (lacquered || dark) c += gleamsIn(vP, reflect(-V, N)) * clean * (dark ? .40 : .35);                 // lamps and windows glide over it as it drives by
    // by night its outline stands out against the dark road
    c += onBlack(uHorizon) * uLamp * smoothstep(.6, .3, lum(uSunC)) * .5 * pow(turned(dot(N, V)), 5.) * (.15 + .85 * max(N.y, 0.)) * smoothstep(.99, .9, N.y) * clean;
  }
  float e = embossed(k.slope, studioAt(vP), X, Y, sun) * (calm ? .4 : 1.);
  vec3 colour = tone(fogged(c, vP));
  if (kind == ${FIGURE}) {
    // At portrait distance, carry a little of the original oil through
    // very bright pools of sun and dark shop interiors. Keep the local
    // lamp colours and let the normal distance fog take over on the road.
    float near = 1. - smoothstep(3., 15., distance(cameraPosition, vP));
    // Let the boundary between two values break at a brush tip.
    float load = k.id.x - .5, bristle = k.id.y - .5;
    float key = .49 * dot(N,V) + .76 * N.y + .18 * sun + .14 * load;
    float light = .5 * smoothstep(-.12,.04,key) + .35 * smoothstep(.39,.49,key) + .15 * smoothstep(.73,.84,key);
    vec3 glaze = a * mix(vec3(.375,.34,.54),vec3(1.08,1.01,.935),light) + vec3(.004,.006,.015);
    glaze *= 1. + .32 * load + .14 * bristle;
    glaze += vec3(.055,.027,.01) * smoothstep(.85,.98,key);
    colour = mix(colour,glaze,.69 * near);
    e *= .62;
  }
  return colour * (1. + e * (e > 0. ? .5 : .4));
}
void main() {
  fine = length(fwidth(vP));
  vec3 N = normalize(vN), X = normalize(vWay - N * dot(vWay, N) + 1e-4), Y = cross(N, X), c = vec3(0.);
  float broad = length(vP.xz) > ${ISLETS} * uIsland ? 4. : int(vMat + .5) == ${FIGURE} ? .17 : 1.;       // nobody comes near the islets, so they are painted with a broad brush, and people with a fine one
  vec3 q = (uCarM * vec4(vP, 1.)).xyz; if (abs(q.x) < 1.05 && abs(q.z) < 2.45 && q.y > -.1 && q.y < 2.2) broad = .55;      // the car is seen from close by
  Coat k = coatAt(vCoat, broad); vec3 C = vP + X * k.off.x + Y * k.off.y; float here = keeps(vP) ? 1. : coated(settled(vP), C, k.id.y, -k.off / vec2(.4, .1) / broad), edge = length(fwidth(N));
  if (here < 1.) c = paper(vP, N, 0., lum(vTint), vSlim);
  if (here > 0.) c = mix(c, painted(N, X, Y, k, C, edge), here);
  gl_FragColor = vec4(c, 1.);
}`;

export const underMaterial = ({ stage, U, GLSL }, options = {}) => new T.ShaderMaterial({
  ...options,
  uniforms: U, vertexShader: stage.VERTEX + VERTEX, fragmentShader: `${GLSL.LIT}${stage.VARYING}${GLSL.PAPER}${COAT}${FRAGMENT}`,
});
