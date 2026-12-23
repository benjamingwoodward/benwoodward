// All trees and plants of the island. Each individual is painted once, stroke by stroke, and then stands in many places in different dresses.
//
//   planting.js   what grows where      species.js   the individuals      dress.js   their colors through the year      motion.js   wind and bumps
//   conifers.js, birches.js, broadleaf.js, meadow.js   how they are painted, with plant.js and foot.js      undercoat.js   the dark shape under the strokes
import * as T from 'three';
import { makeBrushes } from '../brushes.js';
import { makeCrowd } from '../crowd.js';
import { LEAF_SHAPE } from './brushes.js';
import { BEND, LIGHT, makeMotion } from './motion.js';
import { plantsOf } from './planting.js';
import { makeUndercoat } from './undercoat.js';

const ROOM = 2048;                                     // plants on the island, at most
const STROKES = 120000;                                // of all individuals together
const FIRST = 10, SLOWER = 4;                          // how urgent it is to paint a plant next to the car, and how many meters make it one step less urgent, see files.js

export function makeTrees(kit) {
  const { stage, renderer, U } = kit, group = new T.Group(), atlas = makeBrushes(renderer, 2048, LEAF_SHAPE), motion = makeMotion(kit, ROOM), under = makeUndercoat(kit, motion, ROOM);
  const own = { ...kit, U: Object.assign(Object.create(U), { uAtlas: { value: atlas.texture } }) }, crowd = makeCrowd(own, { kind: 'trees', room: STROKES, places: 12000, free: 1, uniforms: motion.uniforms, bend: BEND, light: LIGHT });
  const painted = new Map(), upright = new T.Vector3(0, 1, 0), turned = new T.Quaternion(), car = stage.car.position;
  let last = ROOM;
  group.name = 'trees';
  group.add(under.group, crowd.group);

  /** The individual that all these copies show. It is painted in the background when it is needed for the first time. */
  const individual = (key, copies) => {
    const { kind, n } = copies[0], urgency = () => FIRST + Math.min(...copies.map(({ x, z }) => Math.hypot(x - car.x, z - car.z))) / SLOWER;
    if (!painted.has(key)) painted.set(key, stage.files.load({ plant: [kind, n] }, urgency).then(([plant]) => ({ ...plant, model: crowd.model(plant.strokes) })));
    return painted.get(key);
  };

  const put = (copy, plant) => {
    const { x, y, z, turn, high } = copy, size = high / plant.height, matrix = new T.Matrix4().compose(new T.Vector3(x, y, z), turned.setFromAxisAngle(upright, turn), new T.Vector3(size, size, size)), lamp = kit.lampsNear(x, y + high * .4, z).map(v => v / 255);
    // those with a dark shape are counted from the first row of the table on, in the order of the batch, and the others from the last
    const number = plant.solid ? under.put(plant.solid, matrix) : --last;
    motion.add({ ...copy, number, lamp });
    plant.model.put({ matrix, lamp, numbers: [number] });
    Object.assign(copy, { plant, size });              // for the drawing
  };

  /** Copies of the same individual come together, as soon as it is painted. */
  const plant = async copies => {
    const same = new Map();
    for (const copy of copies) { const key = `${copy.kind} ${copy.n}`; same.set(key, [...same.get(key) ?? [], copy]); }
    await Promise.allSettled([...same].map(async ([key, list]) => { const painting = await individual(key, list); for (const copy of list) put(copy, painting); }));
    kit.drawing?.plant(copies.filter(copy => copy.plant));
    stage.tell('planted');                             // the sun has to look at the island once more
  };

  return {
    group,
    /** Plants everything that grows in a part. Nobody has to wait for it: the plants come when they are painted. */
    dress(part) { plant(plantsOf(part, stage.ground, stage.known.flatMap(({ spots }) => spots.filter(({ id }) => id === 'sunk')))); },
    /** Call once per frame, before the picture. Returns the number of strokes. */
    update(camera, time, dt) { motion.update(dt); under.update(camera); return crowd.update(camera, U.uPx.value); },
    quality(level) { crowd.quality(level); under.quality(level); },
    /** Something bumps into a tree. at: [x, y, z] of its foot. strength: 0 to 1. */
    shake: motion.shake,
    dispose() { for (const thing of [atlas, motion, under, crowd]) thing.dispose(); },
  };
}
