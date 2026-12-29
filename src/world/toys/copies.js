// Small models that toys put into the picture: a hook, a wreath, a rubber duck. Each model is drawn once for all its copies.
// The models come in packs of their own (`later=True` in art/kit.py), which are loaded only when a toy asks for them.
import * as T from 'three';

const MOVED = .5;                                      // meters. After that the light around a copy is looked up again
const FAR = 90, MARGIN = 3;                            // meters: copies further away are not drawn, unless they say how far they can be seen (far), nor are those that lie further than this outside the picture, because their shadow could still reach into it

/** The same shape once more, with room for numbers of its own. */
function again({ attributes, index, boundingBox, boundingSphere, drawRange, userData }) {
  const g = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(attributes)) g.setAttribute(name, attribute);
  g.setIndex(index);
  g.setDrawRange(drawRange.start, drawRange.count);
  return Object.assign(g, { boundingBox, boundingSphere, userData });
}

const isShown = thing => { for (let one = thing; one; one = one.parent) if (!one.visible) return false; return true; };

/** stage, look, lamplight, sees: see ../island.js. add, renew: see ../view.js. */
export function makeCopies({ stage, look, lamplight, sees, add, renew }) {
  const group = new T.Group(), own = new T.Group(), glass = new T.Group(), packs = {}, all = [], sky = new T.Vector3(), lamp = new T.Vector3(), at = new T.Vector3();
  const sets = new Map();
  group.name = own.name = glass.name = 'toys';
  for (const one of [group, own, glass]) add(one);

  /** Hands the strokes of the models over to their copies, as soon as they are there. */
  function paint(pack, models) {
    if (pack.painted || !pack.part || !models.some(({ userData }) => userData.strokes)) return;
    pack.painted = true;
    for (const mesh of pack.part.models) mesh.userData.strokes = models.find(({ userData }) => userData.number === mesh.userData.number)?.userData.strokes;
    look.paint?.(pack.part);
  }
  stage.on('painted', ({ name, models }) => { if (packs[name]) { packs[name].models = models; paint(packs[name], models); } });

  /**
   * Loads a pack and makes copies of its models. counts: { hook: 1, link: 8 }, how many there will be of each node of the pack at most. shadow: whether they throw one.
   * Resolves to { hook: [object], link: [object, ...] }: three.js objects to be put anywhere (position, quaternion, scale), hung one on another (object.add), shown and hidden
   * (visible). In the beginning all of them are hidden. Whoever moves them has nothing else to do.
   */
  async function bring(name, counts, shadow = true) {
    const pack = packs[name] ??= { place: stage.bring(name) }, place = await pack.place;
    const fresh = Object.entries(counts).flatMap(([node, count]) => {
      const things = Array.from({ length: count }, () => Object.assign(new T.Object3D(), { name: node, visible: false, lit: new T.Vector3(Infinity) }));
      const meshes = place.nodes[node].children.filter(child => child.isMesh).map(({ geometry, userData: { number } }) => {
        const mesh = new T.InstancedMesh(again(geometry), undefined, count);
        mesh.geometry.setAttribute('lampThere', new T.InstancedBufferAttribute(new Float32Array(count * 3), 3));
        mesh.name = node;
        mesh.userData = { moves: true, shadow, number };
        mesh.frustumCulled = mesh.visible = false;
        mesh.count = 0;
        return mesh;
      });
      return [{ node, things, meshes, drawn: [], r: Math.max(...meshes.map(({ geometry: { boundingBox: { min, max } } }) => Math.max(min.length(), max.length()))) }];
    });
    const part = { name: `toys/${name}`, place: null, fine: false, models: fresh.flatMap(({ meshes }) => meshes), windows: null, lamps: [], spots: [], panels: [], trees: [] };
    await look.dress(part);
    group.add(...part.models);
    all.push(...fresh);
    if (pack.part) pack.part.models.push(...part.models); else pack.part = part;
    if (pack.models) { if (pack.painted) { pack.painted = false; const { part: whole } = pack; pack.part = part; paint(pack, pack.models); pack.part = whole; } else paint(pack, pack.models); }
    return Object.fromEntries(fresh.map(({ node, things }) => [node, [...things]]));
  }

  /** Call once for every picture, after everything has moved, also the camera. */
  function update(camera) {
    const eye = camera.position;
    camera.updateMatrixWorld();
    // Fixed sets outlive their local animation ticks. Check them even on
    // hard cuts, using the bounds of the whole room, not the root origin.
    for (const [object, sphere] of sets) {
      if (sphere.isEmpty()) new T.Box3().setFromObject(object).getBoundingSphere(sphere);
      const range = sphere.radius + object.userData.range + (object.visible ? 8 : 0);
      object.visible = eye.distanceToSquared(sphere.center) < range * range;
    }
    glass.matrix.copy(camera.matrixWorld);
    for (const one of [own, glass]) if (one.children.length) T.Object3D.prototype.updateMatrixWorld.call(one, true);               // nothing on the island does that by itself, see restForGood in ../place.js
    for (const { things, meshes, drawn, r } of all) {
      let count = 0, changed = false;
      for (const thing of things) {
        if (!isShown(thing)) continue;
        thing.updateWorldMatrix(true, false);
        at.setFromMatrixPosition(thing.matrixWorld);
        const reach = r * Math.max(thing.matrixWorld.getMaxScaleOnAxis(), .001);
        if (at.distanceTo(eye) > (thing.far ?? FAR) || !sees(at, reach + MARGIN, thing.far)) continue;
        const fresh = drawn[count] !== thing || thing.lit.distanceTo(at) > MOVED, { elements } = thing.matrixWorld;
        if (fresh) { lamplight(at.x, at.z, sky, lamp); thing.lit.copy(at); drawn[count] = thing; }
        for (const mesh of meshes) {
          const { array } = mesh.instanceMatrix;
          for (let i = 0, o = count * 16; i < 16; i++) if (array[o + i] !== Math.fround(elements[i])) { array[o + i] = elements[i]; changed = true; }
          if (fresh) mesh.geometry.attributes.lampThere.setXYZ(count, lamp.x, lamp.y, lamp.z).needsUpdate = true;
        }
        count++;
      }
      for (const mesh of meshes) {
        if (changed) mesh.instanceMatrix.needsUpdate = true;
        mesh.count = count;
        mesh.visible = count > 0;
      }
    }
  }

  /** Puts something of one's own into the picture, a three.js object with materials from look.material. It may move. Returns what takes it away again. */
  function put(object, into = own) {
    into.add(object);
    if (object.userData.range) sets.set(object, new T.Sphere());
    renew();
    return () => { sets.delete(object); object.removeFromParent(); };
  }

  return {
    bring, put, update,
    /** What hangs in here sticks to the glass that the visitor looks through: x to the right, y up, -z away from the eye, in meters. */
    glass,
  };
}
