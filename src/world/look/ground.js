// The ground: snow, grass, rock, dirt, asphalt, cobbles and sand, each painted in its own way. Strokes run along the height lines and along the road.
import * as T from 'three';
import { DAB } from './brushes.js';
import { CELL, Field } from './field.js';
import { BRUSH } from './materials.js';
import { PLACE } from './strokes.js';
import { COAT } from './under.js';

const { long, loaded, soft, dry, dab, knife, flick, drop } = BRUSH;

/** Four mixes per material: the broad one, a cooler one, a warmer one, and a surprise. Grass takes its broad color from the season map. */
const MIXES = {
  grass: ['#7f9a45', '#4f7f55', '#b7ad4c', '#8a6b5a'], rock: ['#7d7790', '#5c5f8c', '#a58d86', '#c2a68e'], dirt: ['#a97f60', '#8b6b72', '#c89f72', '#7f6a86'],
  asphalt: ['#696577', '#53577a', '#85777c', '#9a8a8c'], cobble: ['#8a7f90', '#6c6c92', '#a99488', '#b9a090'], snow: ['#e8edfb', '#cfd9f8', '#fbf0e8', '#ecdcf0'], sand: ['#dcc49c', '#c9ae9a', '#ecd6a4', '#cfae8e'],
};
const vec3 = hex => { const { r, g, b } = new T.Color(hex); return `vec3(${[r, g, b].map(v => v.toFixed(3)).join(', ')})`; };

/** What the ground is made of at a point, and how to paint it. Works in both kinds of shader. */
export const EARTH = /* glsl */`
uniform sampler2D uMixA, uMixB, uShade, uLamps, uLand, uWay;
const int GRASS = 0, ROCK = 1, DIRT = 2, ASPHALT = 3, COBBLE = 4, SNOW = 5, SAND = 6;
const vec3 MIXES[28] = vec3[28](${Object.values(MIXES).flat().map(vec3).join(', ')});
struct Earth { int kind; vec3 N, color; vec2 dir; float winter, road; };
mat2 spin(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
vec2 onMap(vec2 p) { return vec2(p.x, -p.y) / 160. + .5; }
float drifts(vec2 p) { return noise(p * .21) * 1.5 + noise(p * .53 + 4.) * .42; }

/* p: x and z on the island. pick (0 to 1) chooses one of the materials by weight, so borders break up into strokes. r: four random numbers of the stroke. */
Earth earthAt(vec2 p, vec3 N, float pick, vec4 r) {
  Earth e; vec2 uv = onMap(p); vec3 A = textureLod(uMixA, uv, 0.).rgb, B = textureLod(uMixB, uv, 0.).rgb, season = toLinear(textureLod(uColor, uv, 0.).rgb); float s = A.x;
  e.winter = smoothstep(.50, .72, season.b);
  e.kind = pick < s ? ROCK : pick < (s += A.y) ? DIRT : pick < (s += A.z) ? ASPHALT : pick < (s += B.x) ? COBBLE : pick < (s += B.y) ? SNOW : pick < (s += B.z) ? SAND : GRASS;

  /* rock breaks into planes of a few meters; in winter some of them hold snow */
  vec2 q = p + 1.3 * vec2(noise(p * .45), noise(p * .45 + 9.)); vec4 facet = hash4(floor(mat2(.8, .6, -.6, .8) * q / vec2(1.5, 2.3)));
  if (e.kind == ROCK && e.winter > .5 && facet.x < .46) e.kind = SNOW;

  /* which way strokes run, and how the surface is tilted */
  float steep = length(N.xz); vec2 down = steep > .02 ? N.xz / steep : vec2(.8, .6), level = vec2(-down.y, down.x);
  vec4 way = textureLod(uWay, uv, 0.); vec2 road = normalize(way.xy * 2. - 1. + 1e-4); e.road = way.w; e.N = N;
  if (e.kind == ROCK) { e.N = normalize(N + (facet.yzw - .5) * vec3(.7, .4, .7)); e.dir = spin((facet.y - .5) * 1.1) * (steep > .55 ? down : level); }
  else if (e.kind == SNOW) {
    float h = drifts(p); vec2 g = vec2(drifts(p + vec2(.4, 0.)) - h, drifts(p + vec2(0., .4)) - h) / .4;
    e.N = normalize(N - vec3(g.x, 0., g.y) * .42 * (1. - .7 * way.w)); e.dir = mix(spin((noise(p * .12) - .5) * 1.6) * level, road, smoothstep(.3, .9, way.w));
  }
  else if (e.kind == GRASS) e.dir = spin((noise(p * .25 + 5.) - .5) * 2.4) * level;
  else e.dir = e.kind == COBBLE ? vec2(-road.y, road.x) : way.w > .1 ? road : level;

  /* the color: neighbors share a mix, single strokes surprise */
  float blot = noise(p * .16) * .6 + noise(p * .55 + 7.) * .4, m = r.x * .62 + blot * .7 - .16; int k = e.kind * 4; vec3 a = MIXES[k], b = MIXES[k + 1], c = MIXES[k + 2], d = MIXES[k + 3];
  if (e.kind == GRASS) { float lush = smoothstep(.40, .64, noise(p * .085 + 31.)); a = mix(season, season * vec3(.42, .66, .72), lush); b = mix(a, b, .55); c = mix(a, c, .5 - .3 * lush); d = mix(a, d, .4); }
  vec3 o = m < .5 ? mix(b, a, smoothstep(.08, .46, m)) : mix(a, c, smoothstep(.52, .95, m)); if (r.y > .955) o = mix(o, d, .75);
  if (e.kind == ROCK) o *= .66 + .6 * facet.z;
  if (e.kind == ASPHALT) o = mix(a, o, .5);
  /* wheels leave two dark tracks, and the middle between them stays light */
  float side = (way.z * 255. - 127.5) / 24., on = step(.9, way.w), track = on * exp(-pow((abs(side) - .78) / .24, 2.)), middle = on * exp(-pow(side / .34, 2.));
  if (e.kind == SNOW) e.color = o * (.95 + .08 * r.z) * mix(vec3(1.), vec3(.62, .68, .82), max(track, .35 * smoothstep(.85, 1., way.w)));
  else e.color = o * (.90 + .20 * r.z) * (1. - .34 * track + .20 * middle);
  return e;
}`;

