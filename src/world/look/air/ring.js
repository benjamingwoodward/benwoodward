// The ring on the road at every place of the story. It belongs to the drawing and to the paint at once: a measured circle in light lines, until the
// car drives into it. Then a brush runs around it once, paint and confetti fly up in the colors of the place, and a wave of strokes runs out over the ground.
// Whoever comes back later gets some confetti again.
import * as T from 'three';
import { makeMemory } from '../../memory.js';
import { makeLine } from '../../road.js';
import { story } from '../../story.js';
import { PAINT_LAYER } from '../crowd.js';
import { BRUSH } from '../materials.js';
import { QUAD } from '../strokes.js';
import { AIR, float, makeStrokes } from './dabs.js';

const RADIUS = 3, INNER = 2.68, AXIS = 3.75;           // meters: the bold circle, the fine one inside it, and half the length of the two lines through the middle
const AT_ONCE = 3, SEEN = [40, 54];                    // how many rings are drawn, and between which distances they fade out
const AROUND = 1.5, WAVE = 7;                          // seconds the brush needs, and how far the wave runs, in meters
const BASE = 30, TOP = 18, RIPPLE = 84, STROKES = BASE + TOP + RIPPLE;                         // strokes of the painted ring in two coats, and of the wave
const STEPS = 72, LINES = STEPS * 3 + 6;               // pieces of a circle, and all lines of a ring: two circles, the marks between them, and the middle
const ENTERED = 2.3, LEFT = 12, DROPS = 42;            // the car is in when its middle is this close, and out from here on, in meters. Drops of paint per second
const PAPERS = [80, 36];                               // pieces of confetti: the first time, and later
const GAP = [2.18, .945];                              // where the first ring makes room for the 0, see ages.js: its direction from the right side of the road, and the cosine of half its width

/** Three colors for each place: the ring itself, and two that are mixed in. */
const COLORS = {
  start: ['#f59a76', '#ffd08a', '#8fb6e6'], child: ['#eebb33', '#3f86c8', '#e2563c'], shed: ['#e8692c', '#f0b03e', '#5c9a47'], shop: ['#2f86a8', '#f0b27a', '#e2563c'], hack: ['#e6a92f', '#c2452f', '#7c4c9e'],
  finland: ['#bc3a30', '#fff3ea', '#e89a3a'], run: ['#4fcf9a', '#7c6cc8', '#ffd27a'], pure: ['#4aa6dc', '#c4e8f6', '#2b9390'], redo: ['#e2482c', '#fff3ea', '#f7a552'], top: ['#ffcc66', '#ff9e7a', '#fff3ea'],
};
const bytes = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), ON_SNOW = ['snow', 'cobble'];

/* uRings: the middle of each ring that is drawn, and the seconds since the brush set down (less than 0: not yet). uRingsBy: where it set down, how much of the ring
   can be seen, 1 if it lies in the snow and 2 if it is the first one, and the direction to the right side of the road. uRingInks: three colors for each. */
const RINGS = /* glsl */`
uniform vec4 uRings[${AT_ONCE}], uRingsBy[${AT_ONCE}]; uniform vec3 uRingInks[${AT_ONCE * 3}]; const float TURN = 6.28319;
vec3 onRing(vec4 ring, float a, float r) { vec2 p = ring.xz + vec2(cos(a), sin(a)) * r; return vec3(p.x, max(landAt(p), ring.y - 1.2), p.y); }
/* How long ago the brush came past this direction, in seconds. */
float since(vec4 ring, vec4 by, float a) { return ring.w - fract((a - by.x) / TURN) * ${float(AROUND)}; }
/* Is the 0 there? */
bool taken(vec4 by, float a) { return by.z > 1.5 && cos(a - by.w - ${float(GAP[0])}) > ${float(GAP[1])}; }
`;

