// What comes down from a tree when the car bumps into it or somebody shakes it: what this tree carries, in the colors it wears. A spruce loses snow in winter
// and needles in summer, an oak loses green leaves or golden ones.
import { crownAt } from '../../solids.js';
import { dressTable, TONE } from '../trees/dress.js';
import { plantsOf } from '../trees/planting.js';
import { any, COLORS } from './spray.js';

const { atan2, cos, floor, hypot, max, random, round, sin, sqrt } = Math;
const LATE = .5;                                       // seconds until the last of it comes off
const SIDE = 1.8;                                      // radians to the left and to the right of whoever looks. What falls behind the tree nobody sees
const LESS = .6, LEAST = .3;                           // every time a tree has less to give than before, but never nothing
const SHARES = TONE.grass + 1;                         // the column of the table of dresses that says how much there is of leaves, flowers and snow

/** flies: a kind from spray.js. count: strokes. out: how fast they leave the tree, in m/s. wears: their colors, as columns of the table of dresses. */
const SNOW = { flies: 'veil', count: 40, out: .5 }, FROST = { ...SNOW, count: 14 }, DROPS = { flies: 'water', count: 10, out: .3 };
const LEAVES = { flies: 'foliage', count: 34, out: 1, wears: [TONE.light, TONE.warm, TONE.leaf] }, NEEDLES = { flies: 'needle', count: 44, out: .9, wears: [TONE.light, TONE.warm] };

/** Returns a function that shakes a tree, one of the solids (see ../../solids.js). spray: see spray.js */
export function makeShaken({ stage }, spray) {
  const { data, width } = dressTable(), cell = (row, column) => data.subarray((row * width + column) * 4, (row * width + column) * 4 + 3), left = new WeakMap();

  /** The tree as it is painted: its kind, its height and its dress for the season. Only the solid is known, so this looks for the spot where it stands. */
  const plantOf = ({ place, x, z }) => {
    // Trees added along the drive can have a collision trunk without a planting record.
    const spots = stage.known.find(other => other.name === place)?.spots;
    const spot = spots?.find(({ id, p }) => id.startsWith('tree_') && hypot(p.x - x, p.z - z) < .1);
    return spot && plantsOf({ name: place, spots: [spot] }, stage.ground)[0];
  };
  const loadOf = (kind, row) => {
    const [, , snow] = cell(row, SHARES), bare = kind === 'bare';                         // from 0 to 255
    if (snow > 127) return bare ? FROST : SNOW;
    if (bare) return DROPS;                            // the snow has just melted
    return kind === 'spruce' || kind === 'pine' ? NEEDLES : LEAVES;
  };

  return tree => {
    const plant = plantOf(tree), much = left.get(tree) ?? 1;
    if (!plant) return;
    left.set(tree, max(much * LESS, LEAST));
    const { x, y, z, high, kind, dress } = plant, eye = stage.camera.position, shape = { ...tree, h: high, top: y + high, crown: tree.crown * high / tree.h }, toEye = atan2(eye.z - z, eye.x - x);
    for (let i = spray.share(loadOf(kind, round(dress)).count * much); i > 0; i--) {
      const row = floor(dress + random()), { flies, out, wears } = loadOf(kind, row);     // a dress of 1.3 is the second one, with 30% of the third
      const up = y + high * (tree.cone ? 1 - .9 * sqrt(random()) : .3 + .55 * random()), a = toEye + (random() * 2 - 1) * SIDE, far = crownAt(shape, up) * (.75 + .3 * random()), v = out * (.4 + .8 * random());
      spray.put(flies, x + cos(a) * far, up, z + sin(a) * far, cos(a) * v, 0, sin(a) * v, wears ? cell(row, any(wears)) : any(COLORS[flies]), random() * LATE);
    }
  };
}
