// From the air the island is a drawing on the sheet that the whole page is made of. The page shows that drawing while the island loads, and
// then the island itself takes its place. Nobody should see that, so paper and lines are mixed here just as the browser mixes them there:
// see .drawing::before and .island-lines in ../../ui/drawing.css.
import { AWAY } from '../../ui/air.js';
import { SIZED } from '../../glsl.js';

const PEN = .11, THINNEST = .85;                       // how wide a line of weight 1 is: in meters of the island, and in pixels of the page at least
export const LOW = 35;                                 // meters above the ground: a camera below this sees things that stand in the landscape
/** A camera above this sees the sheet and nothing else. In meters above the ground. */
export const HIGH = 90;
/** What lies around the island is not on the sheet: everything that is farther from its middle than this share of the map. */
export const ISLETS = .581;
/** Ice on the water has the color of the water: everything that is not higher than this, in meters above the sea. */
export const AFLOAT = .12;

/**
 * uSheet: 1 on the sheet, 0 in the landscape. uFlat: 1 while the picture has to look exactly like the page, so nothing glows and its edges are not darker.
 * uView: size of the picture in real pixels. uDot: real pixels per pixel of the page. uPen: real pixels per line of weight 1.
 */
export const ON_SHEET = /* glsl */`${SIZED}
uniform vec2 uView; uniform float uSheet, uDot, uPen;
/* 1 for what belongs to the island, 0 for the islets around it. */
float onSheet(vec3 P) { return 1. - smoothstep(${ISLETS} * uIsland - 1., ${ISLETS} * uIsland, length(P.xz)); }
/* Sizes count in shares of the picture's height. On an upright screen the island only fills its width, so there things count so many times more. */
float upright() { return max(uView.y / uView.x, 1.); }`;

/** The same with what fragment shaders need. */
export const SHEET = /* glsl */`${ON_SHEET}
const vec3 CHALK = vec3(207., 227., 255.) / 255.;
vec3 fromScreen(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
/* Darker toward the upper edge, with squares of 22 pixels. land: 1 where the island is. The colors are those of the screen, not of light. */
vec3 sheet(float land) {
  vec2 p = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y), q = mod((p + .5) / uDot, 22.), line = (min(q, 1.) - clamp(q - 1. / uDot, 0., 1.)) * uDot * .07;
  vec3 c = mix(vec3(15., 35., 82.), vec3(20., 48., 111.), min(p.y / uView.y / .6, 1.)) / 255.;
  return mix(mix(mix(c, CHALK, line.x), CHALK, line.y), vec3(42., 98., 200.) / 255., land * .24);
}
/* A line at all whole numbers of x, w pixels wide. */
float thin(float x, float w) { return clamp((w + 1.) * .5 - abs(fract(x - .5) - .5) / max(fwidth(x), 1e-6), 0., min(w, 1.)); }
/* The ground on the sheet: a grid of 10 meters and a line for every 5 meters of height. */
vec3 groundOnSheet(vec3 P) {
  vec3 c = sheet(1.);
  for (int i = 0; i < 3; i++) c = mix(c, CHALK, i < 2 ? thin((i > 0 ? P.x : P.z) / 10., uPen * .5) * .28 : thin(P.y / 5., uPen * .7) * .45);
  return c;
}
`;

export const sheetUniforms = T => ({ uView: { value: new T.Vector2(1440, 900) }, uSheet: { value: 0 }, uFlat: { value: 0 }, uDot: { value: 1 }, uPen: { value: 1 } });

/** Call once per frame. height: of the camera above the ground. px: size on the screen of one meter at one meter distance, in thousandths of the picture's height. flat: see uFlat. */
export function updateSheet({ uView, uSheet, uFlat, uDot, uPen }, height, px, flat) {
  const t = Math.min(Math.max((height - LOW) / (HIGH - LOW), 0), 1);
  uSheet.value = t * t * (3 - 2 * t);
  uFlat.value = uSheet.value * flat;
  uPen.value = Math.max(PEN * px * uView.value.y / 1000 / AWAY, THINNEST * uDot.value);
}
