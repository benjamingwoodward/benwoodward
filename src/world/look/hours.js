// The light along the road, in a painter's pigments. The same lights as in ../light.js, but the sky has more colors, shadows have a color of their own,
// and clouds decide where the sun falls. Where each of them rests on the road is said in REGIONS.
import { LIGHTS } from '../light.js';
import { VIEWS } from './skies.js';
import { pigment } from './pigment.js';

/**
 * sunC: the warm family. up, low, ground: the cool family, light from the sky on faces that look up, sideways and down. cool: what deep shadows lean toward.
 * sky: colors as they should look in the finished picture. Five from the horizon upward, then a cloud in the light and in the shade.
 * sun: only where this light comes from another side than in ../light.js, because the picture needs it there: on the sign at the start, and on the tents.
 * wet: how much a road mirrors, 0 to 1, see wet.js. line: the drawing under the paint. pools: two numbers move the pattern of the cloud shadows, the third says how deep they are.
 * mist: how much of a bright sky or a sunlit wall spills over the edges in front of it, see misty() in grade.js.
 * grade: what darks get and what lights get (red, green, blue, in the finished picture), then contrast, the value it turns around, and how much more color. See grade.js.
 */
const PALETTES = {
  'spring dawn': { wet: .52, sun: [-106, 12], sunC: ['#ffcc94', 2.18], up: ['#98b9ef', .68], low: ['#afb6d4', .55], ground: ['#b79d8d', .41], cool: ['#536fa2'],
    sky: ['#ffe0b4', '#f4bfa5', '#cbacc2', '#839fd0', '#5577a7', '#ffe0bd', '#ab9bb5'], line: ['#c8e4ff'], pools: [0, 0, .3], mist: .22, grade: [-.004, .005, .018, .032, .009, -.011, .34, .47, -.05] },
  'spring morning': { wet: .3, sun: [-62, 30], sunC: ['#ffe5bf', 1.8], up: ['#93c0f8', .66], low: ['#b4c8e4', .50], ground: ['#a2a884', .38], cool: ['#5c7cd2'],
    sky: ['#f4f3e6', '#d7e8ee', '#a4ccec', '#66a4e0', '#4283d0', '#fffbf2', '#b4c4e2'], line: ['#d0eaff'], pools: [0, 0, .65], mist: .2, grade: [-.008, .002, .022, .036, .011, -.012, .32, .39, .02] },
  'summer morning': { sun: [-14, 34], sunC: ['#ffe3bd', 1.87], up: ['#7ab4fa', .62], low: ['#a9bfe4', .46], ground: ['#aea678', .36], cool: ['#5274d2'],
    sky: ['#f3f4ea', '#cde8f4', '#8ccaf0', '#489ce2', '#2a78cc', '#fffdf6', '#aec6e4'], line: ['#d0eaff'], pools: [0, 0, .25], mist: .17, grade: [-.006, .003, .022, .034, .006, -.018, .31, .40, -.055] },
  'summer afternoon': { sunC: ['#ffe4b7', 1.85], up: ['#80b4f6', .66], low: ['#b4c2dc', .50], ground: ['#a8a274', .38], cool: ['#5676d0'],
    sky: ['#f7f2de', '#dceaea', '#9ccaea', '#549cde', '#3078c8', '#fffdf4', '#b0c0da'], line: ['#d0eaff'], pools: [0, 0, .65], mist: .18, grade: [-.008, .002, .021, .028, .01, -.012, .31, .40, -.04] },
  'autumn evening': { wet: .3, sun: [80, 16], sunC: ['#ffb85f', 2.24], up: ['#8cabe0', .68], low: ['#9cabc4', .53], ground: ['#af8372', .38], cool: ['#576ca3'],
    sky: ['#ffe4bf', '#ffd498', '#e1ad96', '#8ea4be', '#5b80aa', '#ffdbb2', '#ae8e99'], line: ['#c4e2ff'], pools: [0, 0, .15], mist: .24, grade: [-.008, .003, .029, .042, .014, -.016, .37, .39, -.025] },
  'low winter sun': { wet: .6, sunC: ['#ffd096', 2.0], up: ['#7fa4f4', .62], low: ['#94a2e2', .46], ground: ['#8c98d2', .36], cool: ['#5a70d6'],
    sky: ['#ffebca', '#f5d9c8', '#c8c8e0', '#92b4de', '#6494d2', '#fff2e0', '#b0b0d6'], line: ['#c8e6ff'], pools: [0, 0, .6], mist: .4, grade: [-.01, -.004, .04, .07, .022, -.03, .42, .34, .12] },
  'winter sunset': { wet: .5, sunC: ['#ff8444', 2.0], up: ['#5672e6', .50], low: ['#7070d6', .36], ground: ['#6660ba', .28], cool: ['#4a4ccc'],
    sky: ['#ffbc88', '#f3988a', '#bd86ae', '#7470b8', '#404e9e', '#f8aa90', '#8a70b0'], line: ['#c0e0ff'], pools: [3, 7, .8], mist: .4, grade: [-.01, -.004, .04, .07, .022, -.03, .42, .34, .12] },
  'blue hour': { wet: .7, sunC: ['#8c9eff', .18], up: ['#4566d8', .56], low: ['#4f5cc4', .40], ground: ['#454fa8', .28], cool: ['#3f50cc'],
    sky: ['#e6a896', '#a88ab8', '#667abe', '#3854a2', '#213886', '#b890b4', '#5664a8'], line: ['#aad4ff'], pools: [0, 0, .3], mist: .35, grade: [-.002, .002, .045, .08, .014, -.01, .38, .24, .12] },
  'winter night': { wet: .85, sunC: ['#a4bcff', .58], up: ['#4a63c4', .48], low: ['#4a4eae', .38], ground: ['#40418c', .28], cool: ['#4a50c0'],
    sky: ['#456aae', '#304d90', '#213676', '#162762', '#0f1c4c', '#5c78b6', '#2a3e76'], line: ['#93c6ff'], pools: [0, 0, .3], mist: .25, grade: [.006, .022, .075, .08, .026, -.02, .3, .14, .1] },
  'northern lights': { wet: .8, sunC: ['#b6d2ff', .86], up: ['#5c8ae0', .74], low: ['#5a72d0', .54], ground: ['#4a66b8', .40], cool: ['#3a5ad0'],
    sky: ['#4478ae', '#2f5c98', '#214482', '#16316a', '#0f2252', '#5a8cb8', '#28497e'], line: ['#93d4ff'], pools: [0, 0, .3], mist: .25, grade: [-.004, .008, .035, .08, .018, -.015, .4, .26, .1] },
  'first thaw': { wet: .9, sunC: ['#acd8f0', .57], up: ['#3e84ac', .47], low: ['#3c62a8', .36], ground: ['#365a84', .28], cool: ['#3862c0'],
    sky: ['#427e98', '#2f6084', '#204670', '#153460', '#0e244c', '#5c90a4', '#284c70'], line: ['#98d8ff'], pools: [0, 0, .3], mist: .3, grade: [-.006, .012, .03, .08, .018, -.015, .4, .26, .1] },
  'deep blue night': { wet: 1, sun: [-118, 36], sunC: ['#b2c2ff', 1.15], up: ['#5a79ca', .61], low: ['#5977b8', .60], ground: ['#536797', .45], cool: ['#415ea8'],
    sky: ['#5264b6', '#3a4698', '#28327c', '#1d2466', '#13184e', '#6070b8', '#303a80'], line: ['#a0c0ff'], pools: [0, 0, .12], mist: .19, grade: [-.004, .008, .039, .054, .013, -.03, .34, .29, -.015] },
  sunrise: { wet: .6, sunC: ['#ffb070', 2.1], up: ['#7c90e8', .54], low: ['#b494c8', .42], ground: ['#9484a4', .34], cool: ['#6462cc'],
    sky: ['#ffdeac', '#fdbea0', '#e0a8b8', '#a098cc', '#6278be', '#ffccac', '#aa92c2'], line: ['#c8e2ff'], pools: [0, 0, .5], mist: .35, grade: [-.008, -.012, .04, .08, .018, -.025, .42, .34, .12] },
  'first sun': { wet: .7, sunC: ['#ff9c6c', 2.9], up: ['#7c98ee', .56], low: ['#b094d6', .44], ground: ['#9088c4', .34], cool: ['#5c68d0'],
    sky: ['#ffe0b0', '#fcbfa8', '#dcaac4', '#9aa4d6', '#6488c8', '#ffd2c0', '#a79acb'], line: ['#c8e4ff'], pools: [0, 0, .1], mist: .35, grade: [-.008, -.012, .04, .08, .018, -.025, .42, .34, .12] },
};

