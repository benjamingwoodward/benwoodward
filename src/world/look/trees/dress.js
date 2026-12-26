// The colors of plants. Every stroke of a plant only knows a column of this table; every copy picks a row, its dress for the season.
// So one painted birch can stand green at the shop, golden behind it, and half turned in between.

/** The columns. */
export const TONE = { woodDark: 0, wood: 1, woodLight: 2, mark: 3, deep: 4, leaf: 5, light: 6, warm: 7, cool: 8, flower: 9, flowerB: 10, snow: 11, frost: 12, litter: 13, litterB: 14, grass: 15 };

/* The other columns say how many strokes of a kind there are, 0 to 1: leaves, flowers, snow, litter on the ground, grass around the foot.
   sway: how much the plant gives way to the wind. shine: how much light comes through its leaves. low: how much it takes the light of the meadow it stands in
   instead of its own, because half of a tuft of grass would be black otherwise. */
const PARTS = { leaves: 1, flowers: 0, snow: 0, litter: 0, grass: 1, sway: 1, shine: .5, low: 0 }, HERB = { flowers: 1, low: .7 };

const GROUND = { spring: '#8f8048 #a08f56 #76a045', summer: '#8f8048 #a08f56 #628c3d', gold: '#e3a433 #c86f2a #96923f', rust: '#d8842f #a8502a #96923f', red: '#c8502a #8a2f2a #96923f', needles: '#7a5636 #94683c #5f8040' }, SNOW = '#f4f2f6 #d3dcf4';
const dress = (parts, ...colors) => ({ ...PARTS, ...parts, colors: colors.join(' ').split(' ') });

