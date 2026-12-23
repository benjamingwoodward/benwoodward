// Autumn leaves and blossom petals. Each comes down on the wind, turning and swaying, lies on the ground for a while, and is gone.
// Where and when it falls follows from its number alone, so nobody has to keep track of them.
import { BRUSH } from '../materials.js';
import { float, makeStrokes } from './dabs.js';

const COUNTS = [120, 200, 520, 700], BOX = 46;         // how many by quality, and the size of the area around the car where they fall, in meters

const VERTEX = /* glsl */`
const vec3 LEAF[5] = vec3[5](vec3(.89, .63, .18), vec3(.85, .44, .18), vec3(.72, .25, .18), vec3(.94, .76, .31), vec3(.56, .29, .22));
const vec3 PETAL[3] = vec3[3](vec3(1., .89, .92), vec3(.97, .76, .82), vec3(1., .965, .95));
void main() {
  gl_Position = vec4(2., 2., 2., 1.); float id = float(gl_InstanceID), many = max(uLeaves, uPetals) * mix(1., .35, uCalm); bool petal = uPetals > uLeaves; vec4 r = hash4(vec2(id, 41.));
  float size = smoothstep(0., .08, many - r.w); if (size <= 0.) return;

  float life = mix(9., 15., r.x), turn = uTime / life + r.y, age = fract(turn) * life; vec4 q = hash4(vec3(id, mod(floor(turn), 499.), 3.)), s = hash4(vec3(id, mod(floor(turn), 499.), 8.));
  vec2 center = cameraPosition.xz + uAhead.xz * ${float(BOX * .34)}, g = q.xy * ${float(BOX)}, e = mod(g - center + ${float(BOX / 2)}, ${float(BOX)}) - ${float(BOX / 2)}; g = center + e; e = abs(e) / ${float(BOX / 2)};
  size *= smoothstep(1., .8, max(e.x, e.y)) * smoothstep(0., .6, age) * smoothstep(life, life - 1.2, age);
  if (size <= 0. || dot(vec3(g.x, cameraPosition.y, g.y) - cameraPosition, uAhead) < -3.) return;

  /* left: seconds until it lands */
  float fall = petal ? .75 : 1.2, left = max((5. + 5. * q.z) / fall - age, 0.), air = smoothstep(0., .7, left), rate = 1.4 + 1.6 * q.w, sway = left * rate + s.x * 6.28; vec3 P = vec3(g.x, max(landAt(g), 0.), g.y);
  P += vec3(0., fall * left, 0.) - uLean * left * .8 + vec3(sin(sway), 0., cos(sway * .8 + s.y * 6.)) * .38 * air;
  vec3 lie = normalize(vec3((s.y - .5) * .5, 1., (s.z - .5) * .5)), tumble = normalize(vec3(sin(sway * 1.3 + s.z * 6.), .5 + .6 * cos(sway), cos(sway * 1.1 + s.w * 6.)));
  vec3 N = normalize(mix(lie, tumble, air)), D = normalize(cross(N, vec3(sin(s.w * 6.28 + sway * .5 * air), .13, cos(s.w * 6.28 + sway * .5 * air))));
  /* never finer than a dab of paint, and never longer than 3 percent of the picture's height: right in front of the camera a leaf would be a block */
  float dist = length(P - cameraPosition), longer = petal ? 1.35 : 1.6, wid = clamp((petal ? .075 : .14) * (.7 + .8 * s.w * s.w), 4. * dist / uPx, 30. / longer * dist / uPx);
  wid *= size * smoothstep(1.2, 3., dist); float len = wid * longer;
  if (air > .5 && dot(N, uSun) < 0.) N = -N;
  float through = air * lum(uSunC) * (.12 + .26 * pow(max(dot(P - cameraPosition, uSun) / dist, 0.), 3.));                             /* the sun shines through it */

  vec3 color = petal ? PETAL[int(s.x * 2.99)] : LEAF[int(s.x * 4.99)];
  Stroke k = Stroke(P, N, D, vec3(0.), len, wid, .05, ${BRUSH.dab}. + floor(s.y * 4.), 9., .12, through, 0., color, vec3(1.), lampsAt(P), s); float flip = s.z < .5 ? 1. : -1.;
  place(P, N, D, len / .90, wid / .74, position.xy, k.lift, .15, k.S); if (leads()) shade(k, 0.); vUv = brush(position.xy, k.brush, flip); vRelief *= vec4(1., flip, 1., flip);
}`;

export function makeLeaves(kit) {
  const mesh = makeStrokes(kit, { name: 'leaves and petals', count: COUNTS[3], vertex: VERTEX }), { U } = kit;
  return {
    group: mesh,
    quality(level) { mesh.geometry.instanceCount = COUNTS[level]; },
    update() { mesh.visible = Math.max(U.uLeaves.value, U.uPetals.value) > .02; },
  };
}
