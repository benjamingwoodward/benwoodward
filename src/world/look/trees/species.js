// Which plants there are: a few individuals of each kind, painted once when the first copy is needed.
import { bare, birch, thicket } from './birches.js';
import { bush, oak } from './broadleaf.js';
import { juniper, pine, spruce } from './conifers.js';
import { fern, grass, heather, hollyhock, parsley, reeds, spire, stalks, sunflower } from './meadow.js';

/* Per individual: its dress (see dress.js) and how it is painted. */
export const SPECIES = {
  spruce: [                                            // two of the forest, a stout one, two young ones, an old one that lost its lower branches
    ['spruce', () => spruce(3, { height: 7.6, wide: .145 })],
    ['spruce', () => spruce(11, { height: 9.2, wide: .115, foot: .8, droop: .8, gaps: .22, lean: -.03 })],
    ['spruce', () => spruce(23, { height: 6.4, wide: .20, foot: .15, droop: .35, gaps: .06, load: 1 })],
    ['spruce', () => spruce(41, { height: 2.6, wide: .24, foot: .06, droop: .05, gaps: .05 })],
    ['spruce', () => spruce(58, { height: 5.0, wide: .17, foot: .2, droop: .5, gaps: .16, load: .9, lean: .05 })],
    ['spruce', () => spruce(77, { height: 8.4, wide: .13, foot: 1.9, droop: .7, gaps: .34, load: .6, lean: .04 })],
  ],
  pine: [
    ['pine', () => pine(5)],
    ['pine', () => pine(17, { height: 7.4, bare: .42, wide: .28, flat: .9, lean: .16, limbs: 11 })],
    ['pine', () => pine(29, { height: 9.4, bare: .56, wide: .18, flat: .3, lean: -.04, limbs: 14 })],
    ['pine', () => pine(37, { height: 4.2, bare: .18, wide: .30, flat: .1, limbs: 10 })],
  ],
  birch: [
    ['birch', () => birch(2)],
    ['birch', () => birch(9, { height: 6.2, stems: 3, spread: .24, wide: .23 })],
    ['birch', () => birch(14, { height: 7.6, stems: 2, spread: .14, wide: .22, first: .26 })],
    ['birch', () => birch(33, { height: 4.2, wide: .25, first: .14 })],
  ],
  bare: [                                              // birches, alders, a rowan with its berries
    ['bare', () => bare(4)],
    ['bare', () => bare(12, { height: 5.8, stems: 3, spread: .24, wide: .23 })],
    ['bare', () => bare(21, { height: 7.2, stems: 2, spread: .14, wide: .21, first: .28 })],
    ['alder', () => bare(28, { height: 5.6, stems: 3, spread: .30, wide: .24, white: false, upright: .6 })],
    ['alder', () => bare(35, { height: 7, wide: .23, first: .3, white: false, upright: .7 })],
    ['alder', () => bare(46, { height: 4.2, stems: 3, spread: .26, wide: .30, first: .3, white: false, upright: .5, fruit: 34 })],
  ],
  oak: [                                               // oaks and maples, then two apple trees
    ['oak', () => oak(6)],
    ['oak', () => oak(15, { height: 6.6, wide: .38, fork: .3, heads: 20, lean: -.08 })],
    ['oak', () => oak(27, { height: 4.8, wide: .50, heads: 15, lean: .14, gaps: .2 })],
    ['apple', () => oak(38, { height: 3.6, wide: .50, fork: .26, heads: 14, lean: .16, leaf: .28, flowers: .75 })],
    ['apple', () => oak(44, { height: 3.0, wide: .54, fork: .28, heads: 12, lean: -.12, leaf: .28, flowers: .75, gaps: .2 })],
  ],
  juniper: [['juniper', () => juniper(3)], ['juniper', () => juniper(8, { height: 1.1, wide: .5, flames: 6 })], ['juniper', () => juniper(13, { height: 2.3, wide: .20, flames: 3 })]],
  sapling: [['spruce', () => spruce(64, { height: 1.5, wide: .30, foot: .04, droop: 0, gaps: 0 })], ['spruce', () => spruce(71, { height: .95, wide: .36, foot: .03, droop: 0, gaps: 0 })]],
  bush: [['bush', () => bush(3)], ['bush', () => bush(9, { height: 1.9, wide: .46, heads: 9 })], ['bush', () => bush(16, { height: 1, wide: .8, heads: 7 })]],
  rose: [['rose', () => bush(5, { height: 1.3, wide: .6, flowers: .45, leaf: .2 })], ['rose', () => bush(12, { height: 1, wide: .75, flowers: .45, leaf: .2 })]],
  thicket: [['thicket', () => thicket(2)], ['thicket', () => thicket(7, { height: 1.1, wide: .6, rods: 12 })]],
  grass: [['meadow', () => grass(4)], ['meadow', () => grass(10, { height: .95, wide: .24, blades: 18, heads: .7 })], ['meadow', () => grass(19, { height: .6, wide: .42, blades: 26, heads: .3 })]],
  parsley: [['meadow', () => parsley(6)], ['meadow', () => parsley(13, { height: .8, stems: 6, wide: .4 })]],
  lupin: [['lupin', () => spire(3)], ['lupin', () => spire(8, { height: .7, stems: 7, wide: .42 })]],
  fireweed: [['fireweed', () => spire(5, { height: 1.25, stems: 6, wide: .36, slim: true })], ['fireweed', () => spire(12, { height: 1, stems: 9, wide: .5, slim: true })]],
  reeds: [['meadow', () => reeds(3)], ['meadow', () => reeds(9, { height: 1.9, wide: .6, stems: 22, plume: true })], ['meadow', () => reeds(14, { height: 1.2, wide: .7, stems: 16 })]],
  fern: [['meadow', () => fern(2)], ['meadow', () => fern(11, { height: .45, wide: .65, fronds: 11 })]],
  sunflower: [['sunflower', () => sunflower(4)], ['sunflower', () => sunflower(15, { height: 2.1, stalks: 2 })]],
  hollyhock: [['hollyhock', () => hollyhock(3)], ['hollyhock', () => hollyhock(10, { height: 1.6, stalks: 5 })]],
  heather: [['heather', () => heather(1)], ['heather', () => heather(2, { height: .28, wide: .7 })]],
  stalks: [['meadow', () => stalks(5)], ['meadow', () => stalks(12, { height: .9, many: 7, wide: .22 })]],
};

const painted = {};
/** Individual n of a kind: { plant, dress }. */
export function plantOf(kind, n) {
  const k = n % SPECIES[kind].length, [dress, paint] = SPECIES[kind][k];
  return painted[kind + k] ??= { plant: paint(), dress, id: kind + k };
}