/** The smallest width of a ground stroke on the screen, in thousandths of the picture's height. */
const LEAST = 8;

const STROKE = /* glsl */`
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  float s = cellSize(); ivec2 cell = cellId(); vec2 id = vec2(cell); vec4 r = hash4(vec3(id, s * 3.1)); vec2 p = (id + r.xy) * s, uv = onMap(p); if (max(abs(p.x), abs(p.y)) > 79.5) return;
  vec4 land = textureLod(uLand, uv, 0.); if (land.x < -.15) return;
  vec3 P = vec3(p.x, land.x, p.y), E = cameraPosition - P; float dist = length(E), px = s * uPx / dist; if (px * .5 < LEAST * .7 || px > 160.) return;
  vec4 seen = projectionMatrix * viewMatrix * vec4(P, 1.); if (seen.w < -s * 2. || max(abs(seen.x), abs(seen.y)) > seen.w * 1.15 + s * uPx * .004) return;              // outside the picture
  vec3 V = E / dist, N = normalize(vec3(land.y, sqrt(max(1. - land.y * land.y - land.z * land.z, .01)), land.z)); if (dot(N, V) < -.1) return;
  vec4 q = hash4(vec3(id * 1.7, s * 5.3 + 11.)); Earth e = earthAt(p, N, r.z, vec4(r.w, q.y, q.x, q.w)); int kind = e.kind; bool blade = false, flower = false;

  /* L, W: length and width in cells. most: the largest width on the screen. n: the brush. turn: how crooked. */
  float L = 1.9, W = .46, turn = .16, most = 34., n = r.w < .55 ? ${long}. : r.w < .8 ? ${soft}. : ${dry}.;
  if (kind == SNOW) { L = 2.5; W = .60; most = 46.; n = r.w < .55 ? ${soft}. : r.w < .85 ? ${loaded}. : ${knife}.; turn = .22; }
  else if (kind == GRASS) {
    L = 1.5; W = .42; n = r.w < .5 ? ${long}. : r.w < .8 ? ${dry}. : ${loaded}.; turn = .35;
    float bloom = smoothstep(.52, .66, noise(p * .24 + 20.)) * (1. - e.winter) * step(e.road, .75); flower = s < .7 && q.z < .26 * bloom; blade = !flower && s < .4 && q.y < .5;
  }
  else if (kind == ROCK) { L = 1.5; W = .60; most = 40.; n = r.w < .6 ? ${knife}. : ${loaded}.; turn = .16; }
  else if (kind == COBBLE) { L = .95; W = .62; most = 24.; n = r.w < .7 ? ${dab}. : ${knife}.; }
  else if (kind == ASPHALT || kind == DIRT) { if (q.y > .62) return; L = 4.2; W = .56; most = 44.; turn = .05; n = r.w < .5 ? ${soft}. : r.w < .85 ? ${long}. : ${loaded}.; }      // a road is swept in long pulls
  float len = L * s * (kind == COBBLE ? 1. : .45 + 1.15 * q.x), wid = W * s;
  if (flower) { len = wid = .11 + .07 * r.w; n = ${drop}.; }
  if (blade) { len = (1.1 + r.x) * s; wid = .24 * s; n = ${flick}.; }
  if (!flower && !blade) { float along = abs(dot(e.dir, normalize(N.xz + 1e-4))), stretch = 1. / max(N.y, .34); len *= mix(1., stretch, along); wid *= mix(stretch, 1., along); }

  /* a stroke grows when it gets large enough to be seen, and shrinks away when it gets too large */
  float least = flower || blade ? 2.6 : LEAST, wide = wid * uPx / dist, grow = smoothstep(0., .12, wide / least - .7 - .3 * cellRank(cell));
  float much = smoothstep(.8, 1.25, wide / (most * (.7 + .6 * q.w) * mix(1., .72, e.road))); if (grow <= 0. || much >= 1.) return;
  float big = grow * max(1., least / wide) * (1. - much * much); wid *= big; len *= mix(big, 1., .25);

  vec2 dir = spin((q.z - .5) * 2. * turn) * e.dir; vec3 F = N, D = normalize(vec3(dir.x, 0., dir.y) - N * dot(vec3(dir.x, 0., dir.y), N));
  if (blade || flower) {
    float sway = sin(uTime * 1.4 + p.x * .7 + p.y * .4) * .08; D = normalize(vec3((q.x - .5) * .9 + sway, 1., (q.w - .5) * .9)); F = normalize(vec3(V.x, .15, V.z));
    if (blade) P.y += len * .42; else { P.y += .10 + .25 * q.y; F = V; }
  }
  float here = arrived(P, r.x); if (here <= 0.) return;
  float away = (1. - here) * (1. - here); vec3 fly = landing(q, away); D = normalize(D + tumble(q, away));

  vec3 color = e.color;
  if (blade) color *= mix(vec3(.75, .85, .8), vec3(1.35, 1.25, .9), r.w);
  if (flower) { float f = fract(noise(p * .12) * 3. + q.w * .35); color = f < .3 ? vec3(.95, .93, .85) : f < .55 ? vec3(.95, .68, .08) : f < .75 ? vec3(.86, .24, .30) : f < .9 ? vec3(.42, .36, .85) : vec3(.95, .55, .62); }
  float sun = sunAt(P, N); vec3 M = normalize(e.N + (q.xyz - .5) * (kind == SNOW ? .14 : .26));
  vec3 c = tone(fogged(mixed(color, P, M, textureLod(uShade, uv, 0.).rgb, textureLod(uLamps, uv, 0.).rgb, sun, 0.), P)); vC = c; vC2 = turnHue(c, (q.x - .5) * .5, 1.1) * (.86 + .28 * q.y);
  vec3 S; float flip = q.x < .5 ? 1. : -1.;
  place(P + fly, F, D, len / .90, wid / .74, position.xy, blade || flower ? .02 : .025 + .007 / s + .015 * r.w, .10, S);
  relief(P, F, D, S, sun * smoothstep(-.05, .2, dot(N, uSun)), kind == SNOW ? .30 : .1, c);
  vRelief *= vec4(1., flip, 1., flip); vUv = brush(position.xy, n + floor(q.w * 4.), flip); vDry = .30 + .28 * r.y + away * .5 + much * .4;
}`;

