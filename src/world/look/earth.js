// What the ground is made of: snow, grass, rock, dirt, asphalt, cobbles and sand, each of them mixed from four pigments, and which way a painter would pull the brush there.
// None of that ever changes, so it is worked out once, for a million points of the island. After that a stroke only has to look it up.
import * as T from 'three';
import { TRACKS } from './air/tracks.js';
import { bake } from './brushes.js';
import { SIZED } from '../glsl.js';
import { shelter, shelterPad } from '../glances.js';

const SIDE = 2048;                                     // points to each side of the maps, 16 centimeters apart. Phones have half as many: that saves them 25 megabytes
const SMALL = 512;                                     // points to each side of what is left of the season map afterwards

/** Four mixes per material: the broad one, a cooler one, a warmer one, and an odd one that turns up now and then. Grass takes its broad color from the season map. */
const MIXES = {
  grass: ['#7f9a45', '#4f7f55', '#b7ad4c', '#8a6b5a'], rock: ['#7d7790', '#5c5f8c', '#a58d86', '#c2a68e'], dirt: ['#a97f60', '#8b6b72', '#c89f72', '#7f6a86'],
  asphalt: ['#696577', '#53577a', '#85777c', '#9a8a8c'], cobble: ['#8a7f90', '#6c6c92', '#a99488', '#b9a090'],
  snow: ['#e9eefc', '#d8e1f9', '#f8f0ea', '#e9def2'], sand: ['#dcc49c', '#c9ae9a', '#ecd6a4', '#cfae8e'],
};
const DRY = '#c0a468', GRIT = '#a08f92';               // grass that looks out of the snow, and what wheels leave in it
const vec3 = hex => { const { r, g, b } = new T.Color(hex); return `vec3(${[r, g, b].map(v => v.toFixed(3)).join(', ')})`; };

const WORDS = /* glsl */`${SIZED}
const int GRASS = 0, ROCK = 1, DIRT = 2, ASPHALT = 3, COBBLE = 4, SNOW = 5, SAND = 6;
mat2 spin(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
vec2 onMap(vec2 p) { return vec2(p.x, -p.y) / uIsland + .5; }
`;

/** For both kinds of shader. earthAt(p): the ground at x and z. */
export const EARTH = /* glsl */`
uniform sampler2D uEarthA, uEarthB, uShade, uLamps, uLand, uWay;
${WORDS}
/* N: how the surface is tilted. dir: which way strokes run. frost: snow is close. road: 1 on it, 0 a few meters beside it. busy: here is a place for small strokes */
struct Earth { int kind; vec3 N, color; vec2 dir; float frost, road, busy; };
${TRACKS}
Earth earthAt(vec2 p) {
  ivec2 at = ivec2(clamp(onMap(p), 0., .9999) * vec2(textureSize(uEarthA, 0))); vec4 a = texelFetch(uEarthA, at, 0), b = texelFetch(uEarthB, at, 0);
  vec2 n = b.xy * 2. - 1.; float turn = b.z * 6.2832, what = floor(a.a * 255. + .5), near = floor(b.w * 255. + .5);
  Earth e; e.kind = int(mod(what, 8.)); e.busy = floor(what / 8.) / 31.; e.frost = floor(near / 16.) / 15.; e.road = mod(near, 16.) / 15.;
  e.color = a.rgb * a.rgb; e.N = vec3(n.x, sqrt(max(1. - dot(n, n), .01)), n.y); e.dir = vec2(cos(turn), sin(turn));
  vec3 fresh = e.color; trodden(e, p); if (e.color != fresh) e.busy = 1.;
  return e;
}`;

