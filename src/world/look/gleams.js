// The lamps and lit windows around the car, for everything that mirrors them: wet roads (see wet.js) and the black lacquer of the car (see under.js).
// Of all the lights on the island only a dozen are handed to the shaders, the ones that count from where the camera is.
import * as T from 'three';
import { TOWER } from './air/halos.js';
import { awakeAt } from './pigment.js';
import { powerAt } from './power.js';

const MANY = 12;                                       // lights at the same time
const REACH = 48, AHEAD = 14;                          // meters: so far around a point that lies so far in front of the camera
const CLOSE = 1.4;                                     // windows of one wall that are closer together than this count as one
const WINDOW = { color: [1, .58, .24], power: .55, most: 1.1 };

/** After MIX. gleamsIn(): what a polished surface shows of the lights in direction R. */
export const GLEAMS = /* glsl */`
uniform vec4 uGleams[${MANY}]; uniform vec3 uGleamC[${MANY}];             /* place and strength, the strong ones first. color */
vec3 gleamsIn(vec3 P, vec3 R) {
  vec3 sum = vec3(0.);
  for (int i = 0; i < ${MANY}; i++) {
    vec4 L = uGleams[i]; if (L.w <= 0.) break;
    vec3 d = L.xyz - P; float far = dot(d, d), r = max(dot(R, d) * inversesqrt(far), 0.); if (r < .6) continue;
    sum += uGleamC[i] * L.w * (pow(r, 70.) + .02 * pow(r, 10.)) / (1. + far * .012);
  }
  return sum * uLamp;
}
`;

/**
 * For a wet road. columnsOn(): what lights throw on it at P. A still mirror would show a lamp at one spot between its foot and the eye. A wet road pulls that spot
 * into a column toward the viewer, as painters have always done it. fars, seen: how far the mirror ray of this stroke has been followed in `steps` steps, and how
 * much of it was free up to there, so that no lamp shines through a house.
 */
export const COLUMNS_ON = steps => /* glsl */`${GLEAMS}
vec3 columnsOn(vec3 P, float pool, float fars[${steps}], float seen[${steps}]) {
  vec3 sum = vec3(0.); float H = cameraPosition.y - P.y; if (H < .3) return sum;
  for (int i = 0; i < ${MANY}; i++) {
    vec4 L = uGleams[i]; float h = L.y - P.y; if (L.w <= 0.) break; if (h < .15) continue;
    vec2 way = cameraPosition.xz - L.xz, q = P.xz - L.xz; float far = length(way); way /= far;
    /* 1 at that spot, and more on this side of it. There the column soon ends */
    float along = dot(q, way) * (h + H) / (far * h); if (along < .05) continue;
    float aside = dot(q, vec2(-way.y, way.x)) / (.24 + .024 * far), l = log(along), g = L.w * exp(-aside * aside - l * l * mix(1.6, 3.2, pool) * (l > 0. ? 4. : 1.)); if (g < .01) continue;
    float away = length(q) - 2., free = 1.; for (int k = 0; k < ${steps}; k++) if (fars[k] < away) free = seen[k];
    sum += uGleamC[i] * g * free;
  }
  return sum * uLamp * smoothstep(1.5, 8., distance(P.xz, cameraPosition.xz));             /* right before the camera one bright stroke would look like a line on the road */
}
`;

/** Returns { quality, update }. update() fills uGleams and uGleamC, once per frame. */
export function makeGleams({ stage: { known }, U }) {
  const lights = [], matrix = new T.Matrix4(), at = new T.Vector3(), out = new T.Vector3(), focus = new T.Vector3(), best = Array(MANY + 1).fill(null);
  let most = MANY;
  for (const { alone, lamps, windows } of known) {
    if (alone) continue;
    for (const lamp of lamps) if (lamp.halo > .2 && lamp.halo <= TOWER && !lamp.brief) lights.push({ p: lamp.p, c: lamp.c, w: Math.min(lamp.power, 1.2), source: lamp, faces: null, now: 0 });
    const first = lights.length;
    for (let i = 0; i < (windows?.count ?? 0); i++) {
      if (windows.geometry.attributes.pane.getY(i) < .5) continue;
      windows.getMatrixAt(i, matrix);
      at.setFromMatrixPosition(matrix); out.setFromMatrixColumn(matrix, 2).normalize();
      const near = lights.slice(first).find(({ p, faces }) => p.distanceTo(at) < CLOSE && faces.dot(out) > .9);
      if (near) near.w = Math.min(near.w + WINDOW.power * .4, WINDOW.most);
      else lights.push({ p: at.clone(), c: WINDOW.color, w: WINDOW.power, source: {}, faces: out.clone(), now: 0 });
    }
  }
  Object.assign(U, { uSheen: { value: 1 }, uGleams: { value: Array.from({ length: MANY }, () => new T.Vector4()) }, uGleamC: { value: Array.from({ length: MANY }, () => new T.Vector3()) } });

  return {
    /** A weak phone mirrors only the strongest few, and only in the strokes of the road. */
    quality(level) { most = [4, 8, MANY, MANY][level]; U.uSheen.value = level ? 1 : 0; },
    update(camera) {
      camera.getWorldDirection(focus).setY(0).normalize().multiplyScalar(AHEAD).add(camera.position);
      best.fill(null);
      for (const light of lights) {
        const { p, w, source, faces } = light, far = p.distanceTo(focus);
        if (far > REACH) continue;
        // a window shines only to the side that it faces
        const side = faces ? T.MathUtils.smoothstep(at.subVectors(camera.position, p).normalize().dot(faces), .05, .35) : 1;
        light.now = w * (faces ? awakeAt(U.uWake.value, p) : source.level ?? 1) * (source.own ? 1 : U.uLamp.calm ?? 1) * powerAt(U, p) * side * (1 - far / REACH);
        if (light.now <= (best[most]?.now ?? 0)) continue;
        let i = most;
        for (; i > 0 && (best[i - 1]?.now ?? 0) < light.now; i--) best[i] = best[i - 1];
        best[i] = light;
      }
      // the first one that is left out sets the zero, so a light that comes in or drops out does it without a jump
      const least = best[most]?.now ?? 0;
      for (let i = 0; i < MANY; i++) {
        const light = i < most ? best[i] : null, to = U.uGleams.value[i];
        if (!light) { to.set(0, 0, 0, 0); continue; }
        to.set(light.p.x, light.p.y, light.p.z, light.now * Math.min((light.now - least) * 4, 1));
        U.uGleamC.value[i].fromArray(light.c);
      }
    },
  };
}
