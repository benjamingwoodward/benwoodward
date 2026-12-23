// Trees and bushes with closed crowns: oak, maple, apple, roses. A crown is a heap of leafy heads on limbs, with gaps where the sky looks through.
import { TONE } from './dress.js';
import { bough, footing, outline } from './foot.js';
import { add, ease, KIND, mix, Plant, toward, unit, UP } from './plant.js';

const DOWN = [0, -1, 0];

/**
 * Covers heads [{ at, size }] with leaves. middle: the heart of the crown. leaf: length of one spray in meters.
 * flowers: share of the light touches that are flowers or fruit, where the dress has them.
 */
export function foliage(t, heads, { middle, leaf = .36, flowers = 0 }) {
  const inside = (p, me) => heads.some(({ at, size }, i) => { if (i === me) return false; const o = add(p, at, -1); return (o[0] / size[0]) ** 2 + (o[1] / size[1]) ** 2 + (o[2] / size[2]) ** 2 < .6; });
  heads.forEach(({ at, size }, me) => {
    const [a, b, c] = size, area = 4.2 * Math.PI * (a * b + b * c + a * c) / 3, wide = leaf * .68, tint = t.about(.05), warm = t.random();
    t.lump(at, size.map(v => v * .74), { color: TONE.deep, light: .30, sky: .5, rough: .22 });
    /* Visits points that are spread evenly over the head. A few spots stay thin, there one sees into the dark. */
    const thin = [0, 1].map(() => toward(t.random() * 6.28, t.about(.8)));
    const spread = (many, k, visit) => {
      const start = t.random() * 6.28;
      for (let i = 0; i < many; i++) {
        const y = 1 - 2 * (i + .5) / many, r = Math.sqrt(1 - y * y), turn = start + i * 2.39996 + t.about(.5), q = [Math.cos(turn) * r, y, Math.sin(turn) * r], far = t.between(...k), p = [at[0] + q[0] * a * far, at[1] + q[1] * b * far, at[2] + q[2] * c * far];
        if (inside(p, me) || thin.some(h => h[0] * q[0] + h[1] * q[1] + h[2] * q[2] > .86) && t.random() < .7) continue;
        const n = unit([q[0] / a, q[1] / b, q[2] / c]), out = unit(add(p, middle, -1));
        visit(p, unit(add(n, out, .5)), ease(-.55, .9, n[1] * .65 + out[1] * .55), q[1]);
      }
    };
    spread(area * 1.3 / (leaf * leaf * 1.35), [.74, .86], (p, n, high) => {             // broad dark strokes first
      t.stroke(p, t.jitter(n, .3), add(t.jitter(DOWN, .7), n, .2), { mark: t.random() < .3 ? 'leaves' : 'dab', length: leaf * t.between(1.2, 1.8), width: leaf * t.between(.75, 1), color: high > .5 && t.random() < .6 ? TONE.leaf : TONE.deep, light: mix(.26, .5, high) + tint + t.about(.05), sky: mix(.4, .8, high), lift: 0, rank: .006 + .10 * t.random(), wind: .25 });
    });
    spread(area * 1.9 / (leaf * wide), [.84, 1.06], (p, n, high, y) => {                // then the leaves, in dabs and in sprays
      if (y < -.5 && t.random() < .5) return;
      const roll = t.random(), color = roll < .08 ? TONE.cool : high < .35 && roll < .4 ? TONE.deep : roll > 1 - .42 * high * high ? (warm < .3 ? TONE.warm : TONE.light) : TONE.leaf, spray = t.random() < .55;
      t.stroke(p, t.jitter(n, .45), add(add(t.jitter([0, 0, 0], .9), DOWN, .55), n, .3), { mark: spray ? 'leaves' : 'dab', length: leaf * (spray ? t.between(.9, 1.3) : t.between(.5, .9)), width: wide * (spray ? t.between(.9, 1.2) : t.between(.5, .8)), color, light: mix(.28, .64, high) + tint + t.about(.09), sky: mix(.45, 1, high), lift: .02 + .04 * high, wind: .7 });
    });
    spread(area * 1.5 / (leaf * wide), [.98, 1.14], (p, n, high) => {                   // light touches on top, loose sprays at the edge
      const flower = t.random() < flowers;
      if (!flower && high * .6 < t.random()) return;
      t.stroke(p, t.jitter(n, .4), add(t.jitter([0, 0, 0], 1), DOWN, .25), { mark: flower || t.random() < .6 ? 'leaves' : 'dab', length: leaf * t.between(.42, .7), width: wide * t.between(.45, .65), color: flower ? (t.random() < .65 ? TONE.flower : TONE.flowerB) : t.random() < .3 ? TONE.warm : TONE.light, light: mix(.5, .72, high) + t.about(.08), sky: mix(.8, 1, high), kind: flower ? KIND.flower : KIND.leaf, lift: .06, rank: (flower ? .05 : .25) + .7 * t.random(), wind: .8 });
    });
  });
}

