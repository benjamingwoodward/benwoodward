// Stars and northern lights, for the sky of any look. How strong they are comes from light.js.

export const heavens = /* glsl */`
uniform float uStars, uAurora;
/* Small stars on an even grid around the globe, brighter ones rare, all of them gone near the horizon. */
vec3 starlight(vec3 d) {
  if (uStars <= 0. || d.y < .02) return vec3(0.);
  vec3 q = d * 90., cell = floor(q), f = fract(q) - .5; float h = hash(cell.xy + cell.z * 17.3), size = pow(h, 24.);
  vec2 off = vec2(hash(cell.yz + 3.1), hash(cell.zx + 7.7)) - .5; float r = length(f - vec3(off, off.x - off.y) * .5);
  float twinkle = .75 + .25 * sin(uTime * (1. + 3. * hash(cell.xz)) + h * 90.);
  return mix(vec3(.72, .82, 1.), vec3(1., .86, .70), hash(cell.zy)) * size * 2.4 * smoothstep(.16, .0, r) * twinkle * smoothstep(.02, .30, d.y) * uStars;
}
/* Curtains of light: thin winding bands seen from below, green at the lower edge, violet higher up. */
vec3 northernLights(vec3 d) {
  if (uAurora <= 0. || d.y < .03) return vec3(0.);
  vec3 sum = vec3(0.); float jitter = hash(gl_FragCoord.xy) * .9;
  for (int i = 0; i < 14; i++) {
    float t = (float(i) + jitter) / 14., height = .9 + t * 1.5; vec2 p = d.xz / (d.y + .16) * height;
    float slow = uTime * .02; vec2 bend = vec2(noise(p * .55 + slow) - .5, noise(p * .5 + 7. - slow) - .5) * 1.9; float x = p.x * .34 + p.y * .78 + 2.1;
    float band = abs(sin(x * 1.25 + bend.x * 2.2 + bend.y)); float curtain = smoothstep(.11, .0, abs(band - .5)) * (.35 + .65 * noise(vec2(p.x * 2.6 - p.y * 1.2 + slow * 6., p.y * .4)));
    float fade = pow(1. - t, 1.7) * smoothstep(0., .08, t + .03); sum += mix(vec3(.10, .95, .48), vec3(.42, .22, .85), smoothstep(.12, .85, t)) * curtain * fade;
  }
  return sum * .115 * smoothstep(.03, .26, d.y) * smoothstep(1.2, .5, d.y) * (.35 + .65 * smoothstep(.55, -.75, d.z)) * uAurora;
}`;
