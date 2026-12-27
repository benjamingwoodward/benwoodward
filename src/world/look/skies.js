// The skies, one for each light of the day, in the order of ../light.js. Every one is composed like a picture: one idea, a few large shapes, and a quiet area for the eye.
// Each also has a handwriting of its own, because the strokes of its ground run differently.
//
// view: where the driver looks, in degrees around the horizon (see clouds.js). About 35 degrees to each side and 15 above the horizon are in the picture.
// below: it comes up from the horizon when the light changes, see sky.js.
// p: the palette of the hour. The first five colors go from the horizon up, 5 is cloud in the light and 6 cloud in the shade.
import { aside, bank, halo, heap, makeSheet, rays, smooth, streaks, wash } from './clouds.js';
import { mixed, toLab } from './mixing.js';

const RAD = Math.PI / 180;
/** Strokes that run around a point. */
const circling = (az, el) => (x, y) => Math.atan2(aside(x, az), el - y) / RAD;
/** Upright strokes from about this height up, and level ones below. */
const upright = ({ spread }, from) => (az, el) => (el + spread() * 1.5 > from ? 88 : 0);

const heaps = (sheet, colors, list) => { for (const [az, el, wide, tall, puffs, lean] of list) heap(sheet, { az, el, wide, tall, puffs, lean, ...colors }); };
const banks = (sheet, colors, list) => { for (const [az, el, wide, thick, rise] of list) bank(sheet, { az, el, wide, thick, rise, ...colors }); };

