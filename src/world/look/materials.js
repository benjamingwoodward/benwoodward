// How each material is painted. Plain data: painter.js uses it in the background worker, so nothing here needs three.js.

/** The atlas of brush strokes (see brushes.js): how many it holds side by side and one above the other. */
export const COLUMNS = 4, ROWS = 8;
/** How large one tile of the coat of paint is that lies under the strokes, in meters. */
export const TILE = 3.2;
/** A corner knows its place on that coat in whole numbers, so many to a meter: they take half the room, and reach from one side of the island to the other. */
export const PLACES = 150;
/** Where each kind of stroke starts in the atlas. Every kind has four variants: add 0 to 3. */
export const BRUSH = { long: 0, loaded: 4, soft: 8, dry: 12, dab: 16, knife: 20, flick: 24, drop: 28 };

const { long, loaded, soft, dry, dab, knife } = BRUSH;

/**
 * One layer of strokes. width and length in meters. cover: how often the surface is covered. brushes: which ones to pick from.
 * turn: how crooked (radians). hue, value: how much the color wanders. over: how far a stroke may reach past the edge, as a share of its length.
 */
const layer = (width, length, cover, brushes, more = {}) => ({ width, length, cover, brushes, turn: .05, hue: .10, value: .07, over: .05, ...more });

/** Meters. What is narrower than this gets no strokes of its own: lamps, frames, rails and everything on a table stay clear, the underpainting is enough for them. */
export const SMALL = .30;

/**
 * The underpainting already tells everything, so these are few and long strokes, where a painter would put a second touch: on large planes and along their edges.
 * along: which way the strokes run. 'down' the slope, 'long' the longest side of the face, 'level' sideways.
 * pitch: the width of a board or the height of a course, in meters. layers: from the first, large strokes to the last, small ones.
 * rim: a layer that runs along the outline of the face, on corners, ridges and eaves. accents: colors that are mixed into a few strokes.
 * large, broad: a face with more square meters than `large` is painted in the way of `broad`, a big sheet of paper for example.
 * rough: the same for rocks, see howOf.
 */
