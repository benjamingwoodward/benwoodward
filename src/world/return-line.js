// A stroke of light from the car onto the road and around the next bend.
// Like the chapter rings it belongs to the painting, never its reflection.
import * as T from 'three';
import { PAINT_LAYER } from './look/crowd.js';

const HALF = 1.14, ROWS = 256;                         // half width in metres and capacity of the strip
const AHEAD = 22, STEP = .5, CUT = 4;                 // sample 22 metres ahead, rounding the join over four samples on each side

const VERTEX = /* glsl */`
attribute vec2 mark;
uniform float uTip, uJoin, uLength, uRelease;
uniform vec3 uRoof, uHead;
varying vec2 vMark;
void main() {
  vMark = mark;
  vec4 eye = viewMatrix * vec4(position, 1.);
  /* Lift the first few metres clear of the grasses, letting the light
     settle back onto the ground as it leaves the bonnet. */
  float lead = 1. - smoothstep(uTip, uTip + 13., mark.y);
  lead *= smoothstep(.5, 7., uLength - mark.y);
  lead *= (1. - smoothstep(uJoin - 5., uJoin + .35, mark.y)) * (1. - uRelease);
  vec4 roof = viewMatrix * vec4(uRoof, 1.), head = viewMatrix * vec4(uHead, 1.);
  float rise = (roof.y / max(.5, 1.25 - roof.z) + .032) * -head.z - head.y;
  eye.y += lead * mix(.15, clamp(rise, .27, 1.22), smoothstep(-1., 1.5, roof.z - head.z));
  gl_Position = projectionMatrix * eye;
  // The first arrow must read even behind a foreground brushstroke.
  float front = min(lead, 1. - smoothstep(uTip, uTip + 5., mark.y));
  gl_Position.z -= (.00045 + front * .28) * gl_Position.w;
}`;

const INK = /* glsl */`
uniform float uOpacity, uLength, uJoin, uTip, uMotion, uPhase, uRelease;
varying vec2 vMark;

// A pair of sweeping pen strokes, widest at the shoulder.
float nib(float along, float across, float size, float doubleStroke) {
  float w = across / size;
  float bend = along / size + w * (1.76 - .35 * w);
  float quill = abs(bend) * .54 - .098 + w * .13;
  float echo = abs(bend + .45) * .54 - .047 + w * .11;
  return size * max(min(quill, echo + 1. - doubleStroke), w - .5);
}

void main() {
  float s = vMark.y, x = vMark.x, road = s - uJoin, left = uLength - s;
  float w = abs(x), lead = 1. - smoothstep(uTip, uTip + 6., s);
  float light = mod(s - uPhase + 5.6, 11.2) - 5.6;
  float gleam = exp(-.78 * light * light) * uMotion;

  // Write on from the bonnet. Once the wheels are back on the road,
  // let the gold run on ahead before the last light leaves the bend.
  float tail = mix(uTip - 1.5, uLength - 1., uRelease * uRelease);
  float cap = smoothstep(tail, tail + 1.35, s);
  float unpainted = uRelease > 0. ? 0. : 1. - uOpacity;
  float reach = mix(uLength + 5., uTip + 4., unpainted * unpainted);
  cap *= (1. - smoothstep(reach - 5., reach, s)) * smoothstep(.0, clamp(.38 * uLength, .01, 8.), left);
  gleam = max(gleam, uRelease * exp(-.53 * (s - tail - 2.) * (s - tail - 2.)));

  // An ivory thread with a thin amber edge. The side of the brush
  // leaves broken flecks that drift in and out of the travelling light.
  float grain = sin(7.4 * s + x) * .005 + sin(22.6 * s - x) * .003;
  float brush = abs(x + grain) - (.052 + lead * .009 + .028 * gleam);

  // Arrowheads ahead of the driver and fixed in the lane. Two open
  // arcs frame the turning point without interrupting the centre stroke.
  float before = mod(s - uTip + 2.6, 5.2) - 2.6;
  float after = mod(road - 1.72 + 2.35, 4.7) - 2.35;
  float approach = nib(before, w, 1. + .14 * lead, lead) + .32 * smoothstep(-2.6, -.55, road - before);
  float arrows = min(approach, max(nib(after, w, 1.22, smoothstep(2., 5., road)), .12 - road));
  float y = (road - 1.14) * .87;
  float r = length(vec2(x, y));
  float arc = max(abs(r - .95) - .056 + .054 * y * y, .37 - w);
  float accent = min(arc, arrows);
  float d = min(brush, accent);

  // Use the same sunlight and bloom as the painting. A narrow dark edge
  // keeps the light legible on snow.
  float aa = clamp(.58 * fwidth(d), .008, .078);
  float ink = 1. - smoothstep(-aa, aa, d);
  float rim = 1. - smoothstep(.043 - aa, .043 + aa, d);
  float flare = exp(-max(0., d) * 6.5);
  float tip = 1. - smoothstep(.0, .075, accent);
  vec3 honey = vec3(1.46, .65, .105), pearl = vec3(1.91, 1.56, .91);
  vec3 tint = mix(honey, pearl, min(1., .41 * (1. - smoothstep(.0, .057, w)) + .71 * gleam + .81 * tip));
  float alpha = mix(.77 * rim, 1., ink);
  vec3 halo = vec3(.34, .128, .014) * flare * (.5 + 1.02 * gleam + .39 * tip);
  vec3 color = mix(vec3(.064, .028, .012) * alpha, tint, ink) + halo * (1. - .85 * (rim - ink));

  // Flecks scattered down both edges, like the dry tip of a paintbrush.
  float t = s - .25 * uPhase * uMotion + step(x, 0.) * 1.4;
  float seed = mod(floor(t / .7), 4.);
  float across = .29 + .43 * fract(.381966 * seed) + .065 * sin(4.6 * s - uPhase * 1.682996);
  vec2 offset = vec2(w - across, (mod(t, .7) - .35) * .43);
  float spark = exp(-460. * dot(offset, offset)) * (.21 + .79 * gleam);
  color += vec3(.9, .5, .2) * spark;
  gl_FragColor = vec4(color, alpha) * cap * uOpacity;
}`;

