// Trees of the warm and dry regions: palms, poplars that stand like columns, mesquites.
import { foliage, oak } from './broadleaf.js';
import { TONE } from './dress.js';
import { footing, outline } from './foot.js';
import { add, cross, KIND, mix, Plant, toward, unit, UP } from './plant.js';

const DOWN = [0, -1, 0];

/** A palm: a ringed stem that bends a little, and long fronds that rise from its top, swing over and hang. */
export function palm(seed, { height = 6.8, lean = .14, fronds = 15, long = .34 } = {}) {
  const t = new Plant(seed), r0 = .07 + height * .010, stem = t.limb([0, -.12, 0], [lean, 1, t.about(.06)], height * .84, [r0 * 1.35, r0 * .85], { wild: .05, pull: [-lean * .09, 0, 0], steps: 11 }), top = stem.at(1).p, tips = [];
  t.tube(stem, 7, TONE.wood, { light: .42, sky: .8 });
  t.bark(stem, { colors: [TONE.woodDark, TONE.wood, TONE.wood, TONE.woodLight, TONE.mark], width: .085, length: .20, cover: 1.9, sky: .85 });
  t.lump(add(top, UP, .05), [r0 * 2.6, .34, r0 * 2.6], { color: TONE.deep, light: .3, kind: KIND.leaf, sky: .5, fine: 0 });
  for (let i = 0; i < fronds; i++) {
    const q = (i + .5) / fronds, turn = i * 2.39996 + t.about(.25), pitch = mix(1.25, -.35, Math.pow(q, .85)) + t.about(.1), size = height * long * mix(.78, 1.08, Math.sin(q * 2.6)) * t.between(.9, 1.1), dry = q > .9;
    const rib = t.limb(add(top, UP, .1), toward(turn, pitch), size, [.034, .008], { pull: [0, -.62 - .25 * q, 0], wild: .05, steps: 8 }), colors = dry ? [TONE.flower, TONE.flowerB] : [TONE.light, TONE.leaf];
    t.bark(rib, { colors, width: .04, length: .4, sky: .85, light: .55 });
    const { p: heart, d: way } = rib.at(.55), side = unit(cross(way, UP));
    if (!dry) t.lump(heart, [size * .36, .045, size * .13], { axes: [way, unit(cross(side, way)), side], color: TONE.deep, light: .34, sky: .6, fine: 0, rough: .1 });
    const many = Math.round(size * 9);
    for (let j = 0; j < many; j++) {                    // leaflets to both sides, longest in the middle, hanging the more the farther out they are
      const u = mix(.10, 1, (j + t.random() * .6) / many), { p, d } = rib.at(u), over = unit(cross(d, UP)), wide = size * (.10 + .24 * Math.sin(Math.PI * Math.min(1, .12 + u * .86)));
      for (const k of [-1, 1]) {
        const roll = t.random(), out = unit(add(add(over.map(v => v * k), d, .55 + .5 * u), DOWN, .32 + .42 * u + t.about(.12)));
        t.stroke(p, t.jitter(add(UP, over, k * -.35), .2), out, { mark: 'flick', length: wide * t.between(.85, 1.2), width: t.between(.055, .085), foot: true, wind: .5 + .5 * u, sky: mix(.62, 1, 1 - q), light: mix(.62, .38, q) + t.about(.1),
          color: dry ? (roll < .5 ? TONE.flower : TONE.flowerB) : roll < .16 ? TONE.cool : roll < .34 + .3 * q ? TONE.deep : roll > .82 - .2 * (1 - q) ? TONE.light : roll > .74 ? TONE.warm : TONE.leaf });
      }
      if (j % 4 === 0) t.stroke(p, t.jitter(UP, .2), d, { mark: 'dab', length: size * .24, width: size * .10, color: dry ? TONE.flowerB : q > .6 ? TONE.deep : TONE.leaf, light: mix(.55, .32, q), sky: .75, rank: .25 * t.random(), stay: j % 8 === 0 });
    }
    const tip = rib.at(1).p; tips.push(tip); t.line(top, rib.at(.5).p, .3); t.line(rib.at(.5).p, tip, .6);
  }
  t.line([0, 0, 0], top, 1); footing(t, .8, { leaves: 6, grass: 18 });
  return Object.assign(t, { height, radius: height * long });
}

/** A poplar: a column of leaves from the knee up to a blunt point. */
export function poplar(seed, { height = 7.6, wide = .115, leaf = .36 } = {}) {
  const t = new Plant(seed), R = height * wide, r0 = .035 + height * .010, stem = t.limb([0, -.12, 0], [t.about(.03), 1, t.about(.03)], height * .9, [r0 * 1.2, .02], { wild: .05, steps: 9 }), heads = [], rows = Math.round(height / (R * .82));
  t.tube(stem, 6, TONE.woodDark, { sky: .6, to: .7 });
  t.bark(stem, { colors: [TONE.woodDark, TONE.wood, TONE.wood, TONE.woodLight], to: .4, width: .07, length: .34, cover: 1.7, sky: .8 });
  for (let i = 0; i < rows; i++) {
    const q = (i + .5) / rows, y = mix(height * .13, height * .95, q), girth = R * Math.pow(Math.sin(Math.PI * mix(.16, .93, q)), .55), round = q > .86 ? 1 : 3, turn = i * 1.1 + t.about(.4);
    for (let k = 0; k < round; k++) { const o = toward(turn + k * 2.094 + t.about(.3)), size = girth * (round === 1 ? .9 : t.between(.52, .70)); heads.push({ at: add([stem.at(Math.min(q, .99)).p[0], y + t.about(.12), stem.at(Math.min(q, .99)).p[2]], o, round === 1 ? 0 : girth * .46), size: [size, size * t.between(1.15, 1.5), size] }); }
  }
  foliage(t, heads, { middle: [0, height * .45, 0], leaf });
  t.line([0, 0, 0], [0, height, 0], 1); outline(t, heads.flatMap(({ at, size }) => [0, 1, 2, 3, 4, 5].map(i => add(at, [Math.cos(i) * size[0], Math.sin(i) * size[1], Math.cos(i * 2) * size[2]]))), 12);
  footing(t, R * 1.3, { leaves: 24, grass: 16 });
  return Object.assign(t, { height, radius: R });
}

/** A mesquite: low and wide, twisted wood, fine airy leaves. */
export const mesquite = (seed, { height = 3.5, ...more } = {}) => oak(seed, { height, wide: .66, fork: .22, heads: 17, gaps: .26, lean: .3, leaf: .25, ...more });