const UNDER = /* glsl */`
varying vec3 vP, vN;
void main() {
  /* every stroke of this coat has one color, taken from its middle C */
  vec3 N = normalize(vN), X = normalize(vec3(.8, 0., .6)), Y = normalize(vec3(-.6, 0., .8));
  Coat k = coatAt(mat2(.8, -.6, .6, .8) * vP.xz, 1.5); vec2 o = mat2(.8, .6, -.6, .8) * k.off; vec3 C = vec3(vP.x + o.x, vP.y - dot(o, N.xz) / max(N.y, .3), vP.z + o.y);
  vec2 uv = onMap(C.xz); Earth e = earthAt(C.xz, N, k.id.x, vec4(k.id.yx, k.id.x, k.id.y)); float sun = sunAt(C, N);
  vec3 a = turnHue(e.color, 0., 1.12) * (e.kind == SNOW ? .90 : .74), M = normalize(e.N + (k.id.x - .5) * .16 * X + (k.id.y - .5) * .16 * Y);
  vec3 c = tone(fogged(mixed(a, vP, M, textureLod(uShade, uv, 0.).rgb, textureLod(uLamps, uv, 0.).rgb, sun, 0.), vP)); float h = embossed(k.slope, vP, X, Y, sun); c *= 1. + h * (h > 0. ? .4 : .32);
  gl_FragColor = vec4(mix(paper(vP, N, 1.), c, step(.42, arrived(C, k.id.y))), 1.);
}`;

