// One painted plant: its strokes, the dark shape under them, and the lines of its drawing.
// All in meters and in the plant's own space: y is up, the foot stands at 0, 0, 0. Vectors are plain arrays, so this needs no three.js.
import { dice, FAR, Strokes } from '../painter.js';
import { MARK } from './brushes.js';

const { stay: STAY = .02 } = FAR.trees;                // strokes with a lower rank never leave, see ../pack.js
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A direction: turn around the upright axis, pitch above the horizon, in radians. */
export const toward = (turn, pitch = 0) => [Math.cos(turn) * Math.cos(pitch), Math.sin(pitch), Math.sin(turn) * Math.cos(pitch)];
/** The part of d that runs along a surface with the normal n. */
export const along = (d, n) => unit(add(d, n, -dot(d, n)));
export const UP = [0, 1, 0];
/** How far strokes may grow on something this wide and long, in meters, when only a few are left in the distance. See FAR in ../pack.js. */
export const within = (wide, long, grow = 4) => ({ grow, wide, long, longer: .75, stay: STAY });

const CELL = 5;                                        // meters: strokes this close together are drawn or skipped as a group, see ../chunks.js
/** Meters: no corner of the dark shape is farther from the heart of its part, along each axis. */
export const WIDEST = 2;
const MOST = .65;                                      // a tree on the other side of the island keeps so much of the surface of its dark shape, in its largest parts

/** What a stroke belongs to. The shader treats each kind in its own way (see motion.js). */
export const KIND = { wood: 0, leaf: 1, needle: 2, snow: 3, ground: 4, flower: 5 };

/** A branch: points and how thick it is at each. */
export class Limb {
  constructor(points, radii) { this.points = points; this.radii = radii; this.length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...add(p, points[i], -1)), 0); }
  /** Place, direction and thickness at t, 0 (foot) to 1 (tip). */
  at(t) {
    const { points, radii } = this, last = points.length - 1, k = Math.min(last - 1, Math.max(0, Math.floor(t * last))), f = t * last - k;
    return { p: points[k].map((v, i) => mix(v, points[k + 1][i], f)), d: unit(add(points[k + 1], points[k], -1)), r: mix(radii[k], radii[k + 1], f) };
  }
}

export class Plant {
  /** far: how far its strokes may grow when only a few are left in the distance, see FAR in ../pack.js. If left out, as far as a crown needs. */
  constructor(seed, far) {
    this.random = dice(seed);
    this.strokes = new Strokes(1024, far);
    this.limits = this.strokes.far;
    this.lines = [];
    /* the dark shape: per corner a place, a normal, [column, light, kind], sky light, which way its coat of paint runs, meters along and across it, and the way to the heart of its part.
       index: its triangles. fine: more, that are only there close by and throw no shadow. far: fewer, for a tree that is far away. hidden: these only throw a shadow */
    this.solid = { position: [], normal: [], tint: [], sky: [], way: [], coat: [], heart: [], index: [], fine: [], far: [], hidden: [] };
  }

  /** A random number around 0, at most k away. */
  about(k = 1) { return (this.random() * 2 - 1) * k; }
  between(a, b) { return a + (b - a) * this.random(); }
  /** v, pushed a little in any direction. */
  jitter(v, k) { return [v[0] + this.about(k), v[1] + this.about(k), v[2] + this.about(k)]; }

  /**
   * One stroke at p. n: the side it shows. d: the way it runs. mark: which brush, see MARK. color: a column of the dress (dress.js). light: darker (0) or lighter (1).
   * sky: how much sky it sees, 0 to 1. Even the heart of a crown sees some, so its shade has color. foot: true if p is where the stroke starts, not its middle.
   * limits: how far this one may grow in the distance, if not like the others. stay: true for the few broad ones that are still there when all others have left.
   */
  stroke(p, n, d, { mark = 'dab', length, width, color, light = .5, kind = KIND.leaf, sky = .8, lift = .02, rank = this.random(), stay = false, wind = .4, foot = false, limits = this.limits }) {
    const [first, many] = MARK[mark];
    n = unit(n); d = along(d, n);
    if (foot) p = add(p, d, length * .45);
    const s = Math.max(0, Math.min(255, (.3 + .7 * sky) * 255));
    this.strokes.far = limits;
    this.strokes.add(p, n, d, length, width, first + Math.floor(this.random() * many), lift, [color, Math.max(0, Math.min(255, light * 255)), kind], 0, [s, s, s], 0, [0, 0, 0], 0, stay ? 0 : Math.max(STAY, rank), wind);
  }

