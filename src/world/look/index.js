// The painted look. Everything is made of separate brush strokes that sit in space on the things they paint. Under them lies a dark, rich
// underpainting, and under that the construction drawing on ink blue paper.
//
// This file puts the parts together. See ../view.js for what a look has to offer.
import * as T from 'three';
import { makeAir } from './air/index.js';
import { DAB, makeBrushes, makeCoat } from './brushes.js';
import { makeCrowd, PAINT_LAYER } from './crowd.js';
import { makeDawn } from './dawn.js';
import { ARRIVED } from './drawing/arrival.js';
import { makeDrawing } from './drawing/index.js';
import { PAPER } from './drawing/paper.js';
import { CELL } from './field.js';
import { makeFinish } from './finish.js';
import { makeGround } from './ground.js';
import { AIR, HOURS, MORNING, SKIES } from './hours.js';
import { makeFlare, makeLamps } from './lamps.js';
import { noiseTable, withTable } from './noise.js';
import { FAR, Strokes } from './painter.js';
import { MIX, SHADE, uniforms } from './pigment.js';
import { makeReflection } from './reflection.js';
import { makeSea } from './sea.js';
import { makeSky } from './sky.js';
import { firstCornerLeads, PLACE, QUAD } from './strokes.js';
import { makeTrees } from './trees/index.js';
import { COAT, underMaterial } from './under.js';
import { makeWater } from './water.js';
import { makePanes, paintWindows } from './windows.js';

const ROAD = 30, HIGH = 70;                            // meters above the sea: from the light on the road to the light of the air, as in ../view.js

const WORDS = /* glsl */`
vec3 lit(vec3 color, vec3 P, vec3 N, vec3 sky, vec3 lamp, float glow) { return fogged(mixed(color, P, N, sky, lamp, sunAt(P, N), glow), P); }
void put(vec3 c, float alpha) { gl_FragColor = vec4(tone(c), alpha); }
`;

