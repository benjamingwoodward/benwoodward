// Shader code that everything in the world shares: light, shade, sky and haze.
// Every look builds its materials from COMMON, so that all of them see the same time of day.

export const COMMON = /* glsl */`
uniform vec3 uSun, uSunC, uUp, uLow, uGround, uZenith, uHorizon, uHaze; uniform float uFog, uLamp, uTime;
uniform mat4 uShadowM, uShadowOldM, uShadowCarM; uniform highp sampler2DShadow uShadow, uShadowOld, uShadowCar; uniform float uShadowTexel, uShadowFade, uShadowCarTexel;
uniform mat4 uCarM; uniform vec3 uCarSky, uCarLamp; uniform float uBeams;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }

/* One shadow map, read at four points close together so that edges are soft. Whatever it does not cover is lit. */
float worldLit(highp sampler2DShadow map, vec3 q, float texel) {
  if (abs(q.x - .5) > .499 || abs(q.y - .5) > .499 || q.z > 1.) return 1.;
  float s = 0.;
  for (int i = 0; i < 4; i++) s += texture(map, vec3(q.xy + (vec2(i & 1, i >> 1) * 1.5 - .75) * texel, q.z));
  return s * .25;
}
/* 1 in the sun, 0 in the shade. P: point, N: its normal. shadow.js explains why there are three maps. */
float sunlight(vec3 P, vec3 N) {
  vec4 Q = vec4(P + N * .07, 1.);
  float s = worldLit(uShadow, (uShadowM * Q).xyz, uShadowTexel);
  if (uShadowFade < 1.) s = mix(worldLit(uShadowOld, (uShadowOldM * Q).xyz, uShadowTexel), s, uShadowFade);
  if (uShadowCarTexel > 0. && s > 0.) s *= worldLit(uShadowCar, (uShadowCarM * vec4(P + N * .03, 1.)).xyz, uShadowCarTexel);
  return s;
}
/* Light from the whole sky on a surface that faces N. */
vec3 skylight(vec3 N) { return mix(mix(uGround, uLow, smoothstep(-.9, .1, N.y)), uUp, smoothstep(-.1, .95, N.y)); }
/* The sky itself in direction d. */
vec3 skyColor(vec3 d) {
  float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  vec3 c = mix(uHaze, uHorizon, exp(-h * 7.) * (.35 + .65 * pow(s * .5 + .5, 3.)));
  c = mix(c, uZenith, 1. - exp(-h * 3.4));
  return c + uSunC * (pow(s, 24.) * .10 + pow(s, 300.) * .30) * exp(-h * 2.);
}
/* Far things fade into the sky behind them, low ones sooner than high ones. The haze lies low, so from high above there is less of it in the way. */
vec3 fogged(vec3 c, vec3 P) {
  vec3 v = P - cameraPosition; float L = length(v), much = mix(1.2, .35, smoothstep(0., 22., P.y)) / (1. + .03 * max(cameraPosition.y - 20., 0.)), f = 1. - exp(-uFog * max(L - 8., 0.) * much);
  return mix(c, skyColor(normalize(vec3(v.x, abs(v.y) * .3 + .02 * L, v.z))), f);
}
/* The car's two headlights: a wide low beam. q: the point seen from the car, N: the surface there, turned the same way. */
vec3 worldBeams(vec3 q, vec3 N) {
  vec3 v = vec3(abs(q.x) - .55, q.y - .95, q.z + 2.05); float ahead = -v.z;
  if (ahead < .1 || ahead > 46.) return vec3(0.);
  float aside = max(v.x, 0.) / ahead, spread = exp(-aside * aside * 7.), low = smoothstep(.09, -.05, v.y / ahead);
  float facing = .2 + .8 * max(dot(N, -normalize(v)), 0.), far = 9. / (1. + ahead * (.22 + ahead * .035)) * smoothstep(46., 12., ahead) * smoothstep(.1, 1.6, ahead);
  return vec3(1., .80, .54) * spread * low * facing * far;
}
/* All light that arrives at a point, before the surface colors it. sky and lamp are the baked values. */
vec3 arriving(vec3 P, vec3 N, vec3 sky, vec3 lamp) {
  float d = max(dot(N, uSun), 0.); vec3 q = (uCarM * vec4(P, 1.)).xyz, c = vec3(0.);
  if (d > 0. && uSunC.x + uSunC.y + uSunC.z > .001) c = uSunC * d * sunlight(P, N);
  if (abs(q.x) < 1.05 && abs(q.z) < 2.3 && q.y > .12 && q.y < 2.2) {      // the car takes the light of the ground it stands on
    sky *= uCarSky; lamp = max(lamp, uCarLamp * (.8 + .2 * N.y));
  } else if (abs(q.y) < .6) {                                              // and no sky reaches the ground under it
    vec2 e = max(abs(q.xz) - vec2(.62, 1.75), 0.); sky *= 1. - .6 * exp(-dot(e, e) * 5.) * smoothstep(.6, .1, abs(q.y));
  }
  if (uBeams > 0.) c += worldBeams(q, mat3(uCarM) * N) * uBeams;
  return c + skylight(N) * sky * sky + lamp * lamp * 6. * uLamp;
}
`;

/** What a vertex shader needs to hand over for models from Blender. Loose things are drawn many at once, and carry the lamplight of where they lie. */
export const VERTEX = /* glsl */`
attribute vec4 tint, sky, lamp; varying vec3 vP, vN, vTint, vSky, vLamp; varying float vMat, vGloss, vGlow;
#ifdef USE_INSTANCING
attribute vec3 lampThere;
#endif
void carry() {
  mat4 place = modelMatrix; vLamp = lamp.rgb;
  #ifdef USE_INSTANCING
  place = modelMatrix * instanceMatrix; vLamp = max(vLamp, lampThere);
  #endif
  vP = (place * vec4(position, 1.)).xyz; vN = normalize(mat3(place) * normal);
  vTint = tint.rgb; vMat = tint.a * 255.; vSky = sky.rgb; vGloss = sky.a; vGlow = lamp.a;
}`;
export const VARYING = /* glsl */`varying vec3 vP, vN, vTint, vSky, vLamp; varying float vMat, vGloss, vGlow;`;

/** Material numbers, as in art/kit.py. */
export const MAT = { plain: 0, wood: 1, boards: 2, plaster: 3, brick: 4, stone: 5, metal: 6, snow: 7, cloth: 8, leaf: 9, glass: 10, carpaint: 11, shingle: 12, cobble: 13, ice: 14, led: 15, sign: 16 };
