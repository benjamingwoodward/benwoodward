// Spruce, pine and juniper.
import { cloud, flame, spire, tier } from './distance.js';
import { TONE } from './dress.js';
import { add, along, cross, ease, KIND, mix, Plant, toward, unit, UP, within } from './plant.js';

const NEEDLE = { kind: KIND.needle, wind: .25 };

/** What a spruce branch carries: needles to both sides, a curtain that hangs from it, and snow on its back. */
function spruceBranch(t, from, turn, pitch, reach, { q, droop, load, high }) {
  const steps = 5, points = [from], out = toward(turn), side = [-out[2], 0, out[0]], young = ease(.75, 1, q);
  // it leaves the trunk at its pitch, sags under its own weight, and lifts its tip
  for (let i = 1, p = from; i <= steps; i++) { const s = i / steps, angle = pitch - droop * (1 - young) * Math.sin(s * 2.4) + .55 * s * s; points.push(p = add(p, toward(turn, angle), reach / steps)); }
  const at = s => { const k = Math.min(steps - 1, Math.floor(s * steps)), f = s * steps - k; return { p: points[k].map((v, i) => mix(v, points[k + 1][i], f)), d: unit(add(points[k + 1], points[k], -1)) }; };
  const wide = Math.min(.17, .10 + reach * .06), middle = at(.55), limits = within(high * .7, reach * 1.1);

  // the dark body of the branch has a stroke for each side. A single one would be seen edge on, and then half of it lies in front of the snow
  for (const k of [-1, 1]) t.stroke(add(add(middle.p, UP, -.05), side, k * .03), add(add(side.map(v => v * k), out, .4), UP, .45), middle.d, { mark: 'dab', length: reach * .8, width: Math.min(.19, reach * .22 + .03), color: TONE.deep, light: .35 + t.about(.15), sky: .42, lift: 0, rank: .3 + .5 * t.random(), limits, ...NEEDLE });
  const many = Math.max(2, Math.round(reach / .15));
  for (let i = 0; i < many; i++) {
    const s = mix(.22, .96, (i + t.random() * .6) / many), { p, d } = at(s), outer = ease(.3, 1, s), long = mix(.34, .22, s) * (.55 + .45 * Math.min(1, reach / .7));
    for (const k of [-1, 1]) {
      const way = unit(add(add(d, side, k * mix(1.15, .55, s)), UP, -.18 - .2 * droop));
      t.stroke(p, t.jitter(add(add(out.map(v => v * .55), UP, .6), side, k * .35), .22), way, { mark: 'needles', length: long * t.between(.85, 1.25), width: wide * t.between(1, 1.35), color: t.random() < .18 ? TONE.cool : TONE.leaf, light: .34 + .3 * outer + t.about(.12), sky: mix(.5, .85, outer), lift: .03, foot: true, limits, ...NEEDLE });
    }
    if (q < .9) {
      const way = [out[0] * .35 + t.about(.25), -1, out[2] * .35 + t.about(.25)];
      t.stroke(add(p, side, t.about(.10 * reach)), t.jitter(add(out, UP, .12), .3), way, { mark: 'needles', length: long * t.between(.9, 1.3), width: wide * 1.05, color: t.random() < .4 ? TONE.deep : TONE.leaf, light: .3 + .22 * outer + t.about(.1), sky: mix(.42, .7, outer), lift: .02, foot: true, limits, ...NEEDLE });
    }
  }
  const tip = at(.86);
  t.stroke(tip.p, add(out, UP, .8), tip.d, { mark: 'needles', length: .26 + .06 * reach, width: wide, color: t.random() < .5 ? TONE.light : TONE.leaf, light: .62 + t.about(.12), sky: .95, lift: .05, foot: true, limits, ...NEEDLE });
  for (let i = 0; i < 2; i++) { const { p, d } = at(t.between(.35, .9)); t.stroke(add(add(p, UP, .04), side, t.about(.12)), t.jitter(add(UP, out, .4), .2), add(d, side, t.about(.7)), { mark: 'needles', length: .17, width: .085, color: t.random() < .4 ? TONE.warm : TONE.light, light: .6 + t.about(.15), sky: 1, lift: .07, rank: .5 + .5 * t.random(), limits, ...NEEDLE }); }

  // snow lies in cushions, thick over the outer half, and rolls over the tip
  if (reach > .22 && t.random() < load) {
    const { p, d } = at(.62), long = reach * t.between(.62, .78), across = Math.min(.30, reach * .30 + .05), thick = .05 + .07 * Math.min(1, reach), over = add(p, UP, .035), cushion = within(across * 1.1, long);
    const axis = [d, along(UP, d), null]; axis[2] = cross(axis[0], axis[1]);
    if (reach > .3) t.lump(over, [long * .5, thick, across * .62], { axes: axis, color: TONE.snow, light: .5, kind: KIND.snow, sky: .8, fine: 0, rough: .08, way: d });
    const lay = (u, v, mark, length, width, turn, light, rank) => {                  // a stroke on the cushion, u along it, v across
      const up = Math.sqrt(Math.max(0, 1 - u * u * .8 - v * v * .8)), n = unit(add(add(axis[1].map(x => x * Math.max(.28, up)), axis[0], u * .55), axis[2], v * .8));
      t.stroke(add(add(add(over, axis[0], u * long * .5), axis[2], v * across * .62), axis[1], thick * up), n, add(axis[0], axis[2], t.about(turn)), { mark, length, width, color: t.random() < .25 ? TONE.frost : TONE.snow, light, sky: .97, kind: KIND.snow, lift: .10, rank, wind: 0, limits: cushion });
    };
    for (const v of [-.7, .7]) lay(v * .35, v, 'dab', long * .68, across * .8, .3, .55, .05 + .2 * t.random());      // broad ones, again one for each side
    if (reach > .34) for (let i = 0; i < 6; i++) lay((i < 3 ? -.35 : .5) + t.about(.25), (i % 3 - 1) * .7 + t.about(.2), t.random() < .6 ? 'loaded' : 'dab', long * t.between(.3, .5), across * t.between(.35, .55), .9, .5 + t.about(.06), t.random());
  }
}

