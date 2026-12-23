// The next island, out on the water toward the sunrise. It is not built yet, so it is nothing but a drawing, and the road to it begins at the summit.
// It draws itself while the car comes to a stop up there, and it stays a drawing when everything else is painted.
//
// Behind it are a bright sky and painted water. So these lines cover what is there, while those in ribbons.js add light to dark paper. And each of
// them has a faint twin that trembles in the water.
import * as T from 'three';
import { download } from '../../download.js';
import { PAINT_LAYER } from '../crowd.js';
import { RIBBON } from './pens.js';
import { ON_SHEET } from './sheet.js';

const HIGH = 10;                                       // meters above the sea: a car up here is on its way to the summit, so the lines get loaded
const NEAR = 12;                                       // meters from the end of the road: from here on the camera turns to the next island, and the pen begins
const SECONDS = 3;                                     // so long it takes. Soon after that the camera leaves the summit
const PACE = 600, LEAST = .05;                         // meters of line that a pen draws in the whole time, and the smallest share of that time for one line
const DRY = .3;                                        // meters: a line that is not higher than this has no twin

const VERTEX = /* glsl */`
attribute vec4 from, to, line;                         /* both ends, with the meters along the line. Its weight, when it begins, how long it takes, how long it is: less than 0 for a twin */
uniform float uShare;
varying vec4 vRibbon, vWay; varying vec3 vTwin;
${ON_SHEET}${RIBBON}
/* Where the eye sees the mirror image of a point on the water. */
vec3 onWater(vec3 P) { return mix(vec3(P.x, -P.y, P.z), cameraPosition, P.y / (P.y + cameraPosition.y)); }
void main() {
  gl_Position = vec4(2., 2., 2., 1.);                                                                /* outside the picture, until we know better */
  float twin = float(line.w < 0.), whole = abs(line.w), pen = whole * clamp((uShare - line.y) / line.z, 0., 1.); if (pen <= from.w) return;
  vec3 A = from.xyz, B = mix(A, to.xyz, min((pen - from.w) / (to.w - from.w), 1.)); vec2 way = vec2(from.w, min(pen, to.w)); vTwin = vec3(twin, position.x < .5 ? A.xy : B.xy);
  if (twin > 0.) { A = onWater(A); B = onWater(B); }

  if (!inFront(A, B, way)) return;
  vec3 a = (viewMatrix * vec4(A, 1.)).xyz, b = (viewMatrix * vec4(B, 1.)).xyz;

  /* The same two pens as for the first island, in the landscape and from the air, where a house has finer lines than the long ones of coast and road.
     A ribbon lies so far in front of its line that the long strokes of the sea do not cover it. The pieces of a line only touch each other, because light that lies there twice would be a bright dot. */
  float sharp = max(uView.y / 760., 1.), wide = mix(mix(.9, 1.6, line.x) * sharp, mix(.8, mix(1.2, 1.6, smoothstep(28., 40., whole)), line.x) * uPen, uSheet), halo = 3.6 * sharp * mix(1., 1. / sqrt(upright()), uSheet), reach = wide * .5 + halo;
  gl_Position = ribbon(a, b, reach, 0., .02 + min(length(position.x < .5 ? a : b), 160.) * .0006);
  vRibbon = vec4(position.y * reach, wide * .5, halo, mix(.62, 1., line.x)); vWay = vec4(position.x < .5 ? way.x : way.y, whole, pen, sharp);
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uLine, uGlow; uniform float uTime, uSheet;
varying vec4 vRibbon, vWay; varying vec3 vTwin;
void main() {
  float across = vRibbon.x, strong = vRibbon.w, end = min(vWay.x, vWay.y - vWay.x);
  strong *= 1. - .22 * smoothstep(0., .22, end / vWay.y);                                            /* firm at both ends, lighter between them */
  if (vWay.z < vWay.y * .999) strong *= 1. + 1.6 * exp((vWay.x - vWay.z) / (.08 + vWay.y * .05));     /* light where the pen is right now */
  if (vTwin.x > 0.) {                                                                                /* small waves bend it and break it into pieces */
    float x = vTwin.y, y = vTwin.z; across += (sin(y * 3.1 + uTime * 1.2) + sin(y * 6.7 - uTime * .9 + x)) * .9 * vWay.w;
    strong *= mix(.42, .3, uSheet) * (.15 + .85 * smoothstep(-.4, .7, sin(y * 4.3 + sin(x * .37) * 2.4 - uTime * .7)));
  }
  float core = clamp(vRibbon.y + .5 - abs(across), 0., min(vRibbon.y * 2., 1.)) * strong, halo = exp(-across * across / (vRibbon.z * vRibbon.z * .30)) * strong * strong * mix(.36, .2, uSheet);
  if (vTwin.x > 0.) core *= .35;                                                                     /* on the water it is mostly shine */
  vec3 light = mix(mix(uLine, vec3(1.), .55) * 1.5, uLine * 1.1, uSheet);                            /* in front of the bright sea only white looks like light */
  gl_FragColor = vec4(light * core + uLine * uGlow * halo, min(core, 1.));
}`;

/** The lines as rows for the shader, from [{ weight, begin, points: [x, y, z, ...] }]. begin: a share of the time. */
function rowsOf(lines) {
  const rows = [];
  for (const { weight, begin, points } of lines) {
    const ways = [0];
    for (let i = 3; i < points.length; i += 3) ways.push(ways.at(-1) + Math.hypot(...[0, 1, 2].map(k => points[i + k] - points[i + k - 3])));
    const whole = ways.at(-1), lasts = Math.min(Math.max(whole / PACE, LEAST), 1 - begin), end = i => [...points.slice(i * 3, i * 3 + 3), ways[i]];
    for (let i = 1; i < ways.length; i++) {
      const [from, to] = [end(i - 1), end(i)];
      rows.push(...from, ...to, weight, begin, lasts, whole);
      if (Math.max(from[1], to[1]) > DRY) rows.push(...from, ...to, weight, begin, lasts, -whole);
    }
  }
  return new Float32Array(rows);
}

/** stage: with its car and its ground. uniforms: those of the look. calm: the visitor prefers less motion. */
export function makeNext({ base, car, ground }, uniforms, calm) {
  const share = { value: 0 }, [endX, endZ] = ground.info.road.at(-1), geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.instanceCount = 0;
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    uniforms: Object.assign(Object.create(uniforms), { uShare: share }), vertexShader: VERTEX, fragmentShader: FRAGMENT, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
  }));
  Object.assign(mesh, { name: 'next island', visible: false, frustumCulled: false, renderOrder: 4, userData: { shadow: false } });
  mesh.layers.set(PAINT_LAYER);
  let loading = null;

  async function load() {
    const rows = rowsOf(await download(`${base}/next.json`, answer => answer.json())), buffer = new T.InstancedInterleavedBuffer(rows, 12);
    ['from', 'to', 'line'].forEach((name, i) => geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, i * 4)));
    geometry.instanceCount = rows.length / 12;
  }

  return {
    mesh,
    /** Call once per frame. */
    update(dt) {
      const { x, y, z } = car.position;
      if (y > HIGH) loading ??= load().catch(() => {});                                  // without it the view is still good
      if (!mesh.visible) mesh.visible = geometry.instanceCount > 0 && Math.hypot(x - endX, z - endZ) < NEAR;
      else if (share.value < 1) share.value = calm ? 1 : Math.min(share.value + dt / SECONDS, 1);
    },
    dispose() { geometry.dispose(); mesh.material.dispose(); },
  };
}
