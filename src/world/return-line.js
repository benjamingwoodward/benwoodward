// A gold line drawn back to the very place the driver left the story.
// Like the chapter rings it belongs to the painting, never its reflection.
import * as T from 'three';
import { PAINT_LAYER } from './look/crowd.js';

const HALF = .72;                                      // room for the feathered edges, in metres
const ROWS = 256, STAMP = 5;                           // centreline samples and the small grid supporting the final ring

const VERTEX = /* glsl */`
attribute vec3 mark;
uniform float uTip, uLength;
uniform vec3 uRoof, uHead;
varying vec3 vMark;
void main() {
  vMark = mark;
  vec4 eye = viewMatrix * vec4(position, 1.);
  /* Lift the first few metres clear of the grasses, letting the light
     settle back onto the ground as it leaves the bonnet. */
  float lead = (1. - mark.z) * (1. - smoothstep(uTip, uTip + 13., mark.y));
  lead *= smoothstep(.5, 7., uLength - mark.y);
  vec4 roof = viewMatrix * vec4(uRoof, 1.), head = viewMatrix * vec4(uHead, 1.);
  float rise = (roof.y / max(.5, 1.25 - roof.z) + .032) * -head.z - head.y;
  eye.y += lead * mix(.15, clamp(rise, .27, 1.22), smoothstep(-1., 1.5, roof.z - head.z));
  gl_Position = projectionMatrix * eye;
  // The first arrow must read even behind a foreground brushstroke.
  float front = (1. - mark.z) * (1. - smoothstep(uTip, uTip + 5., mark.y));
  gl_Position.z -= (.00045 + front * .28) * gl_Position.w;
}`;

const INK = /* glsl */`
uniform float uOpacity, uLength, uEnd, uTip, uMotion, uPhase;
varying vec3 vMark;
void main() {
  float d, light, cap = 1.;
  if (vMark.z > .5) {
    /* A survey mark, smaller than the rings that start a chapter. */
    float r = length(vMark.xy), axis = min(abs(vMark.x), abs(vMark.y));
    float notch = max(axis - .031, abs(r - .91) - .14);
    d = min(min(abs(r - .79) - .045, r - .15), notch);
    light = .65 + .25 * uMotion * cos(uPhase * .713998);
  } else {
    float x = vMark.x, s = vMark.y, w = abs(x), left = uLength - s;
    /* A wet centre and dry, slightly uneven edges. Small painted barbs
       point in the direction of travel even when motion is reduced. */
    float edge = .006 * sin(s * 9.8) + .004 * cos(s * 21.7 + x);
    float lead = 1. - smoothstep(uTip + .5, uTip + 5., s);
    float brush = abs(x + edge) - (.068 + lead * .017);
    float barb = mod(s - uTip + 2.2, 4.4) - 2.2;
    float arrow = max(abs(barb + w * 1.58) * .54 - .07 - lead * .024 + w * .075, w - .34 - lead * .17);
    d = min(brush, arrow);
    float pulse = mod(s - uPhase + 4.4, 8.8) - 4.4;
    light = max(1. - smoothstep(.0, .08, arrow), exp(-.91 * pulse * pulse) * uMotion);
    cap = smoothstep(uTip - 1.55, uTip - .65, s);
    cap *= mix(smoothstep(.0, clamp(uLength * .33, .01, 6.), left), smoothstep(.74, .94, left), uEnd);
  }
  float aa = clamp(.56 * fwidth(d), .009, .087);
  float core = 1. - smoothstep(-aa, aa, d);
  float outline = 1. - smoothstep(.061 - aa, .061 + aa, d);
  float warm = exp(-max(0., d) * 8.);
  /* A fine dark underpainting keeps the pale ink legible on winter snow.
     Premultiplied light passes through the same bloom as the lamps. */
  vec3 gold = mix(vec3(1.34, .60, .11), vec3(1.78, 1.32, .61), light);
  vec3 shade = vec3(.047, .026, .02);
  float alpha = mix(.8 * outline, 1., core);
  vec3 halo = vec3(.26, .11, .012) * warm * (.48 + light);
  vec3 color = mix(shade * alpha, gold, core) + halo * (1. - .91 * (outline - core));
  gl_FragColor = vec4(color, alpha) * (cap * uOpacity);
}`;

/** Path is an array of ground points from car centre to the rejoining point.
 *  A path marked partial has a softened end instead of a destination ring. */
