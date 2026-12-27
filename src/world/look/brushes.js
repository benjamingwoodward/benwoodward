// The brushes: 32 strokes drawn in code when the page loads. Each has bristle streaks, a wet start, a dry end and real thickness.
import * as T from 'three';
import { drawable } from './drawable.js';
import { BRUSH, COLUMNS, ROWS, TILE } from './materials.js';

/** For a vertex shader: where in the atlas stroke n is. k: the corner, -.5 to .5. flip: -1 mirrors the stroke. */
export const ATLAS = /* glsl */`
vec2 brush(vec2 k, float n, float flip) {
  vec2 cell = vec2(mod(n, ${COLUMNS}.), floor(n / ${COLUMNS}.));
  return (cell + vec2(k.x + .5, clamp(k.y * flip + .5, .012, .988))) / vec2(${COLUMNS}., ${ROWS}.);
}`;

/** The fragment shader of a stroke: two pigments that did not mix completely, and light on the ridges that the bristles left. */
export const DAB = /* glsl */`
uniform sampler2D uAtlas; varying vec2 vUv; flat varying vec3 vC, vC2, vShine; flat varying vec4 vRelief; flat varying float vDry;
void main() {
  vec4 b = texture2D(uAtlas, vUv); float a = clamp((b.a - vDry) / max(fwidth(b.a), .004) + .5, 0., 1.); if (a < .02) discard;
  vec2 n = b.rg * 2. - 1.; float d = dot(n, vRelief.xy); vec3 c = mix(vC, vC2, b.b); c *= 1. + d * (d > 0. ? .55 : .42);
  float h = 1. - length(n * .9 - vRelief.zw); c += vShine * pow(clamp(h, 0., 1.), 9.) * .55;
  gl_FragColor = vec4(c, a);
}`;

