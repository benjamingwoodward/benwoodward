// The paper that the island is drawn on: ink blue, washed a little lighter where the light falls and hatched where it does not. On the
// ground there is a fine grid with height lines. All lines keep their width on the screen. From the air it is the flat sheet of the page.
import { COATED } from './arrival.js';
import { AFLOAT, SHEET } from './sheet.js';

/**
 * For fragment shaders, after MIX. uPaper, uLine: from hours.js.
 *   rule(x, w)                       lines at all whole numbers of x, w pixels wide. They leave before they get too close to each other
 *   paper(P, N, heights)             the sheet at P on a surface that faces N. heights: 1 on the ground, 0 on everything that stands on it
 *   paper(P, N, heights, v, slim)    the same for a thing whose own color is dark (v = 0) or light (v = 1). slim: 1 on faces that are too narrow for a shade of their own
 *   chart(P)                         the open sea
 */
export const PAPER = /* glsl */`
uniform vec3 uPaper, uLine;
${COATED}${SHEET}
float rule(float x, float w) { float d = abs(fract(x - .5) - .5), p = fwidth(x); return (1. - smoothstep(w * .5, w * .5 + 1., d / max(p, 1e-5))) * (1. - smoothstep(.07, .20, p)); }
/* Hatching: lines about six pixels apart, near and far. Every other line fades before the rest get too close. x: meters across the lines. */
float hatch(float x, float w) {
  float p = max(fwidth(x), 1e-6), k = log2(p * 6. * max(uView.y / 900., 1.)), size = exp2(floor(k)), y = x / size, n = floor(y + .5), d = abs(y - n) * size / p;
  return (1. - smoothstep(w * .5, w * .5 + 1., d)) * mix(1., 1. - fract(k), mod(n, 2.));
}
vec3 paper(vec3 P, vec3 N, float heights, float v, float slim) {
  vec3 flatly = uSheet > 0. ? fromScreen(heights > 0. ? groundOnSheet(P) : sheet(onSheet(P) * step(${AFLOAT.toFixed(2)}, P.y))) : vec3(0.); if (uSheet >= 1.) return flatly;
  vec3 E = cameraPosition - P, a = abs(N); float far = length(E), facing = dot(N, E) / far, near = exp(-far * .012);
  vec2 q = a.y > .8 ? P.xz : a.x > a.z ? P.zy : P.xy;

  /* the draftsman's light: from where the sun is, but always from above */
  float light = mix(dot(N, normalize(vec3(uSun.x, .85, uSun.z))), .35, slim);
  float wash = mix(.55, 1.14, smoothstep(-.45, .95, light)) * mix(.74, 1.46, v) + (noise(q * .31) - .5) * .12 + (noise(q * 1.9 + 7.) - .5) * .06;
  float ink = (1. - heights) * smoothstep(.16, -.16, light) * hatch(q.x + q.y, .6) * .17 * near;

  /* round things have no edges, so their outline is found here */
  float turn = fwidth(facing); ink = max(ink, (1. - heights) * (1. - slim) * (1. - smoothstep(1., 2.2, facing / max(turn, 1e-4))) * smoothstep(.004, .02, turn) * smoothstep(.16, .07, turn) * smoothstep(.40, .25, facing) * .8);

  if (heights > 0.) {
    float slope = smoothstep(.03, .12, length(N.xz)), fine = max(rule(P.x, .6), rule(P.z, .6)), wide = max(rule(P.x / 5., .9), rule(P.z / 5., .9));
    ink = max(ink, heights * max(max(fine * .11 * near, wide * .16 * (.35 + .65 * near)), slope * max(rule(P.y * 2., .7) * .28 * near, rule(P.y / 2.5, 1.1) * .55)));
  }
  /* Let the silhouettes recede in layers. Keep the ruled contours blue,
     even with the sun behind them. The flat opening sheet has its own ink. */
  float depth = 1. - exp(-max(far - 22., 0.) * .012);
  float edge = (1. - slim) * (1. - smoothstep(.05, .38, abs(facing)));
  vec3 cyan = vec3(.22, .69, 1.) * uLine;
  vec3 cobalt = uPaper * (.74 + .76 * wash) + cyan * (.018 * wash + .06 * edge);
  vec3 distanceInk = mix(uPaper * 1.6 + cyan * .18, uHaze, .19);
  vec3 blue = mix(cobalt, distanceInk, depth) + uLine * ink * (.72 - .38 * depth);
  return mix(blue, flatly, uSheet);
}
vec3 paper(vec3 P, vec3 N, float heights) { return paper(P, N, heights, .30, 0.); }
vec3 chart(vec3 P) {
  float far = distance(P, cameraPosition), ink = max(rule(P.x / 10., .7), rule(P.z / 10., .7)) * .10 * exp(-far * .010);
  return mix(mix(uPaper * (.80 + (noise(P.xz * .09) - .5) * .14) + uLine * ink * .60, uPaper * .64, smoothstep(60., 700., far)), fromScreen(sheet(0.)), uSheet);
}
`;