const SKIES = [
  { name: 'spring dawn', idea: 'haze: everything melts, only a few veils of mist lie over the sea', view: -7, paint(sheet, p) {
    wash(sheet, { size: 19, wild: 3, calm: 2, glow: { az: 36, el: 4, reach: 52, much: .7, color: p[5] } });
    banks(sheet, { lit: mixed(p[5], p[1], .5), dark: mixed(p[6], p[2], .6), clear: .7 },
      [[-26, 2.6, 46, 1.2], [18, 4.6, 58, 1.6, .5], [-6, 9.5, 64, 2.2, -.6], [96, 4, 60, 1.6], [190, 3.5, 70, 1.6], [-120, 5, 60, 1.6]]);
  } },
  { name: 'spring morning', idea: 'big heaps of cloud with fresh blue between them', view: -76, paint(sheet, p) {
    wash(sheet, { size: 9, wild: 24, calm: 1.5, way: (az, el) => 24 + 14 * Math.sin(az * .09 + el * .2) });
    heaps(sheet, { lit: p[5], body: mixed(p[5], p[6], .42), dark: p[6], from: 38 },
      [[-56, 1.0, 17, 3.0, 6], [-80, .8, 13, 2.0, 6], [-98, 2.6, 33, 10, 10, .3], [-60, 6.4, 18, 4.6, 8, .5], [-150, 2, 34, 9, 9], [-20, 2.6, 28, 8, 8],
        [28, 2, 30, 8, 9], [96, 2.4, 36, 10, 9], [160, 1.6, 26, 7, 8]]);
  } },
  { name: 'summer morning', idea: 'one tall cloud over the sea', view: -127, paint(sheet, p) {
    wash(sheet, { size: 16, wild: 6, calm: 2, way: az => 7 * Math.sin(az * .05) });
    heaps(sheet, { lit: p[5], body: mixed(p[5], p[6], .4), dark: p[6], from: 62 },
      [[-108, .8, 25, 12.5, 10, .3], [-140, .7, 17, 2.0, 7], [-40, 1.4, 30, 6, 8], [60, 1.4, 34, 9, 8], [150, 1.2, 30, 6, 8]]);
  } },
  { name: 'summer afternoon', idea: 'the cloud has grown, and the sky above it is deep', view: -167, paint(sheet, p) {
    wash(sheet, { size: 12, wild: 9, calm: 1.9, way: (az, el) => -26 * smooth(1, 7, el) });
    heaps(sheet, { lit: p[5], body: mixed(p[5], p[6], .36), dark: p[6], from: 118 },
      [[-149, .9, 30, 13, 11, -.4], [172, 4.6, 14, 2.4, 7], [-112, 1.2, 20, 4, 7], [-30, 1.4, 30, 7, 8], [70, 1.4, 34, 8, 8], [140, 1.0, 22, 5, 7]]);
  } },
  { name: 'autumn evening', below: true, idea: 'burning streaks that run together where the sun went', view: 147, paint(sheet, p) {
    const from = 196;
    wash(sheet, { size: 14, wild: 5, calm: 2, way: (az, el) => 26 * Math.tanh(aside(az, from) / 45) * smooth(0, 14, el),
      glow: { az: from, el: 1, reach: 46, much: .85, color: toLab('#ffc46a') } });
    streaks(sheet, { az: from, count: 46, reach: 150, fire: toLab('#ff8a3c'), ember: toLab('#f4694e'), ash: p[6] });
  } },
  { name: 'low winter sun', idea: 'a thin veil, and behind it a pale sun', view: 119, paint(sheet, p) {
    const sun = { az: 137, el: 7.6 }, around = circling(sun.az, sun.el);
    wash(sheet, { size: 13, wild: 7, calm: 2.2, way: (az, el) => around(az, el) * smooth(19, 9, Math.hypot(aside(az, sun.az), el - sun.el)),
      glow: { ...sun, reach: 44, much: .8, color: p[5] } });
    halo(sheet, { ...sun, color: toLab('#fff6dc'), reach: 17, much: .9, disc: 1.3, white: toLab('#fffbe6'), count: 300 });
    banks(sheet, { lit: p[1], dark: mixed(p[6], p[1], .45), clear: .6 }, [[106, 2.6, 56, 1.3], [165, 3.6, 56, 1.3], [90, 11, 50, 1.6, -1]]);
  } },
  { name: 'winter sunset', below: true, idea: 'long bands, dark above and burning below', view: 26, paint(sheet, p) {
    wash(sheet, { size: 18, wild: 4, calm: 1.6, glow: { az: 6, el: 1, reach: 50, much: .5, color: toLab('#ffcf96') } });
    banks(sheet, { lit: mixed(p[5], toLab('#ff7f50'), .45), dark: p[6] },
      [[2, 3.6, 66, 1.4, .6], [50, 6.2, 62, 2.0, 1], [6, 9.6, 96, 3.6, 1.4], [120, 5, 90, 1.8], [150, 9, 90, 2.8], [-110, 6, 100, 2.4], [-160, 10, 90, 2.8]]);
  } },
  { name: 'blue hour', idea: 'clean blue that waits for the first stars', view: -30, paint(sheet, p) {
    wash(sheet, { size: 15, wild: 6, calm: 2.4, way: (az, el) => 14 * smooth(3, 10, el), rest: { az: -24, el: 12, reach: 22 } });
    banks(sheet, { lit: p[5], dark: mixed(p[6], p[1], .5), clear: .7 }, [[-48, 2.4, 44, 1.0]]);
  } },
  { name: 'winter night', idea: 'nothing but blue, and stillest where the stars stand', view: -78, paint(sheet) {
    wash(sheet, { size: 15, wild: 6, calm: 2.4, way: (az, el) => -14 * smooth(2, 9, el), rest: { az: -84, el: 11, reach: 26 } });
  } },
  { name: 'northern lights', idea: 'dark, clean and upright, because the lights hang in front of it (see air/)',
    view: -71, paint(sheet) { wash(sheet, { size: 9, wild: 7, calm: 2.6, way: upright(sheet, 4) }); } },
  { name: 'first thaw', below: true, idea: 'a low dark bank under the last curtain', view: -24, paint(sheet, p) {
    wash(sheet, { size: 9, wild: 7, calm: 2.6, way: upright(sheet, 6) });
    banks(sheet, { lit: mixed(p[5], p[0], .5), dark: mixed(p[6], p[3], .5), clear: .8 }, [[-44, 2.2, 62, 1.8], [20, 3.0, 50, 1.6], [130, 2, 80, 1.8]]);
  } },
  { name: 'deep blue night', idea: 'the sky turns around the moon', view: 101, paint(sheet, p, { az, el }) {
    const around = circling(az, el);
    wash(sheet, { size: 13, wild: 6, calm: 2.4, way: (x, y) => around(x, y) * Math.exp(-Math.hypot(aside(x, az), y - el) / 40) });
    halo(sheet, { az, el, color: p[5], reach: 24, much: .8, count: 520 });
  } },
  { name: 'sunrise', below: true, idea: 'rays, and they come last, when the visitor has reached the summit', view: -65, paint(sheet, p, { az, el }) {
    wash(sheet, { size: 14, wild: 5, calm: 1.9, glow: { az, el, reach: 34, much: .7, color: p[5] } });
    halo(sheet, { az, el, color: toLab('#fff0bc'), reach: 9, much: 1, disc: 1.4, white: toLab('#fffdf0'), count: 200 });
    rays(sheet, { az, el, light: toLab('#ffeec8'), count: 30, wide: 48, high: 17, much: .6, late: true });
    banks(sheet, { lit: toLab('#fff0b8'), dark: p[6], clear: .85 }, [[-86, 2.0, 38, 1.2], [-26, 2.6, 34, 1.1], [70, 4, 80, 1.6], [160, 5, 90, 1.8]]);
  } },
  { name: 'first sun', below: true, idea: 'cold rose behind the ridge, and one thin cloud that has caught fire', view: -34, paint(sheet, p, { az }) {
    wash(sheet, { size: 17, wild: 4, calm: 1.9, glow: { az, el: 2, reach: 44, much: .7, color: p[5] } });
    banks(sheet, { lit: mixed(p[5], toLab('#ff8f6a'), .5), dark: p[6], clear: .8 }, [[az - 24, 7.5, 46, 1.2, .5], [az + 40, 5, 40, 1.0]]);
  } },
];

/** Skies that come down from above. The others climb up from the sun, see sky.js. */
export const FROM_ABOVE = SKIES.map(({ below }) => !below);
/** Where the driver looks in each of them, as an angle from east toward north. */
export const VIEWS = SKIES.map(({ view }) => -view);

/**
 * Paints one of these skies. kind: its number. colors: seven hex colors. light: where the sun or the moon stands, { az, el }.
 * Returns { spots, ways, tints }: four numbers per stroke each, the topmost stroke first. See aSpot, aWay and aTint in sky.js.
 */
export function composeSky(kind, colors, light) {
  const sheet = makeSheet(colors, kind + 3);
  SKIES[kind].paint(sheet, sheet.palette, light);
  return sheet.done();
}