const CONE = { litter: 1, sway: .5, shine: .15 }, COLD = { snow: 1, litter: 0, grass: 0 }, BIRCH = '#4a3438 #b3adb4 #f1ece4 #2a2328', OAK = '#3f342e #6b5a4c #94816c #7d8a5a', APPLE = '#3c302e #6a5850 #92806f #7d8a5a';
/* In every list, neighbors blend: a copy with season 1.3 takes 30% of its strokes from the third dress. */
const DRESSES = {
  //          wood, dark to light, and marks    leaves: deep, leaf, light, warm, cool       flowers            snow   ground
  spruce: [                                            // green, in snow
    dress(CONE, '#3a2c28 #5d4a40 #86705e #a59a8c', '#12262a #24453a #4d6d3f #8a9a48 #2f5464', '#8a5a3a #6d4630', SNOW, GROUND.needles),
    dress({ ...CONE, ...COLD, sway: .4 }, '#33272e #54424a #7d6a72 #a59aa4', '#0d1c2a #17323a #2f4f4c #5d6f55 #27466a', '#7a5040 #5d3e34', SNOW, GROUND.needles),
  ],
  pine: [
    dress({ ...CONE, sway: .7 }, '#4a3630 #7d5f50 #a88a72 #cf7a3c', '#1a3530 #3b6044 #7a9446 #bcb857 #457274', '#8a5a3a #6d4630', SNOW, '#94663c #b07f48 #5f8040'),
    dress({ ...CONE, ...COLD, sway: .6 }, '#40303a #6c5250 #96796e #c2703f', '#112534 #28484e #4d6c5e #868c60 #3a6080', '#7a5040 #5d3e34', SNOW, '#94663c #b07f48 #5f8040'),
  ],
  birch: [                                             // spring, summer, gold, last leaves
    dress({ leaves: .85 }, BIRCH, '#4c6f30 #8bb042 #c6da5c #e2e678 #68a662', '#d9d08a #b9a25a', SNOW, GROUND.spring),
    dress({ litter: .25 }, BIRCH, '#2f5c48 #5f9440 #a2c250 #cdc858 #4f9484', '#b9a25a #9a8248', SNOW, GROUND.summer),
    dress({ litter: 1 }, BIRCH, '#a0641e #ecaa2a #fdd74a #f6922e #c2b23e', '#b9a25a #9a8248', SNOW, GROUND.gold),
    dress({ leaves: .4, litter: 1 }, BIRCH, '#74431f #c98328 #eab53c #d8652a #94803a', '#b9a25a #9a8248', SNOW, GROUND.gold),
  ],
  bare: [                                              // a birch without leaves: twigs of plum and wine, and frost. Then the first buds
    dress({ ...COLD, sway: .8, shine: 0 }, BIRCH, '#3a2a48 #5f4260 #9a7c96 #8a4a50 #6a70a8', '#c8402f #e2683a', '#f4f2f6 #e6e4f4', GROUND.summer),
    dress({ litter: 0, sway: .8, shine: .2 }, BIRCH, '#4a2c40 #7c4a54 #a98a5e #96534c #6f74a0', '#c8402f #e2683a', '#f4f2f6 #b4bc62', GROUND.summer),
  ],
  alder: [                                             // dark bark, and red berries on the rowan
    dress({ ...COLD, flowers: 1, sway: .8, shine: 0 }, '#2c2632 #4d4450 #7a7078 #1f1a24', '#2f2840 #4c3f58 #8a7c96 #6b4a4a #666e98', '#c8372c #e0602f', '#f4f2f6 #e6e4f4', GROUND.summer),
  ],
  thicket: [                                           // bare rods: red dogwood, golden willow, and a willow with catkins
    dress({ ...COLD, shine: 0 }, '#6a2a34 #9c3a38 #c65a44 #1f1a24', '#5a3040 #8a4048 #b8707a #a84a3c #7a6a98', '#c8372c #e0602f', '#f4f2f6 #e6e4f4', GROUND.summer),
    dress({ ...COLD, shine: 0 }, '#6a4a2a #a87434 #d2a04a #1f1a24', '#5a4438 #8f6c40 #c09a62 #b8803c #7a7494', '#c8372c #e0602f', '#f4f2f6 #e6e4f4', GROUND.summer),
    dress({ litter: 0, shine: .2 }, '#6a4a2a #a87434 #d2a04a #1f1a24', '#5f4a34 #94743c #c4a85a #b8803c #7a7494', '#c8372c #e0602f', '#f4f2f6 #f2edd2', GROUND.summer),
  ],
  oak: [                                               // spring, summer, amber, red
    dress({ leaves: .9, sway: .6 }, OAK, '#48662e #8aac42 #c2d458 #dcd870 #62985a', '#f2dce0 #e8b8c4', SNOW, GROUND.spring),
    dress({ litter: .25, sway: .6 }, OAK, '#2a553c #4c8238 #8fae46 #c0be50 #418070', '#b9a25a #9a8248', SNOW, GROUND.summer),
    dress({ litter: 1, sway: .6 }, OAK, '#8c4a1e #dc7a26 #f6a836 #fbcd50 #a8983a', '#b9a25a #9a8248', SNOW, GROUND.rust),
    dress({ leaves: .9, litter: 1, sway: .6 }, '#3a2f2c #66554a #8e7b69 #75804f', '#722828 #c8402a #ee7030 #f8a840 #8f4054', '#b9a25a #9a8248', SNOW, GROUND.red),
  ],
  apple: [                                             // in blossom, in leaf, with red apples
    dress({ leaves: .9, flowers: 1, sway: .6 }, APPLE, '#8f8a62 #dcb6b8 #f9e3e0 #fdf3e8 #b7a5c2', '#fdf5f2 #f3bccb', SNOW, '#f0dfe0 #e3b7c3 #76a045'),
    dress({ litter: .2, sway: .6 }, APPLE, '#305a40 #568842 #96b24e #c0bd5a #4a8670', '#d4d08a #b0ba5a', SNOW, GROUND.summer),
    dress({ flowers: .22, litter: .8, sway: .6 }, APPLE, '#4a4a24 #8a8a34 #c4a840 #e2b848 #6a7c40', '#d23a28 #e8703a', SNOW, GROUND.gold),
  ],
  bush: [                                              // white blossom, green, red and orange
    dress({ flowers: 1, sway: .7 }, APPLE, '#466a34 #7da646 #b8cf62 #d8d884 #6a9c70', '#fbf8ee #e9ecd2', SNOW, GROUND.spring),
    dress({ sway: .7 }, APPLE, '#2c563e #52863c #90b04c #bab954 #458270', '#d4d08a #b0ba5a', SNOW, GROUND.summer),
    dress({ litter: .8, sway: .7 }, APPLE, '#682c26 #b8482c #e07c34 #f2b44a #8e5c50', '#d23a28 #e8703a', SNOW, GROUND.red),
  ],
  rose: [                                              // pink flowers, then red hips
    dress({ flowers: .55, sway: .7 }, APPLE, '#244a34 #4a7c42 #86a650 #b0b45a #3f7a68', '#ef7fa2 #f7b9c8', SNOW, GROUND.summer),
    dress({ flowers: .3, litter: .6, sway: .7 }, APPLE, '#4f4a24 #92843a #c8a244 #e0b04c #6a7444', '#d23a28 #e8602f', SNOW, GROUND.gold),
  ],
  palm: [dress({ litter: 0, sway: .9, shine: .35 }, '#5a4a3e #8a7462 #b39c82 #6a5546', '#2a4f36 #4c8440 #8fb04c #bcb95a #3f7a68', '#d2a052 #a87a44', SNOW, GROUND.summer)],
  poplar: [dress({ litter: .2, sway: .8 }, '#3f362e #6b5d4c #94846c #7d8a5a', '#2a563a #4f8a3a #96b44a #c2c254 #43806c', '#b9a25a #9a8248', SNOW, GROUND.summer)],
  mesquite: [dress({ leaves: .75, litter: .15, sway: .8 }, '#2e2622 #57483c #806c58 #3a302a', '#4c5636 #7e8c4e #abb066 #ccbf74 #6c8268', '#d9c98a #b9a25a', SNOW, '#b99a5a #a07c44 #8a8a4a')],
  juniper: [
    dress({ ...CONE, sway: .4 }, '#3a2c28 #5d4a40 #86705e #a59a8c', '#142c30 #2c5148 #58784e #8f9e56 #3d6a78', '#33406a #4a5a8a', SNOW, GROUND.needles),
    dress({ ...CONE, ...COLD, sway: .3 }, '#33272e #54424a #7d6a72 #a59aa4', '#0f2030 #1f3b44 #3b5b56 #66785c #305274', '#33406a #4a5a8a', SNOW, GROUND.needles),
  ],
  meadow: [                                            // green, golden, straw in the snow: grass, ferns, parsley, reeds
    dress(HERB, '#6f7c44 #8a9a4e #cdbb7c #6a4630', '#467434 #74a640 #a8c856 #d2d47c #5c9462', '#fbf8ee #e4ebd0', SNOW, GROUND.spring),
    dress(HERB, '#80683a #a4884a #dcc284 #5d3c2a', '#6a5a2c #a88a3e #d4b454 #e8cc78 #8a7c48', '#cdb4a0 #a88a80', SNOW, GROUND.gold),
    dress({ ...HERB, snow: 1, grass: 0, shine: .2 }, '#5d4638 #84684c #c8a878 #4f362c', '#5a4a44 #967a58 #c4a476 #dcc494 #827c92', '#bda79c #94808a', SNOW, GROUND.summer),
  ],
  lupin: [                                             // blue, violet, rose
    dress(HERB, '#6f7c44 #7d9450 #cdbb7c #6a4630', '#2f5a36 #5a9446 #92bc5c #c2cc78 #478664', '#4a5fc8 #9aa8ee', SNOW, GROUND.spring),
    dress(HERB, '#6f7c44 #7d9450 #cdbb7c #6a4630', '#2f5a36 #5a9446 #92bc5c #c2cc78 #478664', '#8a4fb4 #cf9ae0', SNOW, GROUND.spring),
    dress(HERB, '#6f7c44 #7d9450 #cdbb7c #6a4630', '#2f5a36 #5a9446 #92bc5c #c2cc78 #478664', '#e06a98 #f8bccb', SNOW, GROUND.spring),
  ],
  fireweed: [                                          // in flower, and gone to seed
    dress(HERB, '#7a4a44 #96604e #cdbb7c #6a4630', '#36602f #679a40 #9cbc54 #c8c06a #4f8462', '#c83c8c #ef86b8', SNOW, GROUND.summer),
    dress(HERB, '#7a3c34 #a0523c #dcc284 #5d3c2a', '#7a3a28 #b85a32 #dc8a40 #e8b45a #8c5a50', '#d8c8c4 #b0a0a8', SNOW, GROUND.gold),
  ],
  sunflower: [
    dress({ ...HERB, sway: .7 }, '#6a4a2c #8a6236 #b89a5a #3a2418', '#2f5a30 #5a8c3c #92b04e #bcbc5c #478060', '#ffc61e #f09a18', SNOW, GROUND.summer),
  ],
  hollyhock: [                                         // rose and white, wine and salmon
    dress({ ...HERB, sway: .7 }, '#6f7c44 #7d9450 #cdbb7c #f2d25a', '#2f5a36 #5a8c44 #92b05a #bcbc6c #478060', '#e85a88 #fbe6e4', SNOW, GROUND.summer),
    dress({ ...HERB, sway: .7 }, '#6f7c44 #7d9450 #cdbb7c #f2d25a', '#2f5a36 #5a8c44 #92b05a #bcbc6c #478060', '#a82848 #f4a088', SNOW, GROUND.summer),
  ],
  heather: [                                           // with red blueberry leaves in between
    dress({ ...HERB, sway: .3 }, '#4a3a30 #6a5444 #94806a #33406a', '#3a4a2c #6a7838 #a08a40 #c04a2c #4f6a58', '#a8508e #d08ac0', SNOW, GROUND.rust),
  ],
};

