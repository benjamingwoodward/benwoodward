// Mixing colors as the eye sees them: halfway between two colors lies one that looks halfway (Björn Ottosson's OKLab).

const open = v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), close = v => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);

/** From '#rrggbb' to [light, green to red, blue to yellow]. */
export function toLab(hex) {
  const n = parseInt(hex.slice(1), 16), [r, g, b] = [n >> 16, n >> 8 & 255, n & 255].map(v => open(v / 255));
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b),
    m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b),
    s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s];
}

/** Back to three numbers from 0 to 255. */
export function toRGB([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s]
    .map(v => Math.round(Math.min(Math.max(close(Math.max(v, 0)), 0), 1) * 255));
}

/** t: 0 is all a, 1 is all b. */
export const mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Lighter or darker (light: 1 leaves it as it is), and turned around the color wheel (turn, in radians). */
export function shade([L, a, b], light, turn) {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [L * light, a * c - b * s, a * s + b * c];
}
