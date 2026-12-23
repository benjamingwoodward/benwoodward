// How one stroke of paint is drawn: a flat dab in space that lies on the thing it paints, takes its light once, and has a relief of thick paint.
import * as T from 'three';
import { ATLAS, DAB } from './brushes.js';
import { LEAST } from './painter.js';

export const QUAD = new T.PlaneGeometry(1, 1);

/** Puts one corner of a stroke on the screen. For vertex shaders. Shared by everything that is painted. */
export const PLACE = /* glsl */`
varying vec2 vUv;
${ATLAS}
/* A stroke is a flat dab at P that runs along D. It leans toward the viewer where the surface turns away, so outlines break up,
   but it sorts as if it lay on the surface (lift: meters above it). k: the corner. S: comes back as the direction across the stroke. */
void place(vec3 P, vec3 N, vec3 D, float len, float wid, vec2 k, float lift, float lean, out vec3 S) {
  vec3 E = cameraPosition - P; float dist = length(E); vec3 V = E / dist; float facing = dot(N, V);
  vec3 Q = mix(N * sign(facing + 1e-4), V, lean + (1. - lean) * pow(1. - abs(facing), 2.5));
  S = cross(Q, D); S /= max(length(S), 1e-4);
  vec3 A = P + D * len * k.x + S * wid * k.y, r = A - cameraPosition; float far = length(r); r /= far;
  /* where the ray through this corner would meet the surface */
  float c = dot(r, N), t = dot(P + N * lift - cameraPosition, N) / (abs(c) < 1e-3 ? 1e-3 : c), R = .5 * len + wid;
  t = t < 0. ? far + R : clamp(t, far - R, far + R);
  vec4 q = projectionMatrix * viewMatrix * vec4(A, 1.), z = projectionMatrix * viewMatrix * vec4(cameraPosition + r * (t - .012 - lift * .5), 1.);
  q.z = z.z / z.w * q.w; gl_Position = q;
}
#ifndef LANDING
/* A stroke flies in from above, turning, and settles where it belongs. away: 1 far, 0 landed. r: random numbers of the stroke. */
vec3 landing(vec4 r, float away) { return vec3(sin(r.w * 40.) * 1.5, 2. + 3. * r.w, cos(r.w * 40.) * 1.5) * away; }
vec3 tumble(vec4 r, float away) { return vec3(sin(r.x * 30. + away * 6.), cos(r.y * 30. + away * 5.), sin(r.z * 21.)) * away * 1.5; }
#endif
`;

const STROKE = /* glsl */`
attribute vec4 aAt, aShape, aN, aD, aTint, aSky, aLamp;
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vec3 P = (modelMatrix * vec4(aAt.xyz, 1.)).xyz, N = normalize(mat3(modelMatrix) * aN.xyz), D = normalize(mat3(modelMatrix) * aD.xyz), E = cameraPosition - P; float dist = length(E);
  float grow = smoothstep(1., 1.3, aAt.w * uPx / dist); if (grow <= 0. || dot(N, E) < -.12 * dist) return;       // too small to see from here, or on the far side
  vec4 r = hash4(aAt.xyz * 7.31 + 3.); float len = 4. * aShape.x * aShape.x, wid = 4. * aShape.y * aShape.y, wide = wid * uPx / dist, big = grow * max(1., LEAST / wide);
  float much = smoothstep(90., 150., wide); if (much >= 1.) return;                                             // right in front of the camera a stroke would cover everything
  wid *= big * (1. - much); len *= mix(big, 1., .25) * (1. - .5 * much);
  float here = arrived(P, r.x); if (here <= 0.) return;
  float away = (1. - here) * (1. - here); vec3 fly = landing(r, away); D = normalize(D + tumble(r, away));
  if (aD.w > 0.) P += aD.w * vec3(sin(uTime * 1.1 + P.x * .6 + P.z * .4), .25 * sin(uTime * 1.7 + P.x), cos(uTime * .9 + P.z * .5)) * .10;     // leaves and twigs move a little

  Stroke k = Stroke(P, N, D, vec3(0.), len, wid, aShape.w * .16, floor(aShape.z * 255. + .5), floor(aTint.a * 255. + .5), aSky.a, aLamp.a, aD.w, aTint.rgb, aSky.rgb, aLamp.rgb, r);
  float flip = r.z < .5 ? 1. : -1.;
  place(P + fly, N, D, len / .90, wid / .74, position.xy, k.lift, .12, k.S);
  shade(k, away);
  vUv = brush(position.xy, k.brush, flip); vRelief *= vec4(1., flip, 1., flip);
}`;

export const strokeMaterial = ({ U, GLSL }) => new T.ShaderMaterial({
  uniforms: U, vertexShader: `#define LEAST ${LEAST.toFixed(2)}\n${GLSL.LIT}${GLSL.SHADE}${PLACE}${STROKE}`, fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true,
});
