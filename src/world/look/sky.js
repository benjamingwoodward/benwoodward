// The sky: strokes on a sphere around the viewer. What each sky looks like is composed in skies.js, here it is drawn.
// While one light of the day turns into the next, the new sky is painted over the old one, stroke by stroke: a clearer or darker one comes down from
// above, a burning one climbs up from the horizon where the sun is. So the sky is a picture at every moment of the way. Stars, moon and northern lights are in air/.
import * as T from 'three';
import { OVERCAST } from './air/storm.js';
import { APART, AT_DEPTH, DEPTH, LAYERS } from './beyond.js';
import { DAB } from './brushes.js';
import { MOON } from './hours.js';
import { exactly } from './pigment.js';
import { cut, showSectors } from './sectors.js';
import { composeSky, FROM_ABOVE } from './skies.js';
import { CORNER } from './shapes.js';
import { PLACE } from './strokes.js';
import { WATER } from './water.js';

const BEYOND = 1.3;                                    // how far out a stroke may have its middle. 1 is the edge of the picture

/** The plain sky as a function. Angles in radians: x around the horizon, y up. uSky: see hours.js. */
export const HEAVEN = /* glsl */`
${OVERCAST}
uniform vec3 uSky[7];
vec2 angles(vec3 d) { return vec2(atan(d.z, d.x), asin(clamp(d.y, -1., 1.))); }
vec3 toward(vec2 a) { return vec3(cos(a.x) * cos(a.y), sin(a.y), sin(a.x) * cos(a.y)); }
vec3 rising(vec3 a, vec3 b, vec3 c, vec3 d, vec3 e, float up) {
  return mix(mix(mix(mix(a, b, smoothstep(-.01, .065, up)), c, smoothstep(.05, .15, up)), d, smoothstep(.13, .29, up)), e, smoothstep(.27, .62, up));
}
vec3 aroundSun(vec2 a) { vec3 d = toward(a); float s = max(dot(normalize(vec3(d.x, d.y * .6, d.z)), uSun), 0.); return uSunC * (pow(s, 40.) * .20 + pow(s, 700.) * 1.2); }
vec3 heaven(vec2 a) { return rising(uSky[0], uSky[1], uSky[2], uSky[3], uSky[4], a.y) + aroundSun(a); }
/* 1: closed strokes, 0: none. They end where wash() in clouds.js stops, and above that there is only the coat under them */
float skyPaint(vec2 a) { return clamp(1.10 - smoothstep(.56, .72, a.y + (noise(vec2(cos(a.x), sin(a.x)) * 5. + a.y * 7.) - .5) * .22), 0., 1.); }
`;

/* uSkies: the number of the old sky, of the new one, and how much of the new one is there. uComes: where its sun is around the horizon, and 1 if it comes from above */
const TURN = /* glsl */`
uniform vec3 uSkies; uniform vec2 uComes;
/* When the new sky reaches a point, from 0 to 1. r: a random number */
float turnOf(vec2 a, float r) {
  float up = smoothstep(-.03, .30, a.y), aside = .5 - .5 * cos(a.x - uComes.x), o = mix(up, aside, .3);
  return mix(mix(o, 1. - o, uComes.y), r, .08);
}
/* How far the new sky has come */
float tideOf(float much) { return smoothstep(0., .8, much) * 1.1; }
`;

/* The paper behind it: compass and height angles, and circles around the sun, until a thin coat of the sky covers them.
   uCoats: five colors of the old sky and five of the new one. The coat turns where the strokes on it do, and meets in the same color there. */