/* One point of the maps. */
const POINT = /* glsl */`
layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; uniform sampler2D uMixA, uMixB, uLand, uWay; uniform float uSide;
${WORDS}
const vec3 MIXES[28] = vec3[28](${Object.values(MIXES).flat().map(vec3).join(', ')});

/* Soft shapes without corners. Plain noise is made of squares, and on a whole meadow one sees them. */
float shapes(vec2 p) {
  vec2 q = mat2(.8, .6, -.6, .8) * p + (vec2(noise(p * 1.3 + 8.), noise(p * 1.3 + 17.)) - .5) * 1.2;
  return noise(q) * .78 + noise(q * 2.3 + 5.) * .22;
}
float drifts(vec2 p) { return shapes(p * .21) * 1.6 + noise(p * .53 + 4.) * .42; }

/* What the maps of the land say: how much of each material lies there, all together 1, and the color of the season. */
struct Land { vec3 a, b; float grass; vec3 season; };                                      /* a: rock, dirt, asphalt. b: cobbles, snow, sand */
Land landAt(vec2 p) {
  vec2 uv = onMap(p); Land l = Land(textureLod(uMixA, uv, 0.).rgb, textureLod(uMixB, uv, 0.).rgb, 0., toLinear(textureLod(uColor, uv, 0.).rgb));
  /* the maps are not exact, and what is missing would become grass */
  float all = dot(l.a + l.b, vec3(1.)); if (all > .85) { l.a /= all; l.b /= all; }
  l.grass = max(1. - dot(l.a + l.b, vec3(1.)), 0.);
  return l;
}
/* How much of it nobody has built. */
float wild(Land l) { return l.b.y + l.b.z + l.grass; }

void main() {
  vec2 uv = gl_FragCoord.xy / uSide, p = vec2(uv.x - .5, .5 - uv.y) * uIsland;
  vec4 r = hash4(vec3(gl_FragCoord.xy, 3.)), slope = textureLod(uLand, uv, 0.), way = textureLod(uWay, uv, 0.);
  Land l = landAt(p), other = landAt(p + (vec2(shapes(p * .11 + 60.), shapes(p * .11 + 75.)) - .5) * 14.);

  /* where one season ends and the next begins the border wanders, or it would look cut off with a ruler */
  float loose = smoothstep(.9, 1., min(wild(l), wild(other))) * smoothstep(.3, 0., way.w);
  l.b = mix(l.b, other.b, loose); l.grass = mix(l.grass, other.grass, loose); vec3 season = mix(l.season, other.season, loose);
  /* winter: this is snow country. frost: snow is close */
  float winter = smoothstep(.50, .72, mix(other.season.b, l.season.b, smoothstep(0., .3, way.w))), frost = smoothstep(.12, .40, season.b);

  /* wheels leave two dark tracks, and the middle between them stays light */
  float side = (way.z * 255. - 127.5) / 24., on = step(.9, way.w), beside = abs(abs(side) - .78), track = on * exp(-beside * beside / .058), middle = on * exp(-side * side / .116);

  /* where materials meet they form patches, and what is rare stays away, or it would be scattered like confetti. On a road that is half snow it lies in the tracks */
  vec3 a = mix(l.a * l.a * (3. - 2. * l.a), max(l.a - .04, 0.), on), b = mix(l.b * l.b * (3. - 2. * l.b), max(l.b - .04, 0.), on);
  float g = mix(l.grass * l.grass * (3. - 2. * l.grass), max(l.grass - .04, 0.), on);
  float lumps = smoothstep(.2, .8, noise(p * 1.1 + 40.) * .6 + noise(p * 2.7) * .4), chance = hash4(vec3(gl_FragCoord.yx, 8.)).x;
  float pick = mix(mix(lumps, chance, .3), clamp(beside / .95 + (chance - .5) * .35, .001, .999), on) * (dot(a + b, vec3(1.)) + g), sum = a.x;
  int kind = pick < sum ? ROCK : pick < (sum += a.y) ? DIRT : pick < (sum += a.z) ? ASPHALT : pick < (sum += b.x) ? COBBLE : pick < (sum += b.z) ? SAND : pick < (sum += b.y) ? SNOW : GRASS;

  /* rock breaks into planes of a few meters. In winter snow lies on its ledges, the less the steeper it is */
  vec3 N = normalize(vec3(slope.y, sqrt(max(1. - dot(slope.yz, slope.yz), .01)), slope.z)); float steep = length(N.xz);
  vec2 q = p + 1.3 * vec2(noise(p * .45), noise(p * .45 + 9.)); vec4 facet = hash4(floor(mat2(.8, .6, -.6, .8) * q / vec2(1.5, 2.3)));
  if ((kind == SNOW || kind == GRASS || kind == SAND) && lumps < smoothstep(.70, .84, steep)) kind = ROCK;
  if (kind == ROCK && winter > .5 && noise(vec2(slope.x * mix(1.6, .5, smoothstep(.6, .85, steep)) + q.x * .15, dot(q, vec2(.18, .13))) + 3.) > mix(.36, .60, smoothstep(.2, .7, steep)) + .5 * smoothstep(.72, .88, steep)) kind = SNOW;

  /* which way strokes run: along the height lines and along the road. And how the surface is tilted */
  vec2 down = steep > .02 ? N.xz / steep : vec2(.8, .6), level = vec2(-down.y, down.x), road = normalize(way.xy * 2. - 1. + 1e-4), dir;
  /* wall: from 35 degrees on, all of it from 45 degrees. There strokes run straight down, and one plane differs less from the next */
  float wall = kind == ROCK ? smoothstep(.57, .71, steep) : 0.;
  if (kind == ROCK) { N = normalize(N + (facet.yzw - .5) * vec3(.7, .4, .7) * (1. - .4 * wall)); dir = normalize(mix(spin((facet.y - .5) * 1.1) * (steep > .55 ? down : level), down, wall)); }
  else if (kind == SNOW) {
    float h = drifts(p); vec2 rise = vec2(drifts(p + vec2(.4, 0.)) - h, drifts(p + vec2(0., .4)) - h) / .4;
    N = normalize(N - vec3(rise.x, 0., rise.y) * .42 * (1. - .7 * way.w));
    dir = mix(spin((noise(p * .12) - .5) * 1.6) * level, road, smoothstep(.3, .9, way.w));
  }
  else if (kind == GRASS) dir = spin((noise(p * .25 + 5.) - .5) * 2.4) * level;
  else dir = kind == COBBLE ? vec2(-road.y, road.x) : way.w > .1 ? road : level;

  /* the color: neighbors share a mix, single strokes surprise */
  int k = kind * 4; vec3 broad = MIXES[k], cool = MIXES[k + 1], warm = MIXES[k + 2], odd = MIXES[k + 3];
  if (kind == GRASS) {
    float lush = smoothstep(.42, .62, shapes(p * .075 + 31.)) * (1. - frost);
    season = mix(season, ${vec3(DRY)}, .6 * frost);
    broad = mix(season, season * vec3(.42, .66, .72), lush); cool = mix(broad, cool, .55); warm = mix(broad, warm, .5 - .3 * lush); odd = mix(broad, odd, .4);
  }
  float calm = kind == SNOW ? .5 : 1. - .35 * wall, m = r.x * .62 * calm + (shapes(p * .16) * .6 + noise(p * .55 + 7.) * .4) * (1.2 - .5 * calm) - .16;
  vec3 o = m < .5 ? mix(cool, broad, smoothstep(.08, .46, m)) : mix(broad, warm, smoothstep(.52, .95, m)); if (r.y > .955) o = mix(o, odd, .75 - .5 * wall);
  if (kind == ROCK) o *= mix(.66 + .6 * facet.z, .77 + .38 * facet.z, wall);
  /* what stands out of a wall catches the light, what falls back lies in the shade: measured on the height field, a few meters to each side and up and down */
  if (wall > 0.) {
    float side = 0., fall = 0.; for (int i = 1; i < 3; i++) { vec2 a = level * 2.2 * float(i), b = down * 1.3 * float(i); side += slope.x * 2. - textureLod(uLand, onMap(p + a), 0.).x - textureLod(uLand, onMap(p - a), 0.).x; fall += slope.x * 2. - textureLod(uLand, onMap(p + b), 0.).x - textureLod(uLand, onMap(p - b), 0.).x; }
    float stands = clamp((side + fall) * sqrt(1. - steep * steep) * .45, -1., 1.) * wall; o = stands > 0. ? mix(o, o * vec3(1.42, 1.30, 1.16), stands) : mix(o, o * vec3(.72, .72, .84), -stands);
  }
  if (kind == ASPHALT || kind == DIRT) o = mix(broad, o, .38);
  if (kind == SNOW) o = mix(o * (.95 + .08 * r.z) * mix(vec3(1.), vec3(.62, .68, .82), max(track, .35 * smoothstep(.85, 1., way.w))), ${vec3(GRIT)}, .62 * track);
  else o *= mix(.90 + .20 * r.z, .95 + .10 * r.z, max(on, .7 * wall)) * (1. - .34 * track + .20 * middle);

  /* small strokes gather where materials meet, beside roads and in loose clusters. Everywhere else it stays calm */
  float pure = max(max(max(l.a.x, l.a.y), max(l.a.z, l.b.x)), max(max(l.b.y, l.b.z), l.grass)), verge = smoothstep(.05, .4, way.w) * smoothstep(1., .75, way.w);
  float busy = max(max(smoothstep(.97, .75, pure), .8 * verge), smoothstep(.53, .64, noise(p * .30 + 50.) * .65 + noise(p * .85 + 3.) * .35));

  oA = vec4(sqrt(clamp(o, 0., 1.)), (float(kind) + 8. * floor(busy * 31.)) / 255.);
  oB = vec4(N.xz * .5 + .5, fract(atan(dir.y, dir.x) / 6.2832 + 1.), (floor(frost * 15. + .5) * 16. + floor(way.w * 15. + .5)) / 255.);
}`;

