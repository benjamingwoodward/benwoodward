// The last step: a soft glow around the brightest paint, the weave of the canvas, and a gentle grade.
import * as T from 'three';

const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/* Keeps only what is brighter than paint can be: lamps and windows. */
const BRIGHT = /* glsl */`
uniform sampler2D uPicture; uniform vec2 uPixel; varying vec2 vUv;
void main() {
  vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) c += max(min(texture2D(uPicture, vUv + (vec2(i & 1, i >> 1) - .5) * 2. * uPixel).rgb, 6.) - .92, 0.) * .25;
  gl_FragColor = vec4(c, 1.);
}`;
const BLUR = /* glsl */`
uniform sampler2D uPicture; uniform vec2 uStep; varying vec2 vUv;
void main() {
  vec3 c = texture2D(uPicture, vUv).rgb * .19;
  for (int i = 1; i < 6; i++) { vec2 o = uStep * float(i) * 1.6; c += (texture2D(uPicture, vUv + o).rgb + texture2D(uPicture, vUv - o).rgb) * exp(-float(i * i) * .10) * .19; }
  gl_FragColor = vec4(c * .82, 1.);
}`;
const LAST = /* glsl */`
uniform sampler2D uPicture, uGlow; uniform vec2 uSize; varying vec2 vUv;
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = min(texture2D(uPicture, vUv).rgb, 1.) + texture2D(uGlow, vUv).rgb * vec3(1., .62, .36) * .9; vec2 p = vUv * uSize, q = vUv - .5;
  float weave = sin(p.x * 1.9) * sin(p.y * 1.9) * .5 + (hash(floor(p / 1.5)) - .5) * .5;
  gl_FragColor = vec4(toSRGB(clamp(c, 0., 1.)) * (1. + weave * .018) * (1. - dot(q, q) * .22), 1.);
}`;

/** Draw the scene into `picture`, then call show(). samples: how often the edges of a pixel are looked at. */
export function makeFinish(renderer, samples = 4) {
  const target = (options = {}) => new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: false, ...options });
  const picture = target({ samples, depthBuffer: true }), a = target(), b = target(), pixel = { value: new T.Vector2() }, size = { value: new T.Vector2() };
  const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false });
  const bright = pass(BRIGHT, { uPicture: { value: picture.texture }, uPixel: pixel });
  const blur = pass(BLUR, { uPicture: { value: null }, uStep: { value: new T.Vector2() } });
  const last = pass(LAST, { uPicture: { value: picture.texture }, uGlow: { value: a.texture }, uSize: size });
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2)), scene = new T.Scene(), camera = new T.Camera();
  sheet.frustumCulled = false;
  scene.add(sheet);

  const draw = (material, to) => { sheet.material = material; renderer.setRenderTarget(to); renderer.render(scene, camera); };
  const smear = (from, to, x, y) => { blur.uniforms.uPicture.value = from.texture; blur.uniforms.uStep.value.set(x, y); draw(blur, to); };
  return {
    picture,
    materials: [bright, blur, last],
    resize(w, h) {
      picture.setSize(w, h);
      for (const small of [a, b]) small.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
      pixel.value.set(1 / w, 1 / h);
      size.value.set(w, h);
    },
    show() {
      draw(bright, a);
      for (const reach of [1, 2.2]) { smear(a, b, reach / a.width, 0); smear(b, a, 0, reach / a.height); }
      draw(last, null);
    },
    dispose() { for (const target of [picture, a, b]) target.dispose(); for (const material of [bright, blur, last]) material.dispose(); sheet.geometry.dispose(); },
  };
}
