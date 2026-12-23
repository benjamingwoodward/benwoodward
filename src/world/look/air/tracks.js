// What wheels press into the ground: a picture of the whole island that remembers where they rolled and where they slid.
// ground.js reads it for every stroke, so a track is not a line on top of the paint. The strokes themselves turn and darken.
import * as T from 'three';

const TIRE = .30, FOOT = .62;                          // width of a print, and its length when the wheel slides sideways, in meters
const LASTS = 110;                                     // seconds until a print has faded
const SWEEP = 4;                                       // seconds in which the whole picture is faded once, strip by strip
const STEP = .07;                                      // a wheel prints again after this many meters

/** How deep a rolling wheel presses into each surface, and how much a sliding one smears. What is not listed takes nothing. */
const PRESS = { snow: .7, deepsnow: 1, sand: .9, grass: .55, dirt: .4 }, SMEAR = { asphalt: .9, cobble: .7, wood: .5, dirt: .6, snow: .3, grass: .8, ice: .3 };

/**
 * For ground.js, after `struct Earth` and `onMap`. Call trodden(e, p) at the end of earthAt.
 * uTracks: red and green say which way the wheel went (as a doubled angle, because a track has no front), blue is rubber and wet, alpha is depth.
 */
export const TRACKS = /* glsl */`
uniform sampler2D uTracks;
void trodden(inout Earth e, vec2 p) {
  vec2 uv = onMap(p); vec4 t = textureLod(uTracks, uv, 0.); if (t.a + t.b < .03) return;
  vec2 w = t.rg * 2. - 1.; float a = .5 * atan(w.y, w.x + 1e-5), deep = smoothstep(.04, .55, t.a), h = .11 / 160.;
  vec2 along = vec2(cos(a), sin(a)), wall = vec2(textureLod(uTracks, uv + vec2(h, 0.), 0.).a - textureLod(uTracks, uv - vec2(h, 0.), 0.).a, textureLod(uTracks, uv - vec2(0., h), 0.).a - textureLod(uTracks, uv + vec2(0., h), 0.).a);
  if (max(deep, t.b) > .25) e.dir = along;
  bool loose = e.kind == SNOW || e.kind == SAND;
  if (loose) e.N = normalize(e.N + vec3(wall.x, 0., wall.y) * .9);                          /* the sides of the groove catch the light */
  vec3 pressed = e.kind == SNOW ? vec3(.52, .60, .82) : e.kind == SAND ? vec3(.64, .58, .62) : e.kind == GRASS ? vec3(.74, .72, .56) : vec3(.70, .66, .72);
  e.color *= mix(vec3(1.), pressed, deep);
  e.color = mix(e.color, e.kind == SNOW ? vec3(.36, .40, .56) : e.kind == GRASS ? vec3(.19, .13, .10) : vec3(.045, .042, .075), t.b * .82);
}`;

const PRINT = {
  vertexShader: /* glsl */`
    attribute vec4 mark; attribute vec2 way; varying vec2 vAcross; varying vec4 vMark;
    void main() { vAcross = way; vMark = mark; gl_Position = vec4(position.x / 80., -position.z / 80., 0., 1.); }`,
  fragmentShader: /* glsl */`
    varying vec2 vAcross; varying vec4 vMark;
    void main() { float a = vMark.a * smoothstep(1., .55, abs(vAcross.x)); gl_FragColor = vec4(vMark.rgb, a); }`,
};
const WIPE = {
  uniforms: { uLess: { value: 0 } },
  vertexShader: 'uniform vec2 uStrip; void main() { gl_Position = vec4(position.x * 2., mix(uStrip.x, uStrip.y, position.y + .5), 0., 1.); }',
  fragmentShader: 'uniform float uLess; void main() { gl_FragColor = vec4(0., 0., uLess, uLess); }',
};

