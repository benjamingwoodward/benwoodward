// The island's pigments and paper, with flat brush planes for stone, bark and
// leaves. A complete structure, including its lamps, takes one indexed draw.
import * as T from 'three';
import { RISEN } from '../look/drawing/rise.js';
import { STRATA } from '../look/strata.js';
import { COAT } from '../look/under.js';
import { FINE_LAYER } from '../place.js';

export const tau = 2 * Math.PI,
  sides = [-1, 1];
export const glow = (color, power = 1) => Math.round(power * 255) * 0x1000000 + color;
export const lerp = (x, y, t) => x + (y - x) * t;
export const mix = (a, b, t) => a.map((v, j) => lerp(v, b[j], t));
export const move = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz];
export const choose = (r, palette) => palette[Math.floor(r() * palette.length)];
export function seeds(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// The CPU gathers nearby plants in batches. Sample the actual eye every
// frame, so the interval between gathers is never visible from the car.
export const REACH = /* glsl */ `
  attribute vec2 aReach;
  float coverage(float stone) {
    vec3 delta = instanceMatrix[3].xyz - cameraPosition;
    float high = instanceMatrix[1].y, wide = length(instanceMatrix[0]);
    float cover = 1. - smoothstep(aReach.x, aReach.y, length(delta));
    // Allow the camera to swing past a tree on the inside of a bend.
    if (stone > .5 || high > .76) {
      float radius = min(5.2, .316 * wide + 1.74);
      float close = 1. - smoothstep(radius - .36, radius + .82, length(delta.xz));
      cover *= 1. - close * smoothstep(-1.35, -.62, delta.y + high);
    }
    return cover;
  }`;

const vertexShader = /* glsl */ `
  ${RISEN}
  #ifdef USE_INSTANCING
    ${REACH}
  #else
    uniform float uCover, uVeins;
  #endif
  flat varying float vCover, vRock;
  attribute vec4 aPaint;
  varying vec4 vPaint;
  varying vec3 vP, vDry;
  void main() {
    vPaint = aPaint;
    vec4 p = modelMatrix * vec4(position, 1.);
    #ifdef USE_INSTANCING
      vRock = 1.;
      vCover = coverage(1.);
      p = instanceMatrix * p;
      #ifdef USE_INSTANCING_COLOR
        vPaint.rgb *= instanceColor;
      #endif
      vDry = p.xyz;
      vP = risen(p.xyz, 2.);
    #else
      vRock = uVeins;
      vCover = uCover;
      vDry = p.xyz;
      vP = risen(p.xyz, 1.);
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  }`;

const fragment = /* glsl */ `
  ${STRATA}
  flat varying float vCover, vRock;
  varying vec4 vPaint;
  varying vec3 vP, vDry;
  void main() {
    vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
    vec3 side = abs(N.y) > .76 ? vec3(.8,0.,.6) : vec3(0.,1.,0.);
    vec3 X = normalize(cross(side,N)), Y = cross(N,X);
    vec2 brush = vec2(dot(vDry, X), dot(vDry, Y));
    Coat k = coatAt(brush, 1.);
    vec3 C = vP + X * k.off.x + Y * k.off.y;
    float ink = settled(vP) ? 1. : coated(false, C, k.id.y, -k.off / vec2(.4, .1));
    vec3 outColor = vec3(0.);
    if (ink < 1.) outColor = paper(vP, N, 0., lum(vPaint.rgb), 0.);
    if (ink > 0.) {
      float sun = sunAt(C, N);
      vec3 paint = turnHue(toLinear(vPaint.rgb), .24 * (k.id.x - .5), 1.08) * (.79 + .34 * k.id.y);
      if (vRock > .5) paint = mineral(paint, vDry, N, vRock);
      vec3 M = normalize(N + X * .26 * (k.id.x - .5) + Y * .26 * (k.id.y - .5));
      vec3 light = mixed(paint, vP, M, vec3(.93 + .06 * M.y), vec3(0.), sun, vPaint.a);
      float relief = embossed(k.slope, studioAt(vP), X, Y, sun);
      outColor = mix(outColor, tone(fogged(light, vP)) * (1. + .42 * relief), ink);
    }
    // Dither between adjacent coverage samples. This also works when
    // multisampling is unavailable and preserves opaque depth ordering.
    float alpha = 1.;
    if (vCover < 1.) {
      float noise = fract(52.982 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
      alpha = clamp(vCover * 1.28 + .28 * (noise - 1.), 0., 1.);
      if (alpha <= 0.) discard;
    }
    gl_FragColor = vec4(outColor, alpha);
  }`;

export function paint(kit) {
  return new T.ShaderMaterial({
    vertexShader,
    side: T.DoubleSide,
    alphaToCoverage: true,
    uniforms: Object.assign(Object.create(kit.U), { uCover: { value: 1 }, uVeins: { value: 0 } }),
    fragmentShader: kit.GLSL.LIT + kit.GLSL.PAPER + COAT + fragment,
  });
}

// Cross-sections are rings. Connecting sections makes a stone voussoir, timber
// strut, bell, or bent sapling without the internal triangles of joined boxes.
export function workshop() {
  const pos = [],
    ink = [],
    index = [];
  // Weld shared corners on each side of a profile. Colour breaks still
  // need two vertices. Lighting normals come from the individual faces.
  let seen = new WeakMap();
  function point(pt, c) {
    const previous = seen.get(pt);
    if (previous?.paint === c) return previous.at;
    const at = pos.length / 3;
    seen.set(pt, { paint: c, at });
    pos.push(pt[0], pt[1], pt[2]);
    ink.push((c >> 16) & 255, (c >> 8) & 255, c & 255, c >>> 24);
    return at;
  }
  function face(c, a, b, d, e) {
    const i = point(a, c),
      j = point(b, c),
      k = point(d, c);
    index.push(i, j, k);
    if (e) index.push(i, k, point(e, c));
  }
  function skin(rows, c, caps = false, close = true) {
    const flat = typeof c !== 'function';
    for (let k = 1; k < rows.length; k++) {
      const a = rows[k - 1],
        b = rows[k],
        n = Math.max(a.length, b.length);
      for (let j = 0; j < n - (close ? 0 : 1); j++) {
        const i = (j + 1) % n;
        const tint = flat ? c : c(k - 1, j);
        if (a.length === 1) face(tint, a[0], b[i], b[j]);
        else if (b.length === 1) face(tint, a[j], a[i], b[0]);
        else face(tint, a[j], a[i], b[i], b[j]);
      }
    }
    if (caps)
      for (const top of [0, rows.length - 1]) {
        const row = rows[top],
          color = flat ? c : c(top, 0);
        for (let j = 1; j < row.length - 1; j++) face(color, row[0], row[j], row[j + 1]);
      }
  }
  function box([x, y, z], [w, h, d], c, yaw = 0) {
    const si = Math.sin(yaw),
      co = Math.cos(yaw);
    const corner = (i, j, k) => [x + (i * w * co + k * d * si) * 0.5, y + j * h * 0.5, z + (k * d * co - i * w * si) * 0.5];
    skin(
      sides.map((j) => [corner(1, j, 1), corner(-1, j, 1), corner(-1, j, -1), corner(1, j, -1)]),
      c,
      true,
    );
  }
  function rod(a, b, r, c, n = 5, end = r, closed = false) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const x = (Math.abs(dir.y) > 0.91 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).cross(dir).normalize();
    const z = new T.Vector3().crossVectors(dir, x);
    const round = (at, radius) =>
      Array.from({ length: n }, (_, i) => {
        const turn = (tau * (i + 0.5)) / n,
          u = radius * Math.cos(turn),
          v = radius * Math.sin(turn);
        return move(at, x.x * u + z.x * v, x.y * u + z.y * v, x.z * u + z.z * v);
      });
    skin([round(a, r), round(b, end)], c, closed);
  }
  function profile([x, y, z], rows, c, n = 7) {
    skin(
      rows.map(([h, w, d = w]) =>
        w === 0
          ? [[x, y + h, z]]
          : Array.from({ length: n }, (_, i) => {
              const t = (tau * i) / n;
              return [x + w * Math.sin(t), y + h, z + d * Math.cos(t)];
            }),
      ),
      c,
      true,
    );
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('aPaint', new T.Uint8BufferAttribute(ink, 4, true));
    g.setIndex(index);
    g.computeBoundingSphere();
    pos.length = ink.length = index.length = 0;
    seen = new WeakMap();
    return g;
  }
  return { point, face, skin, rod, box, profile, finish };
}

