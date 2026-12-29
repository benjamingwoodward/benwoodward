// Small articulated additions to the Blender sets. Each moving part is one indexed
// mesh with the island's own underpainting, material palette, lamp light and shadow.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PLACES, FIGURE } from '../look/materials.js';
import { MAT } from '../glsl.js';

const unit = new T.BoxGeometry(),
  up = new T.Vector3(0, 1, 0),
  zero = [0, 0, 0],
  one = [1, 1, 1];
const pi2 = Math.PI * 2;
// A blink only moves the painted lids and irises. Keep their two poses
// together and send just that small range when it changes, without adding
// another joint, uniform or draw call to every face in the scene.
function eyelids(first, positions, closed) {
  let buffer, last = 0;
  const start = 3 * first, open = positions.slice(start);
  return {
    bind(attribute) { buffer = attribute; },
    mix(amount) {
      if (!buffer || amount === last) return;
      last = amount;
      for (let j = 0; j < open.length; ++j)
        buffer.array[start + j] = open[j] + amount * (closed[j] - open[j]);
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(start, open.length);
      buffer.needsUpdate = true;
    },
  };
}
const turn = (r) => (r?.isQuaternion ? r : new T.Quaternion().setFromEuler(new T.Euler(...(r ?? zero), 'YXZ')));
const spheres = new Map(),
  cylinders = new Map();
// Unit meshes shared while building all the sets. Most buttons, upholstery,
// wire ends and table legs use only two or three different resolutions.
function sphere(n) {
  if (!spheres.has(n)) spheres.set(n, new T.SphereGeometry(1, n, Math.max(4, Math.ceil(n * 0.56))));
  return spheres.get(n);
}
function straight(n) {
  if (!cylinders.has(n)) cylinders.set(n, new T.CylinderGeometry(1, 1, 1, n));
  return cylinders.get(n);
}

/** Parent and joint in the local frame, as in art/people.py, but with y up and front toward −z. */
export function joint(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const at = new T.Group();
  at.position.set(x, y, z);
  at.rotation.order = 'YXZ';
  at.rotation.y = yaw;
  parent?.add(at);
  return at;
}