/* Which dress of its list a plant wears in spring, summer, autumn, late autumn (the hill, where gold would be too loud), winter, and while the
   snow melts. A list in here: one of them, by luck. Kinds that are missing have only one dress, or one for every luck. */
const SEASONS = ['spring', 'summer', 'autumn', 'late', 'winter', 'thaw'];
const WHEN = {
  palm: [0, 0, 0, 0, 0, 0], poplar: [0, 0, 0, 0, 0, 0], mesquite: [0, 0, 0, 0, 0, 0], spruce: [0, 0, 0, 0, 1, .3], pine: [0, 0, 0, 0, 1, .3], juniper: [0, 0, 0, 0, 1, .2], birch: [0, 1, [1.8, 2, 2, 2.3], 1.15, 3, 0], oak: [0, 1, [2, 2, 3], 3, 3, 0], apple: [0, 1, 2, 2, 2, 0],
  bare: [1, 1, 1, 1, 0, 1], thicket: [2, 2, 2, 2, [0, 1], 2], bush: [0, 1, 2, 2, 2, 0], rose: [0, 0, 1, 1, 1, 0], meadow: [0, .25, [1, .7], .7, 2, .6], fireweed: [0, 0, [.6, 1], 1, 1, 0],
};

export const COLUMNS = 20;
const NAMES = Object.keys(DRESSES), rows = NAMES.flatMap(name => DRESSES[name]);