/**
 * A spruce: slim, with whorls that hang. wide: largest radius as a share of the height. foot: where the first whorl sits, in meters.
 * droop: how much the branches hang. gaps: how many branches are missing. load: how many carry snow in winter.
 */
export function spruce(seed, { height = 7.4, wide = .155, foot = .35, droop = .5, gaps = .12, load = .8, lean = .02 } = {}) {
  const t = new Plant(seed), R = height * wide, r0 = .03 + height * .014, trunk = t.limb([0, -.12, 0], [lean, 1, t.about(.02)], height + .1, [r0, .010], { wild: .025, steps: 10 });
  t.tube(trunk, 5, TONE.woodDark, { to: .7 });
  t.bark(trunk, { colors: [TONE.woodDark, TONE.wood, TONE.wood, TONE.mark], to: Math.min(.5, .16 + foot / height), width: .055, length: .3 });
  const wave = t.random() * 6, shape = q => Math.pow(1 - q, .82) * mix(.80, 1, ease(0, .2, q)) * (1 + .13 * Math.sin(q * 17 + wave) + .08 * Math.sin(q * 31 + wave * 3));

  const size = Math.min(1, .55 + height * .06);         // small trees have small tiers
  let turn = t.random() * 6, y = foot, layer = 0, next = foot;
  while (y < height * .97) {
    const q = y / height, reach = Math.max(.09, R * shape(q)), many = q > .9 ? 4 : Math.round(t.between(5, 7.4)), here = trunk.at((y + .12) / (height + .1)).p, heavy = t.between(.45, 1.25);
    for (let i = 0; i < many; i++) {
      if (t.random() < gaps * (1 - q)) continue;
      const pitch = mix(-.42, .75, Math.pow(q, 1.25)) + t.about(.16);
      spruceBranch(t, add(here, UP, t.about(.07)), turn + (i + t.about(.3)) / many * 6.283, pitch, reach * t.between(.6, 1.2), { q, droop, load: load * heavy, high: mix(.6, .22, q) * size });
    }
    // the dark inside: one skirt per whorl, its hem a zigzag of branch tips
    const drop = R * .16 + reach * (.30 + .3 * droop), n = many * 2, top = t.corner(add(here, UP, .16), UP, TONE.deep, .3, KIND.needle, .35, [1, 0, 0], [0, 0], here), under = t.corner(add(here, UP, -drop * .35), [0, -1, 0], TONE.deep, .15, KIND.needle, .2, [1, 0, 0], [0, 0], here), hem = [];
    for (let i = 0; i < n; i++) { const a = turn + i / n * 6.283, far = reach * (i % 2 ? .50 : .76) * t.between(.9, 1.1), o = toward(a), p = add(add(here, o, far), UP, -drop * (i % 2 ? .55 : .8)); hem.push(t.corner(p, unit(add(o, UP, .5)), TONE.deep, .3, KIND.needle, .5, unit(add(o, UP, -.6)), [far, a * reach], here)); }
    for (let i = 0; i < n; i++) { const a = hem[i], b = hem[(i + 1) % n]; t.solid.index.push(top, b, a, under, a, b); }
    if (y >= next && q < .95) { const high = mix(.6, .22, q) * size; tier(t, here, turn, reach * 1.06, high, { hang: mix(.42, .1, q) + droop * .5, load: load * .85 }); next = y + high * .92; }
    if (layer++ % 3 === 0 && q < .93) for (const a of [0, 1.571]) for (const k of [0, 3.1416]) {      // the drawing: a zigzag up both sides. look/drawing/grove.js counts on this order
      const o = toward(a + k), up = Math.min(height, y + mix(.40, .15, q) * 3), tip = add([0, y - drop * .55, 0], o, reach * 1.02), inner = add([0, up - R * .12, 0], o, R * shape(Math.min(.97, up / height)) * .55);
      t.line([0, y + .05, 0], tip, .3); t.line(tip, inner, .6);
    }
    turn += 2.4 + t.about(.4);
    y += mix(.36, .13, Math.pow(q, .8)) * t.between(.8, 1.2) * size;
  }
  const top = trunk.at(1).p;
  spire(t, add(top, UP, -.55 * size), add(top, UP, .12), .07);
  for (let i = 0; i < 5; i++) t.stroke(add(top, UP, -.30 + i * .05), t.jitter(toward(i * 2.4, .3), .1), t.jitter([0, 1, 0], .22), { mark: 'needles', length: .34, width: .07, color: i % 2 ? TONE.light : TONE.leaf, light: .5, sky: 1, foot: true, rank: .1 + i * .1, limits: within(.14, .5), ...NEEDLE });
  t.line([0, 0, 0], [top[0], top[1] + .15, top[2]], 1);
  return Object.assign(t, { height, radius: R });
}

