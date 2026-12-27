// How a line becomes a thin glowing ribbon that keeps its width on the screen: the shaders for ribbons.js, and the inside of the trees on the sheet.
import { ARRIVED } from './arrival.js';
import { RISEN } from './rise.js';
import { ON_SHEET, SHEET } from './sheet.js';

/** On the sheet, outlines are seen when they are so many times smaller than what is seen in the landscape. */
export const SMALLER = 1.6;
const SHINE = .6;                                      // how much lines glow on the sheet, compared with the landscape

/* Two steps that every line takes, whoever draws it. They need ON_SHEET. */
export const RIBBON = /* glsl */`
/* Cuts off what is not in front of the camera. way: the meters along the line at both ends. Returns false if nothing is left. */
bool inFront(inout vec3 A, inout vec3 B, inout vec2 way) {
  const float NEAR = .35; float a = -(viewMatrix * vec4(A, 1.)).z, b = -(viewMatrix * vec4(B, 1.)).z; if (max(a, b) < NEAR) return false;
  if (a < NEAR) { float t = (NEAR - a) / (b - a); A = mix(A, B, t); way.x = mix(way.x, way.y, t); }
  else if (b < NEAR) { float t = (NEAR - b) / (a - b); B = mix(B, A, t); way.y = mix(way.y, way.x, t); }
  return true;
}
/* This corner of the ribbon around the line from a to b, both as the camera sees them. It reaches so many pixels to each side and runs so many past the ends.
   nearer: which share of the way to the eye it is moved, so that it lies on top of its own surface. */
vec4 ribbon(vec3 a, vec3 b, float reach, float past, float nearer) {
  vec4 p = projectionMatrix * vec4(a, 1.), q = projectionMatrix * vec4(b, 1.), c = position.x < .5 ? p : q, z = projectionMatrix * vec4((position.x < .5 ? a : b) * (1. - nearer), 1.);
  vec2 along = (q.xy / q.w - p.xy / p.w) * uView; float l = length(along); along = l > 1e-4 ? along / l : vec2(1., 0.);
  c.xy += (vec2(-along.y, along.x) * position.y * reach + along * (position.x * 2. - 1.) * past) * 2. / uView * c.w; c.z = z.z / z.w * c.w;
  return c;
}
`;

/* A tree on the sheet is flat. This is how much closer to the eye than its foot the real one is at this height: the trunk rises toward the eye, and the crown is round. middle: line.w */
const TREE = /* glsl */`
uniform vec3 uRight, uUpward;
float closer(float up, float middle) { return up * 1.12 * sqrt(1. - uUpward.y * uUpward.y) + middle * .6 + .5; }
`;

