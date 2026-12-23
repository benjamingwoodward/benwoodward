// Soft random patterns from a small table. noise() in ../glsl.js works out four random numbers for each of its values, and the painted ground
// asks for a dozen of those per pixel. Here the random numbers are looked up, and the graphics card mixes them on its own.
import * as T from 'three';

const SIDE = 256;

const fract = v => v - Math.floor(v);
/** The same as hash() in ../glsl.js. */
function hash(x, y) {
  let a = fract(x * .1031), b = fract(y * .1031), c = a;
  const more = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  a += more; b += more; c += more;
  return fract((a + b) * c);
}

/** For the uniform uNoise. The table holds the numbers of -128 to 127 in both directions, so within that range nothing changes. Then it begins again. */
export function noiseTable() {
  const numbers = new Uint8Array(SIDE * SIDE);
  for (let y = 0; y < SIDE; y++) for (let x = 0; x < SIDE; x++) numbers[y * SIDE + x] = Math.round(hash(x < SIDE / 2 ? x : x - SIDE, y < SIDE / 2 ? y : y - SIDE) * 255);
  const table = new T.DataTexture(numbers, SIDE, SIDE, T.RedFormat);
  table.wrapS = table.wrapT = T.RepeatWrapping;
  table.magFilter = table.minFilter = T.LinearFilter;
  table.needsUpdate = true;
  return table;
}

const SLOW = /float noise\(vec2 p\) \{.*\}\n/;
const QUICK = /* glsl */`uniform sampler2D uNoise;
float noise(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / ${SIDE}., 0.).r; }
`;
/** Shader code with the quick noise() instead of the one it has. */
export const withTable = code => code.replace(SLOW, QUICK);