export function makeTracks({ stage, U }) {
  const { renderer, ground } = stage, scene = new T.Scene(), camera = new T.Camera();
  const blank = new T.DataTexture(new Uint8Array([128, 128, 0, 0]), 1, 1);
  blank.needsUpdate = true;
  U.uTracks = { value: blank };
  let target = null, size = 0;

  // Four prints per picture, one for each wheel. A print is a rectangle from where the wheel was to where it is.
  const corners = new Float32Array(16 * 3), marks = new Float32Array(16 * 4), ways = new Float32Array(16 * 2), prints = new T.BufferGeometry();
  for (const [name, array, n] of [['position', corners, 3], ['mark', marks, 4], ['way', ways, 2]]) prints.setAttribute(name, new T.BufferAttribute(array, n).setUsage(T.DynamicDrawUsage));
  prints.setIndex([0, 1, 2, 3].flatMap(i => [0, 1, 2, 2, 1, 3].map(k => i * 4 + k)));
  const over = { transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending };
  const print = new T.Mesh(prints, new T.ShaderMaterial({ ...PRINT, ...over, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquationAlpha: T.MaxEquation, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor }));
  const wipe = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ ...WIPE, uniforms: { uLess: { value: 0 }, uStrip: { value: new T.Vector2() } }, ...over, blendEquation: T.ReverseSubtractEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor }));
  print.renderOrder = 1;
  for (const mesh of [print, wipe]) { mesh.frustumCulled = false; scene.add(mesh); }

  const last = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, on: false }));
  let cuts = -1, soaked = 0, strip = 0, since = LASTS, owed = 0;

  /** One rectangle. dx, dz: from the old place to the new one. */
  const stamp = (i, x, z, dx, dz, length, width, deep, smear) => {
    const ux = dx / length, uz = dz / length, twice = 2 * Math.atan2(uz, ux), reach = .06;
    for (let k = 0; k < 4; k++) {
      const side = k & 1 ? 1 : -1, end = k & 2 ? reach : -length - reach, v = i * 4 + k;
      corners[v * 3] = x + ux * end - uz * side * width; corners[v * 3 + 2] = z + uz * end + ux * side * width;
      marks[v * 4] = .5 + .5 * Math.cos(twice); marks[v * 4 + 1] = .5 + .5 * Math.sin(twice); marks[v * 4 + 2] = smear; marks[v * 4 + 3] = deep;
      ways[v * 2] = side;
    }
  };

  /** Looks at the four wheels. Returns true if one of them left something. */
  const roll = (car, wetRoad) => {
    let any = false;
    if (car.cuts !== cuts || car.carried) { cuts = car.cuts; for (const spot of last) spot.on = false; return false; }
    if (car.wet > .06) soaked = 1;
    car.wheels.forEach((wheel, i) => {
      const spot = last[i], dx = wheel.x - spot.x, dz = wheel.z - spot.z, length = Math.hypot(dx, dz), v = i * 4;
      for (let k = 0; k < 4; k++) marks[(v + k) * 4 + 3] = 0;
      const touches = wheel.load > .05 && wheel.ground < ground.height(wheel.x, wheel.z) + .25 && car.wet < .3;      // not in the air, not on a bridge
      if (!touches || !spot.on || length > 2) { spot.x = wheel.x; spot.z = wheel.z; spot.on = touches; return; }
      if (length < STEP) return;
      const turned = car.yaw - (i < 2 ? car.steer : 0), aside = Math.abs(dx * Math.cos(turned) - dz * Math.sin(turned)) / length;
      const slide = Math.max(Math.min(aside * 2.2 - .35, 1), i > 1 ? Math.min(Math.max(Math.abs(car.slip) * .3 - .3, 0), 1) : 0, 0) * Math.min(Math.abs(car.speed) / 3, 1);
      const hard = wheel.surface === 'asphalt' || wheel.surface === 'cobble', damp = hard ? Math.max(soaked * .55, wetRoad * .30) : 0;
      const deep = Math.max((PRESS[wheel.surface] ?? 0) * Math.min(.6 + .4 * wheel.load, 1), damp), smear = slide * (SMEAR[wheel.surface] ?? 0);
      if (Math.max(deep, smear) > .02) { stamp(i, wheel.x, wheel.z, dx, dz, length, (TIRE + (FOOT - TIRE) * aside) / 2, Math.max(deep, smear * .9), smear); any = true; }
      spot.x = wheel.x; spot.z = wheel.z;
      if (hard) soaked = Math.max(soaked - length / 4 / 30, 0);                                        // a wet tire is dry again after 30 meters
    });
    return any;
  };

  return {
    /** Call once per frame. wetRoad: 0 to 1. */
    update(car, wetRoad, dt) {
      if (!target) return;
      const any = roll(car, wetRoad);
      since = any ? 0 : since + dt;
      if (since > LASTS + SWEEP) return;               // nothing left to fade
      if (any) for (const name in prints.attributes) prints.attributes[name].needsUpdate = true;
      print.visible = any;

      // Fading the whole picture at once would show in the frame rate, so every frame takes care of one strip.
      const from = strip, to = Math.min(strip + dt / SWEEP, 1);
      wipe.material.uniforms.uStrip.value.set(from * 2 - 1, to * 2 - 1);
      owed += SWEEP / LASTS * 255 * (to - from);
      wipe.material.uniforms.uLess.value = Math.round(SWEEP / LASTS * 255) / 255;
      strip = to >= 1 ? 0 : to;

      const before = renderer.getRenderTarget(), { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(before);
      renderer.autoClear = autoClear;
    },
    /** level: 0 to 3, as everywhere in the look. */
    quality(level) {
      const wanted = level > 1 ? 2048 : 1024;
      if (wanted === size) return;
      size = wanted;
      target?.dispose();
      target = new T.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
      const before = renderer.getRenderTarget(), color = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(target); renderer.setClearColor(0x808000, 0); renderer.clear(); renderer.setRenderTarget(before); renderer.setClearColor(color, alpha);
      U.uTracks.value = target.texture;
      for (const spot of last) spot.on = false;
      since = LASTS + SWEEP + 1;
    },
    dispose() { target?.dispose(); blank.dispose(); prints.dispose(); print.material.dispose(); wipe.geometry.dispose(); wipe.material.dispose(); },
  };
}
