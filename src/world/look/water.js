// Water: a dark smooth ground, and on it long level dabs. Each dab takes one color from the mirrored picture at its middle. For the open sea see sea.js.
import * as T from 'three';
import { DAB } from './brushes.js';
import { CELL, define, enough, Field } from './field.js';
import { GUSTS } from './air/wind.js';
import { GLINTS, makeGlints } from './glints.js';
import { BRUSH } from './materials.js';
import { CORNER } from './shapes.js';
import { PLACE } from './strokes.js';

const { long, soft, dry } = BRUSH;

/** What water looks like. Works in both kinds of shader. */
export const WATER = /* glsl */`${GUSTS}
uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform float uMirrored, uShineY, uPath;
/* A gust ruffles the water, and ruffled water mirrors less of the bright sky. Dark patches run over it with the wind, and between them it lies smooth and a little lighter. */
float ruffled(vec2 p) { return 1. - .20 * gust(p); }
/* What the water mirrors at P (see reflection.js for the picture). wave: how far it is bent, in parts of the picture. Where no land shows in the water it is only the sky.
   A painter's trick: near a bank reflections are pressed together, so that whole houses and their windows fit into a narrow river. */
vec3 mirrored(vec3 P, vec2 wave, float blur) {
  vec3 sky = vec3(0.);
  if (uMirrored < 1.) { vec3 v = P - cameraPosition, d = normalize(vec3(v.x, abs(v.y) + length(v) * abs(wave.y), v.z)); sky = tone(skyColor(d) + northSheen(d)); }
  if (uMirrored <= 0.) return sky;
  P.xz += normalize(cameraPosition.xz - P.xz) * clamp(offshore(P.xz) + .4, 0., 12.) * 1.15; vec4 m = uMirrorM * vec4(P, 1.);
  return mix(sky, textureLod(uMirror, clamp(m.xy / m.w + wave, .002, .998), blur).rgb, uMirrored);
}
/* Looking down one sees into the deep, looking flat over the water one sees the mirror. */
vec3 waterMix(vec3 P, vec3 mirror, float r) {
  vec3 V = normalize(cameraPosition - P), deep = tone(mix(uZenith, uCool, .3) * mix(.22, .40, r));
  return mix(deep, mirror, .62 + .38 * pow(clamp(1. - V.y, 0., 1.), 3.));
}
/* A reflection camera can see beyond the top or the edge of its picture.
   Bring the water back to the colour of the sky there. Use the same
   transition on the underpainting and the strokes so the offshore rings
   don't cut a black line across the harbour. */
float offshoreLight(float coast) { return max(smoothstep(4., 48., coast), uGold); }
vec3 harbour(vec3 P, vec2 wave, float blur, float r) {
  vec3 m = mirrored(P, wave, blur);
  float missing = 1. - smoothstep(.003, .065, lum(m));
  if (missing > 0.) {
    vec3 v = P - cameraPosition;
    vec3 d = normalize(vec3(v.x, abs(v.y) + (.07 + .18 * r) * length(v), v.z));
    m = mix(m, tone(skyColor(d) + northSheen(d)) * .73, missing);
  }
  return waterMix(P, m, r);
}
/* The path that a low sun or the moon lays on the water: how many of the dabs at P shine, 0 to 1. Many do in its middle, few beside it. In the morning at the end it
   spreads over all of the sea, and gathers where a breeze ruffles it. */
float pathOfLight(vec3 P) {
  vec3 v = normalize(P - cameraPosition);
  float aside = acos(clamp(dot(normalize(v.xz + 1e-4), normalize(uSun.xz + 1e-4)), -1., 1.)), wide = .05 + .55 * abs(v.y) + .75 * uGold, steep = (abs(v.y) - uShineY) / (.32 + .18 * uGold);
  float share = .85 * uPath * exp(-aside * aside / (wide * wide) - steep * steep);
  if (uGold > 0.) share = mix(share, min(share * 1.6 + .05, .85) * smoothstep(.30, .75, noise(P.xz * .022 + uTime * .012)), uGold);
  return share * smoothstep(.0, .08, uSun.y) * smoothstep(.02, .5, lum(uSunC));
}
/* A dab in that path shines for some seconds and goes out, while others light up, so the water is never still. Every dab has only one color. So before it takes another one
   it is drawn in to one end, and then it is pulled anew. r: its random numbers. x: 1 if it shines. y, z: from where to where it reaches now, 0 to 1. */
vec3 glitter(vec3 P, vec4 r) {
  float share = pathOfLight(P); if (share < .002) return vec3(0., 0., 1.);
  float turn = fract(r.z + uTime * (.03 + .03 * r.w) * (1. - uCalm)); bool on = turn < share;
  float since = on ? turn : turn - share, left = (on ? share : 1.) - turn, soon = min(.05, (since + left) * .4);
  vec2 reach = vec2(clamp(1. - left / soon, 0., 1.), min(since / soon, 1.));
  return vec3(on, r.x < .5 ? reach : 1. - reach.yx);
}
/* The color of such a dab. In the morning light it is a deep gold, and some are orange. r: a random number. */
vec3 shining(float r) { return tone(uSunC / (lum(uSunC) + .25) * 1.7 * mix(vec3(1.), mix(vec3(1., .78, .62), vec3(.95, .32, .30), r * r), uGold)); }
/* Behind the edge of the first daylight, many dabs flash up in gold for a moment. r: a random number of the dab. */
vec3 gilded(vec3 c, vec3 P, float r) { return mix(c, mix(vec3(1., .47, .16), vec3(1., .74, .36), fract(r * 7.3)), .9 * float(r < .6 * morning(P.xz).y)); }
/* From high above one sees the ground through the water along the coast. It lies around the island like a pale ribbon. away: meters from the shore. */
vec3 shallow(vec3 c, float away) { return uAir > 0. ? mix(c, tone((uUp + uSunC * .15) * vec3(.10, .42, .46) * (1. + .5 * uGold)), uAir * .55 * exp(-max(away, 0.) / (2.4 + uGold))) : c; }
/* The sea in the morning, as a painter would compose it: rose at the top of the picture, lilac in the middle, and a clear blue at the bottom.
   Every stroke is a little ahead or behind, so clean colors lie side by side instead of being mixed. r: a random number of the stroke. */
vec3 morningSea(vec3 P, float r) {
  vec3 v = P - cameraPosition; float high = dot(v, uUpward) / dot(v, cross(uUpward, uRight)) * uPx / 500., t = clamp((.95 - high) / 1.3 + (r - .5) * .42, 0., 1.) * 2.;
  return tone(t < 1. ? mix(uHorizon, uHaze, t) : mix(uHaze, uZenith, t - 1.));
}
/* The open sea far out: its waves turn toward the sky above, so it is darker than the horizon, and it grows calmer with distance. r: random numbers of a stroke. */
vec3 openSea(vec3 P, vec4 r) {
  vec3 v = P - cameraPosition; float d = length(v), calm = exp(-d * .004), tilt = .10 + (r.y - .3) * (.05 + .22 * calm);
  vec3 up = normalize(vec3(v.x, abs(v.y) + d * abs(tilt), v.z)), c = waterMix(P, tone(skyColor(up) + northSheen(up)), r.w) * (1. - .10 * calm * r.z);
  c = mix(c, tone(mix(uHorizon, uHaze, .5)), .55 * (1. - exp(-max(d - 60., 0.) * mist(P.xz) * .45)));
  return uGold > 0. ? mix(c, morningSea(P, r.w), uGold) : c;
}
`;