// The shelter was built after the terrain bake. Mark just its paving in
// the vegetation mask, leaving the verge, ground heights and road alone.
export function coverShelter({ land, n }, size, road) {
  if (road.length !== 3900) return;
  const [meter, side, turn] = shelter, p = road.at(meter, side);
  const yaw = p.yaw + Math.PI / 2 + turn, c = Math.cos(yaw), s = Math.sin(yaw);
  const step = size / n, u = (size / 2 + p.x) / step - .5, v = (size / 2 - p.z) / step - .5;
  // Include half a sample on each edge for bilinear filtering on phones.
  const w = (shelterPad.width + step) / 2, d = (shelterPad.depth + step) / 2;
  const r = Math.hypot(w, d) / step, one = T.DataUtils.toHalfFloat(1);
  for (let j = Math.ceil(v - r); j <= v + r; j++) for (let i = Math.ceil(u - r); i <= u + r; i++) {
    const x = (i - u) * step, z = (v - j) * step;
    if (Math.abs(c*x - s*z) <= w && Math.abs(s*x + c*z) <= d) land[(j*n + i) * 4 + 3] = one;
  }
}

/** Adds the maps of the island to the uniforms. uLand, uWay, uRun: see mapsOf in survey.js. uEarthA, uEarthB: see EARTH. */
export async function makeEarth({ stage, renderer, U, GLSL }) {
  const { maps } = stage.ground.survey, { n } = maps, side = stage.phone ? SIDE / 2 : SIDE, earth = new T.WebGLRenderTarget(side, side, { count: 2, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  /** The page forgets the numbers as soon as the graphics card has them. */
  const texture = (data, type, format = T.RGBAFormat) => {
    const t = new T.DataTexture(data, n, n, format, type);
    t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
    t.onUpdate = () => { t.source.data = null; t.onUpdate = null; };
    return t;
  };
  coverShelter(maps, stage.ground.info.size, stage.road);
  const land = texture(maps.land, T.HalfFloatType), way = texture(maps.way, T.UnsignedByteType), run = texture(maps.run, T.HalfFloatType, T.RGFormat);
  Object.assign(U, { uLand: { value: land }, uWay: { value: way }, uRun: { value: run } });
  await bake(renderer, earth, `${GLSL.COMMON}${GLSL.MIX}${POINT}`, { ...U, uSide: { value: side } }, { glslVersion: T.GLSL3 });
  // the three pictures they were made from are in the earth now. Only the reflections still ask for the color of the land, and a small one does for them
  const color = new T.WebGLRenderTarget(SMALL, SMALL, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
  await bake(renderer, color, 'uniform sampler2D uColor; varying vec2 vUv; void main() { gl_FragColor = textureLod(uColor, vUv, 2.); }', { uColor: U.uColor });
  U.uColor.value = color.texture;                                                                       // the same object: materials that exist already look at it too
  for (const map of [stage.maps.color, stage.maps.mixA, stage.maps.mixB]) map.dispose();
  U.uEarthA = { value: earth.textures[0] };
  U.uEarthB = { value: earth.textures[1] };
  return { dispose() { for (const thing of [land, way, run, earth, color]) thing.dispose(); } };
}
