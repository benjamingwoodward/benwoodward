// How this painting is mixed: from the light that arrives on a surface to a color on the palette.
// A painter does not add up light. They decide whether a spot belongs to the warm family or to the cool one, and mix for that.
import * as T from 'three';
import { location } from '../route.js';
const [cityX, , cityZ] = location(1206, [0, 0, 0]);
import { POWER, powerUniforms } from './power.js';

const EXPOSURE = 1.5, PAPER = [.010, .009, .020];      // PAPER lies under every color that `tone` mixes, so that no black is empty

/** awake() of the shaders below, for whoever counts in JavaScript: 1 where the lamps of the city are on. wake: uWake. */
export const awakeAt = ({ x: line, y: edge, z: asleep, w: north }, { x, y, z }) => (
  !asleep || x > line || z > north || x < cityX - 47.5 || y < 31 || z < cityZ - 81 || y > 41.4 && x < cityX - 26.5 ? 1 : 1 - asleep * Math.min((line - x) / edge, 1));

/** A color as it should look in the finished picture, turned back into light: the opposite of `tone` below. */
export function pigment(hex) {
  const { r, g, b } = new T.Color(hex);
  return [r, g, b].map(v => -Math.log(1 - Math.min(v, .97)) / EXPOSURE);
}

/** The same without the paper, so that not even the darkest night comes out lighter than it is written. */
export const exactly = hex => pigment(hex).map((v, i) => v - PAPER[i] / EXPOSURE);

/**
 * What the shaders below need besides the light. hours.js fills the first ones.
 * uHour: the number of the sky, see skies.js. uShineY: how high the sun or the moon is painted, 0 to 1.
 * uPx: size on the screen of one meter at one meter distance, for a picture 1000 high. uAir: 0 on the road, 1 high above the island.
 * uFlare: see lamps.js. uWake: see awake below. uDawn: see dawn.js. uGold: 1 in the morning at the end, see hours.js.
 */
export const uniforms = () => ({
  uCool: { value: new T.Vector3() }, uPaper: { value: new T.Vector3() }, uLine: { value: new T.Vector3() }, uPools: { value: new T.Vector3() },
  uSky: { value: Array.from({ length: 7 }, () => new T.Vector3()) }, uHour: { value: 0 }, uShineY: { value: 0 },
  uPx: { value: 1000 }, uAir: { value: 0 }, uPath: { value: 1 }, uFlare: { value: new T.Vector4() }, uFlame: { value: new T.Vector4() }, uWake: { value: new T.Vector4(0, 1, 0, 0) }, uDawn: { value: new T.Vector4() }, uGold: { value: 0 }, ...powerUniforms(),
  uRight: { value: new T.Vector3(1, 0, 0) }, uUpward: { value: new T.Vector3(0, 1, 0) },
});

