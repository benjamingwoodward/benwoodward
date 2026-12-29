// The painted look. Everything is made of separate brush strokes that sit in space on the things they paint. Under them lies a dark, rich
// underpainting, and under that the construction drawing on ink blue paper.
//
// This file puts the parts together. See ../view.js for what a look has to offer.
import * as T from 'three';
import { makePause } from '../breathe.js';
import { restForGood, standStill } from '../place.js';
import { makeAir } from './air/index.js';
import { DAB, makeBrushes, makeCoat } from './brushes.js';
import { makeCrowd, PAINT_LAYER } from './crowd.js';
import { makeDawn } from './dawn.js';
import { ARRIVED } from './drawing/arrival.js';
import { makeDrawing } from './drawing/index.js';
import { PAPER } from './drawing/paper.js';
import { CELL } from './field.js';
import { makeFinish } from './finish.js';
import { gradeOf } from './grade.js';
import { makeGleams } from './gleams.js';
import { makeGround } from './ground.js';
import { AIR, hoursOf, MORNING, skiesOf } from './hours.js';
import { makeFlare, makeLamps } from './lamps.js';
import { noiseTable, withTable } from './noise.js';
import { FAR, Strokes } from './painter.js';
import { MIX, SHADE, uniforms } from './pigment.js';
import { EMBER, powerAt } from './power.js';
import { makeReflection } from './reflection.js';
import { makeSea } from './sea.js';
import { makeSky } from './sky.js';
import { firstCornerLeads, PLACE, QUAD } from './strokes.js';
import { makeTrees } from './trees/index.js';
import { LEAF_SHAPE } from './trees/brushes.js';
import { COAT, underMaterial } from './under.js';
import { makeWater } from './water.js';
import { makePanes, paintWindows } from './windows.js';

const ROAD = 30, HIGH = 70;                            // meters above the sea: from the light on the road to the light of the air, as in ../view.js

const WORDS = /* glsl */`
vec3 lit(vec3 color, vec3 P, vec3 N, vec3 sky, vec3 lamp, float glow) { return fogged(mixed(color, P, N, sky, lamp, sunAt(P, N), glow), P); }
void put(vec3 c, float alpha) { gl_FragColor = vec4(tone(c), alpha); }
`;

/** The hours whose light is seen at road meter s: one, or two where it changes. */
const hoursAt = (HOURS, s) => HOURS.flatMap(({ hour }, i) => (s > (HOURS[i - 1]?.at[1] ?? -1) && s < (HOURS[i + 1]?.at[0] ?? Infinity) ? [hour] : []));

