// The last step: a soft glow around the brightest paint, the weave of the canvas, a gentle grade, and less light where words stand.
import * as T from 'three';
import { impasto, winterGround } from './oils.js';
import { drawable, smaller } from './drawable.js';
import { GRADED, MISTY } from './grade.js';
import { makeShade, SHADED } from './shade.js';

const WIPES = .62, SLOW = 1 / 24;                      // seconds that the brush needs for a whole picture, and the longest step of it: a new scene may need a moment for its first picture

const FULL = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

/* Keeps what is brighter than paint can be, lamps and windows, and a little of all light for the mist, see grade.js. A pixel that is "not a number" counts as black, or the glow would spread it over the whole picture.
   The test for that looks at the bits, because Safari's compiler removes every other one. */
const BRIGHT = /* glsl */`${MISTY}
uniform sampler2D uPicture; uniform vec2 uPixel; uniform float uFlat; varying vec2 vUv;
uniform vec4 uSource;
uniform vec3 uLight;
vec3 sane(vec3 c) { return any(greaterThanEqual(floatBitsToUint(c) & 0x7fffffffu, uvec3(0x7f800000u))) ? vec3(0.) : c; }
/* Let the gaps between roofs and branches shape the low sun. Trace toward
   its projected disc in the existing quarter-size glow pass. The sample
   offset is fixed to the canvas so the shafts stay still when paused. */
vec3 shafts(vec2 uv) {
  if (uSource.z <= 0.) return vec3(0.);
  vec2 ray = uSource.xy - uv;
  float d = length(ray * vec2(uSource.w, 1.));
  if (d > .92) return vec3(0.);
  float start = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  float light = 0.;
  for (int i = 0; i < 12; i++) {
    float t = (float(i) + start) / 12.;
    vec3 sampleC = sane(texture2D(uPicture, uv + ray * t).rgb);
    float bright = dot(sampleC, vec3(.36, .51, .13));
    light += smoothstep(.44, .96, bright) * (.45 + t);
  }
  return uLight * (light / 12. * uSource.z * (1. - smoothstep(.07, .92, d)));
}
void main() {
  vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) c += misty(min(sane(texture2D(uPicture, vUv + (vec2(i & 1, i >> 1) - .5) * 2. * uPixel).rgb), 6.), uFlat) * .25;
  gl_FragColor = vec4(c + shafts(vUv), 1.);
}`;
const BLUR = /* glsl */`
uniform sampler2D uPicture; uniform vec2 uStep; varying vec2 vUv;
void main() {
  vec3 c = texture2D(uPicture, vUv).rgb * .19;
  for (int i = 1; i < 6; i++) {
    vec2 o = uStep * float(i) * 1.6;
    c += (texture2D(uPicture, vUv + o).rgb + texture2D(uPicture, vUv - o).rgb) * exp(-float(i * i) * .10) * .19;
  }
  gl_FragColor = vec4(c * .82, 1.);
}`;
/* lit: the picture with the glow of its lamps, as light. shown: the same in the colors of the screen, with the grade of its hour. */
const LIT = /* glsl */`${GRADED}
uniform sampler2D uPicture, uGlow; uniform float uFlat; varying vec2 vUv;
vec3 lit(vec2 uv) {
  vec3 c = texture2D(uPicture, uv).rgb;
  float most = max(c.r, max(c.g, c.b)); if (most > 1.) c = mix(c / most, vec3(1.), min((most - 1.) * .10, .5));             /* a golden window stays golden */
  /* lamps glow golden, cold lights keep their color */
  vec3 glow = texture2D(uGlow, uv).rgb; return c + glow * mix(vec3(.8), vec3(.9, .56, .32), smoothstep(-.05, .15, (glow.r - glow.b) / (glow.r + glow.b + .001))) * (1. - .85 * min(most, 1.));
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 shown(vec2 uv) { return graded(toSRGB(clamp(lit(uv), 0., 1.)), 1. - uFlat); }`;
/* At a cut the light jumps to another hour, so the picture before is kept with the grade that it had. */
const KEEP = `${LIT} void main() { gl_FragColor = vec4(shown(vUv), 1.); }`;
const LAST = /* glsl */`${SHADED}${LIT}
uniform sampler2D uBefore; uniform vec2 uSize, uWipe;
#ifdef PORTRAIT
${impasto}
#endif
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
/* A broad brush paints this picture over the one before, in two coats of long strokes. uWipe: how far it has come, 0 to 1, and a number that makes every time different.
   x: is it here already? y: how much lighter or darker the wet paint is right behind the bristles. */
vec2 wiped(vec2 uv) {
  float wide = uSize.x / uSize.y, turn = (wide < 1. ? .62 : .24) * (fract(uWipe.y * .5) < .25 ? 1. : -1.), c = cos(turn), s = sin(turn), here = 0., wet = 0.;
  vec2 p = mat2(c, -s, s, c) * ((uv - .5) * vec2(wide, 1.)); float far = .5 * (wide * c + abs(s));
  for (int k = 0; k < 2; k++) {
    float coat = float(k), v = p.y / (.20 - .05 * coat) + 20. + coat * .37, row = floor(v), f = fract(v), rnd = hash(vec2(row, coat * 7. + uWipe.y)), hair = hash(vec2(floor(f * 26.), row + uWipe.y));
    float go = clamp((uWipe.x - rnd * .30 - coat * .22) / .48, 0., 1.), x = hash(vec2(row, uWipe.y + 3.)) < .5 ? p.x : -p.x, head = mix(-far - .3, far + .45, go * go * (3. - 2. * go)) - hair * .16 - abs(f - .5) * .22;
    float inside = step(x, head) * step(.045 + .05 * hash(vec2(floor(x * 14.), row)), min(f, 1. - f) + .5 * coat);
    here = max(here, inside); wet += inside * (hair - .5) * .22 * smoothstep(.34, 0., head - x);
  }
  return vec2(max(here, step(.97, uWipe.x)), wet);
}
void main() {
  vec3 c = shown(vUv); vec2 p = vUv * uSize, q = vUv - .5;
  #ifdef PORTRAIT
  c = strokes(vUv, c);
  #endif
  if (uWipe.x < 1.) { vec2 w = wiped(vUv); c = mix(texture2D(uBefore, vUv).rgb, c * (1. + .45 * w.y), w.x); }
  float grain = hash(floor(p / 1.5)) - .5, weave = sin(p.x * 1.9) * sin(p.y * 1.9) * .5 + grain * .5;
  c = clamp(c * (1. + weave * .018) * (1. - dot(q, q) * .22 * (1. - uFlat)), 0., 1.);             /* paint brighter than white would show through the shade */
  gl_FragColor = vec4(shaded(c, vUv, grain / 255.), 1.);
}`;

