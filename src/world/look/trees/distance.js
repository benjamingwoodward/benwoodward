// Conifers from far away. When only a few broad strokes are left there, the dark shape under them has to be the tree: tiers of hanging points,
// flat clouds of needles, and snow that lies on them. The strokes stay smaller than what they sit on, otherwise a spruce turns into a stack of balls.
import { TONE } from './dress.js';
import { add, KIND, mix, toward, unit, UP, within } from './plant.js';

const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** A corner of a far shape. o: the middle it belongs to, the paint runs from there. */
const corner = (t, o, p, n, color, light, kind = KIND.needle, sky = .6) => { const r = add(p, o, -1); return t.corner(p, unit(n), color, light, kind, sky, unit(add(r, UP, .01)), [Math.hypot(...r), Math.atan2(r[2], r[0]) * .5], o); };

/** Snow between two points of a branch, w wide to both sides. */
function drift(t, o, from, to, side, w) {
  const up = add(UP, unit(add(to, from, -1)), .4), middle = between(from, to, .58), put = (p, tone, light) => corner(t, o, add(p, UP, .05), up, tone, light, KIND.snow, .9);
  const a = put(from, TONE.snow, .4), b = put(add(middle, side, w), TONE.frost, .5), c = put(to, TONE.snow, .6), d = put(add(middle, side, -w), TONE.snow, .55);
  t.solid.far.push(a, b, c, a, c, d);
}

/** One tier of a spruce: branches that hang from the trunk like the points of a star. high: how much of the tree it covers. hang: how steep its branches go down. load: how many carry snow. */
export function tier(t, at, turn, reach, high, { hang, load }) {
  const many = reach > .6 ? 7 : reach > .3 ? 6 : 5, top = add(at, UP, high * 1.15), ring = [], limits = within(high * 1.2, reach * 1.3), heart = corner(t, at, top, UP, TONE.deep, .2);
  for (let i = 0; i < many; i++) {
    const a = turn + (i + t.about(.28)) / many * 6.283, out = toward(a), gap = toward(a + 3.1416 / many), far = reach * t.between(.68, 1.2), tip = add(add(at, out, far), UP, -hang * far * t.between(.6, 1.35));
    ring.push(corner(t, at, tip, add(out, UP, .7), t.random() < .3 ? TONE.light : TONE.leaf, .5, KIND.needle, .8), corner(t, at, add(add(at, gap, reach * .44), UP, -hang * reach * .25), add(gap, UP, .7), TONE.deep, .35));
    const way = add(tip, top, -1), up = add(out, UP, 1.1), snowy = t.random() < load;
    if (snowy) drift(t, at, between(top, tip, .36), between(top, tip, .97), [-out[2], 0, out[0]], reach * 1.15 / many);
    t.stroke(between(top, tip, .4), up, way, { mark: 'needles', length: far * .8, width: Math.min(high * .8, far * .42), color: t.random() < .3 ? TONE.light : TONE.leaf, light: .42 + t.about(.14), kind: KIND.needle, sky: .8, lift: 0, foot: true, rank: .1 * t.random(), stay: i < 2, wind: .2, limits });
    // the snow is lifted far above the needles: seen edge on, the larger stroke would win, and only the rim of the snow would be left
    if (snowy) t.stroke(add(between(top, tip, .7), UP, .06), up, way, { mark: 'dab', length: far * .44, width: Math.min(high * .4, far * .22), color: t.random() < .3 ? TONE.frost : TONE.snow, light: .5, kind: KIND.snow, sky: .95, lift: .16, rank: .14 * t.random(), stay: i < 2, wind: 0, limits });
  }
  for (let i = 0; i < ring.length; i++) t.solid.far.push(heart, ring[(i + 1) % ring.length], ring[i]);
}

/** The top of a spruce. */
export function spire(t, from, to, r) {
  const ring = [0, 1, 2].map(i => { const o = toward(i * 2.094); return corner(t, from, add(from, o, r), add(o, UP, .3), TONE.leaf, .4); }), tip = corner(t, from, to, UP, TONE.light, .5);
  for (let i = 0; i < 3; i++) t.solid.far.push(tip, ring[(i + 1) % 3], ring[i]);
}