/** A flat cushion of pine needles: dark below, tufts that stand up along its edge and on top. */
function pad(t, at, [a, b, c], turn, { load }) {
  const x = toward(turn, .1), z = [-Math.sin(turn), 0, Math.cos(turn)], axes = [x, cross(z, x), z], put = (u, v, w) => add(add(add(at, axes[0], u * a), axes[1], v * b), axes[2], w * c);
  t.lump(put(0, -.1, 0), [a * .74, b * .72, c * .74], { axes, color: TONE.deep, light: .36, kind: KIND.needle, sky: .5, rough: .3, way: x, near: true });
  const limits = within(b * 1.2, a * 1.5), area = a * c, many = Math.round(26 + area * 95);
  for (let i = 0; i < many; i++) {
    // points spread over a ball; the lower half gets fewer and darker strokes
    const v = 1 - 2 * (i + .5) / many, turnI = i * 2.4 + t.about(.4), r = Math.sqrt(1 - v * v), q = [Math.cos(turnI) * r, v, Math.sin(turnI) * r];
    if (v < -.35 && t.random() < .55) continue;
    const n = unit(axes.reduce((sum, axis, k) => add(sum, axis, q[k] / [a, b * 1.5, c][k]), [0, 0, 0])), out = unit(add(axes[0].map(e => e * q[0]), axes[2], q[2])), top = ease(-.3, .7, v), k = t.between(.72, 1);
    const roll = t.random(), way = unit(add(add(out.map(e => e * (1.15 - .6 * top)), UP, .25 + .75 * top), [t.about(.35), t.about(.2), t.about(.35)]));
    t.stroke(put(q[0] * k, q[1] * k, q[2] * k), t.jitter(add(n, UP, .15), .3), way, { mark: 'tuft', length: t.between(.22, .38), width: t.between(.20, .30), color: roll < .12 ? TONE.cool : top > .5 && roll < .5 ? TONE.light : top > .7 && roll < .66 ? TONE.warm : top < .25 && roll < .5 ? TONE.deep : TONE.leaf, light: .28 + .42 * top + t.about(.09), sky: mix(.45, 1, top), lift: .03 + .04 * top, foot: true, rank: .2 + .8 * t.random(), limits, ...NEEDLE });
  }
  for (let i = 0; i < 3 + area * 9; i++) {              // broader strokes between them
    const u = t.about(.7), w = t.about(.7), up = t.random() < .6;
    t.stroke(put(u, up ? .55 : -.55, w), add(up ? UP : [0, -1, 0], axes[0], u), add(x, z, t.about(.6)), { mark: 'dab', length: t.between(.45, .7) * Math.min(1, a * 1.6), width: t.between(.17, .26), color: up ? TONE.leaf : TONE.deep, light: up ? .48 : .28, sky: up ? .9 : .45, lift: 0, rank: .3 + .4 * t.random(), limits, ...NEEDLE });
  }
  if (t.random() < load) for (let i = 0; i < 3 + area * 6; i++) {
    const u = t.about(.62), w = t.about(.62), h = Math.sqrt(Math.max(.1, 1 - u * u - w * w));
    t.stroke(add(put(u, h * .85, w), UP, .05), add(UP, axes[0], u * .5), t.jitter(x, .4), { mark: 'loaded', length: t.between(.3, .55), width: t.between(.13, .22), color: t.random() < .25 ? TONE.frost : TONE.snow, light: .5, sky: 1, kind: KIND.snow, lift: .10, rank: .4 * t.random(), wind: 0, limits });
  }
  t.pads.push({ at, a, b, c });
}