/** Two maps of the island, north up. land: height and the slope (x and z of the normal). way: direction of the nearest road, how far to its side, and how close. */
function makeMaps({ info, heights }) {
  const { n, size } = info, step = size / n, half = T.DataUtils.toHalfFloat, land = new Uint16Array(n * n * 4), way = new Uint8Array(n * n * 4).fill(128), near = new Float32Array(n * n).fill(99);
  const texture = (data, type) => { const t = new T.DataTexture(data, n, n, T.RGBAFormat, type); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    const a = heights[j * n + Math.max(i - 1, 0)] - heights[j * n + Math.min(i + 1, n - 1)], b = heights[Math.max(j - 1, 0) * n + i] - heights[Math.min(j + 1, n - 1) * n + i], l = Math.hypot(a, 2 * step, b);
    land[k * 4] = half(heights[k]); land[k * 4 + 1] = half(a / l); land[k * 4 + 2] = half(-b / l);
    way[k * 4 + 3] = 0;
  }
  const SHOULDER = 3.2;                                // meters beside a road in which strokes still follow it
  const lay = line => line.forEach((p, i) => {
    const a = line[Math.max(i - 2, 0)], b = line[Math.min(i + 2, line.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    const width = p[3], reach = width + SHOULDER, ci = (p[0] + size / 2) / step, cj = (size / 2 - p[1]) / step, r = Math.ceil(reach / step);
    for (let j = Math.max(0, cj - r | 0); j <= Math.min(n - 1, cj + r); j++) for (let q = Math.max(0, ci - r | 0); q <= Math.min(n - 1, ci + r); q++) {
      const x = (q + .5) * step - size / 2 - p[0], z = size / 2 - (j + .5) * step - p[1], d = Math.hypot(x, z), k = j * n + q;
      if (d >= reach || d - width >= near[k]) continue;
      near[k] = d - width;
      way.set([127.5 + dx * 127, 127.5 + dz * 127, 127.5 + (z * dx - x * dz) * 24, 255 * Math.min(1, Math.max(0, 1 - (d - width) / SHOULDER))], k * 4);
    }
  });
  for (const { line } of Object.values(info.lanes)) lay(line);
  lay(info.road);
  return { land: texture(land, T.HalfFloatType), way: texture(way, T.UnsignedByteType) };
}

const SIZES = [.16, .32, .64, 1.28, 2.56];             // meters from one stroke to the next, one draw call each

export function makeGround({ stage, U, GLSL }) {
  const { land, way } = makeMaps(stage.ground);
  Object.assign(U, { uLand: { value: land }, uWay: { value: way } });
  const strokes = new T.ShaderMaterial({ uniforms: U, vertexShader: `#define LEAST ${LEAST.toFixed(1)}\n${GLSL.LIT}${GLSL.SHADE}${PLACE}${CELL}${EARTH}${STROKE}`, fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true });
  const under = new T.ShaderMaterial({
    uniforms: U, fragmentShader: `${GLSL.LIT}${GLSL.PAPER}${COAT}${EARTH}${UNDER}`,
    vertexShader: 'varying vec3 vP, vN; void main() { vP = position; vP.y -= .03; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
  });
  const field = new Field(strokes, { sizes: SIZES, wide: .5, least: LEAST, low: 0, high: 17, edge: 80 });
  field.group.name = 'ground strokes';
  stage.groundMesh.material = under;
  return { field, dispose() { field.dispose(); for (const thing of [land, way, strokes, under]) thing.dispose(); } };
}
