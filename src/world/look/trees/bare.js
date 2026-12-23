// Trees and bushes without leaves: birches with frost, the alders of the river bank, a rowan with berries, and rods that stick out of the snow.
// They have an order that can be read: stem, limbs, branches, and at last a net of twigs that is only a veil from far away.
import { grow, whiteBark } from './birches.js';
import { TONE } from './dress.js';
import { add, KIND, mix, Plant, toward, unit, UP, within } from './plant.js';

const DOWN = [0, -1, 0];

/** The drawing of a bare tree: its stems, all limbs and a few branches. Without leaves there is no outline. */
function bones(t, { trunks, limbs, twigs }) {
  const bent = (limb, steps, weight) => { for (let i = 0; i < steps; i++) t.line(limb.at(i / steps).p, limb.at((i + 1) / steps).p, weight); };
  for (const stem of trunks) bent(stem, 3, 1);
  for (const { limb } of limbs) bent(limb, 2, .6);
  twigs.forEach(({ from, way, long }, i) => { if (i % 5 === 0) t.line(from, add(from, way, long), .3); });
}

/**
 * A bare branch with its twigs: a stem that gets thinner, a net of fine twigs that is a veil from far away, and two forks for a closer look.
 * The big fork starts at the limb. So nothing floats when the stem has become too thin to see.
 * One branch has one color, dark or white with frost. Otherwise a crown would be a heap of sticks. out: away from the trunk. u: 0 at the trunk, 1 at the outside.
 */
function lace(t, { from, way, long, out, u, upright = 0, frost = .5 }) {
  const branch = t.limb(from, way, long, [.011, .004], { wild: .3, pull: [0, mix(-.8, .3, upright) / Math.max(.5, long), 0], steps: 4 }), n = unit(add(out, UP, .35)), white = t.random() < frost * mix(.6, 1.2, u), tint = t.about(.08), low = mix(.72, 1, u);
  const [one, two, three] = white ? [TONE.frost, TONE.light, TONE.cool] : t.random() < .25 ? [TONE.warm, TONE.leaf, TONE.light] : [TONE.leaf, TONE.deep, TONE.light];
  const line = (at, d, more) => t.stroke(at, t.jitter(n, .25), d, { color: one, light: .5 + tint, sky: low, kind: KIND.wood, lift: white ? .04 : .02, foot: true, wind: .4, ...more });
  for (const v of [0, .45]) { const { p, d } = branch.at(v); line(p, d, { mark: 'flick', length: long * .58, width: mix(.034, .024, v), color: white ? two : one, light: .42 + tint, limits: within(.08, long), rank: .1 + .5 * t.random() }); }
  { const { p, d } = branch.at(t.between(.1, .4)), size = long * t.between(.85, 1.15); line(p, t.jitter(d, .2), { mark: 'haze', length: size, width: size * .46, color: t.random() < .7 ? one : three, rank: .5 * t.random(), stay: t.random() < .25 }); }
  for (const v of [0, .5]) { const { p, d } = branch.at(v), size = long * (v ? t.between(.5, .75) : t.between(.95, 1.15)); line(p, t.jitter(d, v ? .5 : .15), { mark: 'twigs', length: size, width: size * (v ? .54 : .44), color: t.random() < .7 ? one : two, light: .55 + tint, rank: v ? .4 + .6 * t.random() : .3 * t.random() }); }
}

/** One wide veil around the outer part of a limb. It holds its branches together when the tree is far away. */
function veil(t, limb, reach, out) {
  const { p, d } = limb.at(.3);
  t.stroke(p, t.jitter(add(out, UP, .35), .3), d, { mark: 'haze', length: reach * t.between(1, 1.15), width: reach * t.between(.62, .78), color: t.random() < .5 ? TONE.leaf : TONE.light, light: .5 + t.about(.08), sky: .9, kind: KIND.wood, lift: .01, foot: true, stay: true, wind: .3 });
}

/** Snow that lies along a limb, where it is not too steep to hold any. */
function dusted(t, limb, many) {
  for (let i = 0; i < many; i++) {
    const { p, d, r } = limb.at((i + t.random()) / (many + .5)), n = unit(add(UP, d, -d[1]));
    if (t.random() < 2 * Math.abs(d[1]) - .7) continue;
    t.stroke(add(p, n, r + .008), n, d, { mark: 'loaded', length: t.between(.12, .26), width: r * 1.3 + t.between(.012, .026), color: TONE.snow, light: .5, sky: 1, kind: KIND.snow, lift: .05, limits: within(.07, .5), wind: 0 });
  }
}

