// What grows below the trees and stands taller than the grass: stems, umbels, spires, reeds, ferns, and what is left of them in winter.
// From the road these are seen small and only for a moment, so each has a few broad marks that say what it is, and fine ones for a closer look.
import { FAR } from '../painter.js';
import { TONE } from './dress.js';
import { add, KIND, Limb, mix, Plant, toward, unit, UP, within } from './plant.js';

const DOWN = [0, -1, 0], BROAD = within(.26, .9);        // BROAD: marks that say what it is stay as long as the stems do, also where only broad strokes are left

/* A small plant. In the distance its blossoms do not grow into slabs, they rather disappear, and the broad marks at the foot stay. */
export const plant = seed => new Plant(seed, FAR.flowers);
/* What carries a head stands in the dark shape as well, r thick at its foot: it can be thinner there than any brush, and no head is left without its stem. */
const hold = (t, points, r, color) => t.tube(new Limb(points, points.map((_, i) => mix(r, r * .6, i / (points.length - 1)))), 3, color, { light: .5, sky: .85, fine: true });

/** A blade or a thin stem in two pulls of the brush, from its foot to its tip. lean: how far it goes to the side. bow: how much it bends over. firm: how thick it is if it carries something. Returns its tip. */
function blade(t, foot, out, height, { lean = .25, bow = .3, width = .035, color = TONE.leaf, light = .5, mark = 'flick', rank = .1 + .9 * t.random(), kind = KIND.leaf, firm = 0 } = {}) {
  const first = unit(add(UP, out, lean)), second = unit(add(UP, out, lean + bow * 2)), long = height * .56, knee = add(foot, first, long), n = add(out, UP, .25), tip = add(knee, second, long * .9);
  t.stroke(foot, n, first, { mark: mark === 'flick' ? 'long' : mark, length: long * 1.08, width, color, light: light - .10, sky: .7, lift: .01, foot: true, rank, wind: .35, kind });
  t.stroke(knee, n, second, { mark, length: long, width: width * .92, color, light: light + .04, sky: .95, lift: .015, foot: true, rank, wind: .75, kind });
  if (firm) hold(t, [foot, knee, tip], firm, color);
  return tip;
}
export const line = (t, tip) => t.line([0, 0, 0], tip, .3), at = (a, far) => [Math.cos(a) * far, -.02, Math.sin(a) * far], done = (t, height, radius) => Object.assign(t, { height, radius });

/** Broad soft marks at the foot of a clump: they hold it together from far away and hide where it meets the ground. */
function clump(t, height, wide, many, colors = [TONE.deep, TONE.leaf]) {
  for (let i = 0; i < many; i++) { const a = i * 2.4 + t.about(.5), out = toward(a); t.stroke(at(a, wide * .4 * Math.sqrt(i / many)), add(out, UP, .4), t.jitter(add(UP, out, .35), .2), { mark: 'tuft', length: height * t.between(.8, 1.15), width: height * t.between(.6, .85), color: colors[i % colors.length], light: .36 + t.about(.08), sky: .6, lift: 0, foot: true, rank: .01 + .08 * t.random(), wind: .4 }); }
}

/** Tall grass with seed heads. */
export function grass(seed, { height = .75, wide = .3, blades = 22, heads = .5 } = {}) {
  const t = plant(seed);
  clump(t, height * .62, wide, 7, [TONE.leaf, TONE.light, TONE.leaf]);
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4 + t.about(.6), out = toward(a), high = height * t.between(.6, 1.12), roll = t.random(), bears = t.random() < heads;
    const tip = blade(t, at(a, wide * .5 * t.random()), out, high, { lean: t.between(.08, .42), bow: t.between(.1, .45), width: t.between(.022, .04), color: roll < .3 ? TONE.light : roll < .42 ? TONE.warm : TONE.leaf, light: .5 + t.about(.12), firm: bears && .008 });
    if (bears) t.stroke(tip, add(out, UP, .3), t.jitter(add(UP, out, .7), .2), { mark: 'needles', length: t.between(.13, .22), width: t.between(.05, .08), color: t.random() < .5 ? TONE.woodLight : TONE.warm, light: .55 + t.about(.1), sky: 1, lift: .03, foot: true, rank: .02 + .5 * t.random(), wind: .8 });
    if (i % 5 === 0) line(t, tip);
  }
  return done(t, height, wide);
}

