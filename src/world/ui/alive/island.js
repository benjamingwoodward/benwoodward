// The next sheet: the plan of the island. The bolt runs along its road, and from there every line is drawn, the farther away the later. For a moment the land rises from the paper,
// as high as it is. At the end each line lies just where the page has it, see ui/drawing.css.
import { EMBER, HOT, K, LAND, WARM, X, Y, clamp, ctx, fill, glow, mix, over, part, put, shining, soft } from './pen.js';
import { haze, lift } from './sheet.js';
import { ENDS, LANDS, LIES, RUNS } from './times.js';

const { ceil, exp, floor, hypot, max, min, sqrt } = Math;
const CELL = 20;                                       // pixels, for when the light reaches a point
const STEP = 24;                                       // pixels: a line has a point at least this often, so that it can follow the land
const RISES = .42;                                     // seconds that the land needs to rise under a line
const SQUARE = 80, HIGH = 15;                          // decimeters, as in lib/relief.ts
const FLAT = ['coast', 'sea', 'note', 'letters'];

/** lines: [part, width, strength, points in decimeters of the island], many of each. land: its shape. way: the road. relief: how high the land is. place: { plan: [x, y, scale], pen, strike }.
    This is a lot of work, so it comes in small pieces, one for each line, see index.js. The last one is the function that draws. */
