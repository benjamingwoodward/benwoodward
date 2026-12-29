// The ground: snow, grass, rock, dirt, asphalt, cobbles and sand, each painted in its own way. Strokes run along the height lines and along the road.
// See earth.js for what lies where.
import * as T from 'three';
import { GUSTS } from './air/wind.js';
import { DAB } from './brushes.js';
import { EARTH, makeEarth } from './earth.js';
import { RISEN } from './drawing/rise.js';
import { CELL, define, Field } from './field.js';
import { BRUSH, TILE } from './materials.js';
import { CORNER } from './shapes.js';
import { PLACE } from './strokes.js';
import { ALONG, LAP } from './survey.js';
import { PATCH_COUNT, PRECISION } from '../patches.js';
import { STRATA } from './strata.js';
import { COAT } from './under.js';
import { WET, WET_COAT } from './wet.js';

const { long, loaded, soft, dry, dab, knife, flick, drop } = BRUSH;

/** The smallest width of a ground stroke on the screen, in thousandths of the picture's height: on the road, and from high above. */
const LEAST = 8, ABOVE = 5;
/** How many strokes of one size may lie on each other, and how far they stand up toward the eye. */
const LAYERS = 1.15, LEAN = .10;
/** No stroke is wider than this, in meters, and none is longer than what is written here for its material.
    Seen from far away the largest ones would be planks. */
const BROAD = 1.25, LONG = { grass: 3.4, rock: 2.6, dirt: 6, asphalt: 6, cobble: 1.8, snow: 4.6, sand: 3.6 };
/** Which share of the small strokes stays away where nothing happens (see busy in earth.js).
    A field of snow is a few broad pulls, and small ones only gather here and there. */
const CALM = { grass: .35, rock: 0, dirt: .5, asphalt: .6, cobble: 0, snow: .85, sand: .6 };