const PAGE = /* glsl */`
uniform vec3 uCoats[10];
varying vec3 vD;
vec3 coat(vec2 a) {
  vec3 c = rising(uCoats[0], uCoats[1], uCoats[2], uCoats[3], uCoats[4], a.y);
  if (uSkies.z > 0.) {
    float tide = tideOf(uSkies.z), there = tide - turnOf(a, noise(a * 9.)), ripe = max(smoothstep(0., .45, abs(there)), there < 0. ? smoothstep(.35, 0., tide) : smoothstep(.75, 1.1, tide));
    c = mix(c, rising(uCoats[5], uCoats[6], uCoats[7], uCoats[8], uCoats[9], a.y), smoothstep(.02, .10, there));
    c = mix(rising(uSky[0], uSky[1], uSky[2], uSky[3], uSky[4], a.y), c, .25 + .75 * ripe);
  }
  return c + aroundSun(a);
}
float line(float x, float w) { return 1. - smoothstep(w * .5, w * .5 + 1., abs(x) / max(fwidth(x), 1e-6)); }
void main() {
  vec3 d = normalize(vD); vec2 a = angles(d), g = a * 57.29578;
  float ink = (rule(g.x, .5) + rule(g.y, .5)) * .07 + (rule(g.x / 5., .9) + rule(g.y / 5., .9)) * .20, o = acos(clamp(dot(d, uSun), -1., 1.)) * 57.29578;
  ink += rule(o / 10., 1.) * .42 * step(2., o) + line(o - 3., 1.4) * .7;
  vec3 flatly = uSheet > 0. ? fromScreen(sheet(0.)) : vec3(0.);                 // from the air sky and open sea belong to the sheet of the page, too
  vec3 sheet = mix(uPaper * (.80 + .22 * noise(g * .5) + .10 * noise(g * 6.)) + uLine * ink * .55, flatly, uSheet),
    c = mix(sheet, overcast(tone(coat(a)), d) * (.95 + .10 * noise(d.xz / (abs(d.y) + .35) * 5.)), skyArrived(d, 1.));
  // the sea behind everything that is drawn as water
  if (d.y < 0.) { vec3 P = cameraPosition + d * abs(cameraPosition.y) / max(-d.y, 1e-4); c = mix(mix(uPaper * .64, flatly, uSheet), openSea(P, vec4(.5)), arrived(P, 1.)); }
  gl_FragColor = vec4(c, 1.);
}`;

/* The sky is painted after everything that stands in front of it, and its topmost strokes come first. So hardly any paint is wasted on what nobody sees.
   aSpot: angles, length, width. aWay: direction, brush + 32 * how many strokes lie on this one, dryness (and 1 more if it comes late), and the
   number of the sky with a random number behind the point. aTint: color, and how strongly it shines (1/4 is normal). Moon, stars and northern lights hang in front of it, see air/ and beyond.js. */
