// Small articulated models. A joint rotates around its own hinge in the bind
// pose, then inherits the motion of its parent. All the parts of a model share
// a draw call. The air system owns their material and buffers.
import * as T from 'three';

export const tau = 2 * Math.PI;
export const amber = 0xffb634,
  red = 0xd73b2f,
  navy = 0x1e3354,
  ivory = 0xfff1cf;
// The high byte of a pigment is light emitted by the surface.
export const shine = (color, power = 1) => Math.round(power * 255) * 0x1000000 + color;

const JOINTS = 32;
const vertexShader = /* glsl */ `
  uniform mat4 uFrame[${JOINTS}];
  attribute float aJoint;
  attribute vec4 aPaint;
  varying vec4 vPaint;
  varying vec3 vP, vGrain;
  void main() {
    vPaint = aPaint;
    vGrain = position;
    vP = (uFrame[int(aJoint)] * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  }`;

const paint = /* glsl */ `
  uniform float uCoverage, uFlight;
  varying vec4 vPaint;
  varying vec3 vP, vGrain;
  void main() {
    vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
    vec3 eye = normalize(vP - cameraPosition);
    float cover = uFlight > .5 ? skyArrived(eye, .25) : arrived(vP, .22);
    if (cover <= 0.) discard;

    // One broken stroke and a cooler second stroke crossing it. Both are
    // fixed to the wood, sailcloth, feather or wing that carries them.
    vec2 grain = vec2(vGrain.x + .41 * vGrain.z, vGrain.y + .33 * vGrain.z);
    float wide = noise(grain * vec2(2.3, 7.8));
    float fine = noise(grain.yx * vec2(3.7, 14.1));
    if (min(uCoverage, cover) < .075 + .85 * wide) discard;
    vec3 tint = toLinear(vPaint.rgb) * (1. + .36 * (wide - .5) + .15 * (fine - .5));
    vec3 light = mixed(tint, vP, N, vec3(.945), vec3(0.), sunAt(vP, N), 0.);
    light += tint * vPaint.a * 1.75;
    gl_FragColor = vec4(tone(fogged(light, vP)), 1.);
  }`;

const euler = new T.Euler(),
  delta = new T.Matrix4();
function pose(m, x, y, z, yaw, pitch, roll, size) {
  m.makeRotationFromEuler(euler.set(pitch, yaw, roll, 'YXZ'));
  if (size !== 1) m.scale(scale.setScalar(size));
  return m.setPosition(x, y, z);
}
const scale = new T.Vector3();