/**
 * A Scots pine: a long stem, gray and cracked below, fox red above, and a high broken crown.
 * bare: share of the stem without a crown. flat: how much an old crown spreads into a roof.
 */
export function pine(seed, { height = 8.2, bare = .46, wide = .22, flat = .6, lean = .06, load = .7, limbs = 13 } = {}) {
  const t = new Plant(seed), R = height * wide, stem = t.limb([0, -.12, 0], [lean, 1, t.about(.04)], height * .93, [.04 + height * .0105, .028], { wild: .075, pull: [-lean * .16, 0, 0], steps: 12 });
  t.pads = [];
  t.tube(stem, 7, TONE.wood, { light: .4, sky: .8, upper: TONE.mark });
  t.bark(stem, { colors: [TONE.woodDark, TONE.wood, TONE.wood, TONE.woodLight], to: .40, width: .085, length: .34, cover: 1.8, sky: .8, light: .5 });
  t.bark(stem, { colors: [TONE.mark, TONE.mark, TONE.woodLight, TONE.wood], from: .34, to: 1, width: .07, length: .36, cover: 1.8, sky: .9, light: .55 });
  for (let i = 0; i < 6; i++) {                         // dead stubs under the crown
    const { p, r } = stem.at(mix(bare * .55, bare * 1.02, (i + t.random()) / 6)), limb = t.limb(p, toward(t.random() * 6.28, t.about(.3)), t.between(.18, .6), [.018, .006], { wild: .3 });
    t.bark(limb, { colors: [TONE.wood, TONE.woodDark], length: .3, light: .4 });
  }
  let turn = t.random() * 6;
  for (let i = 0; i < limbs; i++) {
    const q = (i + t.random() * .5) / limbs, s = mix(bare, .97, q), { p, r } = stem.at(s), reach = R * t.between(.62, 1.1) * mix(1, .62, Math.pow(q, 1.6)) * (q < .2 ? .8 : 1), pitch = mix(.12, .85, q * (1.2 - flat * .7)) + t.about(.2);
    turn += 2.4 + t.about(.5);
    const limb = t.limb(p, toward(turn, pitch), reach, [Math.min(r * .62, .055), .014], { wild: .32, pull: [0, .35, 0], steps: 5 });
    t.tube(limb, 4, TONE.mark, { light: .3, sky: .6, coarse: 5 });
    t.bark(limb, { colors: [TONE.mark, TONE.wood, TONE.woodDark], width: .05, length: .3, light: .42, sky: .65 });
    const many = Math.max(1, Math.round(reach * 1.7));
    for (let j = 0; j < many; j++) {
      const at = limb.at(mix(.45, 1, many > 1 ? j / (many - 1) : 1)), side = (j % 2 ? 1 : -1) * t.between(.12, .45) * (j < many - 1), o = toward(turn + 1.57), size = t.between(.36, .74) * mix(1, .9, q) * (.7 + height * .036), heart = add(add(at.p, o, side), UP, .06 + t.about(.18));
      pad(t, heart, [size, size * t.between(.42, .66), size * t.between(.7, .95)], turn + t.about(.5), { load });
      if (t.random() < .5) pad(t, add(add(heart, toward(t.random() * 6.28), size * .8), UP, size * t.between(-.35, .4)), [size * .55, size * t.between(.30, .42), size * .5], turn + t.about(1.5), { load });
    }
    // from far away: one cloud for each limb, that rises with it, and a smaller one on every other
    const { p: mid, d: way } = limb.at(.78), size = .62 * (.7 + height * .036) * t.between(.8, 1.2), axes = [unit([way[0], way[1] * .3, way[2]]), UP, toward(turn + 1.57 + t.about(.4))];
    cloud(t, add(mid, UP, .06), [reach * .2 + size * .75, size * t.between(.72, 1), size * t.between(.9, 1.15)], axes, load);
    if (i % 2) cloud(t, add(add(limb.at(.42).p, UP, size * .7), axes[2], size * t.about(.8)), [size * .85, size * .62, size * .72], axes, load, 5, 4);
    t.line(limb.at(0).p, limb.at(1).p, .3);
  }
  for (const { at, a, b } of t.pads) for (const o of [[1, 0, 0], [0, 0, 1]]) { t.line(add(add(at, o, -a), UP, -b * .3), add(at, UP, b), .6); t.line(add(at, UP, b), add(add(at, o, a), UP, -b * .3), .6); }
  for (let i = 0; i < 4; i++) t.line(stem.at(i / 4).p, stem.at((i + 1) / 4).p, 1);
  return Object.assign(t, { height, radius: R });
}

