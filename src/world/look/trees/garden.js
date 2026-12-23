// Tall flowers that somebody has planted against a warm wall.
import { TONE } from './dress.js';
import { at, done, line, plant } from './meadow.js';
import { add, cross, ease, KIND, mix, toward, unit, UP, within } from './plant.js';

const BROAD = within(.38, .7), HEART = within(.2, .4);     // what a sunflower is known by must not leave before its stalk does

/** A sunflower with heavy leaves. All heads look the same way, toward the morning. */
export function sunflower(seed, { height = 1.8, stalks = 3 } = {}) {
  const t = plant(seed), face = unit([1, .12, 0]);
  for (let i = 0; i < stalks; i++) {
    const a = i * 2.1 + .5, foot = at(a, i ? .22 : 0), high = height * (i ? t.between(.68, .9) : 1), stalk = t.limb(foot, [t.about(.06), 1, t.about(.06)], high, [.022, .015], { wild: .05, steps: 5 }), top = stalk.at(1).p;
    t.bark(stalk, { colors: [TONE.leaf, TONE.deep], width: .035, length: .4, light: .5 });
    t.tube(stalk, 4, TONE.leaf, { light: .4, sky: .8, step: 5, fine: true });
    line(t, top);
    for (let j = 0; j < 7; j++) { const b = j * 2.4 + i, out = toward(b, .1), u = mix(.18, .84, j / 7), size = mix(.34, .2, u); t.stroke(stalk.at(u).p, add(UP, out, .35), add(out, UP, -.35), { mark: 'leaf', length: size, width: size * .78, color: j % 3 ? TONE.leaf : TONE.light, light: .44 + t.about(.1), sky: .85, lift: .02, foot: true, limits: BROAD, rank: .02 + .3 * t.random(), wind: .4 }); }
    const n = unit(add(add(face, UP, t.about(.2)), [0, 0, 1], t.about(.35))), x = unit(cross(UP, n)), y = cross(n, x), at2 = (b, r) => add(add(add(top, n, .05), x, Math.cos(b) * r), y, Math.sin(b) * r), ray = b => add(x.map(v => v * Math.cos(b)), y, Math.sin(b)), size = t.between(.85, 1.1);
    t.stroke(at2(0, 0), n, ray(1), { mark: 'dab', length: .30 * size, width: .27 * size, color: TONE.flowerB, light: .45, sky: .95, kind: KIND.flower, lift: .02, limits: BROAD, rank: .02, wind: .3 });
    for (let j = 0; j < 15; j++) { const b = j / 15 * 6.283 + t.about(.1); t.stroke(at2(b, .125 * size), t.jitter(n, .2), ray(b), { mark: 'leaf', length: .15 * size, width: .07, color: j % 3 ? TONE.flower : TONE.flowerB, light: .56 + t.about(.1), sky: 1, kind: KIND.flower, lift: .04, rank: .02 + .3 * t.random(), wind: .3 }); }
    for (let j = 0; j < 4; j++) t.stroke(at2(j * 1.6, .02), n, ray(j * 1.2), { mark: 'dab', length: .13 * size, width: .11 * size, color: j < 3 ? TONE.mark : TONE.wood, light: .4 + .1 * j, sky: .9, kind: KIND.wood, lift: .06 + .01 * j, limits: HEART, rank: .02 + .1 * j, wind: .3 });
  }
  return done(t, height, .4);
}

/** Hollyhocks against a warm wall. */
export function hollyhock(seed, { height = 1.9, stalks = 4 } = {}) {
  const t = plant(seed);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, out = toward(a, .2); t.stroke(add(at(a, .08), UP, t.between(.05, .4)), add(UP, out, .4), out, { mark: 'leaves', length: t.between(.28, .4), width: t.between(.2, .28), color: i % 3 ? TONE.leaf : TONE.deep, light: .42 + t.about(.08), sky: .7, foot: true, rank: .02 + .3 * t.random(), wind: .4 }); }
  for (let i = 0; i < stalks; i++) {
    const a = i * 2.4 + t.about(.3), high = height * t.between(.66, 1.05), stalk = t.limb(at(a, .16 * Math.sqrt(i)), [t.about(.08), 1, t.about(.08)], high, [.02, .008], { wild: .05, steps: 5 }), many = Math.round(high * 8), second = t.random() < .5;
    t.tube(stalk, 4, TONE.leaf, { light: .45, sky: .8, step: 5, fine: true });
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
