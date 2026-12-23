// What tires leave on hard ground: dark rubber where they slide, and wet prints after a stream. The strokes of asphalt and cobbles are too large to show
// a narrow track the way snow and sand do (see tracks.js), so these lie on top of them: short pulls of a dry brush that fade like chalk.
import * as T from 'three';
import { BRUSH } from '../materials.js';
import { float, makeStrokes } from './dabs.js';
import { asideOf, slideOf } from './wheels.js';

const COUNTS = [70, 120, 240, 320];                    // how many can lie on the road, by quality
const LASTS = 90, PULL = .62;                          // seconds until a stroke is gone, and how long it gets, in meters
const HARD = { asphalt: 1, cobble: .85, wood: .55 };   // how well rubber stays on it
const SOAKED = 26, THAW = [350, 392];                  // a wet tire is dry again after this many meters, and between these road meters the road itself is wet

const VERTEX = /* glsl */`
attribute vec4 aFrom, aTo; attribute vec3 aHow;          /* aFrom: where it begins, and when. aTo: where it ends, and how wide it is. aHow: how strong, 1 if it is water, and a random number */
void main() {
  gl_Position = vec4(2., 2., 2., 1.); float age = (uTime - aFrom.w) / ${float(LASTS)}, strong = aHow.x * smoothstep(1., .35, age);
  if (age < 0. || strong < .05) return; vec3 P = (aFrom.xyz + aTo.xyz) * .5, D = aTo.xyz - aFrom.xyz; if (dot(P - cameraPosition, uAhead) < -3.) return;
  float len = length(D) + .16, flip = aHow.z < .5 ? 1. : -1.; D = normalize(D);
  vec3 N = normalize(cross(cross(D, vec3(0., 1., 0.)), D)), color = mix(vec3(.17, .15, .21), vec3(.27, .28, .40), aHow.y); vec4 r = hash4(vec3(aHow.z * 97., 3., 7.));
  Stroke k = Stroke(P + vec3(0., .035, 0.), N, D, vec3(0.), len, aTo.w, .03, ${BRUSH.dry}. + floor(r.x * 4.), 0., .1 + .5 * aHow.y, 0., 0., color, vec3(1.), lampsAt(P), r);
  place(k.P, N, D, len / .90, k.wid / .74, position.xy, k.lift, .04, k.S); if (leads()) { shade(k, 0.); vDry = mix(.85, .24, strong); }
  vUv = brush(position.xy, k.brush, flip); vRelief *= vec4(1., flip, 1., flip);
}`;

export function makeSkids(kit) {
  const most = COUNTS[3], from = new Float32Array(most * 4).fill(-999), to = new Float32Array(most * 4), how = new Float32Array(most * 3);
  const attributes = { aFrom: new T.InstancedBufferAttribute(from, 4), aTo: new T.InstancedBufferAttribute(to, 4), aHow: new T.InstancedBufferAttribute(how, 3) }, lists = Object.values(attributes);
  for (const list of lists) list.setUsage(T.DynamicDrawUsage);
  const mesh = makeStrokes(kit, { name: 'skid marks', count: most, attributes, vertex: VERTEX });
  const pulls = [0, 1, 2, 3].map(() => ({ on: false, x: 0, y: 0, z: 0, strong: 0, wide: 0, wet: 0 }));                       // for each wheel the stroke that it is drawing now
  let next = 0, room = most, last = -999, soaked = 0, cuts = -1;

  const put = (pull, { x, ground, z }, time) => {
    const i = next * 4, k = next * 3;
    from[i] = pull.x; from[i + 1] = pull.y; from[i + 2] = pull.z; from[i + 3] = time;
    to[i] = x; to[i + 1] = ground; to[i + 2] = z; to[i + 3] = pull.wide;
    how[k] = pull.strong; how[k + 1] = pull.wet; how[k + 2] = Math.random();
    next = (next + 1) % room;
    last = time;
    for (const list of lists) list.needsUpdate = true;
  };

  return {
    group: mesh, late: true,
    quality(level) { room = COUNTS[level]; next %= room; mesh.geometry.instanceCount = room; },
    update({ time, dt, car, s }) {
      mesh.visible = time - last < LASTS;
      if (!car) return;
      const damp = s > THAW[0] && s < THAW[1] ? .36 : 0, gone = car.cuts !== cuts || car.carried;
      cuts = car.cuts;
      soaked = car.wet > .06 ? 1 : Math.max(soaked - Math.abs(car.speed) * dt / SOAKED, 0);
      car.wheels.forEach((wheel, i) => {
        const pull = pulls[i], hard = HARD[wheel.surface] ?? 0, slide = slideOf(car, i) * hard, wet = hard && Math.max(soaked * .8, damp);
        const strong = gone || wheel.load < .05 || car.wet > .3 ? 0 : Math.max(slide, wet), length = Math.hypot(wheel.x - pull.x, wheel.z - pull.z);
        if (pull.on && length < 3 && (length > PULL || strong < .12 && length > .15)) { put(pull, wheel, time); pull.on = false; }
        if (strong < .12) pull.on = false;
        else if (!pull.on) Object.assign(pull, { on: true, x: wheel.x, y: wheel.ground, z: wheel.z, strong, wide: .25 + .32 * asideOf(car, i) * (slide > wet), wet: +(wet >= slide) });
      });
    },
  };
}
