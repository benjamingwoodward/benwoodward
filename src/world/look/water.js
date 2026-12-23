// Water: a dark smooth ground, and on it long level dabs. Each dab takes one color from the mirrored picture at its middle. For the open sea see sea.js.
import * as T from 'three';
import { DAB } from './brushes.js';
import { CELL, Field } from './field.js';
import { BRUSH } from './materials.js';
import { PLACE } from './strokes.js';

const { long, soft, dry } = BRUSH;

/** What water looks like. Works in both kinds of shader. */
export const WATER = /* glsl */`
uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform float uMirrored;
/* What the water mirrors at P. wave: how far it is bent, in parts of the picture. Where no land shows in the water it is only the sky.
   A painter's trick: near a bank reflections are pressed together, so that whole houses and their windows fit into a narrow river. */
vec3 mirrored(vec3 P, vec2 wave, float blur) {
  vec3 v = P - cameraPosition, sky = tone(skyColor(normalize(vec3(v.x, abs(v.y) + length(v) * abs(wave.y), v.z)))); if (uMirrored <= 0.) return sky;
  P.xz += normalize(cameraPosition.xz - P.xz) * clamp(offshore(P.xz) + .4, 0., 12.) * 1.15; vec4 m = uMirrorM * vec4(P, 1.);
  return mix(sky, textureLod(uMirror, clamp(m.xy / m.w + wave, .002, .998), blur).rgb, uMirrored);
}
/* Looking down one sees into the deep, looking flat over the water one sees the mirror. */
vec3 waterMix(vec3 P, vec3 mirror, float r) {
  vec3 V = normalize(cameraPosition - P), deep = tone(mix(uZenith, uCool, .3) * mix(.22, .40, r));
  return mix(deep, mirror, .62 + .38 * pow(1. - max(V.y, 0.), 3.));
}
/* The path that a low sun or the moon lays on the water: single bright dabs, many in its middle, few beside it. r: a random number of the dab. */
float glitter(vec3 P, float r) {
  vec3 v = normalize(P - cameraPosition); float aside = acos(clamp(dot(normalize(v.xz + 1e-4), normalize(uSun.xz + 1e-4)), -1., 1.)), wide = .05 + .55 * abs(v.y), steep = (abs(v.y) - uSun.y) / .32;
  return step(r, .85 * exp(-aside * aside / (wide * wide) - steep * steep)) * smoothstep(.0, .08, uSun.y) * smoothstep(.02, .5, lum(uSunC));
}
vec3 shining() { return tone(uSunC / (lum(uSunC) + .25) * 1.7); }
/* The open sea far out: waves turn toward the sky above, so it is darker than the horizon, and it grows calmer with distance. r: random numbers of a stroke. */
vec3 openSea(vec3 P, vec4 r) {
  float d = distance(P, cameraPosition), calm = exp(-d * .004);
  vec3 c = waterMix(P, mirrored(P, vec2((r.x - .5) * .01, .10 + (r.y - .3) * (.05 + .22 * calm)), 1.5), r.w) * (1. - .10 * calm * r.z);
  return mix(c, tone(mix(uHorizon, uHaze, .5)), .55 * (1. - exp(-max(d - 60., 0.) * uFog * .45)));
}
`;

/** The smallest width of a dab on the screen, in thousandths of the picture's height. */
const LEAST = 4.6;