/** The paper that the island is drawn on, by day and by night. The page around it has the same color. */
const DAY = ['#14306f'], NIGHT = ['#0f2352'];

const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/**
 * The ten regions of the island, and the lights of each of them in the order of the road, by their names in ../light.js.
 * toward: where its sun stands, an angle from east toward north. Only for places that lie in the shadow of the high land otherwise.
 * at: the part of the region in which a light rests, 0 to 1. Only for a region with more than one.
 */
export const REGIONS = {
  harbor: [['spring dawn', { toward: 38, fog: .0032, lamp: .65 }]], workshop: [['spring morning', { toward: 150, fog: .0026 }]], market: [['summer morning', { toward: 160, fog: .003 }]], arctic: [['northern lights']],
  mountains: [['first thaw', { at: [.18, .30] }], ['first sun', { at: [.35, .37], toward: -142, height: 7 }], ['first sun', { at: [.39, .55], toward: -142, height: 11.5 }], ['low winter sun', { at: [.70, .89], toward: -150 }]],
  crossroads: [['summer afternoon', { petals: 0, fog: .0026 }]], desert: [['autumn evening', { leaves: 0, lamp: .80 }]], hackathon: [['winter night', { snow: 0, aurora: 0, lamp: 1.12 }]], city: [['deep blue night', { lamp: 1.13 }]], observatory: [
    ['blue hour', { at: [.04, .72], snow: 0 }],
    ['sunrise', { at: [.97, .99], toward: 117, height: 7, snow: 0 }],
  ],
};
/** At the ring of this region the night goes by while the car stands: before, the light is that of so many meters ahead of the ring, and after so many seconds that of so many meters behind it. */
export const DAWN = { id: 'mountains', before: 14, after: 14, seconds: 5.4 };
const BLEND = 36;                                      // meters before and after the border of two regions in which their lights blend
const wrap = angle => angle - Math.round(angle / 360) * 360;

