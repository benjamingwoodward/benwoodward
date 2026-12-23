// Things that many plants have in common: a curved limb, the outline in the drawing, and what lies around the foot.
import { TONE } from './dress.js';
import { add, KIND, Limb, mix, toward, UP } from './plant.js';

/** A curved limb from one point to another. up: how high it swings, as a share of its length. */
export function bough(t, from, to, r, up = .25, steps = 6) {
  const way = add(to, from, -1), long = Math.hypot(...way), knee = add(add(add(from, way, .45), UP, long * up), t.jitter([0, 0, 0], long * .12)), points = [], radii = [];
  for (let i = 0; i <= steps; i++) {
    const s = i / steps, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s, wobble = i && i < steps ? long * .025 : 0;
    points.push(t.jitter([0, 1, 2].map(k => from[k] * a + knee[k] * b + to[k] * c), wobble)); radii.push(mix(r[0], r[1], s));
  }
  return new Limb(points, radii);
}

/** Draws the outline of a cloud of points, seen from two sides. */
export function outline(t, points, corners = 11) {
  const middle = [0, 1, 2].map(k => points.reduce((sum, p) => sum + p[k], 0) / points.length);
  for (const side of [[1, 0, 0], [0, 0, 1]]) {
    const far = new Float32Array(corners);
    for (const p of points) {
      const o = add(p, middle, -1), u = o[0] * side[0] + o[2] * side[2], a = (Math.atan2(o[1], u) / 6.2832 + 1) % 1;
      for (const k of [0, 1]) { const i = (Math.floor(a * corners) + k) % corners; far[i] = Math.max(far[i], Math.hypot(u, o[1])); }
    }
    const at = i => { const a = i % corners / corners * 6.2832; return add(add(middle, side, Math.cos(a) * far[i % corners]), UP, Math.sin(a) * far[i % corners]); };
    for (let i = 0; i < corners; i++) t.line(at(i), at(i + 1), .6);
  }
}

/** Fallen leaves around the foot, thinner toward the outside, and a little grass that hides where the stem meets the ground. */
export function footing(t, radius, { leaves = 40, grass = 14 } = {}) {
  for (let i = 0; i < leaves; i++) {
    const far = radius * Math.sqrt(t.random()) * t.between(.3, 1.15), a = t.random() * 6.283;
    t.stroke([Math.cos(a) * far, .015, Math.sin(a) * far], t.jitter(UP, .2), toward(t.random() * 6.283), { mark: t.random() < .5 ? 'leaves' : 'dab', length: t.between(.12, .30), width: t.between(.07, .17), color: t.random() < .6 ? TONE.litter : TONE.litterB, light: .5 + t.about(.25), sky: .85, kind: KIND.ground, lift: .02, wind: 0 });
  }
  for (let i = 0; i < grass; i++) {
    const a = t.random() * 6.283, far = t.between(.05, .32);
    t.stroke([Math.cos(a) * far, 0, Math.sin(a) * far], t.jitter(toward(a, .4), .3), t.jitter(UP, .35), { mark: 'tuft', length: t.between(.16, .30), width: t.between(.12, .2), color: TONE.grass, light: .4 + t.about(.2), sky: .7, kind: KIND.ground, foot: true, wind: .5 });
  }
}
