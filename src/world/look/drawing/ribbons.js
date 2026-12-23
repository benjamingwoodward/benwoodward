// Draws lines as thin glowing ribbons that keep their width on the screen.
//
// Lines never add up: where two of them cross, the brighter one wins. So a far town with thousands of lines stays a drawing and does not
// turn into a white spot. Far away there are fewer lines, not thinner ones (see `reach` in table.js).
import * as T from 'three';
import { ARRIVED } from './arrival.js';
import { KIND, ROW } from './table.js';

const VERTEX = /* glsl */`
attribute vec4 from, to, line;
uniform vec3 uLine, uRight, uUpward; uniform vec2 uView; uniform float uPx, uDrawn;
varying vec4 vInk, vRibbon; varying vec3 vWay; flat varying float vKind;
${ARRIVED}
vec3 unfold(float n) {
  vec2 e = vec2(mod(n, 64.), floor(n / 64.)) / 31. - 1.; vec3 v = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y);
  if (v.y < 0.) v.xz = (1. - abs(v.zx)) * vec2(v.x < 0. ? -1. : 1., v.z < 0. ? -1. : 1.);
  return normalize(mat3(modelMatrix) * v);
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);                                                                /* outside the picture, until we know better */
  float kind = mod(line.z, 8.), rest = floor(line.z / 8.), seed = mod(rest, 128.) / 127.; rest = floor(rest / 128.);
  float weight = mod(rest, 128.) / 127., begin = floor(rest / 128.) / 127., whole = line.x;
  vec3 A = (modelMatrix * vec4(from.xyz, 1.)).xyz, B = (modelMatrix * vec4(to.xyz, 1.)).xyz; vec2 way = vec2(from.w, to.w);
  if (kind == 4.) { B = A + uRight * to.y + uUpward * to.z; A += uRight * from.w + uUpward * to.x; way = vec2(0., whole); }         /* writing lies in the plane of the sheet */

  /* while the island draws itself, a pen pulls every line from its start to its end */
  float pen = whole * clamp((uDrawn - begin * .75) / .25, 0., 1.); if (pen <= way.x && uDrawn < 1.) return;
  if (pen < way.y) { B = mix(A, B, (pen - way.x) / (way.y - way.x)); way.y = pen; }

  /* only what is in front of the camera */
  vec3 a = (viewMatrix * vec4(A, 1.)).xyz, b = (viewMatrix * vec4(B, 1.)).xyz; const float NEAR = -.35; if (min(a.z, b.z) > NEAR) return;
  if (a.z > NEAR) { float t = (a.z - NEAR) / (a.z - b.z); a = mix(a, b, t); A = mix(A, B, t); way.x = mix(way.x, way.y, t); }
  if (b.z > NEAR) { float t = (b.z - NEAR) / (b.z - a.z); b = mix(b, a, t); B = mix(B, A, t); way.y = mix(way.y, way.x, t); }

  /* too small, too close to a neighbor, or already under the paint */
  vec3 M = (A + B) * .5, E = cameraPosition - M; float far = length(E), show = smoothstep(1., 1.7, line.y * uPx / far); if (show <= 0.) return;
  vec2 inkA = inkAt(A), inkB = inkAt(B), ink = position.x < .5 ? inkA : inkB; if (inkA.x + inkB.x <= 0.) return;

  /* An edge knows its two faces: one that belongs to the back is not drawn, and soft things such as rocks and snow show only their outline. */
  float outline = 0.;
  if (kind < 2.) {
    vec3 V = E / far; float l = dot(unfold(mod(line.w, 4096.)), V), r = dot(unfold(floor(line.w / 4096.)), V); if (max(l, r) <= 0.) return;
    outline = smoothstep(.01, -.01, min(l, r)); if (kind == 1.) show *= outline;
  }
  if (show <= 0.) return;

  /* two pens: a firm bright one for ridges, gables, corners and doors, and one for boards and small parts that is half as wide and a third as strong */
  float firm = smoothstep(.30, .46, weight), sharp = max(uView.y / 760., 1.), wide = sharp * (kind == 4. ? 1.05 : mix(.85, 1.45 + .25 * outline, firm)), pixel = far / (uPx * uView.y * .001), halo = sharp * mix(5., 3.2, smoothstep(15., 70., far));
  float strong = show * ink.x * (kind == 4. ? .35 + .6 * weight : mix(.20 + .35 * weight, .86 + .14 * outline, firm)) * min(wide / 1.1, 1.);
  wide = max(wide, 1.1);

  /* the pen runs a little past every corner */
  vec3 D = normalize(B - A); float past = kind == 0. || kind == 3. ? min(sharp * pixel * 11., whole * .08) * (.3 + .7 * seed) * weight : 0.;
  if (way.x <= 0.) { a -= (viewMatrix * vec4(D, 0.)).xyz * past; way.x -= past; } if (way.y >= whole * .9999) { b += (viewMatrix * vec4(D, 0.)).xyz * past; way.y += past; }

  /* from the line to a ribbon on the screen, moved a little toward the eye, so that it lies on top of its own surface */
  vec4 p = projectionMatrix * vec4(a, 1.), q = projectionMatrix * vec4(b, 1.), c = position.x < .5 ? p : q; vec2 along = (q.xy / q.w - p.xy / p.w) * uView; float l = length(along); along = l > 1e-4 ? along / l : vec2(1., 0.);
  float reach = wide * .5 + halo; c.xy += (vec2(-along.y, along.x) * position.y * reach + along * (position.x * 2. - 1.) * wide * .4) * 2. / uView * c.w;
  vec3 e = position.x < .5 ? a : b; vec4 z = projectionMatrix * vec4(e * (1. - (kind == 4. ? 3. : .012 + far * (kind < 2. ? .0016 : .005)) / max(length(e), .5)), 1.); c.z = z.z / z.w * c.w;
  gl_Position = c;

  /* just before the paint comes, lines glow like hot wire */
  vInk = vec4(mix(uLine, vec3(1.35, 1.02, .62), ink.y * .75) * (1. + 1.4 * ink.y), strong); vRibbon = vec4(position.y * reach, wide * .5, halo, pixel);
  vWay = vec3(mix(way.x, way.y, position.x), whole, uDrawn < 1. ? pen : -9.); vKind = kind;
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uGlow, uPaper;
varying vec4 vInk, vRibbon; varying vec3 vWay; flat varying float vKind;
/* 1 on the dashes. on: how much of each step is line. */
float dashes(float way, float stride, float on, float pixel) { float x = way / stride, f = abs(fract(x) - on * .5); f = min(f, 1. - f); return clamp((on * .5 - f) * stride / pixel + .5, 0., 1.); }
void main() {
  float away = abs(vRibbon.x), pixel = vRibbon.w, way = vWay.x, whole = vWay.y, core = clamp(vRibbon.y + .5 - away, 0., 1.), halo = exp(-away * away / (vRibbon.z * vRibbon.z * .30)), strong = vInk.a;
  /* a ruler and a steady hand: firm at both ends, lighter between them, and running out past the corners */
  float end = min(way, whole - way); if (vKind < 4.) strong *= end < 0. ? exp(end / (pixel * 5.)) * .8 : 1. - .22 * smoothstep(0., .22, end / whole);
  if (vKind == 3.) { float stride = clamp(whole / 2.6, .35, 3.4); strong *= max(dashes(way + stride * .2, stride, .70, pixel), dashes(way - stride * .62, stride, .05, pixel)); }
  if (vWay.z > -1. && vWay.z < whole * .999) strong *= 1. + 1.6 * exp((way - vWay.z) / (.08 + whole * .05));           /* light where the pen is right now */
  /* a faint line is a bluer one, not a grayer one. Its glow is bluer still */
  vec3 line = mix(uPaper * .9, vInk.rgb, strong * core) * smoothstep(.02, .22, strong * core);
  gl_FragColor = vec4(max(line, vInk.rgb * uGlow * halo * strong * strong * .50), 0.);
}`;

