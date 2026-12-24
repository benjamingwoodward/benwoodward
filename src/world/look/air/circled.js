// Somebody has circled this with a piece of chalk, because it answers a finger: a line that is drawn around it by hand, stays for a moment and is wiped away.
// There is only one at a time. Who prefers less motion sees it come and go, but not being drawn. See ../../toys/hints.js.
import * as T from 'three';
import { BRUSH } from '../materials.js';
import { float, makeDabs } from './dabs.js';

const LASTS = 2.4;                                     // seconds
const PIECES = 56;                                     // of the line
const LEAST = 40, THICK = 6.5;                         // how large the circle is at least, from its middle, and how thick its line, in thousandths of the picture's height
const TURNS = 1.13;                                    // it goes around a little more than once, as a hand does
const DRAWN = .32, FADES = .72;                        // of that time: then all of the line is there, and from here on it is wiped away

/** The first half of the strokes is the blue of the paper around the line, so that it is seen on snow too. The second half is the chalk. */
const VERTEX = /* glsl */`
uniform vec4 uCircle; uniform vec3 uCircleR;             /* where, and when it began. How large the thing is, in meters, a number of its own, and how much of the line is drawn at most */
/* The hand is not quite round, and ends a little further out than it began. t: 0 to 1 along the line. */
vec3 hand(float t, float R) {
  float a = 2.2 + uCircleR.y * 7. - t * ${float(+(TURNS * Math.PI * 2).toFixed(4))}, r = R * (1. + .10 * t + .035 * sin(a * 2. + 1.) + .02 * sin(a * 3. + uCircleR.y));
  return (uRight * cos(a) * 1.07 + uUpward * sin(a) * .95) * r;
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.); float age = (uTime - uCircle.w) / ${float(LASTS)}, n = float(gl_InstanceID % ${PIECES}), t = n / ${float(PIECES)}; if (age < 0. || age >= 1.) return;
  bool chalk = gl_InstanceID >= ${PIECES}; float drawn = mix(min(smoothstep(0., ${DRAWN}, age), uCircleR.z) * 1.02, 1.02, uCalm); if (t > drawn) return;
  float dist = length(uCircle.xyz - cameraPosition), one = dist / uPx, R = max(uCircleR.x * 1.2, ${float(LEAST)} * one);
  vec3 a = hand(t, R), b = hand(t + 1. / ${float(PIECES)}, R); float presses = 1. + .28 * sin(t * 21. + uCircleR.y) * sin(t * 8.);
  vC = chalk ? vec3(1.7, 1.75, 1.8) : vec3(.03, .06, .22); vC2 = vC;
  dab(uCircle.xyz + (a + b) * .5, normalize(b - a), length(b - a) * 1.9, ${float(THICK)} * (chalk ? presses : 2.6) * one, float(${BRUSH.soft}) + mod(n, 4.), 1., uCircleR.x);
  look((chalk ? .95 : .34) * smoothstep(1., ${FADES}, age) * mix(1., smoothstep(0., .12, age), uCalm), 1., chalk ? .35 : 1., 0.);
}`;

export function makeCircled(kit) {
  const { U } = kit;
  U.uCircle = { value: new T.Vector4(0, 0, 0, -99) };
  U.uCircleR = { value: new T.Vector3(1, 0, 1) };
  const mesh = makeDabs(kit, { name: 'circled', count: PIECES * 2, order: 18, vertex: VERTEX });
  let now = 0;
  mesh.visible = mesh.material.depthTest = false;      // it is drawn on the picture, not in the world: nothing stands in front of it
  return {
    group: mesh, late: true,
    /** Draws a circle around this point. r: how large the thing is, in meters. Returns for how many seconds something moves. */
    draw({ x, y, z }, r = 1) {
      U.uCircle.value.set(x, y, z, now);
      U.uCircleR.value.set(r, now, 1);
      return LASTS;
    },
    /** The thing has moved. */
    follow({ x, y, z }, r) {
      U.uCircle.value.set(x, y, z, U.uCircle.value.w);
      U.uCircleR.value.x = r;
    },
    /** Nobody needs it any more. What has not been drawn yet stays away. */
    wipe() {
      const age = (now - U.uCircle.value.w) / LASTS;
      if (age >= FADES) return;
      U.uCircle.value.w = now - LASTS * FADES;
      U.uCircleR.value.z = T.MathUtils.smoothstep(age, 0, DRAWN);
    },
    update({ time }) {
      now = time;
      mesh.visible = time - U.uCircle.value.w < LASTS;
    },
  };
}