const PAINTED = /* glsl */`
void main() {
  gl_Position = vec4(2., 2., 2., 1.); int which = gl_InstanceID / ${STROKES}, n = gl_InstanceID % ${STROKES}; vec4 ring = uRings[which], by = uRingsBy[which];
  if (ring.w < 0. || by.y <= 0.) return;
  vec4 r = hash4(vec3(float(n), ring.xz)); vec3 ink = uRingInks[which * 3], P, D, N; float len, wid, up = 0., kind, spin = 0.;
  if (n < ${BASE + TOP}) {
    bool top = n >= ${BASE}; float k = (top ? float(n - ${BASE}) / ${float(TOP)} : float(n) / ${float(BASE)}) + r.x * .02, a = by.x + k * TURN, grow = smoothstep(0., .26, ring.w - k * ${float(AROUND)}); if (grow <= 0. || taken(by, a + .13)) return;
    len = (top ? .75 + .5 * r.y : .90) * grow; wid = top ? .13 + .08 * r.z : .36; a += len * .5 / ${float(RADIUS)};
    P = onRing(ring, a, ${float(RADIUS)} + (top ? (r.w - .5) * .26 : (r.w - .5) * .06)); D = vec3(-sin(a), 0., cos(a)); kind = top ? ${BRUSH.dry}. : ${BRUSH.loaded}.;
    ink = top && r.x < .55 ? uRingInks[which * 3 + (r.x < .3 ? 1 : 2)] : ink * (.92 + .16 * r.z);
  } else {
    /* the wave: strokes of the ground get up, turn over and lie down again */
    float far = ${float(RADIUS)} + .5 + ${float(WAVE)} * sqrt(r.x), a = r.y * TURN, u = (ring.w - ${float(AROUND * .75)} - (far - 3.) / 7.5) / (.6 + .4 * r.z);
    if (u <= 0. || u >= 1.) return;
    float high = sin(u * 3.14159); P = onRing(ring, a, far); up = high * (.25 + .5 * r.w); spin = u * 3.14159 * (r.z < .5 ? 1. : -1.); D = vec3(cos(a + r.w * 2.), 0., sin(a + r.w * 2.));
    len = (.45 + .4 * r.z) * sqrt(high); wid = len * .34; kind = ${BRUSH.dab}.; float rest = 1. - (far - 3.) / ${float(WAVE + .5)};
    ink = mix(textureLod(uColor, onIsland(P.xz), 0.).rgb, uRingInks[which * 3 + int(r.w * 2.99)], .35 + .55 * rest);
  }
  vec2 slope = textureLod(uLand, onIsland(P.xz), 0.).yz; N = normalize(vec3(slope.x, 1., slope.y)); D = normalize(D - N * dot(D, N)); vec3 S = cross(N, D);
  N = normalize(N * cos(spin) + S * sin(spin)); float dist = distance(P, cameraPosition), flip = r.z < .5 ? 1. : -1.;
  len *= by.y; wid *= by.y; P += vec3(0., .055 + up, 0.);
  Stroke k = Stroke(P, N, D, vec3(0.), len, wid, .06, kind + floor(r.x * 4.), 0., .15, 0., 0., ink, vec3(1.), lampsAt(P), r);
  place(P, N, D, len / .90, wid / .74, position.xy, k.lift, .04, k.S); if (leads()) { shade(k, 0.); vDry = .28; } vUv = brush(position.xy, k.brush, flip);
  vRelief *= vec4(1., flip, 1., flip);
}`;