// Fixed sculptures fit in a small local box. 16-bit coordinates in that
// box save six bytes per vertex and have finer than millimetre precision
// on a 100 m span. The long illuminated route keeps its world positions.
function localCoordinates(mesh) {
  const g = mesh.geometry;
  if (g.boundingSphere.radius > 104) return;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox,
    source = g.attributes.position;
  const sx = max.x - min.x || 1,
    sy = max.y - min.y || 1,
    sz = max.z - min.z || 1;
  const target = new T.Uint16BufferAttribute(new Uint16Array(source.count * 3), 3, true);
  for (let i = 0; i < source.count; i++)
    target.setXYZ(i, (source.getX(i) - min.x) / sx, (source.getY(i) - min.y) / sy, (source.getZ(i) - min.z) / sz);
  mesh.matrix.makeScale(sx, sy, sz).setPosition(min);
  mesh.matrixWorldNeedsUpdate = true;
  g.setAttribute('position', target);
  g.boundingBox = g.boundingSphere = null;
  g.computeBoundingSphere();
}

export function gallery(kit, scene) {
  const root = new T.Group(),
    stone = paint(kit),
    clip = new T.Frustum(),
    view = new T.Matrix4(),
    limited = [],
    motions = [];
  root.name = 'Between towns';
  scene.add(root);
  function prepare() {
    if (this.userData.cover === undefined) return; // depth-only shadow copy
    const u = stone.uniforms.uCover, veins = stone.uniforms.uVeins;
    if (veins.value !== this.userData.veins) {
      veins.value = this.userData.veins;
      stone.uniformsNeedUpdate = true;
    }
    if (u.value !== this.userData.cover) {
      u.value = this.userData.cover;
      stone.uniformsNeedUpdate = true;
    }
  }
  function display(name, b, reach = Infinity, shadow = true, mineral = false) {
    const mesh = new T.Mesh(b.finish(), stone);
    if (!mesh.geometry.index.count) return;
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.userData.shadow = shadow;
    mesh.userData.cover = 1;
    // A miniature needs finer seams than a full-scale cliff.
    mesh.userData.veins = +mineral;
    mesh.onBeforeRender = prepare;
    if (!shadow || reach < 114) mesh.layers.set(FINE_LAYER);
    root.add(mesh);
    if (Number.isFinite(reach)) {
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox.clone();
      const near = kit.stage.phone ? reach * (reach < 114 ? 0.54 : 0.78) : reach;
      limited.push({ mesh, box, near, far: near + Math.min(52, .42 * near + 6) });
    }
    localCoordinates(mesh);
    return mesh;
  }
  function motion(item) {
    item.mesh.userData.shadow = false;
    root.add(item.mesh);
    motions.push(item);
  }
  function tick(camera, t, still) {
    clip.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const { mesh, box, near, far } of limited) {
      const d = box.distanceToPoint(camera.position);
      mesh.visible = d < far && clip.intersectsBox(box);
      if (mesh.visible) mesh.userData.cover = 1 - T.MathUtils.smoothstep(d, near, far);
    }
    for (const item of motions) item.update(t, camera, 1, still ? 0 : kit.U.uLean.value.length());
  }
  function dispose() {
    root.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.dispose?.();
      }
    });
    for (const item of motions) item.mesh.material.dispose();
    stone.dispose();
    scene.remove(root);
  }
  return { root, stone, display, motion, tick, dispose };
}
