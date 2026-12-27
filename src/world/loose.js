// How loose things look: parcels, crates, cones, barrels, snowballs. props.js moves them, this draws all of one kind at once.
import * as T from 'three';
import { KINDS } from './props.js';

const FAR = 70, WEAK = 45;                             // meters: further away they are too small to matter. The second is for weak devices

/** A plain shape for a kind that has no model. */
function standIn({ size: [w, h, d], rims, ball }) {
  const shape = ball ? new T.IcosahedronGeometry(ball, 3) : rims ? new T.LatheGeometry(rims.map(([y, r]) => new T.Vector2(r, y - h / 2)), 20) : new T.BoxGeometry(w, h, d);
  const g = shape.translate(0, h / 2, 0), { count } = g.attributes.position;
  const fill = (...values) => new T.BufferAttribute(new Uint8Array(Array.from({ length: count }, () => values).flat()), 4, true);
  g.setAttribute('tint', ball ? fill(236, 242, 250, 7) : fill(186, 140, 92, 1));
  g.setAttribute('sky', fill(225, 225, 225, 30));
  g.setAttribute('lamp', fill(0, 0, 0, 0));
  return g;
}

/**
 * props: from makeDrive. lamplight: see lamplight.js. look: gives the meshes their material.
 * The look gets them as a part called 'loose', whose models are InstancedMeshes: one per kind, with one copy per thing.
 */
export function makeLoose({ props, lamplight, look }) {
  const group = new T.Group(), sky = new T.Vector3(), lamp = new T.Vector3(), matrix = new T.Matrix4(), at = new T.Vector3(), turn = new T.Quaternion(), scale = new T.Vector3();
  const part = { name: 'loose', place: null, fine: false, models: [], windows: null, lamps: [], spots: [], panels: [], trees: [] };
  let painted = false, far = FAR;
  group.name = 'loose';

  const put = (mesh, { x, y, z, q, size }, i) => {
    mesh.setMatrixAt(i, matrix.compose(at.set(x, y, z), turn.fromArray(q), scale.setScalar(size)));
    mesh.instanceMatrix.needsUpdate = true;
    lamplight(x, z, sky, lamp);
    mesh.geometry.attributes.lampThere.setXYZ(i, lamp.x, lamp.y, lamp.z).needsUpdate = true;
  };

  /** The same models again, now with their brush strokes. */
  const paint = models => {
    if (painted || !models.some(({ userData }) => userData.strokes)) return;
    painted = true;
    for (const mesh of part.models) mesh.userData.strokes = models.find(({ name }) => name === mesh.name)?.userData.strokes;
    look.paint(part);
  };

  /** Is this what copy number i shows? If not, the thing has moved, or gone home while nobody looked, or it was another one's turn until now. */
  const shows = ({ instanceMatrix: { array } }, { asleep, x, y, z }, i) =>
    asleep && array[i * 16 + 12] === Math.fround(x) && array[i * 16 + 13] === Math.fround(y) && array[i * 16 + 14] === Math.fround(z);

  return {
    group, paint,
    /** level: 0 to 3, how much the device can do. */
    quality(level) { far = level > 1 ? FAR : WEAK; },
    /** models: the meshes of the pack `props`, one per kind. Kinds without a model get a plain shape. */
    async show(models) {
      if (part.models.length) return;                  // they have come after all, but the plain ones are in use already
      const kinds = {};
      for (const prop of props.list) (kinds[prop.kind] ??= []).push(prop);
      for (const [kind, list] of Object.entries(kinds)) {
        const geometry = models.find(({ name }) => name === kind)?.geometry ?? standIn(KINDS[kind]), mesh = new T.InstancedMesh(geometry, undefined, list.length);
        geometry.setAttribute('lampThere', new T.InstancedBufferAttribute(new Float32Array(list.length * 3), 3));
        mesh.name = kind;
        mesh.userData = { moves: true, list };
        mesh.frustumCulled = false;
        list.forEach((prop, i) => put(mesh, prop, i));
        part.models.push(mesh);
      }
      await look.dress(part);
      if (part.models.length) group.add(...part.models);
      paint(models);                                   // their strokes may have come first
    },
    /** Call once per frame, after the car. */
    update({ position }) {
      for (const mesh of part.models) {
        let near = 0;
        for (const prop of mesh.userData.list) {
          if (Math.hypot(prop.x - position.x, prop.z - position.z) > far) continue;
          if (!shows(mesh, prop, near)) put(mesh, prop, near);
          near++;
        }
        mesh.count = near;
        mesh.visible = near > 0;
      }
    },
  };
}