const DRAWN = /* glsl */`
uniform vec3 uLine; varying vec4 vRibbon, vInk;
void main() {
  gl_Position = vec4(2., 2., 2., 1.); int which = gl_InstanceID / ${LINES}, n = gl_InstanceID % ${LINES}, part = n / ${STEPS}, i = n % ${STEPS};
  vec4 ring = uRings[which], by = uRingsBy[which]; if (by.y <= 0.) return;
  float a = float(i) / ${float(STEPS)} * TURN, b = a + TURN / ${float(STEPS)}, wide = 1.5, strong = 1., mark = i % 9 == 0 ? .60 : i % 3 == 0 ? .26 : .13; vec3 A, B;
  if (part < 3 && taken(by, (a + b) * .5)) return;
  if (part == 0) { A = onRing(ring, a, ${float(RADIUS)}); B = onRing(ring, b, ${float(RADIUS)}); wide = 2.6; }
  else if (part == 1) { A = onRing(ring, a, ${float(INNER)}); B = onRing(ring, b, ${float(INNER)}); strong = .55; }
  else if (part == 2) { A = onRing(ring, a, ${float(RADIUS)} + (i % 9 == 0 ? .28 : 0.)); B = onRing(ring, a, ${float(RADIUS)} - mark); strong = i % 9 == 0 ? .95 : .6; }
  else { a = by.w + float(i % 2) * 1.5708; bool middle = i > 3; float side = i % 4 < 2 ? 1. : -1.; A = onRing(ring, a, middle ? -.16 : .3 * side);
    B = onRing(ring, a, middle ? .16 : ${float(AXIS)} * side); strong = middle ? .9 : .42; }

  /* where the brush was, only a trace of the line is left. Until then a little light runs around the circle */
  float gone = ring.w < 0. ? 0. : smoothstep(-.05, .25, since(ring, by, a)), gleam = uCalm > .5 ? 0. : pow(max(cos(a - uTime * .9 - ring.x), 0.), 24.);
  if (part == 3 && ring.w >= 0.) gone = smoothstep(${float(AROUND * .6)}, ${float(AROUND * 1.3)}, ring.w);
  strong *= by.y * mix(1. + (part == 0 ? .5 * gleam : 0.), .16, gone); if (strong < .01) return;

  vec4 p = projectionMatrix * viewMatrix * vec4(A + vec3(0., .09, 0.), 1.), q = projectionMatrix * viewMatrix * vec4(B + vec3(0., .09, 0.), 1.); if (min(p.w, q.w) < .5) return;
  vec2 view = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.), along = normalize((q.xy / q.w - p.xy / p.w) * view + 1e-6); vec4 c = position.x < 0. ? p : q;
  /* in thousandths of the picture's height, but never thinner than a pixel */
  float half_ = max(max(wide * .5, wide * .011 * uPx / c.w * .5), .55 * uPixel), halo = half_ + 5.;
  c.xy += (vec2(-along.y, along.x) * position.y * 2. * halo + along * position.x * 2. * half_) / view * .002 * c.w;
  c.z = (projectionMatrix * vec4(0., 0., -c.w * .985 + .03, 1.)).z / (c.w * .985 - .03) * c.w; gl_Position = c;
  vInk = vec4(mix(uLine * 1.12, vec3(1.35, .66, .20), float(by.z == 1.)), min(strong, 1.6));
  vRibbon = vec4(position.y * 2. * halo, half_, float(part == 3 && i < 4), length((position.x < 0. ? A : B) - ring.xyz));
}`;
const LINE = /* glsl */`
varying vec4 vRibbon, vInk; uniform float uPixel;
void main() {
  float away = abs(vRibbon.x), core = clamp((vRibbon.y - away) / uPixel + .5, 0., 1.), glow = exp(-away * away * .10) * .22, a = vInk.a;
  if (vRibbon.z > .5) { float f = fract(vRibbon.w / .62); a *= max(step(f, .62), step(.76, f) * step(f, .86)); }                                                 /* dash, dot, dash */
  a = min(a, 1.); gl_FragColor = vec4(vInk.rgb * max(vInk.a, 1.) * (core * a + glow * a), core * a * .92);
}`;