export function makeReturnLine({ look, drive: { floor }, car, calm }) {
  const vertices = ROWS * 3 + STAMP * STAMP;
  const attribute = () => new T.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(T.DynamicDrawUsage);
  const position = attribute(), mark = attribute(), geometry = new T.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('mark', mark);

  // One strip with a central seam follows the floor on both sides of a
  // banked bend. Put the stamp first so either shape can be omitted.
  const indices = [];
  function grid(start, columns, rows) {
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < columns - 1; i++) {
      const k = start + j * columns + i;
      indices.push(k, k + 1, k + columns, k + 1, k + columns + 1, k + columns);
    }
  }
  grid(ROWS * 3, STAMP, STAMP);
  const stampCount = indices.length;
  grid(0, 3, ROWS);
  geometry.setIndex(indices);

  const uniforms = {
    uOpacity: { value: 0 }, uLength: { value: 0 }, uEnd: { value: 0 }, uTip: { value: 0 },
    uRoof: { value: new T.Vector3() }, uHead: { value: new T.Vector3() },
    uMotion: { value: calm ? 0 : 1 }, uPhase: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: INK, side: T.DoubleSide, forceSinglePass: true,
    transparent: true, premultipliedAlpha: true, depthWrite: false,
  });
  const line = new T.Mesh(geometry, material);
  Object.assign(line, { name: 'Return to the story', visible: false, frustumCulled: false, renderOrder: 4 });
  line.layers.set(PAINT_LAYER);
  look.scene.add(line);

  function point(i, p, dx, dz) {
    const x = p.x + dx, z = p.z + dz;
    const h = dx || dz ? floor.height(x, z, p.y) : p.y;
    position.setXYZ(i, x, Math.min(p.y + .5, Math.max(p.y - .5, h)) + .13, z);
  }

  function trace(path) {
    const n = Math.min(ROWS, path.length), end = !path.partial && n === path.length;
    // If the way ahead is blocked, keep the first arrow in frame beside
    // or behind the car until the chase camera swings around.
    const next = path[Math.min(2, n - 1)], head = uniforms.uHead.value;
    const dx = next.x - path[0].x, dz = next.z - path[0].z;
    const forward = -(dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw)) / (Math.hypot(dx, dz) || 1);
    const tip = 3.22 + 1.43 * T.MathUtils.smoothstep(forward, .4, .93);
    uniforms.uTip.value = tip;
    head.copy(path[n - 1]);
    const kind = floor.kind;
    let length = 0;
    for (let j = 0; j < n; j++) {
      const a = path[Math.max(0, j - 1)], b = path[Math.min(n - 1, j + 1)], p = path[j];
      const dx = b.x - a.x, dz = b.z - a.z, scale = HALF / (Math.hypot(dx, dz) || 1);
      const step = Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z);
      if (length < tip && length + step >= tip) head.lerpVectors(a, p, (tip - length) / step);
      length += step;
      for (let side = -1; side <= 1; side++) {
        const k = j * 3 + side + 1;
        point(k, p, dz * scale * side, -dx * scale * side);
        mark.setXYZ(k, HALF * side, length, 0);
      }
    }
    if (end) {
      for (let j = 0; j < STAMP; j++) for (let i = 0; i < STAMP; i++) {
        const k = ROWS * 3 + j * STAMP + i;
        const x = (i / (STAMP - 1) - .5) * 2.6, z = (j / (STAMP - 1) - .5) * 2.6;
        point(k, path[n - 1], x, z);
        mark.setXYZ(k, x, z, 1);
      }
    }
    floor.kind = kind;
    geometry.setDrawRange(end ? 0 : stampCount, (n - 1) * 12 + (end ? stampCount : 0));
    position.needsUpdate = mark.needsUpdate = true;
    uniforms.uLength.value = length;
    uniforms.uEnd.value = +end;
  }

  let previous = null;
  function hide() { previous = null; line.visible = false; uniforms.uPhase.value = 0; }
  return {
    hide,
    update(path, opacity, dt) {
      if (!path || path.length < 2 || opacity <= 0) return hide();
      if (path !== previous) { trace(path); previous = path; }
      uniforms.uRoof.value.set(car.x, car.y + 1.94 * (car.size || 1), car.z);
      uniforms.uOpacity.value = opacity;
      if (!calm) uniforms.uPhase.value = (uniforms.uPhase.value + dt * 4.15) % 8.8;
      line.visible = true;
    },
    dispose() { line.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
