// The sky: large level strokes, close to each other in color, and one bright band along the horizon. It stays calm, so that everything in front of it can speak.
// Stars, moon and northern lights are in air/.
import * as T from 'three';
import { DAB } from './brushes.js';
import { BRUSH } from './materials.js';
import { dice } from './painter.js';
import { PLACE, QUAD } from './strokes.js';
import { WATER } from './water.js';

/** The painted sky as a function. Angles in radians: x around the horizon, y up. uSky: see hours.js. */
export const HEAVEN = /* glsl */`
uniform vec3 uSky[7];
vec2 angles(vec3 d) { return vec2(atan(d.z, d.x), asin(clamp(d.y, -1., 1.))); }
vec3 toward(vec2 a) { return vec3(cos(a.x) * cos(a.y), sin(a.y), sin(a.x) * cos(a.y)); }
/* Clouds as a painter blocks them in: long flat banks. Wraps around the horizon without a seam. */
float bank(vec2 a) {
  vec2 p = vec2(cos(a.x), sin(a.x)) * (2.0 + 17. * a.y) + uTime * .002;
  return noise(p) * .56 + noise(p * 2.1 + 5.) * .30 + noise(p * 4.7 + 11.) * .14;
}
vec3 ramp(float e) {
  vec3 c = mix(uSky[0], uSky[1], smoothstep(-.01, .065, e)); c = mix(c, uSky[2], smoothstep(.05, .15, e)); c = mix(c, uSky[3], smoothstep(.13, .29, e));
  return mix(c, uSky[4], smoothstep(.27, .62, e));
}
/* The light of the sky at a. r: random numbers of a stroke, so that neighbors differ a little. */
vec3 heaven(vec2 a, vec4 r) {
  vec3 d = toward(a); float b = bank(a), s = max(dot(normalize(vec3(d.x, d.y * .6, d.z)), uSun), 0.);
  vec3 c = ramp(a.y + (r.y - .5) * .016 + (b - .5) * .03);
  /* the sun stands low, so the bellies of the clouds are lit */
  float under = bank(a - vec2(0., .02)) - b, cloud = smoothstep(.52, .64, b + (r.x - .5) * .05) * smoothstep(.0, .05, a.y) * (1. - smoothstep(.22, .42, a.y));
  c = mix(c, mix(uSky[6], uSky[5], smoothstep(-.05, .06, -under + (r.z - .5) * .04 + s * .03)), cloud * .62);
  return c + uSunC * (pow(s, 40.) * .20 + pow(s, 700.) * 1.2);
}
/* 1: closed paint, 0: bare paper */
float skyPaint(vec2 a) { return clamp(1.10 - smoothstep(.30, .62, a.y + (noise(vec2(a.x * 3., a.y * 7.)) - .5) * .14 - (bank(a) - .5) * .20), 0., 1.); }
`;

/* The paper behind it: compass and height angles, and circles around the sun, washed with a thin coat of the sky. */
const PAGE = /* glsl */`
varying vec3 vD;
float line(float x, float w) { return 1. - smoothstep(w * .5, w * .5 + 1., abs(x) / max(fwidth(x), 1e-6)); }
void main() {
  vec3 d = normalize(vD); vec2 a = angles(d), g = a * 57.29578;
  float ink = (rule(g.x, .5) + rule(g.y, .5)) * .07 + (rule(g.x / 5., .9) + rule(g.y / 5., .9)) * .20, o = acos(clamp(dot(d, uSun), -1., 1.)) * 57.29578;
  ink += rule(o / 10., 1.) * .42 * step(2., o) + line(o - 3., 1.4) * .7;
  vec3 sheet = uPaper * (.80 + .22 * noise(g * .5) + .10 * noise(g * 6.)) + uLine * ink * .55, wash = tone(heaven(a, vec4(.5))) * .97;
  vec3 c = mix(sheet, wash, smoothstep(.45, 1.05, skyPaint(a) + (noise(g * .45) - .5) * .4));
  if (d.y < 0.) c = openSea(cameraPosition + d * abs(cameraPosition.y) / max(-d.y, 1e-4), vec4(.5));      // the sea behind everything that is drawn as water
  gl_FragColor = vec4(c, 1.);
}`;

