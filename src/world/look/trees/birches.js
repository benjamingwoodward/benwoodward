// Birches in leaf: thin limbs that rise steeply and hang at their ends. The bark and the way they grow are used in bare.js as well.
import { TONE } from './dress.js';
import { footing, outline } from './foot.js';
import { add, cross, dot, ease, KIND, mix, Plant, toward, unit, UP, within } from './plant.js';

const DOWN = [0, -1, 0];
const ABOVE = .12;                                     // the lift of the marks on the bark: strokes of bark grow in the distance and lean out from the sides of a thin stem, and would cover them

/** White bark with black marks. The foot of an old birch is rough and dark. */
export function whiteBark(t, stem, { height, old = .5 }) {
  t.tube(stem, 6, TONE.woodLight, { light: .25, sky: .75 });
  t.bark(stem, { colors: [TONE.woodLight, TONE.woodLight, TONE.wood, TONE.frost], to: .62, width: .075, length: .42, cover: 1.9, light: .60, sky: .92, rough: .12 });
  t.bark(stem, { colors: [TONE.wood, TONE.woodDark], from: .58, to: .92, width: .05, length: .4, cover: 1.4, light: .5, sky: .85 });
  // where branches were, there are broad black scars, most of them below the crown. By these a birch is known from far away
  for (let i = 0, many = 18 + 2.4 * height; i < many; i++) {
    const { p, d, r } = stem.at(.045 + .6 * ((i + t.random()) / many) ** 1.7), n = toward(i * 2.4 + t.about(.5));
    if (r < .03) continue;
    if (i % 2) t.patch(add(p, n, r * .95), n, cross(d, n), r * 1.9, r * .85, TONE.mark);    // where strokes are too broad for them, on a small computer
    t.stroke(add(p, n, r), n, t.jitter(cross(d, n), .18), { mark: 'dab', length: r * t.between(1.2, 2.1), width: r * t.between(.45, .9), color: TONE.mark, light: .3, sky: .8, lift: ABOVE, kind: KIND.wood, wind: 0, rank: .02 + .6 * t.random() ** 2, limits: within(r * 2.4, r * 4.8) });
  }
  for (let i = 0; i < height * 10; i++) {
    const s = Math.pow(t.random(), 1.2) * .8, { p, d, r } = stem.at(s), n = toward(t.random() * 6.283), low = s * height < .7 * old;
    if (r < .022) continue;
    t.stroke(add(p, n, r), n, low ? t.jitter(d, .3) : t.jitter(cross(d, n), .22), low
      ? { mark: 'dry', length: t.between(.14, .30), width: r * t.between(.5, .8), color: TONE.mark, light: .3, sky: .7, lift: ABOVE, kind: KIND.wood, wind: 0, rank: .3 * t.random() }
      : { mark: t.random() < .5 ? 'flick' : 'dab', length: r * t.between(.8, 1.9), width: r * t.between(.22, .46), color: TONE.mark, light: .3 + t.about(.2), sky: .8, lift: ABOVE, kind: KIND.wood, wind: 0, rank: .15 + .7 * t.random(), limits: within(r * 1.1, r * 3) });
  }
}

