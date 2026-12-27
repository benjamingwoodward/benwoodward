// Northern lights: three large curtains that sweep across the sky in calm curves, high enough for the canyon wall and the roofs of the town.
// They are made only of upright strokes. The lower ends together draw one bright soft line, and upward the strokes thin out into violet.
import * as T from 'three';
import { DEPTH } from '../beyond.js';
import { BRUSH } from '../materials.js';
import { float, makeDabs, vec } from './dabs.js';

/**
 * Each curtain is a curve through points: angle around the horizon (from east toward north), height of the lower edge, and how far it reaches
 * up from there, all in degrees, then how bright it is. The first two hang over the town, for whoever stands at the ring by the cabin, the third over the lake and the chapel.
 */
const CURTAINS = [
  [[8, 14, 7, 0], [18, 11.5, 11, .7], [27, 10, 14, 1], [37, 11.5, 15, 1], [47, 13.5, 16, .95], [57, 12.5, 16, 1], [67, 10.5, 15, 1], [78, 11, 16, .85], [92, 15, 19, 0]],
  [[34, 25, 8, 0], [43, 22.5, 11, .6], [53, 21, 13, .85], [63, 22, 14, .9], [73, 24.5, 14, .8], [84, 28, 15, .5], [96, 33, 16, 0]],
  [[-196, 9, 8, 0], [-184, 7.5, 11, .8], [-171, 8.5, 13, 1], [-158, 10.5, 14, 1], [-145, 9, 14, 1], [-132, 8, 13, .95], [-119, 9.5, 14, 1], [-105, 12, 15, .8], [-88, 15, 16, 0]],
];
/**
 * What a curtain is made of, from the back to the front. count: strokes per curtain. wide: in degrees, long: as a share of how far it reaches up,
 * both from the smallest to the largest. up: where a stroke starts, by the same measure. foot: how sharp its lower end is.
 * much: how much paint. cover: 1 is paint, 0 is light (see dabs.js). blur: how soft.
 */
const CLOTH = [
  { name: 'veil', count: 56, wide: [2.1, 2.5], long: [.42, .85], up: 0, foot: 3, much: .66, cover: .85, blur: .30 },
  { name: 'tips', count: 30, wide: [1.5, 2.4], long: [.38, .72], up: .45, foot: 1, much: .46, cover: .6, blur: .5 },
  { name: 'rays', count: 76, wide: [.4, 1.2], long: [.32, 1.0], up: 0, foot: 3, much: .62, cover: .5, blur: .15 },
  { name: 'hem', count: 84, wide: [1.4, 2.2], long: [.12, .24], up: 0, foot: 1.8, much: .50, cover: .9, blur: .42 },
];
const SHARES = [.6, .75, .9, 1];                       // how many of the strokes are drawn, by quality

const WAVE = { pace: 24, fades: 1.05 };                // whoever touches them sees a wave of light run through them to both sides: degrees per second, and how soon it is over

/** The green light that they throw on the island, for uNorth and uNorthD: its strength, and where it comes from (low in the northeast). */
const GLOW = [.04, .17, .13], FROM = [.72, .41, -.56];

