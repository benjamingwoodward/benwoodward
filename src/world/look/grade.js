// The last hand on the colors, as on a film: every light of the road pulls its shadows and its lights toward two families of their own, spreads them a little
// further apart, and wakes up what is dull. The numbers stand with the lights in hours.js.
import * as T from 'three';

/** c: a color of the screen, 0 to 1. much: 0 leaves it alone, and that has to be exact, because the page around the picture has the color of its paper. */
export const GRADED = /* glsl */`
uniform vec3 uGrade[3];                                  /* what darks get, what lights get, and then: how much contrast, around which value, and how much more color */
vec3 graded(vec3 c, float much) {
  if (much <= 0.) return c;
  const vec3 EYE = vec3(.299, .587, .114); vec3 d = c - uGrade[2].y, g = c + uGrade[2].x * mix(d, .7 * d, step(0., d)) * c * (1. - c) * 4.;     /* black and white stay where they are */
  float y = dot(c, EYE), dark = 1. - y; g += uGrade[0] * dark * dark + uGrade[1] * y * y * (1.6 - 1.1 * y);
  float rich = clamp(max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b)), 0., 1.);
  return mix(c, max(mix(vec3(dot(g, EYE)), g, 1. + uGrade[2].z * (1. - rich)), 0.), much);
}`;

/**
 * What of a color c (light, not yet a color of the screen) goes into the glow. Lamps and windows are brighter than paint can be, and all of that does.
 * Of a bright sky or a sunlit wall only a little does, as in the air of a hazy evening: it spills over the edges of whatever stands before it, so that not
 * every edge in the picture is as hard as the next one.
 */
export const MISTY = /* glsl */`
uniform float uMist;
vec3 misty(vec3 c, float flatly) { return max(c - .92 - flatly, 0.) + min(c, 1.) * uMist * (1. - flatly) * smoothstep(.30, .95, max(c.r, max(c.g, c.b))); }`;

/** The uniforms that light.js fills. They have to be there before the last steps of the picture are made. */
export const gradeOf = U => { U.uGrade ??= { value: [0, 1, 2].map(() => new T.Vector3()) }; U.uMist ??= { value: 0 }; return { uGrade: U.uGrade, uMist: U.uMist }; };
