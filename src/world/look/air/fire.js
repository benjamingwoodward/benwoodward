// Open fires: flames as quick licks of paint, a glow, and a few sparks that ride up on the warm air.
import { BRUSH } from '../materials.js';
import { makeNear } from './near.js';

const FLAMES = 11, SPARKS = 7, ALL = 1 + FLAMES + SPARKS;                                       // strokes, after one soft blot of light

const VERTEX = /* glsl */`
attribute vec4 aFire, aOwn; attribute float aSeen;       /* aFire: place, and the radius of the fire in meters. aOwn: a number of its own */
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  int n = gl_InstanceID % ${ALL}; float R = aFire.w, own = aOwn.x, lively = mix(1., .35, uCalm), seen = aSeen * arrived(aFire.xyz, own);
  vec3 E = aFire.xyz - cameraPosition; if (dot(E, uAhead) < 0. || seen <= 0.) return;
  float flicker = 1. + .12 * sin(uTime * 9.3 * lively + own * 30.) * sin(uTime * 5.7 * lively) * (1. - uCalm);
  if (n == 0) { vC = vec3(1., .46, .14) * .55; vC2 = vec3(.80, .16, .10) * .55; widest = 1e3;
    dab(aFire.xyz + vec3(0., R, 0.), uRight, R * 9., R * 9., ${BRUSH.soft}., 1., R); look(seen * flicker * mix(.12, .42, uDark), 0., 1., 0.); return; }

  if (n <= ${FLAMES}) {                                  /* a flame leaves the wood, gets thinner and tears off */
    vec4 q = hash4(vec3(float(n), own * 77., 1.)); float turn = uTime * (.9 + .5 * q.x) * lively + q.y, age = fract(turn); vec4 r = hash4(vec3(float(n), own * 77., mod(floor(turn), 499.)));
    float a = r.x * 6.2832, out_ = sqrt(r.y) * R * .75 * (1. - .75 * age), up = R * (.15 + 1.9 * age * (1. - .35 * out_ / R));
    vec3 P = aFire.xyz + vec3(cos(a) * out_, up, sin(a) * out_) + uWind * .05 * age;
    vec3 D = normalize(vec3(cos(a) * -.35 + .3 * sin(uTime * 7. * lively + r.w * 9.), 1.3, sin(a) * -.35 + .3 * cos(uTime * 6. * lively + r.z * 9.)));
    float len = R * mix(1.25, .65, age) * (.7 + .6 * r.z), wid = R * mix(.52, .16, age) * (.7 + .6 * r.w);
    vec3 c = age < .45 ? mix(vec3(1.25, .98, .52), vec3(1.15, .52, .10), age / .45) : mix(vec3(1.15, .52, .10), vec3(.62, .10, .05), (age - .45) / .55); c *= mix(vec3(1.02, .80, .52), vec3(1.), uDark); vC = c; vC2 = c * vec3(1., .66, .5);          /* by day a flame is seen by its color, at night by its light */
    dab(P, D, len, wid, ${BRUSH.flick}. + floor(r.w * 4.), r.z < .5 ? 1. : -1., R * .3); look(seen * smoothstep(0., .1, age) * smoothstep(1., .7, age), mix(.96, .55, uDark), .12, 0.); return;
  }
  vec4 q = hash4(vec3(float(n), own * 31., 2.)); float turn = uTime * (.28 + .2 * q.x) * lively + q.y, age = fract(turn); vec4 r = hash4(vec3(float(n), own * 31., mod(floor(turn), 499.)));
  vec3 P = aFire.xyz + vec3((r.x - .5) * R, R + age * R * (5. + 5. * r.y), (r.z - .5) * R) + eddy(vec3(r.xyz * 9.) + age * 3., r.w) * R * .9 * age + uWind * age * .8; float dist = length(P - cameraPosition), wid = max(.022, 2.2 * dist / uPx);
  vC = vC2 = mix(vec3(1.3, .80, .30), vec3(1.1, .30, .06), age); dab(P, normalize(vec3(r.x - .5, 1.2, r.z - .5)), wid * 2.4, wid, ${BRUSH.drop}., 1., .05);
  look(seen * (1. - age) * step(.02, 1. - uCalm), .2, .5, 0.);
}`;

/** How large a fire is, in meters from its middle to its edge, by the place and the name of the spot. What is not listed burns in a stove or a bowl. */
const SIZE = { 'ch_campfire fire': .74, 'ch_campfire fire-left': .50, 'ch_campfire fire-right': .44 };

export function makeFire(kit) {
  const near = makeNear(kit, { name: 'fire', numbers: ['aFire', 'aOwn'], strokes: ALL, most: 6, reach: [30, 45, 80, 100], order: 15, vertex: VERTEX });
  let count = 0;
  return {
    group: near.mesh,
    dress({ name, spots }) { for (const { id, p } of spots) if (id.startsWith('fire')) near.add(p, [[0, 0, 0, SIZE[`${name} ${id}`] ?? .35], [count++ * .618034 % 1, 0, 0, 0]]); },
    quality: near.quality,
    update({ camera }) { near.update(camera); },
  };
}
