// Small pieces of the island's leaf painting. One instanced specimen is a
// handful of strokes in 3-space. Only the width turns to meet the eye. The
// roots, branch tips, lighting normals, wind and parallax live in the world.
import * as T from 'three';
import { ATLAS, DAB } from '../look/brushes.js';
import { MARK } from '../look/trees/brushes.js';
import { RISEN } from '../look/drawing/rise.js';
import { GUSTS } from '../look/air/wind.js';
import { REACH, seeds } from './studio.js';

const strokes = /* glsl */ `
  ${RISEN}
  ${GUSTS}
  ${ATLAS}
  ${REACH}
  uniform vec3 uPaper, uLine;
  attribute vec3 aTip;
  attribute vec4 aLeaf, aPigment;
  varying vec2 vUv;
  void main(){
    mat3 basis = mat3(instanceMatrix);
    vec3 P = (instanceMatrix * vec4(position,1.)).xyz;
    vec3 V = normalize(cameraPosition - P), stem = basis * aTip;
    float len = length(stem), wid = length(basis[0])*aLeaf.x;
    vec3 D = stem / len, S = normalize(cross(V, D) + vec3(.00001));
    vec3 N = normalize(basis * normal);
    // Let individual brush tips taper into the underlying silhouette.
    // Keep their roots and tips in place, even on a bend or a camera dolly.
    float open = coverage(0.);
    vec3 p = P + uv.x * stem + uv.y * wid * open * S;
    float h = max(0.,p.y - instanceMatrix[3].y);
    float wave = .38 + gust(P.xz) + sin(uTime * 2.1 + P.x * 1.7 + P.z) * .35;
    p.xz += uLean.xz * aLeaf.w * min(h * .14, .036 + h * .011) * wave * (1. - uCalm);
    gl_Position = projectionMatrix * viewMatrix * vec4(risen(p,2.), 1.);
    vUv = brush(uv, aLeaf.y, 1.);
    if (uv.x * uv.y > 0.) {
      vec4 rand = fract(position.zyxy * vec4(2.4, 3.3, 1.4, 5.3) + instanceMatrix[3].zxzx * .19);
      vec3 paint = aPigment.rgb * mix(vec3(1.), instanceColor, aPigment.a);
      vec3 openness = vec3(aLeaf.z)*(vec3(.92,.95,1.)+.1*max(N.y,0.));
      Stroke stroke = Stroke(P, N, D, S, len, wid, 0., aLeaf.y, 0., .06, 0., aLeaf.w, paint, openness, vec3(0.), rand);
      // Draw a whole tree on the same sheet as its roots. Sampling a
      // branch instead can put its leaves on a different bend of the road.
      vec3 root = instanceMatrix[3].xyz;
      float wash = textureLod(uArrival, root.xz / (2. * MAP) + .5, 0.).r;
      float wet = smoothstep(0., .29, wash - .13 - .18 * rand.w - .015 * clamp(P.y - root.y, 0., 12.));
      if (wet > 0.) shade(stroke, 0.);
      else { vC = vC2 = vShine = vec3(0.); vRelief = vec4(0.); }
      if (wet < 1.) {
        float light = max(dot(N, normalize(vec3(uSun.x, .9, uSun.z))), 0.);
        float depth = smoothstep(22., 132., distance(P, cameraPosition));
        vec3 pencil = uPaper * (1.03 + .42 * light + .22 * depth)
                      + vec3(.22, .69, 1.) * uLine * (.014 + .061 * light * rand.y + .079 * depth);
        vC = mix(pencil, vC, wet);
        vC2 = mix(pencil * 1.19, vC2, wet);
        vShine *= wet;
        vRelief *= wet;
      }
      vDry = .225 + rand.w * .18;
    }
  }
`;

export function foliage(kit) {
  const atlas = { value: null };
  kit.leaves.then((map) => (atlas.value = map.texture));
  return new T.ShaderMaterial({
    vertexShader: kit.GLSL.LIT + kit.GLSL.SHADE + strokes,
    fragmentShader: DAB,
    side: T.DoubleSide,
    alphaToCoverage: true,
    uniforms: Object.assign(Object.create(kit.U), { uAtlas: atlas }),
  });
}

export function sprays(keep) {
  const random = seeds(2712);
  let rank = 0;
  const position = [],
    normal = [],
    tip = [],
    leaf = [],
    pigment = [],
    corner = [],
    index = [];
  function mark(kind, a, b, width, color, sky, wind = 1, blend = 1, N = [b[0], 0.24, b[2]]) {
    const n = position.length / 3,
      [offset, span] = MARK[kind];
    const brush = offset + Math.floor(random() * span);
    // Sample every mark, even those kept by a different distance tier.
    // All tiers together reproduce the original painting exactly.
    if (keep && !keep(kind, a, b, width, rank++)) return;
    for (let k = 0; k < 4; k++) {
      position.push((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
      normal.push(...N);
      tip.push(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      leaf.push(width, brush, sky, wind);
      pigment.push((color >> 16) & 255, (color >> 8) & 255, color & 255, Math.round(blend * 255));
      corner.push(k === 1 || k === 2 ? 0.5 : -0.5, k > 1 ? 0.5 : -0.5);
    }
    // WebGL may use either first or last provoking vertex. Both are lit.
    index.push(n, n + 1, n + 2, n, n + 3, n + 2);
  }
  function finish() {
    const g = new T.BufferGeometry();
    for (const [name, data, width] of [
      ['position', position, 3],
      ['normal', normal, 3],
      ['aTip', tip, 3],
      ['aLeaf', leaf, 4],
      ['uv', corner, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, width));
    g.setAttribute('aPigment', new T.Uint8BufferAttribute(pigment, 4, true));
    g.setIndex(index);
    g.computeBoundingSphere();
    return g;
  }
  return { mark, finish };
}