/** Round or elliptical sections [height, half width, half depth, forward offset, lateral offset] ordered from low to high. */
function profile(rings, n) {
  const g = new T.BufferGeometry(),
    p = [],
    index = [];
  rings.forEach(([y, w, d = w, f = 0, x = 0], i) => {
    for (let k = 0; k < n; k++) {
      const a = (pi2 * k) / n,
        u = i * n + k,
        v = i * n + ((k + 1) % n);
      p.push(x + Math.cos(a) * w, y, -f - Math.sin(a) * d);
      if (i) index.push(u - n, v - n, u, v - n, v, u);
    }
  });
  const end = n * (rings.length - 1);
  for (let i = 1; i < n - 1; i++) index.push(0, i + 1, i, end, end + i, end + i + 1);
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Build once, at the moment the corresponding place arrives. Small details share a mesh and an origin. */
export function clay({ place, copies }, name, make, { warmth = 0, sky = 1, material = MAT.plain, range, parent } = {}) {
  const root = joint(),
    groups = new Map(),
    matrix = new T.Matrix4(),
    p = new T.Vector3(),
    normal = new T.Vector3();
  const basis = new T.Matrix3(),
    axis = new T.Vector3(),
    cross = new T.Vector3();
  const under = place.models.find((mesh) => !mesh.isInstancedMesh && !mesh.userData.clear && !mesh.userData.afar)?.material;
  root.name = name;
  // Dimensions, the direction of a brush stroke, baked ambient shade, and the
  // lantern contribution use the same units as unpack.js and look/faces.js.
  function part(group = root, kind = material) {
    if (!groups.has(group)) groups.set(group, { pos: [], norm: [], way: [], coat: [], tint: [], sky: [], lamp: [], index: [] });
    const a = groups.get(group);
    function add(g, color, at = zero, scale = one, rot) {
      let mat = kind,
        glow = 0;
      if (Array.isArray(color)) [color, mat = kind, glow = 0] = color;
      const rgb = parseInt(color.slice(1), 16),
        gloss = mat === MAT.metal || mat === MAT.glass ? 120 : 8;
      const start = a.pos.length / 3,
        { position: coords, normal: ns, wash, closed } = g.attributes;
      matrix.compose(p.fromArray(at), turn(rot), normal.fromArray(scale));
      basis.getNormalMatrix(matrix);
      for (let i = 0; i < coords.count; i++) {
        p.fromBufferAttribute(coords, i).applyMatrix4(matrix);
        normal.fromBufferAttribute(ns, i).applyNormalMatrix(basis);
        // A consistent brush direction across coplanar surfaces.
        if (Math.abs(normal.y) > 0.78) axis.set(1, 0, 0);
        else axis.copy(up);
        axis.addScaledVector(normal, -axis.dot(normal)).normalize();
        cross.crossVectors(normal, axis);
        a.pos.push(p.x, p.y, p.z);
        a.norm.push(normal.x * 127, normal.y * 127, normal.z * 127, 0);
        a.way.push(axis.x * 127, axis.y * 127, axis.z * 127, 0);
        a.coat.push(Math.round(p.dot(axis) * PLACES), Math.round(p.dot(cross) * PLACES));
        if (wash) a.tint.push(wash.getX(i), wash.getY(i), wash.getZ(i), mat);
        else a.tint.push(rgb >> 16, (rgb >> 8) & 255, rgb & 255, mat);
        const light = Math.min(250, (209 + 38 * normal.y) * sky);
        a.sky.push(light, light, light, gloss);
        const w = typeof warmth === 'number' ? warmth : 0;
        a.lamp.push(108 * w, 75 * w, 48 * w, 255 * glow);
      }
      if (g.index) for (const i of g.index.array) a.index.push(i + start);
      else for (let i = 0; i < coords.count; i++) a.index.push(i + start);
      if (closed) {
        a.lids = eyelids(start, a.pos, closed.array);
        return a.lids.mix;
      }
    }
    return {
      add,
      /** All positions are centres apart from an explicit joint or loft. */
      box(at, size, color, radius = 0, rot) {
        if (radius) add(new RoundedBoxGeometry(...size, 1, radius), color, at, one, rot);
        else add(unit, color, at, size, rot);
      },
      ball(at, radii, color, rot, n = 10) {
        add(sphere(n), color, at, typeof radii === 'number' ? [radii, radii, radii] : radii, rot);
      },
      shaft(from, to, r, color, r2 = r, n = 8) {
        const delta = new T.Vector3().fromArray(to).sub(p.fromArray(from)),
          length = delta.length();
        if (length < 1e-6) return;
        const g = r === r2 ? straight(n) : new T.CylinderGeometry(r2, r, length, n);
        add(
          g,
          color,
          p.addScaledVector(delta, 0.5).toArray(),
          r === r2 ? [r, length, r] : one,
          new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
        );
      },
      hoop(at, radius, thick, color, rot, n = 20) {
        add(new T.TorusGeometry(radius, thick, 5, n), color, at, one, rot);
      },
      loft(rows, color, n = 12, at = zero, rot) {
        add(profile(rows, n), color, at, one, rot);
      },
      wire(points, r, color, n = 6) {
        add(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
            Math.max(6, points.length * 2),
            r,
            n,
            false,
          ),
          color,
          zero,
        );
      },
    };
  }
  const controls = make(root, part);
  root.updateMatrixWorld(true);
  const toRoom = new T.Matrix4().copy(root.matrixWorld).invert();
  for (const [group, a] of groups) {
    if (!a.index.length) continue;
    if (typeof warmth === 'function') {
      // Bake practical light from the fixtures in a furnished room, in its own
      // coordinates. A character keeps that warmth while tilting their head.
      matrix.multiplyMatrices(toRoom, group.matrixWorld);
      for (let i = 0; i < a.pos.length / 3; i++) {
        p.fromArray(a.pos, 3 * i).applyMatrix4(matrix);
        normal.fromArray(a.norm, 4 * i).transformDirection(matrix);
        const w = warmth(p, normal);
        a.lamp[4 * i] = 108 * w;
        a.lamp[4 * i + 1] = 75 * w;
        a.lamp[4 * i + 2] = 48 * w;
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(a.pos, 3));
    a.lids?.bind(g.attributes.position);
    g.setAttribute('normal', new T.Int8BufferAttribute(a.norm, 4, true));
    g.setAttribute('way', new T.Int8BufferAttribute(a.way, 4, true));
    g.setAttribute('coat', new T.Int16BufferAttribute(a.coat, 2));
    g.setAttribute('tint', new T.Uint8BufferAttribute(a.tint, 4, true));
    g.setAttribute('sky', new T.Uint8BufferAttribute(a.sky, 4, true));
    g.setAttribute('lamp', new T.Uint8BufferAttribute(a.lamp, 4, true));
    g.setIndex(a.index);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    const mesh = new T.Mesh(g, under);
    mesh.userData.moves = true;
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  root.updateMatrixWorld(true);
  if (range) root.userData.range = range;
  copies.put(root, parent);
  if (parent) root.updateMatrixWorld(true);
  return { root, ...controls };
}

export const wood = (color) => [color, MAT.wood];
export const steel = (color) => [color, MAT.metal];
export const lit = (color, power = 0.85) => [color, MAT.led, power];
export { FIGURE };
