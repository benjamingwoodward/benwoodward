// What the interface paints: the ten small drawings, the button, and the uneven edges of paint and paper.
import { fresh, paint, pull } from './brush.js';

/** From deep to light. */
export const pigments = {
  coral: ['#a9493a', '#d87f56', '#f0b27a'], green: ['#2f6b47', '#5c9a47', '#a9c84f'], red: ['#7a1f2e', '#b2312f', '#d9573c'], ochre: ['#a85a1c', '#d6902c', '#efbb4e'],
  violet: ['#4b2f78', '#7c4c9e', '#ae78c0'], blue: ['#2a4b92', '#4a78c0', '#8fb6e6'], rose: ['#87305a', '#c2557a', '#e892a8'], teal: ['#15606a', '#2b9390', '#74c8b8'],
  fir: ['#1c5a4a', '#2f8a63', '#7cc08a'], ember: ['#b23f1c', '#e8692c', '#f7a552'], gold: ['#b06f16', '#e6a92f', '#ffe08a'], wood: ['#5d3b2c', '#8f6243', '#bf9063'],
  button: ['#e0642a', '#f07a3a', '#fbb06a'], sand: ['#b98a5a', '#dcb67f', '#f2dcae'], cream: ['#c9b48c', '#ece0c0', '#fffaf0'], snow: ['#8fa8d8', '#cfdcf2', '#ffffff'], slate: ['#3a3f63', '#5f678f', '#8f98bd'],
};

/** The color of each place: its age on the card, and its piece of the road. */
export const colorOf = { start: 'coral', child: 'green', shed: 'red', shop: 'ochre', hack: 'violet', finland: 'blue', run: 'rose', pure: 'teal', redo: 'fir', top: 'ember' };

/** The paint under the small drawings, a few strokes in the colors of the place, on the field of 64 x 64 of drawings.js: pigment, width of the brush, one or more lines. */
const views = {
  start: [['sand', 7, 'M4 60H60'], ['wood', 5, 'M20 60V12M44 60V12'], ['cream', 11, 'M9 21H56M8 31H56'], ['ember', 10, 'M13 47H50']],
  child: [['cream', 12, 'M14 8V61M25 8V61M35 8V61'], ['ochre', 8, 'M54 5L29 48']],
  shed: [['red', 11, 'M11 33V61M21 24V61M32 16V61M43 24V61M53 33V61'], ['slate', 6, 'M1 31L32 8M31 8L63 31']],
  shop: [['ochre', 12, 'M14 12V61M25 12V61M36 12V61M49 12V61'], ['slate', 12, 'M15 48H34'], ['ember', 9, 'M12 23L10 36M30 23V36M47 23L49 36'], ['cream', 9, 'M21 23L20 36M38 23L39 36']],
  hack: [['wood', 7, 'M32 38V61'], ['violet', 10, 'M5 15H59M5 23H59M5 31H59'], ['gold', 7, 'M14 23H22M28 23H36M42 23H50']],
  finland: [['snow', 7, 'M1 61H63'], ['slate', 13, 'M28 34V60M38 24V60M48 34V60'], ['ochre', 14, 'M12 42V60'], ['ember', 7, 'M20 34L38 5M38 5L56 34'], ['snow', 4, 'M2 46L12 35M12 35L22 46']],
  run: [['blue', 9, 'M21 3L30 22M43 3L34 22'], ['gold', 17, 'M32 33a9 9 0 1 0 .1 0a9 9 0 0 0 -9 9']],
  pure: [['snow', 10, 'M32 7V26'], ['teal', 11, 'M18 45H46M13 55H51']],
  redo: [['slate', 9, 'M3 52H61'], ['ochre', 11, 'M17 19V48M28 19V48'], ['wood', 6, 'M12 17H43'], ['sand', 8, 'M43 31V48M50 31V48']],
  top: [['snow', 8, 'M5 60H59'], ['cream', 12, 'M32 24V57'], ['ember', 9, 'M26 34H38M25 49H39'], ['gold', 9, 'M32 14V24'], ['gold', 5, 'M24 19L4 14M40 19L60 14'], ['ember', 7, 'M25 13H39']],
};

/** All colors of a place, for its houses on the map. */
export const colorsOf = id => views[id].map(([pigment]) => pigment);

/** The strokes under the drawing of a place. size: how large its field is, in CSS pixels. shift: where its corner lies. */
export const view = (id, size, shift) => views[id].flatMap(([pigment, width, lines], i) =>
  lines.split(/(?=M)/).map((line, k) => pull(line, width, pigments[pigment], { seed: id.length * 40 + i * 9 + k, dry: .35, scale: size / 64, shift })));

/** Paints the drawing of a place on its canvas. time: how many milliseconds the hand takes, 0 for at once. */
export const paintView = (canvas, id, time = 0) => paint(fresh(canvas), view(id, canvas.clientWidth), time);

/** Paints a button: one broad stroke from left to right. With a time, a button that has its paint already gets a second coat. Its letters are ink. */
export function paintButton(canvas, time = 0) {
  const { clientWidth: width, clientHeight: height, parentElement: button } = canvas, broad = height * .98, again = time && 'painted' in button.dataset;
  button.dataset.painted = '';
  const stroke = pull(`M${broad * .08} ${height * .52}C${width * .3} ${height * .46} ${width * .6} ${height * .53} ${width - broad * .1} ${height * .48}`, broad, pigments.button, { seed: again ? 40 : 12, dry: .55 });
  return paint(again ? canvas.getContext('2d') : fresh(canvas), [stroke], time);
}

/**
 * The uneven edge where a picture ends and the paper begins, as flat paint in the color of the paper.
 * It fills the canvas from one side: 'left', 'right', 'top' or 'bottom'. color(share): the paper may have another color farther along the edge.
 */
export function paintEdge(ctx, side, width, height, color, seed = 1) {
  const upright = side === 'left' || side === 'right', long = upright ? height : width, deep = upright ? width : height, far = side === 'right' || side === 'bottom';
  const at = (along, into) => { const d = far ? deep - into : into; return upright ? `${d} ${along}` : `${along} ${d}`; };
  const strokes = [];
  let roll = seed * 7919 % 233280;
  const some = (low, high) => { roll = (roll * 9301 + 49297) % 233280; return low + roll / 233280 * (high - low); };
  // short pulls from the paper into the picture, side by side, and a long one now and then along the edge
  for (let along = 0; along < long; ) {
    const broad = deep * some(.8, 1.9), into = deep * some(.35, 1.05);
    strokes.push(pull(`M${at(along + broad * .4, -deep)}L${at(along + broad * .4 + some(-.2, .2) * deep, into)}`, broad, [color(along / long)], { seed: strokes.length + seed, dry: .5 }));
    along += broad * .72;
  }
  paint(ctx, strokes);
}