/**
 * Draw the scene into `picture`, then call show(). uFlat: a uniform, 1 while the picture has to equal the sheet of paper on the page exactly, see drawing/sheet.js. Then nothing glows.
 * wipe(): the next picture is painted over the last one, for hidden cuts in a film.
 * grade: the uniforms of grade.js. samples: how often the edges of a pixel are looked at. small: the picture takes about half the memory, if the card can do that.
 */
export function makeFinish(renderer, uFlat, { samples = 4, small = false, grade = {} } = {}) {
  const target = (options = {}) => new T.WebGLRenderTarget(8, 8, { ...drawable(renderer), depthBuffer: false, ...options });
  // nobody reads the depth of the finished picture, so it is not worked out from the samples
  const picture = target({ ...(small && smaller(renderer, samples) || drawable(renderer, samples)), depthBuffer: true, resolveDepthBuffer: false });
  const kept = target(), a = target(), b = target(), pixel = { value: new T.Vector2() }, size = { value: new T.Vector2() }, shade = makeShade();
  const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false });
  const source = new T.Vector4(), sunlight = new T.Vector3();
  const bright = pass(BRIGHT, { uPicture: { value: picture.texture }, uPixel: pixel, uFlat, ...grade,
    uSource: { value: source }, uLight: { value: sunlight } });
  const blur = pass(BLUR, { uPicture: { value: null }, uStep: { value: new T.Vector2() } });
  let full = false;                                    // is there a picture in the big target?
  const wiping = { value: new T.Vector2(1, 0) }, keep = pass(KEEP, { uPicture: { value: picture.texture }, uGlow: { value: a.texture }, uFlat, ...grade });
  const last = pass(LAST, { uPicture: { value: picture.texture }, uGlow: { value: a.texture }, uBefore: { value: kept.texture }, uWipe: wiping, uSize: size, uFlat, ...grade, ...shade.uniforms });
  const oils = pass('#define PORTRAIT\n' + LAST, last.uniforms);
  const bank = pass(winterGround, { uPicture: { value: a.texture }, uStep: { value: new T.Vector2() }, uWalk: { value: 0 } });
  let portrait = false;
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2)), scene = new T.Scene(), camera = new T.Camera();
  sheet.frustumCulled = false;
  scene.add(sheet);

  /* The samples have a depth buffer, and three.js makes a second one for the finished picture. That one only takes memory.
     Headsets draw the samples right into the picture. There is only one depth buffer then, and it stays. */
  function lighten() {
    renderer.initRenderTarget(picture);
    const gl = renderer.getContext(), made = renderer.properties.get(picture);
    if (!made.__webglMultisampledFramebuffer) return;
    renderer.state.bindFramebuffer(gl.FRAMEBUFFER, made.__webglFramebuffer);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null);
    renderer.state.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteRenderbuffer(made.__webglDepthbuffer);
    made.__webglDepthbuffer = null;
  }

  const draw = (material, to) => { sheet.material = material; renderer.setRenderTarget(to); renderer.render(scene, camera); };
  const smear = (from, to, x, y) => { blur.uniforms.uPicture.value = from.texture; blur.uniforms.uStep.value.set(x, y); draw(blur, to); };
  return {
    picture,
    materials: [bright, blur, last, keep, bank, oils],
    // The chapel close-up has a clear gap between the actor and the
    // far bank. Reuse the glow buffers before the light pass so the
    // moving silhouette stays sharp all the way out to the flyaway hair.
    focus(subject, eye) {
      portrait = true;
      const unit = .004 * picture.height;
      smear(picture, a, unit / picture.width, 0);
      bank.uniforms.uStep.value.set(picture.width / picture.height, unit / picture.height);
      bank.uniforms.uWalk.value = subject.userData.stride;
      draw(bank, picture);
      const clear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(subject, eye);
      renderer.autoClear = clear;
    },
    /** What is in the picture now is kept, and the next pictures are painted over it. Not if there is none, because the window has just got another size. */
    wipe() {
      if (!full) return;
      const share = small ? .5 : 1;
      kept.setSize(Math.max(Math.round(picture.width * share), 1), Math.max(Math.round(picture.height * share), 1));
      draw(keep, kept);
      renderer.setRenderTarget(null);
      wiping.value.set(0, wiping.value.y + 1);
    },
    /** Less light where words stand, see shade.js. */
    shade: shade.set,
    /** w, h: in real pixels. dpr: real pixels per pixel of the page. beyond: { above, below }, what of the picture lies outside of the window, in pixels of the page. */
    resize(w, h, dpr, beyond) {
      picture.setSize(w, h);
      full = false;
      lighten();
      for (const small of [a, b]) small.setSize(Math.max(w >> 2, 1), Math.max(h >> 2, 1));
      pixel.value.set(1 / w, 1 / h);
      size.value.set(w, h);
      shade.resize(w / dpr, h / dpr, beyond);
    },
    /** dt: seconds since the last picture. */
    show(dt, eye, U) {
      shade.step(dt);
      // Direction, never position. The same projection works through
      // the low windscreen and through a moving, off-axis film lens.
      const sun = U.uSun.value, strength = U.uSunC.value;
      source.set(sun.x, sun.y, sun.z, 0).applyMatrix4(eye.matrixWorldInverse).applyMatrix4(eye.projectionMatrix);
      const low = 1 - T.MathUtils.smoothstep(sun.y, .13, .52);
      if (source.w > .1 && low > 0 && strength.x > 1 && !uFlat.value) {
        const x = .5 + source.x * .5 / source.w, y = .5 + source.y * .5 / source.w;
        const edge = Math.max(Math.abs(x - .5), Math.abs(y - .5));
        const visible = 1 - T.MathUtils.smoothstep(edge, .42, .57);
        source.set(x, y, visible * low * (1 - U.uAir.value) * Math.min(strength.x - 1, 1) * .21, picture.width / picture.height);
        sunlight.copy(strength).multiplyScalar(1 / strength.x);
      } else source.z = 0;
      if (wiping.value.x < 1 && (wiping.value.x = Math.min(wiping.value.x + Math.min(dt, SLOW) / WIPES, 1)) === 1) kept.setSize(8, 8);
      draw(bright, a);
      for (const reach of [1, 2.2]) { smear(a, b, reach / a.width, 0); smear(b, a, 0, reach / a.height); }
      draw(portrait ? oils : last, null);
      portrait = false;
      full = true;
    },
    dispose() { for (const target of [picture, kept, a, b]) target.dispose(); for (const material of [bright, blur, last, keep, bank, oils]) material.dispose(); sheet.geometry.dispose(); },
  };
}
