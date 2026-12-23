// How each material is painted. Plain data: painter.js uses it in the background worker, so nothing here needs three.js.

/** Where each kind of brush stroke starts in the atlas (see brushes.js). Every kind has four variants: add 0 to 3. */
export const BRUSH = { long: 0, loaded: 4, soft: 8, dry: 12, dab: 16, knife: 20, flick: 24, drop: 28 };

const { long, loaded, soft, dry, dab, knife } = BRUSH;

/**
 * One layer of strokes. width and length in meters. cover: how often the surface is covered. brushes: which ones to pick from.
 * turn: how crooked (radians). hue, value: how much the color wanders. over: how far a stroke may reach past the edge, as a share of its length.
 */
const layer = (width, length, cover, brushes, more = {}) => ({ width, length, cover, brushes, turn: .05, hue: .10, value: .07, over: .05, ...more });

/**
 * along: which way the strokes run. 'down' the slope, 'long' the longest side of the face, 'level' sideways.
 * pitch: the width of a board or the height of a course, in meters. layers: from the first, large strokes to the last, small ones.
 * accents: colors that are mixed into a few strokes.
 */
const HOW = {
  plain: { along: 'long', accents: ['#8f7fb8', '#d89a6a'],
    layers: [layer(.22, .8, 1.15, [long, loaded, soft], { turn: .06 }), layer(.09, .4, .3, [dry, long], { value: .16, hue: .2 })] },
  wood: { along: 'long', accents: ['#8a5a6a', '#c98a5a'],
    layers: [layer(.16, 1.1, 1.3, [loaded, long], { over: .04 }), layer(.05, .5, .35, [dry, long], { value: .16 })] },
  boards: { along: 'down', pitch: .17, accents: ['#6d2f4a', '#d9702e', '#3f3a72'],
    layers: [layer(.175, 1.35, 1.25, [long, loaded], { turn: .012, value: .10 }), layer(.12, .8, .55, [dry, long], { turn: .02, hue: .16, value: .16 }), layer(.04, .7, .30, [dry], { turn: .01, value: .30, hue: .2 })] },
  plaster: { along: 'long', accents: ['#d9a48e', '#8f8fc0'],
    layers: [layer(.34, .95, 1.4, [knife, long, soft], { turn: .5, value: .05 }), layer(.16, .5, .5, [dry, knife], { turn: .9, hue: .2, value: .09 })] },
  brick: { along: 'level', pitch: .085, accents: ['#5d3a5e', '#d8885a'],
    layers: [layer(.08, .22, 1.15, [dab, loaded], { turn: .03, hue: .18, value: .13 })] },
  stone: { along: 'level', pitch: .24, accents: ['#7a6aa6', '#c79a86', '#5b6b8e'],
    layers: [layer(.25, .42, 1.25, [knife, dab, loaded], { turn: .06, hue: .20, value: .13 }), layer(.10, .26, .40, [dry, knife], { turn: .4, hue: .3, value: .2 })] },
  metal: { along: 'long', accents: ['#6a78b8'],
    layers: [layer(.14, .9, 1.0, [soft, knife], { value: .10 })] },
  snow: { along: 'down', accents: ['#ffe3d2', '#cdd3f7', '#f6d9ea'],
    layers: [layer(.34, 1.15, 1.35, [soft, loaded, knife], { turn: .10, hue: .02, value: .025, over: .10 }), layer(.17, .62, .65, [soft, long], { turn: .16, value: .04, over: .12 }), layer(.07, .34, .16, [dab, loaded], { turn: .3, value: .06, over: .1 })] },
  cloth: { along: 'down', accents: ['#ffd29a'],
    layers: [layer(.16, .6, 1.2, [soft, long], { over: .04 })] },
  leaf: { along: 'down', accents: ['#c9b24a', '#31566a'],
    layers: [layer(.12, .3, 1.5, [dab, long], { turn: .5, hue: .3, value: .16, over: .2 })] },
  carpaint: { along: 'long', accents: ['#3a4a86'],
    layers: [layer(.20, 1.7, .9, [soft, loaded], { turn: .02, value: .06, over: .02 }), layer(.05, 1.1, .22, [long, dry], { turn: .015, value: .4, over: .02 })] },
  shingle: { along: 'down', pitch: .20, accents: ['#6a4f86', '#9a6a5a'],
    layers: [layer(.20, .55, 1.3, [loaded, knife], { turn: .05, hue: .2, value: .12 }), layer(.10, .3, .4, [dry], { value: .2 })] },
  cobble: { along: 'level', pitch: .20, accents: ['#7f7ab0', '#c79a86'],
    layers: [layer(.19, .26, 1.2, [dab, knife], { turn: .15, hue: .2, value: .14 })] },
  ice: { along: 'down', accents: ['#ffffff'],
    layers: [layer(.08, .4, .8, [long, loaded], { value: .1 })] },
  led: { along: 'long', accents: ['#fff2c0'],
    layers: [layer(.10, .3, .8, [loaded, dab], { value: .05 })] },
};

/** The same by material number, as in art/kit.py. Glass (10) is left to windows.js and to the car. */
export const GLASS = 10, SNOW = 7;
export const MATERIALS = ['plain', 'wood', 'boards', 'plaster', 'brick', 'stone', 'metal', 'snow', 'cloth', 'leaf', 'glass', 'carpaint', 'shingle', 'cobble', 'ice', 'led'].map(name => HOW[name] ?? HOW.plain);
