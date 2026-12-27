// Things that stay where they are, such as lamps, chimneys and fires. Only those near the camera are drawn, the farthest first,
// because paint that lies closer has to come later. Each thing is made of a few strokes that share its numbers.
import * as T from 'three';
import { powerAt } from '../power.js';
import { makeDabs } from './dabs.js';

const BEACON = 600;                                    // meters
const smooth = (a, b, v) => { const t = Math.min(Math.max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };

/**
 * numbers: names of the attributes that every thing brings along, four numbers each. The first one begins with its place (x, y, z).
 *          The shader gets one more, aSeen: how strong the thing is now. It fades to 0 where it is about to be left out.
 * strokes: how many each thing is made of. most: how many things there can be at the same time. reach: how far away they are seen, in meters, by quality.
 * plugged: these are lamps, so they go out in a power cut. The other options go to makeDabs.
 */
export function makeNear(kit, { numbers, strokes, most, reach, plugged = false, ...options }) {
  const shared = size => new T.InstancedBufferAttribute(new Float32Array(most * size), size, false, strokes).setUsage(T.DynamicDrawUsage);
  const attributes = Object.fromEntries([...numbers.map(name => [name, shared(4)]), ['aSeen', shared(1)]]), lists = Object.values(attributes), ranges = lists.map(() => ({ start: 0, count: 0 }));
  const mesh = makeDabs(kit, { ...options, count: 0, attributes }), all = [], near = Array(most).fill(null), { aSeen } = attributes;
  let far = reach[3];

  /** Keeps the nearest things in order, the closest first. Returns how many there are now. */
  const keep = (thing, count) => {
    let i = count;
    if (count === most) { if (near[most - 1].away <= thing.away) return count; i = most - 1; }
    for (; i > 0 && near[i - 1].away > thing.away; i--) near[i] = near[i - 1];
    near[i] = thing;
    return Math.min(count + 1, most);
  };

  return {
    mesh,
    /**
     * place: a Vector3. rows: four numbers for each attribute. What stands in the first three of the first row does not matter.
     * source: whatever has this place. If it has a `level`, that is how strong the thing is, and 1 is as usual. Place and level may change at any time.
     */
    add(place, rows, source = {}) { all.push({ place, rows, source, away: 0 }); },
    quality(level) { far = reach[level]; },
    /** Call once per frame. on: false hides all of them. */
    update({ position }, on = true) {
      let count = 0;
      if (on) for (const thing of all) { thing.away = position.distanceTo(thing.place); if (thing.source.level !== 0 && thing.away < (strokes === 1 && thing.source.beacon ? BEACON : far)) count = keep(thing, count); }
      for (let k = 0; k < count; k++) {
        const { place, rows, source, away } = near[count - 1 - k];
        for (let i = 0; i < rows.length; i++) lists[i].array.set(rows[i], k * 4);
        lists[0].array[k * 4] = place.x; lists[0].array[k * 4 + 1] = place.y; lists[0].array[k * 4 + 2] = place.z;
        const beacon = strokes === 1 && source.beacon;
        if (beacon) lists[0].array[k * 4 + 3] = Math.max(rows[0][3], away * beacon);
        aSeen.array[k] = (beacon ? 1 : 1 - smooth(.7, 1, away / far)) * (source.level ?? 1) * (source.own ? 1 : kit.U.uLamp.calm ?? 1) * (plugged ? powerAt(kit.U, place) : 1);
      }
      mesh.geometry.instanceCount = count * strokes;
      mesh.visible = count > 0;
      for (let i = 0; i < lists.length && count; i++) {                      // send only what is used
        ranges[i].count = count * lists[i].itemSize;
        lists[i].updateRanges[0] = ranges[i];
        lists[i].needsUpdate = true;
      }
    },
  };
}
