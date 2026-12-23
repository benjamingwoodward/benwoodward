// What grows below the trees and stands taller than the grass: stems, umbels, spires, reeds, ferns, garden flowers.
// From the road these are seen small and only for a moment, so each has a few broad marks that say what it is, and fine ones for a closer look.
import { FAR } from '../painter.js';
import { TONE } from './dress.js';
import { add, cross, ease, KIND, mix, Plant, toward, unit, UP, within } from './plant.js';

const DOWN = [0, -1, 0];

/* A small plant. In the distance its blossoms do not grow into slabs, they rather disappear, and the broad marks at the foot stay. */
const plant = seed => new Plant(seed, FAR.flowers);
/* What carries a head has no point, is broader than a blade and may grow longer than a petal: a head should never be left without its stem. */
const stem = (height, until) => ({ mark: 'long', limits: within(.17, height), until });

/** A blade or a thin stem in two pulls of the brush, from its foot to its tip. lean: how far it goes to the side. bow: how much it bends over. Returns its tip. */
function blade(t, foot, out, height, { lean = .25, bow = .3, width = .035, color = TONE.leaf, light = .5, mark = 'flick', rank = .1 + .9 * t.random(), kind = KIND.leaf, ...more } = {}) {
  const first = unit(add(UP, out, lean)), second = unit(add(UP, out, lean + bow * 2)), long = height * .56, knee = add(foot, first, long), n = add(out, UP, .25);
  t.stroke(foot, n, first, { mark: mark === 'flick' ? 'long' : mark, length: long * 1.08, width, color, light: light - .10, sky: .7, lift: .01, foot: true, rank, wind: .35, kind, ...more });
  t.stroke(knee, n, second, { mark, length: long, width: width * .92, color, light: light + .04, sky: .95, lift: .015, foot: true, rank, wind: .75, kind, ...more });
  return add(knee, second, long * .9);
}
const line = (t, tip) => t.line([0, 0, 0], tip, .3), at = (a, far) => [Math.cos(a) * far, -.02, Math.sin(a) * far], done = (t, height, radius) => Object.assign(t, { height, radius });

/** Broad soft marks at the foot of a clump: they hold it together from far away and hide where it meets the ground. */
function clump(t, height, wide, many, colors = [TONE.deep, TONE.leaf]) {
  for (let i = 0; i < many; i++) { const a = i * 2.4 + t.about(.5), out = toward(a); t.stroke(at(a, wide * .4 * Math.sqrt(i / many)), add(out, UP, .4), t.jitter(add(UP, out, .35), .2), { mark: 'tuft', length: height * t.between(.8, 1.15), width: height * t.between(.6, .85), color: colors[i % colors.length], light: .36 + t.about(.08), sky: .6, lift: 0, foot: true, rank: .01 + .08 * t.random(), wind: .4 }); }
}

/** Tall grass with seed heads. */
export function grass(seed, { height = .75, wide = .3, blades = 22, heads = .5 } = {}) {
  const t = plant(seed);
  clump(t, height * .62, wide, 7, [TONE.leaf, TONE.light, TONE.leaf]);
  for (let i = 0; i < blades; i++) {
    const a = i * 2.4 + t.about(.6), out = toward(a), high = height * t.between(.6, 1.12), roll = t.random(), bears = t.random() < heads, until = t.between(.05, .09);
    const tip = blade(t, at(a, wide * .5 * t.random()), out, high, { lean: t.between(.08, .42), bow: t.between(.1, .45), width: bears ? .045 : t.between(.022, .04), color: roll < .3 ? TONE.light : roll < .42 ? TONE.warm : TONE.leaf, light: .5 + t.about(.12), ...bears && stem(height, until) });
    if (bears) t.stroke(tip, add(out, UP, .3), t.jitter(add(UP, out, .7), .2), { mark: 'needles', length: t.between(.13, .22), width: t.between(.05, .08), color: t.random() < .5 ? TONE.woodLight : TONE.warm, light: .55 + t.about(.1), sky: 1, lift: .03, foot: true, until, wind: .8 });
    if (i % 5 === 0) line(t, tip);
  }
  return done(t, height, wide);
}

