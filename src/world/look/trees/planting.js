// Which plant a spot gets, how tall it is, and what it wears. Blender only says where something stands: tree_spruce, bush_fern, flowers (see art/places/grove.py).
import { rowOf, swayOf } from './dress.js';
import { pick, SPECIES } from './species.js';

const HILL = 8;                                        // meters: autumn is quieter from this height on
const GOLD = 35;                                       // degrees around the middle of the island, from east to north: here the road is 125 m from its start, and the leaves turn
const PLOT = { pure: 'spring' };                       // a place that is called differently in the plan of the island

/* Nothing with leaves stands in the snow, and nothing green before it has melted. Instead of the first there is one of the others, with the numbers of its individuals. */
const THAW = { birch: ['bare', [0, 1, 2]], oak: ['bare', [4, 3]], bush: ['thicket', [0, 1]], rose: ['thicket', [1]] };
const LEAFLESS = { thaw: THAW, winter: { ...THAW, ...Object.fromEntries(['grass', 'parsley', 'lupin', 'fireweed', 'fern', 'sunflower', 'hollyhock', 'heather'].map(kind => [kind, ['stalks', [0, 1]]])) } };
/* What grows where a place asks for flowers. */
const FLOWERS = { spring: ['parsley', 'lupin', 'lupin', 'grass'], summer: ['sunflower', 'hollyhock', 'lupin', 'parsley', 'fireweed'], autumn: ['fireweed', 'grass', 'heather', 'fern'], late: ['heather', 'grass', 'fern'], winter: ['stalks'], thaw: ['grass', 'fern', 'stalks'] };

const MORNING = -Math.PI / 4;                         // sunflowers look south-east, toward the sun and whoever comes along the road
const chance = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const one = (list, luck) => list[Math.floor(luck * list.length)];

/** The season at a point, for places that do not say. */
function seasonAt(x, z) {
  const around = Math.atan2(-z - 1, x - 1) * 180 / Math.PI, r = Math.hypot(x - 1, z + 1);
  return x < -14 || r < 13.5 ? 'winter' : around < -30 ? 'spring' : around > GOLD || r < 25 ? 'autumn' : 'summer';
}

/** The spots of trees that lie so deep in the rock that only their tops would look out, see grove.py. places: all of them, [{ spots }]. */
export const sunkIn = places => places.flatMap(({ spots }) => spots.filter(({ id }) => id === 'sunk'));

/** All plants of a part: [{ kind, n, dress, soft, x, y, z, high, turn, luck, tree }]. high: how tall it should be. sunk: from sunkIn, these are left out. */
export function plantsOf({ name, spots }, ground, sunk = []) {
  const list = [], home = ground.info.places[PLOT[name] ?? name]?.season;
  const add = (kind, { x, z, y = 0, h, n, turn, season = home ?? seasonAt(x, z) }) => {
    const luck = chance(x, z), foot = Math.max(ground.height(x, z), y);           // on the ground, or on the rock that lies on it
    if (season === 'autumn' && foot > HILL) season = 'late';
    if (kind === 'stalks') season = 'winter';            // what is left of a summer is dry, also where the snow begins
    if (LEAFLESS[season]?.[kind]) { const [other, numbers] = LEAFLESS[season][kind]; kind = other; n = one(numbers, luck); }
    const number = n ?? pick(kind, h, luck), dress = rowOf(SPECIES[kind][number][0], season, chance(z, x));
    list.push({ kind, n: number, dress, soft: swayOf(dress), x, y: foot, z, high: h ?? SPECIES[kind][number][1] * (.88 + .24 * chance(z, x)), turn: turn ?? (kind === 'sunflower' ? MORNING + luck * .8 - .4 : luck * 44), luck, tree: false });
  };
  for (const { id, p, ...more } of spots) {
    if (sunk.some(({ p: q }) => Math.hypot(q.x - p.x, q.z - p.z) < .01)) continue;
    const kind = /^(?:tree|bush)_(\w+)$/.exec(id)?.[1], spot = { x: p.x, y: p.y, z: p.z, ...more };
    if (kind in SPECIES) { add(kind, spot); list[list.length - 1].tree = id[0] === 't'; continue; }
    if (id !== 'flowers') continue;
    const luck = chance(p.x, p.z), season = more.season ?? home ?? seasonAt(p.x, p.z), kinds = FLOWERS[season], main = one(kinds, luck);
    for (let i = 0; i < 4; i++) { const a = luck * 40 + i * 2.4, far = i * .24; add(i < 3 ? main : one(kinds, luck * 7 % 1), { ...spot, x: p.x + Math.cos(a) * far, z: p.z + Math.sin(a) * far, h: undefined, n: undefined }); }
  }
  return list;
}