/* Draws height (red), how much paint there is (green) and streaks of a second color (blue). x runs along a stroke, y across it. */
const SHAPE = /* glsl */`
varying vec2 vUv;
float bump(float x) { return exp(-x * x); }                /* not with pow(): below 0 that is undefined, and Safari makes use of it */
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
float n2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y);
}

/* The lines that single hairs leave behind. */
float hairs(float x, float y, float s, float fine) {
  float w = y + .035 * sin(x * 1.7 + s * 5.) * sin(y * 3. + s);
  return n1(w * 9. * fine + s * 31.) * .40 + n1(w * 21. * fine + s * 57.) * .34 + n1(w * 47. * fine + s * 91.) * .26;
}

void main() {
  vec2 g = vUv * vec2(${COLUMNS}., ${ROWS}.), id = floor(g), q = fract(g);
  float row = id.y, s = id.x + row * 4. + 1., r1 = h1(s * 3.17), r2 = h1(s * 7.31), r3 = h1(s * 11.7);
  float x = q.x * 4., y = q.y * 2. - 1.;               // x: 0 to 4 stroke widths, y: -1 to 1

  /* dry: how early the paint runs out. fine: how thin the hairs are. ridge: how thick the paint is. wob: how shaky the edge is.
     round_: how round the ends are. taper: how pointed it ends. gap: how much shows through. */
  float bend = (r1 - .5) * .5, dry = .55, fine = 1., ridge = 1., wob = 1., start = .16, stop = 3.84, round_ = .22, taper = 0., gap = 1.;
  if (row < .5)       { dry = .55 + .3 * r2; }                                                          // long: loaded start, broken end
  else if (row < 1.5) { dry = .18 + .15 * r2; ridge = 1.35; fine = .8; round_ = .3; }                   // loaded: thick and closed
  else if (row < 2.5) { dry = .10; ridge = .55; fine = .55; wob = 1.5; round_ = .45; bend *= 1.4; }     // soft: a wide wet brush
  else if (row < 3.5) { dry = 1.15 + .35 * r2; fine = 1.25; ridge = .8; gap = 1.35; }                   // dry: more gaps than paint
  else if (row < 4.5) { dry = .16; start = .20; stop = 3.8; round_ = .95; ridge = 1.2; fine = .75; bend *= .8; taper = .15; }   // dab: round at both ends
  else if (row < 5.5) { dry = .30 * r2; ridge = .22; fine = .5; round_ = .10; wob = .7; bend *= .25; }  // knife: a flat slab with a thick rim
  else if (row < 6.5) { dry = .25; taper = .92; round_ = .5; fine = .8; bend *= 2.; ridge = 1.1; }      // flick: ends in a point
  else                { dry = .05; round_ = 1.6; ridge = .9; fine = .5; bend = 0.; }                    // drop: a round blob

  float t = x / 4., c = t - .5;
  y += bend * (c * c * 4. - .33) + .03 * wob * sin(x * 2.1 + r3 * 20.);
  float open = .74 * (1. - taper * smoothstep(.12, 1., t)) * (1. - .12 * (1. - smoothstep(0., .25, t)));
  if (row > 6.5) { open = .80; x = (x - 2.) * (id.x < 1.5 ? .5 : .32) * (1.18 + .5 * r1) + 2.; }        // drops use only the middle of their cell
  float side = open - abs(y) + .10 * wob * (n1(x * 1.7 + sign(y) * 7. + s * 13.) - .5) + .05 * (n1(x * 7. + sign(y) * 3. + s * 5.) - .5);
  float hair = hairs(x, y, s, fine), streak = n2(vec2(x * 1.6 + s * 9., y * 17. * fine + s * 3.)), grain = n2(vec2(x * 21., y * 21.) + s * 17.);
  float from = start + round_ * y * y + .12 * n1(y * 5. + s * 11.) * wob;
  float to = stop - round_ * y * y * 1.1 - .10 * n1(y * 6. + s * 5.) - dry * .95 * pow(n1(y * 8. * fine + s * 17.) * .6 + n1(y * 19. * fine + s * 3.) * .4, 1.4);
  if (row > 6.5) {
    vec2 e = normalize(vec2(x - 2., y) + 1e-4);
    side = .76 - length(vec2(x - 2., y * .525)) * 2. + .10 * sin(e.x * 2.3 + e.y * 3.1 + s) + .06 * sin(e.y * 5. - e.x * 3. + s * 2.);
    from = -9.; to = 9.;
  }

  float d = min(side, min(x - from, to - x) * 1.6);    // distance to the outline
  float wet = 1. - dry * smoothstep(.10, 1.05, t), rough = smoothstep(.16, .60, hair * .55 + streak * .33 + grain * .22);
  float cover = smoothstep(-.02, .16, d);
  cover = min(cover, cover * mix(rough * 1.15, 1., clamp(wet * 1.35 - .12, 0., 1.)));
  cover *= mix(1., smoothstep(.18, .5, hair * .6 + streak * .4), clamp((gap - 1.) * 2. + dry * .22, 0., 1.));

  /* paint is pushed to the rim, and piles up where the brush lands and where it lifts */
  float rim = bump((side - .13) / .075) * (.55 + .45 * n1(x * 2.3 + sign(y) * 4. + s));
  float pile = bump((x - from - .22) / .13) + .55 * bump((to - x - .16) / .10) * (1. - .7 * dry);
  float H = smoothstep(.0, .22, d) * (.34 + ridge * (hair - .5) * .85 + .20 * (streak - .5) * ridge + .46 * rim + .40 * pile * step(row, 6.5)) * (.45 + .55 * wet);
  if (row > 4.5 && row < 5.5) H += .30 * smoothstep(.55, .0, side) * step(0., y) + .05 * grain;
  if (row > 6.5) H = smoothstep(0., .5, d) * (.55 + .25 * hair);
  float second = clamp(hair * .75 + streak * .35 - .02, 0., 1.);
  if (row > 4.5 && row < 5.5) second = mix(.30, second, .40);                                           // a knife mixes well, or its slabs would look like wood
  gl_FragColor = vec4(H * smoothstep(.12, .5, cover), cover, second, 1.);
}`;

/* Turns the height into a slope. */
const SLOPE = /* glsl */`
uniform sampler2D uH; uniform vec2 uPixel; varying vec2 vUv;
void main() {
  vec2 a = vec2(uPixel.x, 0.), b = vec2(0., uPixel.y); vec4 c = texture2D(uH, vUv);
  vec2 n = vec2(texture2D(uH, vUv - a).r - texture2D(uH, vUv + a).r, texture2D(uH, vUv - b).r - texture2D(uH, vUv + b).r) * 5.;
  gl_FragColor = vec4(n / sqrt(1. + dot(n, n)) * .5 + .5, c.b, c.g);
}`;

const SMOOTH = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 4, depthBuffer: false };

/** Draws one full picture with a fragment shader. The page goes on while the graphics card translates it: on Windows that takes up to a second. */
export async function bake(renderer, target, fragmentShader, uniforms = {}, options = {}) {
  const material = new T.ShaderMaterial({ ...options, uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, depthTest: false, depthWrite: false });
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), material), scene = new T.Scene(), camera = new T.Camera();
  sheet.frustumCulled = false;
  scene.add(sheet);
  renderer.setRenderTarget(target);
  const ready = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  await ready;
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  sheet.geometry.dispose();
  material.dispose();
}

