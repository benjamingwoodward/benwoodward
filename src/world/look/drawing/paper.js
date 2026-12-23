// The sheet that the island is drawn on: ink blue paper, washed a little lighter where the light falls and hatched where it does not.
// On the ground there is a fine grid with height lines, on the sea a chart with depth lines. All lines keep their width on the screen.

import { COATED } from './arrival.js';

/**
 * For fragment shaders, after MIX. uPaper, uLine: from hours.js. uView: size of the picture in real pixels.
 *   rule(x, w)                 lines at all whole numbers of x, w pixels wide. They leave before they get too close to each other
 *   paper(P, N, heights)       the sheet at P on a surface that faces N. heights: 1 on the ground, 0 on everything that stands on it
 *   paper(P, N, heights, v)    the same for a thing whose own color is dark (v = 0) or light (v = 1)
 *   chart(P, depth)            the open sea. depth: meters from the shore
 */
export const PAPER = /* glsl */`
uniform vec3 uPaper, uLine; uniform vec2 uView;
${COATED}
float rule(float x, float w) { float d = abs(fract(x - .5) - .5), p = fwidth(x); return (1. - smoothstep(w * .5, w * .5 + 1., d / max(p, 1e-5))) * (1. - smoothstep(.07, .20, p)); }
/* Hatching: lines about six pixels apart, near and far. Every other line fades before the rest get too close. x: meters across the lines. */
float hatch(float x, float w) {
  float p = max(fwidth(x), 1e-6), k = log2(p * 6.5 * max(uView.y / 900., 1.)), size = exp2(floor(k)), y = x / size, n = floor(y + .5), d = abs(y - n) * size / p;
  return (1. - smoothstep(w * .5, w * .5 + 1., d)) * mix(1., 1. - fract(k), mod(n, 2.));
}
vec3 paper(vec3 P, vec3 N, float heights, float v) {
  vec3 E = cameraPosition - P, a = abs(N); float far = length(E), facing = dot(N, E) / far, near = exp(-far * .012);
  vec2 q = a.y > .8 ? P.xz : a.x > a.z ? P.zy : P.xy;

  /* the draftsman's light: from where the sun is, but always from above */
  float light = dot(N, normalize(vec3(uSun.x, .85, uSun.z)));
  float wash = mix(.62, 1.16, smoothstep(-.45, .95, light)) * mix(.74, 1.34, v) + (noise(q * .31) - .5) * .16 + (noise(q * 1.9 + 7.) - .5) * .07;
  float ink = (1. - heights) * smoothstep(.22, -.12, light) * hatch(q.x + q.y, .7) * .20 * near;

  /* round things have no edges, so their outline is found here */
  float turn = fwidth(facing); ink = max(ink, (1. - heights) * (1. - smoothstep(1., 2.2, facing / max(turn, 1e-4))) * smoothstep(.004, .02, turn) * smoothstep(.40, .25, facing) * .7);

  if (heights > 0.) {
    float slope = smoothstep(.03, .12, length(N.xz)), fine = max(rule(P.x, .6), rule(P.z, .6)), wide = max(rule(P.x / 5., .9), rule(P.z / 5., .9));
    ink = max(ink, heights * max(max(fine * .12 * near, wide * .20 * (.35 + .65 * near)), slope * max(rule(P.y * 2., .7) * .30 * near, rule(P.y / 2.5, 1.2) * .62)));
  }
  return mix(uPaper * wash + uLine * ink * .60, uPaper, 1. - exp(-far * .0022));
}
vec3 paper(vec3 P, vec3 N, float heights) { return paper(P, N, heights, .5); }
vec3 chart(vec3 P, float depth) {
  float far = distance(P, cameraPosition), wash = .84 + (noise(P.xz * .09) - .5) * .16, bend = noise(P.xz * .05) * .35;
  float ink = max(rule(P.x / 10., .7), rule(P.z / 10., .7)) * .10 * exp(-far * .014), line = rule(depth / 4. + bend, .8) * step(.5, depth) * exp(-depth * .012) * .42;
  return mix(uPaper * wash + uLine * max(ink, line) * .60, uPaper * .66, smoothstep(60., 700., far));
}
`;