/** A cloud of needles on a branch of a pine: flat below, lumpy above, with snow on top. Its dark shape is smaller than the cloud, so that the strokes make the outline. size: half its length, height and width, along axes. low, high: corners of the shape below and above. */
export function cloud(t, at, [a, b, c], [x, , z], load, low = 7, high = 5) {
  const put = (u, v, w) => add(add(add(at, x, u * a), UP, v * b), z, w * c), out = p => add(p, at, -1), snowy = t.random() < load, start = t.random() * 6;
  const ring = (many, far, from, to, paint) => Array.from({ length: many }, (_, i) => { const turn = start + (i + t.about(.28)) / many * 6.283, k = far * t.between(.84, 1.12); return paint(put(Math.cos(turn) * k, t.between(from, to), Math.sin(turn) * k), i); });
  const needles = (up, color, light, sky) => p => corner(t, at, p, add(unit(out(p)), UP, up), color, light, KIND.needle, sky), fan = (heart, rim, up) => rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; t.solid.far.push(heart, ...(up ? [q, p] : [p, q])); });
  const wide = ring(low, .62, -.24, .10, needles(-.1, TONE.deep, .4, .55)), top = ring(high, .40, .36, .58, needles(.6, TONE.leaf, .45, .9));
  fan(needles(-1, TONE.deep, .25, .35)(put(0, -.38, 0)), wide, false);
  fan(needles(1, TONE.leaf, .55, .95)(put(t.about(.12), .68, t.about(.12))), top, true);
  for (let i = 0, j = 0; i < low || j < high;) {         // the side between the two rings: always the shorter step next
    const p = wide[i % low], q = top[j % high];
    if (j === high || i < low && i / low <= j / high) t.solid.far.push(p, q, wide[++i % low]); else t.solid.far.push(p, q, top[++j % high]);
  }
  if (snowy) {
    const snow = (p, i) => corner(t, at, add(p, UP, .07), add(UP, out(p), .5), i % 2 ? TONE.snow : TONE.frost, .5, KIND.snow, .95);
    fan(snow(put(0, .76, 0), 1), ring(high, .42, .44, .64, snow), true);
  }
  // strokes that reach out all around it, then on top
  const limits = within(b * 1.3, a), brush = (p, n, way, { up, white = false, stay = false }) => t.stroke(p, n, way, { mark: white ? 'loaded' : 'tuft', length: Math.min(.7, a * .85) * t.between(.8, 1.15), width: Math.min(.4, b * (white ? .5 : 1.05)), color: white ? TONE.snow : t.random() < up ? TONE.light : TONE.leaf, light: white ? .5 : mix(.34, .5, up), kind: white ? KIND.snow : KIND.needle, sky: mix(.55, .95, up), lift: .02, foot: !white, rank: .1 * t.random(), stay, wind: white ? 0 : .25, limits });
  for (let i = 0; i < 8; i++) { const turn = start + (i + .5) / 8 * 6.283, u = Math.cos(turn), w = Math.sin(turn), way = out(put(u, 0, w)); brush(put(u * .5, t.between(-.2, .35), w * .5), add(way, UP, .3), t.jitter(add(way, UP, .15), .25), { up: .3, stay: i % 2 === 0 }); }
  for (let i = 0; i < 5; i++) { const turn = start + i * 2.4, u = Math.cos(turn) * .42, w = Math.sin(turn) * .42, way = out(put(u, 0, w)), white = snowy && i % 2 === 0; brush(add(put(u, .62, w), UP, white ? .08 : 0), add(way, UP, 1.4), t.jitter(add(way, UP, white ? 0 : .5), .3), { up: 1, white, stay: i < 2 }); }
}

/** A flame of a juniper: widest low down, and blunt. Its dark shape is thinner than the bush, the strokes make the outline. */
export function flame(t, foot, tip, r, load) {
  const o = between(foot, tip, .3), many = 5, rings = [[.32, .78], [.72, .46]].map(([u, wide], k) => Array.from({ length: many }, (_, i) => { const out = toward((i + k * .5) / many * 6.283); return corner(t, o, add(between(foot, tip, u + t.about(.05)), out, r * wide * t.between(.8, 1.15)), add(out, UP, .3), i % 2 ? TONE.leaf : TONE.deep, .4); }));
  const top = corner(t, o, between(foot, tip, .92), UP, TONE.leaf, .5, KIND.needle, .9), below = corner(t, o, foot, [0, -1, 0], TONE.deep, .2), [low, high] = rings;
  for (let i = 0; i < many; i++) { const k = (i + 1) % many; t.solid.far.push(top, high[k], high[i], below, low[i], low[k], low[i], high[i], low[k], low[k], high[i], high[k]); }
  for (let i = 0; i < 10; i++) {
    const u = (i + t.random()) / 10, way = toward(i * 2.4 + t.random()), wide = r * (u < .3 ? 1 : 1.25 - u) * .8, p = add(between(foot, tip, u * .8), way, wide), limits = within(r, r * 3), stay = i % 3 === 1;
    t.stroke(p, add(way, UP, .4), add(way, UP, 2.2), { mark: 'needles', length: Math.min(.55, r * 1.7), width: Math.min(.24, r * .7), color: t.random() < .3 + .4 * u ? TONE.light : TONE.leaf, light: .4 + .15 * u, kind: KIND.needle, sky: .6 + .4 * u, lift: .02, foot: true, rank: .1 * t.random(), stay, wind: .2, limits });
    if (u > .3 && t.random() < load) t.stroke(add(p, UP, .08), add(way, UP, .8), t.jitter(add(way, UP, -.4), .3), { mark: 'loaded', length: Math.min(.4, r), width: Math.min(.17, r * .45), color: TONE.snow, light: .5, kind: KIND.snow, sky: .95, lift: .06, rank: .1 * t.random(), stay, wind: 0, limits });
  }
}
