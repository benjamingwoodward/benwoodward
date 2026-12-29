// The dark shape under the strokes of the plants. It fills the gaps, throws the shadow, and is what the water mirrors.
// All plants are drawn with one call. The graphics card finds the place and the dress of each in the table of motion.js.
//
// Every plant is there twice: as a full shape for close by and as a simple one for far away. On the way from one to the other nothing jumps. First the
// parts of the simple shape grow out of their hearts, hidden by the others, and then the parts of the full shape shrink into theirs. Still farther away the
// simple shape only keeps its largest parts. Nobody sees them go, because the strokes in front of them are broad by then.
import * as T from 'three';
import { RISEN } from '../drawing/rise.js';
import { underMaterial } from '../under.js';
import { MOTION } from './motion.js';
import { KIND, WIDEST } from './plant.js';

const FULL = [18, 18, 40, 40], CHANGE = 6;             // meters, by quality level: up to here a plant has its full shape, and this long is the way to the simple one
const LEAST = [70, 70, 140, 140];                      // meters, in the same way: from here on a plant only has the largest parts of its simple shape
const EASE = 10;                                       // m/s: when the level changes, the border moves this fast
const MIRRORED = 80;                                   // meters: trees farther away are not in the mirrored picture
const CORNERS = 56000, TRIANGLES = 76000;              // of all individuals together
const MANY = 96;                                       // copies of one individual that share a list of places for their shadows

const VERTEX = /* glsl */`${RISEN}
attribute vec4 tint, way, heart; attribute vec2 coat; attribute float sky; varying vec3 vWay; varying vec2 vCoat; varying float vSlim; uniform float uTime; uniform vec3 uChange;
#include <batching_pars_vertex>
${MOTION}
void main() {
  int number = int(getIndirectIndex(gl_DrawID)), row; mat4 place = modelMatrix * getBatchingMatrix(float(number)); Plant p = plantAt(number / 2); ivec3 code = ivec3(tint.xyz + .5); row = int(p.dress + .5);
  float left = (uChange.z - distance(p.foot.xz, uChange.xy)) / ${CHANGE.toFixed(1)}, grown = number % 2 == 0 ? smoothstep(0., .5, left) : 1. - smoothstep(.5, 1., left);        // left: how much of the way is still to go
  vec4 parts = texelFetch(uDress, ivec2(16, row), 0); bool snow = code.z == ${KIND.snow};
  vP = snow && parts.b < .5 || code.z == ${KIND.leaf} && parts.r < .3 ? p.foot : (place * vec4(position + heart.xyz * ${WIDEST.toFixed(1)} * (1. - grown), 1.)).xyz;                 // what this dress does not have shrinks into the foot
  vN = normalize(mat3(place) * normal); vWay = mat3(place) * way.xyz; vCoat = coat * length(place[0].xyz);
  vTint = colorOf(row, code.x, tint.y / 255.); if (snow) vTint = mix(colorOf(row, 4, .4), vTint, smoothstep(.2, .7, p.snow.z));
  vSky = vec3(sky); vLamp = p.lamp; vMat = vGloss = vGlow = vSlim = 0.;
  gl_Position = projectionMatrix * viewMatrix * vec4(risen(vP + bent(vP, p), 2.), 1.);
}`;

function materialOf(kit, uniforms) {
  const material = underMaterial(kit);
  material.vertexShader = kit.stage.VARYING + VERTEX;
  material.uniforms = Object.assign(Object.create(kit.U), uniforms);
  return material;
}

/** These triangles of a dark shape, with only the corners that they need. */
function geometryOf({ position, normal, tint, sky, way, coat, heart }, triangles) {
  const g = new T.BufferGeometry(), number = new Map(), index = triangles.map(i => number.get(i) ?? (number.set(i, number.size), number.size - 1)), corners = [...number.keys()];
  const set = (name, array, size, whole) => { const own = new array.constructor(corners.length * size); corners.forEach((i, k) => { for (let j = 0; j < size; j++) own[k * size + j] = array[i * size + j]; }); g.setAttribute(name, new T.BufferAttribute(own, size, whole)); };
  set('position', position, 3); set('normal', normal, 4, true); set('tint', tint, 4); set('sky', sky, 1, true); set('way', way, 4, true); set('coat', coat, 2); set('heart', heart, 4, true);
  return g.setIndex(new T.BufferAttribute(index, 1));
}