/** The smallest width of a dab on the screen, in thousandths of the picture's height. From high above few long strokes are enough out there (ABOVE). */
const LEAST = 4.6, ABOVE = 8.5;
/** How many dabs of one size may lie on each other, and how far they stand up toward the eye. */
const LAYERS = 1.1, LEAN = .35;
const EDGE = 38;                                       // meters beyond the edge of the map. There the dabs have thinned out, and the open sea goes on alone

const STROKE = /* glsl */`
uniform sampler2D uLand;
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  float s = cellSize(); ivec2 cell = cellId(); vec2 id = vec2(cell); vec4 r = hash4(vec3(id, s * 3.7));
  float t = uTime * .10 + r.w * 40.; vec2 p = (id + r.xy) * s + vec2(sin(t), cos(t * .7)) * .25 * s;
  vec3 P = vec3(p.x, 0., p.y), N = vec3(0., 1., 0.), E = cameraPosition - P;
  float dist = length(E), coast = offshore(p), open = uAir * smoothstep(6., 14., coast), much;
  float share = min(enough(.55, E.y / dist, LEAN, LAYERS), 1.) * smoothstep(uIsland * .5 + EDGE, uIsland * .5 + EDGE - 30., length(p)), least = mix(LEAST, clamp(1.1 * uPx / dist, 5.5, ABOVE), open);
  /* From high above a small device has to save so many strokes that none would be left on the water around the island. Then a few hundred large ones take over */
  if (s > 4.) { share *= uAir * smoothstep(.9, 1.2, least * uThin * dist / (.15 * s * uPx)); least /= max(uThin, 1.); } else share *= mix(1., .55, open);
  float big = fit(.30 * s * uPx / dist, least, 30., share, cellRank(cell), r.z, much);
  if (big <= 0.) return;
  vec4 seen = projectionMatrix * viewMatrix * vec4(P, 1.); if (seen.w < 0. || max(abs(seen.x), abs(seen.y)) > seen.w * 1.2) return;
  if (textureLod(uLand, vec2(p.x, -p.y) / uIsland + .5, 0.).x > .10 && max(abs(p.x), abs(p.y)) < uIsland * .5 - 1.) return;
  float here = arrived(P, r.x); if (here <= 0.) return;
  float away = (1. - here) * (1. - here); vec4 q = hash4(vec3(id * 1.3, s * 7.1 + 5.));
  float wid = .30 * s * big * (.7 + .6 * q.z) * mix(1., .75, open), len = (1.1 + 1.6 * q.x) * min(s, 4.) * (q.y > .85 ? .5 : 1.) * mix(big, 1., .35) * mix(1., 2.2, open);

  /* where there is no mirror, small golden dabs on top of the others stand for the lamps and the lit windows on the shore. They gather in narrow columns */
  float shine = 0.; bool gold = false;
  if (uMirrored < 1. && coast < 9.) {
    vec3 g = golden(P); shine = g.z * (1. - uMirrored); gold = q.z * 1.2 + .08 < shine;
    if (gold) { P.xz += g.xy * .72; len = min(len, min(1.7, (.025 + .045 * q.x) * dist)); wid = min(wid, min(.42, (.010 + .006 * q.y) * dist)); }
  }

  vec3 path = gold ? vec3(0., 0., 1.) : glitter(P, q); if (path.z - path.y < .03) return;

  /* dabs lie level in the picture, as a painter pulls them, but from high above those along the coast follow it */
  vec3 D = normalize(vec3(uRight.x, (q.w - .5) * .05, uRight.z)); float swell = sin(dot(p, vec2(.35, .8)) * 1.3 + uTime * .55 + r.w * 3.) * .5 + .5;
  if (uAir > 0.) {
    vec2 g = vec2(offshore(p + vec2(1., 0.)), offshore(p + vec2(0., 1.))) - coast, along = normalize(vec2(-g.y, g.x) + 1e-4);
    D = normalize(mix(D, vec3(along.x, 0., along.y) * sign(dot(along, D.xz) + 1e-4), uAir * smoothstep(4., 2., coast) * (1. - path.x)));
  }
  P += D * len * ((path.y + path.z) * .5 - .5); len *= path.z - path.y;
  vec3 S; float n = (q.x < .55 ? ${soft}. : q.x < .8 ? ${long}. : ${dry}.) + floor(r.w * 4.); vec2 k = corner(position.xy, n, 1.);
  place(P + vec3(0., 3. * away, 0.), N, D, len, wid / .74, k, .02 + .02 * r.w + .01 / s + (gold ? .06 : .03 * path.x), mix(LEAN, .04, uAir), S); vUv = brush(k, n, 1.); if (!leads()) return;

  vec2 wave = vec2((q.x - .5) * .012, (q.y - .5) * .045 + (swell - .5) * .022) * clamp(14. / dist, .25, 1.4);
  vec3 c = harbour(P, wave, 1.5, r.w);
  /* lights stretch into long columns: look a little higher and lower in the mirror, and keep what shines */
  for (int i = -3; i <= 3; i++) {
    vec3 m = mirrored(P, vec2(wave.x * .3, float(i) * .022 + wave.y * .4), 1.);
    c = max(c, m * smoothstep(.75, 1.1, max(m.r, m.g)) * (1. - abs(float(i)) * .22));
  }
  float horizon = offshoreLight(coast);
  if (horizon > 0.) c = mix(c, openSea(P, q), horizon);
  c = mix(c, gold ? mix(vec3(1., .33, .07), mix(vec3(1., .52, .08), vec3(1., .75, .36), step(.6, q.w)), step(.25, q.w)) : vec3(.42, .15, .27), gold ? .9 : .45 * shine);
  c = shallow(mix(c * (.88 + .22 * swell) * ruffled(p), shining(q.x), .85 * path.x), coast); c = gilded(turnHue(c, (q.w - .5) * .22, 1.12), P, q.z);
  vC = c; vC2 = turnHue(c, (r.w - .5) * .5, 1.1) * (.84 + .34 * q.z);
  relief(P, N, D, S, .3, .4, c); vDry = .30 + .25 * r.y + away * .5;
}`;