/** Glass shells: next to nothing face-on, a mirror of the painted sky at flat angles. */
const clearMaterial = ({ stage, U, GLSL }) => new T.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  vertexShader: `${stage.VERTEX} void main() { carry(); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
  fragmentShader: `${GLSL.LIT}${stage.VARYING} void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float edge = pow(turned(abs(dot(N, V))), 4.);
    gl_FragColor = vec4(tone(around(reflect(-V, N * sign(dot(N, V))), vP) + vLamp * vLamp * uLamp), .05 + .70 * edge); }`,
});

export function createLook(stage) {
  const { renderer, U, world, car, windows, groundMesh } = stage, scene = new T.Scene(), COMMON = withTable(stage.COMMON);
  // before anything is drawn: Safari can lose the graphics card over flat values when the last corner leads
  firstCornerLeads(renderer, U);
  const atlas = makeBrushes(renderer), coat = makeCoat(renderer, atlas), noise = noiseTable(), LIT = `${COMMON}${MIX}${ARRIVED}`;
  Object.assign(U, uniforms(), { uAtlas: { value: atlas.texture }, uNoise: { value: noise }, uCoatA: { value: coat.textures[0] }, uCoatB: { value: coat.textures[1] } });

  const kit = { stage, renderer, U, GLSL: { COMMON, MIX, ARRIVED, LIT, SHADE, PAPER, PLACE, DAB, COAT, CELL }, lampsNear: makeLamps(stage.known), quality: 3 };
  const drawing = kit.drawing = makeDrawing(kit), arrival = kit.arrival = drawing.arrival;
  const flare = makeFlare(stage.known, U), crowd = kit.crowd = makeCrowd(kit), under = underMaterial(kit), clear = clearMaterial(kit), panes = makePanes(kit);
  const afar = underMaterial(kit, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 100 });

  /** Materials for things that others bring along. The fragment shader has two more words: lit() mixes a color for its place in the light, put() hands it over. */
  const material = (vertexShader, fragmentShader, { uniforms: own, ...options } = {}) => Object.assign(new T.ShaderMaterial({
    uniforms: own ? Object.assign(Object.create(U), own) : U, vertexShader, fragmentShader: `${LIT}${WORDS}${fragmentShader}`,
  }), options);

  const reflection = makeReflection(kit, scene), air = makeAir(kit), ground = makeGround(kit), water = makeWater(kit);
  const sea = makeSea(kit), sky = makeSky(kit, SKIES), finish = makeFinish(renderer, U.uFlat), trees = makeTrees(kit), dawn = makeDawn(U);
  scene.add(drawing.group, sky.dome, sky.strokes, air.sky, groundMesh, world, car, windows, panes.mesh, water.flat, sea.mesh,
    trees.group, crowd.group, ground.field.group, water.field.group, air.group);
  for (const mesh of [sky.strokes, water.flat]) mesh.layers.set(PAINT_LAYER);                        // not in the mirror
  /* Strokes are drawn first, so the underpainting only has to fill the gaps between them. The sky comes last. */
  [crowd, ground.field, water.field].forEach(({ group }, i) => { group.renderOrder = i - 3; });

  /** One small thing of every kind, so that all shaders can be translated before anything has loaded. */
  const samples = () => {
    const group = new T.Group();
    group.add(...[under, clear, sky.paint].map(thing => new T.Mesh(QUAD, thing)), new T.InstancedMesh(QUAD, panes.mesh.material, 1));
    return group;
  };

  return {
    scene, material, casters: [trees.group], lights: HOURS, air: AIR, morning: MORNING,

    dress(part) {
      for (const mesh of part.models) {
        const { clear: glass, afar: joined } = mesh.userData;
        // a whole place as one shape is less exact, so it lies a little behind its strokes
        mesh.material = glass ? clear : joined ? afar : under;
        if (glass) mesh.renderOrder = 5;
      }
      if (part.windows) panes.take(part.windows);
      air.dress(part);
      drawing.dress(part);
      return trees.dress(part);
    },
    paint(part) {
      for (const mesh of part.models) if (mesh.userData.strokes) { crowd.add(mesh.userData.strokes, mesh); mesh.userData.strokes = null; }
      if (part.windows) { const strokes = new Strokes(1024, FAR.models); paintWindows(part.windows, strokes); crowd.add(strokes); }
    },
    warm: () => Promise.all([samples(), scene].map(thing => renderer.compileAsync(thing, stage.camera, scene))),

    resize(w, h, dpr) { drawing.resize(w, h, dpr); finish.resize(w, h); air.resize(w, h); reflection.resize(w, h); },
    quality(level) { kit.quality = level; for (const thing of [drawing, crowd, trees, air]) thing.quality(level); },
    follow: air.follow,
    burst: air.burst,
    shake: (at, strength) => trees.shake(at, strength),

    render(camera, time, dt, jumped) {
      const px = 500 / Math.tan(camera.fov * Math.PI / 360), e = camera.matrixWorld.elements;
      camera.layers.enable(PAINT_LAYER);
      U.uPx.value = px; U.uAir.value = T.MathUtils.smoothstep(camera.position.y, ROAD, HIGH); U.uRight.value.set(e[0], e[1], e[2]);
      U.uUpward.value.set(e[4], e[5], e[6]);
      flare(); dawn(dt, jumped); drawing.update(camera, dt); sky.update(dt, jumped);
      crowd.update(camera, px); ground.update(camera, px, arrival); water.field.update(camera, px, arrival);
      trees.update(camera, time, dt); air.update(camera, time, dt);

      reflection.update(camera, dt, jumped);
      renderer.setRenderTarget(finish.picture);
      renderer.render(scene, camera);
      finish.show();
    },
    /** arrival: where the paint is, see drawing/arrival.js. finish: all lines of the drawing are there at once. */
    arrival, arrive: arrival.arrive, finish: drawing.finish,
    dispose() { for (const thing of [drawing, atlas, coat, noise, under, afar, clear, panes, crowd, ground, water, sea, sky, finish, trees, air, reflection]) thing.dispose(); },
  };
}