/** uniforms: those of the look, with uLine and uPaper (colors), uView (size of the picture in real pixels), uGlow, uDrawn and uPx (see table.js). */
export function makeRibbons(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  });
  const strip = new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3), index = new T.BufferAttribute(new Uint16Array([0, 1, 2, 2, 1, 3]), 1);
  const all = [], ball = new T.Sphere();

  return {
    /** The lines of a finished table as one mesh, and that is one draw call. */
    mesh(rows) {
      const geometry = new T.InstancedBufferGeometry(), buffer = new T.InstancedInterleavedBuffer(rows, ROW), box = new T.Box3(), point = new T.Vector3(), mesh = new T.Mesh(geometry, material);
      for (let i = 0; i < rows.length; i += ROW) { box.expandByPoint(point.fromArray(rows, i)); if (rows[i + 10] % 8 !== KIND.note) box.expandByPoint(point.fromArray(rows, i + 4)); }
      geometry.index = index;
      geometry.boundingSphere = box.getBoundingSphere(new T.Sphere());
      geometry.setAttribute('position', strip);
      ['from', 'to', 'line'].forEach((name, i) => geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, i * 4)));
      Object.assign(mesh, { name: 'lines', renderOrder: 3, userData: { shadow: false, rows, box, count: rows.length / ROW } });
      all.push(mesh);
      return mesh;
    },
    /** Shortens every list to what can be seen from here. px: uPx. arrival: skips what is painted already. Returns the number of rows drawn. */
    update(eye, px, arrival, dense = 1) {
      let sum = 0;
      for (const { geometry, matrixWorld, userData: { rows, count } } of all) {
        ball.copy(geometry.boundingSphere).applyMatrix4(matrixWorld);
        const least = Math.max(ball.center.distanceTo(eye) - ball.radius, .3) / px / dense;
        let low = 0, high = arrival.finished(ball.center.x, ball.center.z, ball.radius) ? 0 : count;
        while (low < high) { const middle = (low + high) >> 1; if (rows[middle * ROW + 9] > least) low = middle + 1; else high = middle; }
        sum += geometry.instanceCount = low;
      }
      return sum;
    },
    dispose() { material.dispose(); for (const { geometry } of all) geometry.dispose(); },
  };
}
