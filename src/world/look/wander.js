// Chance and color. A stroke never has exactly the color of the wall: it is a little warmer here and a little cooler there, and neighbors agree.

/** Random numbers that are the same in every visit. */
export const dice = seed => () => {
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
export const rgb = hex => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };

let state = 1;
/** The same dice for the painter, without a function for each face. `cast` starts them again, `roll` gives the next number from 0 to 1. */
export const cast = (a, b) => { state = Math.imul(a + 1, 0x9E3779B1) ^ Math.imul(b + 1, 0x85EBCA77); };
export function roll() {
  state = state + 0x6D2B79F5 | 0;
  let t = Math.imul(state ^ state >>> 15, 1 | state);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}

const SIZE = 32, MASK = SIZE - 1, grain = new Float32Array(SIZE ** 3), random = dice(4711);
for (let i = 0; i < grain.length; i++) grain[i] = random() - .5;

/** Soft bumps in space, -.5 to .5, about one per unit. */
export function patch(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let a = x - i, b = y - j, c = z - k;
  a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); c *= c * (3 - 2 * c);
  const i0 = i & MASK, i1 = i + 1 & MASK, j0 = (j & MASK) * SIZE, j1 = (j + 1 & MASK) * SIZE, k0 = (k & MASK) * SIZE * SIZE, k1 = (k + 1 & MASK) * SIZE * SIZE;
  const p = grain[i0 + j0 + k0], q = grain[i0 + j1 + k0], r = grain[i0 + j0 + k1], s = grain[i0 + j1 + k1];
  const u = p + (grain[i1 + j0 + k0] - p) * a, v = q + (grain[i1 + j1 + k0] - q) * a, w = r + (grain[i1 + j0 + k1] - r) * a, t = s + (grain[i1 + j1 + k1] - s) * a, low = u + (v - u) * b;
  return low + (w + (t - w) * b - low) * c;
}

const byte = v => (v < 0 ? 0 : v > 255 ? 255 : v);
/** Turns the hue of a color (three numbers, 0 to 255) by a small angle, and scales its strength and its lightness. */
export function shift(color, angle, strength, light) {
  const [r, g, b] = color, y = (.299 * r + .587 * g + .114 * b) * light, s = strength * light, i = (.596 * r - .274 * g - .322 * b) * s, q = (.211 * r - .523 * g + .312 * b) * s;
  const c = 1 - angle * angle / 2, u = i * c - q * angle, v = i * angle + q * c;
  color[0] = byte(y + .956 * u + .621 * v);
  color[1] = byte(y - .272 * u - .647 * v);
  color[2] = byte(y - 1.106 * u + 1.703 * v);
}
