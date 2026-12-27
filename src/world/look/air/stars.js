// Stars and the moon. A star is one small loaded dab, a large one a little cross of two. They come out one after the other as it gets dark.
import * as T from 'three';
import { DEPTH } from '../beyond.js';
import { BRUSH } from '../materials.js';
import { float, makeDabs } from './dabs.js';

const STARS = [170, 260, 520, 640], CROSSES = .14;     // how many by quality, and the share of them that get a second dab
const DISC = 26, GLOW = 34, RADIUS = 1.6;              // strokes of the moon and of the light around it, and its size in degrees. A painter's moon is a large one

const SKY = /* glsl */`
uniform float uStars; const float DEGREE = .0174533, FAR = 300.;
vec3 upon(vec2 a) { return vec3(cos(a.x) * cos(a.y), sin(a.y), -sin(a.x) * cos(a.y)); }
void far() { gl_Position.z = gl_Position.w * ${DEPTH.stars}; }
`;

const STAR = /* glsl */`
void main() {
  gl_Position = vec4(2., 2., 2., 1.); if (uStars < .02) return;
  /* every seventh instance or so is the second arm of the star before it */
  float id = float(gl_InstanceID), whole = floor(id / ${float(1 + CROSSES)}), arm = step(whole, floor((id - 1.) / ${float(1 + CROSSES)}));
  vec4 r = hash4(vec2(whole, 11.)), q = hash4(vec2(whole, 29.));
  float out_ = smoothstep(0., .12, uStars * 1.02 - r.z), low = 2.5 + 78. * pow(r.y, 1.7), large = pow(q.x, 7.); if (arm > .5) large = max(large, .45); if (out_ <= 0.) return;
  vec3 d = upon(vec2(r.x * 6.2832, low * DEGREE)); if (dot(d, uAhead) < -.3) return;
  float wide = max(mix(3.2, 7.5, large), 2.6 * uPixel) * FAR / uPx * mix(1., .6, arm), shine = mix(.38, .90, max(large, q.y * q.y * .8)) * (.88 + .12 * sin(uTime * (.5 + r.w) + r.x * 40.)) * smoothstep(2., 9., low);
  vC = mix(vec3(.72, .84, 1.), vec3(1., .90, .72), step(.72, q.z)) * shine; vC2 = vC * .8;
  dab(cameraPosition + d * FAR, onScreen(q.w * 1.2 - .6 + arm * 1.5708), wide * mix(1.25, 3., arm), wide, ${BRUSH.drop}. + floor(q.w * 4.), 1., 0.); far();
  look(out_, .7, mix(.9, .35, large), 0.);
}`;

const MOON = /* glsl */`
uniform vec4 uMoon;
void main() {
  gl_Position = vec4(2., 2., 2., 1.); if (uMoon.w < .01) return;
  float id = float(gl_InstanceID); bool glow = id < ${float(GLOW)}; float k = glow ? id : id - ${float(GLOW)}; vec4 r = hash4(vec2(id, 5.));
  const float R = ${float(RADIUS)} * DEGREE * FAR; vec3 M = cameraPosition + uMoon.xyz * FAR;
  /* around it soft light, more of it close by */
  if (glow) {
    vec3 P = M + onScreen(k * 2.39996) * R * (.6 + 2.9 * k / ${float(GLOW)});
    vC = vC2 = mix(vec3(.62, .68, .80), vec3(.20, .30, .66), k / ${float(GLOW)}); widest = 1e3; dab(P, uRight, R * 3.4, R * 3.4, ${BRUSH.soft}., 1., 0.); far();
    look(uMoon.w * .085, .1, 1., 0.); return;
  }
  /* the disc: a rim of short strokes that run around it, and slanting ones that fill it */
  bool rim = k < 14.; float a = k / 14. * 6.2832 + r.x * .2, row = k - 14., y = (mod(row, 6.) - 2.5) * .27, x = (floor(row / 6.) - .5) * .62 + (r.x - .5) * .2;
  vec3 X = onScreen(.62), Y = onScreen(.62 + 1.5708), P = M + (rim ? onScreen(a) * .80 : X * x + Y * y) * R;
  /* the seas: cooler dabs left of the middle */
  float sea = smoothstep(.42, .70, noise(vec2(dot(P - M, uRight), dot(P - M, uUpward)) / R * 1.7 + vec2(4.1, 8.3)));
  vC = mix(vec3(.90, .85, .70), vec3(.50, .56, .70), sea * .7) * (.92 + .1 * r.z); vC2 = vC * vec3(.88, .92, 1.03);
  dab(P, rim ? onScreen(a + 1.5708) : X, (rim ? .72 : .95) * R, (rim ? .44 : .40) * R, ${BRUSH.loaded}. + floor(r.z * 4.), 1., 0.); far(); look(uMoon.w, 1., 0., 0.);
}`;

export function makeStars(kit) {
  const { U } = kit, group = new T.Group();
  U.uMoon = { value: new T.Vector4() };                // direction, and how much of it is there
  const stars = makeDabs(kit, { name: 'stars', count: STARS[3], layer: 0, order: -8, vertex: SKY + STAR }), moon = makeDabs(kit, { name: 'moon', count: DISC + GLOW, layer: 0, order: -6, vertex: SKY + MOON });
  group.add(stars, moon);
  return {
    group, far: true, late: true,
    quality(level) { stars.geometry.instanceCount = STARS[level]; },
    update() {
      // The moon stands where the light comes from, only lower, so that it can be seen from the car. When the light has to jump, it is dark for a moment, and so is the moon.
      const { x, y, z } = U.uSun.value, level = Math.hypot(x, z) || 1, up = Math.asin(Math.min(y, 1)) * .30, there = Math.min(Math.max((U.uStars.value - .2) * 6, 0), 1) * Math.min(U.uSunC.value.length() * 6, 1);
      U.uMoon.value.set(x / level * Math.cos(up), Math.sin(up), z / level * Math.cos(up), there);
      stars.visible = U.uStars.value > .02;
      moon.visible = there > .01;
    },
  };
}