/** Where the limbs of a birch are. The crown is an egg that is widest a third of the way up. bare: fewer and stronger limbs, because all of them can be seen. Returns { trunks, limbs, twigs }. */
export function grow(t, { height, stems, spread, wide, first, bare = false }) {
  const trunks = [], limbs = [], twigs = [], R = height * wide;
  for (let k = 0; k < stems; k++) {
    const turn = k * 6.283 / stems + t.about(.6) + 1, part = k ? t.between(.72, .92) : 1, tall = height * part, tilt = stems > 1 ? spread * t.between(.7, 1.2) : spread * .3, group = +(stems > 1), r = (.035 + height * .0125) * Math.sqrt(part) * (group ? .84 : 1), apart = group * (.03 + .7 * r);
    const stem = t.limb([Math.cos(turn) * apart, -.12, Math.sin(turn) * apart], add(toward(turn, 0).map(v => v * tilt), UP), tall + .1, [r, .008], { wild: .07, pull: [0, .10, 0], steps: 12 });
    trunks.push(stem);
    if (bare) for (let i = 0; i < 4; i++) { const u = .84 + .05 * i; twigs.push({ from: stem.at(u).p, way: add(UP, toward(i * 2.4), .45), long: R * .34, out: toward(i * 2.4), q: 1, u: 1 }); }      // its top
    let a = t.random() * 6;
    const many = Math.round(bare ? 5 + tall * 2.2 : 5 + tall * 3.3);
    for (let i = 0; i < many; i++) {
      const q = (i + t.random() * .6) / many, { p, r } = stem.at(mix(first, .98, q));
      const reach = R * (mix(.62, 1, ease(0, .3, q)) * Math.pow(1 - q, .62) + .10) * t.between(.72, 1.2) * (group ? .78 : 1);
      a += 2.4 + t.about(.5);
      const limb = t.limb(p, toward(a, mix(bare ? .78 : .62, 1.15, q) + t.about(.18)), reach * 1.22, [Math.min(r * .55, bare ? .042 : .028), .005], { wild: .2, pull: [0, (bare ? -.28 : -.75) / Math.max(.7, reach), 0], steps: 6 });
      limbs.push({ limb, reach, q, out: toward(a) });
      const count = Math.max(3, Math.round(reach * (bare ? 8 : 10)));
      for (let j = 0; j < count; j++) {
        const u = mix(bare ? .42 : .24, 1, ((j + t.random() * .7) / count) ** (bare ? .75 : 1)), { p: at, d } = limb.at(u), side = unit(add(cross(d, UP), d, .4)), k2 = j % 2 ? 1 : -1;
        twigs.push({ from: at, way: unit(add(add(d.map(v => v * (bare ? 1.1 : .7)), side, k2 * t.between(.3, .9)), UP, t.between(-.1, .3))), long: t.between(.5, 1) * (.5 + .5 * Math.min(1.3, reach)) * mix(1.1, .65, q), out: toward(a), q, u });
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
  const start = t.random() * 6.283, tint = t.about(.07), warm = t.random() < .3, big = Math.sqrt(a / .34), heart = Math.min(.96, big * Math.min(1, a / .28));
  const spread = (many, far, visit) => {
    for (let i = 0; i < many; i++) {
      const y = .95 - 1.8 * (i + t.random()) / many, r = Math.sqrt(1 - y * y), turn = start + i * 2.39996 + t.about(.6), q = [Math.cos(turn) * r, y, Math.sin(turn) * r], k = t.between(...far);
      visit([at[0] + q[0] * a * k, at[1] + q[1] * b * k, at[2] + q[2] * a * k], unit(add(add(q, out, .8), UP, .25)), ease(-.7, 1, q[1] * .75 + dot(q, out) * .6), q);
    }
  };
  const hang = (k = .5) => t.jitter(add(DOWN, out, .45), k);
  // broad strokes at the heart, which never look out, then sprays of leaves that make the outline, then touches of light
  spread(4, [.10, .45], (p, n, lit) => t.stroke(p, t.jitter(n, .3), hang(), { mark: t.random() < .7 + .3 * high ? 'spray' : 'dab', length: heart * t.between(.36, .52), width: heart * t.between(.22, .32), color: t.random() < .3 ? TONE.cool : lit > .55 && t.random() < .6 ? TONE.leaf : TONE.deep, light: mix(.38, .58, lit) + tint, sky: mix(.68, .92, lit), lift: 0, rank: .07 * t.random(), stay: t.random() < .25, wind: .3 }));
  spread(9, [.62, 1.06], (p, n, lit) => {
    const roll = t.random(), spray = t.random() < .78;
    t.stroke(p, t.jitter(n, .4), hang(.7), { mark: spray ? 'spray' : 'dab', length: big * (spray ? t.between(.34, .52) : t.between(.13, .21)), width: big * (spray ? t.between(.23, .34) : t.between(.07, .11)), color: roll < .2 * (1 - lit) ? TONE.cool : roll < .50 - .6 * lit ? TONE.deep : roll > 1.10 - .5 * lit ? (warm ? TONE.warm : TONE.light) : TONE.leaf, light: mix(.38, .62, lit) + .06 * high + tint + t.about(.08), sky: mix(.72, 1, lit), lift: .02 + .03 * lit, rank: .03 + .75 * t.random() ** 1.5, wind: .6 });
  });
  spread(6, [.92, 1.12], (p, n, lit) => {
    if (lit < .5) return;
    t.stroke(p, t.jitter(n, .4), hang(.9), { mark: t.random() < .65 ? 'spray' : 'dab', length: big * t.between(.17, .30), width: big * t.between(.10, .18), color: t.random() < .3 ? TONE.warm : TONE.light, light: .56 + .1 * high + t.about(.1), sky: 1, lift: .06, rank: .2 + 1.8 * t.random(), wind: .8 });
  });
  // the ends of the twigs hang. Only at the outside, where a birch has its veils
  for (let i = 0; i < 4 * outer * veil; i++) {
    if (t.random() > veil) continue;
    const turn = t.about(1.3), side = [out[0] * Math.cos(turn) - out[2] * Math.sin(turn), 0, out[0] * Math.sin(turn) + out[2] * Math.cos(turn)];
    t.stroke(add(add(at, side, a * t.between(.25, .75)), DOWN, b * t.between(.1, .5)), t.jitter(add(side, UP, .2), .3), t.jitter(add(DOWN, side, .12), .12), { mark: 'hanging', length: t.between(.45, .70), width: t.between(.15, .21), color: t.random() < .3 ? TONE.light : t.random() < .25 ? TONE.warm : TONE.leaf, light: .5 + t.about(.12), sky: .95, lift: .04, foot: true, rank: .15 + .85 * t.random(), wind: 1 });
  }
}

/** A birch in leaf: airy heaps of small leaves on steep limbs, twigs that hang at their ends, and the white stem showing through. */
export function birch(seed, { height = 6.8, stems = 1, spread = .12, wide = .27, first = .26, veil = .5 } = {}) {
  const t = new Plant(seed), tree = grow(t, { height, stems, spread, wide, first }), { trunks, limbs } = tree;
  trunks.forEach((stem, i) => whiteBark(t, stem, { height: i ? height * .8 : height }));
  for (const { limb, reach, q, out } of limbs) {
    if (reach > .6) t.tube(limb, 3, TONE.woodDark, { light: .3, sky: .6, step: 3, fine: true });      // too thin for strokes a few meters away, but without it the leaves would float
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
