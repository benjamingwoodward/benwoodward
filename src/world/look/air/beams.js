// Light that can be seen in the air: the two cones of the headlights, and the long arms of the lighthouse that turn over the island.
// Both are pulls of a soft, nearly dry brush, and both get stronger when it snows.
import * as T from 'three';
import { BRUSH } from '../materials.js';
import { float, makeDabs, vec } from './dabs.js';
import { TOWER } from './halos.js';
import { makeNear } from './near.js';

const PULLS = 15, LAMP = [.60, .98, -2.0];             // strokes for each headlight, and where the right one sits on the car
const ROUND = 14, ARM = 9, LONG = 85;                  // seconds for one turn of the lighthouse, strokes in each of its two arms, and how long they are in meters

const HEADLIGHTS = /* glsl */`
void main() {
  gl_Position = vec4(2., 2., 2., 1.); float strong = uBeams * uDark * (.55 + 1.1 * uSnow); if (strong < .01) return;
  float id = float(gl_InstanceID), k = floor(id / 2.) / ${float(PULLS)}, side = mod(id, 2.) * 2. - 1.; vec4 r = hash4(vec2(id, 17.)); mat4 M = inverse(uCarM);
  vec3 L = (M * vec4(${vec(...LAMP)} * vec3(side, 1., 1.), 1.)).xyz;
  vec3 way = normalize(mat3(M) * vec3((r.x - .5) * .62 + side * .05, (r.y - .5) * .13 - .045, -1.));
  float start = .1 + 5. * k * k, len = mix(2.6, 8., k) * (.8 + .4 * r.z), middle = start + len * .5; vec3 P = L + way * middle;
  P.y = max(P.y, landAt(P.xz) + .12); vC = mix(vec3(1., .84, .56), vec3(1., .66, .34), k) * .75; vC2 = vC * vec3(1., .82, .66); widest = 110.;
  dab(P, way, len, .16 + middle * .13, (r.w < .5 ? ${BRUSH.soft}. : ${BRUSH.long}.) + floor(r.z * 4.), r.w < .3 ? 1. : -1., .2); look(strong * mix(.20, .07, k), 0., .75, 1.);
}`;

const LIGHTHOUSE = /* glsl */`
attribute vec4 aTower, aShine; attribute float aSeen; uniform float uAurora;     /* aTower: place, and the size of its lamp. aShine: color, and a number of its own */
void main() {
  /* the northern lights have the sky for themselves, and a tower that is still a drawing gives no light */
  gl_Position = vec4(2., 2., 2., 1.); float strong = uDark * aSeen * max(1. - 2.2 * uAurora, 0.) * arrived(aTower.xyz, .5); if (strong < .01) return;
  int n = gl_InstanceID % ${ARM * 2 + 1}; float turn = uTime * ${(Math.PI * 2 / ROUND).toFixed(4)} * mix(1., .4, uCalm) + aShine.w * 6.28; vec3 E = normalize(cameraPosition - aTower.xyz);
  /* it flares up when it looks at us */
  vec3 arm = vec3(cos(turn), -.02, sin(turn)); float facing = pow(abs(dot(normalize(E.xz), arm.xz)), 60.);
  if (n == 0) { vC = aShine.rgb * .8; vC2 = vC * vec3(1., .5, .45); widest = 1e3;
    dab(aTower.xyz, uRight, aTower.w * (2.4 + 5. * facing), aTower.w * (2.4 + 5. * facing), ${BRUSH.soft}., 1., 1.); look(strong * (.45 + .45 * facing), 0., 1., 0.); return; }
  float k = float((n - 1) % ${ARM}) / ${float(ARM)}, other = n > ${ARM} ? -1. : 1.; vec4 r = hash4(vec2(float(n), 23.));
  vec3 way = normalize(arm * other + vec3(arm.z, 0., -arm.x) * (r.x - .5) * .10 + vec3(0., (r.y - .5) * .07, 0.));
  float start = 1. + ${float(LONG)} * .55 * k * k, len = mix(16., ${float(LONG)} * .6, k), middle = start + len * .5;
  vC = mix(vec3(1., .90, .74), vec3(.80, .64, .72), k) * .8; vC2 = vC * vec3(.92, .86, .98); widest = 110.;     /* gold alone would turn brown on a blue night */
  dab(aTower.xyz + way * middle, way, len, .5 + middle * .10, (r.w < .5 ? ${BRUSH.soft}. : ${BRUSH.long}.) + floor(r.z * 4.), r.w < .3 ? 1. : -1., 0.);
  look(strong * mix(.26, .07, k) * (1. + .8 * uSnow), 0., .6, 1.);
}`;

export function makeBeams(kit) {
  const { U } = kit, group = new T.Group(), cones = makeDabs(kit, { name: 'headlight cones', count: PULLS * 2, order: 16, vertex: HEADLIGHTS });
  const towers = makeNear(kit, { name: 'lighthouse', numbers: ['aTower', 'aShine'], strokes: ARM * 2 + 1, most: 3, reach: [300, 400, 500, 500], order: 11, vertex: LIGHTHOUSE });
  let count = 0;
  group.add(cones, towers.mesh);
  return {
    group, late: true,
    dress({ lamps }) { for (const { p, c, halo } of lamps) if (halo > TOWER) towers.add(p, [[0, 0, 0, halo], [...c, count++ * .37]]); },
    quality(level) { cones.geometry.instanceCount = level ? PULLS * 2 : PULLS; towers.quality(level); },
    update({ camera }) {
      const dark = U.uDark.value > .01;
      cones.visible = dark && U.uBeams.value > .01;
      towers.update(camera, dark);
    },
  };
}
