// Bedding follows one tilted plane in island coordinates. Reuse it for the
// terrain, the cut faces and the individual stones set into them. On a steep
// face, XZ textures alone would stretch into long vertical bands.
export const STRATA = /* glsl */ `
vec3 mineral(vec3 pigment, vec3 p, vec3 N, float scale) {
  float strength = (1. - smoothstep(.48, .9, abs(N.y))) *
                   (1. - smoothstep(42., 103., distance(p,cameraPosition)));
  if (strength <= .001) return pigment;

  // Measure visibility in world metres before scaling the bedding.
  p *= scale;
  strength *= inversesqrt(scale);
  vec2 plan = vec2(p.x * .86 - p.z * .51, p.z * .86 + p.x * .51);
  float h = p.y + dot(plan, vec2(.139,.178));
  vec2 face = vec2(plan.x + .46 * plan.y, h);
  float seam = noise(face * vec2(.229,.81) + 23.);
  float fleck = noise(vec2(plan.y - .33 * plan.x, h) * vec2(1.36, 4.18));
  float fold = noise(plan * .081 + 41.) * 2.6 + (seam - .5) * .48;
  float bed = (h + fold) * .61 + .06 * (fleck - .5);
  float joint = noise(vec2(dot(plan,vec2(.59,-.43)) + p.y * .077, h * .158));
  bed += .24 * smoothstep(.48,.56,joint);

  // Thin runs of quartz peter out and reappear along the bedding. Above
  // the seam the rock catches light, below it the recessed face is darker.
  float edge = fract(bed);
  float chip = noise(vec2(floor(bed), dot(plan,vec2(.137,.079))));
  float lips = (1.-smoothstep(.01,.10,edge)) * smoothstep(.27,.64,chip);
  float line = smoothstep(.845,.99,edge) * (.46 + .54 * chip);
  float crack = (1.-smoothstep(.002,.032,abs(joint-.516))) * smoothstep(.2,.75,seam);
  float glint = smoothstep(.73,.89,fleck) * smoothstep(.37,.71,seam);
  vec3 stone = pigment * (.71 + .37*chip + .19*fleck);
  stone *= 1. - .38 * line - .29 * crack;
  stone += (vec3(.12,.10,.08) + .28 * pigment) * (lips + .45 * glint);
  return mix(pigment, stone, strength);
}
vec3 mineral(vec3 pigment, vec3 p, vec3 N) {
  return mineral(pigment, p, N, 1.);
}`;