const list = numbers => `float[7](${Object.values(numbers).map(v => v.toFixed(2)).join(', ')})`;
const STROKE = /* glsl */`
#define LEAST mix(${LEAST.toFixed(1)}, ${ABOVE.toFixed(1)}, uAir)
const float LONG[7] = ${list(LONG)}, CALM[7] = ${list(CALM)};
/* How far a stroke may run from P along D: until the land falls away under it or rises above it. The first step is right for a round hill, the second one for an edge. */
float held(vec3 P, vec3 D, float far, float loose) {
  for (int i = 0; i < 2; i++) {
    vec3 E = P + D * far; float gap = abs(E.y - textureLod(uLand, onMap(E.xz), 0.).x) / loose;
    if (gap > 1.) far *= i == 0 ? inversesqrt(gap) : 1. / gap;
  }
  return far;
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  float s = cellSize(); ivec2 cell = cellId(); vec2 id = vec2(cell); vec4 r = hash4(vec3(id, s * 3.1));
  vec2 p = (id + r.xy) * s, uv = onMap(p); if (max(abs(p.x), abs(p.y)) > uIsland * .5 - .5) return;
  vec4 land = textureLod(uLand, uv, 0.); if (land.x < -.15) return;
  // a stroke has the light of its middle. Under a house that is a deep shadow, and its end would bring it out into the sun
  if (land.w > .5) return;
  vec3 P = vec3(p.x, land.x, p.y), O = P, E = cameraPosition - P; float dist = length(E), px = s * uPx / dist; if (px * .5 < LEAST * uThin * .7 || px > 160.) return;
  // outside the picture
  vec4 seen = projectionMatrix * viewMatrix * vec4(P, 1.); if (seen.w < -s * 2. || max(abs(seen.x), abs(seen.y)) > seen.w * 1.15 + s * uPx * .004) return;
  vec3 V = E / dist, N = normalize(vec3(land.y, sqrt(max(1. - land.y * land.y - land.z * land.z, .01)), land.z));
  float facing = dot(N, V), rank = cellRank(cell); if (facing < -.1 || rank > enough(.59, facing, LEAN, LAYERS) * 1.15) return;
  vec4 q = hash4(vec3(id * 1.7, s * 5.3 + 11.)); Earth e = earthAt(p); int kind = e.kind; bool blade = false, flower = false;
  /* a wall is steeper than 45 degrees, and from 35 on it begins to be one. */
  float wall = kind == ROCK ? smoothstep(.82, .707, N.y) : 0.;

  // steep slopes have rocks of their own in front of them
  if (N.y < .7 && (kind == ROCK || kind == SNOW) && q.y > .5) return;
  /* L, W: length and width in cells. most: the largest width on the screen. n: the brush. turn: how crooked. */
  float L = 1.9, W = .46, turn = .16, most = 34., n = r.w < .55 ? ${long}. : r.w < .8 ? ${soft}. : ${dry}.;
  if (kind == SNOW) { L = 2.5; W = .60; most = 46.; n = r.w < .55 ? ${soft}. : r.w < .85 ? ${loaded}. : ${knife}.; turn = .22; }
  else if (kind == GRASS) {
    L = 1.5; W = .42; n = r.w < .5 ? ${long}. : r.w < .8 ? ${dry}. : ${loaded}.; turn = .35;
    float bloom = smoothstep(.52, .66, noise(p * .24 + 20.)) * (1. - e.frost) * step(e.road, .75);
    flower = s < .7 && q.z < .26 * bloom; blade = !flower && s < .4 && q.y < mix(.5, .2, e.frost);
  }
  else if (kind == ROCK) { L = mix(1.2, 1.9, wall); W = mix(.60, .46, wall); most = mix(26., 14., wall); n = r.w < mix(.7, .35, wall) ? ${knife}. : r.w < .8 ? ${loaded}. : ${long}.; turn = .30 * (1. - wall); }      // short broad slabs, and long pulls down a wall
  else if (kind == COBBLE) { L = .95; W = .62; most = 24.; n = r.w < .7 ? ${dab}. : ${knife}.; }
  // a road is swept in long pulls
  else if (kind == ASPHALT || kind == DIRT) {
    if (q.y > .62) return; L = 4.2; W = .56; most = 44.; turn = .05; n = r.w < .5 ? ${soft}. : r.w < .85 ? ${long}. : ${loaded}.;
  }
  // a few long pulls between many short ones
  float len = L * s * (kind == COBBLE ? 1. : kind == ROCK ? .7 + .6 * q.x : q.x > .78 ? 1.9 : .45 + 1.1 * q.x), wid = W * s;
  if (flower) { len = wid = .11 + .07 * r.w; n = ${drop}.; }
  if (blade) { len = (1.1 + r.x) * s; wid = .24 * s; n = ${flick}.; }
  if (!flower && !blade) {
    float along = abs(dot(e.dir, normalize(N.xz + 1e-4))), stretch = 1. / max(N.y, .34); len *= mix(1., stretch, along);
    wid *= mix(stretch, 1., along);
  }

  /* a stroke grows when it gets large enough to be seen, and shrinks away when it gets too large */
  float share = flower || blade ? 1. : enough(L * W, facing, LEAN, LAYERS), much,
    big = fit(wid * uPx / dist, flower || blade ? 2.6 : LEAST, most * mix(1., .72, e.road), share, rank, q.w, much);
  if (!blade && !flower) big *= smoothstep(-.12, 0., r.z - CALM[kind] * (1. - e.busy) * smoothstep(2.6, 1.4, wid * uPx / (dist * LEAST * uThin)));
  if (big <= 0.) return;
  wid = min(wid * big, BROAD); len = min(len * mix(big, 1., .25), LONG[kind] * (1. + .5 * wall));

  float blown = kind == GRASS ? gust(p) * (1. - .6 * e.frost) : 0.;
  vec2 dir = spin((q.z - .5) * 2. * turn) * e.dir; vec3 F = N, D = normalize(vec3(dir.x, 0., dir.y) - N * dot(vec3(dir.x, 0., dir.y), N)); D = normalize(D + cross(N, D) * (q.z - .5) * .42 * wall);              // 12 degrees to each side, on the wall itself
  if (blade || flower) {
    vec2 blow = WINDWARD * ((blade ? .75 : .30) * blown + sin(uTime * 1.4 + p.x * .7 + p.y * .4) * (.08 + .10 * blown)); D = normalize(vec3((q.x - .5) * .9 + blow.x, 1., (q.w - .5) * .9 + blow.y));
    F = normalize(vec3(V.x, .15, V.z));
    if (blade) P += D * len * .42; else { P.y += .10 + .25 * q.y; F = V; }
  }
  else if (len > .6) {
    float loose = (.06 + .12 * wid) / max(N.y, .2), a = held(P, -D, len * .5, loose), b = held(P, D, len * .5, loose); P += D * (b - a) * .5;
    len = a + b;
    // where a shadow begins a long stroke ends, or the shadow would have long teeth
    if (len > .9 && dist < 45.) {
      float lit = sunOn(O, N); vec2 ends = vec2(len * .5);
      for (int i = 0; i < 2; i++) {
        if (abs(sunOn(P - D * ends.x, N) - lit) > .5) ends.x *= .5;
        if (abs(sunOn(P + D * ends.y, N) - lit) > .5) ends.y *= .5;
      }
      P += D * (ends.y - ends.x) * .5; len = ends.x + ends.y;
    }
    wid = min(wid, len * 1.1);
  }
  float here = arrived(P, r.x); if (here <= 0.) return;
  float away = (1. - here) * (1. - here); vec3 fly = landing(q, away); D = normalize(D + tumble(q, away)); float shown = modest(P + fly, away); if (shown < .02) return; len *= shown; wid *= shown;

  vec3 S; float flip = q.x < .5 ? 1. : -1.; n += floor(q.w * 4.); vec2 k = corner(position.xy, n, flip);
  /* a corner that hangs in the air comes down to the ground, for example at the edge of a quay */
  vec3 A = P + D * len / .90 * k.x + cross(N, D) * wid / .74 * k.y; if (!blade && !flower) fly -= mix(vec3(0., 1., 0.), N * N.y, wall) * max(A.y - textureLod(uLand, onMap(A.xz), 0.).x - .12 / max(N.y, .2), 0.);
  place(P + fly, F, D, len / .90, wid / .74, k, blade || flower ? .02 : .025 + .007 / s + .015 * r.w, LEAN, S); vUv = brush(k, n, flip);
  if (!leads()) return;

  vec3 color = e.color; bool road = kind == ASPHALT || kind == DIRT;
  if (blade) color *= mix(vec3(.75, .85, .8), vec3(1.35, 1.25, .9), r.w);
  color *= 1. + (blade ? .60 : .24) * blown;                                 // grass that lies down shows its pale side
  if (flower) {
    float f = fract(noise(p * .12) * 3. + q.w * .35);
    color = f < .3 ? vec3(.95, .93, .85) : f < .55 ? vec3(.95, .68, .08) : f < .75 ? vec3(.86, .24, .30) : f < .9 ? vec3(.42, .36, .85) : vec3(.95, .55, .62);
  }
  // color and light are those of O: the stroke may have moved since, and on a slope into the ground or under a wall
  float sun = sunAt(O, N); vec3 M = normalize(e.N + (q.xyz - .5) * (kind == SNOW ? .08 : road ? .14 : .26 - .09 * wall));
  vec3 c = mixed(color, P, M, textureLod(uShade, uv, 0.).rgb, textureLod(uLamps, uv, 0.).rgb, sun, 0.); float wet = wetness(kind, e.road);
  if (wet > .01) { float pool = puddle(p); wet *= mix(.4, 1., pool); vec4 m = mirroredOn(P, V, q, pool); c = c * (1. - .42 * wet) * (1. - m.a * wet) + m.rgb * wet; }
  c = tone(fogged(c, P)); vC = c;
  vC2 = kind == SNOW ? turnHue(c, (q.x - .5) * .2, 1.06) * (.95 + .09 * q.y)
    : road ? turnHue(c, (q.x - .5) * .3, 1.08) * (.92 + .16 * q.y) : turnHue(c, (q.x - .5) * (.5 - .17 * wall), 1.1) * (.86 + .28 * q.y + wall * .1 * (.5 - q.y));
  relief(P, F, D, S, sun * smoothstep(-.05, .2, dot(N, uSun)), (kind == SNOW ? .30 : .1) + .5 * wet, c);
  vRelief *= vec4(1., flip, 1., flip); vDry = .30 + .28 * r.y + away * .5 + much * .4;
}`;

