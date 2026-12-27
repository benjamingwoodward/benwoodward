// Draws the places that no photo shows, large, for the page of paper that opens at a ring: the six homes, the school backpack, the street in Texas, the city. As on the stamps, every line comes
// from the models of the island, seen from the side that suits them. This makes public/island/plates, and src/data/plates.json with their sizes. What stands beside them: src/data/closer.ts. Run it again when one of these buildings has changed:
//   npm run plates [-- <folder with the world files>]
import { mkdir, writeFile } from 'node:fs/promises';
import { onLine } from '../src/world/ui/lettering.js';
import { ALL, path, picture } from './drawing/compose.mjs';
import { openModels } from './drawing/models.mjs';

const [folder = 'public/world', target = 'public/island/plates'] = process.argv.slice(2), { load } = await openModels(folder);
const MOST = 420;                                      // lines of one thing

/** Every plate: its size in pixels of a laptop, and what stands on it, see drawSubject. What stays empty above a drawing is cut off, except when it is whole. foot: where the middle of its lower edge is. fills: how wide it is. names: [text, x, y, how], in the letters of the draftsman, see onLine. */
const PLATES = {
  // the six homes, in their order
  homes: {
    size: [560, 470], whole: true, names: [['LONDON', 92, 208], ['FLORIDA', 280, 208], ['SHANGHAI', 462, 208], ['VANCOUVER', 92, 446], ['SANTIAGO', 280, 446], ['DRAPER', 462, 446]],
    parts: [
      { of: 'ch_london', nodes: ['static'], box: [-68, -36, -3, 40, -147, -117], without: [[-53, -30, 3, 8, -137, -130]], from: 40, tilt: 8, narrow: .5, small: 5, foot: [92, 182], fills: 168 },
      { of: 'ch_london', nodes: ['static', 'fla_rocket'], box: [-84, -69, -3, 40, -160, -139], from: 40, tilt: 8, narrow: .25, small: 1.5, foot: [280, 186], fills: 80 },
      { of: 'ch_shanghai', nodes: ['static'], box: ALL, from: -20, tilt: 8, narrow: .6, small: 5, foot: [466, 182], fills: 176 },
      { of: 'ch_vancouver', nodes: ['static'], box: [-114, -84, -3, 40, -125, -109.5], without: [[-114, -80, 0, 8, -109.6, -100]], from: 10, tilt: 8, narrow: .5, small: 5, foot: [92, 420], fills: 172 },
      { of: 'ch_vancouver', nodes: ['static'], box: [-95, -73, -3, 40, -109, -84], without: [[-86, -74, 0, 8, -98, -92.4]], from: -10, tilt: 8, narrow: .5, small: 3, foot: [280, 420], fills: 92 },
      { of: 'ch_vancouver', nodes: ['static'], box: [-70, -50, -3, 40, -121, -101.5], from: 20, tilt: 8, narrow: .3, small: 2.5, foot: [462, 420], fills: 150 },
      { of: 'ch_vancouver', nodes: ['dra_glider'], box: ALL, from: 20, tilt: 8, narrow: .05, small: .2, size: 3, foot: [498, 322], fills: 52 },
    ],
  },
  shanghai: { size: [520, 500], parts: [{ of: 'ch_shanghai', nodes: ['static', 'sha_boat'], box: ALL, from: -20, tilt: 9, narrow: .3, small: 1.5, foot: [260, 490], fills: 500 }] },
  backpack: { size: [560, 430], parts: [{ of: 'ch_market', box: [34, 47, 3, 14, -114, -104], from: -20, tilt: 10, narrow: .12, small: .3, size: 4, foot: [280, 420], fills: 520 }] },
  depot: { size: [560, 330], parts: [{ of: 'ch_market', box: [45, 80, 3, 20, -130, -106], from: -30, tilt: 12, narrow: .3, small: 1.2, foot: [280, 320], fills: 548 }] },
  track: { size: [560, 330], parts: [{ of: 'ch_mountains', box: [56, 80, 10, 26, 8, 26], from: 25, tilt: 34, narrow: .12, small: .3, size: 3, foot: [280, 322], fills: 548 }] },
  street: { size: [560, 330], parts: [{ of: 'ch_desert', nodes: ['static', 'h*', 'd*'], box: [28, 90, 15, 36, 98, 136], from: 62, tilt: 16, narrow: .3, small: 1.5, foot: [280, 322], fills: 548 }] },
  garage: { size: [560, 300], parts: [{ of: 'ch_desert', nodes: ['static', 'garage', 'h0'], box: [65, 80, 15, 36, 104, 116], from: 20, tilt: 8, narrow: .15, small: .8, size: 2, foot: [280, 292], fills: 548 }] },
  phone: { size: [300, 470], parts: [{ of: 'ch_desert', box: [89.5, 92.6, 15, 36, 105, 109], from: -28, tilt: 9, narrow: .03, small: .06, size: 9, trees: Infinity, foot: [150, 462], fills: 230 }] },
  city: { size: [560, 360], parts: [{ of: 'ch_city', nodes: ['static'], box: [-50, 14, 30, 50, -86, -40], from: 140, tilt: 16, narrow: .5, small: 3, foot: [280, 350], fills: 548 }] },
  hall: { size: [560, 300], parts: [{ of: 'ch_city', nodes: ['static'], box: [-23.2, -4, 31.9, 41, -82, -71], from: 30, tilt: 12, narrow: .15, small: .5, size: 2, foot: [280, 290], fills: 540 }] },
  towers: { size: [560, 470], parts: [{ of: 'ch_city', nodes: ['static'], box: [-38, -21, 26, 44, -83, -70], from: 30, tilt: 10, narrow: .25, small: 1, foot: [280, 556], fills: 500, until: 462 }] },
  // the letters of its signs are a hand too fine for the lines of the models, so the draftsman writes them himself: the name of the house, and the first dollar in its frame
  shop: { size: [420, 460], names: [['STOREFRONT', 232, 224, { size: 34, apart: .64, turn: -2.2 }], ['$1', 330, 274, { size: 25, turn: -2.2 }]], parts: [{ of: 'ch_city', nodes: ['static'], box: [-43, -25, 34, 48, -68, -50], without: [[-43, -25, 39.8, 40.1, -68, -50], [-33.7, -33.55, 37.9, 38.15, -63.7, -63.5], [-33.4, -33.2, 37.9, 38.15, -63.5, -63.2], [-27.3, -26.7, 33.9, 34.8, -63.8, -63]], from: 128, tilt: 10, narrow: .2, small: .7, size: 2, least: .012, slack: .0012, foot: [210, 450], fills: 400 }] },
};

