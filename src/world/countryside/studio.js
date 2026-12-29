// The island's pigments and paper, with flat brush planes for stone, bark and
// leaves. A complete structure, including its lamps, takes one indexed draw.
import * as T from 'three';
import { RISEN } from '../look/drawing/rise.js';
import { GUSTS } from '../look/air/wind.js';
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

const vertexShader = /* glsl */ `
  ${RISEN}
  attribute vec4 aPaint;
  varying vec4 vPaint;
  varying vec3 vP, vDry;
  #ifdef USE_INSTANCING
    ${GUSTS}
    uniform float uTime;
  #endif
  void main() {
    vPaint = aPaint;
    vec4 p = vec4(position, 1.);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      #ifdef USE_INSTANCING_COLOR
        vPaint.rgb *= instanceColor;
      #endif
      vDry = p.xyz;
      #ifdef LEAVES
      float h = max(p.y - instanceMatrix[3].y, 0.);
      float sway = h * .0075 * (.68 + .38 * sin(uTime * 2.1 + p.x) + gust(p.xz)) * (1. - uCalm);
      p.xz += uLean.xz * sway;
      #endif
      vP = risen(p.xyz, 2.);
    #else
      vDry = p.xyz;
      vP = risen(p.xyz, 1.);
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  }`;

const fragment = /* glsl */ `
  varying vec4 vPaint;
  varying vec3 vP, vDry;
  void main() {
    vec3 N = normalize(cross(dFdx(vP), dFdy(vP)));
    vec3 side = abs(N.y) > .76 ? vec3(.8,0.,.6) : vec3(0.,1.,0.);
    vec3 X = normalize(cross(side,N)), Y = cross(N,X);
    vec2 brush = vec2(dot(vDry, X), dot(vDry, Y));
    #ifdef LEAVES
      // Short slips of leaf colour and the blue of the shade under a crown.
      brush = brush.yx * vec2(1.36, 1.78);
    #endif
    Coat k = coatAt(brush, 1.);
    vec3 C = vP + X * k.off.x + Y * k.off.y;
    float ink = settled(vP) ? 1. : coated(false, C, k.id.y, -k.off / vec2(.4, .1));
    vec3 outColor = vec3(0.);
    if (ink < 1.) outColor = paper(vP, N, 0., lum(vPaint.rgb), 0.);
    if (ink > 0.) {
      float sun = sunAt(C, N);
      vec3 paint = turnHue(toLinear(vPaint.rgb), .24 * (k.id.x - .5), 1.08) * (.79 + .34 * k.id.y);
      vec3 M = normalize(N + X * .26 * (k.id.x - .5) + Y * .26 * (k.id.y - .5));
      vec3 light = mixed(paint, vP, M, vec3(.93 + .06 * M.y), vec3(0.), sun, vPaint.a);
      float relief = embossed(k.slope, studioAt(vP), X, Y, sun);
      outColor = mix(outColor, tone(fogged(light, vP)) * (1. + .42 * relief), ink);
    }
    gl_FragColor = vec4(outColor, 1.);
  }`;

export function paint(kit, growing = false) {
  return new T.ShaderMaterial({
    vertexShader,
    side: T.DoubleSide,
    uniforms: kit.U,
    defines: growing ? { LEAVES: 1 } : {},
    fragmentShader: kit.GLSL.LIT + kit.GLSL.PAPER + COAT + fragment,
  });
}

// Cross-sections are rings. Connecting sections makes a stone voussoir, timber
// strut, bell, or bent sapling without the internal triangles of joined boxes.
export function workshop() {
  const pos = [],
    ink = [],
    index = [];
  function point([x, y, z], c) {
    pos.push(x, y, z);
    ink.push((c >> 16) & 255, (c >> 8) & 255, c & 255, c >>> 24);
  }
  function face(c, a, b, d, e) {
    const k = pos.length / 3;
    point(a, c);
    point(b, c);
    point(d, c);
    index.push(k, k + 1, k + 2);
    if (e) {
      point(e, c);
      index.push(k, k + 2, k + 3);
    }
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
    return g;
  }
  return { point, face, skin, rod, box, profile, finish };
}

export function gallery(kit, scene) {
  const root = new T.Group(),
    stone = paint(kit),
    leaves = paint(kit, true),
    limited = [],
    motions = [];
  root.name = 'Between towns';
  scene.add(root);
  function display(name, b, reach = Infinity, shadow = true) {
    const mesh = new T.Mesh(b.finish(), stone);
    if (!mesh.geometry.index.count) return;
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.userData.shadow = shadow;
    if (!shadow || reach < 114) mesh.layers.set(FINE_LAYER);
    root.add(mesh);
    if (Number.isFinite(reach)) {
      const { center, radius } = mesh.geometry.boundingSphere;
      limited.push({ mesh, center, far: (radius + reach) ** 2 });
    }
    return mesh;
  }
  function motion(item) {
    item.mesh.userData.shadow = false;
    root.add(item.mesh);
    motions.push(item);
  }
  function tick(camera, t, still) {
    for (const { mesh, center, far } of limited) mesh.visible = center.distanceToSquared(camera.position) < far;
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
    leaves.dispose();
    scene.remove(root);
  }
  return { root, stone, leaves, display, motion, tick, dispose };
}