  /** Lets a branch grow from a point in a direction. pull: bends it, per meter. wild: how much it trembles. r: its thickness at both ends. */
  limb(from, way, length, r, { pull = [0, 0, 0], wild = .1, steps = Math.max(2, Math.ceil(length / .3)) } = {}) {
    const points = [from], radii = [r[0]], step = length / steps;
    for (let i = 1, d = unit(way), p = from; i <= steps; i++) {
      d = unit(this.jitter(add(d, pull, step), wild * Math.sqrt(step)));
      points.push(p = add(p, d, step));
      radii.push(mix(r[0], r[1], i / steps));
    }
    return new Limb(points, radii);
  }

  /** Paints the bark of a limb between two shares of its length. colors: columns to pick from. rough: how much light and dark strokes differ. */
  bark(limb, { colors, from = 0, to = 1, width = .07, length = .4, cover = 1.6, sky = .75, mark = 'long', light = .5, rough = .22 }) {
    const long = limb.length * (to - from), steps = Math.max(1, Math.round(long / (length * .6)));
    for (let i = 0; i < steps; i++) {
      const t = mix(from, to, (i + .5) / steps), { p, d, r } = limb.at(t), thin = r < .03;
      const w = thin ? Math.max(2.3 * r, .014) : Math.min(width, r * 1.1), many = thin ? 2 : Math.max(3, Math.round(cover * Math.PI * 2 * r / w)), turn = this.random() * 6.28, side = unit(cross(d, Math.abs(d[1]) > .8 ? [1, 0, 0] : UP)), other = cross(d, side), limits = within(thin ? .07 : r * 1.1 + .04, length * 2.5);
      for (let k = 0; k < many; k++) {
        const a = turn + k / many * 6.283 + (thin ? 0 : this.about(.2)), n = add(side.map(v => v * Math.cos(a)), other, Math.sin(a));
        this.stroke(add(add(p, n, thin ? 0 : r), d, thin ? 0 : this.about(length * .3)), n, thin ? d : this.jitter(d, .08), { mark, length: length * this.between(.8, 1.25), width: w * this.between(.85, 1.2), color: colors[Math.floor(this.random() * colors.length)], light: light + this.about(rough), kind: KIND.wood, sky: sky * (.75 + .25 * n[1]), lift: .01, wind: 0, rank: this.random() * (thin ? 1 : .6), limits });
      }
    }
  }

  /** A corner of the dark shape. heart: the middle of the part it belongs to. The part can shrink into it. */
  corner(p, n, color, light, kind, sky, way, coat, heart) {
    const { position, normal, tint, sky: s, way: w, coat: c, heart: h } = this.solid;
    h.push(...add(heart, p, -1)); position.push(...p); normal.push(...n); tint.push(color, light * 255, kind); s.push(.3 + .7 * sky); w.push(...way); c.push(...coat);
    return position.length / 3 - 1;
  }