const HOW = {
  plain: { along: 'long', accents: ['#8f7fb8', '#d89a6a'], large: 7, rim: layer(.10, 1.3, .40, [long, loaded], { light: 1.08 }),
    layers: [layer(.24, 1.4, .55, [long, loaded, soft])],
    broad: { along: 'long', accents: ['#8f8fc0'], rim: layer(.12, 1.4, .40, [long, soft], { light: 1.05 }), layers: [layer(.50, 1.3, .80, [knife, soft], { cross: 1.0, hue: .025, value: .03, over: .01 }), layer(.28, .8, .16, [dry, knife], { cross: 1.3, hue: .08, value: .05, over: .01 })] } },
  wood: { along: 'long', accents: ['#8a5a6a', '#c98a5a'], rim: layer(.09, 1.5, .40, [long, loaded], { light: 1.10 }),
    layers: [layer(.18, 1.7, .55, [loaded, long], { over: .04 })] },
  boards: { along: 'down', pitch: .17, accents: ['#6d2f4a', '#d9702e', '#3f3a72'], rim: layer(.10, 1.6, .55, [long, loaded], { light: 1.12 }),
    layers: [layer(.175, 1.9, .55, [long, loaded], { turn: .012, value: .10 }), layer(.10, 1.1, .12, [dry, long], { turn: .02, hue: .16, value: .16 })] },
  plaster: { along: 'long', accents: ['#d9a48e', '#8f8fc0'], rim: layer(.12, 1.4, .45, [long, soft], { light: 1.05 }),
    layers: [layer(.36, 1.35, .60, [knife, long, soft], { turn: .35, value: .05 }), layer(.17, .7, .14, [dry, knife], { turn: .7, hue: .18, value: .08 })] },
  brick: { along: 'level', accents: ['#5d3a5e', '#d8885a'], rim: layer(.10, 1.1, .40, [long, loaded], { light: 1.08 }),
    layers: [layer(.16, .85, .45, [dry, long, loaded], { turn: .03, hue: .16, value: .11 })] },
  stone: { along: 'level', pitch: .24, accents: ['#7a6aa6', '#c79a86', '#5b6b8e'], rim: layer(.14, 1.0, .40, [loaded, knife], { light: 1.10 }),
    layers: [layer(.26, .75, .60, [knife], { turn: .06, hue: .18, value: .10 })],
    // rocks: short broad slabs of the palette knife, never longer than twice their width
    rough: { along: 'down', accents: ['#7a6aa6', '#c79a86', '#5b6b8e'], rim: layer(.16, .9, .40, [knife], { light: 1.12 }),
      layers: [layer(.50, 1.5, .85, [knife, loaded, long], { turn: .22, hue: .08, value: .05, over: .30 }), layer(.30, 1.0, .25, [knife], { turn: .3, hue: .12, value: .08, over: .2 })] } },
  metal: { along: 'long', accents: ['#6a78b8'],
    layers: [layer(.20, 1.5, .50, [soft, knife], { value: .08 })] },
  snow: { along: 'down', accents: ['#ffe3d2', '#cdd3f7', '#f6d9ea'], rim: layer(.16, 1.0, .50, [loaded, soft], { light: 1.03 }),
    layers: [layer(.36, 1.6, .80, [soft, loaded, knife], { turn: .10, hue: .02, value: .025, over: .08 }), layer(.17, .8, .20, [soft, long], { turn: .16, value: .04, over: .10 })] },
  cloth: { along: 'down', accents: ['#ffd29a'], large: 14, rim: layer(.09, 1.2, .40, [long, loaded], { light: 1.06 }),
    layers: [layer(.20, 1.1, .55, [soft, long], { over: .04 })],
    broad: { along: 'long', accents: [], layers: [layer(.46, 2.8, .90, [soft, long], { turn: .03, hue: .02, value: .035, over: .01 })] } },
  leaf: { along: 'down', accents: ['#c9b24a', '#31566a'],
    layers: [layer(.12, .34, 1.0, [dab, long], { turn: .5, hue: .3, value: .16, over: .2 })] },
  carpaint: { along: 'long', accents: ['#3a4a86'],
    layers: [layer(.20, 1.7, .45, [soft, loaded], { turn: .02, value: .06, over: .02 })] },
  shingle: { along: 'down', pitch: .20, accents: ['#6a4f86', '#9a6a5a'], rim: layer(.13, 1.4, .60, [loaded, long], { light: 1.12 }),
    layers: [layer(.21, 1.05, .60, [loaded, knife, long], { turn: .05, hue: .18, value: .11 })] },
  cobble: { along: 'level', pitch: .20, accents: ['#7f7ab0', '#c79a86'],
    layers: [layer(.20, .42, .60, [dab, knife], { turn: .15, hue: .2, value: .14 })] },
  ice: { along: 'down', accents: ['#ffffff'],
    layers: [layer(.14, .9, .45, [long, loaded], { value: .08 })] },
  led: { along: 'long', accents: [], layers: [] },     // what shines is clearest without strokes
  // people: a fine brush that follows the fall of the cloth, down to the width of an arm. as: strokes know no materials beyond 15, so these count as cloth
  figure: { along: 'down', accents: ['#ffd29a', '#8f7cc0'], least: .045, as: 8, rim: layer(.026, .20, .72, [long, loaded], { light: 1.08, over: 0 }),
    layers: [layer(.044, .19, .80, [long, soft, loaded], { turn: .10, hue: .08, value: .09, over: 0 }), layer(.024, .10, .16, [dab, dry], { turn: .3, hue: .14, value: .12, over: 0 })] },
  sign: { along: 'long', accents: [], layers: [] },    // letters: their shape stays as it is, and the underpainting alone gives them brush marks
};

/** The same by material number, as in art/kit.py. Glass (10) is left to windows.js and to the car. */
export const METAL = 6, SNOW = 7, GLASS = 10, SIGN = 16, FIGURE = 17;
/** People get more of the sky than they would in truth, or a face in the shade of a house is only a dark spot: light = light * the first + the second. */
export const NOTICED = [1.1, .28];
export const MATERIALS = ['plain', 'wood', 'boards', 'plaster', 'brick', 'stone', 'metal', 'snow', 'cloth',
  'leaf', 'glass', 'carpaint', 'shingle', 'cobble', 'ice', 'led', 'sign', 'figure'].map(name => HOW[name] ?? HOW.plain);

/**
 * The car is different: only planes that look up (mean normal above `up`) and are larger than `least` square meters get a few long strokes, and that is the roof.
 * Strokes are flat, so over the curved hood and the narrow edges they would hang in the air. The underpainting carries the rest: doors, lamps and wheels stay crisp.
 */
export const CAR = MATERIALS.map((how, number) => number === 11
  ? { along: 'long', accents: [], up: .55, least: 2, layers: [layer(.22, 1.5, .7, [loaded, long], { turn: .01, hue: .02, value: .02, over: 0 })] }
  : { ...how, layers: [], rim: null });
const ROCKS = MATERIALS.map(how => how.rough ?? how);

/** How the materials of a place are painted. */
export const tableOf = place => (place === 'defender' ? CAR : place === 'rock' ? ROCKS : MATERIALS);

/** How one face is painted. area: its square meters. up: how far it looks up, -1 to 1. Walls are upright and floors are level, so a stone face that leans is a rock. */
export function howOf(table, material, area, up) {
  const how = table[material] ?? table[0];
  if (area > (how.large ?? Infinity)) return how.broad;
  return how.rough && Math.abs(up) > .004 && Math.abs(up) < .97 ? how.rough : how;
}
