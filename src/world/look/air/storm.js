import { location } from '../../route.js';
// The shower over the running track. Darken the strokes already painted in
// the sky. The water and the runner receive the same cold light, and the
// white pencil marks and warm lamps are still legible through the rain.
import * as T from 'three';
import { DEPTH } from '../beyond.js';
import { BRUSH } from '../materials.js';
import { float, makeDabs } from './dabs.js';

const [trackX, , trackZ] = location(571, [66, 13, 16]);
const FAR = [950, 1800, 3100, 4500],
  NEAR = [600, 1150, 1750, 2600],
  SPLASH = [90, 180, 300, 420];

// x, y and z are cloud cover, the strength of the rain and light in the cloud.
// uStrike is the bearing of the lightning, and which fork to draw.
const WEATHER = /* glsl */ `
uniform vec3 uStorm; uniform vec4 uStrike;
`;

// The wash under the sky and each stroke over it pick up the same pigments.
// Preserve the differences in tone between adjacent strokes as the clouds pass.
export const OVERCAST =
  WEATHER +
  /* glsl */ `
vec3 overcast(vec3 paint, vec3 d) {
  if (uStorm.x <= .001) return paint;
  float high = max(0., d.y);
  vec2 drift = vec2(.09, -.04) * uTime;
  vec2 p = 3.5 * d.xz / (.31 + high) - drift;
  float fold = .62 * noise(p) + .26 * noise(p * 2.7 + drift * .23) + .12 * noise(p * 8.4);
  vec3 base = mix(vec3(.21, .26, .37), vec3(.014, .024, .069), smoothstep(.005, .47, high + .35 * (fold - .38)));
  base *= .53 + .63 * fold + .58 * min(lum(paint), .8);
  float sheet = 1. - smoothstep(.0, .78, length(d - uStrike.xyz - vec3(0., .23, 0.)));
  base += vec3(.31, .44, .71) * uStorm.z * sheet * (.28 + .54 * fold);
  return mix(paint, base, uStorm.x);
}
`;

// Drops in two depths. Each one stays in the world while the camera moves.
// Short brush marks kick back off the gravel and the nearby road.
const RAIN =
  WEATHER +
  /* glsl */ `
uniform vec2 uRainCounts;
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  float id = float(gl_InstanceID);
  vec4 r = hash4(vec2(id, 59.)), q = hash4(vec2(id, 92.));
  float much = smoothstep(0., .16, uStorm.y * 1.16 - q.w);
  if (much <= .001) return;
  bool close = id >= uRainCounts.x, splash = id >= uRainCounts.y;
  vec3 P, D; float len, wid, brush;
  if (splash) {
    float tick = uTime * (1.3 + r.y) + r.w;
    float age = fract(tick) * 3.8;
    if (age >= 1.) return;
    vec4 m = hash4(vec3(id, floor(tick), 4.));
    vec2 point = vec2(${float(trackX)}, ${float(trackZ)}) + (m.xy - .5) * 45.;
    vec2 side = vec2(cos(m.w * 6.28), sin(m.w * 6.28));
    float height = landAt(point) + .12 + (.36 + .58 * q.x) * age * (1. - age);
    point += side * .24 * age;
    P = vec3(point.x, height, point.y);
    D = normalize(vec3(side.x, (1. - age * 2.) * 2.4, side.y));
    wid = .055; len = .16; brush = ${float(BRUSH.dab)};
    much *= .86 * (1. - age * age);
  } else {
    vec3 box = close ? vec3(27., 22., 27.) : vec3(74., 44., 74.);
    vec3 center = cameraPosition - cross(uRight, uUpward) * box.z * .29;
    vec3 velocity = vec3(3.15 + .76 * r.y, -16. - 6. * r.w, -1.35);
    vec3 offset = r.xyz * box + velocity * uTime + uDrift * 1.35;
    vec3 cell = mod(offset - center + box * .5, box) - box * .5;
    P = center + cell;
    vec3 edge = abs(cell / box);
    much *= 1. - smoothstep(.36, .5, max(edge.x, max(edge.y, edge.z)));
    vec3 travel = velocity + uWind * 1.35 - uRush;
    D = -normalize(travel);
    wid = mix(.018, .043, q.x);
    len = mix(.32, .87, q.y) + .008 * length(uRush);
    brush = ${float(BRUSH.long)};
    much *= close ? .61 : .42;
  }
  vec3 e = P - cameraPosition;
  float dist = length(e);
  if (dot(e, uAhead) < 0. || dist < 1.8) return;
  much *= close ? smoothstep(1.85, 5.4, dist) : smoothstep(8., 16., dist);
  much *= smoothstep(.0, .48, arrived(P, q.y));
  if (much < .01) return;
  wid = max(wid, 1.95 * uPixel * dist / uPx);
  vec3 c = caught(P);
  c = mix(c, lum(c) * vec3(.70, .90, 1.23), .46) * 1.26 + vec3(.11, .14, .20);
  vC = tone(fogged(c, P)); vC2 = vC * vec3(.83, .91, 1.);
  dab(P, D, len, wid, brush + floor(q.z * 4.), 1., .035);
  look(much, .77, splash ? .28 : .06, splash ? 0. : .78);
}
`;