const STROKE = /* glsl */`
uniform sampler2D uLand;
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  float s = cellSize(); ivec2 cell = cellId(); vec2 id = vec2(cell); vec4 r = hash4(vec3(id, s * 3.7)); float t = uTime * .10 + r.w * 40.; vec2 p = (id + r.xy) * s + vec2(sin(t), cos(t * .7)) * .25 * s;
  vec3 P = vec3(p.x, 0., p.y), N = vec3(0., 1., 0.), E = cameraPosition - P; float dist = length(E), wide = .30 * s * uPx / dist;
  float grow = smoothstep(0., .12, wide / LEAST - .7 - .3 * cellRank(cell)), much = smoothstep(.8, 1.2, wide / 30.); if (grow <= 0. || much >= 1.) return;
  vec4 seen = projectionMatrix * viewMatrix * vec4(P, 1.); if (seen.w < 0. || max(abs(seen.x), abs(seen.y)) > seen.w * 1.2) return;
  if (textureLod(uLand, vec2(p.x, -p.y) / 160. + .5, 0.).x > .10 && max(abs(p.x), abs(p.y)) < 79.) return;
  float here = arrived(P, r.x); if (here <= 0.) return;
  float away = (1. - here) * (1. - here); vec4 q = hash4(vec3(id * 1.3, s * 7.1 + 5.));
  float big = grow * max(1., LEAST / wide) * (1. - much * much), wid = .30 * s * big * (.7 + .6 * q.z), len = (1.1 + 1.6 * q.x) * s * (q.y > .85 ? .5 : 1.) * mix(big, 1., .35);

  /* dabs lie level in the picture, as a painter pulls them */
  vec3 D = normalize(vec3(uRight.x, (q.w - .5) * .05, uRight.z)); float swell = sin(dot(p, vec2(.35, .8)) * 1.3 + uTime * .55 + r.w * 3.) * .5 + .5;
  vec2 wave = vec2((q.x - .5) * .012, (q.y - .5) * .045 + (swell - .5) * .022) * clamp(14. / dist, .25, 1.4);
  vec3 c = waterMix(P, mirrored(P, wave, 1.5), r.w);
  /* lights stretch into long columns: look a little higher and lower in the mirror, and keep what shines */
  for (int i = -3; i <= 3; i++) { vec3 m = mirrored(P, vec2(wave.x * .3, float(i) * .022 + wave.y * .4), 1.); c = max(c, m * smoothstep(.75, 1.1, max(m.r, m.g)) * (1. - abs(float(i)) * .22)); }
  c = mix(c * (.88 + .22 * swell), shining(), .85 * glitter(P, q.z)); c = turnHue(c, (q.w - .5) * .22, 1.12); vC = c; vC2 = turnHue(c, (r.w - .5) * .5, 1.1) * (.84 + .34 * q.z);
  vec3 S; place(P + vec3(0., 3. * away, 0.), N, D, len, wid / .74, position.xy, .02 + .02 * r.w + .01 / s, .35, S); relief(P, N, D, S, .3, .4, c);
  vUv = brush(position.xy, (q.x < .55 ? ${soft}. : q.x < .8 ? ${long}. : ${dry}.) + floor(r.w * 4.), 1.); vDry = .30 + .25 * r.y + away * .5;
}`;

const FLAT = /* glsl */`
varying vec3 vP;
void main() {
  vec2 q = vP.xz * .7 + uTime * vec2(.04, .07), r = vec2(noise(q * 1.3) - .5, noise(q * 1.7 + 9.) - .5); vec3 c = waterMix(vP, mirrored(vP, r * vec2(.012, .05), 2.), .5) * .80;
  float out_ = smoothstep(20., 60., offshore(vP.xz)), here = smoothstep(.3, .5, arrived(vP, noise(vP.xz * .8)));
  gl_FragColor = vec4(mix(chart(vP, offshore(vP.xz)), mix(c, openSea(vP, vec4(.5)), out_), here), 1.);
}`;

const SIZES = [.4, .8, 1.6, 3.2];                      // meters from one dab to the next, one draw call each

export function makeWater({ U, GLSL }) {
  const mirror = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  Object.assign(U, { uMirror: { value: mirror.texture }, uMirrorM: { value: new T.Matrix4() }, uMirrored: { value: 0 } });
  const under = new T.ShaderMaterial({
    uniforms: U, fragmentShader: `${GLSL.LIT}${GLSL.PAPER}${WATER}${FLAT}`,
    vertexShader: 'varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
  });
  const strokes = new T.ShaderMaterial({ uniforms: U, vertexShader: `#define LEAST ${LEAST.toFixed(1)}\n${GLSL.LIT}${GLSL.SHADE}${PLACE}${CELL}${WATER}${STROKE}`, fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true });
  const flat = new T.Mesh(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), under), field = new Field(strokes, { sizes: SIZES, wide: .30, least: LEAST, low: 0, high: 0, edge: 118 });
  flat.name = 'water';
  field.group.name = 'water strokes';
  return { mirror, flat, field, dispose() { field.dispose(); for (const thing of [mirror, under, strokes, flat.geometry]) thing.dispose(); } };
}
