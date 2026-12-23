// The light along the road, in a painter's pigments. The same thirteen lights as in ../light.js, at the same meters,
// but the sky has more colors, shadows have a color of their own, and clouds decide where the sun falls.
import { LIGHTS } from '../light.js';
import { pigment } from './pigment.js';

/**
 * sunC: the warm family. up, low, ground: the cool family, light from the sky on faces that look up, sideways and down. cool: what deep shadows lean toward.
 * sky: colors as they should look in the finished picture. Five from the horizon upward, then a cloud in the light and in the shade.
 * paper, line: the drawing under the paint. pools: two numbers move the pattern of the cloud shadows, the third says how deep they are.
 */
const PALETTES = {
  'spring dawn': { sunC: ['#ffb27e', 2.0], up: ['#8aa2ec', .58], low: ['#b99fce', .44], ground: ['#a08c98', .34], cool: ['#6a66cc'],
    sky: ['#ffdcb4', '#f7c4b2', '#ccb4d4', '#93a5d8', '#6484c8', '#ffd8bc', '#b3a3cc'], paper: ['#214a98'], line: ['#c8e4ff'], pools: [0, 0, .55] },
  'spring morning': { sunC: ['#ffe6b8', 1.9], up: ['#93c0f8', .66], low: ['#b4c8e4', .50], ground: ['#a2a884', .38], cool: ['#5c7cd2'],
    sky: ['#f4f3e6', '#d7e8ee', '#a4ccec', '#66a4e0', '#4283d0', '#fffbf2', '#b4c4e2'], paper: ['#2552a0'], line: ['#d0eaff'], pools: [0, 0, .65] },
  'summer morning': { sunC: ['#ffce80', 2.3], up: ['#8cb2f4', .64], low: ['#c4b4d4', .48], ground: ['#aa9a70', .38], cool: ['#6272d2'],
    sky: ['#fff1c8', '#f8e2b8', '#c6d4dc', '#7caedc', '#4888cc', '#fff4d6', '#c4b8c8'], paper: ['#235099'], line: ['#d0eaff'], pools: [0, 0, .6] },
  'summer afternoon': { sunC: ['#ffe0a0', 2.15], up: ['#80b4f6', .66], low: ['#b4c2dc', .50], ground: ['#a8a274', .38], cool: ['#5676d0'],
    sky: ['#f7f2de', '#dceaea', '#9ccaea', '#549cde', '#3078c8', '#fffdf4', '#b0c0da'], paper: ['#235099'], line: ['#d0eaff'], pools: [0, 0, .65] },
  'autumn evening': { sunC: ['#ffa04e', 2.4], up: ['#7f92e4', .56], low: ['#a886c0', .44], ground: ['#a07868', .36], cool: ['#6858c4'],
    sky: ['#ffd692', '#fbb980', '#d8a2a0', '#908cbe', '#5c70b0', '#ffcc94', '#a688ac'], paper: ['#1e4390'], line: ['#c4e2ff'], pools: [0, 0, .6] },
  'low winter sun': { sunC: ['#ffd096', 2.0], up: ['#7fa4f4', .62], low: ['#94a2e2', .46], ground: ['#8c98d2', .36], cool: ['#5a70d6'],
    sky: ['#ffebca', '#f5d9c8', '#c8c8e0', '#92b4de', '#6494d2', '#fff2e0', '#b0b0d6'], paper: ['#214a98'], line: ['#c8e6ff'], pools: [0, 0, .6] },
  'winter sunset': { sunC: ['#ff8444', 2.0], up: ['#5672e6', .50], low: ['#7070d6', .36], ground: ['#6660ba', .28], cool: ['#4a4ccc'],
    sky: ['#ffbc88', '#f3988a', '#bd86ae', '#7470b8', '#404e9e', '#f8aa90', '#8a70b0'], paper: ['#1b3a86'], line: ['#c0e0ff'], pools: [3, 7, .8] },
  'blue hour': { sunC: ['#8c9eff', .18], up: ['#4566d8', .56], low: ['#4f5cc4', .40], ground: ['#454fa8', .28], cool: ['#3f50cc'],
    sky: ['#e6a896', '#a88ab8', '#667abe', '#3854a2', '#213886', '#b890b4', '#5664a8'], paper: ['#142e70'], line: ['#aad4ff'], pools: [0, 0, .3] },
  'winter night': { sunC: ['#a4bcff', .58], up: ['#4a63c4', .48], low: ['#4a4eae', .38], ground: ['#40418c', .28], cool: ['#4a50c0'],
    sky: ['#456aae', '#304d90', '#213676', '#162762', '#0f1c4c', '#5c78b6', '#2a3e76'], paper: ['#102456'], line: ['#93c6ff'], pools: [0, 0, .3] },
  'northern lights': { sunC: ['#a8ccf6', .56], up: ['#4470c0', .46], low: ['#3f5cac', .36], ground: ['#3a5090', .28], cool: ['#3c60c0'],
    sky: ['#3f7f9e', '#2a5c84', '#1c406e', '#132d5a', '#0d2048', '#5a8ea6', '#24446c'], paper: ['#0e2858'], line: ['#93d4ff'], pools: [0, 0, .3] },
  'first thaw': { sunC: ['#b0d0f4', .60], up: ['#4478bc', .46], low: ['#3e68a4', .36], ground: ['#385a80', .28], cool: ['#3a68bc'],
    sky: ['#427e98', '#2f6084', '#204670', '#153460', '#0e244c', '#5c90a4', '#284c70'], paper: ['#0e2c5c'], line: ['#98d8ff'], pools: [0, 0, .3] },
  'deep blue night': { sunC: ['#a8b8ff', .56], up: ['#4c5ec8', .46], low: ['#4650b0', .36], ground: ['#3c4490', .28], cool: ['#4850c8'],
    sky: ['#5264b6', '#3a4698', '#28327c', '#1d2466', '#13184e', '#6070b8', '#303a80'], paper: ['#141f5a'], line: ['#a0c0ff'], pools: [0, 0, .3] },
  sunrise: { sunC: ['#ffb070', 2.1], up: ['#7c90e8', .54], low: ['#b494c8', .42], ground: ['#9484a4', .34], cool: ['#6462cc'],
    sky: ['#ffdeac', '#fdbea0', '#e0a8b8', '#a098cc', '#6278be', '#ffccac', '#aa92c2'], paper: ['#1f4490'], line: ['#c8e2ff'], pools: [0, 0, .5] },
};

const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** The list for ../light.js. Haze and reflections use the same sky that is painted. */
export const HOURS = LIGHTS.map(light => {
  const palette = PALETTES[light.name], sky = palette.sky.map(pigment);
  return { ...light, ...palette, sky, horizon: sky[0], haze: blend(sky[1], sky[2], .6), zenith: sky[3] };
});
