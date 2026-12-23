// The plain look: correct light and nothing else.
//
// A look decides how everything is drawn. createLook(stage) gets the stage and returns:
//   dress(part)             gives new meshes their materials; may take its time and return a promise. See makePart in stage.js.
//                           mesh.userData.lines holds what drawPiece in painter.js has found
//   paint(part)             optional: the same part a second time, now with mesh.userData.strokes, what paintPart has found
//   material(vertex, fragment, options)   for others who bring their own shapes. The fragment shader may use everything in COMMON, and
//                           lit(color, P, N, sky, lamp, glow)   how a surface of this color looks at P, with the haze in front of it
//                           arrived(P, rnd)                     0 to 1: is the point finished, or still a sketch?
//                           put(color, alpha)                   the end of every shader. All colors are linear
//   scene                   where others may add their objects
//   casters                 its own objects that throw shadows (trees)
//   lights, air             optional: its own list of lights, and one for the island seen from the air, see light.js
//   warm()                  optional: translates all shaders in the background, resolves when that is done
//   resize(w, h, dpr)       the picture has a new size, in real pixels
//   quality(level)          0 (weak phone) to 3 (strong computer)
//   render(camera, time, dt, jumped)   jumped: the camera is somewhere else than a moment ago
//   follow({ drive, road })  optional, called once: what the car does, for tracks and spray
//   arrive(x, z, radius)    everything inside this circle shall be finished, the rest may still be a sketch. Called in every frame
//   arrive('all')           everything shall be finished
//   arrive('here', x, z, radius)   from now on exactly this circle is finished, and those told right after it. The rest is a sketch (again)
//   finish()                the sketch itself is complete at once, no line is still being drawn (optional)
//   shake(at, strength)     optional: something has hit the tree at this point, from 0 to 1
//   dispose()
import * as T from 'three';
import { heavens } from './heavens.js';
import { makeTrees } from './trees.js';
import { makeWeather } from './weather.js';

const TONE = /* glsl */`
float arrived(vec3 P, float rnd) { return 1.; }
vec3 lit(vec3 color, vec3 P, vec3 N, vec3 sky, vec3 lamp, float glow) { return fogged(color * (arriving(P, N, sky, lamp) + glow * (1. + 5. * uLamp)), P); }
void put(vec3 c, float alpha) { c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); gl_FragColor = vec4(toSRGB(clamp(c, 0., 1.)), alpha); }`;