const STROKE = /* glsl */`
attribute vec4 aSpot, aDice;
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vec2 a = aSpot.xy; vec4 r = aDice; vec3 d = toward(a); vec4 seen = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.); if (seen.w < 0. || max(abs(seen.x), abs(seen.y)) > seen.w * 1.3) return;
  float full = skyPaint(a); if (r.w > full) return;

  /* strokes lie level and bend a little around the clouds */
  float h = .02, b = bank(a); vec2 slope = vec2(bank(a + vec2(h, 0.)) - b, bank(a + vec2(0., h)) - b) / h, rim = vec2(-slope.y, slope.x); if (rim.x < 0.) rim = -rim;
  vec2 along = normalize(vec2(1., 0.) + rim * .02 * smoothstep(.42, .54, b) * (1. - smoothstep(.64, .78, b)));
  float turn = atan(along.y, along.x) + (r.y - .5) * .14; vec3 E = normalize(vec3(-sin(a.x), 0., cos(a.x))), U = cross(E, d); U *= sign(U.y + 1e-5);
  vec3 D = E * cos(turn) + U * sin(turn), S = -E * sin(turn) + U * cos(turn), P = d + D * aSpot.z * position.x + S * aSpot.w * position.y;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * P, 1.); gl_Position.z = gl_Position.w * (.99995 - r.x * .00002);

  vec3 c = turnHue(tone(heaven(a, r)), (r.y - .5) * .12, 1.08) * (.975 + .05 * r.z);
  vC = c; vC2 = turnHue(c, (r.x - .5) * .25, 1.08) * (.94 + .12 * r.y); vShine = c * .10;
  vec3 L = normalize(uUpward * .8 - uRight * .6); vRelief = vec4(dot(L, D), dot(L, S), dot(L, D) * .5, dot(L, S) * .5) * .42;
  float n = full < .7 && r.x < .6 ? ${BRUSH.dry}. : r.z < .62 ? ${BRUSH.soft}. : r.z < .9 ? ${BRUSH.long}. : ${BRUSH.loaded}.;
  vUv = brush(position.xy, n + mod(floor(r.z * 97.), 4.), 1.); vDry = .26 + .28 * r.y + (1. - full) * .12;
}`;

/** Large strokes first: how many, how high up they reach, and their length and width in radians. No stroke is wider than a twentieth of the picture. */
const LAYERS = [[1700, .72, .300, .031], [3000, .62, .180, .021], [1500, .42, .095, .011]];

export function makeSky({ U, GLSL }) {
  const random = dice(11), spots = [], numbers = [];
  for (const [count, top, length, width] of LAYERS) for (let i = 0; i < count; i++) {
    const height = -.02 + top * random() ** 1.15, around = (i + random()) / count * Math.PI * 14.26 % (Math.PI * 2) - Math.PI;
    spots.push(around, height, length * (.6 + .8 * random()), width * (.7 + .5 * random()));
    numbers.push(random(), random(), random(), random());
  }
  const page = new T.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false, fragmentShader: `${GLSL.LIT}${GLSL.PAPER}${WATER}${HEAVEN}${PAGE}`,
    vertexShader: 'varying vec3 vD; void main() { vec4 p = vec4(position.xy, 1., 1.), v = inverse(projectionMatrix) * p; vD = transpose(mat3(viewMatrix)) * v.xyz; gl_Position = p; }',
  });
  const paint = new T.ShaderMaterial({ uniforms: U, vertexShader: `${GLSL.LIT}${GLSL.SHADE}${PLACE}${HEAVEN}${STROKE}`, fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true, depthWrite: false });
  const dome = new T.Mesh(new T.PlaneGeometry(2, 2), page), geometry = new T.InstancedBufferGeometry(), strokes = new T.Mesh(geometry, paint);
  geometry.index = QUAD.index;
  geometry.setAttribute('position', QUAD.attributes.position);
  geometry.setAttribute('aSpot', new T.InstancedBufferAttribute(new Float32Array(spots), 4));
  geometry.setAttribute('aDice', new T.InstancedBufferAttribute(new Float32Array(numbers), 4));
  dome.name = 'sky'; strokes.name = 'sky strokes';
  dome.renderOrder = -10; strokes.renderOrder = -9;
  dome.frustumCulled = strokes.frustumCulled = false;
  return { dome, strokes, count: spots.length / 4, dispose() { for (const thing of [page, paint, dome.geometry, geometry]) thing.dispose(); } };
}
