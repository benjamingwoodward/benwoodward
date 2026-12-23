// The painted look. Everything is made of separate brush strokes that sit in space on the things they paint. Under them lies a dark, rich
// underpainting, and under that the construction drawing on ink blue paper.
//
// This file puts the parts together. See plain.js for what a look has to offer.
import * as T from 'three';
import { DAB, makeBrushes, makeCoat } from './brushes.js';
import { makeCrowd, PAINT_LAYER } from './crowd.js';
import { CELL } from './field.js';
import { makeFinish } from './finish.js';
import { makeGround } from './ground.js';
import { HOURS } from './hours.js';
import { makeLamps } from './lamps.js';
import { Strokes } from './painter.js';
import { MIX, SHADE, uniforms } from './pigment.js';
import { makeSea } from './sea.js';
import { makeSky } from './sky.js';
import { PLACE, QUAD } from './strokes.js';
import { makeTrees } from './trees.js';
import { COAT, PAPER, underMaterial } from './under.js';
import { makeWater } from './water.js';
import { makeWeather } from './weather.js';
import { paintWindows, paneMaterial } from './windows.js';

/* Is the paint here yet? 0 to 1. */
const ARRIVED = 'float arrived(vec3 P, float rnd) { return 1.; }\n';

const WORDS = /* glsl */`
vec3 lit(vec3 color, vec3 P, vec3 N, vec3 sky, vec3 lamp, float glow) { return fogged(mixed(color, P, N, sky, lamp, sunAt(P, N), glow), P); }
void put(vec3 c, float alpha) { gl_FragColor = vec4(tone(c), alpha); }
`;

const WIDER = 1.6;                                     // the mirrored picture shows this much more than the real one, because strokes on the water reach outside

/** Glass shells: next to nothing face-on, a mirror of the painted sky at flat angles. */
const clearMaterial = ({ stage, U, GLSL }) => new T.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  vertexShader: `${stage.VERTEX} void main() { carry(); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
  fragmentShader: `${GLSL.LIT}${stage.VARYING} void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float edge = pow(1. - abs(dot(N, V)), 4.);
    gl_FragColor = vec4(tone(around(reflect(-V, N * sign(dot(N, V))), vP) + vLamp * vLamp * uLamp), .05 + .70 * edge); }`,
});

export function createLook(stage) {
  const { renderer, U, COMMON, world, car, windows, groundMesh } = stage, scene = new T.Scene();
  const atlas = makeBrushes(renderer), coat = makeCoat(renderer, atlas), LIT = `${COMMON}${MIX}${ARRIVED}`;
  Object.assign(U, uniforms(), { uAtlas: { value: atlas.texture }, uCoatA: { value: coat.textures[0] }, uCoatB: { value: coat.textures[1] } });

  const kit = { stage, renderer, U, GLSL: { COMMON, MIX, ARRIVED, LIT, SHADE, PAPER, PLACE, DAB, COAT, CELL }, lampsNear: makeLamps(stage.known), quality: 3 };
  const crowd = kit.crowd = makeCrowd(kit), under = underMaterial(kit), clear = clearMaterial(kit), pane = paneMaterial(kit);

  /** Materials for things that others bring along. The fragment shader has two more words: lit() mixes a color for its place in the light, put() hands it over. */
  const material = (vertexShader, fragmentShader, { uniforms: own, ...options } = {}) => Object.assign(new T.ShaderMaterial({
    uniforms: own ? Object.assign(Object.create(U), own) : U, vertexShader, fragmentShader: `${LIT}${WORDS}${fragmentShader}`,
  }), options);

  const ground = makeGround(kit), water = makeWater(kit), sea = makeSea(kit), sky = makeSky(kit), finish = makeFinish(renderer), trees = makeTrees(stage, material), weather = makeWeather(stage, material);
  scene.add(sky.dome, sky.strokes, groundMesh, world, car, windows, water.flat, sea.mesh, trees.group, crowd.group, ground.field.group, water.field.group, weather.mesh);
  for (const mesh of [sky.strokes, weather.mesh, water.flat]) mesh.layers.set(PAINT_LAYER);          // not in the mirror

  /** One small thing of every kind, so that all shaders can be translated before anything has loaded. */
  const samples = () => {
    const group = new T.Group();
    group.add(new T.Mesh(QUAD, under), new T.Mesh(QUAD, clear), new T.InstancedMesh(QUAD, pane, 1));
    return group;
  };

  const wide = new T.PerspectiveCamera();
  let frame = 0;
  return {
    scene, material, casters: [trees.group], lights: HOURS,

    dress(part) {
      for (const mesh of part.models) {
        mesh.material = mesh.userData.clear ? clear : under;
        if (mesh.userData.clear) mesh.renderOrder = 5;
      }
      if (part.windows) part.windows.material = pane;
      if (part.trees?.length) trees.plant(part);
    },
    paint(part) {
      for (const mesh of part.models) if (mesh.userData.strokes) { crowd.add(mesh.userData.strokes, mesh); mesh.userData.strokes = null; }
      if (part.windows) { const strokes = new Strokes(); paintWindows(part.windows, strokes); crowd.add(strokes); }
    },
    warm: () => Promise.all([samples(), scene].map(thing => renderer.compileAsync(thing, stage.camera, scene))),

    resize(w, h) { finish.resize(w, h); water.mirror.setSize(Math.max(w >> 2, 8), Math.max(h >> 2, 8)); },
    quality(level) { kit.quality = level; crowd.quality(level); weather.amount([.35, .6, 1, 1][level]); },

    render(camera, time, dt) {
      const px = 500 / Math.tan(camera.fov * Math.PI / 360), e = camera.matrixWorld.elements;
      camera.layers.enable(PAINT_LAYER);
      U.uPx.value = px; U.uRight.value.set(e[0], e[1], e[2]); U.uUpward.value.set(e[4], e[5], e[6]);
      crowd.update(camera, px); ground.field.update(camera, px); water.field.update(camera, px); weather.update(camera, time, dt);

      if (frame++ % 3 === 0) U.uMirrored.value = stage.reflections(camera) > 0 ? 1 : 0;
      if (U.uMirrored.value) {                         // the water needs only the underpainting
        wide.copy(camera, false);
        wide.layers.set(0);
        wide.fov = Math.atan(Math.tan(camera.fov * Math.PI / 360) * WIDER) * 360 / Math.PI;
        wide.updateProjectionMatrix();
        const twin = stage.mirrored(wide);
        U.uMirrorM.value.copy(twin.matrix);
        U.uMirror.value = null;                        // nothing may read this picture while it is drawn
        renderer.setRenderTarget(water.mirror);
        renderer.render(scene, twin.camera);
        U.uMirror.value = water.mirror.texture;
      }
      renderer.setRenderTarget(finish.picture);
      renderer.render(scene, camera);
      finish.show();
    },
    arrive() {},
    dispose() { for (const thing of [atlas, coat, under, clear, pane, crowd, ground, water, sea, sky, finish, trees, weather]) thing.dispose(); },
  };
}