/** Cow parsley: white umbels on thin stems, feathery leaves below. */
export function parsley(seed, { height = 1, stems = 4, wide = .3 } = {}) {
  const t = plant(seed);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + t.about(.4), out = toward(a, .35); t.stroke(add(at(a, .04), UP, t.between(.05, height * .4)), add(UP, out, .4), out, { mark: 'needles', length: t.between(.28, .42), width: t.between(.15, .22), color: i % 3 ? TONE.leaf : TONE.deep, light: .42 + t.about(.1), sky: .7, foot: true, rank: .04 + .5 * t.random(), wind: .45 }); }
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4 + t.about(.4), out = toward(a), tip = blade(t, at(a, .05), out, height * t.between(.72, 1.05), { lean: t.between(.1, .34), bow: .06, width: .03, color: TONE.wood, firm: .012 });
    line(t, tip);
    for (let j = 0; j < 2 + (i === 0); j++) {              // each stem carries two or three umbels
      const b = a + (j - .5) * 1.6 + t.about(.4), side = toward(b), top = add(add(tip, side, j ? .13 : 0), UP, j ? -.07 : 0), r = t.between(.075, .13), face = unit(add(UP, side, .25));
      if (j) hold(t, [add(tip, UP, -.24), top], .008, TONE.wood);
      t.stroke(top, face, side, { mark: 'leaves', length: r * 2.4, width: r * 1.8, color: t.random() < .6 ? TONE.flower : TONE.flowerB, light: .52, sky: .9, kind: KIND.flower, lift: .01, limits: BROAD, rank: .01 + .06 * t.random(), wind: .7 });
      for (let k = 0; k < 9; k++) { const c = k * 2.4, far = r * Math.sqrt(k / 9), o = toward(c); t.stroke(add(add(top, o, far), UP, .025 - far * .3), add(UP, o, .4), t.jitter(o, .3), { mark: 'leaves', length: t.between(.06, .095), width: t.between(.045, .065), color: TONE.flower, light: .62 + t.about(.1), sky: 1, kind: KIND.flower, lift: .03, rank: .06 + .7 * t.random(), wind: .7 }); }
    }
  }
  return done(t, height, wide);
}

/** Lupins, fireweed, foxgloves: a spire of blossoms that gets thinner and lighter toward its tip. slim: a loose spire with narrow leaves. */
export function spire(seed, { height = .85, stems = 5, wide = .3, slim = false } = {}) {
  const t = plant(seed);
  for (let i = 0; i < stems * 3; i++) {
    const a = i * 2.4 + t.about(.4), out = toward(a, .3), y = height * (slim ? t.between(.1, .5) : t.between(.08, .38));
    t.stroke(add(at(a, wide * t.between(.1, .45)), UP, y), add(UP, out, .5), out, { mark: slim ? 'needles' : 'tuft', length: t.between(.16, .25), width: t.between(.10, .18), color: i % 4 ? TONE.leaf : TONE.deep, light: .42 + t.about(.1), sky: .7, foot: true, limits: BROAD, rank: .02 + .5 * t.random(), wind: .45 });
  }
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4 + t.about(.4), out = toward(a), high = height * t.between(.72, 1.08), foot = at(a, wide * .45 * Math.sqrt(i / stems)), way = unit(add(UP, out, t.between(.04, .22))), part = t.between(.40, .52), spine = u => add(foot, way, high * u);
    t.stroke(foot, add(out, UP, .2), way, { mark: 'long', length: high * .75, width: .022, color: TONE.wood, light: .45, sky: .7, foot: true, rank: .3, wind: .3 });
    hold(t, [foot, spine(1 - part * .7)], .012, TONE.wood);
    for (const [u, size] of [[.16, 1], [.48, .84], [.80, .56]]) t.stroke(spine(1 - part + part * u), add(out, UP, .2), t.jitter(way, .1), { mark: 'leaves', length: high * part * .50, width: (slim ? .10 : .135) * size, color: TONE.flower, light: .42 + .1 * u, sky: .9, kind: KIND.flower, lift: .01, limits: BROAD, rank: .01 + .04 * t.random(), wind: .6 });
    const rows = Math.round(high * part / .035);
    for (let j = 0; j < rows; j++) {
      const u = j / rows, r = mix(.045, .010, u), b = j * 2.4;
      for (const c of [0, 2.1]) { const o = toward(b + c, .25); t.stroke(add(spine(1 - part + part * u), o, r), o, add(o, UP, .5), { mark: 'leaf', length: mix(.075, .04, u), width: mix(.05, .028, u), color: u > .62 || t.random() < .25 ? TONE.flowerB : TONE.flower, light: .5 + .14 * u + t.about(.1), sky: 1, kind: KIND.flower, lift: .03, rank: .1 + .9 * t.random(), wind: .6 }); }
    }
    line(t, spine(1));
  }
  return done(t, height, wide);
}