/** Where somebody looks who comes to the ring of a region: down the road, and half way toward the place. An angle from east toward north. */
function facing({ ring, at }, { road }) {
  const i = Math.min(Math.round(ring * 2), road.length - 8), [x, z] = road[i], [p, q] = road[i + 6], ahead = Math.atan2(z - q, p - x) * 180 / Math.PI, there = Math.atan2(z - at[1], at[0] - x) * 180 / Math.PI;
  return ahead + Math.min(Math.max(wrap(there - ahead) * .55, -34), 34);
}

/**
 * The hours along the road, one after the other. info: island.json. A light and its sky were composed for one way to look. On another road they keep their composition if
 * both are turned together by `turn` degrees: the sun stands left or right of the view just as before. made: where the sun stood when the sky was composed. hour: the number in this list.
 */
export function hoursOf(info) {
  const along = [...info.regions].sort((a, b) => a.ring - b.ring), cuts = [-BLEND, ...along.slice(1).map((r, i) => r.from ?? (along[i].ring + r.ring) / 2), info.length + BLEND];
  return along.flatMap((region, i) => REGIONS[region.id].map(([name, { toward, height: up, at, ...own } = {}]) => {
    const light = HOURS.find(each => each.name === name), [angle, height] = light.sun, turn = wrap((toward ?? angle + facing(region, info) - VIEWS[light.kind]) - angle), [from, to] = [cuts[i], cuts[i + 1]];
    return { ...light, ...own, at: at ? at.map(part => from + (to - from) * part) : [from + BLEND, to - BLEND], sun: [wrap(angle + turn), up ?? height], turn, made: light.sun };
  })).map((light, hour) => ({ ...light, hour }));
}
/** What sky.js needs to know, in the same order. kind: the number of the sky in skies.js. */
export const skiesOf = hours => hours.map(({ name, kind, made, moon, turn }) => ({ kind, sun: made, moon, turn, colors: PALETTES[name].sky }));

/** All lights with their pigments. Haze and reflections use the same sky that is painted. kind: the number in skies.js. */
const HOURS = LIGHTS.map((light, kind) => {
  const { sky, ...palette } = PALETTES[light.name], pigments = sky.map(pigment);
  return { ...light, ...palette, kind, paper: light.moon ? NIGHT : DAY, sky: pigments, horizon: pigments[0], haze: blend(pigments[1], pigments[2], .6), zenith: pigments[3] };
});

/**
 * The light on the whole island, seen from the air. The sun has just risen out of the sea: warm on the meadows and the snow, with long shadows. The town still
 * lies in the blue shade of the hill, with all its windows lit. There is next to no haze, and the sea stays dark and calm around it.
 */
export const AIR = {
  sun: [-10, 12.5], sunC: ['#ffc878', 3.1], up: ['#7ea6f2', .55], low: ['#93a2e2', .42], ground: ['#8a86a4', .30], cool: ['#4c62cc'], pools: [0, 0, .15], mist: .25, grade: [-.008, -.002, .03, .05, .012, -.02, .3, .3, .08],
  zenith: ['#173f7a', .46], horizon: ['#7fb0d8', .50], haze: ['#6a9ac8', .45], fog: .0006, lamp: 1.5, beams: 0, petals: 0, leaves: 0, snow: 0, stars: 0, aurora: 0, wet: 0,
  sky: ['#ffe2b4', '#f4cfb8', '#b8c4dc', '#7ba0d2', '#4877ba', '#ffe8cc', '#a6a6cc'].map(pigment), line: ['#c8e6ff'],
};

/**
 * The end of the drive, once the camera has risen from the summit: a clear morning that stays. The sun has climbed a little higher over the sea behind the island. The sea
 * takes rose and blue from the sky, with gold on it that never stands still (gold: how far it spreads), the shade is soft and violet, and the lamps are still lit.
 */
export const MORNING = {
  sun: [10, 14], sunC: ['#ffc27a', 3.8], up: ['#8ea6f2', .72], low: ['#a69ee6', .54], ground: ['#a08eaa', .36], cool: ['#5c62cc'], pools: [0, 0, .12], mist: .4, grade: [-.006, -.004, .03, .05, .012, -.015, .3, .34, .08],
  zenith: pigment('#5c8ccc'), horizon: pigment('#efb4ae'), haze: pigment('#a69fd4'), fog: .0008, lamp: 1.4, beams: 0, petals: 0, leaves: 0, snow: 0, stars: 0, aurora: 0, wet: 0, gold: 1,
  sky: PALETTES.sunrise.sky.map(pigment), line: ['#c8e6ff'],
};

/** The moon is painted lower than its light comes from, so that it can be seen from the car. */
export const MOON = .30;