/** The rings are drawn into `group`. spray: throws the drops of paint, see spray.js. */
export function makeRings(kit, spray) {
  const { U, GLSL } = kit, { info } = kit.stage.ground, line = makeLine(info.road, info.surface), before = makeMemory('island-reached').recall() ?? [], vectors = (n, Type) => ({ value: Array.from({ length: n }, () => new Type()) });
  Object.assign(U, { uRings: vectors(AT_ONCE, T.Vector4), uRingsBy: vectors(AT_ONCE, T.Vector4), uRingInks: vectors(AT_ONCE * 3, T.Vector3) });
  const rings = story.map(({ id, s }, i) => {
    const { x, y, z, yaw } = line.at(s);
    return { x, y, z, yaw, form: i ? +ON_SNOW.includes(line.kind(s)) : 2, inks: COLORS[id].map(bytes), begun: before.includes(id) ? -1e3 : null, inside: false, from: 0, away: 0 };
  }), order = [...rings];

  const painted = makeStrokes(kit, { name: 'painted rings', count: STROKES * AT_ONCE, vertex: RINGS + PAINTED });
  const drawn = new T.Mesh(new T.InstancedBufferGeometry(), new T.ShaderMaterial({
    uniforms: U, vertexShader: GLSL.LIT + AIR + RINGS + DRAWN, fragmentShader: LINE, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
  })), group = new T.Group();
  drawn.geometry.index = QUAD.index.clone();
  drawn.geometry.setAttribute('position', QUAD.attributes.position.clone());
  drawn.geometry.instanceCount = LINES * AT_ONCE;
  Object.assign(drawn, { name: 'drawn rings', frustumCulled: false, renderOrder: 4 });
  drawn.layers.set(PAINT_LAYER);
  group.add(painted, drawn);
  let owed = 0;

  return {
    group,
    update({ camera: { position }, time, dt, calm, car }) {
      for (const ring of rings) {
        ring.away = Math.hypot(position.x - ring.x, position.y - ring.y, position.z - ring.z);
        if (!car) continue;
        const near = Math.hypot(car.x - ring.x, car.z - ring.z);
        if (near > LEFT) ring.inside = false;
        if (ring.inside || near > ENTERED || car.carried || Math.abs(car.speed) < .5 || Math.abs(car.y - ring.y) > 2) continue;
        ring.inside = true;
        spray.burst('confetti', PAPERS[+(ring.begun !== null)], { x: ring.x, y: ring.y + .4, z: ring.z }, { wide: RADIUS, out: 1.2, up: 9, colors: ring.inks });
        if (ring.begun !== null) continue;
        ring.from = Math.atan2(car.z - ring.z, car.x - ring.x);
        ring.begun = calm ? time - 60 : time;
      }
      for (let i = 1; i < order.length; i++) for (let k = i; k && order[k].away < order[k - 1].away; k--) { const nearer = order[k]; order[k] = order[k - 1]; order[k - 1] = nearer; }
      for (let i = 0; i < AT_ONCE; i++) {
        const { x, y, z, yaw, away, begun, from, form, inks } = order[i], t = Math.min(Math.max((SEEN[1] - away) / (SEEN[1] - SEEN[0]), 0), 1);
        U.uRings.value[i].set(x, y, z, begun === null ? -1 : time - begun);
        U.uRingsBy.value[i].set(from, t * t * (3 - 2 * t), form, -yaw);
        inks.forEach(([r, g, b], k) => U.uRingInks.value[i * 3 + k].set(r / 255, g / 255, b / 255));
      }
      // Drops fly off the brush while it runs around
      const { x, y, z, begun, from, inks } = order[0], gone = begun === null ? AROUND : time - begun;
      if (gone >= AROUND) return;
      for (owed += DROPS * dt; owed >= 1; owed--) {
        const a = from + gone / AROUND * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), out = .6 + Math.random() * 1.2, on = 1.2 + Math.random();
        spray.put('paint', x + c * RADIUS, y + .15, z + s * RADIUS, c * out - s * on, 2 + Math.random() * 2.4, s * out + c * on, inks[Math.random() < .5 ? 0 : 1 + (Math.random() * 2 | 0)]);
      }
    },
  };
}
