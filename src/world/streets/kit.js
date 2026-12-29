// The units in a street are metres. A shop faces local +z, its stockroom is
// behind it at -z. All its parts share the original renderer's painted coat.
import * as T from 'three';
import { signPainter, streetSurface } from './surface.js';
import { headMesh } from './porcelain.js';
import { RISEN } from '../look/drawing/rise.js';
import { VARYING, MAT } from '../glsl.js';

export const PI = Math.PI,
  pair = [-1, 1];
export const lit = (color, glow = 0.7) => [color, MAT.led, glow];
export const metal = (color) => [color, MAT.metal, 0];
export const glass = [0x324b5e, MAT.glass, 0];
export const plaster = (color) => [color, MAT.plaster, 0];
export const blockwork = (color) => [color, MAT.brick, 0];
export const siding = (color) => [color, MAT.boards, 0];
export const stone = (color) => [color, MAT.stone, 0];
export const shingle = (color) => [color, MAT.shingle, 0];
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
varying vec4 vFace; varying vec3 vPanel; varying float vCoverage;
varying vec3 vWay; varying vec2 vCoat; varying float vSlim;
void main(){
  mat4 at=modelMatrix*instanceMatrix;
  mat3 axes=mat3(at);
  vec3 size=vec3(length(axes[0]),length(axes[1]),length(axes[2]));
  float paintKind=floor(pigment.a*255.+.5);
  vec3 surface=position, orientation=normal;
  if(paintKind==18.)orientation=normalize(position);
  #ifdef POCKET_CAST
    // On the phone the sleeves and faces share the same five latitude
    // strips as the curls. Fold the first and last strips over the cuffs.
    if(paintKind==19.){
      surface.y=clamp(position.y*.618034,-.5,.5);
      surface.xz=position.xz/max(1.e-4,length(position.xz));
      orientation=abs(position.y)>.99?normal:vec3(surface.x,0.,surface.z);
    }
    if(paintKind>=20.&&paintKind<32.){
      float chin=smoothstep(.03,1.,-position.y);
      surface.x*=1.-.218*chin;
      surface.z+=.264*chin-.06*position.y;
    }
  #endif
  if(paintKind==19.){
    // A gently tapering sleeve shares the same batch as the lamp posts.
    float edge=smoothstep(.24,.51,abs(surface.y));
    surface.xz*=(.909+.235*surface.y)*(1.-.117*edge);
    if(abs(orientation.y)<.5)orientation.y=-.235+sign(surface.y)*edge*.776;
  }
  vec3 n=normalize(orientation/max(size,vec3(.0001)));
  vec3 tangent=abs(n.y)>.8||abs(n.z)>.8&&size.x>size.y?vec3(1.,0.,0.):vec3(0.,1.,0.);
  tangent=normalize(tangent-dot(n,tangent)*n);
  vCoat=vec2(dot(tangent,position*size),dot(cross(n,tangent),position*size));
  // On a curved wall the circumferential dot product approaches zero.
  // Unwrap those strokes along the arc. Other meshes use the default zero UV.
  if(uv.x>=1.) vCoat=vec2(uv.y*size.y,(uv.x-1.)*size.x);
  vP=risen((at*vec4(surface,1.)).xyz,1.);
  vN=normalize(axes*(n/size));
  vWay=normalize(axes*(tangent/size));
  vTint=pigment.rgb; vMat=pigment.a*255.; vSlim=0.;
  vec2 spans=abs(n.z)>.8?size.xy:abs(n.x)>.8?size.zy:size.xz;
  vec2 plane=abs(n.z)>.8?position.xy:abs(n.x)>.8?position.zy:position.xz;
  vFace=vec4(plane*spans,.5*spans);
  if(paintKind>=20.&&paintKind<32.)vFace=vec4(surface,19.-paintKind);
  if(paintKind>=18.&&paintKind<32.)vMat=17.;
  vPanel=vec3(position.xy,vMat-31.);
  if(vPanel.z>0.)vMat=16.;
  // Darken the foot and eaves of tall exterior walls.
  if((vMat==2.||vMat==3.||vMat==4.)&&abs(vN.y)<.5) {
    vTint*=mix(.833,1.013,position.y+.5);
  }
  vSky=vec3(light.x*(.83+.17*vN.y));
  vLamp=vec3(.895,.548,.327)*light.y;
  vGlow=light.z*.84; vGloss=abs(vMat-6.)<.5?152./255.:10./255.;
  // Keep all sides of a single object in step. The extra byte in light
  // stores its viewing range, in metres, rather than a global detail tier.
  float end=light.w*255.;
  vCoverage=1.-smoothstep(end*.68,end,distance(at[3].xyz,cameraPosition));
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
// Larger curved buildings need a round silhouette even when the camera
// passes close to the cornice. Share each profile across the whole site.
const lathe = points => new T.LatheGeometry(points.map(([r, h]) => new T.Vector2(r, h)), 24);
const unit = {
  block: new T.BoxGeometry(),
  pole: new T.CylinderGeometry(1, 1, 1, 8),
  drum: new T.CylinderGeometry(1, 1, 1, 24),
  dome: new T.SphereGeometry(1, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2),
  cooling: lathe([[1, 0], [.835, .15], [.704, .3], [.609, .48], [.551, .64],
    [.542, .74], [.552, .84], [.59, .94], [.626, 1], [.58, 1], [.49, .82], [.5, .64]]),
  sphere: new T.IcosahedronGeometry(1, 0),
  roof: gable(),
  portrait: headMesh(),
};
const curved = ['cooling', 'drum', 'dome'];
for (const shape of curved) {
  const { uv, position } = unit[shape].attributes;
  for (let i = 0; i < uv.count; i++) {
    // Start at 1 so the seam can be distinguished from untextured pieces.
    const along = 1 + uv.getX(i) * Math.PI * 2;
    const up = shape === 'dome' ? uv.getY(i) * Math.PI / 2 : position.getY(i);
    uv.setXY(i, along, up);
  }
}
// Hair and clothes are lit across the curve, the masonry and leaves
// across facets. Only the moving batches pay for the extra rings.
const softUnit = { ...unit, sphere: new T.SphereGeometry(1, 10, 7), pole: new T.CylinderGeometry(1, 1, 1, 10, 3) };
const pocketUnit = { ...softUnit, sphere: new T.SphereGeometry(1, 8, 5), pole: new T.CylinderGeometry(1, 1, 1, 7, 3) };
const up = new T.Vector3(0, 1, 0),
  origin = new T.Vector3(),
  size = new T.Vector3();
const rot = new T.Quaternion(),
  angles = new T.Euler(),
  vec = new T.Vector3();
const matrix = (x, y, z, rx, ry, rz, w = 1, h = 1, d = 1) =>
  new T.Matrix4().compose(origin.set(x, y, z), rot.setFromEuler(angles.set(rx, ry, rz, 'YXZ')), size.set(w, h, d));

function batch(parts, shape, material, moving, bounds, lights, phone) {
  parts.sort((a, b) => b.range - a.range);
  const n = parts.length,
    pigment = new Uint8Array(4 * n),
    light = new Uint8Array(4 * n);
  // Share the indexed unit shape, but give each block its own attributes.
  const src = (moving ? (phone ? pocketUnit : softUnit) : unit)[shape],
    geometry = new T.BufferGeometry();
  geometry.setAttribute('position', src.attributes.position);
  geometry.setAttribute('normal', src.attributes.normal);
  if (curved.includes(shape)) geometry.setAttribute('uv', src.attributes.uv);
  if (src.index) geometry.setIndex(src.index);
  geometry.setAttribute('pigment', new T.InstancedBufferAttribute(pigment, 4, true));
  geometry.setAttribute('light', new T.InstancedBufferAttribute(light, 4, true));
  const mesh = new T.InstancedMesh(geometry, material, n);
  mesh.userData.moves = moving;
  mesh.userData.shadow = !moving;
  mesh.matrixAutoUpdate = false;
  const horizon = parts[0].range;
  for (let i = 0; i < n; i++) {
    const { m, c: color, l, range } = parts[i];
    const [c, mat, glow] = Array.isArray(color) ? color : [color, MAT.plain, 0];
    pigment.set([(c >> 16) & 255, (c >> 8) & 255, c & 255, mat], 4 * i);
    let bounce = l[1];
    // Soft spill on the nearest bars, leaves and stones, baked once.
    if (!moving && l[1] < 78) {
      const a = m.elements;
      for (const { at, r } of parts[i].lights ?? lights) {
        const d = (a[12] - at.x) ** 2 + (a[13] - at.y) ** 2 + (a[14] - at.z) ** 2;
        if (d < 8 * r * r) bounce += Math.max(0, 51 / (1 + d / (r * r)) - 5);
      }
    }
    light.set([l[0], Math.min(146, bounce), Math.round(255 * glow), range], 4 * i);
    mesh.setMatrixAt(i, m);
  }
  if (moving) {
    mesh.boundingSphere = bounds.clone();
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const tmp = new T.Matrix4(),
      center = new T.Vector3(),
      extent = new T.Box3();
    // A rider or a swinging sign occupies a sliver of its street. Use
    // its current bounds for frustum rejection, not the whole district.
    const padding = parts.reduce((r, p) => Math.max(r, p.m.getMaxScaleOnAxis()), 0) * 1.37;
    const colors = new Uint32Array(pigment.buffer),
      shade = new Uint32Array(light.buffer);
    const paint = colors.slice(),
      lightAt = shade.slice(),
      indices = Uint32Array.from(parts, (_, i) => i);
    function update(eye, d, axis) {
      mesh.visible = d < horizon + 1;
      if (!mesh.visible) return;
      extent.makeEmpty();
      let count = 0,
        changed = false;
      for (let i = 0; i < n; i++) {
        tmp.multiplyMatrices(parts[i].bone.world, parts[i].m);
        center.setFromMatrixPosition(tmp);
        const x = center.x - eye.x,
          y = center.y - eye.y,
          z = center.z - eye.z;
        if (x * x + y * y + z * z > (parts[i].range + 0.3) ** 2) continue;
        if (axis && x * axis.x + y * axis.y + z * axis.z > 3 + padding) continue;
        extent.expandByPoint(center);
        mesh.setMatrixAt(count, tmp);
        if (indices[count] !== i) {
          colors[count] = paint[i];
          shade[count] = lightAt[i];
          indices[count] = i;
          changed = true;
        }
        count++;
      }
      mesh.count = count;
      if (!count) {
        mesh.visible = false;
        return;
      }
      if (changed) {
        geometry.attributes.pigment.needsUpdate = true;
        geometry.attributes.light.needsUpdate = true;
      }
      extent.getBoundingSphere(mesh.boundingSphere);
      mesh.boundingSphere.radius += padding;
      mesh.visible = extent.distanceToPoint(eye) < horizon + 0.5;
      mesh.instanceMatrix.needsUpdate = true;
    }
    return { mesh, update, horizon, shape };
  }
  mesh.computeBoundingSphere();
  parts.length = 0;
  const update = staticRange(mesh, horizon, shape);
  return { mesh, update, horizon, shape };
}

// The two ends of a crescent can sit on either side of a phone screen,
// even when none of its houses is in the picture. Test the actual pieces
// in the active prefix in that case. Leave all matrices in place for the
// separate shadow passes, and keep a margin around each painted edge.
const testBall = new T.Sphere();
function pieceRadius(matrices, offset, box) {
  let size2 = 0;
  for (let j = offset; j < offset + 12; j += 4) size2 += matrices[j] ** 2 + matrices[j + 1] ** 2 + matrices[j + 2] ** 2;
  return 0.074 + (box ? 0.5 : 1.073) * Math.sqrt(size2);
}
function inPicture({ mesh, shape }, sight, eye) {
  if (!sight.intersectsSphere(mesh.boundingSphere)) return false;
  const matrices = mesh.instanceMatrix.array;
  const ranges = mesh.geometry.attributes.light.array;
  const box = shape === 'block';
  for (let i = 0; i < mesh.count; i++) {
    const offset = i * 16,
      center = testBall.center.fromArray(matrices, offset + 12);
    if (center.distanceToSquared(eye) > (ranges[i * 4 + 3] + 0.23) ** 2) continue;
    testBall.radius = pieceRadius(matrices, offset, box);
    if (sight.intersectsSphere(testBall)) return true;
  }
  return false;
}

// A batch keeps a packed prefix of pieces within reach of the camera.
// Repartition only as the eye travels. Retire a piece *after* its last
// pixel has faded, and restore it a little before the reverse journey.
// This keeps the same three GPU buffers, one draw and no per-frame garbage.
function staticRange(mesh, horizon, shape) {
  const matrices = mesh.instanceMatrix,
    colors = mesh.geometry.attributes.pigment,
    illumination = mesh.geometry.attributes.light,
    m = matrices.array,
    data = illumination.array,
    c = new Uint32Array(colors.array.buffer),
    l = new Uint32Array(data.buffer),
    n = mesh.count,
    back = new T.Vector3(),
    last = new T.Vector3(Infinity, Infinity, Infinity);
  let edges = null, changed;
  const swap = (a, i, j) => {
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  };
  function near(i, p) {
    const j = i * 16;
    const x = m[j + 12] - p.x,
      y = m[j + 13] - p.y,
      z = m[j + 14] - p.z;
    const r = data[i * 4 + 3] + 1.6;
    if (x * x + y * y + z * z > r * r) return false;
    // On a phone the bend can leave a few shop windows in frame but
    // several thousand small fittings behind the driver's head. Keep
    // the shell for its shadow. Let the smaller details go only after
    // they clear the eye by six metres plus the angular safety margin.
    return r >= 100 || x * back.x + y * back.y + z * back.z < 6 + 0.125 * r;
  }
  // Hold an extra 1.2 m of travel and 0.1 radians of pan, roll or zoom
  // outside each edge, so even a fast turn never uncovers a missing piece.
  function onScreen(i, eye, sight) {
    const offset = i * 16;
    testBall.center.fromArray(m, offset + 12);
    testBall.radius = pieceRadius(m, offset, shape === 'block') + 1.3 + 0.11 * data[i * 4 + 3];
    return sight.intersectsSphere(testBall);
  }
  function sameView(sight) {
    if (!sight || !edges) return !sight && !edges;
    for (let j = 0; j < 4; j++) if (edges[j].distanceToSquared(sight.planes[j].normal) >= 0.01) return false;
    return true;
  }
  function pack(count, keep, eye, sight) {
    let a = 0, b = count - 1;
    while (a <= b) {
      if (keep(a, eye, sight)) {
        a++;
        continue;
      }
      if (!keep(b, eye, sight)) {
        b--;
        continue;
      }
      swap(c, a, b);
      swap(l, a, b);
      for (let j = 0; j < 16; j++) swap(m, a * 16 + j, b * 16 + j);
      a++;
      b--;
      changed = true;
    }
    return a;
  }
  return function rebalance(eye, d, axis, sight) {
    if (d > horizon + 2) {
      mesh.visible = false;
      return;
    }
    if (last.distanceToSquared(eye) <= 1.44 && (!axis || back.distanceToSquared(axis) < 0.01) && sameView(sight)) {
      mesh.visible = mesh.count > 0;
      return;
    }
    last.copy(eye);
    if (axis) back.copy(axis);
    changed = false;
    const active = pack(n, near, eye);
    // The sun can see buildings to either side of the street. Keep all
    // their matrices immediately after the ones needed for the phone.
    mesh.userData.shadowCount = active;
    if (sight) {
      edges ??= Array.from({ length: 4 }, () => new T.Vector3());
      for (let j = 0; j < 4; j++) edges[j].copy(sight.planes[j].normal);
      mesh.count = pack(active, onScreen, eye, sight);
    } else {
      edges = null;
      mesh.count = active;
    }
    mesh.visible = mesh.count > 0;
    if (changed) {
      matrices.needsUpdate = true;
      colors.needsUpdate = true;
      illumination.needsUpdate = true;
    }
  };
}

// A roof, lintel, display window or glowing glass has to read while it is
// still a fleck across the valley. A spoke or book title resolves much
// later. The same rules apply inside the towns and at roadside encounters.
const movingRange = (phone) => (phone ? 37 : 73);
// Keep small fittings in a close-up on both devices, then release them
// together once the entire counter is smaller than a street window.
export const CLOSE = 3;
export const SKYLINE = 4;
function viewingRange(shape, area, c, importance, moving, phone) {
  if (importance === SKYLINE) return phone ? 126 : 180;
  if (importance === CLOSE) return phone ? 11 : 23;
  const mat = Array.isArray(c) ? c[1] : MAT.plain;
  if (moving) {
    if (mat === 18 && area < 0.005) return phone ? 15 : 31;
    if (mat === 18 && area < 0.019) return phone ? 23 : 49;
    return movingRange(phone);
  }
  const far = phone ? 103 : 208;
  if (importance === 2 || area >= 0.63 || shape === 'roof') return far;
  if (mat === MAT.glass || (mat === MAT.led && area >= 0.033)) return phone ? 82 : 179;
  if (mat >= 32) return phone ? 58 : 113;
  const scale = Math.sqrt(area);
  if (importance === 0) return Math.round(Math.min(phone ? 29 : 47, (phone ? 10 : 23) + scale * 43));
  return Math.min(far, Math.round((phone ? 10 : 23) + (phone ? 91 : 204) * scale));
}

export function paint(under, phone = false) {
  const { texture, letter } = signPainter();
  const paint = new T.ShaderMaterial({
    uniforms: { ...under.uniforms, uSignSheet: { value: texture } },
    defines: phone ? { POCKET_CAST: 1 } : {},
    fragmentShader: streetSurface(under.fragmentShader),
    vertexShader,
  });
  paint.userData.letter = letter;
  paint.addEventListener('dispose', () => texture.dispose());
  return paint;
}

/** One little block at a time. Only five unit shapes sent to the GPU. Moving
 * pieces form their own batch, so the street's shadows stay on the big map. */
export function block(ctx, name, build, reach = 5) {
  const { material, group, solids, phone } = ctx;
  const lights = [];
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
  // street. The largest face helps set the visible range of each piece.
  function add(shape, m, c, area = 1) {
    // A 6 cm bead is a couple of pixels across at the nearest passing
    // distance on a phone. Keep the same face and moving hand details.
    if (phone && !bone && area < 0.0035 && importance < 2) return;
    const range = viewingRange(shape, area, c, importance, !!bone, phone);
    m.premultiply(pose);
    if (!bone) center.expandByPoint(tiny.setFromMatrixPosition(m));
    (stacks[bone ? 1 : 0][shape] ??= []).push({ m, c, l, range, bone });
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
  function round(shape, x, y, z, r, h, c) {
    add(shape, matrix(x, y, z, 0, 0, 0, r, h, r), c, 2 * r * Math.max(h, 2 * r));
  }
  // A flared or tapered elliptical profile for sleeves, shoes and hems.
  function turn(x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    add(phone ? 'sphere' : 'pole', matrix(x, y, z, rx, ry, rz, w, h, d), [c, 19, 0], 2 * w * h);
  }
  function portrait(x, y, z, w, h, d, c, style) {
    add(phone ? 'sphere' : 'portrait', matrix(x, y, z, 0, 0, 0, w, h, d), [c, 19 + style, 0], w * h * 4);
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
  function gleam(x, y, z, r = 0.85) {
    if (bone) return;
    const item = { at: point(x, y, z), r };
    lights.push(item);
    ctx.lights.push(item);
  }
  function label(text, serif) {
    return 32 + material.userData.letter(text, serif);
  }
  const k = { at, grade, shade, point, hinge, solid, box, ball, pole, round, turn, portrait, ridge, beam, line, random, label, gleam };
  build(k);
  const batches = [];
  const p = center.getCenter(new T.Vector3()),
    radius = center.getSize(new T.Vector3()).length() * 0.5;
  const bounds = new T.Sphere(p, radius + reach);
  for (let i = 0; i < 2; i++)
    for (const [shape, parts] of Object.entries(stacks[i])) {
      // A small vignette may have just one roof and one lamp. They can
      // share a submission with their neighbours while retaining the
      // lighting and range of each original piece.
      if (!i && ctx.shared) {
        // Dense masonry uses a neighbourhood grid to keep buffer uploads
        // local as the car moves. Sparse fittings can share a wider area.
        const sparse = shape === 'roof' || shape === 'pole' || parts.length <= 440;
        const district = sparse ? '' : Math.floor(p.x / 128) + ',' + Math.floor(p.z / 128);
        const key = shape + district;
        const pool = (ctx.shared[key] ??= { shape, parts: [], bounds: new T.Box3() });
        pool.bounds.union(center);
        for (const part of parts) {
          part.lights = lights;
          pool.parts.push(part);
        }
        continue;
      }
      const b = batch(parts, shape, material, !!i, bounds, lights, phone);
      group.add(b.mesh);
      b.mesh.name = name;
      batches.push(b);
    }
  if (!batches.length) return;
  const horizon = Math.max(...batches.map((b) => b.horizon)) + 2;
  // A swinging load on the quay is visible for as long as its crane.
  const motion = Math.max(movingRange(phone), ...batches.filter(b => b.mesh.userData.moves).map(b => b.horizon)) + 1;
  const axis = phone ? new T.Vector3() : null;
  let sleeping = false;
  ctx.blocks.push((frame) => {
    const eye = frame.camera.position;
    const d = Math.max(0, center.distanceToPoint(eye) - reach);
    if (d > horizon) {
      if (!sleeping) for (const b of batches) b.mesh.visible = false;
      sleeping = true;
      return;
    }
    sleeping = false;
    if (d < motion)
      for (const j of bones) {
        j.move(j.object, frame);
        j.object.updateMatrix();
        j.world.multiplyMatrices(j.basis, j.object.matrix);
        if (j.parent) j.world.premultiply(j.parent.world);
      }
    if (axis && frame.camera.quaternion) axis.set(0, 0, 1).applyQuaternion(frame.camera.quaternion);
    for (const b of batches) {
      b.update(eye, d, axis);
      if (frame.sight && b.mesh.visible && !inPicture(b, frame.sight, eye)) b.mesh.visible = false;
    }
  });
}

// The small static batches reach around several bends. Their packed
// prefix still holds only pieces close enough to paint.
export function sharedDetails(ctx) {
  if (!ctx.shared) return;
  const back = new T.Vector3();
  const sets = Object.values(ctx.shared).map(({ shape, parts, bounds }) => {
    const b = batch(parts, shape, ctx.material, false, null, null, true);
    b.bounds = bounds;
    b.mesh.name = 'Street details · ' + shape;
    ctx.group.add(b.mesh);
    return b;
  });
  ctx.blocks.push(({ camera, sight }) => {
    const eye = camera.position;
    if (camera.quaternion) back.set(0, 0, 1).applyQuaternion(camera.quaternion);
    for (const b of sets) {
      b.update(eye, b.bounds.distanceToPoint(eye), back, sight);
      if (sight && b.mesh.visible && !inPicture(b, sight, eye)) b.mesh.visible = false;
    }
  });
}