/** Reeds at the shore. plume: feathery heads instead of brown clubs. */
export function reeds(seed, { height = 1.6, wide = .5, stems = 18, plume = false } = {}) {
  const t = plant(seed), wind = toward(t.random() * 6.28);
  clump(t, height * .5, wide, 5);
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4 + t.about(.5), out = unit(add(toward(a), wind, .8)), foot = at(a, wide * Math.sqrt(i / stems)), high = height * t.between(.68, 1.08), bears = i % 3 === 0;
    const tip = blade(t, foot, out, high, { lean: t.between(.02, .15), bow: t.between(.02, .10), width: .026, color: t.random() < .3 ? TONE.warm : TONE.leaf, firm: bears && .012 });
    if (i % 4 === 0) line(t, tip);
    for (let j = 0; j < 2; j++) { const side = toward(a + j * 3 + t.about(.8)); blade(t, add(foot, UP, high * t.between(.05, .4)), side, high * t.between(.42, .62), { lean: t.between(.25, .5), bow: t.between(.2, .5), width: t.between(.026, .042), color: t.random() < .4 ? TONE.light : TONE.leaf }); }
    if (!bears) continue;
    if (plume) for (let j = 0; j < 3; j++) t.stroke(add(tip, UP, -.08 * j), t.jitter(out, .4), add(DOWN, out, .8), { mark: 'needles', length: t.between(.2, .3), width: t.between(.08, .12), color: j ? TONE.flowerB : TONE.flower, light: .5 + t.about(.1), sky: 1, kind: KIND.flower, lift: .02, foot: true, rank: .05 + .4 * t.random(), wind: .8 });
    else { t.stroke(add(tip, UP, -.06), out, UP, { mark: 'loaded', length: .21, width: .05, color: TONE.mark, light: .5, sky: .95, kind: KIND.wood, lift: .03, rank: .05 + .5 * t.random(), wind: .6 }); t.stroke(add(tip, UP, -.04), toward(a + 2), UP, { mark: 'flick', length: .16, width: .025, color: TONE.woodLight, light: .6, sky: 1, kind: KIND.wood, lift: .05, rank: .5, wind: .6 }); }
  }
  return done(t, height, wide);
}

/** A fern: fronds that rise and bow outward. */
export function fern(seed, { height = .6, wide = .55, fronds = 9 } = {}) {
  const t = plant(seed);
  for (let i = 0; i < fronds; i++) {
    const a = i * 2.4 + t.about(.3), out = toward(a), long = wide * t.between(.8, 1.15), steps = 4;
    let p = at(a, .03);
    for (let j = 0; j < steps; j++) {
      const u = (j + .5) / steps, d = unit(add(out, UP, mix(1.9, -.55, u) * height / wide * .8)), step = long * 1.25 / steps;
      t.stroke(p, unit(add(UP, out, mix(-.7, .5, u))), d, { mark: 'needles', length: step * 1.5, width: mix(.24, .09, u) * (.6 + .5 * height), color: (i + j) % 4 === 0 ? TONE.light : t.random() < .25 ? TONE.deep : TONE.leaf, light: .42 + .18 * u + t.about(.08), sky: mix(.6, 1, u), lift: .02, foot: true, rank: .02 + .6 * t.random(), wind: .3 + .5 * u });
      const next = add(p, d, step); if (j % 2) t.line(p, next, .3); p = next;
    }
  }
  return done(t, height, wide);
}