const PULL = [ALONG, 1.5];                             // the strokes of the coat on a road are this much larger than those of under.js, along and across

/* What changes slowly from place to place is worked out at the corners of the ground, not in every pixel: the haze, the studio light,
   the shadows of the clouds (vSlow.x), and whether all paint here is dry (vSlow.y). */
const SLOW = 'varying vec3 vP, vN, vStudio; varying vec4 vHaze; varying vec2 vSlow;';
const CORNERS = /* glsl */`${RISEN}${SLOW}
attribute vec4 collapse; attribute vec3 slope;
uniform float uRelief[${PATCH_COUNT}];
void main() {
  float weight = uRelief[int(collapse.w)];
  vP = position + collapse.xyz * (weight / ${PRECISION}.); vP.y -= .03;
  vN = mix(normal, slope, weight); gl_Position = projectionMatrix * viewMatrix * vec4(risen(vP, 0.), 1.);
  vHaze = hazeAt(vP); vStudio = studioAt(vP); vSlow = vec2(pools(vP.xz), settled(vP));
}`;
const UNDER = /* glsl */`${SLOW}${STRATA} uniform sampler2D uRun;
/* m: meters along and across the strokes. dx, dy: how that changes from pixel to pixel. */
Coat coatAlong(vec2 m, vec2 size, vec2 dx, vec2 dy) {
  vec2 tile = TILE * size, q = m / tile; vec4 a = strokeAt(q, dx / tile, dy / tile), b = textureGrad(uCoatB, q, dx / tile, dy / tile);
  return Coat((a.rg - .5) * .25 * tile, a.ba, b.rg * 2. - 1., b.b);
}
/* Every stroke of this coat has one color, taken from its middle C. But these strokes are long, so every half meter asks for the sun on its own. Otherwise shadows would have long teeth. */
vec3 painted(vec3 N, vec3 X, vec3 Y, Coat k, vec3 C) {
  vec2 uv = onMap(C.xz); Earth e = earthAt(C.xz); float along = (floor((4. * k.off.y * k.off.y - k.off.x) / .54) + .5) * .54;
  float sun = sunOn(C + vec3(X.x, -dot(X.xz, N.xz) / max(N.y, .3), X.z) * along, N) * vSlow.x;
  vec3 a = richer(e.color, 1.12) * (e.kind == SNOW ? .90 : .74), M = normalize(e.N + (k.id.x - .5) * .16 * X + (k.id.y - .5) * .16 * Y);
  if (e.kind == ROCK) a = mineral(a, vP + (C - vP) * .12, N);
  if (e.kind == GRASS) a *= 1. + .20 * gust(C.xz) * (1. - .6 * e.frost);
  float h = embossed(k.slope, vStudio, X, Y, sun);
  float wet = wetness(e.kind, e.road); vec3 c = mixed(a, vP, M, textureLod(uShade, uv, 0.).rgb, textureLod(uLamps, uv, 0.).rgb, sun, 0.);
  if (wet > .01) { float pool = puddle(C.xz); wet *= mix(.4, 1., pool); c *= 1. - .42 * wet; if (uSheen > 0.) { vec4 m = mirroredOn(C, normalize(cameraPosition - C), vec4(k.id, k.id.yx), pool); c = c * (1. - m.a * wet) + m.rgb * wet; } }
  return tone(c * vHaze.a + vHaze.rgb) * (1. + h * (h > 0. ? .4 : .32));
}
void main() {
  vec3 N = normalize(vN), c = vec3(0.); vec2 p = vP.xz, dx = dFdx(p), dy = dFdy(p), size, d, o;
  vec2 heightDelta = vec2(dFdx(vP.y), dFdy(vP.y));
  vec4 way = textureLod(uWay, onMap(p), 0.); mat2 A; Coat k; bool road = false;
  if (way.w > 0.) {
    vec2 run = textureLod(uRun, onMap(p), 0.).xy; size = vec2(${PULL.map(v => v.toFixed(1)).join(', ')});
    d = normalize(way.xy * 2. - 1. + 1e-4); A = mat2(d.x, -d.y, d.y, d.x);
    // the middle of the stroke decides
    k = coatAlong(vec2(atan(run.y, run.x) * ${(LAP / 2 / Math.PI).toFixed(5)}, (way.z * 255. - 127.5) / 24.), size, A * dx, A * dy);
    o = k.off * A; road = textureLod(uWay, onMap(p + o), 0.).w > .4;
  }
  if (!road) {
    size = vec2(1.5);
    d = vec2(.8, .6); A = mat2(d.x, -d.y, d.y, d.x);
    k = coatAlong(A * p, size, A * dx, A * dy);
    o = k.off * A;
    // Break up the stretched coat on upright walls. Keep the base colour
    // close to the sample so brush marks never spill over a cliff edge.
    if (N.y < .76) {
      float wall = 1. - smoothstep(.24, .76, N.y);
      vec2 face = vec2(dot(p, vec2(.806,-.592)), vP.y + dot(p,vec2(.11,.21)));
      Coat chips = coatAlong(face, vec2(1.31, 1.55), vec2(dot(dx, vec2(.806,-.592)), heightDelta.x + dot(dx, vec2(.11,.21))),
                             vec2(dot(dy, vec2(.806,-.592)), heightDelta.y + dot(dy, vec2(.11,.21))));
      k.slope = mix(k.slope, chips.slope, wall);
      k.id = mix(k.id, chips.id, wall);
      o *= 1. - .75 * wall;
    }
  }
  vec3 X = vec3(d.x, 0., d.y), Y = vec3(-d.y, 0., d.x), C = vec3(p.x + o.x, vP.y - dot(o, N.xz) / max(N.y, .3), p.y + o.y);
  float here = coated(vSlow.y > .99, C, k.id.y, -k.off / (size * vec2(.4, .1)));
  if (here < 1.) c = paper(vP, N, 1.);
  if (here > 0.) c = mix(c, painted(N, X, Y, k, C), here);
  gl_FragColor = vec4(c, 1.);
}`;

