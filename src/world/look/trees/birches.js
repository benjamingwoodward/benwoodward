// Birches with and without leaves, the alders of the river bank, and bare bushes. Thin limbs that rise steeply and hang at their ends.
import { TONE } from './dress.js';
import { footing, outline } from './foot.js';
import { add, cross, dot, ease, KIND, mix, Plant, toward, unit, UP } from './plant.js';

const DOWN = [0, -1, 0];

/** White bark with black marks. The foot of an old birch is rough and dark. */
function whiteBark(t, stem, { height, old = .5 }) {
  t.tube(stem, 6, TONE.wood, { light: .45, sky: .7 });
  t.bark(stem, { colors: [TONE.woodLight, TONE.woodLight, TONE.wood, TONE.frost], to: .62, width: .075, length: .42, cover: 1.9, light: .58, sky: .92 });
  t.bark(stem, { colors: [TONE.wood, TONE.woodDark], from: .58, to: .92, width: .05, length: .4, cover: 1.4, light: .5, sky: .85 });
  for (let i = 0; i < height * 14; i++) {
    const s = Math.pow(t.random(), 1.2) * .8, { p, d, r } = stem.at(s), n = toward(t.random() * 6.283), low = s * height < .7 * old;
    if (r < .022) continue;
    t.stroke(add(p, n, r), n, low ? t.jitter(d, .3) : t.jitter(cross(d, n), .22), low
      ? { mark: 'dry', length: t.between(.14, .30), width: r * t.between(.5, .8), color: TONE.mark, light: .3, sky: .7, lift: .02, kind: KIND.wood, wind: 0, rank: .3 * t.random() }
      : { mark: t.random() < .5 ? 'flick' : 'dab', length: r * t.between(.8, 1.9), width: r * t.between(.22, .46), color: TONE.mark, light: .3 + t.about(.2), sky: .8, lift: .025, kind: KIND.wood, wind: 0, rank: .15 + .7 * t.random() });
  }
}

/** Where the limbs of a birch are. The crown is an egg that is widest a third of the way up. Returns { trunks, limbs, twigs }. */
function grow(t, { height, stems, spread, wide, first }) {
  const trunks = [], limbs = [], twigs = [], R = height * wide;
  for (let k = 0; k < stems; k++) {
    const turn = k * 6.283 / stems + t.about(.6) + 1, part = k ? t.between(.72, .92) : 1, tall = height * part, tilt = stems > 1 ? spread * t.between(.7, 1.2) : spread * .3, group = +(stems > 1);
    const stem = t.limb([Math.cos(turn) * .07 * group, -.12, Math.sin(turn) * .07 * group], add(toward(turn, 0).map(v => v * tilt), UP), tall + .1, [(.035 + height * .0125) * Math.sqrt(part), .008], { wild: .07, pull: [0, .10, 0], steps: 12 });
    trunks.push(stem);
    let a = t.random() * 6;
    const many = Math.round(5 + tall * 3.3);
    for (let i = 0; i < many; i++) {
      const q = (i + t.random() * .6) / many, { p, r } = stem.at(mix(first, .98, q));
      const reach = R * (mix(.62, 1, ease(0, .3, q)) * Math.pow(1 - q, .62) + .10) * t.between(.72, 1.2) * (group ? .78 : 1);
      a += 2.4 + t.about(.5);
      const limb = t.limb(p, toward(a, mix(.62, 1.15, q) + t.about(.18)), reach * 1.22, [Math.min(r * .55, .028), .005], { wild: .2, pull: [0, -.75 / Math.max(.7, reach), 0], steps: 6 });
      limbs.push({ limb, reach, q, out: toward(a) });
      const count = Math.max(3, Math.round(reach * 10));
      for (let j = 0; j < count; j++) {
        const u = mix(.24, 1, (j + t.random() * .7) / count), { p: at, d } = limb.at(u), side = unit(add(cross(d, UP), d, .4)), k2 = j % 2 ? 1 : -1;
        twigs.push({ from: at, way: unit(add(add(d.map(v => v * .7), side, k2 * t.between(.3, .9)), UP, t.between(-.1, .3))), long: t.between(.5, 1) * (.5 + .5 * Math.min(1.3, reach)) * mix(1.1, .65, q), out: toward(a), q, u });
      }
    }
  }
  return { trunks, limbs, twigs };
}

/** The drawing: stems, limbs, and an outline of the crown in two planes. */
function draw(t, { trunks, limbs, twigs }) {
  for (const stem of trunks) for (let i = 0; i < 3; i++) t.line(stem.at(i / 3).p, stem.at((i + 1) / 3).p, 1);
  limbs.filter((_, i) => i % 3 === 0).forEach(({ limb }) => t.line(limb.at(0).p, limb.at(1).p, .3));
  outline(t, twigs.map(({ from, long }) => add(from, UP, -long * .5)));
}

/**
 * A mass of small leaves around a point of a limb: dark at its heart and below, lit on top and on the outside, ragged at the edge.
 * a, b: half its width and height. out: away from the stem. outer: 0 near the stem, 1 at the end of the limb. veil: how likely twigs hang out of it.
 */
