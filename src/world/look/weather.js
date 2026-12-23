// Snow, autumn leaves and blossom petals in the air. One mesh of small quads that follows the camera; the shader moves them.
import * as T from 'three';

const COUNT = 1400, BOX = [34, 16, 34];                // meters around the camera that are filled

export function makeWeather({ U }, material) {
  const quad = new T.PlaneGeometry(1, 1), flakes = new T.InstancedBufferGeometry(), seed = new Float32Array(COUNT * 4);
  flakes.index = quad.index;
  flakes.setAttribute('position', quad.attributes.position);
  for (let i = 0; i < COUNT * 4; i++) seed[i] = Math.random();
  flakes.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4));
  const drift = new T.Vector3(), paint = material(`
    attribute vec4 seed; uniform vec3 uDrift; varying vec3 vP; varying vec2 vC; varying vec4 vKind; varying float vFade;
    uniform float uSnow, uLeaves, uPetals, uTime;
    void main() {
      float total = max(uSnow + uLeaves + uPetals, 1e-4), pick = seed.w * total, leaf = step(uSnow, pick) * step(pick, uSnow + uLeaves), petal = step(uSnow + uLeaves, pick);
      float there = step(fract(seed.w * 91.7), min(total, 1.)), fall = mix(mix(1.1, .75, leaf), .5, petal) * (.7 + .6 * seed.y);
      vec3 box = vec3(${BOX.map(v => v.toFixed(1)).join(', ')}), p = seed.xyz * box - uDrift - vec3(0., uTime * fall, 0.);
      p.xz += vec2(sin(uTime * .7 + seed.x * 40.), cos(uTime * .6 + seed.z * 50.)) * mix(.35, .8, leaf + petal);
      p = mod(p, box) - box * vec3(.5, .4, .5); vec3 far = abs(p) / (box * .5); vFade = smoothstep(1., .7, max(far.x, far.z)) * there;
      float size = mix(mix(.030, .085, leaf), .050, petal) * (.6 + .8 * seed.x), spin = uTime * (1. + 2. * seed.z) + seed.x * 6.3;
      vec2 c = position.xy * vec2(1., mix(1., .35 + .65 * abs(sin(spin)), leaf + petal)); c = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * c;
      vP = p + cameraPosition; vC = position.xy; vKind = vec4(1. - leaf - petal, leaf, petal, seed.y);
      vec4 v = viewMatrix * vec4(vP, 1.); v.xy += c * size; gl_Position = projectionMatrix * v; if (there < .5) gl_Position = vec4(2., 2., 2., 1.);
    }`, `
    varying vec3 vP; varying vec2 vC; varying vec4 vKind; varying float vFade; void main() {
    float r = length(vC) * 2.; if (r > 1.) discard;
    vec3 leaf = mix(vec3(.72, .20, .04), vec3(.85, .48, .08), vKind.w), a = vec3(.95) * vKind.x + leaf * vKind.y + vec3(.93, .60, .66) * vKind.z;
    vec3 c = a * (skylight(vec3(0., 1., 0.)) + uSunC * .35 + vec3(1., .6, .3) * uLamp * .06);
    put(fogged(c, vP), vFade * mix(1., smoothstep(1., .3, r), vKind.x) * .9); }`, { transparent: true, depthWrite: false, uniforms: { uDrift: { value: drift } } });
  const mesh = new T.Mesh(flakes, paint), before = new T.Vector3();
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  let share = 1;
  return {
    mesh,
    /** How many of the flakes a weaker device draws, 0 to 1. */
    amount(k) { share = k; },
    update(camera) {
      const strength = Math.min(U.uSnow.value + U.uLeaves.value + U.uPetals.value, 1);
      flakes.instanceCount = strength > .01 ? COUNT * share | 0 : 0;
      drift.copy(camera.position);                     // the flakes stay where they are while the camera moves through them
      before.copy(camera.position);
    },
    dispose() { flakes.dispose(); quad.dispose(); paint.dispose(); },
  };
}