const FLAT = /* glsl */`
varying vec3 vP;
void main() {
  float here = flooded(vP), coast = offshore(vP.xz), open = offshoreLight(coast); vec3 c = vec3(0.), near = c, far = c;
  if (here < 1.) c = chart(vP);
  if (here > 0.) {
    if (open < 1.) {
      vec2 q = vP.xz * .7 + uTime * vec2(.04, .07), r = vec2(noise(q * 1.3) - .5, noise(q * 1.7 + 9.) - .5);
      near = harbour(vP, r * vec2(.012, .05), 2., .5) * .84 * ruffled(vP.xz);
    }
    if (open > 0.) far = openSea(vP, vec4(.5));
    c = mix(c, shallow(mix(near, far, open), coast), here);
    if (uDawn.w > 0.) {                                // the first gold is brushed on in level pulls, so its edge is frayed
      float pull = floor(dot(vP.xz, vec2(-uRight.z, uRight.x)) / 1.3 + 2. * noise(vP.xz * .05));
      c = mix(c, vec3(1., .56, .32), .45 * morning(vP.xz + uDawn.xy * (hash4(vec2(pull, 3.)).x - .5) * 40.).y);
    }
  }
  gl_FragColor = vec4(c, 1.);
}`;

const SIZES = [.4, .8, 1.6, 3.2, 6.4];                 // meters from one dab to the next. The last ones are only for the view from high above

export function makeWater(kit) {
  const { stage, U, GLSL } = kit;
  makeGlints(kit);
  const under = new T.ShaderMaterial({
    uniforms: U, fragmentShader: `${GLSL.LIT}${GLSL.PAPER}${WATER}${FLAT}`,
    vertexShader: 'varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
  });
  const strokes = new T.ShaderMaterial({ uniforms: U, vertexShader: `${define({ LEAST, ABOVE, LAYERS, LEAN, EDGE })}${GLSL.LIT}${GLSL.SHADE}${PLACE}${CORNER}${CELL}${WATER}${GLINTS}${STROKE}`,
    fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true });
  const flat = new T.Mesh(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), under),
    field = new Field(strokes, { sizes: SIZES, wide: .30, least: LEAST, low: 0, high: 0, edge: stage.ground.info.size / 2 + EDGE, land: stage.ground, wet: true, share: facing => enough(.55, facing, LEAN, LAYERS), aloft: 4, behind: stage.sight.behind });
  flat.name = 'water';
  field.group.name = 'water strokes';
  return { flat, field, dispose() { field.dispose(); for (const thing of [under, strokes, flat.geometry]) thing.dispose(); } };
}