export const MIX = /* glsl */`
uniform vec3 uCool, uPools, uRight, uUpward, uNorth, uNorthD; uniform vec4 uFlare, uFlame, uWake, uDawn; uniform float uPx, uAir, uGold; uniform sampler2D uColor, uShore;
${POWER}
vec4 hash4(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
vec4 hash4(vec3 p) { vec4 q = fract(vec4(p.xyzx) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float lum(vec3 c) { return dot(c, vec3(.25, .65, .10)); }
/* The morning at the end: the edge of the day runs over the sea and the island. uDawn: which way it goes (x, z), how far it has come in meters, and how dense
   the air of the day is (0: no edge anywhere). x: 0 where the night still lies, 1 where the day is. y: how much of the first gold lies there. */
vec2 morning(vec2 xz) {
  if (uDawn.w <= 0.) return vec2(1., 0.);
  float past = uDawn.z - dot(xz, uDawn.xy) + 20. * noise(xz * .06), day = smoothstep(0., 12., past);
  return vec2(day, day * exp(-max(past - 12., 0.) / 60.) * min(uSunC.x, 1.));
}
/* The day dissolves the mist of the dawn. */
float mist(vec2 xz) { return uDawn.w > 0. ? mix(uFog, uDawn.w, morning(xz).x) : uFog; }
/* From high above, the islets far out melt into the blue, so that the island stands alone in its sea. In the morning at the end only those behind it do.
   From here on all haze comes from this function. */
vec3 veiled(vec3 c, vec3 P) {
  vec3 v = fogged(c, P);
  if (uDawn.w > 0.) v = mix(c, v, mist(P.xz) / max(uFog, 1e-6));
  if (uAir > 0.) v = mix(v, uHaze, uAir * .6 * smoothstep(.5, 1.06, length(P.xz) / uIsland) * mix(1., smoothstep(-.25, .375, dot(P, cross(uUpward, uRight)) / uIsland), uGold));
  return v;
}
#define fogged veiled
/* The same for any color: c becomes c * a + rgb. */
vec4 hazeAt(vec3 P) { vec3 none = veiled(vec3(0.), P), full = veiled(vec3(1.), P); return vec4(none, full.r - none.r); }
/* A soft studio light from the upper left. It shows how thick the paint is where the sun does not. */
vec3 studioAt(vec3 P) { return normalize(uUpward * .8 - uRight * .55 + normalize(cameraPosition - P) * .5); }
/* Turns a color around the wheel (a, in radians) without changing how light it is. s: more or less color. */
vec3 turnHue(vec3 c, float a, float s) {
  float y = dot(c, vec3(.299, .587, .114)), i = dot(c, vec3(.596, -.274, -.322)) * s, q = dot(c, vec3(.211, -.523, .312)) * s, k = cos(a), l = sin(a);
  vec2 r = vec2(i * k - q * l, i * l + q * k);
  return max(vec3(y + .956 * r.x + .621 * r.y, y - .272 * r.x - .647 * r.y, y - 1.106 * r.x + 1.703 * r.y), 0.);
}
/* The same without turning it. */
vec3 richer(vec3 c, float s) {
  const vec3 y = vec3(.299, .587, .114), i = vec3(.596, -.274, -.322), q = vec3(.211, -.523, .312);
  return max(vec3(dot(c, y + (.956 * i + .621 * q) * s), dot(c, y - (.272 * i + .647 * q) * s), dot(c, y - (1.106 * i - 1.703 * q) * s)), 0.);
}
/* From light to pigment. Darks stay open: paint has no pure black. */
vec3 tone(vec3 c) { return 1. - exp(-${EXPOSURE.toFixed(1)} * c - vec3(${PAPER.map(v => v.toFixed(3))})); }

/* Clouds let the sun through in some places and keep others in the shade. This is how a painter puts the light where it is needed.
   uPools: two numbers move the pattern, the third says how deep the shadows of the clouds are. */
float pools(vec2 xz) {
  vec2 p = xz * .026 + uPools.xy + uTime * .0012;
  return mix(1., smoothstep(.36, .56, noise(p) * .68 + noise(p * 2.7 + 5.) * .32), uPools.z) * morning(xz).x;
}
/* Does the sun reach P? One look into each map is enough for a stroke, because all of it gets the same light. That is how shadows end in strokes and not in lines.
   Not with textureLod: on Windows, browsers cannot do that with a shadow map in a vertex shader, and nothing would be painted. */
float reached(highp sampler2DShadow map, vec3 q) { return max(abs(q.x - .5), abs(q.y - .5)) > .499 || q.z > 1. ? 1. : texture(map, q); }
float sunOn(vec3 P, vec3 N) {
  vec4 Q = vec4(P + N * .07, 1.); float s = reached(uShadow, (uShadowM * Q).xyz);
  if (uShadowFade < 1.) s = mix(reached(uShadowOld, (uShadowOldM * Q).xyz), s, uShadowFade);
  if (uShadowCarTexel > 0. && s > 0.) s *= reached(uShadowCar, (uShadowCarM * vec4(P + N * .03, 1.)).xyz);
  return s;
}
float sunAt(vec3 P, vec3 N) { float s = sunOn(P, N); return s > 0. ? s * pools(P.xz) : 0.; }

/* The car takes the light of the ground it stands on, and keeps the sky from the ground under it. q: the point seen from the car. */
void nearCar(vec3 q, vec3 N, inout vec3 sky, inout vec3 lamp) {
  if (dot(q, q) > 20.) return;                         // from here on it makes no difference
  if (abs(q.x) < 1.05 && abs(q.z) < 2.3 && q.y > .12 && q.y < 2.2) { sky *= uCarSky; lamp = max(lamp, uCarLamp * (.8 + .2 * N.y)); }
  else if (abs(q.y) < .6) { vec2 e = max(abs(q.xz) - vec2(.62, 1.75), 0.); sky *= 1. - .6 * exp(-dot(e, e) * 5.) * smoothstep(.6, .1, abs(q.y)); }
}
/* Lamps throw pools with an edge, and it stays quiet between them. lamp: as stored in the models. */
vec3 lamplight(vec3 lamp) { vec3 c = lamp * lamp * 6. * uLamp; return c * mix(.6, 1.7, smoothstep(.10, .85, lum(c))); }
/* The city sleeps until the parcel comes, and then its lamps go on from the east to the west, see places/city.js. 1 where they are on.
   uWake: how far west the light has come, in how many meters it goes from bright to dark, how deep the sleep is beyond that (0: nobody sleeps), and which line it does not cross to the south.
   One window high up in the large gable is always lit. */
float awake(vec3 P) {
  if (uWake.z == 0. || P.x > uWake.x || P.z > uWake.w || P.x < ${(cityX-47.5).toFixed(2)} || P.y < 31. || P.z < ${(cityZ-81).toFixed(2)} || P.y > 41.4 && P.x < ${(cityX-26.5).toFixed(2)}) return 1.;
  return 1. - uWake.z * min((uWake.x - P.x) / uWake.y, 1.);
}
/* How much brighter than usual the lamps around P burn at this moment: more than 1, or less where they are not on yet. */
float flare(vec3 P) { return awake(P) * (uFlare.w > 0. ? 1. + uFlare.w * smoothstep(9., 2., distance(P, uFlare.xyz)) : 1.); }
/* A small light that somebody carries (uFlame: where it is, and how strong). Everything else that shines is baked into the models, but this one goes along. It throws no shadows, so it
   stays small: a pool on the snow, a face, a wall. */
vec3 flame(vec3 P, vec3 N) {
  vec3 d = uFlame.xyz - P; float far = length(d), near = smoothstep(uFlamed.w, uFlamed.w * .1333, far);
  return uFlamed.rgb * uFlame.w * near * near * smoothstep(-.45, .75, dot(N, d) / max(far, .01));
}
/* Things that shine by themselves. Strong light would bleach a red lamp to pink, so the richer a color is, the less it is driven. */
vec3 glowing(vec3 a, float glow) {
  vec3 c = a * glow * (1. + 5. * uLamp); float m = max(c.r, max(c.g, c.b)), rich = 1. - min(c.r, min(c.g, c.b)) / max(m, 1e-4);
  return c * mix(1., min(1., 1.7 / max(m, 1e-4)), rich * rich);
}
/* The northern lights are no lamp and throw no shadow (uNorth, uNorthD: see air/aurora.js).
   Snow and roofs that face them turn a little green, and smooth things show one broad soft sheen in direction d. */
vec3 northern(vec3 N) { return uNorth * smoothstep(-.2, .9, dot(N, uNorthD)); }
vec3 northSheen(vec3 d) { return uNorth.g > 0. ? uNorth * pow(max(dot(d, normalize(uNorthD * vec3(1., .5, 1.))), 0.), 6.) * 1.5 : vec3(0.); }
/* What a painter mixes for a surface of color a. Every point belongs either to the light family (warm) or to the shadow family (cool), with little in between.
   sky, lamp: the baked light. sun: what comes back from sunAt. */
vec3 mixed(vec3 a, vec3 P, vec3 N, vec3 sky, vec3 lamp, float sun, float glow) {
  sky = max(sky, .55 + .31 * sky * sky);              // a crack or a crease is deep, never black: below .7 it gets darker much more slowly
  vec3 q = (uCarM * vec4(P, 1.)).xyz; nearCar(q, N, sky, lamp);

  float more = flare(P), soft = .56; vec3 on = power(P, N), warm = uSunC, cool = skylight(N);
  if (glow > 0. && glow < .9) a *= mix(.10, 1., on.y);  // a screen without power is a dark pane, whatever stood on it
  if (uDawn.w > 0.) {                                  // the first light is redder, and it lies on everything that is not turned away
    float gold = morning(P.xz).y; warm *= mix(vec3(1.), vec3(1.2, .66, .28), gold); soft = mix(.56, .26, gold);
  }
  warm *= smoothstep(.015, soft, dot(N, uSun)) * sun;
  /* A low sun throws warm light back off the road onto signs, faces
     and shaded walls. Leave the ground and the night sky alone. */
  float bounce = (1. - smoothstep(.12, .48, uSun.y)) * (1. - abs(N.y));
  warm += uSunC * sky * bounce * vec3(.105, .13, .16);
  if (dot(lamp, lamp) > 0.) warm += lamplight(lamp) * more * on.x;
  warm += vec3(.30, .52, .80) * on.z;
  if (uBeams > 0.) warm += worldBeams(q, mat3(uCarM) * N) * uBeams;
  if (uFlame.w > 0.) warm += flame(P, N);
  if (uNorth.g > 0.) cool += northern(N);
  cool *= sky * sky;
  vec3 c = a * (warm + cool);
  float w = lum(warm), f = w / (w + lum(cool) + 1e-4), l = lum(c);
  c = mix(c, l * uCool / (lum(uCool) + .22), mix(.20, .36, uGold) * (1. - f));            // deep shadows lean toward one common blue
  c = mix(vec3(lum(c)), c, 1.06 + .28 * f * (1. - f));                   // and color is strongest where light turns into shade
  c = max(c, 0.); if (glow != 0.) c += glowing(a, glow * more * (glow > .9 ? on.x : on.y));
  return c;
}

/* How far a surface turns away from the viewer: 0 face-on, 1 at its edge. facing: the dot product. Rounding can make that a little larger than 1,
   and pow() of less than 0 is undefined. */
float turned(float facing) { return clamp(1. - facing, 0., 1.); }
/* What glossy paint mirrors in direction d: the sky, a dark line of trees and hills, and the ground around P. */
vec3 around(vec3 d, vec3 P) {
  vec3 land = toLinear(textureLod(uColor, vec2(P.x, -P.z) / uIsland + .5, 1.).rgb) * (uUp + uSunC * max(uSun.y, 0.)), sky = skyColor(vec3(d.x, max(d.y, 0.), d.z)) + northSheen(d);
  float line = .05 + .07 * noise(normalize(d.xz + 1e-4) * 7.);
  return mix(land * mix(.55, 1., smoothstep(0., -.5, d.y)), mix(land * .25 + uHaze * .12, sky, smoothstep(line, line + .05, d.y)), smoothstep(-.03, .01, d.y));
}
/* What black paint and dark glass show of the light l: how bright it is, up to a limit, and hardly its color. Under a burning sky it would be a brown car otherwise. */
vec3 onBlack(vec3 l) { vec3 blue = mix(uZenith, uCool, .5); float bright = lum(l); return mix(l / max(bright, 1e-4), blue / lum(blue), .9) * min(bright, .6); }
/* What the car's windows and flanks show of the world: as around(), but as if hills and trees stood close by, so that a flat pane shows a piece of a landscape and not
   one tone. It glides along while the car turns. q: the point seen from the car. id: two random numbers of the stroke, which breaks the picture into strokes. */
vec3 landscape(vec3 q, vec3 P, vec3 R, vec2 id) {
  float a = q.x * .8 + q.z * .5 + (id.x - .5) * .10, s = sin(a), c = cos(a);
  return around(normalize(vec3(c * R.x - s * R.z, R.y + (q.y - 1.42) * .55 - .10 + (id.y - .5) * .07, s * R.x + c * R.z)), P);
}
// Moonlight in the sky is still quite bright when the land is dark.
// A little of that high, cool light travels across the roof as it turns.
float dusk() { return 1. - smoothstep(.38, 1.12, lum(uSunC)); }
vec3 highSky() { return mix(uUp, uHorizon, .25) + .12 * uLow; }
/* Gloss paint of color a, as on a black car. Planes that look up carry a little of the sky in long pulls, everything else stays deep and quiet,
   and the round edges of the roof and the shoulders catch one narrow line of light, warm where they face the sun.
   r: a random number of the stroke. clean: 1 on a plane, 0 on seams and sharp edges, where a reflection would only sparkle. */
vec3 lacquer(vec3 a, vec3 P, vec3 N, vec3 sky, vec3 lamp, float sun, float r, float clean) {
  vec3 q = (uCarM * vec4(P, 1.)).xyz; nearCar(q, N, sky, lamp);
  vec3 V = normalize(cameraPosition - P), R = reflect(-V, N), above = onBlack(skyColor(normalize(vec3(R.x, abs(R.y) + .10, R.z)))) + northSheen(R), rays = mix(vec3(lum(uSunC)), uSunC, .3) * sun;
  float up = smoothstep(.35, .95, N.y), edge = pow(turned(dot(N, V)), 4.), bevel = smoothstep(.25, .5, N.y) * smoothstep(.9, .7, N.y);
  float toSun = smoothstep(.1, .7, dot(normalize(N.xz + 1e-4), normalize(uSun.xz)));
  vec3 day = rays * max(dot(N, uSun), 0.); day /= 1. + .9 * lum(day);           // a high sun behind the car would bleach the dark metal over the spare wheel
  vec3 c = a * (day + skylight(N) * sky * sky) * .8 + uCool * .010;
  vec3 shine = sky * (above * (up * mix(.03, .16, r * r) + .10 * edge * smoothstep(-.3, .3, N.y)) + bevel * mix(onBlack(uHorizon) * .07, uHorizon * .32, toSun));
  float sweep = smoothstep(-.42, .86, dot(R.xz, uSun.xz) + .24 * q.x);
  shine += highSky() * dusk() * smoothstep(.9, 1.64, q.y) *
           (up * (.045 + .128 * sweep) * (.84 + .32 * r) + bevel * (.26 + .38 * toSun) + .11 * edge);
  /* doors and tail stand upright. They show the land and the light of the sky over it, in a few strokes: black paint is never only black */
  if (up < .5) { vec3 seen = landscape(q, P, R, vec2(r, fract(r * 7.3))); seen = mix(onBlack(seen), min(seen, .8), .55); shine += sky * seen * (1. - 2. * up) * mix(.02, .075, r) * (1. + 2. * edge); }
  shine += rays * pow(max(dot(R, uSun), 0.), 120.) * mix(.4, 1.6, smoothstep(.4, 1.2, lum(uSunC))) * smoothstep(-.1, .3, N.y) * (1. - .93 * up);
  vec3 lamps = lamplight(lamp) * power(P); if (uFlame.w > 0.) lamps += flame(P, N) * 2.;
  return c + (shine + lamps * (.006 + .08 * edge + .04 * bevel) * smoothstep(-.6, .3, N.y)) * clean;
}
/* Dark window glass: deeper and cooler than the paint around it, with one soft slanting reflection, and on the car with the land and the sky behind the viewer. */
vec3 darkGlass(vec3 P, vec3 N, vec3 sky, vec3 lamp, vec2 id) {
  vec3 V = normalize(cameraPosition - P), R = reflect(-V, N), q = (uCarM * vec4(P, 1.)).xyz;
  bool car = abs(q.x) < 1.2 && abs(q.z) < 2.6 && q.y > 0. && q.y < 2.4; nearCar(q, N, sky, lamp);
  vec3 o = car ? q : P, above = onBlack(skyColor(normalize(vec3(R.x, abs(R.y) + .06, R.z)))) + northSheen(R);
  float band = smoothstep(.13, .03, abs(fract((o.y * .8 + o.x * .45 + o.z * .3) * .8 + .15) - .5)), rim = pow(turned(abs(dot(N, V))), 4.);
  vec3 c = uCool * .006 + lamplight(lamp) * .02 * power(P); if (!car) return c + above * sky * (.012 + .09 * band + .35 * rim);
  vec3 seen = landscape(q, P, R, id); seen *= min(1., .75 / max(lum(seen), 1e-4));                             // black glass never shows more than so much
  vec3 high = highSky() * dusk() * smoothstep(1.21, 1.81, q.y + .13 * q.x) * (.095 + .053 * band);
  return c + sky * (seen * (.13 + .10 * band + .35 * rim) + above * .02) + high;
}
/* How far out at sea a point is, in meters (negative on land). */
float offshore(vec2 xz) { return (.75 - texture2D(uShore, vec2(xz.x, -xz.y) / uIsland + .5).r) * 48. + length(max(abs(xz) - uIsland * .5 + 1., 0.)); }
`;

