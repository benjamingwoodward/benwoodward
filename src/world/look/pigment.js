// How this painting is mixed: from the light that arrives on a surface to a color on the palette.
// A painter does not add up light. They decide whether a spot belongs to the warm family or to the cool one, and mix for that.
import * as T from 'three';

const EXPOSURE = 1.5;

/** A color as it should look in the finished picture, turned back into light: the opposite of `tone` below. */
export function pigment(hex) {
  const { r, g, b } = new T.Color(hex);
  return [r, g, b].map(v => -Math.log(1 - Math.min(v, .97)) / EXPOSURE);
}

/** What the shaders below need besides the light. uPx: size on the screen of one meter at one meter distance, for a picture 1000 high. */
export const uniforms = () => ({
  uPx: { value: 1000 }, uRight: { value: new T.Vector3(1, 0, 0) }, uUpward: { value: new T.Vector3(0, 1, 0) },
});

export const MIX = /* glsl */`
uniform vec3 uCool, uPools, uRight, uUpward; uniform float uPx; uniform sampler2D uColor, uShore;

vec4 hash4(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
vec4 hash4(vec3 p) { vec4 q = fract(vec4(p.xyzx) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float lum(vec3 c) { return dot(c, vec3(.25, .65, .10)); }
/* Turns a color around the wheel (a, in radians) without changing how light it is. s: more or less color. */
vec3 turnHue(vec3 c, float a, float s) {
  float y = dot(c, vec3(.299, .587, .114)), i = dot(c, vec3(.596, -.274, -.322)) * s, q = dot(c, vec3(.211, -.523, .312)) * s, k = cos(a), l = sin(a);
  vec2 r = vec2(i * k - q * l, i * l + q * k);
  return max(vec3(y + .956 * r.x + .621 * r.y, y - .272 * r.x - .647 * r.y, y - 1.106 * r.x + 1.703 * r.y), 0.);
}
/* From light to pigment. Darks stay open: paint has no pure black. */
vec3 tone(vec3 c) { return 1. - exp(-${EXPOSURE.toFixed(1)} * c - vec3(.010, .009, .020)); }

/* Clouds let the sun through in some places and keep others in the shade. This is how a painter puts the light where it is needed.
   uPools: two numbers move the pattern, the third says how deep the shadows of the clouds are. */
float pools(vec2 xz) {
  vec2 p = xz * .026 + uPools.xy + uTime * .0012;
  return mix(1., smoothstep(.36, .56, noise(p) * .68 + noise(p * 2.7 + 5.) * .32), uPools.z);
}
float sunAt(vec3 P, vec3 N) { return sunlight(P, N) * pools(P.xz); }

/* What a painter mixes for a surface of color a. Every point belongs either to the light family (warm) or to the shadow family (cool), with little in between.
   sky, lamp: the baked light. sun: what comes back from sunAt. The car takes the light of the ground it stands on, and keeps the sky from the ground under it. */
vec3 mixed(vec3 a, vec3 P, vec3 N, vec3 sky, vec3 lamp, float sun, float glow) {
  vec3 q = (uCarM * vec4(P, 1.)).xyz;
  if (abs(q.x) < 1.05 && abs(q.z) < 2.3 && q.y > .12 && q.y < 2.2) { sky *= uCarSky; lamp = max(lamp, uCarLamp * (.8 + .2 * N.y)); }
  else if (abs(q.y) < .6) { vec2 e = max(abs(q.xz) - vec2(.62, 1.75), 0.); sky *= 1. - .6 * exp(-dot(e, e) * 5.) * smoothstep(.6, .1, abs(q.y)); }

  vec3 warm = uSunC * smoothstep(.015, .56, dot(N, uSun)) * sun + lamp * lamp * 6. * uLamp, cool = skylight(N) * sky * sky;
  if (uBeams > 0.) warm += worldBeams(q, mat3(uCarM) * N) * uBeams;
  vec3 c = a * (warm + cool);
  float w = lum(warm), f = w / (w + lum(cool) + 1e-4), l = lum(c);
  c = mix(c, l * uCool / (lum(uCool) + .22), .20 * (1. - f));            // deep shadows lean toward one common blue
  c = mix(vec3(lum(c)), c, 1.06 + .28 * f * (1. - f));                   // and color is strongest where light turns into shade
  return max(c, 0.) + a * glow * (1. + 5. * uLamp);
}

/* What glossy paint mirrors in direction d: the sky, a dark line of trees and hills, and the ground around P. */
vec3 around(vec3 d, vec3 P) {
  vec3 land = toLinear(textureLod(uColor, vec2(P.x, -P.z) / 160. + .5, 3.).rgb) * (uUp + uSunC * max(uSun.y, 0.)), sky = skyColor(vec3(d.x, max(d.y, 0.), d.z));
  float line = .05 + .07 * noise(normalize(d.xz + 1e-4) * 7.);
  return mix(land * mix(.55, 1., smoothstep(0., -.5, d.y)), mix(land * .25 + uHaze * .12, sky, smoothstep(line, line + .05, d.y)), smoothstep(-.03, .01, d.y));
}
/* How far out at sea a point is, in meters (negative on land). */
float offshore(vec2 xz) { return (.75 - texture2D(uShore, vec2(xz.x, -xz.y) / 160. + .5).r) * 48. + length(max(abs(xz) - 79., 0.)); }
`;