export function rig(kit, name, flying = false) {
  const frames = Array.from({ length: JOINTS }, () => new T.Matrix4());
  const root = frames[0];
  let joint = 0,
    count = 1,
    frame = new T.Matrix4();
  const positions = [],
    colors = [],
    joints = [],
    indices = [];
  const point = new T.Vector3();

  // Geometry can be drawn in temporary local frames. Hinge positions are in
  // the model frame, including for pieces drawn in such a temporary frame.
  function local([x, y, z], yaw, pitch, roll, draw, size = 1) {
    const previous = frame;
    frame = frame.clone().multiply(pose(delta, x, y, z, yaw, pitch, roll, size));
    draw();
    frame = previous;
  }
  function hinge([x, y, z], draw) {
    const index = count++,
      before = joint,
      parent = frames[before],
      m = frames[index];
    if (!m) throw new RangeError('Too many moving parts in ' + name);
    joint = index;
    draw();
    joint = before;
    const home = new T.Matrix4().makeTranslation(-x, -y, -z);
    return (yaw = 0, pitch = 0, roll = 0, dx = 0, dy = 0, dz = 0, size = 1) => {
      pose(m, x + dx, y + dy, z + dz, yaw, pitch, roll, size)
        .multiply(home)
        .premultiply(parent);
    };
  }
  function vertex([x, y, z], color) {
    point.set(x, y, z).applyMatrix4(frame);
    positions.push(point.x, point.y, point.z);
    colors.push((color >> 16) & 255, (color >> 8) & 255, color & 255, color >>> 24);
    joints.push(joint);
    return joints.length - 1;
  }
  function polygon(a, b, c, d) {
    indices.push(a, b, c);
    if (d !== undefined) indices.push(a, c, d);
  }
  function face(color, a, b, c, d) {
    polygon(vertex(a, color), vertex(b, color), vertex(c, color), d ? vertex(d, color) : undefined);
  }
  // A hoop belongs to a single joint and local frame. Reuse its corners on
  // both sides, splitting them only where adjacent faces change pigment.
  function hoop(points) {
    const corners = [];
    return (i, color) => {
      const prev = corners[i];
      if (prev && prev.color === color) return prev.index;
      const index = vertex(points[i], color);
      corners[i] = { color, index };
      return index;
    };
  }
  // Loft through hoops of equal cardinality. A top or bottom may be a point.
  function skin(rows, color, close = true) {
    let right = hoop(rows[0]);
    for (let j = 1; j < rows.length; j++) {
      const left = right,
        a = rows[j - 1].length,
        b = rows[j].length;
      right = hoop(rows[j]);
      for (let i = 0, n = Math.max(a, b); i < n - (close ? 0 : 1); i++) {
        const k = (i + 1) % n;
        const c = typeof color === 'function' ? color(j - 1, i) : color;
        if (a === 1) polygon(left(0, c), right(i, c), right(k, c));
        else if (b === 1) polygon(left(i, c), right(0, c), left(k, c));
        else polygon(left(i, c), right(i, c), right(k, c), left(k, c));
      }
    }
  }
  function oval([x, y, z], [w, h, d], color, n = 8, bands = 5) {
    const rows = [[[x, y - h, z]]];
    for (let j = 1; j < bands; j++) {
      const a = Math.PI * (j / bands - 0.5),
        k = Math.cos(a);
      rows.push(
        Array.from({ length: n }, (_, i) => [
          x + w * Math.cos((i * tau) / n) * k,
          y + h * Math.sin(a),
          z + d * Math.sin((i * tau) / n) * k,
        ]),
      );
    }
    rows.push([[x, y + h, z]]);
    skin(rows, color);
  }
  function rod(a, b, start, color, n = 5, end = start) {
    const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = new T.Vector3(Math.abs(axis.y) > 0.9 ? 1 : 0, Math.abs(axis.y) > 0.9 ? 0 : 1, 0).cross(axis).normalize();
    const v = new T.Vector3().crossVectors(axis, u);
    const circle = ([x, y, z], r) =>
      Array.from({ length: n }, (_, i) => {
        const X = r * Math.cos((i * tau) / n),
          Y = r * Math.sin((i * tau) / n);
        return [x + X * u.x + Y * v.x, y + X * u.y + Y * v.y, z + X * u.z + Y * v.z];
      });
    skin([[a], circle(a, start), circle(b, end), [b]], color);
  }
  function wire(points, radius, color, n = 4) {
    for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], radius, color, n);
  }
  function block([x, y, z], [w, h, d], color) {
    const row = (sign) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([u, v]) => vertex([x + (u * w) / 2, y + (sign * h) / 2, z + (v * d) / 2], color));
    const a = row(-1),
      b = row(1);
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4;
      polygon(a[i], b[i], b[k], a[k]);
    }
    polygon(...a);
    polygon(...b);
  }
  function place(x, y, z, yaw = 0, pitch = 0, roll = 0, size = 1) {
    pose(root, x, y, z, yaw, pitch, roll, size);
  }
  function finish(radius, far, move, near = 1.7) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aPaint', new T.Uint8BufferAttribute(colors, 4, true));
    geometry.setAttribute('aJoint', new T.Uint8BufferAttribute(joints, 1));
    geometry.setIndex(indices);
    positions.length = colors.length = joints.length = indices.length = 0;
    geometry.boundingSphere = new T.Sphere(new T.Vector3(), radius);
    const uniforms = Object.assign(Object.create(kit.U), {
      uFrame: { value: frames },
      uCoverage: { value: 1 },
      uFlight: { value: +flying },
    });
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: kit.GLSL.LIT + paint,
      side: T.DoubleSide,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    const center = geometry.boundingSphere.center;
    return {
      mesh,
      update(t, camera, reach, breeze) {
        move(t, breeze);
        center.setFromMatrixPosition(root);
        const distance = center.distanceTo(camera.position);
        const limit = far * reach;
        uniforms.uCoverage.value =
          T.MathUtils.smoothstep(distance, near, 2 * near) * (1 - T.MathUtils.smoothstep(distance, limit * 0.76, limit));
        mesh.visible = uniforms.uCoverage.value > 0.07;
      },
    };
  }
  return { face, skin, oval, block, rod, wire, place, hinge, local, finish };
}
