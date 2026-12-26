// How much sky and lamplight reaches the ground anywhere on the island, for things that move around and so could not be lit in advance.
import { makePause } from './breathe.js';

let CELLS = 320;                                       // the light pictures are read at half a meter per pixel

/** Reads a picture into numbers. */
function pixels({ image }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: CELLS, height: CELLS }), pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.drawImage(image, 0, 0, CELLS, CELLS);
  return pen.getImageData(0, 0, CELLS, CELLS).data;
}

/** maps: from the stage. Resolves to read(x, z, sky, lamp), which fills the two vectors with what the shaders call sky and lamp. */
export async function makeLamplight({ shade, lamps }, { size }) {
  CELLS = size * 2;
  const pause = makePause();
  await pause();
  const sky = pixels(shade);
  await pause();
  const lamp = pixels(lamps);
  // The corner of the map is open sea: full sky and no lamps. If the browser hands out something else to protect its visitor, do without.
  const honest = sky[0] > 200 && lamp[0] < 40;

  const sample = (data, x, z, out) => {
    const u = Math.min(Math.max((x / size + .5) * CELLS - .5, 0), CELLS - 1.001), v = Math.min(Math.max((z / size + .5) * CELLS - .5, 0), CELLS - 1.001);
    const i = u | 0, j = v | 0, f = u - i, g = v - j, k = (j * CELLS + i) * 4, below = k + CELLS * 4;
    const mix = c => ((data[k + c] * (1 - f) + data[k + 4 + c] * f) * (1 - g) + (data[below + c] * (1 - f) + data[below + 4 + c] * f) * g) / 255;
    out.set(mix(0), mix(1), mix(2));
  };
  return (x, z, skyOut, lampOut) => {
    if (!honest) { skyOut.setScalar(1); lampOut.setScalar(0); return; }
    sample(sky, x, z, skyOut);
    sample(lamp, x, z, lampOut);
  };
}