/** The driving path ends at the saved metre. Only the painting continues
 *  beyond it, so the visual cue can never advance the chapter or bookmark. */
export function makeReturnLine({ look, drive: { floor }, car, calm, road }) {
  const buffer = size => new T.BufferAttribute(new Float32Array(ROWS * 3 * size), size).setUsage(T.DynamicDrawUsage);
  const position = buffer(3), mark = buffer(2), geometry = new T.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('mark', mark);
  const indices = [];
  for (let row = 0; row < ROWS - 1; row++) for (let side = 0; side < 2; side++) {
    const k = row * 3 + side;
    indices.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
  }
  geometry.setIndex(indices);

  const uniforms = {
    uOpacity: { value: 0 }, uLength: { value: 0 }, uJoin: { value: 0 }, uRelease: { value: 0 }, uTip: { value: 0 },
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

  // The same road samples stay put through the entire excursion, including
  // when the vehicle turns around under a bridge carrying a later chapter.
  const ahead = [], bend = new T.QuadraticBezierCurve3();
  const corner = Array.from({ length: 2 * CUT }, () => new T.Vector3());
  let anchor = null;
  function trace(path, target) {
    if (anchor !== target) {
      anchor = target;
      ahead.length = 0;
      const distance = Math.min(AHEAD, road.length - target);
      for (let d = STEP; d < distance; d += STEP) ahead.push(road.at(target + d));
      if (distance > 0) ahead.push(road.at(target + distance));
    }
    const extension = path.partial ? 0 : ahead.length;
    const n = Math.min(ROWS, path.length + extension);

    // A side-on approach can run out of turning room just before the
    // road. Round only the paint at that seam, within the width of a lane.
    const end = path.length - 1, cut = Math.min(CUT, end, extension);
    if (cut > 1) {
      bend.v0.copy(path[end - cut]);
      bend.v1.copy(path[end]);
      bend.v2.copy(ahead[cut - 1]);
      for (let i = 1; i < 2 * cut; i++) bend.getPoint(i / (2 * cut), corner[i]);
    }
    function sample(i) {
      if (cut > 1 && Math.abs(i - end) < cut) return corner[i - end + cut];
      return i <= end ? path[i] : ahead[i - path.length];
    }
    // If the way ahead is blocked, keep the first arrow in frame beside
    // or behind the car until the chase camera swings around.
    const next = sample(Math.min(2, end)), head = uniforms.uHead.value;
    const dx = next.x - path[0].x, dz = next.z - path[0].z;
    const forward = -(dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw)) / (Math.hypot(dx, dz) || 1);
    const tip = 3.22 + 1.43 * T.MathUtils.smoothstep(forward, .4, .93);
    uniforms.uTip.value = tip;
    head.copy(sample(n - 1));
    const kind = floor.kind;
    let length = 0, join = Infinity;
    for (let j = 0; j < n; j++) {
      const a = sample(Math.max(0, j - 1)), b = sample(Math.min(n - 1, j + 1)), p = sample(j);
      const dx = b.x - a.x, dz = b.z - a.z, scale = HALF / (Math.hypot(dx, dz) || 1);
      const step = Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z);
      if (length < tip && length + step >= tip) head.lerpVectors(a, p, (tip - length) / step);
      length += step;
      // Keep the ring on the road so a tight turn never distorts its arcs.
      if (j === end + cut && !path.partial) join = length;
      for (let side = -1; side <= 1; side++) {
        const k = j * 3 + side + 1;
        point(k, p, dz * scale * side, -dx * scale * side);
        mark.setXY(k, HALF * side, length);
      }
    }
    floor.kind = kind;
    geometry.setDrawRange(0, (n - 1) * 12);
    position.needsUpdate = mark.needsUpdate = true;
    uniforms.uLength.value = length;
    // On a partial route, place the open arcs beyond the visible strip.
    uniforms.uJoin.value = Number.isFinite(join) ? join : length + 10;
  }

  let previous = null;
  function hide() { previous = null; line.visible = false; uniforms.uPhase.value = 0; }
  return {
    hide,
    update(path, opacity, dt, target) {
      if (!path || path.length < 2 || opacity <= 0) return hide();
      if (path !== previous) { trace(path, target); previous = path; }
      uniforms.uRoof.value.set(car.x, car.y + 1.94 * (car.size || 1), car.z);
      const release = target === null ? 1 - opacity : 0;
      uniforms.uRelease.value = release;
      uniforms.uOpacity.value = release ? 1 - release * release * release : opacity;
      if (!calm) uniforms.uPhase.value = (uniforms.uPhase.value + dt * 5.4) % 11.2;
      line.visible = true;
    },
    dispose() { line.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
