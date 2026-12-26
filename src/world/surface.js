// What is under a wheel: asphalt, cobbles, snow, grass...
//
// The two ground pictures say how much of each material a spot has. For driving one name per spot is enough, so they are
// boiled down once into a small map. That part needs no browser, only pixels.
import { download } from './download.js';

let CELLS = 384;                                       // the map is CELLS x CELLS, about as fine as a wheel
const NAMES = ['grass', 'rock', 'dirt', 'asphalt', 'cobble', 'snow', 'sand', 'deepsnow'];
const SNOW = NAMES.indexOf('snow'), DEEP_SNOW = NAMES.indexOf('deepsnow');

/**
 * Returns surface(x, z) -> name.
 * a: a picture with rock, dirt and asphalt in red, green and blue. b: cobble, snow and sand. What is missing to 1 is grass.
 * Both as { data, width, height, channels }, north up, covering info.size meters.
 */
export function makeSurface(a, b, info, road) {
  const map = new Uint8Array(CELLS * CELLS), { size } = info;
  const cell = v => Math.min(Math.max(Math.floor((v / size + .5) * CELLS), 0), CELLS - 1);
  const pick = (count, i) => Math.floor((i + .5) / CELLS * count);      // the pixel in the middle of cell i

  for (let row = 0; row < CELLS; row++) for (let column = 0; column < CELLS; column++) {
    const i = (pick(a.height, row) * a.width + pick(a.width, column)) * a.channels, j = (pick(b.height, row) * b.width + pick(b.width, column)) * b.channels;
    let grass = 255, most = 0, best = 0;
    for (let k = 0; k < 6; k++) {
      const weight = k < 3 ? a.data[i + k] : b.data[j + k - 3];
      grass -= weight;
      if (weight > most) { most = weight; best = k + 1; }
    }
    if (grass > most) best = 0;
    map[row * CELLS + column] = best === SNOW ? DEEP_SNOW : best;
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

/** Loads the two ground pictures and makes the map. */
export async function loadSurface(base, info, road) {
  CELLS = Math.round(info.size * 2.4);
  const [a, b] = await Promise.all(['a', 'b'].map(async name => {
    const file = await download(`${base}/ground-mix-${name}.webp`, answer => answer.blob());
    const image = await createImageBitmap(file, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const canvas = Object.assign(document.createElement('canvas'), { width: CELLS, height: CELLS }), pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.drawImage(image, 0, 0, CELLS, CELLS);
    image.close();
    return { data: pen.getImageData(0, 0, CELLS, CELLS).data, width: CELLS, height: CELLS, channels: 4 };
  }));
  const surface = makeSurface(a, b, info, road);

  // Some browsers hand out noise instead of pixels to protect their users. Then the road says what it is made of and the rest is grass.
  let asked = 0, right = 0;
  for (let s = 5; s < road.length; s += 5) {
    const { x, z } = road.at(s);
    asked++;
    if (surface(x, z) === road.kind(s)) right++;
  }
  if (right > asked * .6) return surface;
  return (x, z) => {
    const { s, distance } = road.nearest(x, z);
    return distance < road.width(s) / 2 + .3 ? road.kind(s) : 'grass';
  };
}