/** An oak: a short thick stem, limbs like arms, and a crown as wide as it is high. heads: how many heaps of leaves. gaps: how many are missing. */
export function oak(seed, { height = 5.8, wide = .46, fork = .22, lean = .05, heads: many = 18, gaps = .14, leaf = .36, flowers = 0 } = {}) {
  const t = new Plant(seed), R = height * wide, r0 = .05 + height * .021, stem = t.limb([0, -.12, 0], [lean, 1, t.about(.06)], height * fork + .3, [r0 * 1.25, r0 * .8], { wild: .12, steps: 5 }), top = stem.at(1).p, low = height * .33, tall = height - low, middle = [top[0], low + tall * .35, top[2]], heads = [];
  t.tube(stem, 8, TONE.woodDark, { sky: .6 });
  t.bark(stem, { colors: [TONE.woodDark, TONE.wood, TONE.wood, TONE.woodLight, TONE.mark], width: .085, length: .38, cover: 2, sky: .75 });
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.283 + t.about(.3), root = t.limb(add([0, .16, 0], toward(a), r0 * .8), add(toward(a), UP, -.45), .34, [r0 * .42, .02], { wild: .1, steps: 2 });
    t.tube(root, 4, TONE.woodDark, { sky: .5 }); t.bark(root, { colors: [TONE.woodDark, TONE.wood], width: .07, length: .26, sky: .6 });
  }

  // the heads sit on a dome that is flat below. The outer ones stand out by different amounts, so the outline is never a circle
  const start = t.random() * 6;
  for (let i = 0; i < many; i++) {
    const v = (i + .5) / many, size = R * t.between(.25, .40) * mix(1, .88, v), a = start + i * 2.39996 + t.about(.4), up = Math.pow(v, .85), far = Math.sqrt(1 - .9 * up * up) * (R - size * .7) * t.between(.78, 1.12);
    if (v < .9 && t.random() < gaps) continue;
    heads.push({ at: [top[0] + Math.cos(a) * far, low + size * .55 + up * (tall - size * 1.35) + t.about(.12), top[2] + Math.sin(a) * far], size: [size * t.between(.95, 1.2), size * t.between(.66, .88), size * t.between(.9, 1.15)] });
  }
  heads.forEach(({ at, size }, i) => {
    if (i % 5 === 4) return;
    const limb = bough(t, stem.at(t.between(.7, 1)).p, add(at, UP, -size[1] * .2), [r0 * t.between(.32, .5), .02], t.between(-.02, .16));
    t.tube(limb, 4, TONE.woodDark, { sky: .5 });
    t.bark(limb, { colors: [TONE.woodDark, TONE.wood, TONE.woodLight], width: .06, length: .3, sky: .6, light: .45 });
    if (i % 2) t.line(limb.at(0).p, limb.at(1).p, .3);
  });
  foliage(t, heads, { middle, leaf, flowers });
  t.line([0, 0, 0], top, 1); outline(t, heads.flatMap(({ at, size }) => [0, 1, 2, 3, 4, 5].map(i => add(at, [Math.cos(i) * size[0], Math.sin(i) * size[1], Math.cos(i * 2) * size[2]]))), 12);
  footing(t, R * 1.1, { leaves: 90, grass: 18 });
  return Object.assign(t, { height, radius: R });
}

/** A bush: heads of leaves that reach down to the ground. */
export function bush(seed, { height = 1.4, wide = .6, heads: many = 7, leaf = .24, flowers = .3 } = {}) {
  const t = new Plant(seed), R = height * wide, heads = [];
  for (let i = 0; i < many; i++) {
    const v = i / (many - 1), size = R * t.between(.42, .60) * mix(1, .8, v), a = i * 2.4 + t.about(.5), far = (R - size * .8) * Math.sqrt(1 - v * v * .9) * t.between(.8, 1.15);
    heads.push({ at: [Math.cos(a) * far, mix(size * .5, height - size * .8, v), Math.sin(a) * far], size: [size, size * t.between(.75, .95), size] });
  }
  foliage(t, heads, { middle: [0, height * .3, 0], leaf, flowers });
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + t.about(.4), limb = bough(t, [0, -.05, 0], [Math.cos(a) * R * .6, height * .5, Math.sin(a) * R * .6], [.02, .008], .1, 3); t.bark(limb, { colors: [TONE.woodDark, TONE.wood], length: .26, sky: .5, light: .4 }); }
  outline(t, heads.flatMap(({ at, size }) => [0, 1, 2, 3].map(i => add(at, [Math.cos(i * 1.6) * size[0], Math.sin(i * 1.6) * size[1], 0]))), 9);
  footing(t, R, { leaves: 16, grass: 10 });
  return Object.assign(t, { height, radius: R });
}