const SIZES = [.16, .32, .64, 1.28, 2.56];             // meters from one stroke to the next, one draw call each

export async function makeGround(kit) {
  const { stage, U, GLSL } = kit;
  const earth = await makeEarth(kit);
  const strokes = new T.ShaderMaterial({ uniforms: U, vertexShader: `${define({ LAYERS, LEAN, BROAD })}${GLSL.LIT}${GLSL.SHADE}${PLACE}${CORNER}${CELL}${EARTH}${WET}${GUSTS}${STROKE}`,
    fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true });
  U.uRelief = { value: stage.ground.blends };
  const under = new T.ShaderMaterial({
    uniforms: U, fragmentShader: `${define({ TILE })}${GLSL.LIT}${GLSL.PAPER}${COAT}${EARTH}${WET_COAT}${GUSTS}${UNDER}`,
    vertexShader: GLSL.LIT + CORNERS,
  });
  const field = new Field(strokes, { sizes: SIZES, wide: .5, least: LEAST, low: 0, high: stage.ground.info.hhi, edge: stage.ground.info.size / 2, land: stage.ground, behind: stage.sight.behind });
  field.group.name = 'ground strokes';
  stage.groundMesh.material = under;
  return {
    field,
    update(camera, px, arrival) { field.least = T.MathUtils.lerp(LEAST, ABOVE, U.uAir.value); field.update(camera, px, arrival); },
    dispose() { field.dispose(); for (const thing of [earth, strokes, under]) thing.dispose(); },
  };
}