export function* makeIsland({ lines, land, way, relief: [columns, digits], box }, { plan: [px, py, scale], pen, strike }) {
  const here = ([x, y]) => [px + x * scale, py + y * scale], rows = digits.length / columns;
  /** How high the land is, in pixels. */
  const height = (x, y) => {
    const u = clamp((x - box[0]) / SQUARE, 0, columns - 1.001), v = clamp((y - box[1]) / SQUARE, 0, rows - 1.001), i = floor(u), j = floor(v), at = (i, j) => parseInt(digits[j * columns + i], 36);
    return mix(mix(at(i, j), at(i + 1, j), u - i), mix(at(i, j + 1), at(i + 1, j + 1), u - i), v - j) * HIGH * scale;
  };

  // the light runs along the road, and what is drawn elsewhere begins when its glow arrives there
  const road = way.map(here), ways = [0];
  for (let i = 1; i < road.length; i++) ways[i] = ways[i - 1] + hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]);
  const long = ways[ways.length - 1], few = road.map((p, i) => [...p, mix(...RUNS, ways[i] / long)]).filter((_, i) => i % 5 === 0), fast = 2100 * scale;
  const reaches = (x, y) => { let first = Infinity; for (const [a, b, at] of few) { const u = x - a, v = y - b, d = at + sqrt(u * u + v * v) / fast; if (d < first) first = d; } return first; };
  const field = new Map(), known = (i, j) => { const key = i * 4096 + j; if (!field.has(key)) field.set(key, reaches(i * CELL, j * CELL)); return field.get(key); };
  /** Almost the same, but quicker for many points. */
  const nearly = (x, y) => { const u = x / CELL, v = y / CELL, i = floor(u), j = floor(v); return mix(mix(known(i, j), known(i + 1, j), u - i), mix(known(i, j + 1), known(i + 1, j + 1), u - i), v - j); };

  const groups = new Map(), floors = [];               // lines of one kind, and those around the land from one height on
  for (const [of, wide, strong, points] of lines) {
    yield;
    const fine = [];                                   // x and y on the page, and how high
    points.forEach((p, i) => {
      const from = points[i - 1], n = i ? ceil(hypot(p[0] - from[0], p[1] - from[1]) * scale / STEP) : 1;
      for (let k = 1; k <= n; k++) { const q = i ? [0, 1].map(a => mix(from[a], p[a], k / n)) : p; fine.push([...here(q), FLAT.includes(of) ? 0 : height(...q)]); }
    });
    if (['road', 'middle', 'lane'].includes(of)) for (const _ of [1, 2]) { const z = fine.map(p => p[2]); fine.forEach((p, i) => { const few = z.slice(max(i - 9, 0), i + 10); p[2] = few.reduce((sum, v) => sum + v, 0) / few.length; }); }          // a road does not go up and down like the land beside it
    if (of === 'heights') { const level = fine.reduce((sum, p) => sum + p[2], 0) / fine.length; for (const p of fine) p[2] = level; }
    const step = i => hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]), closest = () => fine.reduce(([best, first], [x, y], i) => { const d = hypot(x - strike[0], y - strike[1]); return d < best ? [d, i] : [best, first]; }, [Infinity, 0]);
    let when;
    if (of === 'coast' || of === 'sea') {              // two hands draw these: from the point that is closest to the strike to both sides
      let [far, first] = closest(); const last = fine.length - 1;
      if (hypot(fine[0][0] - fine[last][0], fine[0][1] - fine[last][1]) < 3) { fine.pop(); fine.push(...fine.splice(0, (first + (fine.length >> 1)) % fine.length)); fine.push(fine[0]); [far, first] = closest(); }
      when = new Float32Array(fine.length);
      for (let i = first; i--;) when[i] = when[i + 1] + step(i + 1);
      for (let i = first + 1; i < fine.length; i++) when[i] = when[i - 1] + step(i);
      const hand = max(...when) / (of === 'sea' ? .74 : .86), starts = LANDS + (of === 'sea' ? .1 + far / (1500 * scale) : 0);
      when = when.map(way => starts + way / hand);
    } else when = Float32Array.from(fine, ([x, y]) => of === 'road' ? reaches(x, y) : nearly(x, y) + .03);
    // the land rises when the glow arrives, the same under all lines, and softer than the eight meters between two heights
    const up = of === 'heights' ? new Float32Array(fine.length).fill(reaches(...fine[fine.length >> 1])) : Float32Array.from(fine, ([x, y]) => nearly(x, y));
    const one = { p: Float32Array.from(fine.flat()), when, up, first: min(...when), last: max(...when), sides: [0, 1].map(k => { const all = fine.map(p => p[k]); return [min(...all), max(...all)]; }) }, key = `${wide} ${strong}`;
    if (!groups.has(key)) groups.set(key, { wide, strong, all: [], warm: of === 'road' });
    groups.get(key).all.push(one);
    if (of === 'heights' && fine.length > 12) { const all = fine.map(([x, y]) => nearly(x, y)); floors.push({ ...one, high: fine[0][2], from: min(...all), to: max(...all) }); }
  }
  floors.sort((a, b) => a.high - b.high);
  const shape = land.map(points => points.map(here));

  const thin = clamp((scale / .3) ** .4, .5, 1.2);     // on a small plan lines that are close to the eye would be too thick for it
  let stands = 0;                                      // how much of its height the land has now
  const rises = since => since >= RISES ? 1 : since > 0 ? over(since / RISES) : 0;
  /** Adds the part of a line to the path that has been drawn, but not longer ago than that. */
  function thread({ p, when, up, first, last }, t, longest) {
    if (t <= first || t - longest >= last) return;
    let open = false;
    for (let i = 1; i < when.length; i++) {
      const a = t - when[i - 1], b = t - when[i];
      if (a <= 0 && b <= 0 || a > longest && b > longest) { open = false; continue; }
      const from = a < 0 ? a / (a - b) : a > longest ? (a - longest) / (a - b) : 0, to = b < 0 ? a / (a - b) : b > longest ? (longest - a) / (b - a) : 1, k = i * 3;
      const point = s => { const x = mix(p[k - 3], p[k], s), y = mix(p[k - 2], p[k + 1], s); return put(x, y, lift(x, y) + (stands ? stands * mix(p[k - 1], p[k + 2], s) * rises(t - mix(up[i - 1], up[i], s)) : 0)); };
      if (!open || from > 0) { open = point(from); if (open) ctx.moveTo(X, Y); }
      if (point(to)) { if (open) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); open = to === 1; } else open = false;
    }
  }
  const draw = (all, t, longest = Infinity) => { ctx.beginPath(); for (const one of all) thread(one, t, longest); ctx.stroke(); };
  /** Where the light is on the road. */
  const onRoad = t => {
    const w = part(t, ...RUNS) * long, i = max(ways.findIndex(v => v >= w), 1), u = (w - ways[i - 1]) / (ways[i] - ways[i - 1] || 1), [x, y] = [0, 1].map(k => mix(road[i - 1][k], road[i][k], u));
    return [x, y, stands * height((x - px) / scale, (y - py) / scale) + 1];
  };

  /** large: how large things are in the middle of the page. Returns a function that adds the light, as the others do. */
  return (t, large) => {
    if (t < LANDS) return null;
    stands = 1 - soft(part(t, ...LIES));
    const color = haze(), earth = haze('42,98,200'), wider = wide => wide * pen * (wide > 1 ? max(1, mix(1, large, .8 * min(thin, 1))) : 1);
    fill(t < ENDS - .2 ? earth : LAND, .24 * soft(part(t, LANDS + .3, ENDS - .2)), () => { for (const points of shape) { points.forEach(([x, y], i) => { if (put(x, y, lift(x, y))) i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); } });
    if (stands > 0) for (const { p, up, from, to } of floors) fill(earth, .2 * stands * soft(part(t, from, to + .1)), () => {          // sheet upon sheet
      const z = stands * rises(t - up[0]);
      for (let i = 0; i < p.length; i += 3) if (put(p[i], p[i + 1], p[i + 2] * z)) i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
    });
    for (const { wide, strong, all } of groups.values()) { ctx.strokeStyle = color; ctx.lineWidth = wider(wide); ctx.globalAlpha = strong; draw(all, t); }

    const fresh = 1 - part(t, ENDS - .3, ENDS - .05);
    if (fresh <= 0) return null;
    // the chalk of the last moment is still white, and the road still glows
    ctx.strokeStyle = '#fff';
    for (const { wide, strong, all, warm } of groups.values()) if (!warm) { ctx.lineWidth = wider(wide) * 1.25; ctx.globalAlpha = min(strong * 1.1, 1) * fresh; draw(all, t, wide > 1 ? .12 : .07); }
    return () => {
      // the light is a lantern for the land around it
      const [u, v, w] = onRoad(t), reach = 330 * scale ** .5, dim = t > RUNS[1] ? exp((RUNS[1] - t) * 5) : 1;
      if (put(u, v, w)) {
        const lamp = ctx.createRadialGradient(X, Y, 0, X, Y, reach * K);
        for (const s of [0, .25, .5, .75, 1]) lamp.addColorStop(s, `rgba(255,196,110,${((1 - s) ** 1.6).toFixed(3)})`);
        ctx.strokeStyle = lamp; ctx.globalAlpha = dim * fresh;
        for (const { wide, all, warm } of groups.values()) if (!warm) { ctx.lineWidth = wider(wide) * 1.3; draw(all.filter(({ sides: [[x0, x1], [y0, y1]] }) => u > x0 - reach && u < x1 + reach && v > y0 - reach && v < y1 + reach), t); }
      }
      shining(() => { for (const { all, warm } of groups.values()) if (warm) for (const [w, s, longest, c] of [[7, .16, .3, EMBER], [3, .4, .5, EMBER], [1.8, .9, .34, WARM], [1.6, 1, .1, HOT]]) { ctx.strokeStyle = c; ctx.lineWidth = w * thin * max(1, mix(1, large, .6)); ctx.globalAlpha = s * fresh; draw(all, t, longest); } });
      const dies = t > RUNS[1] ? exp((RUNS[1] - t) * 7) : 1, r = 1 / large ** .5;
      for (let i = 4; i--;) glow(onRoad(t - i * .035), (90 - i * 12) * r, (.6 - i * .1) * dies, .6);
      glow(onRoad(t), 24 * r, dies, 1, 1);
    };
  };
}