/** Berries of a rowan: they stay until the waxwings come, each bunch with a cap of snow. */
function berries(t, at) {
  for (let i = 0; i < 5; i++) t.stroke(t.jitter(at, .05), t.jitter(UP, .8), t.jitter(DOWN, .6), { mark: 'leaves', length: .11, width: .085, color: i % 3 ? TONE.flower : TONE.flowerB, light: .5 + t.about(.15), sky: .9, kind: KIND.flower, lift: .05, rank: .05 + .5 * t.random(), wind: .4 });
  t.stroke(add(at, UP, .06), UP, toward(t.random() * 6), { mark: 'loaded', length: .11, width: .07, color: TONE.snow, light: .55, sky: 1, kind: KIND.snow, lift: .08, rank: .3, wind: .4 });
}

/**
 * A bare tree in winter: a lace of twigs, dark violet below and white with frost on its upper sides.
 * white: true for a birch, false for the dark bark of an alder. upright: how little the twigs hang. fruit: how many bunches of berries.
 */
export function bare(seed, { height = 6.4, stems = 1, spread = .14, wide = .26, first = .22, white = true, upright = 0, fruit = 0 } = {}) {
  const t = new Plant(seed), tree = grow(t, { height, stems, spread, wide, first, bare: true }), { trunks, limbs, twigs } = tree;
  trunks.forEach((stem, i) => {
    if (white) return whiteBark(t, stem, { height: i ? height * .8 : height });
    t.tube(stem, 6, TONE.woodDark, { sky: .7 });
    t.bark(stem, { colors: [TONE.woodDark, TONE.wood, TONE.wood, TONE.cool], width: .07, length: .36, cover: 1.8, sky: .85 });
  });
  for (const { limb, reach, out } of limbs) { veil(t, limb, reach, out); t.tube(limb, 3, white ? TONE.leaf : TONE.woodDark, { light: .4, sky: .8, step: 2 }); t.bark(limb, { colors: white ? [TONE.woodLight, TONE.leaf, TONE.leaf] : [TONE.woodDark, TONE.wood], length: .34, light: .45, sky: .85 }); dusted(t, limb, 3 + Math.round(reach * 3)); }
  for (const twig of twigs) lace(t, { ...twig, upright });
  for (let i = 0; i < fruit; i++) { const { from, way, long } = twigs[Math.floor(t.random() * twigs.length)]; berries(t, add(add(from, way, long * t.between(.4, .9)), DOWN, .06)); }
  bones(t, tree);
  return Object.assign(t, { height, radius: height * wide });
}

/** A bare bush: many thin rods from one root, like dogwood or willow. */
export function thicket(seed, { height = 1.5, wide = .5, rods = 15 } = {}) {
  const t = new Plant(seed);
  for (let i = 0; i < rods; i++) {
    const a = i * 2.4 + t.about(.4), out = toward(a), far = Math.sqrt((i + .5) / rods), long = height * t.between(.75, 1.1), rod = t.limb([out[0] * .12 * far, -.04, out[2] * .12 * far], add(UP, out, far * wide * 1.3), long, [.013, .004], { wild: .22, pull: [0, .2, 0], steps: 4 });
    t.tube(rod, 3, TONE.wood, { light: .5, sky: .85, step: 2, coarse: 2 });
    t.bark(rod, { colors: [TONE.wood, TONE.wood, TONE.woodDark, TONE.woodLight], length: .4, light: .5, sky: .85 });
    for (let j = 0; j < 3; j++) { const u = t.between(.35, .9), { p, d } = rod.at(u); lace(t, { from: p, way: unit(t.jitter(add(d, out, .3), .4)), long: height * t.between(.20, .32), out, u, upright: .9, frost: .35 }); }
    dusted(t, rod, 1);
    if (i % 2 === 0) { t.line(rod.at(0).p, rod.at(.5).p, .6); t.line(rod.at(.5).p, rod.at(1).p, .6); }
  }
  for (let i = 0; i < 6; i++) { const a = i * 2.4, far = height * wide * .4 * Math.sqrt(i / 6); t.stroke([Math.cos(a) * far, .05, Math.sin(a) * far], t.jitter(UP, .25), toward(a + 1.5), { mark: 'loaded', length: t.between(.3, .5), width: t.between(.14, .22), color: TONE.snow, light: .5, sky: .95, kind: KIND.snow, lift: .03, rank: .1 + .3 * t.random(), wind: 0 }); }
  return Object.assign(t, { height, radius: height * wide });
}
