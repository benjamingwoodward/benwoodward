// Lights in the water: under every lamp and every lit window near the shore stand a few golden dabs in a column, the way painters have always done it.
// They are for pictures without a mirror (see reflection.js): on small devices, and from high above the island.
import * as T from 'three';

const MANY = 44;                                       // lights at most, the strongest ones
const CLOSE = 1.3;                                     // meters. Lights closer to each other than this share a column
const SHORE = [2.5, 5, 7.5], HIGH = 9;                 // meters. So far from the water, and so high above it, a light still shows
const REACH = 11;                                      // meters from the light. There its column has faded away

/** For the shaders of the water. */
export const GLINTS = /* glsl */`
uniform vec4 uGlints[${MANY}];                          /* x, height and z of a light, and how strong it is */
/* How golden the water is at P, 0 to 1. In a still mirror the light would be seen at one spot between its foot and the eye. Waves pull that spot into a column. */
float golden(vec3 P) {
  float most = 0., H = max(cameraPosition.y, .5);
  for (int i = 0; i < ${MANY}; i++) {
    vec4 L = uGlints[i]; vec2 way = cameraPosition.xz - L.xz, q = P.xz - L.xz; float far = length(way); way /= far;
    float spot = far * L.y / (L.y + H), along = dot(q, way) / spot, aside = dot(q, vec2(-way.y, way.x)) / min(.22 + .012 * far, .8);
    if (along > .08) { float l = log(along); most = max(most, L.w * exp(-aside * aside - l * l * 1.6) * smoothstep(${REACH.toFixed(1)}, 3., length(q))); }
  }
  return min(most * uLamp, 1.);
}
`;

/** Finds the lights and adds uGlints to the uniforms. */
export function makeGlints({ stage: { known, ground }, U }) {
  const lights = [], matrix = new T.Matrix4(), middle = new T.Vector3();
  const byWater = ({ x, y, z }) => y < HIGH && Math.max(Math.abs(x), Math.abs(z)) < 70
    && SHORE.some(r => [0, 1, 2, 3, 4, 5, 6, 7].some(k => ground.height(x + Math.cos(k * Math.PI / 4) * r, z + Math.sin(k * Math.PI / 4) * r) < -.1));
  const take = (p, strength) => {
    if (!byWater(p)) return;
    const near = lights.find(({ x, z }) => Math.hypot(x - p.x, z - p.z) < CLOSE);
    if (near) near.w = Math.min(near.w + strength * .5, 1); else lights.push(new T.Vector4(p.x, Math.max(p.y, .4), p.z, strength));
  };
  for (const { alone, lamps, windows } of known) {
    if (alone) continue;
    for (const { p, power } of lamps) take(p, Math.min(power * .4, .8));
    for (let i = 0; i < (windows?.count ?? 0); i++) {
      windows.getMatrixAt(i, matrix);
      if (windows.geometry.attributes.pane.getY(i) > .5) take(middle.setFromMatrixPosition(matrix), .6);
    }
  }
  lights.sort((a, b) => b.w - a.w);
  U.uGlints = { value: Array.from({ length: MANY }, (_, i) => lights[i] ?? new T.Vector4(0, 1, 0, 0)) };
  return Math.min(lights.length, MANY);
}
