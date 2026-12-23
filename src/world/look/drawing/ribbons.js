// Draws lines as thin glowing ribbons that keep their width on the screen.
//
// Lines never add up: where two of them cross, the brighter one wins. So a far town with thousands of lines stays a drawing and does not
// turn into a white spot. Far away there are fewer of them (see `reach` in table.js), and they are finer and paler, as if there were air
// in between. From above they are the lines of the page: just as wide, just as bright, and at first without any glow (see sheet.js). Trees are
// filled there, so nothing shows through.
import * as T from 'three';
import { PAINT_LAYER } from '../crowd.js';
import { ARRIVED } from './arrival.js';
import { ON_SHEET, SHEET } from './sheet.js';
import { KIND, ROW } from './table.js';

const SMALLER = 1.6;                                   // on the sheet, outlines are seen when they are so many times smaller than what is seen in the landscape
const SHINE = .6;                                      // how much lines glow on the sheet, compared with the landscape
/** Where a table of lines is drawn. */
export const SEEN = { everywhere: 0, near: 1, fromAir: 2 };

/* A tree on the sheet is flat. This is how much closer to the eye than its foot the real one is at this height: the trunk rises toward the eye, and the crown is round. middle: line.w */
const TREE = /* glsl */`
uniform vec3 uRight, uUpward;
float closer(float up, float middle) { return up * 1.12 * sqrt(1. - uUpward.y * uUpward.y) + middle * .6 + .5; }
`;