export function createLook(stage) {
  const { U, renderer, COMMON, VERTEX, VARYING, world, car, windows, groundMesh } = stage, scene = new T.Scene();
  const material = (vertexShader, fragmentShader, options = {}) => {
    const { uniforms = {}, ...rest } = options, m = new T.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader, fragmentShader: `${COMMON}\n${TONE}\n${fragmentShader}` });
    return Object.assign(m, rest);
  };

  const solid = material(`${VERTEX} void main() { carry(); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, `${VARYING} void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float edge = pow(max(1. - max(dot(N, V), 0.), 0.), 4.);
    put(mix(lit(toLinear(vTint), vP, N, vSky, vLamp, vGlow), skyColor(reflect(-V, N)) * vSky, clamp(vGloss * vGloss * .16 + edge * vGloss * .7, 0., 1.)), 1.); }`);

  // glass shells: next to nothing face-on, a mirror of the sky at flat angles
  const clear = material(`${VERTEX} void main() { carry(); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, `${VARYING} void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float edge = pow(max(1. - abs(dot(N, V)), 0.), 4.);
    put(skyColor(reflect(-V, N * sign(dot(N, V)))) + vLamp * vLamp * uLamp, .05 + .75 * edge); }`, { transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true });

  const ground = material(`varying vec3 vP, vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, `
    uniform sampler2D uColor, uMixA, uMixB, uShade, uLamps; varying vec3 vP, vN; void main() {
    vec2 uv = vec2(vP.x, -vP.z) / 160. + .5; vec3 A = texture2D(uMixA, uv).rgb, B = texture2D(uMixB, uv).rgb, c = toLinear(texture2D(uColor, uv).rgb);
    /* A: rock, dirt, asphalt. B: cobble, snow, sand. The rest is grass. */
    c *= max(1. - dot(A, vec3(1.)) - dot(B, vec3(1.)), 0.);
    c += vec3(.30, .28, .26) * A.x + vec3(.36, .25, .16) * A.y + vec3(.075, .07, .085) * A.z + vec3(.22, .20, .19) * B.x + vec3(.86, .90, .97) * B.y + vec3(.68, .52, .34) * B.z;
    c *= .93 + .14 * noise(vP.xz * 1.7) * noise(vP.xz * 7.);
    put(fogged(c * arriving(vP, normalize(vN), texture2D(uShade, uv).rgb, texture2D(uLamps, uv).rgb), vP), 1.); }`);

  const glass = material(`attribute vec4 pane; varying vec3 vP, vN; varying vec2 vU; varying vec4 vPane;
    void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * vec3(0., 0., 1.)); vU = uv; vPane = pane; gl_Position = projectionMatrix * viewMatrix * w; }`, `
    varying vec3 vP, vN; varying vec2 vU; varying vec4 vPane; void main() {
    vec3 V = normalize(cameraPosition - vP); float curtain = smoothstep(.30, .42, abs(vU.x - .5));
    vec3 c = vPane.y * mix(vec3(1., .52, .19), vec3(.9, .36, .12), curtain) * (.5 + .9 * exp(-4. * length(vU - vec2(.5, .62)))) * (.35 + 1.5 * uLamp) + vec3(.01, .014, .022);
    put(fogged(mix(c, skyColor(reflect(-V, vN)), .06 + .94 * pow(max(1. - max(dot(vN, V), 0.), 0.), 5.)), vP), 1.); }`);

  const mirror = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType });
  const water = material(`varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`, `
    uniform sampler2D uMirror; uniform mat4 uMirrorM; uniform float uMirrored; varying vec3 vP; void main() {
    vec3 V = normalize(cameraPosition - vP); vec2 q = vP.xz * vec2(.9, .35) + uTime * vec2(.05, .12), ripple = vec2(noise(q * 2.) - .5, noise(q * 2.3 + 9.) - .5);
    vec3 c = skyColor(normalize(vec3(-V.x + ripple.x * .1, V.y + .02, -V.z + ripple.y * .1)));
    if (uMirrored > 0.) { vec4 m = uMirrorM * vec4(vP, 1.); c = mix(c, toLinear(texture2D(uMirror, m.xy / m.w + ripple * vec2(.010, .035)).rgb), uMirrored); }
    float f = .10 + .90 * pow(max(1. - max(V.y, 0.), 0.), 4.); c = mix(vec3(.010, .030, .055) + uHaze * .05, c, clamp(f, 0., .92));
    gl_FragColor = vec4(toSRGB(clamp(fogged(c, vP), 0., 1.)), 1.); }`, { uniforms: { uMirror: { value: mirror.texture }, uMirrorM: { value: new T.Matrix4() }, uMirrored: { value: 0 } } });

  const sky = material(`varying vec3 vD; void main() { vec4 p = vec4(position.xy, 1., 1.), v = inverse(projectionMatrix) * p; vD = transpose(mat3(viewMatrix)) * v.xyz; gl_Position = p; }`, `
    ${heavens} varying vec3 vD; void main() { vec3 d = normalize(vD); put(skyColor(d) + starlight(d) + northernLights(d), 1.); }`, { depthTest: false, depthWrite: false });

  const dome = new T.Mesh(new T.PlaneGeometry(2, 2), sky), sea = new T.Mesh(new T.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), water);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  groundMesh.material = ground;
  const trees = makeTrees(stage, material), weather = makeWeather(stage, material);
  scene.add(dome, groundMesh, world, car, windows, trees.group, sea, weather.mesh);

  let mirrorShare = .5, calls = 0;
  return {
    scene, material, casters: [trees.group],
    dress(part) {
      for (const mesh of part.models) {
        mesh.material = mesh.userData.clear ? clear : solid;
        if (mesh.userData.clear) mesh.renderOrder = 5;
      }
      if (part.windows) part.windows.material = glass;
      if (part.trees.length) trees.plant(part);
    },
    resize(w, h) { mirror.setSize(Math.max(w * mirrorShare, 8) | 0, Math.max(h * mirrorShare, 8) | 0); },
    quality(level) { mirrorShare = [.25, .33, .5, .5][level]; weather.amount([.35, .6, 1, 1][level]); },
    render(camera, time, dt) {
      const share = calls++ % 3 === 0 ? stage.reflections(camera) : null;
      if (share !== null) water.uniforms.uMirrored.value = share > 0 ? 1 : 0;
      weather.update(camera, time, dt);
      if (water.uniforms.uMirrored.value > 0) {
        const twin = stage.mirrored(camera);
        water.uniforms.uMirrorM.value.copy(twin.matrix);
        sea.visible = weather.mesh.visible = false;
        renderer.setRenderTarget(mirror);
        renderer.render(scene, twin.camera);
        sea.visible = weather.mesh.visible = true;
        renderer.setRenderTarget(null);
      }
      renderer.render(scene, camera);
    },
    arrive() {},
    dispose() { mirror.dispose(); for (const m of [solid, clear, ground, glass, water, sky]) m.dispose(); trees.dispose(); weather.dispose(); },
  };
}