/** Juniper: an upright, prickly bush, several pointed flames from one root. */
export function juniper(seed, { height = 1.7, wide = .3, flames = 4, load = .5 } = {}) {
  const t = new Plant(seed), R = height * wide;
  for (let i = 0; i < flames; i++) {
    const a = i * 2.4 + t.about(.4), far = i ? R * .55 : 0, tall = height * (i ? t.between(.55, .85) : 1), r = R * (i ? .55 : .72), foot = [Math.cos(a) * far, 0, Math.sin(a) * far], lean = toward(a), many = Math.round(tall * r * 330);
    t.lump(add(foot, UP, tall * .45), [r * .75, tall * .46, r * .75], { color: TONE.deep, light: .32, kind: KIND.needle, sky: .5, rough: .15, way: UP, near: true });
    flame(t, foot, add(add(foot, UP, tall), lean, i ? .12 * tall : 0), r, load);
    const limits = within(r * 1.1, tall * .5);
    for (let j = 0; j < many; j++) {
      const u = (j + .5) / many, b = j * 2.4 + t.about(.4), out = toward(b), girth = r * Math.pow(Math.sin(Math.PI * Math.pow(mix(.12, .97, u), .72)), .8), p = add(add(add(foot, UP, tall * mix(.02, .95, u)), out, girth * t.between(.7, 1)), lean, i ? .12 * u * tall : 0), roll = t.random();
      t.stroke(p, t.jitter(add(out, UP, .3), .25), add(add(UP, out, .55), t.jitter([0, 0, 0], .3)), { mark: 'needles', length: t.between(.17, .28), width: t.between(.09, .14), color: roll < .22 ? TONE.cool : roll < .4 ? TONE.deep : roll < .55 + .15 * u ? TONE.light : TONE.leaf, light: .34 + .22 * u + t.about(.1), sky: mix(.5, 1, u), lift: .03, foot: true, rank: .02 + .98 * t.random() ** 1.5, limits, ...NEEDLE });
      if (t.random() < load * .16) t.stroke(add(p, UP, .05), add(UP, out, .5), t.jitter(out, .5), { mark: 'loaded', length: t.between(.14, .26), width: t.between(.07, .12), color: TONE.snow, light: .5, sky: 1, kind: KIND.snow, lift: .08, rank: .3 * t.random(), wind: 0, limits });
    }
    t.line(foot, add(add(foot, UP, tall), lean, i ? .12 * tall : 0), .6);
  }
  return Object.assign(t, { height, radius: R });
}