const table = (type, values) => `${type}[${values.length}](${values.join(', ')})`;
const VERTEX = /* glsl */`
attribute vec4 aSpot, aCloth; uniform float uAurora, uAuroraShare; uniform vec2 uWave;                 /* uWave: where the last wave of light began, in degrees around the horizon, and how many seconds ago */
const int VEIL = 0, TIPS = 1, RAYS = 2, HEM = 3;
const vec4 SIZE[${CLOTH.length}] = ${table('vec4', CLOTH.map(({ wide, long }) => `vec4(${[...wide, ...long].map(float).join(', ')})`))};
const vec3 PAINT[${CLOTH.length}] = ${table('vec3', CLOTH.map(({ much, cover, blur }) => vec(much, cover, blur)))};
const vec2 START[${CLOTH.length}] = ${table('vec2', CLOTH.map(({ up, foot }) => `vec2(${float(up)}, ${float(foot)})`))};
const float DEGREE = .0174533, FAR = 300.; const vec2 WAVE = ${vec(WAVE.pace, WAVE.fades)};
vec3 toward(vec2 a) { a *= DEGREE; return vec3(cos(a.x) * cos(a.y), sin(a.y), -sin(a.x) * cos(a.y)); }

void main() {
  gl_Position = vec4(2., 2., 2., 1.); if (uAurora < .01 || aCloth.y > uAuroraShare) return;
  int kind = int(aCloth.x); float u = aCloth.z, seed = aCloth.w * 7.3, t = uTime; vec4 r = hash4(aCloth.zy * vec2(911.7, 577.3) + aCloth.xw * 3.1), size = SIZE[kind];

  /* the cloth sways very slowly, and light wanders along it */
  float around = aSpot.x + 1.6 * sin(u * 5. + t * .060 + seed) + .7 * sin(u * 11. - t * .045), hem = aSpot.y * (1. + .10 * sin(u * 7. - t * .050 + seed) + .05 * sin(u * 15. + t * .07));
  float tall = aSpot.z * mix(.55, 1.2, smoothstep(.05, 1., uAurora)) * (.80 + .40 * noise(vec2(u * 9. + seed, t * .03))), light = aSpot.w * (.62 + .55 * noise(vec2(u * 7. - t * .035, seed + 2.)));
  float since = uWave.y - abs(aSpot.x - uWave.x) / WAVE.x * (1. - uCalm), wave = smoothstep(0., mix(.3, 1., uCalm), since) * exp(-max(since, 0.) * WAVE.y);
  tall *= 1. + .6 * wave * (1. - uCalm); light *= 1. + 1.1 * wave;
  vec2 a = vec2(around, hem + (r.z - .5) * .30 + tall * START[kind].x * (.8 + .4 * r.z)); float len = tall * mix(size.z, size.w, r.y), wide = mix(size.x, size.y, r.x);
  if (kind == HEM) len = clamp(len, 1.1, 2.4);
  a.y += len * .5; vec3 d = toward(a), D = normalize(toward(a + vec2(.3 * (r.w - .5), 6.)) - d); if (dot(d, uAhead) < -.2) return;

  /* mint at the lower edge, green above it, violet where it ends */
  const vec3 MINT = vec3(.36, .86, .52), GREEN = vec3(.055, .60, .28), TEAL = vec3(.05, .38, .42), VIOLET = vec3(.27, .12, .62);
  vec3 low = kind == HEM ? MINT : kind == TIPS ? TEAL : mix(GREEN, MINT, .5 * r.w), high = kind == HEM ? GREEN : kind == TIPS ? VIOLET : mix(TEAL, VIOLET, .35 + .6 * r.x);
  vC = mix(low, high, position.x + .5); vC *= 1. + .9 * wave; vC2 = vC * mix(vec3(.60, .76, .92), vec3(1.2, 1.08, 1.), r.w);
  dab(cameraPosition + d * FAR, D, len * DEGREE * FAR, wide * DEGREE * FAR, (r.w < .6 ? ${BRUSH.long}. : ${BRUSH.loaded}.) + floor(r.x * 4.), r.y < .5 ? 1. : -1., 0.);
  gl_Position.z = gl_Position.w * ${DEPTH.lights};
  look(min(PAINT[kind].x * light * smoothstep(0., .25, uAurora) * (.6 + .5 * uAurora), 1.), PAINT[kind].y, PAINT[kind].z, START[kind].y);
}`;

/** The point at u (0 to 1) of a soft curve through all points. */
function along(points, u) {
  const at = u * (points.length - 1), i = Math.min(Math.floor(at), points.length - 2), f = at - i, p = k => points[Math.min(Math.max(k, 0), points.length - 1)];
  return points[i].map((_, k) => {
    const a = p(i - 1)[k], b = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k];
    return b + f * ((c - a) / 2 + f * (a - 2.5 * b + 2 * c - d / 2 + f * ((d - a) / 2 + 1.5 * (b - c))));
  });
}

export function makeAurora(kit) {
  const spots = [], cloth = [], attribute = list => new T.InstancedBufferAttribute(new Float32Array(list), 4);
  CLOTH.forEach(({ count }, kind) => CURTAINS.forEach((curtain, n) => {
    for (let i = 0; i < count; i++) {
      const u = (i * .618034 + kind * .37) % 1;        // golden steps: however many of them are drawn, they are spread evenly
      spots.push(...along(curtain, u));
      cloth.push(kind, i / count, u, n);
    }
  }));
  const { U } = kit, light = new T.Vector3(...GLOW);
  let now = 0, began = -99;
  Object.assign(U, { uAuroraShare: { value: 1 }, uWave: { value: new T.Vector2(0, 99) }, uNorth: { value: new T.Vector3() }, uNorthD: { value: new T.Vector3(...FROM).normalize() } });
  const group = makeDabs(kit, { name: 'northern lights', count: spots.length / 4, layer: 0, order: -7, vertex: VERTEX, attributes: { aSpot: attribute(spots), aCloth: attribute(cloth) } });
  return {
    group, far: true, late: true,
    quality(level) { U.uAuroraShare.value = SHARES[level]; },
    /** Somebody has touched them, so many degrees around the horizon, from east toward north. Returns for how many seconds something moves. */
    wave(degrees) {
      U.uWave.value.set(degrees, 0);
      began = now;
      return 6;
    },
    update({ time }) {
      now = time;
      U.uWave.value.y = time - began;
      group.visible = U.uAurora.value > .01;
      U.uNorth.value.copy(light).multiplyScalar(U.uAurora.value * (.92 + .08 * Math.sin(time * .21)));
    },
  };
}