const VERTEX = /* glsl */`
attribute vec4 from, to, line;
uniform vec3 uLine; uniform float uPx, uDrawn, uSeen;
varying vec4 vInk, vRibbon, vWay; flat varying float vKind;
${ARRIVED}${ON_SHEET}${TREE}
vec3 unfold(float n) {
  vec2 e = vec2(mod(n, 64.), floor(n / 64.)) / 31. - 1.; vec3 v = vec3(e.x, 1. - abs(e.x) - abs(e.y), e.y);
  if (v.y < 0.) v.xz = (1. - abs(v.zx)) * vec2(v.x < 0. ? -1. : 1., v.z < 0. ? -1. : 1.);
  return normalize(mat3(modelMatrix) * v);
}
void main() {
  gl_Position = vec4(2., 2., 2., 1.);                                                                /* outside the picture, until we know better */
  float kind = mod(line.z, 8.), rest = floor(line.z / 8.), seed = mod(rest, 128.) / 127.; rest = floor(rest / 128.);
  float weight = mod(rest, 128.) / 127., begin = floor(rest / 128.) / 127., whole = line.x;
  float air = uSeen < .5 ? uSheet : uSeen - 1., shown = uSeen < .5 ? 1. : uSeen < 1.5 ? 1. - uSheet : uSheet * uDrawn * onSheet(from.xyz);   /* air: 1 for a line of the sheet, 0 for one of the landscape */
  vec3 A = (modelMatrix * vec4(from.xyz, 1.)).xyz, B = (modelMatrix * vec4(to.xyz, 1.)).xyz; vec2 way = vec2(from.w, to.w);
  if (kind == 4.) { B = A + uRight * to.y + uUpward * to.z; A += uRight * from.w + uUpward * to.x; way = vec2(0., whole); }         /* writing lies in the plane of the sheet */

  /* While a place draws itself, a pen pulls every line from its start to its end. From the air most lines are too short for that, so there they only appear. */
  bool slow = uDrawn < 1. && uSeen < 1.5; float pen = slow ? whole * clamp((uDrawn - begin * .75) / .25, 0., 1.) : whole * 2. + 1.; if (pen <= way.x && slow) return;
  if (pen < way.y) { B = mix(A, B, (pen - way.x) / (way.y - way.x)); way.y = pen; }

  /* only what is in front of the camera */
  vec3 a = (viewMatrix * vec4(A, 1.)).xyz, b = (viewMatrix * vec4(B, 1.)).xyz; const float NEAR = -.35; if (min(a.z, b.z) > NEAR) return;
  if (a.z > NEAR) { float t = (a.z - NEAR) / (a.z - b.z); a = mix(a, b, t); A = mix(A, B, t); way.x = mix(way.x, way.y, t); }
  if (b.z > NEAR) { float t = (b.z - NEAR) / (b.z - a.z); b = mix(b, a, t); B = mix(B, A, t); way.y = mix(way.y, way.x, t); }

  /* too small, too close to a neighbor, or already under the paint */
  vec3 M = (A + B) * .5, E = cameraPosition - M; float far = length(E), size = line.y * uPx / far, more = kind == 4. && line.w <= 0. ? 1. : upright(); if (size * mix(1., ${SMALLER} * more, air) <= 1.) return;
  vec2 inkA = inkAt(A), inkB = inkAt(B), ink = position.x < .5 ? inkA : inkB; if (inkA.x + inkB.x <= 0.) return;

  /* an edge knows its two faces: one that belongs to the back is not drawn */
  float outline = 0.;
  if (kind < 2.) {
    vec3 V = E / far; float l = dot(unfold(mod(line.w, 4096.)), V), r = dot(unfold(floor(line.w / 4096.)), V); if (max(l, r) <= 0.) return;
    outline = smoothstep(.01, -.01, min(l, r));
  }

  /* Width and strength. In the landscape there are two pens: a firm bright one for ridges, gables, corners and doors, and one for boards and
     small parts that is half as wide and a third as strong. On soft things such as rocks only the outline is firm, and on the sheet there is no other. */
  float firm = kind == 1. ? outline : smoothstep(.30, .46, weight), sharp = max(uView.y / 760., 1.), pixel = far / (uPx * uView.y * .001), halo = sharp * mix(5., 3.2, smoothstep(15., 70., far)); vec2 look, page;
  if (kind == 4.) { look = vec2(1.05, .35 + .6 * weight); page = vec2(1., look.y); }
  else {
    look = mix(vec2(.85, .20 + .35 * weight), vec2(1.45 + .25 * outline, .86 + .14 * outline), firm);
    page = kind == 1. ? mix(vec2(.8, .6), vec2(1.2, 1.), weight) * vec2(1., outline) : mix(vec2(.8, 2. * weight), kind == 0. ? mix(vec2(.8, .78), vec2(1.2, 1.), outline) : vec2(1.6, 1.), firm);
  }
  look *= mix(vec2(1.), vec2(.75, .50), smoothstep(45., 150., far));                                  /* the farther away, the finer the pen */
  look = mix(look * vec2(sharp, 1.), page * vec2(uPen, 1.), air);
  float wide = look.x, strong = look.y * ink.x * shown * smoothstep(1., 1.7, size * mix(1., more * mix(1., ${SMALLER}, outline), air)); if (strong <= 0.) return;

  /* the pen runs a little past every corner */
  vec3 D = normalize(B - A); float past = kind == 0. || kind == 3. ? min(sharp * pixel * 11., whole * .08) * (.3 + .7 * seed) * weight * (1. - air) : 0.;
  if (way.x <= 0.) { a -= (viewMatrix * vec4(D, 0.)).xyz * past; way.x -= past; } if (way.y >= whole * .9999) { b += (viewMatrix * vec4(D, 0.)).xyz * past; way.y += past; }

  /* from the line to a ribbon on the screen, moved a little toward the eye, so that it lies on top of its own surface */
  vec4 p = projectionMatrix * vec4(a, 1.), q = projectionMatrix * vec4(b, 1.), c = position.x < .5 ? p : q; vec2 along = (q.xy / q.w - p.xy / p.w) * uView; float l = length(along); along = l > 1e-4 ? along / l : vec2(1., 0.);
  float reach = wide * .5 + halo; c.xy += (vec2(-along.y, along.x) * position.y * reach + along * (position.x * 2. - 1.) * wide * .4) * 2. / uView * c.w;
  vec3 e = position.x < .5 ? a : b; vec4 z = projectionMatrix * vec4(e * (1. - (kind == 4. ? (line.w > 0. ? closer(position.x < .5 ? to.x : to.z, line.w) + .1 : min(line.y * 20., 6.)) : .012 + far * (kind < 2. ? mix(.0016, .0028, air) : .005)) / max(length(e), .5)), 1.); c.z = z.z / z.w * c.w;
  gl_Position = c;

  /* just before the paint comes, lines glow like hot wire */
  vInk = vec4(mix(uLine, vec3(1.35, 1.02, .62), ink.y * .75) * (1. + 1.4 * ink.y), strong); vRibbon = vec4(position.y * reach, wide * .5, halo, pixel);
  vWay = vec4(mix(way.x, way.y, position.x), whole, slow ? pen : -9., ink.y); vKind = kind;
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uGlow, uPaper; uniform float uFlat;
varying vec4 vInk, vRibbon, vWay; flat varying float vKind;
${SHEET}
/* 1 on the dashes. on: how much of each step is line. */
float dashes(float way, float stride, float on, float pixel) { float x = way / stride, f = abs(fract(x) - on * .5); f = min(f, 1. - f); return clamp((on * .5 - f) * stride / pixel + .5, 0., 1.); }
void main() {
  float away = abs(vRibbon.x), pixel = vRibbon.w, way = vWay.x, whole = vWay.y, core = clamp(vRibbon.y + .5 - away, 0., min(vRibbon.y * 2., 1.)), halo = exp(-away * away / (vRibbon.z * vRibbon.z * .30)), strong = vInk.a;
  /* a ruler and a steady hand: firm at both ends, lighter between them, and running out past the corners */
  float end = min(way, whole - way); if (vKind < 4.) strong *= end < 0. ? exp(end / (pixel * 5.)) * .8 : 1. - .22 * (1. - uSheet) * smoothstep(0., .22, end / whole);
  if (vKind == 3.) { float stride = clamp(whole / 2.6, .35, 3.4); strong *= max(dashes(way + stride * .2, stride, .70, pixel), dashes(way - stride * .62, stride, .05, pixel)); }
  if (vWay.z > -1. && vWay.z < whole * .999) strong *= 1. + 1.6 * exp((way - vWay.z) / (.08 + whole * .05));           /* light where the pen is right now */
  /* a faint line is a bluer one, not a grayer one. Its glow is bluer still */
  vec3 line = mix(uPaper * .9, vInk.rgb, strong * core) * smoothstep(.02, .22, strong * core);
  if (uSheet > 0.) line = mix(line, fromScreen(mix(sheet(0.), mix(CHALK, vec3(1., .86, .60), vWay.w * .75), min(strong * core, 1.))), uSheet);
  gl_FragColor = vec4(max(line, vInk.rgb * uGlow * halo * strong * strong * .50 * mix(1., ${SHINE} * (1. - uFlat), uSheet)), 0.);
}`;

