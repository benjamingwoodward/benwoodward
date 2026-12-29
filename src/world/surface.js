// What is under a wheel: asphalt, cobbles, snow, grass...
//
// The two ground pictures say how much of each material a spot has. For driving one name per spot is enough, so they are
// boiled down once into a small map. That part needs no browser, only pixels.
import { makePause } from './breathe.js';

const cellsOf = ({ size }) => Math.round(size * 2.4);   // about as fine as a wheel
const NAMES = ['grass', 'rock', 'dirt', 'asphalt', 'cobble', 'snow', 'sand', 'deepsnow'];
const SNOW = NAMES.indexOf('snow'), DEEP_SNOW = NAMES.indexOf('deepsnow');

/**
 * Resolves to surface(x, z) -> name.
 * a: a picture with rock, dirt and asphalt in red, green and blue. b: cobble, snow and sand. What is missing to 1 is grass.
 * Both as { data, width, height, channels }, north up, covering info.size meters.
 */
export async function makeSurface(a, b, info, road) {
  const CELLS = cellsOf(info), map = new Uint8Array(CELLS * CELLS), { size } = info, pause = makePause();
  const cell = v => Math.min(Math.max(Math.floor((v / size + .5) * CELLS), 0), CELLS - 1);
  const pick = (count, i) => Math.floor((i + .5) / CELLS * count);      // the pixel in the middle of cell i

  for (let row = 0; row < CELLS; row++) {
    if (row % 32 === 0) await pause();
    const leftA = pick(a.height, row) * a.width, leftB = pick(b.height, row) * b.width;
    for (let column = 0; column < CELLS; column++) {
      const i = (leftA + pick(a.width, column)) * a.channels, j = (leftB + pick(b.width, column)) * b.channels;
      let grass = 255, most = 0, best = 0;
      for (let k = 0; k < 6; k++) {
        const weight = k < 3 ? a.data[i + k] : b.data[j + k - 3];
        grass -= weight;
        if (weight > most) { most = weight; best = k + 1; }
      }
      if (grass > most) best = 0;
      map[row * CELLS + column] = best === SNOW ? DEEP_SNOW : best;
    }
  }

  // Snow is only packed hard where people drive.
  for (const line of [road, ...Object.values(road.lanes)]) for (const [x, z, , half] of line.points) {
    const reach = half + .3;
    for (let row = cell(z - reach); row <= cell(z + reach); row++) for (let column = cell(x - reach); column <= cell(x + reach); column++) {
      if (map[row * CELLS + column] === DEEP_SNOW) map[row * CELLS + column] = SNOW;
    }
  }

  return (x, z) => NAMES[map[cell(z) * CELLS + cell(x)]];
}

/** Read the stage's two opaque mix pictures with one scratch canvas. The stage still needs both originals. */
export async function loadSurface({ mixA, mixB }, info, road) {
  // Some browsers refuse a pixel read or hand out noise. Then the road says what it is made of and the rest is grass.
  const fallback = (x, z) => {
    const { s, distance } = road.nearest(x, z);
    return distance < road.width(s) / 2 + .3 ? road.kind(s) : 'grass';
  };
  const side = cellsOf(info), canvas = Object.assign(document.createElement('canvas'), { width: side, height: side });
  const pen = canvas.getContext('2d', { willReadFrequently: true }), pause = makePause();
  const pixels = ({ image }) => {
    pen.drawImage(image, 0, 0, side, side);
    return { data: pen.getImageData(0, 0, side, side).data, width: side, height: side, channels: 4 };
  };
  let a, b;
  try {
    if (!pen) return fallback;
    await pause();
    a = pixels(mixA);
    await pause();
    b = pixels(mixB);
  } catch (error) {
    if (error.name === 'SecurityError') return fallback;
    throw error;
  } finally {
    canvas.width = 0;
  }

  const surface = await makeSurface(a, b, info, road);
  let asked = 0, right = 0;
  for (let s = 5; s < road.length; s += 5) {
    const { x, z } = road.at(s);
    asked++;
    if (surface(x, z) === road.kind(s)) right++;
  }
  return right > asked * .6 ? surface : fallback;
}