function clump(t, at, a, b, { out, outer, high, veil }) {
  const start = t.random() * 6.283, tint = t.about(.07), warm = t.random() < .3, big = Math.sqrt(a / .34);
  const spread = (many, far, visit) => {
    for (let i = 0; i < many; i++) {
      const y = .95 - 1.8 * (i + t.random()) / many, r = Math.sqrt(1 - y * y), turn = start + i * 2.39996 + t.about(.6), q = [Math.cos(turn) * r, y, Math.sin(turn) * r], k = t.between(...far);
      visit([at[0] + q[0] * a * k, at[1] + q[1] * b * k, at[2] + q[2] * a * k], unit(add(add(q, out, .8), UP, .25)), ease(-.7, 1, q[1] * .75 + dot(q, out) * .6), q);
    }
  };
  const hang = (k = .5) => t.jitter(add(DOWN, out, .45), k);
  // broad strokes at the heart, then sprays of leaves that make the outline, then touches of light
  spread(4, [.15, .55], (p, n, lit) => t.stroke(p, t.jitter(n, .3), hang(), { mark: 'dab', length: big * t.between(.34, .50), width: big * t.between(.22, .32), color: t.random() < .3 ? TONE.cool : lit > .55 && t.random() < .6 ? TONE.leaf : TONE.deep, light: mix(.38, .58, lit) + tint, sky: mix(.68, .92, lit), lift: 0, rank: .07 * t.random(), stay: t.random() < .25, wind: .3 }));
  spread(9, [.62, 1.06], (p, n, lit) => {
    const roll = t.random(), spray = t.random() < .78;
    t.stroke(p, t.jitter(n, .4), hang(.7), { mark: spray ? 'leaves' : 'dab', length: big * (spray ? t.between(.30, .46) : t.between(.15, .24)), width: big * (spray ? t.between(.20, .30) : t.between(.08, .13)), color: roll < .2 * (1 - lit) ? TONE.cool : roll < .50 - .6 * lit ? TONE.deep : roll > 1.10 - .5 * lit ? (warm ? TONE.warm : TONE.light) : TONE.leaf, light: mix(.38, .62, lit) + .06 * high + tint + t.about(.08), sky: mix(.72, 1, lit), lift: .02 + .03 * lit, rank: .03 + .75 * t.random() ** 1.5, wind: .6 });
  });
  spread(6, [.92, 1.12], (p, n, lit) => {
    if (lit < .5) return;
    t.stroke(p, t.jitter(n, .4), hang(.9), { mark: t.random() < .65 ? 'leaves' : 'dab', length: big * t.between(.15, .26), width: big * t.between(.08, .15), color: t.random() < .3 ? TONE.warm : TONE.light, light: .56 + .1 * high + t.about(.1), sky: 1, lift: .06, rank: .2 + 1.8 * t.random(), wind: .8 });
  });
  // the ends of the twigs hang. Only at the outside, where a birch has its veils
  for (let i = 0; i < 4 * outer * veil; i++) {
    if (t.random() > veil) continue;
    const turn = t.about(1.3), side = [out[0] * Math.cos(turn) - out[2] * Math.sin(turn), 0, out[0] * Math.sin(turn) + out[2] * Math.cos(turn)];
    t.stroke(add(add(at, side, a * t.between(.35, .95)), DOWN, b * t.between(.25, .7)), t.jitter(add(side, UP, .2), .3), t.jitter(add(DOWN, side, .12), .12), { mark: 'hanging', length: t.between(.45, .70), width: t.between(.15, .21), color: t.random() < .3 ? TONE.light : t.random() < .25 ? TONE.warm : TONE.leaf, light: .5 + t.about(.12), sky: .95, lift: .04, foot: true, rank: .15 + .85 * t.random(), wind: 1 });
  }
}

/** A birch in leaf: airy heaps of small leaves on steep limbs, twigs that hang at their ends, and the white stem showing through. */
export function birch(seed, { height = 6.8, stems = 1, spread = .12, wide = .27, first = .26, veil = .5 } = {}) {
  const t = new Plant(seed), tree = grow(t, { height, stems, spread, wide, first }), { trunks, limbs } = tree;
  trunks.forEach((stem, i) => whiteBark(t, stem, { height: i ? height * .8 : height }));
  for (const { limb, reach, q, out } of limbs) {
    t.bark(limb, { colors: [TONE.woodDark], to: .85, length: .34, light: .3, sky: .6 });
    const many = Math.max(1, Math.round(reach * 2.1)), size = (.20 + .10 * Math.min(1.6, reach)) * mix(1.05, .8, q);
    for (let i = 0; i < many; i++) {
      const u = many > 1 ? mix(.40, 1, i / (many - 1)) : .8, outer = ease(.35, 1, u), a = size * t.between(.85, 1.25) * mix(1.1, .9, outer), b = a * t.between(.85, 1.15), at = add(t.jitter(limb.at(Math.min(1, u + t.about(.06))).p, .06), DOWN, b * .45);
      clump(t, at, a, b, { out, outer, high: q, veil: veil * mix(1.2, .3, q) });
      t.lump(at, [a * .8, b * .8, a * .8], { color: TONE.deep, light: .4, sky: .55, rough: .3, fine: 0, hidden: true });
    }
  }
  draw(t, tree); footing(t, height * wide * 1.1, { leaves: 60 });
  return Object.assign(t, { height, radius: height * wide });
}