/* The inside of a tree on the sheet: one triangle for each stroke of its outline, from the middle of the crown. */
const FILL = {
  vertexShader: /* glsl */`
attribute vec4 from, to, line;
uniform float uPx;
${ARRIVED}${ON_SHEET}${TREE}
void main() {
  gl_Position = vec4(2., 2., 2., 1.); vec3 P = from.xyz; if (uSheet < .5 || line.w <= 0. || onSheet(P) < .5 || inkAt(P).x < .5 || line.y * uPx * ${SMALLER} * upright() <= distance(P, cameraPosition)) return;
  vec2 q = position.x < .5 ? vec2(from.w, to.x) : position.x < 1.5 ? to.yz : vec2(0., line.w);
  vec4 v = viewMatrix * vec4(P + uRight * q.x + uUpward * q.y, 1.), c = projectionMatrix * v, z = projectionMatrix * vec4(v.xy, v.z + closer(q.y, line.w), 1.); c.z = z.z / z.w * c.w; gl_Position = c;
}`,
  fragmentShader: /* glsl */`uniform float uDrawn; ${SHEET} void main() { gl_FragColor = vec4(fromScreen(sheet(0.)), uDrawn * (uSheet * 2. - 1.)); }`,
};

/** uniforms: those of the look, with uLine and uPaper (colors), uPx (see table.js), uGlow, uDrawn (how far the pen is), uSeen (see SEEN), and those of sheet.js. */
export function makeRibbons(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  }), inside = new T.ShaderMaterial({ uniforms, ...FILL, side: T.DoubleSide, transparent: true });
  const corners = new T.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 2, 0, 0]), 3), triangle = new T.BufferAttribute(new Uint16Array([0, 1, 2]), 1);
  const strip = new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0]), 3), index = new T.BufferAttribute(new Uint16Array([0, 1, 2, 2, 1, 3]), 1);
  const all = [], ball = new T.Sphere();
  const shapeOf = (position, index, buffer, boundingSphere) => {
    const geometry = Object.assign(new T.InstancedBufferGeometry(), { index, boundingSphere });
    geometry.setAttribute('position', position);
    ['from', 'to', 'line'].forEach((name, i) => geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, i * 4)));
    return geometry;
  };

  return {
    /** The lines of a finished table as one mesh, and that is one draw call. seen: see SEEN. filled: it holds trees, and their insides are one more call. */
    mesh(rows, seen = SEEN.everywhere, filled = false) {
      const buffer = new T.InstancedInterleavedBuffer(rows, ROW), box = new T.Box3(), point = new T.Vector3();
      for (let i = 0; i < rows.length; i += ROW) {
        box.expandByPoint(point.fromArray(rows, i));
        if (rows[i + 10] % 8 !== KIND.note) box.expandByPoint(point.fromArray(rows, i + 4));
        else for (const [right, up] of [[rows[i + 3], rows[i + 4]], [rows[i + 5], rows[i + 6]]]) for (const way of [-1, 1]) box.expandByPoint(point.set(rows[i] + way * right, rows[i + 1] + up, rows[i + 2] + way * right));
      }
      const around = box.getBoundingSphere(new T.Sphere()), mesh = new T.Mesh(shapeOf(strip, index, buffer, around), material), shapes = [mesh.geometry];
      if (filled) { const fill = new T.Mesh(shapeOf(corners, triangle, buffer, around), inside); fill.renderOrder = 2; mesh.add(fill); shapes.push(fill.geometry); }
      Object.assign(mesh, { name: 'lines', renderOrder: 3, userData: { rows, box, count: rows.length / ROW, seen, shapes } });
      mesh.traverse(each => { each.userData.shadow = false; each.layers.set(PAINT_LAYER); });                   // not in the mirror of the water
      all.push(mesh);
      return mesh;
    },
    /** Shortens every list to what can be seen from here. px: uPx. arrival: skips what is painted already. dense: less than 1 for weak devices, but the sheet is always complete. Returns the number of rows drawn. */
    update(eye, px, arrival, dense = 1) {
      const bare = [32, 24, 16, 8].find(r => arrival.finished(eye.x, eye.z, r)) ?? 0;          // meters around the eye without any drawing
      const air = uniforms.uSheet.value, never = air >= 1 ? SEEN.near : air <= 0 ? SEEN.fromAir : -1, { x: w, y: h } = uniforms.uView.value, more = SMALLER * Math.max(h / w, 1);
      let sum = 0;
      for (const { geometry, matrixWorld, userData: { rows, count, seen, shapes } } of all) {
        ball.copy(geometry.boundingSphere).applyMatrix4(matrixWorld);
        const least = Math.max(ball.center.distanceTo(eye) - ball.radius, bare, .3) / px / (dense + (more - dense) * [air, 0, 1][seen]);
        let low = 0, high = seen === never || arrival.finished(ball.center.x, ball.center.z, ball.radius) ? 0 : count;
        while (low < high) { const middle = (low + high) >> 1; if (rows[middle * ROW + 9] > least) low = middle + 1; else high = middle; }
        for (const shape of shapes) shape.instanceCount = low;
        sum += low;
      }
      return sum;
    },
    dispose() { for (const one of [material, inside]) one.dispose(); for (const { userData } of all) for (const shape of userData.shapes) shape.dispose(); },
  };
}
