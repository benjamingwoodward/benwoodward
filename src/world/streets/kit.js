// The units in a street are metres. A shop faces local +z, its stockroom is
// behind it at -z. All its parts share the original renderer's painted coat.
import * as T from 'three';
import { RISEN } from '../look/drawing/rise.js';
import { VARYING, MAT } from '../glsl.js';

export const PI = Math.PI,
  pair = [-1, 1];
export const lit = (color, glow = 0.7) => [color, MAT.led, glow];
export const metal = (color) => [color, MAT.metal, 0];
export const ink = (color) => [color, MAT.sign, 0];
export const mix = (x, y, f) => x + (y - x) * f;
export const smooth = (x, y, t) => T.MathUtils.smoothstep(t, x, y);
export function vary(rgb, n) {
  const ch = (k) => Math.min(255, Math.max(0, Math.round(((rgb >> k) & 255) * n)));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// Matrix + eight bytes per detail. Reuse the island's full fragment shader,
// including sunrise, paper, wood grain, fog, mirrors and the driver's lights.
// Derive the two brush directions from the local face, so paint stays on a
// rotating wheel, arm or shutter. Normalise after inverse scale.
const vertexShader = /*glsl*/ `${RISEN}${VARYING}
attribute vec4 pigment,light;
varying vec3 vWay; varying vec2 vCoat; varying float vSlim;
void main(){
  mat4 at=modelMatrix*instanceMatrix;
  mat3 axes=mat3(at);
  vec3 size=vec3(length(axes[0]),length(axes[1]),length(axes[2]));
  vec3 n=normalize(normal/max(size,vec3(.0001)));
  vec3 tangent=abs(n.y)>.8||abs(n.z)>.8&&size.x>size.y?vec3(1.,0.,0.):vec3(0.,1.,0.);
  tangent=normalize(tangent-dot(n,tangent)*n);
  vCoat=vec2(dot(tangent,position*size),dot(cross(n,tangent),position*size));
  vP=risen((at*vec4(position,1.)).xyz,1.);
  vN=normalize(axes*(n/size));
  vWay=normalize(axes*(tangent/size));
  vTint=pigment.rgb; vMat=pigment.a*255.; vSlim=0.;
  vSky=vec3(light.x*(.83+.17*vN.y));
  vLamp=vec3(1.,.70,.42)*light.y;
  vGlow=light.z; vGloss=light.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;

// A timber gable, base at y=0, one metre high. Closed on both ends.
function gable() {
  const p = new T.Shape();
  p.moveTo(-0.5, 0);
  p.lineTo(0.5, 0);
  p.lineTo(0, 1);
  p.closePath();
  return new T.ExtrudeGeometry(p, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
}
const unit = {
  block: new T.BoxGeometry(),
  pole: new T.CylinderGeometry(1, 1, 1, 8),
  sphere: new T.IcosahedronGeometry(1, 0),
  roof: gable(),
};
const up = new T.Vector3(0, 1, 0),
  origin = new T.Vector3(),
  size = new T.Vector3();
const rot = new T.Quaternion(),
  angles = new T.Euler(),
  vec = new T.Vector3();
const matrix = (x, y, z, rx, ry, rz, w = 1, h = 1, d = 1) =>
  new T.Matrix4().compose(origin.set(x, y, z), rot.setFromEuler(angles.set(rx, ry, rz, 'YXZ')), size.set(w, h, d));

function batch(parts, shape, material, moving, bounds) {
  parts.sort((a, b) => b.show - a.show);
  const n = parts.length,
    pigment = new Uint8Array(4 * n),
    light = new Uint8Array(4 * n);
  // Share the indexed unit shape, but give each block its own attributes.
  const src = unit[shape],
    geometry = new T.BufferGeometry();
  geometry.setAttribute('position', src.attributes.position);
  geometry.setAttribute('normal', src.attributes.normal);
  if (src.index) geometry.setIndex(src.index);
  geometry.setAttribute('pigment', new T.InstancedBufferAttribute(pigment, 4, true));
  geometry.setAttribute('light', new T.InstancedBufferAttribute(light, 4, true));
  const mesh = new T.InstancedMesh(geometry, material, n);
  mesh.userData.moves = moving;
  mesh.userData.shadow = !moving;
  mesh.matrixAutoUpdate = false;
  let broad = 0,
    middle = 0;
  for (let i = 0; i < n; i++) {
    const { m, c: color, l, show } = parts[i];
    const [c, mat, glow] = Array.isArray(color) ? color : [color, MAT.plain, 0];
    pigment.set([(c >> 16) & 255, (c >> 8) & 255, c & 255, mat], 4 * i);
    light.set([l[0], l[1], Math.round(255 * glow), mat === MAT.metal ? 152 : 10], 4 * i);
    mesh.setMatrixAt(i, m);
    if (show > 1) broad++;
    if (show > 0) middle++;
  }
  if (moving) {
    mesh.boundingSphere = bounds;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  } else mesh.computeBoundingSphere();
  const tmp = new T.Matrix4();
  function update(lod) {
    const visible = lod === 2 ? n : lod === 1 ? middle : broad;
    mesh.visible = visible > 0;
    mesh.count = visible;
    if (moving && visible) {
      for (let i = 0; i < visible; i++) mesh.setMatrixAt(i, tmp.multiplyMatrices(parts[i].bone.world, parts[i].m));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  if (!moving) parts.length = 0;
  return { mesh, update };
}

export function paint(under) {
  return new T.ShaderMaterial({ uniforms: under.uniforms, fragmentShader: under.fragmentShader, vertexShader });
}

/** One little block at a time. Only four unit shapes sent to the GPU. Moving
 * pieces form their own batch, so the street's shadows stay on the big map. */
export function block(ctx, name, build, reach = 5) {
  const { material, group, solids, phone } = ctx;
  const stacks = [{}, {}],
    bones = [],
    center = new T.Box3(),
    tiny = new T.Vector3();
  let pose = new T.Matrix4(),
    bone = null,
    l = [242, 31],
    importance = 1;
  let seed = 37;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function point(x = 0, y = 0, z = 0) {
    return new T.Vector3(x, y, z).applyMatrix4(pose);
  }
  // A book's spine and a bicycle spoke can share a draw with the whole
  // street. Sorting by the largest face lets us drop small pieces first.
  function add(shape, m, c, area = 1) {
    const show = importance === 1 && !bone && area < 0.069 ? 0 : importance;
    m.premultiply(pose);
    if (!bone) center.expandByPoint(tiny.setFromMatrixPosition(m));
    (stacks[bone ? 1 : 0][shape] ??= []).push({ m, c, l, show, bone });
  }
  function at(x, y, z, angle, draw) {
    const old = pose;
    pose = old.clone().multiply(matrix(x, y, z, 0, angle, 0));
    draw();
    pose = old;
  }
  function grade(level, draw) {
    const was = importance;
    importance = level;
    draw();
    importance = was;
  }
  function shade(sky, warm, draw) {
    const was = l;
    l = [Math.round(sky * 255), Math.round(warm * 132)];
    draw();
    l = was;
  }
  function hinge(x, y, z, yaw, move, draw) {
    const object = new T.Object3D(),
      parent = bone,
      basis = pose;
    object.position.set(x, y, z);
    object.rotation.order = 'YXZ';
    object.rotation.y = yaw;
    bone = { object, parent, basis, move, world: new T.Matrix4() };
    bones.push(bone);
    pose = new T.Matrix4();
    draw();
    pose = basis;
    bone = parent;
  }
  function solid(x, y, z, w, d, h, m = 'wood') {
    const axis = new T.Vector3(1, 0, 0).transformDirection(pose);
    solids.push({ at: point(x, y, z).toArray(), ax: axis.toArray(), w, d, h, m, place: name });
  }
  function box(x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    add('block', matrix(x, y, z, rx, ry, rz, w, h, d), c, Math.max(w * h, w * d, h * d));
  }
  function ball(x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    add('sphere', matrix(x, y, z, rx, ry, rz, w, h, d), c, Math.max(w * h, w * d, h * d) * 4);
  }
  function pole(x, y, z, r, h, c, rx = 0, ry = 0, rz = 0) {
    add('pole', matrix(x, y, z, rx, ry, rz, r, h, r), c, 2 * r * Math.max(h, 2 * r));
  }
  function ridge(x, y, z, w, h, d, c) {
    add('roof', matrix(x, y, z, 0, 0, 0, w, h, d), c);
  }
  function beam(a, b, width, c, deep = width) {
    vec.fromArray(b).sub(origin.fromArray(a));
    const long = vec.length();
    if (long < 0.0001) return;
    const round = deep === 0;
    add(
      round ? 'pole' : 'block',
      new T.Matrix4().compose(
        origin.addScaledVector(vec, 0.5),
        rot.setFromUnitVectors(up, vec.normalize()),
        size.set(width, long, round ? width : deep),
      ),
      c,
      long * Math.max(width, deep),
    );
  }
  function line(points, r, c) {
    for (let i = 1; i < points.length; i++) beam(points[i - 1], points[i], r, c, 0);
  }
  const k = { at, grade, shade, point, hinge, solid, box, ball, pole, ridge, beam, line, random };
  build(k);
  const batches = [];
  const p = center.getCenter(new T.Vector3()),
    radius = center.getSize(new T.Vector3()).length() * 0.5;
  const bounds = new T.Sphere(p, radius + reach);
  for (let i = 0; i < 2; i++)
    for (const [shape, parts] of Object.entries(stacks[i])) {
      const b = batch(parts, shape, material, !!i, bounds);
      group.add(b.mesh);
      b.mesh.name = name;
      batches.push(b);
    }
  let last = -2;
  ctx.blocks.push((frame) => {
    const eye = frame.camera.position;
    // Along a long facade the sphere can still contain the camera after the
    // driver has passed the last window. Use its box for the detail tier.
    const d = Math.max(0, (phone && !center.isEmpty() ? center.distanceToPoint(eye) : eye.distanceTo(p) - radius) - reach);
    const lod = d < (phone ? 10 : 21) ? 2 : d < (phone ? 28 : 52) ? 1 : d < (phone ? 148 : 201) ? 0 : -1;
    if (lod === last && (!bones.length || lod < 1)) return;
    last = lod;
    for (const j of bones) {
      j.move(j.object, frame);
      j.object.updateMatrix();
      j.world.multiplyMatrices(j.basis, j.object.matrix);
      if (j.parent) j.world.premultiply(j.parent.world);
    }
    for (const b of batches) {
      if (lod < 0) b.mesh.visible = false;
      else b.update(lod);
    }
  });
}
