// Northern lights: two large curtains that sweep across the sky in calm curves, each from low over the sea to high above the island.
// They are made only of upright strokes. The lower ends together draw one bright soft line, and upward the strokes thin out into violet.
import * as T from 'three';
import { BRUSH } from '../materials.js';
import { float, makeDabs, vec3 } from './dabs.js';

/**
 * Each curtain is a curve through points: angle around the horizon (from east toward north), height of the lower edge, and how far it reaches
 * up from there, all in degrees, then how bright it is. The first hangs in the middle of the picture at road meter 344, the second at 366.
 */
const CURTAINS = [
  [[40, 2.9, 5, 0], [49, 3.0, 7, .55], [56, 4.0, 9.5, .95], [62, 5.0, 12, 1], [67, 4.7, 12.5, 1], [76, 5.0, 14, .95], [88, 8.2, 17, .75], [104, 12.5, 22, 0]],
  [[-27, 2.4, 4, 0], [-16, 2.6, 6.5, .5], [-8, 3.5, 8.5, .95], [-2, 4.4, 10.5, 1], [3, 4.2, 11, 1], [11, 4.6, 12, .95], [20, 7.4, 15, .7], [31, 11.5, 19, 0]],
];
/**
 * What a curtain is made of, from the back to the front. count: strokes per curtain. wide: in degrees, long: as a share of how far it reaches up,
 * both from the smallest to the largest. up: where a stroke starts, by the same measure. foot: how sharp its lower end is.
 * much: how much paint. cover: 1 is paint, 0 is light (see dabs.js). blur: how soft.
 */
const CLOTH = [
  { name: 'veil', count: 150, wide: [1.5, 2.1], long: [.50, 1.05], up: 0, foot: 3, much: .46, cover: .85, blur: .22 },
  { name: 'tips', count: 80, wide: [1.0, 2.0], long: [.40, .75], up: .45, foot: 1, much: .40, cover: .6, blur: .5 },
  { name: 'rays', count: 130, wide: [.4, 1.2], long: [.35, 1.20], up: 0, foot: 3, much: .60, cover: .5, blur: .15 },
  { name: 'hem', count: 170, wide: [1.1, 1.8], long: [.12, .24], up: 0, foot: 1.8, much: .46, cover: .9, blur: .42 },
];
const SHARES = [.35, .45, .85, 1];                     // how many of the strokes are drawn, by quality

/** The green light that they throw on the island, for uNorth and uNorthD: its strength, and where it comes from (low in the northeast). */
const GLOW = [.05, .30, .17], FROM = [.72, .41, -.56];

const table = (type, values) => `${type}[${values.length}](${values.join(', ')})`;
const VERTEX = /* glsl */`
attribute vec4 aSpot, aCloth; uniform float uAurora, uAuroraShare;
const int VEIL = 0, TIPS = 1, RAYS = 2, HEM = 3;
const vec4 SIZE[${CLOTH.length}] = ${table('vec4', CLOTH.map(({ wide, long }) => `vec4(${[...wide, ...long].map(float).join(', ')})`))};
const vec3 PAINT[${CLOTH.length}] = ${table('vec3', CLOTH.map(({ much, cover, blur }) => vec3(much, cover, blur)))};
const vec2 START[${CLOTH.length}] = ${table('vec2', CLOTH.map(({ up, foot }) => `vec2(${float(up)}, ${float(foot)})`))};
const float DEGREE = .0174533, FAR = 300.;
vec3 toward(vec2 a) { a *= DEGREE; return vec3(cos(a.x) * cos(a.y), sin(a.y), -sin(a.x) * cos(a.y)); }

void main() {
  gl_Position = vec4(2., 2., 2., 1.); if (uAurora < .01 || aCloth.y > uAuroraShare) return;
  int kind = int(aCloth.x); float u = aCloth.z, seed = aCloth.w * 7.3, t = uTime; vec4 r = hash4(aCloth.zy * vec2(911.7, 577.3) + aCloth.xw * 3.1), size = SIZE[kind];

  /* the cloth sways very slowly, and light wanders along it */
  float around = aSpot.x + 1.6 * sin(u * 5. + t * .060 + seed) + .7 * sin(u * 11. - t * .045), hem = aSpot.y * (1. + .10 * sin(u * 7. - t * .050 + seed) + .05 * sin(u * 15. + t * .07));
  float tall = aSpot.z * (.80 + .40 * noise(vec2(u * 9. + seed, t * .03))), light = aSpot.w * (.62 + .55 * noise(vec2(u * 7. - t * .035, seed + 2.)));
  vec2 a = vec2(around, hem + (r.z - .5) * .30 + tall * START[kind].x * (.8 + .4 * r.z)); float len = tall * mix(size.z, size.w, r.y), wide = mix(size.x, size.y, r.x);
  if (kind == HEM) len = clamp(len, 1.1, 2.4);
  a.y += len * .5; vec3 d = toward(a), D = normalize(toward(a + vec2(.3 * (r.w - .5), 6.)) - d); if (dot(d, uAhead) < -.2) return;

  /* mint at the lower edge, green above it, violet where it ends */
  const vec3 MINT = vec3(.36, .86, .52), GREEN = vec3(.055, .60, .28), TEAL = vec3(.05, .38, .42), VIOLET = vec3(.27, .12, .62);
  vec3 low = kind == HEM ? MINT : kind == TIPS ? TEAL : mix(GREEN, MINT, .5 * r.w), high = kind == HEM ? GREEN : kind == TIPS ? VIOLET : mix(TEAL, VIOLET, .35 + .6 * r.x);
  vC = mix(low, high, position.x + .5); vC2 = vC * mix(vec3(.60, .76, .92), vec3(1.2, 1.08, 1.), r.w);
  dab(cameraPosition + d * FAR, D, len * DEGREE * FAR, wide * DEGREE * FAR, (r.w < .6 ? ${BRUSH.long}. : ${BRUSH.loaded}.) + floor(r.x * 4.), r.y < .5 ? 1. : -1., 0.);
  gl_Position.z = gl_Position.w * .9999;
  look(PAINT[kind].x * light * smoothstep(0., .25, uAurora) * (.6 + .4 * uAurora), PAINT[kind].y, PAINT[kind].z, START[kind].y);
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
  Object.assign(U, { uAuroraShare: { value: 1 }, uNorth: { value: new T.Vector3() }, uNorthD: { value: new T.Vector3(...FROM).normalize() } });
  const group = makeDabs(kit, { name: 'northern lights', count: spots.length / 4, layer: 0, order: -7, vertex: VERTEX, attributes: { aSpot: attribute(spots), aCloth: attribute(cloth) } });
  return {
    group, far: true,
    quality(level) { U.uAuroraShare.value = SHARES[level]; },
    update({ time }) {
      group.visible = U.uAurora.value > .01;
      U.uNorth.value.copy(light).multiplyScalar(U.uAurora.value * (.92 + .08 * Math.sin(time * .21)));
    },
  };
}
