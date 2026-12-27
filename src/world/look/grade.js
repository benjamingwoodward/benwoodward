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

/** The uniform that light.js fills. It has to be there before the last step of the picture is made. */
export const gradeOf = U => { U.uGrade ??= { value: [0, 1, 2].map(() => new T.Vector3()) }; return { uGrade: U.uGrade }; };
