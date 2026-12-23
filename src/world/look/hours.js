// The light along the road, in a painter's pigments. The same thirteen lights as in ../light.js, at the same meters,
// but the sky has more colors, shadows have a color of their own, and clouds decide where the sun falls.
import { LIGHTS } from '../light.js';
import { pigment } from './pigment.js';

/**
 * sunC: the warm family. up, low, ground: the cool family, light from the sky on faces that look up, sideways and down. cool: what deep shadows lean toward.
 * sky: colors as they should look in the finished picture. Five from the horizon upward, then a cloud in the light and in the shade.
 * sun: only where this light comes from another side than in ../light.js, because the picture needs it there: on the sign at the start, and on the tents.
 * line: the drawing under the paint. pools: two numbers move the pattern of the cloud shadows, the third says how deep they are.
 */
const PALETTES = {
  'spring dawn': { sun: [-106, 12], sunC: ['#ffbe86', 2.5], up: ['#94aef4', .62], low: ['#b99fce', .44], ground: ['#a08c98', .34], cool: ['#6a66cc'],
    sky: ['#ffdcb4', '#f7c4b2', '#ccb4d4', '#93a5d8', '#6484c8', '#ffd8bc', '#b3a3cc'], line: ['#c8e4ff'], pools: [0, 0, .3] },
  'spring morning': { sun: [-62, 30], sunC: ['#ffe6b8', 2.0], up: ['#93c0f8', .66], low: ['#b4c8e4', .50], ground: ['#a2a884', .38], cool: ['#5c7cd2'],
    sky: ['#f4f3e6', '#d7e8ee', '#a4ccec', '#66a4e0', '#4283d0', '#fffbf2', '#b4c4e2'], line: ['#d0eaff'], pools: [0, 0, .65] },
  'summer morning': { sunC: ['#ffce80', 2.3], up: ['#8cb2f4', .64], low: ['#c4b4d4', .48], ground: ['#aa9a70', .38], cool: ['#6272d2'],
    sky: ['#fff1c8', '#f8e2b8', '#c6d4dc', '#7caedc', '#4888cc', '#fff4d6', '#c4b8c8'], line: ['#d0eaff'], pools: [0, 0, .6] },
  'summer afternoon': { sunC: ['#ffe0a0', 2.15], up: ['#80b4f6', .66], low: ['#b4c2dc', .50], ground: ['#a8a274', .38], cool: ['#5676d0'],
    sky: ['#f7f2de', '#dceaea', '#9ccaea', '#549cde', '#3078c8', '#fffdf4', '#b0c0da'], line: ['#d0eaff'], pools: [0, 0, .65] },
  'autumn evening': { sun: [80, 16], sunC: ['#ffa850', 2.7], up: ['#7f92e4', .56], low: ['#a886c0', .44], ground: ['#a07868', .36], cool: ['#6858c4'],
    sky: ['#ffd692', '#fbb980', '#d8a2a0', '#908cbe', '#5c70b0', '#ffcc94', '#a688ac'], line: ['#c4e2ff'], pools: [0, 0, .2] },
  'low winter sun': { sunC: ['#ffd096', 2.0], up: ['#7fa4f4', .62], low: ['#94a2e2', .46], ground: ['#8c98d2', .36], cool: ['#5a70d6'],
    sky: ['#ffebca', '#f5d9c8', '#c8c8e0', '#92b4de', '#6494d2', '#fff2e0', '#b0b0d6'], line: ['#c8e6ff'], pools: [0, 0, .6] },
  'winter sunset': { sunC: ['#ff8444', 2.0], up: ['#5672e6', .50], low: ['#7070d6', .36], ground: ['#6660ba', .28], cool: ['#4a4ccc'],
    sky: ['#ffbc88', '#f3988a', '#bd86ae', '#7470b8', '#404e9e', '#f8aa90', '#8a70b0'], line: ['#c0e0ff'], pools: [3, 7, .8] },
  'blue hour': { sunC: ['#8c9eff', .18], up: ['#4566d8', .56], low: ['#4f5cc4', .40], ground: ['#454fa8', .28], cool: ['#3f50cc'],
    sky: ['#e6a896', '#a88ab8', '#667abe', '#3854a2', '#213886', '#b890b4', '#5664a8'], line: ['#aad4ff'], pools: [0, 0, .3] },
  'winter night': { sunC: ['#a4bcff', .58], up: ['#4a63c4', .48], low: ['#4a4eae', .38], ground: ['#40418c', .28], cool: ['#4a50c0'],
    sky: ['#456aae', '#304d90', '#213676', '#162762', '#0f1c4c', '#5c78b6', '#2a3e76'], line: ['#93c6ff'], pools: [0, 0, .3] },
  'northern lights': { sunC: ['#a4dcec', .52], up: ['#3c8ca8', .50], low: ['#3e5ab0', .36], ground: ['#34588c', .28], cool: ['#3658c4'],
    sky: ['#3f7f9e', '#2a5c84', '#1c406e', '#132d5a', '#0d2048', '#5a8ea6', '#24446c'], line: ['#93d4ff'], pools: [0, 0, .3] },
  'first thaw': { sunC: ['#acd8f0', .57], up: ['#3e84ac', .47], low: ['#3c62a8', .36], ground: ['#365a84', .28], cool: ['#3862c0'],
    sky: ['#427e98', '#2f6084', '#204670', '#153460', '#0e244c', '#5c90a4', '#284c70'], line: ['#98d8ff'], pools: [0, 0, .3] },
  'deep blue night': { sun: [-118, 36], sunC: ['#a8b8ff', .92], up: ['#5468cc', .52], low: ['#4650b0', .36], ground: ['#3c4490', .28], cool: ['#4850c8'],
    sky: ['#5264b6', '#3a4698', '#28327c', '#1d2466', '#13184e', '#6070b8', '#303a80'], line: ['#a0c0ff'], pools: [0, 0, .12] },
  sunrise: { sunC: ['#ffb070', 2.1], up: ['#7c90e8', .54], low: ['#b494c8', .42], ground: ['#9484a4', .34], cool: ['#6462cc'],
    sky: ['#ffdeac', '#fdbea0', '#e0a8b8', '#a098cc', '#6278be', '#ffccac', '#aa92c2'], line: ['#c8e2ff'], pools: [0, 0, .5] },
};