/** room: how many plants there can be. uniforms: from motion.js. */
export function makeUndercoat(kit, { uniforms }, room) {
  const change = new T.Vector3(), material = materialOf(kit, { ...uniforms, uChange: { value: change } }), nothing = new T.MeshBasicMaterial();     // change: where the driver's eye is, from above, and how far away the full shapes end
  const batch = new T.BatchedMesh(room * 2, CORNERS, TRIANGLES * 3, material), group = new T.Group(), shapes = new Map(), casters = new Map(), standing = [], eye = new T.Vector3();
  let goal = FULL[3], least = LEAST[3], rough = false;
  batch.name = 'trees';
  batch.colorTexture = null;                           // see ../../ground.js
  for (const name of ['position', 'normal']) batch.geometry.setAttribute(name, new T.Float32BufferAttribute(3, 3));     // plants have both. Three.js would translate another shader for this batch while it is empty
  batch.frustumCulled = false;
  batch.userData.shadow = false;
  batch.raycast = () => {};
  group.add(batch);

  /** Chooses what is drawn. rough: for the mirrored picture. */
  const choose = () => {
    for (const tree of standing) {
      const { number, away, sight, shape } = tree, seen = sight.visible && (!rough || away < MIRRORED), few = away > least || rough;
      if (few !== tree.few) { tree.few = few; batch.setGeometryIdAt(number * 2 + 1, few ? shape.least : shape.simple); }
      batch.setVisibleAt(number * 2, seen && away < change.z); batch.setVisibleAt(number * 2 + 1, seen && away > change.z - CHANGE);
    }
  };
  const draw = batch.onBeforeRender;
  batch.onBeforeRender = (renderer, scene, camera, ...more) => {
    if (rough !== !!camera.userData.rough) { rough = !rough; choose(); }
    draw.call(batch, renderer, scene, camera, ...more);
  };

  const learn = solid => {
    if (!shapes.has(solid)) shapes.set(solid, { full: batch.addGeometry(geometryOf(solid, solid.index)), simple: batch.addGeometry(geometryOf(solid, solid.far)), least: batch.addGeometry(geometryOf(solid, solid.least)), shadow: new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(solid.position, 3)).setIndex(new T.BufferAttribute(solid.shadow, 1)) });
    return shapes.get(solid);
  };
  /* The light sees the full shapes, without the stems of small plants. They hang in the scene without being visible, that is enough for shadow.js. */
  const cast = (shape, matrix) => {
    if (!shape.shadow.index.count) return;
    let caster = casters.get(shape);
    // A whole stand of detailed trees could exceed a phone's shadow budget
    // several times over in one draw. Split just the depth pass so shadow.js
    // can spread it across frames without thinning the trees in the view.
    const limit = kit.stage.phone ? Math.max(1, Math.min(MANY, Math.floor(42000 / shape.shadow.index.count))) : MANY;
    if (!caster || caster.count === limit) {
      casters.set(shape, caster = new T.InstancedMesh(shape.shadow, nothing, limit));
      caster.count = 0; caster.visible = false;
      group.add(caster);
    }
    caster.setMatrixAt(caster.count++, matrix);
    caster.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    /** Adds a copy of a dark shape. sight: its `visible` says whether something can be seen of it. Returns its number: the row that motion.js has to fill for it. */
    put(solid, matrix, sight) {
      const shape = learn(solid), number = standing.length;
      for (const geometry of [shape.full, shape.simple]) batch.setMatrixAt(batch.addInstance(geometry), matrix);
      cast(shape, matrix);
      standing.push({ number, sight, shape, few: false, x: matrix.elements[12], z: matrix.elements[14], away: 0 });
      return number;
    },
    /** Call once per frame. */
    update(camera, dt) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      change.set(eye.x, eye.z, change.z ? change.z + Math.max(-EASE * dt, Math.min(EASE * dt, goal - change.z)) : goal);
      for (const tree of standing) { const dx = tree.x - eye.x, dz = tree.z - eye.z; tree.away = Math.sqrt(dx * dx + dz * dz); }
      choose();
    },
    quality(level) { goal = FULL[level]; least = LEAST[level]; },
    dispose() {
      for (const mesh of group.children) mesh.dispose();                                      // the batch and all casters
      for (const { shadow } of shapes.values()) shadow.dispose();
      material.dispose(); nothing.dispose();
    },
  };
}
