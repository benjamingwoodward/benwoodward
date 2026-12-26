// How animals look: all of one kind are drawn at once, and still each one turns its own head, legs and ears. animals.js decides what they do.
import * as T from 'three';

const ONE = new T.Vector3(1, 1, 1);
const MOVED = .5;                                      // meters. After that the light around an animal is looked up again
const SEEN = 300;                                      // a part of an animal, such as an ear, is drawn up to so many times its own radius away

/**
 * All parts of a kind, each one after the part it hangs on: deer_body, deer_head, deer_ear_l ... A part turns around the point where it rests.
 * count: how many animals of this kind there are.
 */
function partsOf(kind, nodes, count) {
  const parts = [];
  const add = (node, up) => {
    const meshes = node.children.filter(child => child.isMesh).map(({ geometry, userData: { number } }) => {
      const mesh = new T.InstancedMesh(geometry, undefined, count);
      geometry.setAttribute('lampThere', new T.InstancedBufferAttribute(new Float32Array(count * 3), 3));
      mesh.name = node.name;
      mesh.userData = { moves: true, number };
      mesh.frustumCulled = mesh.visible = false;
      return mesh;
    });
    const far = SEEN * Math.max(...meshes.map(({ geometry }) => (geometry.boundingSphere ?? (geometry.computeBoundingSphere(), geometry.boundingSphere)).radius));
    const part = { name: node.name.slice(kind.length + 1), far, up, joint: up ? node.position.clone() : new T.Vector3(), matrix: new T.Matrix4(), meshes };
    parts.push(part);
    for (const child of node.children) if (!child.isMesh) add(child, part);
  };
  add(Object.values(nodes).find(({ name, parent }) => name.startsWith(`${kind}_`) && !nodes[parent.name]), null);
  return parts;
}

/** How a part is held: angles, and `shift`, how many meters it is from its joint. x nods, or swings a leg forward. y turns to the left. z tips over to the left. */
const makePose = () => Object.assign(new T.Euler(0, 0, 0, 'YXZ'), { shift: new T.Vector3() });

/** place: the pack with the models. list: every animal that will ever be there, as { kind, at, yaw }. From now on each of them also has `pose`, with one entry per part. */
export function makeHerd({ place: { nodes, models }, list, look, lamplight }) {
  const group = new T.Group(), kinds = {}, spot = new T.Vector3(), turn = new T.Quaternion(), stand = new T.Matrix4(), sky = new T.Vector3(), lamp = new T.Vector3();
  group.name = 'animals';
  for (const animal of list) (kinds[animal.kind] ??= { herd: [] }).herd.push(animal);
  for (const [kind, { herd }] of Object.entries(kinds)) {
    const parts = kinds[kind].parts = partsOf(kind, nodes, herd.length);
    kinds[kind].drawn = [];                            // which animal each copy shows
    for (const animal of herd) Object.assign(animal, { lit: new T.Vector3(Infinity), pose: Object.fromEntries(parts.map(({ name }) => [name, makePose()])) });
  }
  const meshes = Object.values(kinds).flatMap(({ parts }) => parts.flatMap(part => part.meshes));
  const part = { name: 'herd', place: null, fine: false, models: meshes, windows: null, lamps: [], spots: [], panels: [], trees: [] };

  /** Nobody is in the picture any more. */
  function clear() { for (const mesh of meshes) { mesh.count = 0; mesh.visible = false; } }

  /** One more animal in the picture, where it is now and how it holds itself. distance: meters to the eye. If somebody of its kind is close, all of them have their ears. */
  function show(animal, distance) {
    const { kind, at, yaw, pose, lit } = animal, { parts, drawn } = kinds[kind], number = parts[0].meshes[0].count, fresh = drawn[number] !== animal || !(lit.distanceTo(at) < MOVED);
    if (fresh) { lamplight(at.x, at.z, sky, lamp); lit.copy(at); drawn[number] = animal; }
    stand.makeRotationY(yaw).setPosition(at);
    for (const { name, up, joint, matrix, meshes, far } of parts) {
      matrix.compose(spot.addVectors(joint, pose[name].shift), turn.setFromEuler(pose[name]), ONE).premultiply(up ? up.matrix : stand);
      for (const mesh of meshes) {
        mesh.setMatrixAt(number, matrix);
        mesh.instanceMatrix.needsUpdate = true;
        if (fresh) mesh.geometry.attributes.lampThere.setXYZ(number, lamp.x, lamp.y, lamp.z).needsUpdate = true;
        mesh.count = number + 1;
        mesh.visible ||= distance < far;
      }
    }
  }

  let painted = false;
  return {
    group, clear, show,
    /** Has the copies dressed. */
    async dress() {
      await look.dress(part);
      group.add(...meshes);
    },
    /** Hands the brush strokes of the models over to the copies, as soon as they are there. */
    paint() {
      if (painted || !models.some(({ userData }) => userData.strokes)) return;
      painted = true;
      for (const mesh of meshes) mesh.userData.strokes = models.find(({ userData }) => userData.number === mesh.userData.number)?.userData.strokes;
      look.paint?.(part);
    },
  };
}