/** The paper that the island is drawn on, by day and by night. The page around it has the same color. */
const DAY = ['#14306f'], NIGHT = ['#0f2352'];

const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** The list for ../light.js. Haze and reflections use the same sky that is painted. hour: its number in skies.js. colors: the sky as it is written above. */
export const HOURS = LIGHTS.map((light, hour) => {
  const { sky, ...palette } = PALETTES[light.name], pigments = sky.map(pigment);
  return { ...light, ...palette, hour, paper: light.moon ? NIGHT : DAY, sky: pigments, horizon: pigments[0], haze: blend(pigments[1], pigments[2], .6), zenith: pigments[3] };
});

/**
 * The light on the whole island, seen from the air. The sun has just risen out of the sea: warm on the meadows and the snow, with long shadows. The town still
 * lies in the blue shade of the hill, with all its windows lit. There is next to no haze, and the sea stays dark and calm around it.
 */
export const AIR = {
  sun: [-10, 12.5], sunC: ['#ffc878', 3.1], up: ['#7ea6f2', .55], low: ['#93a2e2', .42], ground: ['#8a86a4', .30], cool: ['#4c62cc'], pools: [0, 0, .15],
  zenith: ['#173f7a', .46], horizon: ['#7fb0d8', .50], haze: ['#6a9ac8', .45], fog: .0006, lamp: 1.5, beams: 0, petals: 0, leaves: 0, snow: 0, stars: 0, aurora: 0,
  sky: ['#ffe2b4', '#f4cfb8', '#b8c4dc', '#7ba0d2', '#4877ba', '#ffe8cc', '#a6a6cc'].map(pigment), line: ['#c8e6ff'],
};

/**
 * The end of the drive, once the camera has risen from the summit: a clear morning that stays. The sun has climbed a little higher over the sea behind the island. The sea
 * takes rose and blue from the sky, with gold on it that never stands still (gold: how far it spreads), the shade is soft and violet, and the lamps are still lit.
 */
export const MORNING = {
  sun: [10, 14], sunC: ['#ffc27a', 3.8], up: ['#8ea6f2', .72], low: ['#a69ee6', .54], ground: ['#a08eaa', .36], cool: ['#5c62cc'], pools: [0, 0, .12],
  zenith: pigment('#5c8ccc'), horizon: pigment('#efb4ae'), haze: pigment('#a69fd4'), fog: .0008, lamp: 1.4, beams: 0, petals: 0, leaves: 0, snow: 0, stars: 0, aurora: 0, gold: 1,
  sky: PALETTES.sunrise.sky.map(pigment), line: ['#c8e6ff'],
};

/** What skies.js needs of every hour. */
export const SKIES = HOURS.map(({ name, sun, moon }) => ({ sun, moon, colors: PALETTES[name].sky }));

/** The moon is painted lower than its light comes from, so that it can be seen from the car. */
export const MOON = .30;