export const VERTEX = /* glsl */`
attribute vec4 from, to, line;
uniform vec3 uLine; uniform float uPx, uDrawn, uSeen, uHalo, uStands;
varying vec4 vInk, vRibbon, vWay; flat varying float vKind;
${ARRIVED}${RISEN}${ON_SHEET}${TREE}${RIBBON}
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
  float own; vec3 A = risen((modelMatrix * vec4(from.xyz, 1.)).xyz, uStands, own), B = kind == 4. ? A : risen((modelMatrix * vec4(to.xyz, 1.)).xyz, uStands); vec2 way = vec2(from.w, to.w); if (uStands < .5) own = 1.; if (own <= 0.) return;
  if (kind == 4.) { B = A + (uRight * to.y + uUpward * to.z) * own; A += (uRight * from.w + uUpward * to.x) * own; way = vec2(0., whole); }         /* writing lies in the plane of the sheet */

  /* While a place draws itself, a pen pulls every line from its start to its end. From the air most lines are too short for that, so there they only appear. */
  bool slow = uDrawn < 1. && uSeen < 1.5; float pen = slow ? whole * clamp((uDrawn - begin * .75) / .25, 0., 1.) : whole * 2. + 1.; if (pen <= way.x && slow) return;
  if (pen < way.y) { B = mix(A, B, (pen - way.x) / (way.y - way.x)); way.y = pen; }

  if (!inFront(A, B, way)) return;
  vec3 a = (viewMatrix * vec4(A, 1.)).xyz, b = (viewMatrix * vec4(B, 1.)).xyz;

  /* too small, too close to a neighbor, or already under the paint */
  vec3 M = (A + B) * .5, E = cameraPosition - M; float far = length(E), size = line.y * uPx / far, more = kind == 4. && line.w <= 0. ? 1. : upright(); if (size * mix(1., ${SMALLER} * more, air) <= 1.) return;
  vec2 inkA = inkAt(A), inkB = inkAt(B), ink = position.x < .5 ? inkA : inkB; if (inkA.x + inkB.x <= 0. || keeps(A)) return;

  /* an edge knows its two faces: one that belongs to the back is not drawn */
  float outline = 0.;
  if (kind < 2.) {
    vec3 V = E / far; float l = dot(unfold(mod(line.w, 4096.)), V), r = dot(unfold(floor(line.w / 4096.)), V); if (max(l, r) <= 0.) return;
    outline = smoothstep(.01, -.01, min(l, r));
  }

  /* Width and strength. In the landscape there are two pens: a firm bright one for ridges, gables, corners and doors, and one for boards and
     small parts that is half as wide and a third as strong. On soft things such as rocks only the outline is firm, and on the sheet there is no other. */
  float firm = kind == 1. ? outline : smoothstep(.30, .46, weight), sharp = max(uView.y / 760., 1.), pixel = far / (uPx * uView.y * .001);
  float halo = sharp * uHalo * mix(5., 3.2, smoothstep(15., 70., far)) * mix(1., 1. / sqrt(more), air); vec2 look, page;
  if (kind == 4.) { look = vec2(1.05, .35 + .6 * weight); page = vec2(1., look.y); }
  else {
    look = mix(vec2(.85, .20 + .35 * weight), vec2(1.45 + .25 * outline, .86 + .14 * outline), firm);
    page = kind == 1. ? mix(vec2(.8, .6), vec2(1.2, 1.), weight) * vec2(1., outline) : mix(vec2(.8, 2. * weight), kind == 0. ? mix(vec2(.8, .78), vec2(1.2, 1.), outline) : vec2(1.6, 1.), firm);
  }
  look *= mix(vec2(1.), vec2(.75, .50), smoothstep(45., 150., far));                                  /* the farther away, the finer the pen */
  look = mix(look * vec2(sharp, 1.), page * vec2(uPen, 1.), air);
  float most = max(inkA.x, inkB.x), wide = look.x, strong = look.y * most * shown * smoothstep(1., 1.7, size * mix(1., more * mix(1., ${SMALLER}, outline), air)); if (strong <= 0.) return;
  strong *= ink.x / most * smoothstep(0., .25, own);                                                                            /* where only one end has ink, the line runs out toward the other */

  /* the pen runs a little past every corner */
  vec3 D = normalize(B - A); float past = kind == 0. || kind == 3. ? min(sharp * pixel * 11., whole * .08) * (.3 + .7 * seed) * weight * (1. - air) : 0.;
  if (way.x <= 0.) { a -= (viewMatrix * vec4(D, 0.)).xyz * past; way.x -= past; } if (way.y >= whole * .9999) { b += (viewMatrix * vec4(D, 0.)).xyz * past; way.y += past; }

  /* from the line to a ribbon on the screen, moved a little toward the eye, so that it lies on top of its own surface */
  float reach = wide * .5 + halo, up = kind == 4. ? (line.w > 0. ? closer(position.x < .5 ? to.x : to.z, line.w) + .1 : min(line.y * 20., 6.)) : .012 + far * (kind < 2. ? mix(.0016, .0028, air) : .005);
  gl_Position = ribbon(a, b, reach, wide * .4, up / max(length(position.x < .5 ? a : b), .5));

  /* just before the paint comes, lines glow like hot wire */
  vInk = vec4(mix(uLine, vec3(1.35, 1.02, .62), ink.y * .75) * (1. + 1.4 * ink.y), strong); vRibbon = vec4(position.y * reach, wide * .5, halo, pixel);
  vWay = vec4(mix(way.x, way.y, position.x), whole, slow ? pen : -9., ink.y); vKind = kind;
}`;

export const FRAGMENT = /* glsl */`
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
export const FILL = {
  vertexShader: /* glsl */`
attribute vec4 from, to, line;
uniform float uPx;
${ARRIVED}${RISEN}${ON_SHEET}${TREE}
void main() {
  gl_Position = vec4(2., 2., 2., 1.); vec3 P = from.xyz; if (uSheet < .5 || line.w <= 0. || onSheet(P) < .5 || inkAt(P).x < .5 || line.y * uPx * ${SMALLER} * upright() <= distance(P, cameraPosition)) return;
  float own; P = risen(P, 2., own); if (own <= 0.) return; vec2 q = position.x < .5 ? vec2(from.w, to.x) : position.x < 1.5 ? to.yz : vec2(0., line.w); q *= own;
  vec4 v = viewMatrix * vec4(P + uRight * q.x + uUpward * q.y, 1.), c = projectionMatrix * v, z = projectionMatrix * vec4(v.xy, v.z + closer(q.y, line.w), 1.); c.z = z.z / z.w * c.w; gl_Position = c;
}`,
  fragmentShader: /* glsl */`uniform float uDrawn; ${SHEET} void main() { gl_FragColor = vec4(fromScreen(sheet(0.)), uDrawn * (uSheet * 2. - 1.)); }`,
};