const FREE = 6;                                        // pixels around a drawing
const sizes = {};
await mkdir(target, { recursive: true });
for (const [name, { size: [w, most], whole, parts, names = [] }] of Object.entries(PLATES)) {
  const drawn = await picture(parts, MOST, load), points = drawn.flatMap(({ lines }) => lines.flat());
  const [top, foot] = whole ? [0, most] : [Math.min(...points.map(([, y]) => y)) - FREE, Math.max(...points.map(([, y]) => y)) + FREE], h = Math.ceil(foot - top);
  for (const point of new Set(points)) point[1] -= top;
  const of = kind => path(drawn.filter(each => each.kind === kind).flatMap(({ lines }) => lines)), letters = names.map(([text, x, y, how]) => onLine(text, { x: x * 2, y: y * 2, size: 21, apart: .4, ...how })).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * 2} ${h * 2}">${['rim', 'outer', 'inner'].map(kind => `<path class="${kind}" d="${of(kind)}"/>`).join('')}${letters && `<path class="letters" d="${letters}"/>`}</svg>`;
  sizes[name] = [w, h];
  await writeFile(`${target}/${name}.svg`, svg);
  console.log(name.padEnd(10), `${w} x ${h}`, `${(svg.length / 1000).toFixed(1)} KB`);
}
await writeFile('src/data/plates.json', `${JSON.stringify(sizes).replaceAll('],', '],\n  ').replace('{', '{\n  ').replace(/}$/, '\n}')}\n`);