  /** The dark shape of a limb. upper: the color of its bark above `change`, a share of its length. step: only every so many of its points. coarse: how many of these steps are one step from far away. fine: it is only there close by. */
  tube(limb, sides, color, { light = .35, sky = .6, to = 1, upper = color, change = .4, step = 1, coarse = 3, fine = false } = {}) {
    const rings = []; let far = 0;
    limb.points.forEach((p, i) => {
      if (i % step || i / (limb.points.length - 1) > to + 1e-6) return;
      const { d } = limb.at(Math.min(i / (limb.points.length - 1), .999)), side = unit(cross(d, Math.abs(d[1]) > .8 ? [1, 0, 0] : UP)), other = cross(d, side), r = limb.radii[i] * .92;
      if (i) far += Math.hypot(...add(p, limb.points[i - step], -1));
      rings.push(Array.from({ length: sides + 1 }, (_, k) => { const a = k / sides * 6.2832, n = add(side.map(v => v * Math.cos(a)), other, Math.sin(a)); return this.corner(add(p, n, r), n, i / (limb.points.length - 1) > change ? upper : color, light, KIND.wood, sky, d, [far, a * r], p); }));
    });
    const skin = (list, i, j, k, l) => { const [a, b, c, d] = [rings[i][k], rings[i][l], rings[j][k], rings[j][l]]; list.push(a, b, c, b, d, c); };
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < sides; k++) skin(fine ? this.solid.fine : this.solid.index, i - 1, i, k, k + 1);
    if (!fine) for (let i = 0; i < rings.length - 1; i += coarse) for (let k = 0; k < 3; k++) skin(this.solid.far, i, Math.min(i + coarse, rings.length - 1), Math.round(k * sides / 3), Math.round((k + 1) * sides / 3));
  }

  /** A small mark on the dark shape, pointed at both ends of d. It is only there close by. n: the side it shows. */
  patch(p, n, d, length, width, color, { light = .3, kind = KIND.wood, sky = .7 } = {}) {
    const up = cross(n, d), corners = [[d, -.5 * length], [up, -.5 * width], [d, .5 * length], [up, .5 * width]].map(([way, k]) => this.corner(add(p, way, k), n, color, light, kind, sky, d, [0, 0], p));
    this.solid.fine.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
  }

  /** A lump of leaves or snow: a rough ball with half axes `size` along `axes`. fine: 0 for 8 faces, 1 for 32. hidden: it only throws a shadow. near: from far away something else stands for it. */
  lump(at, size, { axes = [[1, 0, 0], UP, [0, 0, 1]], color, light = .3, kind = KIND.leaf, sky = .55, rough = .14, fine = 1, way = [0, -1, 0], hidden = false, near = false }) {
    const { points, faces } = BALLS[fine], rows = points.map(q => {
      const bump = 1 + this.about(rough), o = axes.reduce((sum, axis, k) => add(sum, axis, q[k] * size[k] * bump), [0, 0, 0]), n = unit(axes.reduce((sum, axis, k) => add(sum, axis, q[k] / size[k]), [0, 0, 0]));
      const w = along(Math.abs(dot(way, n)) > .95 ? [n[1], n[2], n[0]] : way, n), across = cross(n, w);
      return this.corner(add(at, o), n, color, light, kind, sky * (.72 + .28 * n[1]), w, [dot(o, w), dot(o, across)], at);
    });
    for (const f of faces) this.solid[hidden ? 'hidden' : 'index'].push(...f.map(i => rows[i]));
    if (!hidden && !near && kind !== KIND.snow) for (const f of BALLS[0].faces) this.solid.far.push(...f.map(i => rows[i]));
  }

  /** Of these triangles the ones in the largest parts, until they are such a share of the whole surface. A quarter of the parts is enough for more than half of it. */
  largest(triangles, share) {
    const { position, heart } = this.solid, parts = new Map(), corner = i => position.slice(i * 3, i * 3 + 3);
    let all = 0, sum = 0;
    for (let i = 0; i < triangles.length; i += 3) {
      const three = triangles.slice(i, i + 3), [a, b, c] = three.map(corner), key = add(a, heart.slice(three[0] * 3, three[0] * 3 + 3)).map(v => v.toFixed(2)).join(), area = Math.hypot(...cross(add(b, a, -1), add(c, a, -1)));
      const part = parts.get(key) ?? { area: 0, list: [] };
      part.area += area; part.list.push(...three); all += area;
      parts.set(key, part);
    }
    return [...parts.values()].sort((a, b) => b.area - a.area).filter(({ area }) => { const wanted = sum < all * share; sum += area; return wanted; }).flatMap(({ list }) => list);
  }

  /** One line of the drawing. weight: 1 axis, .6 outline, .3 fine. */
  line(a, b, weight) { this.lines.push([...a, ...b, weight]); }

  /** The finished plant as plain arrays, so that a background worker can hand it over. */
  finish() {
    const { position, normal, tint, sky, way, coat, heart, index, fine, hidden } = this.solid, all = [...index, ...fine], far = this.solid.far.length ? this.solid.far : all.slice(0, 3), four = (list, Numbers, k) => { const out = new Numbers(list.length / 3 * 4); list.forEach((v, i) => { out[(i / 3 | 0) * 4 + i % 3] = Math.round(v * k); }); return out; };
    return {
      height: this.height, lines: this.lines, strokes: this.strokes.finish({ cell: CELL }),
      solid: all.length ? {
        position: Float32Array.from(position), normal: four(normal, Int8Array, 127), way: four(way, Int8Array, 127), tint: four(tint, Uint8Array, 1), heart: four(heart, Int8Array, 127 / WIDEST), coat: Float32Array.from(coat),
        sky: Uint8Array.from(sky, v => Math.max(0, Math.min(255, v * 255))), index: Uint16Array.from(all), far: Uint16Array.from(far), least: Uint16Array.from(this.largest(far, MOST)), shadow: Uint16Array.from([...index, ...hidden]),
      } : null,
    };
  }
}

/* An octahedron, and one whose sides are cut in four. Corners run counterclockwise seen from outside. */
const BALLS = (() => {
  const points = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], faces = [[2, 4, 0], [2, 0, 5], [2, 5, 1], [2, 1, 4], [3, 0, 4], [3, 5, 0], [3, 1, 5], [3, 4, 1]];
  const more = points.map(p => [...p]), found = {}, middle = (a, b) => found[Math.min(a, b) + '-' + Math.max(a, b)] ??= more.push(unit(add(more[a], more[b]))) - 1;
  const cut = faces.flatMap(([a, b, c]) => { const d = middle(a, b), e = middle(b, c), f = middle(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; });
  return [{ points, faces }, { points: more, faces: cut }];
})();