/** How one stroke takes its light. For vertex shaders, after MIX. Everything that is made of strokes goes through shade(). */
export const SHADE = /* glsl */`
flat varying vec3 vC, vC2, vShine; flat varying vec4 vRelief; flat varying float vDry;      /* the same for a whole stroke */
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
  float sun = (sunOn(s.P - s.D * s.len * .28, s.N) + sunOn(s.P + s.D * s.len * .28, s.N)) * .5 * pools(s.P.xz);
  vec3 c = mixed(a, s.P, normalize(s.N + (r.yzw - .5) * .30), s.sky, s.lamp, sun, s.glow);
  /* glossy paint: a few strokes carry the reflection, the others stay deep */
  if (s.mat == 11.) c = lacquer(a, s.P, s.N, s.sky, s.lamp, sun, r.w, 1.);
  else if (s.gloss > .3) c += around(reflect(-V, normalize(s.N + (r.yzw - .5) * .06)), s.P) * s.sky * (s.gloss - .3) * (.10 + 1.1 * pow(turned(dot(s.N, V)), 4.)) * (r.w < .35 ? 2.2 : .6);
  c = s.mat == 10. ? mix(vec3(.03, .045, .12), a * s.glow * 4. * (.45 + .55 * uLamp), awake(s.P) * power(s.P)) : tone(fogged(c, s.P));                 // lit windows keep their full strength
  vC = c; vC2 = turnHue(c, (r.x - .5) * .36, 1.08) * (.84 + .34 * r.y); vDry = .30 + .28 * r.w + away * .5;
  relief(s.P, s.N, s.D, s.S, sun * smoothstep(-.05, .2, dot(s.N, uSun)), s.gloss, c);
}
`;
