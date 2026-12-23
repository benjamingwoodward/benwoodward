// All trees and plants of the island. A look hands over its parts; every tree spot in them becomes a painted tree.
//
// Each individual (species.js) is painted once, stroke by stroke, and then stands in many places in different dresses (dress.js).
import * as T from 'three';
import { makeBrushes } from '../brushes.js';
import { makeCrowd } from '../crowd.js';
import { dice, Strokes } from '../painter.js';
import { LEAF_SHAPE } from './brushes.js';
import { dressOf, rowOf } from './dress.js';
import { KIND } from './plant.js';
import { plantOf, SPECIES } from './species.js';
import { undercoat, undercoatMaterial } from './undercoat.js';

const chance = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
const breathe = () => new Promise(done => { setTimeout(done, 0); });

/** Which dress a tree wears at its place, if its spot does not say. */
const seasonAt = { spring: 0, summer: 1, autumn: 2, winter: 3 };

export function makeTrees(kit) {
  const { stage, renderer } = kit, group = new T.Group(), atlas = makeBrushes(renderer, 2048, LEAF_SHAPE), crowd = makeCrowd({ ...kit, U: { ...kit.U, uAtlas: { value: atlas.texture } } }), under = undercoatMaterial(kit), shade = new T.MeshBasicMaterial(), { places } = stage.ground.info;
  group.name = 'trees';
  group.add(crowd.group);

  /** Everything the painter needs to know about one tree. */
  const copyOf = ({ kind, x, y, z, h, n, turn, season, snow }, home) => {
    const luck = chance(x, z), plant = plantOf(kind, n ?? Math.floor(luck * 97)), cold = snow ?? home === 'winter', conifer = kind === 'spruce' || kind === 'pine';
    return { plant, row: rowOf(SPECIES[kind].dress, season ?? (conifer ? +cold : seasonAt[home] ?? 1)), x, y, z, turn: turn ?? luck * 44, size: h ? h / plant.height : 1, lamp: kit.lampsNear?.(x, y + 1.5, z) ?? [0, 0, 0], luck };
  };

  /** Copies the strokes of one tree to its place, in the colors of its dress. */
  const stamp = (all, { plant: { strokes }, row, luck, turn, size, x, y, z, lamp }) => {
    const dress = dressOf(row), random = dice(luck * 1e6 | 0), share = [1, dress.leaves, dress.leaves, dress.snow, dress.litter, dress.flowers], colors = dress.colors.map(hex => { const v = parseInt(hex.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; });
    let keep = all.count, k = keep;
    all.stamp(strokes, turn, size, x, y, z, lamp);
    for (const { places: P, bytes: B, turns: D } = all; k < all.count; k++) {
      const b = k * 16, [column, tone, kind] = B.subarray(b + 4, b + 7);
      if (random() > share[kind]) continue;
      for (let q = 0; q < 3; q++) B[b + 4 + q] = Math.min(255, colors[column][q] * (.62 + .76 * tone / 255));
      if (kind === KIND.snow) B[b + 7] = 7;
      P.copyWithin(keep * 4, k * 4, k * 4 + 4); B.copyWithin(keep * 16, b, b + 16); D.copyWithin(keep * 8, k * 8, k * 8 + 8); keep++;
    }
    all.count = keep;
  };

  const plantList = async (list, home) => {
    const copies = [];
    for (const tree of list) if (SPECIES[tree.kind]) { copies.push(copyOf(tree, home)); await breathe(); }
    if (!copies.length) return;
    const { seen, shadow } = undercoat(copies), mesh = new T.Mesh(seen, under), caster = new T.Mesh(shadow, shade), strokes = new Strokes(copies.reduce((sum, { plant }) => sum + plant.strokes.count, 0));
    mesh.name = 'trees'; mesh.userData.shadow = false; caster.visible = false;
    group.add(mesh, caster);
    for (const copy of copies) stamp(strokes, copy);
    crowd.add(strokes);
  };

  return {
    group, plantList,
    /** Plants the trees of a part. Resolves when they stand. */
    dress: ({ name, trees }) => plantList(trees, places[name]?.season),
    update(camera) { return crowd.update(camera, 500 / Math.tan(camera.fov * Math.PI / 360)); },
    quality(level) { crowd.quality(level); },
    /** Something bumps into a tree. at: [x, y, z] of its foot. strength: 0 to 1. */
    shake() {},
    dispose() { for (const { geometry } of group.children) geometry?.dispose(); atlas.dispose(); under.dispose(); shade.dispose(); crowd.dispose(); },
  };
}