/** Glass shells: next to nothing face-on, a mirror of the painted sky at flat angles. */
const clearMaterial = ({ stage, U, GLSL }) => new T.ShaderMaterial({
  uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  vertexShader: `${stage.VERTEX} void main() { carry(); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
  fragmentShader: `${GLSL.LIT}${stage.VARYING} void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float edge = pow(turned(abs(dot(N, V))), 4.);
    gl_FragColor = vec4(tone(around(reflect(-V, N * sign(dot(N, V))), vP) + vLamp * vLamp * uLamp), .05 + .70 * edge); }`,
});

/**
 * What the picture is painted on: it is the largest thing in the memory of the graphics card, and phones have little of that. Two samples make edges a little harder than four.
 * Not yet for Apple: nobody has seen there whether strokes keep their shape in a picture without alpha.
 */
const canvasFor = (phone, frugal) => ({ samples: frugal ? 0 : phone && navigator.deviceMemory <= 4 ? 2 : 4, small: phone && !/apple/i.test(navigator.vendor) });

/** Takes its time: between the parts the page may answer its visitor. If the graphics card is gone meanwhile, it does not go on. */
export async function createLook(stage) {
  const pause = makePause(() => stage.renderer.getContext().isContextLost());
  await pause();
  const { renderer, U, world, car, groundMesh, phone, frugal } = stage, HOURS = hoursOf(stage.ground.info), scene = new T.Scene(), COMMON = withTable(stage.COMMON);
  // before anything is drawn: Safari can lose the graphics card over flat values when the last corner leads
  firstCornerLeads(renderer);
  // the leaves take longest to translate, so they do not wait until it is the trees' turn. If they fail, the trees hear of it
  const width = frugal ? 1024 : 2048, leaves = makeBrushes(renderer, phone ? 1024 : width, LEAF_SHAPE);              // on a phone no leaf is ever larger than that
  leaves.catch(() => {});
  const atlas = await makeBrushes(renderer, width), coat = makeCoat(renderer, atlas, phone ? 512 : 1024), noise = noiseTable(), LIT = `${COMMON}${MIX}${ARRIVED}`;
  Object.assign(U, uniforms(), { uAtlas: { value: atlas.texture }, uNoise: { value: noise }, uCoatA: { value: coat.textures[0] }, uCoatB: { value: coat.textures[1] } });

  await pause();
  const kit = { stage, renderer, U, leaves, GLSL: { COMMON, MIX, ARRIVED, LIT, SHADE, PAPER, PLACE, DAB, COAT, CELL }, lampsNear: makeLamps(stage.known), quality: 3 };
  const drawing = kit.drawing = makeDrawing(kit), arrival = kit.arrival = drawing.arrival;
  await pause();
  const flare = makeFlare(stage.known, U), crowd = kit.crowd = makeCrowd(kit), [under, many] = [0, 1].map(() => underMaterial(kit)), clear = clearMaterial(kit), panes = makePanes(kit);
  const afar = underMaterial(kit, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 100 });

  /**
   * Materials for things that others bring along. The fragment shader has two more words: lit() mixes a color for its place in the light, put() hands it over.
   * A shader that wants to know one of the shared values, such as uLine, uPaper or uGlow, declares it itself.
   */
  const material = (vertexShader, fragmentShader, { uniforms: own, ...options } = {}) => Object.assign(new T.ShaderMaterial({
    uniforms: own ? Object.assign(Object.create(U), own) : U, vertexShader, fragmentShader: `${LIT}${WORDS}${fragmentShader}`,
  }), options);

  await pause();
  const reflection = makeReflection(kit, scene), air = makeAir(kit);
  await pause();
  const ground = await makeGround(kit);
  await pause();
  const water = makeWater(kit), gleams = makeGleams(kit);
  await pause();
  const sea = makeSea(kit), sky = makeSky(kit, skiesOf(HOURS)), finish = makeFinish(renderer, U.uFlat, { ...canvasFor(phone, frugal), grade: gradeOf(U) });
  await pause();
  const trees = await makeTrees(kit), dawn = makeDawn(U);
  scene.add(drawing.group, sky.dome, sky.strokes, air.sky, groundMesh, world, car, panes.mesh, water.flat, sea.strokes,
    trees.group, crowd.group, ground.field.group, water.field.group, air.group);
  water.flat.layers.set(PAINT_LAYER);                  // not in the mirror
  for (const thing of [scene, world]) standStill(thing);
  for (const thing of scene.children) if (thing !== world && thing !== car) restForGood(thing);
  stage.ground.survey = null;                          // all of it is in use now, or on the graphics card
  /* Strokes are drawn first, so the underpainting only has to fill the gaps between them. The sky comes last. */
  [crowd, ground.field, water.field].forEach(({ group }, i) => { group.renderOrder = i - 3; });

  /**
   * One small thing of every kind that is not in the scene yet, so that all shaders can be translated before anything has loaded.
   * For three.js shapes without normals and things that are there many times are kinds of their own.
   */
  const samples = () => {
    const group = new T.Group(), bare = new T.BufferGeometry().setAttribute('position', QUAD.attributes.position);
    group.add(...[under, clear, ...finish.materials].map(thing => new T.Mesh(QUAD, thing)), new T.InstancedMesh(QUAD, many, 1));
    group.add(...[sky.paint, drawing.inside].map(thing => new T.Mesh(bare, thing)));
    return group;
  };

  return {
    scene, material, kit, trees, casters: [trees.group], lights: HOURS, air: AIR, morning: MORNING,

    dress(part) {
      for (const mesh of part.models) {
        const { clear: glass, afar: joined } = mesh.userData;
        // A whole place as one shape is less exact, so it lies a little behind its strokes. What is there many times has a copy of its own, because three.js
        // looks for the shader again whenever a material changes between one and many
        mesh.material = glass ? clear : joined ? afar : mesh.isInstancedMesh ? many : under;
        if (glass) mesh.renderOrder = 5;
        if (mesh.userData.panes) mesh.userData.panes.material = panes.mesh.material;
      }
      if (part.windows) panes.take(part.windows);
      air.dress(part);
      drawing.dress(part);
      return trees.dress(part);
    },
    paint(part) {
      for (const mesh of part.models) if (mesh.userData.strokes) { crowd.add(mesh.userData.strokes, mesh); mesh.userData.strokes = null; }
      for (const mesh of part.models) if (mesh.userData.panes) { const strokes = new Strokes(256, FAR.models); paintWindows(mesh.userData.panes, strokes); crowd.add(strokes, mesh); }
      if (part.windows) { const strokes = new Strokes(1024, FAR.models); paintWindows(part.windows, strokes); crowd.add(strokes); }
    },
    async warm() {
      // Firefox answers no question while it translates. So the brushes are looked at first, but nobody waits long for that
      if (stage.deaf) await Promise.race([Promise.all([crowd.fitted, trees.fitted]), new Promise(next => setTimeout(next, 1000))]);
      return Promise.all([...[samples(), scene, air.tracks].map(thing => renderer.compileAsync(thing, stage.camera, scene)), sky.ready(hoursAt(HOURS, arrival.meterAt(car.position.x, car.position.z)))]);
    },

    resize(w, h, dpr, beyond) { drawing.resize(w, h, dpr); finish.resize(w, h, dpr, beyond); air.resize(w, h); reflection.resize(w, h); },
    quality(level) { kit.quality = level; for (const thing of [drawing, crowd, trees, air, gleams]) thing.quality(level); },
    follow: air.follow, weather: air.weather,
    burst: air.burst, chalk: air.chalk, wave: air.wave,
    /** A small light that somebody carries, and that shines on whatever is around it: where it is, or null, and how strong. There is one of them, see flame in pigment.js. tint: its color and how far it reaches, [r, g, b, meters]. */
    flame(at, strength = 1, tint = EMBER) { const { value } = U.uFlame; if (at) { value.set(at.x, at.y, at.z, strength); U.uFlamed.value.set(...tint); } else value.w = 0; },
    /** The lamps of the city, from the east to the west. line: as far as here they are on (x). asleep: 0 to 1, how dark it is beyond that. edge: meters from bright to dark. north: only beyond this line (z). See awake in pigment.js. */
    wake(line, asleep, edge = 2.6, north = -41) { U.uWake.value.set(line, edge, asleep, north); },
    /** A power cut, see power.js. at: the one light that stays on. Without the rest everything has power again. into: { x, z }, the way from there into the hall. much: 0 to 1. lamps, screens: up to so many meters away they have power. */
    power(at, who) { if (at && who) { const { into, much = 1, lamps = 0, screens = 0 } = who; U.uPower.value.set(at.x, at.y, at.z, much); U.uGrid.value.set(into.x, into.z); U.uReach.value.set(lamps, screens); } else U.uPower.value.w = 0; },
    shake: trees.shake, shed: air.shed,
    /** The headlights of the car, as a part of what the hour wants: who stands before a window does not blind whoever sits behind it. */
    dip(part) { U.uBeams.part = part; },
    shade: finish.shade,
    /** A broad brush paints the next picture over the last one. */
    wipe: finish.wipe,

    render(camera, time, dt, jumped, haste) {
      const beams = U.uBeams.value;                    // the hour sets it, and not in every picture
      U.uBeams.value = beams * (U.uBeams.part ?? 1);
      world.updateMatrixWorld();                       // before the strokes look where the things are that they lie on
      const px = 500 * camera.projectionMatrix.elements[5], e = camera.matrixWorld.elements;          // the lens may be that of a window which shows only a part of the picture
      camera.layers.enable(PAINT_LAYER);
      U.uPx.value = px; U.uAir.value = T.MathUtils.smoothstep(stage.aloft(), ROAD, HIGH); U.uRight.value.set(e[0], e[1], e[2]);
      U.uUpward.value.set(e[4], e[5], e[6]);
      U.uBeams.value *= powerAt(U, car.position);      // the headlights go out with everything else
      flare(); gleams.update(camera); dawn(dt, jumped); drawing.update(camera, dt); sky.update(camera, dt, jumped, haste); sea.update(camera);
      crowd.update(camera, px); ground.update(camera, px, arrival); water.field.update(camera, px, arrival);
      trees.update(camera, time, dt); air.update(camera, time, dt);

      reflection.update(camera, dt, jumped);
      renderer.setRenderTarget(finish.picture);
      const walker = scene.userData.walker;
      const close = walker?.visible && walker.userData.portrait && camera.fov < 42 && camera.position.distanceToSquared(walker.position) < 6;
      if (close) walker.visible = false;
      renderer.render(scene, camera);
      if (close) {
        walker.visible = true;
        finish.focus(walker, camera);
      }
      finish.show(dt, camera, U);
      U.uBeams.value = beams;
    },
    /** Has the skies of these road meters composed before all others, because they will be needed out of order. */
    foresee: meters => { sky.ready([...new Set(meters.flatMap(s => hoursAt(HOURS, s)))]); },
    /** arrival: where the paint is, see drawing/arrival.js. finish: all lines of the drawing are there at once. next: a pen begins to draw the next island. rise: see drawing/rise.js. */
    arrival, arrive: arrival.arrive, finish: drawing.finish, next: drawing.next, rise: drawing.rise,
    dispose() {
      scene.userData.walker?.dispatchEvent({ type: 'dispose' });
      for (const thing of [drawing, atlas, coat, noise, under, many, afar, clear, panes, crowd, ground, water, sea, sky, finish, trees, air, reflection]) thing.dispose();
    },
  };
}