/** The number of the row for a plant. season: one of SEASONS, or a number: 0 is the first dress of the list, 1 the second, 1.4 between the second and the third. luck: 0 to 1. */
export function rowOf(name, season, luck = 0) {
  const list = DRESSES[name], many = list.length, choice = typeof season === 'number' ? season : WHEN[name] ? WHEN[name][SEASONS.indexOf(season)] : Array.from({ length: many }, (_, i) => i), first = NAMES.slice(0, NAMES.indexOf(name)).reduce((sum, other) => sum + DRESSES[other].length, 0);
  return first + Math.min(Array.isArray(choice) ? choice[Math.floor(luck * 7919 % 1 * choice.length)] : choice, many - 1);
}

const share = v => Math.round(Math.min(1, v) * 255), rgb = hex => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };
/** The table as a picture, COLUMNS wide. The last four columns: [leaves, flowers, snow, litter], [grass, sway, shine, low]. */
export function dressTable() {
  const data = new Uint8Array(rows.length * COLUMNS * 4);
  rows.forEach((row, y) => {
    row.colors.forEach((hex, x) => data.set([...rgb(hex), 255], (y * COLUMNS + x) * 4));
    data.set([row.leaves, row.flowers, row.snow, row.litter].map(share), (y * COLUMNS + 16) * 4);
    data.set([row.grass, row.sway, row.shine, row.low].map(share), (y * COLUMNS + 17) * 4);
  });
  return { data, width: COLUMNS, height: rows.length };
}
/** How much a plant in this dress gives way to the wind. */
export const swayOf = row => rows[Math.round(row)].sway;