/** Cow parsley: white umbels on thin stems, feathery leaves below. */
export function parsley(seed, { height = 1, stems = 4, wide = .3 } = {}) {
  const t = plant(seed);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + t.about(.4), out = toward(a, .35); t.stroke(add(at(a, .04), UP, t.between(.05, height * .4)), add(UP, out, .4), out, { mark: 'needles', length: t.between(.28, .42), width: t.between(.15, .22), color: i % 3 ? TONE.leaf : TONE.deep, light: .42 + t.about(.1), sky: .7, foot: true, rank: .04 + .5 * t.random(), wind: .45 }); }
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4 + t.about(.4), out = toward(a), tip = blade(t, at(a, .05), out, height * t.between(.72, 1.05), { lean: t.between(.1, .34), bow: .06, width: .04, color: TONE.wood, ...stem(height, .1) });
    line(t, tip);
    for (let j = 0; j < 2 + (i === 0); j++) {              // each stem carries two or three umbels
      const b = a + (j - .5) * 1.6 + t.about(.4), side = toward(b), top = add(add(tip, side, j ? .13 : 0), UP, j ? -.07 : 0), r = t.between(.075, .13), face = unit(add(UP, side, .25));
      t.stroke(top, face, side, { mark: 'leaves', length: r * 2.4, width: r * 1.8, color: t.random() < .6 ? TONE.flower : TONE.flowerB, light: .52, sky: .9, kind: KIND.flower, lift: .01, rank: .01 + .06 * t.random(), wind: .7 });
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
    t.stroke(add(at(a, wide * t.between(.1, .45)), UP, y), add(UP, out, .5), out, { mark: slim ? 'needles' : 'tuft', length: t.between(.16, .25), width: t.between(.10, .18), color: i % 4 ? TONE.leaf : TONE.deep, light: .42 + t.about(.1), sky: .7, foot: true, rank: .02 + .5 * t.random(), wind: .45 });
  }
  for (let i = 0; i < stems; i++) {
    const a = i * 2.4 + t.about(.4), out = toward(a), high = height * t.between(.72, 1.08), foot = at(a, wide * .45 * Math.sqrt(i / stems)), way = unit(add(UP, out, t.between(.04, .22))), part = t.between(.40, .52), spine = u => add(foot, way, high * u);
    t.stroke(foot, add(out, UP, .2), way, { mark: 'long', length: high * .75, width: .022, color: TONE.wood, light: .45, sky: .7, foot: true, rank: .3, wind: .3 });
    for (const [u, size] of [[.16, 1], [.48, .84], [.80, .56]]) t.stroke(spine(1 - part + part * u), add(out, UP, .2), t.jitter(way, .1), { mark: 'leaves', length: high * part * .50, width: (slim ? .10 : .135) * size, color: TONE.flower, light: .42 + .1 * u, sky: .9, kind: KIND.flower, lift: .01, rank: .01 + .04 * t.random(), wind: .6 });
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
    const a = i * 2.4 + t.about(.5), out = unit(add(toward(a), wind, .8)), foot = at(a, wide * Math.sqrt(i / stems)), high = height * t.between(.68, 1.08), bears = i % 3 === 0, until = t.between(.07, .11);
    const tip = blade(t, foot, out, high, { lean: t.between(.02, .15), bow: t.between(.02, .10), width: bears ? .05 : .026, color: t.random() < .3 ? TONE.warm : TONE.leaf, ...bears && stem(height, until) });
    if (i % 4 === 0) line(t, tip);
    for (let j = 0; j < 2; j++) { const side = toward(a + j * 3 + t.about(.8)); blade(t, add(foot, UP, high * t.between(.05, .4)), side, high * t.between(.42, .62), { lean: t.between(.25, .5), bow: t.between(.2, .5), width: t.between(.026, .042), color: t.random() < .4 ? TONE.light : TONE.leaf }); }
    if (!bears) continue;
    if (plume) for (let j = 0; j < 3; j++) t.stroke(add(tip, UP, -.08 * j), t.jitter(out, .4), add(DOWN, out, .8), { mark: 'needles', length: t.between(.2, .3), width: t.between(.08, .12), color: j ? TONE.flowerB : TONE.flower, light: .5 + t.about(.1), sky: 1, kind: KIND.flower, lift: .02, foot: true, until, wind: .8 });
    else { t.stroke(add(tip, UP, -.06), out, UP, { mark: 'loaded', length: .21, width: .05, color: TONE.mark, light: .5, sky: .95, kind: KIND.wood, lift: .03, until, wind: .6 }); t.stroke(add(tip, UP, -.04), toward(a + 2), UP, { mark: 'flick', length: .16, width: .025, color: TONE.woodLight, light: .6, sky: 1, kind: KIND.wood, lift: .05, rank: .5, wind: .6 }); }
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

/** A sunflower with heavy leaves. All heads look the same way, toward the morning. */
export function sunflower(seed, { height = 1.8, stalks = 3 } = {}) {
  const t = plant(seed), face = unit([1, .12, 0]);
  for (let i = 0; i < stalks; i++) {
    const a = i * 2.1 + .5, foot = at(a, i ? .22 : 0), high = height * (i ? t.between(.68, .9) : 1), stalk = t.limb(foot, [t.about(.06), 1, t.about(.06)], high, [.022, .015], { wild: .05, steps: 5 }), top = stalk.at(1).p;
    t.bark(stalk, { colors: [TONE.leaf, TONE.deep], width: .035, length: .4, light: .5 });
    for (const u of [.13, .38, .63, .87]) { const { p, d } = stalk.at(u); t.stroke(p, face, d, { length: high * .3, width: .065, color: TONE.leaf, light: .4, sky: .8, wind: .3, ...stem(high * .7, .16) }); }
    line(t, top);
    for (let j = 0; j < 7; j++) { const b = j * 2.4 + i, out = toward(b, .1), u = mix(.18, .84, j / 7), size = mix(.34, .2, u); t.stroke(stalk.at(u).p, add(UP, out, .35), add(out, UP, -.35), { mark: 'leaf', length: size, width: size * .78, color: j % 3 ? TONE.leaf : TONE.light, light: .44 + t.about(.1), sky: .85, lift: .02, foot: true, rank: .02 + .3 * t.random(), wind: .4 }); }
    const n = unit(add(add(face, UP, t.about(.2)), [0, 0, 1], t.about(.35))), x = unit(cross(UP, n)), y = cross(n, x), at2 = (b, r) => add(add(add(top, n, .05), x, Math.cos(b) * r), y, Math.sin(b) * r), ray = b => add(x.map(v => v * Math.cos(b)), y, Math.sin(b)), size = t.between(.85, 1.1);
    t.stroke(at2(0, 0), n, ray(1), { mark: 'dab', length: .30 * size, width: .27 * size, color: TONE.flowerB, light: .45, sky: .95, kind: KIND.flower, lift: .02, rank: .008, wind: .3 });
    for (let j = 0; j < 15; j++) { const b = j / 15 * 6.283 + t.about(.1); t.stroke(at2(b, .125 * size), t.jitter(n, .2), ray(b), { mark: 'leaf', length: .15 * size, width: .07, color: j % 3 ? TONE.flower : TONE.flowerB, light: .56 + t.about(.1), sky: 1, kind: KIND.flower, lift: .04, rank: .02 + .3 * t.random(), wind: .3 }); }
    for (let j = 0; j < 4; j++) t.stroke(at2(j * 1.6, .02), n, ray(j * 1.2), { mark: 'dab', length: .13 * size, width: .11 * size, color: j < 3 ? TONE.mark : TONE.wood, light: .4 + .1 * j, sky: .9, kind: KIND.wood, lift: .06 + .01 * j, rank: .02 + .1 * j, wind: .3 });
  }
  return done(t, height, .4);
}

/** Hollyhocks against a warm wall. */
export function hollyhock(seed, { height = 1.9, stalks = 4 } = {}) {
  const t = plant(seed);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, out = toward(a, .2); t.stroke(add(at(a, .08), UP, t.between(.05, .4)), add(UP, out, .4), out, { mark: 'leaves', length: t.between(.28, .4), width: t.between(.2, .28), color: i % 3 ? TONE.leaf : TONE.deep, light: .42 + t.about(.08), sky: .7, foot: true, rank: .02 + .3 * t.random(), wind: .4 }); }
  for (let i = 0; i < stalks; i++) {
    const a = i * 2.4 + t.about(.3), high = height * t.between(.66, 1.05), stalk = t.limb(at(a, .16 * Math.sqrt(i)), [t.about(.08), 1, t.about(.08)], high, [.02, .008], { wild: .05, steps: 5 }), many = Math.round(high * 8), second = t.random() < .5;
    t.bark(stalk, { colors: [TONE.leaf, TONE.wood], width: .03, length: .4 });
    line(t, stalk.at(1).p);
    for (const [u, size] of [[.42, .26], [.62, .22], [.82, .15]]) t.stroke(stalk.at(u).p, toward(i * 2.4 + u * 9, .2), t.jitter(UP, .3), { mark: 'leaves', length: size * 1.3, width: size, color: second ? TONE.flowerB : TONE.flower, light: .42, sky: .9, kind: KIND.flower, lift: .01, rank: .01 + .04 * t.random(), wind: .4 });      // all blossoms together
    for (let j = 0; j < many; j++) {
      const u = mix(.3, .98, j / many), out = toward(j * 2.4 + i, .15), size = mix(.15, .045, ease(.3, 1, u)), p = add(stalk.at(u).p, out, .03 + size * .3), color = second === t.random() < .85 ? TONE.flower : TONE.flowerB;
      t.stroke(p, out, t.jitter(UP, .6), { mark: 'leaf', length: size * 1.15, width: size * 1.05, color, light: .5 + t.about(.12), sky: .95, kind: KIND.flower, lift: .03, rank: .01 + .2 * t.random(), wind: .4 });
      if (u < .8) t.stroke(add(p, out, .01), out, UP, { mark: 'dab', length: size * .34, width: size * .32, color: TONE.mark, light: .5, sky: .95, kind: KIND.flower, lift: .06, rank: .5 + .5 * t.random(), wind: .4 });
    }
  }
  return done(t, height, .35);
}

