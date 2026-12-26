// Which plants there are: a few individuals of each kind, painted once when the first copy is needed.
import { bare, thicket } from './bare.js';
import { birch } from './birches.js';
import { bush, oak } from './broadleaf.js';
import { juniper, pine, spruce } from './conifers.js';
import { mesquite, palm, poplar } from './south.js';
import { hollyhock, sunflower } from './garden.js';
import { fern, grass, heather, parsley, reeds, spire, stalks } from './meadow.js';
import { withCrowns } from '../drawing/clouds.js';

/* Per individual: its dress (see dress.js), its height in meters, and how it is painted. */
export const SPECIES = {
  spruce: [                                            // two of the forest, a stout one, two young ones, an old one that lost its lower branches
    ['spruce', 7.6, height => spruce(3, { height, wide: .145 })],
    ['spruce', 9.2, height => spruce(11, { height, wide: .115, foot: .45, droop: .8, gaps: .22, lean: -.03 })],
    ['spruce', 6.4, height => spruce(23, { height, wide: .20, foot: .15, droop: .35, gaps: .06, load: 1 })],
    ['spruce', 2.6, height => spruce(41, { height, wide: .24, foot: .06, droop: .05, gaps: .05 })],
    ['spruce', 5, height => spruce(58, { height, wide: .17, foot: .2, droop: .5, gaps: .16, load: .9, lean: .05 })],
    ['spruce', 8.4, height => spruce(77, { height, wide: .13, foot: 1, droop: .7, gaps: .34, load: .6, lean: .04 })],
  ],
  pine: [
    ['pine', 8.2, height => pine(5, { height })],
    ['pine', 7.4, height => pine(17, { height, bare: .42, wide: .28, flat: .9, lean: .16, limbs: 11 })],
    ['pine', 9.4, height => pine(29, { height, bare: .56, wide: .18, flat: .3, lean: -.04, limbs: 14 })],
    ['pine', 4.2, height => pine(37, { height, bare: .18, wide: .30, flat: .1, limbs: 10 })],
  ],
  birch: [
    ['birch', 6.8, height => birch(2, { height })],
    ['birch', 6.2, height => birch(9, { height, stems: 3, spread: .24, wide: .23 })],
    ['birch', 7.6, height => birch(14, { height, stems: 2, spread: .14, wide: .22, first: .32 })],
    ['birch', 4.2, height => birch(33, { height, wide: .25, first: .14 })],
  ],
  bare: [                                              // birches, alders, a rowan with its berries
    ['bare', 6.4, height => bare(4, { height })],
    ['bare', 5.8, height => bare(12, { height, stems: 3, spread: .24, wide: .23 })],
    ['bare', 7.2, height => bare(21, { height, stems: 2, spread: .14, wide: .21, first: .28 })],
    ['alder', 5.6, height => bare(28, { height, stems: 3, spread: .30, wide: .24, white: false, upright: .6 })],
    ['alder', 7, height => bare(35, { height, wide: .23, first: .3, white: false, upright: .7 })],
    ['alder', 4.2, height => bare(46, { height, stems: 3, spread: .26, wide: .30, first: .3, white: false, upright: .5, fruit: 34 })],
  ],
  oak: [                                               // oaks and maples, then two apple trees
    ['oak', 5.8, height => oak(6, { height })],
    ['oak', 6.6, height => oak(15, { height, wide: .37, fork: .3, heads: 24, lean: -.08 })],
    ['oak', 4.8, height => oak(27, { height, wide: .50, heads: 22, lean: .16, gaps: .2 })],
    ['apple', 3.6, height => oak(38, { height, wide: .50, fork: .28, heads: 17, lean: .18, leaf: .32, flowers: .7 })],
    ['apple', 3, height => oak(44, { height, wide: .54, fork: .3, heads: 14, lean: -.16, leaf: .32, flowers: .7, gaps: .2 })],
  ],
  palm: [['palm', 6.8, height => palm(3, { height })], ['palm', 7.8, height => palm(12, { height, lean: .24 })], ['palm', 5.6, height => palm(21, { height, lean: -.08, fronds: 13, long: .38 })]],
  poplar: [['poplar', 7.6, height => poplar(4, { height })], ['poplar', 8.8, height => poplar(9, { height, wide: .105 })], ['poplar', 6.4, height => poplar(17, { height, wide: .13 })]],
  mesquite: [['mesquite', 3.5, height => mesquite(5, { height })], ['mesquite', 4.1, height => mesquite(14, { height, lean: -.22, wide: .58 })], ['mesquite', 2.8, height => mesquite(23, { height, heads: 14, wide: .74 })]],
  juniper: [['juniper', 1.7, height => juniper(3, { height })], ['juniper', 1.1, height => juniper(8, { height, wide: .5, flames: 6 })], ['juniper', 2.3, height => juniper(13, { height, wide: .20, flames: 3 })]],
  sapling: [['spruce', 1.5, height => spruce(64, { height, wide: .30, foot: .04, droop: 0, gaps: 0 })], ['spruce', 0.95, height => spruce(71, { height, wide: .36, foot: .03, droop: 0, gaps: 0 })]],
  bush: [['bush', 1.4, height => bush(3, { height })], ['bush', 1.9, height => bush(9, { height, wide: .46, heads: 9 })], ['bush', 1, height => bush(16, { height, wide: .8, heads: 7 })]],
  rose: [['rose', 1.3, height => bush(5, { height, wide: .6, flowers: .45, leaf: .2 })], ['rose', 1, height => bush(12, { height, wide: .75, flowers: .45, leaf: .2 })]],
  thicket: [['thicket', 1.5, height => thicket(2, { height })], ['thicket', 1.1, height => thicket(7, { height, wide: .6, rods: 12 })]],
  grass: [['meadow', 0.75, height => grass(4, { height })], ['meadow', 0.95, height => grass(10, { height, wide: .24, blades: 18, heads: .7 })], ['meadow', 0.6, height => grass(19, { height, wide: .42, blades: 26, heads: .3 })]],
  parsley: [['meadow', 1, height => parsley(6, { height })], ['meadow', 0.8, height => parsley(13, { height, stems: 6, wide: .4 })]],
  lupin: [['lupin', 0.85, height => spire(3, { height })], ['lupin', 0.7, height => spire(8, { height, stems: 7, wide: .42 })]],
  fireweed: [['fireweed', 1.25, height => spire(5, { height, stems: 6, wide: .36, slim: true })], ['fireweed', 1, height => spire(12, { height, stems: 9, wide: .5, slim: true })]],
  reeds: [['meadow', 1.6, height => reeds(3, { height })], ['meadow', 1.9, height => reeds(9, { height, wide: .6, stems: 22, plume: true })], ['meadow', 1.2, height => reeds(14, { height, wide: .7, stems: 16 })]],
  fern: [['meadow', 0.6, height => fern(2, { height })], ['meadow', 0.45, height => fern(11, { height, wide: .65, fronds: 11 })]],
  sunflower: [['sunflower', 1.8, height => sunflower(4, { height })], ['sunflower', 2.1, height => sunflower(15, { height, stalks: 2 })]],
  hollyhock: [['hollyhock', 1.9, height => hollyhock(3, { height })], ['hollyhock', 1.6, height => hollyhock(10, { height, stalks: 5 })]],
  heather: [['heather', 0.34, height => heather(1, { height })], ['heather', 0.28, height => heather(2, { height, wide: .7 })]],
  stalks: [['meadow', 0.65, height => stalks(5, { height })], ['meadow', 0.9, height => stalks(12, { height, wide: .22, fans: 3, umbels: 5 })]],
};

/* The first so many of a kind stand anywhere. The others only where a spot asks for them. */
const COMMON = { oak: 3, bare: 3 }, CLOSE = .33;

/** The number of an individual for a spot. h: how tall it should be, if anybody cares. It is stretched a little, but a young tree does not become an old one. luck: 0 to 1. */
export function pick(kind, h, luck) {
  const all = SPECIES[kind].map(([, height], n) => ({ n, off: h ? Math.abs(Math.log(h / height)) : 0 })).slice(0, COMMON[kind]), least = Math.min(...all.map(({ off }) => off)), fit = all.filter(({ off }) => off <= Math.max(CLOSE, least));
  return fit[Math.floor(luck * fit.length)].n;
}

/** Paints individual n of a kind, with the outlines of its crown for the drawing. Returns plain arrays, see `finish` in plant.js. */
export const paintPlant = (kind, n) => { const [, height, paint] = SPECIES[kind][n]; return withCrowns(paint(height).finish(), kind); };