/** Twigs of a bare branch, from near a lace of fine lines, from far a violet haze. */
function lace(t, { from, way, long, out, u, upright = 0, frost = .5 }) {
  const n = unit(add(out, UP, .3)), outer = ease(.2, 1, u), hang = unit(add(add(way, UP, mix(-1.1, .5, upright)), out, .25)), pick = (...list) => list[Math.floor(t.random() * list.length)];
  const net = (p, d, size, mark, color, light, rank, stay = false) => t.stroke(p, t.jitter(n, .45), t.jitter(d, .15), { mark, length: size, width: size * t.between(.48, .60), color, light: light + t.about(.1), sky: mix(.7, 1, outer), kind: KIND.wood, lift: color === TONE.frost ? .06 : .02, foot: true, wind: .4, rank, stay });
  net(from, way, long, 'twigs', pick(TONE.leaf, TONE.deep, TONE.warm), .45, .3 + .7 * t.random());
  net(add(from, way, long * .3), hang, long * 1.1, 'twigs', pick(TONE.leaf, TONE.leaf, TONE.light), .5, .3 + .7 * t.random());
  if (t.random() < frost) net(add(add(from, way, long * .2), UP, .03), hang, long, 'twigs', TONE.frost, .55, .3 + .7 * t.random());
  if (t.random() < .5) net(from, t.random() < .5 ? hang : way, long * t.between(1.1, 1.5), 'haze', pick(TONE.light, TONE.light, TONE.cool, TONE.frost), .52, .12 * t.random(), t.random() < .12);
}

/** Snow that lies on a limb. */
function dusted(t, limb, many) {
  for (let i = 0; i < many; i++) {
    const { p, d, r } = limb.at((i + t.random()) / (many + .5));
    t.stroke(add(p, UP, r + .008), add(UP, d, .2), d, { mark: 'loaded', length: t.between(.16, .32), width: t.between(.022, .042), color: TONE.snow, light: .5, sky: 1, kind: KIND.snow, lift: .05, wind: 0 });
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
  const t = new Plant(seed), tree = grow(t, { height, stems, spread, wide, first }), { trunks, limbs, twigs } = tree;
  trunks.forEach((stem, i) => {
    if (white) return whiteBark(t, stem, { height: i ? height * .8 : height });
    t.tube(stem, 6, TONE.woodDark, { sky: .7 });
    t.bark(stem, { colors: [TONE.woodDark, TONE.wood, TONE.wood, TONE.cool], width: .07, length: .36, cover: 1.8, sky: .85 });
  });
  for (const { limb, reach } of limbs) { t.bark(limb, { colors: [white ? TONE.leaf : TONE.woodDark], length: .34, light: .45, sky: .8 }); dusted(t, limb, 2 + Math.round(reach * 2)); }
  for (const twig of twigs) lace(t, { ...twig, upright });
  for (let i = 0; i < fruit; i++) { const { from, long } = twigs[Math.floor(t.random() * twigs.length)]; berries(t, add(from, DOWN, long * t.between(.1, .4))); }
  draw(t, tree);
  return Object.assign(t, { height, radius: height * wide });
}

/** A bare bush: many thin rods from one root, like dogwood or willow. */
export function thicket(seed, { height = 1.5, wide = .5, rods = 15 } = {}) {
  const t = new Plant(seed);
  for (let i = 0; i < rods; i++) {
    const a = i * 2.4 + t.about(.4), out = toward(a), far = Math.sqrt((i + .5) / rods), long = height * t.between(.75, 1.1), rod = t.limb([out[0] * .12 * far, -.04, out[2] * .12 * far], add(UP, out, far * wide * 1.3), long, [.013, .004], { wild: .22, pull: [0, .2, 0], steps: 4 });
    t.bark(rod, { colors: [TONE.wood, TONE.wood, TONE.woodDark, TONE.woodLight], length: .4, light: .5, sky: .85 });
    for (let j = 0; j < 3; j++) { const u = t.between(.35, .9), { p, d } = rod.at(u); lace(t, { from: p, way: unit(t.jitter(add(d, out, .3), .4)), long: height * t.between(.20, .32), out, u, upright: .9, frost: .35 }); }
    dusted(t, rod, 1);
    if (i % 3 === 0) t.line(rod.at(0).p, rod.at(1).p, .3);
  }
  for (let i = 0; i < 6; i++) { const a = i * 2.4, far = height * wide * .4 * Math.sqrt(i / 6); t.stroke([Math.cos(a) * far, .05, Math.sin(a) * far], t.jitter(UP, .25), toward(a + 1.5), { mark: 'loaded', length: t.between(.3, .5), width: t.between(.14, .22), color: TONE.snow, light: .5, sky: .95, kind: KIND.snow, lift: .03, rank: .1 + .3 * t.random(), wind: 0 }); }
  return Object.assign(t, { height, radius: height * wide });
}