/**
 * The stroke atlas. Red, green: slope of the paint. Blue: streaks of a second color. Alpha: how much paint there is; a higher threshold means a drier brush.
 * shape: another drawing with the same cells and channels, for leaves and needles.
 */
export async function makeBrushes(renderer, width = 2048, shape = SHAPE) {
  const height = width / 2, raw = new T.WebGLRenderTarget(width, height, { ...drawable(renderer), depthBuffer: false }), atlas = new T.WebGLRenderTarget(width, height, SMOOTH);
  await bake(renderer, raw, shape);
  await bake(renderer, atlas, SLOPE, { uH: { value: raw.texture }, uPixel: { value: new T.Vector2(1 / width, 1 / height) } });
  raw.dispose();
  return atlas;
}

const COAT_VERTEX = /* glsl */`
in vec4 a, b; out vec2 vUv, vOff; flat out vec2 vId; out vec2 vTurn;
${ATLAS}
void main() {
  vec2 k = position.xy * a.zw * vec2(1.08, 1.35); vTurn = vec2(cos(b.x), sin(b.x));
  vec2 p = vec2(k.x * vTurn.x - k.y * vTurn.y, k.x * vTurn.y + k.y * vTurn.x);
  vOff = -p; vId = vec2(fract(b.w), floor(b.w) / 255.); vUv = brush(position.xy, b.z, 1.);
  gl_Position = vec4((a.xy + p) * 2. - 1., b.y * 1.8 - .9, 1.);
}`;
const COAT_FRAGMENT = /* glsl */`
uniform sampler2D uAtlas; in vec2 vUv, vOff; flat in vec2 vId; in vec2 vTurn; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
void main() {
  vec4 t = texture(uAtlas, vUv); if (t.a < .4) discard;
  vec2 n = t.rg * 2. - 1.;
  o0 = vec4(vOff * 4. + .5, vId);
  o1 = vec4(vec2(n.x * vTurn.x - n.y * vTurn.y, n.x * vTurn.y + n.y * vTurn.x) * .5 + .5, t.b, t.a);
}`;

/** The picture that is being drawn into does not need its depth any more: that takes as much room as one of its colors. */
function dropDepth(renderer) {
  const gl = renderer.getContext(), depth = gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
  gl.deleteRenderbuffer(depth);
}

/**
 * A coat of paint that can be tiled over any surface: hundreds of overlapping strokes that all run along x. The underpainting is made of it.
 * First picture: how far each point is from the middle of its own stroke (red, green), and two random numbers of that stroke (blue, alpha),
 * so that a shader can give every stroke a single color. Second picture: slope of the paint (red, green), streaks (blue), thickness (alpha).
 */
export function makeCoat(renderer, atlas, size = 1024) {
  const COUNT = 760, LENGTH = .72 / TILE, WIDTH = .17 / TILE, TURN = .10, KINDS = [BRUSH.long, BRUSH.loaded, BRUSH.loaded, BRUSH.soft, BRUSH.knife];
  const target = new T.WebGLRenderTarget(size, size, { ...SMOOTH, count: 2, depthBuffer: true, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping });
  let seed = 5;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, a = [], b = [];
  for (let i = 0; i < COUNT; i++) {
    const x = random(), y = (i / COUNT + random() * .02) % 1, turn = (random() + random() - 1) * TURN, length = LENGTH * (.6 + .8 * random()), width = WIDTH * (.7 + .7 * random());
    const depth = random(), kind = KINDS[random() * 5 | 0] + (random() * 4 | 0), id = random() + Math.floor(random() * 255);
    // copies all around, so that the tile has no seam
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { a.push(x + u, y + v, length, width); b.push(turn, depth, kind, id); }
  }
  const quad = new T.PlaneGeometry(1, 1), strokes = new T.InstancedBufferGeometry();
  strokes.index = quad.index;
  strokes.setAttribute('position', quad.attributes.position);
  strokes.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(a), 4));
  strokes.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(b), 4));
  const material = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { uAtlas: { value: atlas.texture } }, side: T.DoubleSide, vertexShader: COAT_VERTEX, fragmentShader: COAT_FRAGMENT });
  const mesh = new T.Mesh(strokes, material), scene = new T.Scene(), before = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha();
  mesh.frustumCulled = false;
  scene.add(mesh);
  renderer.setClearColor(0x808080, .5);
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, new T.Camera());
  dropDepth(renderer);
  renderer.setRenderTarget(null);
  renderer.setClearColor(before, alpha);
  strokes.dispose();
  material.dispose();
  return target;
}