const STROKE = /* glsl */`
attribute vec4 aSpot, aWay, aTint;
${AT_DEPTH}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  vec2 a = aSpot.xy, reach = vec2(cos(aWay.x) / max(cos(a.y), .2), sin(aWay.x)) * aSpot.z; float r = fract(aWay.w), hour = floor(aWay.w);
  float one = turnOf(a + reach, r), two = turnOf(a - reach, r), first = min(one, two), last = max(one, two), start = one < two ? 1. : -1.;
  // tide: how far the new sky has come. Its strokes are pulled along with the border, beginning at the end (start) that comes first.
  // An old stroke leaves as soon as all of it is covered
  float tide = tideOf(uSkies.z), mine = 0., whole = 1.;
  float ripe = 1.;                                     // near the border both skies meet in one color, so that no stroke stands out like a hole
  if (hour == uSkies.y) { mine = tide - first; whole = clamp(mine / max(last - first, 1e-4), 0., 1.); ripe = max(smoothstep(0., .45, mine), smoothstep(.75, 1.1, tide)); }
  else if (hour == uSkies.x) { mine = last + .1 - tide; ripe = max(smoothstep(.1, .55, mine), smoothstep(.35, 0., tide)); }
  if (mine <= 0. || whole < .12) return;
  vec3 d = toward(a); vec4 seen = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.); if (seen.w < 0. || max(abs(seen.x), abs(seen.y)) > seen.w * ${BEYOND}) return;
  float full = skyPaint(a), grow = smoothstep(0., .1, mine), come = skyArrived(d, r);
  // the first rays shoot out of the sun when the paint has reached the horizon, see beyond() in drawing/arrival.js
  if (aWay.z >= 1.) come *= clamp((uBeyond * 3. - 1.5 - acos(clamp(dot(d, uSun), -1., 1.)) * .9 - r * .2) / .35, 0., 1.);
  if (r > full || come <= 0.) return;
  if (whole == 1.) { whole = come; start = -1.; }

  float n = mod(aWay.y, 32.), over = floor(aWay.y / 32.) + (hour == uSkies.y ? 0. : ${LAYERS}.); vec2 k = corner(position.xy, n, 1.);
  vec3 E = normalize(vec3(-sin(a.x), 0., cos(a.x))), U = cross(E, d); U *= sign(U.y + 1e-5);
  vec3 D = E * cos(aWay.x) + U * sin(aWay.x), S = -E * sin(aWay.x) + U * cos(aWay.x), P = d + D * aSpot.z * start * (1. - whole * (1. - start * k.x)) + S * aSpot.w * grow / .74 * k.y;
  gl_Position = atDepth(projectionMatrix * vec4(mat3(viewMatrix) * P, 1.), ${DEPTH.sky} + over * ${APART});
  vUv = brush(k, n, 1.); if (!leads()) return;

  // lamps that flare up throw their light on the strokes of the sky behind them
  vec3 lamp = uFlare.xyz - cameraPosition, off = cross(d, lamp), glow = vec3(1., .58, .22) * uFlare.w * .16 * exp(-dot(off, off) * .1) * step(0., dot(d, lamp));
  vec3 c = mix(tone(heaven(a)), toLinear(aTint.rgb) * aTint.a * 4., .25 + .75 * ripe) + glow, L = normalize(uUpward * .8 - uRight * .6); float q = fract(r * 57.31);
  c = overcast(c, d);
  vC = c; vC2 = turnHue(c, (q - .5) * .22, 1.06) * (.95 + .10 * fract(r * 91.7)); vShine = c * .08;
  vRelief = vec4(dot(L, D), dot(L, S), dot(L, D) * .5, dot(L, S) * .5) * .36;
  vDry = fract(aWay.z) + (1. - full) * .12;
}`;

const LAST = 100;                                      // drawn after everything else that is not transparent
const JUMP = 2.5, REPAINT = 1.2, QUICKER = 1.7;        // hours per second: faster than any car. Seconds that a new sky needs, and how much sooner it is ready when somebody is in haste