/** Heather and blueberry: low cushions of the autumn wood. */
export function heather(seed, { height = .34, wide = .55 } = {}) {
  const t = plant(seed);
  t.lump([0, 0, 0], [wide * .8, height * .62, wide * .7], { color: TONE.deep, light: .32, sky: .5, rough: .2 });
  clump(t, height * .8, wide, 6, [TONE.leaf, TONE.deep, TONE.flower]);
  for (let i = 0; i < 74; i++) {
    const a = i * 2.4, far = Math.sqrt(i / 74), out = toward(a), p = add([Math.cos(a) * far * wide * .9, 0, Math.sin(a) * far * wide * .8], UP, height * .62 * Math.sqrt(1 - far * far * .9)), n = add(UP, out, far), purple = Math.sin(a * 1.3 + far * 5 + seed) > -.25;
    if (i % 2) t.stroke(p, add(out, UP, .6), t.jitter(add(UP, out, .5 * far), .25), { mark: 'tuft', length: t.between(.12, .2), width: t.between(.10, .16), color: purple ? TONE.leaf : t.random() < .5 ? TONE.warm : TONE.light, light: .42 + t.about(.1), sky: .8, lift: .01, foot: true, rank: .02 + .6 * t.random(), wind: .3 });
    if (purple) t.stroke(add(p, UP, .05), t.jitter(n, .3), t.jitter(UP, .4), { mark: t.random() < .6 ? 'leaves' : 'dab', length: t.between(.09, .15), width: t.between(.06, .09), color: i % 3 ? TONE.flower : TONE.flowerB, light: .5 + t.about(.12), sky: 1, kind: KIND.flower, lift: .04, rank: .02 + .6 * t.random(), wind: .4 });
  }
  t.line([-wide, 0, 0], [0, height, 0], .3); t.line([0, height, 0], [wide, 0, 0], .3);
  return done(t, height, wide);
}

