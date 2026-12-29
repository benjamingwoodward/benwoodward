// Breaks in the canopy. The light is planted at the verge and follows the
// sun through the branches, so the driver can pass through a shaft of light
// and look back along it. A low wash of spindrift takes its place in snow.
import { Vector3 } from 'three';
import { BRUSH } from '../look/materials.js';
import { makeNear } from '../look/air/near.js';

// Metres along and across the road. Keep the pools unevenly spaced and
// away from the close-up stages. A pair on the same bank makes a glade.
const banks = [
  [334, 4.8], [350, -3.5], [362, -5.1], [400, 7.4],
  [593, -4.8], [622, -6.8], [640, 4.5], [666, 3.3],
  [860, 5.7], [895, -3.8], [908, -5.6], [938, 3.9],
  [963, 5.2], [1004, -5.1], [1029, 5.5], [1042, -4.7],
  [1077, -3.9], [1334, 5.1], [1341, 7], [1384, -4.2], [1413, 4.4],
  [1564, 5.9], [1592, -4.4], [1631, -5], [1640, -3.9], [1697, 3.8], [1742, -5],
  [1978, -4.1], [1994, 5.2], [2023, 3.6], [2048, -5.4], [2142, -5.4],
  [2177, 5.2], [2218, 4.1], [2226, 6.8], [2435, -6], [2460, 4.1],
  [2507, -3.5], [2522, 4.5], [2547, 5.3], [2607, 4.2],
  [2935, -5.3], [3090, -4.7], [3126, 4.4], [3144, -4.3],
  [3566, -6.1], [3690, -4.4], [3712, 4.2], [3730, 5.2], [3811, 3.9],
];

const vertex = /* glsl */ `
  attribute vec4 aBank;
  attribute float aSeen;
  uniform float uGladeTime;
  void main() {
    gl_Position = vec4(2., 2., 2., 1.);
    vec3 root = aBank.xyz, eye = cameraPosition - root;
    float d = length(eye);
    float light = aSeen * arrived(root, .48) * smoothstep(3., 11., d)
                * (1. - smoothstep(10., 26., eye.y));
    if (light < .02) return;

    float n = float(gl_InstanceID % 24);
    vec4 r = hash4(vec2(n, aBank.w));
    float t = uGladeTime, phase = r.z * 6.28;
    bool frost = aBank.w > 950. && aBank.w < 1430.;
    vec3 ray = normalize(uSun + vec3(0., .14, 0.));
    vec3 crosswind = normalize(vec3(-ray.z, 0., ray.x) + .00001);
    float haze = frost ? 1. : .68;
    vec3 sun = uSunC / max(.5, max(max(uSunC.r, uSunC.g), uSunC.b));
    vC = mix(sun, vec3(.72, .88, 1.), frost ? .8 : .14);
    vC2 = mix(vC, uLow, .55);
    if (n < 3.) {
      // Streaks of low mist move independently along the ground.
      vec3 p = root + crosswind * (3.1 * sin(t * .20 + phase));
      p.y += .36 + r.y * .98 + .14 * sin(.44 * t + phase);
      widest = 173.;
      dab(p, uRight, 6.4 + 6.8 * r.x, .82 + r.w * 2.6, ${BRUSH.soft}., 1., 0.);
      look(light * haze * (.084 + .029 * r.z), .36, .98, 0.);
    } else if (n < 8.) {
      // Long soft strokes and one split bristle at the edge of the beam.
      float h = 5. + r.y * 2.8;
      vec3 p = root + ray * h + crosswind * ((r.x - .5) * 2.95 + .073 * sin(t + phase));
      float angle = 1. - abs(dot(ray, eye / d));
      float pulse = .88 + .12 * sin(t * .71 + phase);
      float strength = light * smoothstep(.06, .49, angle) * pulse * (1. - .36 * uDark);
      widest = 182.;
      dab(p, ray, h * 2.06, n == 3. ? .37 : 1.3 + r.z * 2.6, ${BRUSH.long}. + floor(4. * r.w), 1., 0.);
      look(strength * (n == 3. ? .048 : .073), .16, .93, 0.);
    } else {
      // Drifting seed in summer, a few ice crystals under the branches in winter.
      float phaseY = fract(r.w + t * (frost ? -.095 : .041));
      vec3 p = root + vec3(5. * r.x - 2.5, .48 + 3.7 * phaseY, 6. * r.y - 3.);
      p += .51 * vec3(sin(.70 * t + phase), .4 * sin(.50 * t + r.y * 9.), cos(.60 * t + phase)) * (1. - uCalm);
      float show = smoothstep(0., .18, phaseY) * (1. - smoothstep(.72, 1., phaseY));
      float size = .048 + .073 * r.z;
      dab(p, uRight, size, size, ${BRUSH.soft}., 1., .01);
      look(light * show * (.52 + .26 * sin(t * 1.1 + phase)), .13, .83, 0.);
    }
  }
`;

export function clearings(ctx, kit) {
  const light = makeNear(kit, {
    name: 'Light through the trees', vertex, order: 10, numbers: ['aBank'],
    strokes: 24, most: 8, reach: [31, 36, 46, 54],
  });
  // Use the gallery clock for the glade too. In a film it can pause,
  // speed up and go backwards independently of the sky clock.
  const uGladeTime = { value: 0 };
  light.mesh.material.uniforms = Object.assign(Object.create(kit.U), { uGladeTime });
  light.mesh.material.forceSinglePass = true;
  for (const [s, offset] of banks) {
    const { x, y, z } = ctx.land(s, offset);
    light.add(new Vector3(x, y, z), [[0, 0, 0, s]]);
  }
  return {
    mesh: light.mesh,
    update(t, camera) {
      uGladeTime.value = t;
      light.quality(kit.quality);
      light.update(camera);
    },
  };
}