/** hours: see skiesOf in hours.js. */
export function makeSky({ stage, U, GLSL }, hours) {
  const page = new T.ShaderMaterial({
    uniforms: U, depthWrite: false, fragmentShader: `${GLSL.LIT}${GLSL.PAPER}${WATER}${HEAVEN}${TURN}${PAGE}`,
    vertexShader: 'varying vec3 vD; void main() { vec4 p = vec4(position.xy, 1., 1.), v = inverse(projectionMatrix) * p; vD = transpose(mat3(viewMatrix)) * v.xyz; gl_Position = p; }',
  });
  const paint = new T.ShaderMaterial({ uniforms: U, vertexShader: `${GLSL.LIT}${GLSL.SHADE}${PLACE}${CORNER}${HEAVEN}${TURN}${STROKE}`,
    fragmentShader: DAB, side: T.DoubleSide, alphaToCoverage: true, depthFunc: T.LessDepth });
  const dome = new T.Mesh(new T.PlaneGeometry(2, 2), page), strokes = new T.Group(), skies = [];
  dome.name = 'sky'; strokes.name = 'sky strokes';
  dome.renderOrder = LAST;
  dome.frustumCulled = false;

  /** What composeSky wants to know about an hour. */
  const orderOf = hour => { const { kind, colors, sun: [angle, height], moon } = hours[hour]; return [kind, colors, { az: -angle, el: moon ? height * MOON : height }]; };
  const made = [];                                     // the skies as they were composed
  const hang = (hour, sky) => {
    const { ways, tints } = made[hour] = { ...sky, ways: sky.ways.slice() }, spots = sky.spots.slice(), full = 2 * Math.PI, turn = hours[hour].turn * T.MathUtils.DEG2RAD;
    for (let i = 0; i < spots.length; i += 4) spots[i] = (spots[i] - turn + full * 3) % full;
    let low = 0, high = 0;
    for (let i = 3; i < ways.length; i += 4) { ways[i] = hour + ways[i] % 1 * .999; low = Math.min(low, spots[i - 2]); high = Math.max(high, spots[i - 2]); }
    const all = cut(paint, [['aSpot', spots], ['aWay', ways], ['aTint', tints, true]], i => spots[i * 4],
      a => [low, high].flatMap(up => [Math.cos(a), Math.tan(up), Math.sin(a), 0]));
    strokes.add(all);
    return all;
  };
  /** The sky of an hour. If it is needed before `prepare` came to it, it is composed on the spot. */
  const skyOf = hour => skies[hour] ??= hang(hour, composeSky(...orderOf(hour)));

  /** Has a sky composed in the background. */
  const order = async (hour, urgency) => {
    const [made] = await stage.files.load({ sky: orderOf(hour) }, () => urgency);
    if (!gone) skies[hour] ??= hang(hour, made);
  };
  /** The other skies come one after the other, the next ones along the road first. */
  const prepare = async first => {
    for (let i = 1; i < hours.length; i++) {
      const hour = (first + i) % hours.length;
      await new Promise(done => setTimeout(done, 60));
      if (gone) return;
      if (!skies[hour]) await order(hour, 9);
    }
  };

  const show = (hour, camera, order) => {
    const all = skyOf(hour);
    all.visible = true;
    showSectors(all, camera, BEYOND, BEYOND);
    for (const mesh of all.children) mesh.renderOrder = order;
  };

  const now = U.uSkies = { value: new T.Vector3() }, comes = U.uComes = { value: new T.Vector2() }, coats = U.uCoats = { value: Array.from({ length: 10 }, () => new T.Vector3()) };
  const plain = hours.map(({ colors }) => colors.slice(0, 5).map(color => new T.Vector3(...exactly(color))));      // as the strokes have them, or these stand out at night
  const turnTo = (from, to, much) => { now.value.set(from, to, much); coats.value = [...plain[from], ...plain[to] ?? plain[from]]; if (hours[to]) comes.value.set(-(hours[to].sun[0] + hours[to].turn) * T.MathUtils.DEG2RAD, FROM_ABOVE[hours[to].kind] ? 1 : 0); };
  let last = 0, waiting = false, begun = false, gone = false;

  return {
    dome, strokes, paint,
    /** Resolves when the skies of these hours are there. Before the first picture they are as urgent as the car. */
    ready: some => Promise.all(some.map(hour => order(hour, -1).catch(() => {}))),
    /**
     * Call once per frame. Along the road the sky follows the light. When the light jumps over several hours, the old sky waits until
     * it has arrived, and then the new one is painted over it. jumped: do it at once. haste: so many times as fast as usual the light changes.
     */
    update(camera, dt, jumped, haste = 1) {
      const hour = U.uHour.value, speed = Math.abs(hour - last) / Math.max(dt, 1e-3), shown = now.value;
      last = hour;
      U.uShineY.value = Math.sin(Math.asin(U.uSun.value.y) * (hours[Math.round(hour)].moon ? MOON : 1));
      if (jumped) waiting = false; else if (speed > JUMP) waiting = true;
      if (!waiting) turnTo(Math.floor(hour + 1e-3), Math.floor(hour + 1e-3) + 1, Math.max(hour - Math.floor(hour + 1e-3), 0));
      else if (speed < (haste > 1 ? 4 : 1)) {
        if (Math.round(hour) !== shown.y) turnTo(shown.z < .5 ? shown.x : shown.y, Math.round(hour), 0);
        shown.z = Math.min(shown.z + dt / REPAINT * (haste > 1 ? QUICKER : 1), 1);
        waiting = shown.z < 1 && shown.x !== shown.y;
      }
      for (const all of strokes.children) all.visible = false;
      if (shown.z < 1) show(shown.x, camera, LAST - 1);
      if (shown.z > 1e-3) show(shown.y, camera, LAST - 2);
      if (!begun) { begun = true; prepare(shown.x).catch(() => {}); }
    },
    dispose() { gone = true; strokes.traverse(({ geometry }) => geometry?.dispose()); for (const thing of [page, paint, dome.geometry]) thing.dispose(); },
  };
}