/** Heather and blueberry: low cushions of the autumn wood. */
export function heather(seed, { height = .34, wide = .55 } = {}) {
  const t = plant(seed);
  t.lump([0, 0, 0], [wide * .8, height * .62, wide * .7], { color: TONE.leaf, light: .4, sky: .75, rough: .2, near: true });
  // these few are the whole cushion when all its blossoms have left in the distance. Its bare dark shape would lie in the grass like a stone
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + t.about(.3), far = .72 * Math.sqrt(i / 7), out = toward(a), p = add([Math.cos(a) * far * wide, 0, Math.sin(a) * far * wide * .9], UP, height * .6 * Math.sqrt(1 - far * far));
    t.stroke(p, add(UP, out, far * 1.2), t.jitter(add(out, UP, .3), .5), { mark: 'dab', length: wide * t.between(.5, .7), width: wide * t.between(.34, .46), color: i % 4 === 3 ? TONE.leaf : i % 2 ? TONE.flower : TONE.flowerB, light: .46 + t.about(.08), sky: .95, kind: KIND.flower, lift: .02, limits: within(wide * .6, wide * .9), stay: true, wind: .3 });
  }
  clump(t, height * .8, wide, 6, [TONE.leaf, TONE.deep, TONE.flower]);
  for (let i = 0; i < 74; i++) {
    const a = i * 2.4, far = Math.sqrt(i / 74), out = toward(a), p = add([Math.cos(a) * far * wide * .9, 0, Math.sin(a) * far * wide * .8], UP, height * .62 * Math.sqrt(1 - far * far * .9)), n = add(UP, out, far), purple = Math.sin(a * 1.3 + far * 5 + seed) > -.25;
    if (i % 2) t.stroke(p, add(out, UP, .6), t.jitter(add(UP, out, .5 * far), .25), { mark: 'tuft', length: t.between(.12, .2), width: t.between(.10, .16), color: purple ? TONE.leaf : t.random() < .5 ? TONE.warm : TONE.light, light: .42 + t.about(.1), sky: .8, lift: .01, foot: true, rank: .02 + .6 * t.random(), wind: .3 });
    if (purple) t.stroke(add(p, UP, .05), t.jitter(n, .3), t.jitter(UP, .4), { mark: t.random() < .6 ? 'leaves' : 'dab', length: t.between(.09, .15), width: t.between(.06, .09), color: i % 3 ? TONE.flower : TONE.flowerB, light: .5 + t.about(.12), sky: 1, kind: KIND.flower, lift: .04, rank: .02 + .6 * t.random(), wind: .4 });
  }
  t.line([-wide, 0, 0], [0, height, 0], .3); t.line([0, height, 0], [wide, 0, 0], .3);
  return done(t, height, wide);
}

/** What sticks out of the snow: fans of old grass, whose blades are finer than any single stroke could be, and stems with empty umbels that carry a small white cap. */
export function stalks(seed, { height = .65, wide = .3, fans = 5, umbels = 3 } = {}) {
  const t = plant(seed);
  for (let i = 0; i < fans; i++) {
    const a = i * 2.4 + t.about(.5), out = toward(a), high = height * t.between(.55, .95), roll = t.random();
    t.stroke(at(a, wide * .6 * Math.sqrt(i / fans)), t.jitter(add(out, UP, .2), .3), add(UP, out, t.between(.1, .6)), { mark: 'tuft', length: high, width: high * t.between(.4, .6), color: roll < .45 ? TONE.leaf : roll < .75 ? TONE.light : TONE.wood, light: .5 + t.about(.12), sky: .95, kind: KIND.wood, foot: true, rank: .3 * t.random(), wind: .6 });
    if (i % 2) line(t, add(at(a, wide * .3), add(UP, out, .3), high * .8));
  }
  for (let i = 0; i < umbels; i++) {
    const a = i * 2.1 + t.about(.6), out = toward(a), high = height * t.between(.8, 1.15), tip = blade(t, at(a, wide * t.between(.2, .7)), out, high, { lean: t.between(.05, .3), bow: .12, width: .022, color: TONE.wood, kind: KIND.wood, firm: .009 });
    line(t, tip);
    for (let j = 0; j < 2; j++) t.stroke(add(tip, UP, -.04), toward(a + j * 1.5), t.jitter(UP, .2), { mark: 'twigs', length: .20, width: .17, color: j ? TONE.wood : TONE.leaf, light: .5, sky: 1, kind: KIND.wood, lift: .02, foot: true, rank: .2 + .5 * t.random(), wind: .7 });
    if (t.random() < .7) t.stroke(add(tip, UP, .12), UP, toward(a + 1), { mark: 'dab', length: .12, width: .08, color: TONE.snow, light: .55, sky: 1, kind: KIND.snow, lift: .05, rank: .2 + .6 * t.random(), wind: .7 });
  }
  for (let i = 0; i < 3; i++) t.stroke(at(i * 2.1, wide * .4), t.jitter(UP, .2), toward(i * 2 + 1), { mark: 'loaded', length: t.between(.24, .4), width: t.between(.10, .16), color: TONE.snow, light: .48, sky: .9, kind: KIND.snow, lift: .02, rank: .1 + .3 * t.random(), wind: 0 });
  return done(t, height, wide);
}