/** Dry stalks that stick out of the snow, each with a small white cap. */
export function stalks(seed, { height = .65, many = 9, wide = .3 } = {}) {
  const t = plant(seed);
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + t.about(.5), out = toward(a), high = height * t.between(.5, 1.1), umbel = t.random() < .45, until = t.between(.06, .11), tip = blade(t, at(a, wide * Math.sqrt(i / many)), out, high, { lean: t.between(.02, .3), bow: umbel ? .04 : t.between(.1, .4), width: .036, color: t.random() < .4 ? TONE.wood : TONE.leaf, kind: KIND.wood, ...stem(height, until) });
    if (i % 2) line(t, tip);
    if (umbel) for (let j = 0; j < 5; j++) t.stroke(tip, toward(j * 1.3), add(UP, toward(j * 1.257), .9), { mark: 'flick', length: .10, width: .016, color: TONE.leaf, light: .5, sky: 1, kind: KIND.wood, lift: .02, foot: true, rank: .4 + .6 * t.random(), wind: .7 });
    else t.stroke(tip, out, add(UP, out, .6), { mark: 'dry', length: .16, width: .05, color: TONE.woodLight, light: .55, sky: 1, kind: KIND.wood, lift: .02, until, wind: .8 });
    if (t.random() < .6) t.stroke(add(tip, UP, umbel ? .10 : .03), UP, toward(a + 1), { mark: 'dab', length: .10, width: .07, color: TONE.snow, light: .55, sky: 1, kind: KIND.snow, lift: .05, until, wind: .7 });
  }
  for (let i = 0; i < 3; i++) t.stroke(at(i * 2.1, wide * .4), t.jitter(UP, .2), toward(i * 2 + 1), { mark: 'loaded', length: t.between(.24, .4), width: t.between(.10, .16), color: TONE.snow, light: .48, sky: .9, kind: KIND.snow, lift: .02, rank: .1 + .3 * t.random(), wind: 0 });
  return done(t, height, wide);
}
