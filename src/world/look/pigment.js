// How this painting is mixed: from the light that arrives on a surface to a color on the palette.
// A painter does not add up light. They decide whether a spot belongs to the warm family or to the cool one, and mix for that.
import * as T from 'three';

const EXPOSURE = 1.5;

/** A color as it should look in the finished picture, turned back into light: the opposite of `tone` below. */
export function pigment(hex) {
  const { r, g, b } = new T.Color(hex);
  return [r, g, b].map(v => -Math.log(1 - Math.min(v, .97)) / EXPOSURE);
}

/** What the shaders below need besides the light. hours.js fills the first ones. uPx: size on the screen of one meter at one meter distance, for a picture 1000 high. */
export const uniforms = () => ({
  uCool: { value: new T.Vector3() }, uPaper: { value: new T.Vector3() }, uLine: { value: new T.Vector3() }, uPools: { value: new T.Vector3() }, uSky: { value: Array.from({ length: 7 }, () => new T.Vector3()) },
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

/* The car takes the light of the ground it stands on, and keeps the sky from the ground under it. q: the point seen from the car. */
void nearCar(vec3 q, vec3 N, inout vec3 sky, inout vec3 lamp) {
  if (abs(q.x) < 1.05 && abs(q.z) < 2.3 && q.y > .12 && q.y < 2.2) { sky *= uCarSky; lamp = max(lamp, uCarLamp * (.8 + .2 * N.y)); }
  else if (abs(q.y) < .6) { vec2 e = max(abs(q.xz) - vec2(.62, 1.75), 0.); sky *= 1. - .6 * exp(-dot(e, e) * 5.) * smoothstep(.6, .1, abs(q.y)); }
}
/* What a painter mixes for a surface of color a. Every point belongs either to the light family (warm) or to the shadow family (cool), with little in between.
   sky, lamp: the baked light. sun: what comes back from sunAt. */
vec3 mixed(vec3 a, vec3 P, vec3 N, vec3 sky, vec3 lamp, float sun, float glow) {
  vec3 q = (uCarM * vec4(P, 1.)).xyz; nearCar(q, N, sky, lamp);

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
/* Gloss paint of color a, as on a car. Planes that look up carry the sky in long pulls, everything else stays deep and quiet. r: a random number of the stroke. */
vec3 lacquer(vec3 a, vec3 P, vec3 N, vec3 sky, vec3 lamp, float sun, float r) {
  nearCar((uCarM * vec4(P, 1.)).xyz, N, sky, lamp);
  vec3 V = normalize(cameraPosition - P), R = reflect(-V, N), above = skyColor(vec3(R.x, abs(R.y) + .10, R.z)); float up = smoothstep(.35, .95, N.y), edge = pow(1. - max(dot(N, V), 0.), 4.);
  vec3 c = a * (uSunC * max(dot(N, uSun), 0.) * sun + skylight(N) * sky * sky) * .8 + uCool * .012;
  c += above * sky * (up * mix(.10, .62, r * r) + .22 * edge * smoothstep(-.3, .3, N.y)) + uSunC * sun * pow(max(dot(R, uSun), 0.), 50.) * 1.6;
  return c + lamp * lamp * uLamp * (.25 + .9 * edge) * smoothstep(-.6, .3, N.y);
}
/* Dark window glass: deeper than the paint around it, with one soft slanting reflection. */
vec3 darkGlass(vec3 P, vec3 N, vec3 sky, vec3 lamp) {
  vec3 V = normalize(cameraPosition - P), R = reflect(-V, N), q = (uCarM * vec4(P, 1.)).xyz; nearCar(q, N, sky, lamp); float slant = q.y * .8 + q.x * .45 + q.z * .3, band = smoothstep(.13, .03, abs(fract(slant * .8 + .15) - .5));
  return uCool * .006 + skyColor(vec3(R.x, abs(R.y) + .06, R.z)) * sky * (.035 + .13 * band + .5 * pow(1. - abs(dot(N, V)), 4.)) + lamp * lamp * uLamp * .12;
}
/* How far out at sea a point is, in meters (negative on land). */
float offshore(vec2 xz) { return (.75 - texture2D(uShore, vec2(xz.x, -xz.y) / 160. + .5).r) * 48. + length(max(abs(xz) - 79., 0.)); }
`;

/** How one stroke takes its light. For vertex shaders, after MIX. Everything that is made of strokes goes through shade(). */
export const SHADE = /* glsl */`
varying vec3 vC, vC2, vShine; varying vec4 vRelief; varying float vDry;
/* One stroke on the island. S: the direction across it, as place() gave it back. brush, mat: numbers from materials.js. color: sRGB, 0 to 1.
   sky, lamp: baked light as stored in the models. rnd: four random numbers that belong to this stroke. */
struct Stroke { vec3 P, N, D, S; float len, wid, lift, brush, mat, gloss, glow, wind; vec3 color, sky, lamp; vec4 rnd; };

/* Where the light comes from, seen from the stroke: x along it, y across it. Without sun, a soft studio light from the upper left keeps the paint readable.
   Paint is thick in the light and thin in the shadows. */
void relief(vec3 P, vec3 N, vec3 D, vec3 S, float sun, float gloss, vec3 c) {
  vec3 V = normalize(cameraPosition - P), room = normalize(uUpward * .8 - uRight * .55 + V * .5), L = normalize(mix(room, uSun, sun * .8)), H = normalize(L + V), Q = normalize(cross(D, S));
  Q *= sign(dot(Q, V) + 1e-4);
  vRelief = vec4(vec2(dot(L, D), dot(L, S)) * mix(.75, 1.2, smoothstep(.1, .7, lum(c))), dot(H, D), dot(H, S));
  vShine = (c * .7 + .3 * lum(c)) * mix(.35, 1.1, sun) * (.45 + gloss) * smoothstep(.0, .35, dot(N, V) + .3);
}

/* Sets the two pigments of a stroke and its relief. away: 0 where it belongs, 1 still far off. */
void shade(Stroke s, float away) {
  vec3 E = cameraPosition - s.P, V = normalize(E), a = toLinear(s.color); vec4 r = s.rnd;
  float sun = (sunlight(s.P - s.D * s.len * .28, s.N) + sunlight(s.P + s.D * s.len * .28, s.N)) * .5 * pools(s.P.xz);
  vec3 c = mixed(a, s.P, normalize(s.N + (r.yzw - .5) * .30), s.sky, s.lamp, sun, s.glow);
  /* glossy paint: a few strokes carry the reflection, the others stay deep */
  if (s.mat == 11.) c = lacquer(a, s.P, s.N, s.sky, s.lamp, sun, r.w);
  else if (s.gloss > .3) c += around(reflect(-V, normalize(s.N + (r.yzw - .5) * .06)), s.P) * s.sky * (s.gloss - .3) * (.10 + 1.1 * pow(1. - max(dot(s.N, V), 0.), 4.)) * (r.w < .35 ? 2.2 : .6);
  c = s.mat == 10. ? a * s.glow * 4. * (.45 + .55 * uLamp) : tone(fogged(c, s.P));                             // lit windows keep their full strength
  vC = c; vC2 = turnHue(c, (r.x - .5) * .36, 1.08) * (.84 + .34 * r.y); vDry = .30 + .28 * r.w + away * .5;
  relief(s.P, s.N, s.D, s.S, sun * smoothstep(-.05, .2, dot(s.N, uSun)), s.gloss, c);
}
`;