// One irregular line and a branch leaving it, each in two passes. A wide,
// faint stroke behind the white one throws a little light into the clouds.
const BOLT =
  WEATHER +
  /* glsl */ `
vec3 onBolt(float i, bool fork) {
  float seed = uStrike.w, h = i * .0105;
  float a = .18 * h + .018 * sin(28. * h + seed) + .014 * (hash4(vec2(i, seed)).x - .5);
  if (fork) a -= .54 * (.22 - h);
  vec3 dir = uStrike.xyz + vec3(uStrike.z * a, h, -uStrike.x * a);
  return cameraPosition + dir * 260.;
}
void main() {
  int n = gl_InstanceID % 62;
  bool light = gl_InstanceID < 62, fork = n >= 41;
  float i = float(fork ? n - 41 : n);
  vec3 a = onBolt(i, fork), b = onBolt(i + 1., fork);
  float wid = max(.69, 360. * uPixel / uPx) * (fork ? .6 : 1.);
  float much = uStorm.z * (1. - smoothstep(29., 41., i)) * (fork ? .61 : 1.);
  vC = vec3(.75, .89, 1.13); vC2 = vec3(.34, .58, .97);
  dab((a+b)*.5, normalize(b-a), length(b-a)*1.48, wid*(light ? 8. : 1.), ${float(BRUSH.loaded)} + mod(i, 4.), 1., 0.);
  gl_Position.z = gl_Position.w * ${DEPTH.lights};
  look(much * (light ? .17 : .93), .1, light ? 1. : .0, .0);
}
`;

const smooth = T.MathUtils.smoothstep,
  up = new T.Vector3(0, 1, 0);
const tint = (hex) => new T.Vector3().fromArray(new T.Color(hex).toArray());
const slate = [
  ['uSky', 0x78869d],
  ['uHaze', 0x637489],
  ['uZenith', 0x203352],
  ['uHorizon', 0x7e8eaa],
  ['uSunC', 0x536993],
  ['uUp', 0x61769a],
  ['uLow', 0x555f82],
  ['uGround', 0x384563],
].map(([key, color]) => [key, tint(color)]);
const silver = tint(0xb2ccfa);

export function makeStorm(kit) {
  const { U } = kit,
    group = new T.Group(),
    direction = new T.Vector3();
  const storm = new T.Vector3(),
    strike = new T.Vector4();
  U.uStorm = { value: storm };
  U.uStrike = { value: strike };
  U.uRainCounts = { value: new T.Vector2() };
  const rain = makeDabs(kit, { name: 'mountain rain', count: 0, order: 21, vertex: RAIN });
  const bolt = makeDabs(kit, { name: 'lightning', count: 124, order: -5, vertex: BOLT });
  group.add(rain, bolt);
  let forecast;
  function quality(level) {
    U.uRainCounts.value.set(FAR[level], FAR[level] + NEAR[level]);
    rain.geometry.instanceCount = FAR[level] + NEAR[level] + SPLASH[level];
  }
  quality(kit.quality);
  return {
    group,
    late: true,
    quality,
    weather(read) {
      forecast = read;
    },
    // The light of the road is mixed anew every frame. When the last drop
    // falls the original dawn is already there underneath it.
    shade({ camera, s, calm }) {
      const sky = forecast?.(s);
      if (!sky || sky.cloud <= 0.001 || U.uAir.value >= 1) {
        group.visible = false;
        storm.set(0, 0, 0);
        return;
      }
      const { age, second } = sky,
        cover = sky.cloud * (1 - U.uAir.value);
      const flash = calm ? 0 : cover * smooth(age, 0.0, 0.16) * (1 - smooth(age, 0.16, 1.08));
      const fork = second ? 14 : 5;
      if (flash > 0 && (storm.z === 0 || strike.w !== fork)) {
        camera.getWorldDirection(direction);
        direction.y = 0;
        // Position the bolt inside a narrow phone frame too. Once it
        // has struck it stays at the same place on the skyline.
        const width = Math.min(1, camera.aspect);
        direction.normalize().applyAxisAngle(up, (second ? -0.27 : 0.29) * width);
        strike.set(direction.x, 0, direction.z, fork);
      }
      storm.set(cover, sky.rain * (1 - U.uAir.value), flash);
      for (const [name, color] of slate) {
        if (name === 'uSky') for (const c of U.uSky.value) c.lerp(color, cover);
        else U[name].value.lerp(color, cover);
      }
      U.uSunC.value.addScaledVector(silver, flash * 0.83);
      U.uUp.value.addScaledVector(silver, flash * 0.34);
      U.uLow.value.addScaledVector(silver, flash * 0.12);
      U.uFog.value += cover * (0.013 - U.uFog.value);
      U.uWet.value += cover * (1 - U.uWet.value);
      U.uMist.value += cover * (0.43 - U.uMist.value);
      U.uLamp.value += cover * (1.26 - U.uLamp.value);
      U.uBeams.value += cover * (0.89 - U.uBeams.value);
      U.uStars.value *= 1 - cover;
      U.uAurora.value *= 1 - cover;
      U.uSnow.value *= 1 - cover;
      group.visible = !calm;
      bolt.visible = flash > 0.005;
      rain.visible = storm.y > 0.004;
    },
  };
}
