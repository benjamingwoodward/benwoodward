// The next sheet: the plan of the island. The bolt runs along its road, and from there every line is drawn, the farther away the later. At the end each of them lies just where the page has it, see ui/drawing.css.
import { clamp, ctx, fill, free, glow, mix, part, put, soft, X, Y } from './pen.js';
import { CHALK, HOT, LAND, WARM } from './machine.js';
import { haze, lift } from './sheet.js';
import { ENDS, LANDS, RUNS } from './times.js';

const { abs, exp, floor, hypot, max, min, PI, sin } = Math;
const STEP = 16;                                       // pixels: a line has a point at least this often, so that a wave can run through it
const WAVE = .5;                                       // seconds that a line needs to lie still again
const RISES = { heights: 1, road: .25, middle: .25, tick: .25, lane: .2, grid: .5 };

/**
 * lines: [part, width, strength, points in decimeters of the island], many of each. land: its shape. way: the road.
 * place: { plan: [x, y, scale], pen, white (the line of the page that leads to the road), strike }.
 */
export function makeIsland({ lines, land, way }, { plan: [px, py, scale], pen, white, strike }) {
  const here = ([x, y]) => [px + x * scale, py + y * scale];
  const road = way.map(here), ways = [0];
  for (let i = 1; i < road.length; i++) ways[i] = ways[i - 1] + hypot(road[i][0] - road[i - 1][0], road[i][1] - road[i - 1][1]);
  const long = ways[ways.length - 1], passes = w => mix(...RUNS, w / long), few = road.map((p, i) => [...p, passes(ways[i])]).filter((_, i) => i % 5 === 0);
  /** When the light comes by, on its way from the road. */
  const reaches = (x, y) => { let first = Infinity; for (const [a, b, at] of few) { const d = at + hypot(x - a, y - b) / (2100 * scale); if (d < first) first = d; } return first; };

  const groups = new Map();
  for (const [of, wide, strong, points] of lines) {
    const fine = [];
    points.forEach((p, i) => {
      const [x, y] = here(p);
      if (i) { const [a, b] = fine[fine.length - 1], n = Math.ceil(hypot(x - a, y - b) / STEP); for (let k = 1; k < n; k++) fine.push([mix(a, x, k / n), mix(b, y, k / n)]); }
      fine.push([x, y]);
    });
    let when;
    if (of === 'coast' || of === 'sea') {            // two hands draw these: from the point that is closest to the strike to both sides
      let first = 0, best = Infinity;
      fine.forEach(([x, y], i) => { const d = hypot(x - strike[0], y - strike[1]); if (d < best) [best, first] = [d, i]; });
      const starts = LANDS + (of === 'sea' ? .1 + best / (1500 * scale) : 0), closed = hypot(fine[0][0] - fine[fine.length - 1][0], fine[0][1] - fine[fine.length - 1][1]) < 3;
      if (closed) { fine.pop(); fine.push(...fine.splice(0, (first + (fine.length >> 1)) % fine.length)); fine.push(fine[0]); first = fine.length - 1 - (fine.length >> 1); }
      let best2 = Infinity; fine.forEach(([x, y], i) => { const d = hypot(x - strike[0], y - strike[1]); if (d < best2) [best2, first] = [d, i]; });
      when = new Float32Array(fine.length); when[first] = starts;
      let l = 0, r = 0; for (let i = first; i--;) l += hypot(fine[i][0] - fine[i + 1][0], fine[i][1] - fine[i + 1][1]); for (let i = first + 1; i < fine.length; i++) r += hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
      const fast = max(l, r) / (of === 'sea' ? .8 : .95);
      for (let i = first; i--;) when[i] = when[i + 1] + hypot(fine[i][0] - fine[i + 1][0], fine[i][1] - fine[i + 1][1]) / fast;
      for (let i = first + 1; i < fine.length; i++) when[i] = when[i - 1] + hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]) / fast;
    } else when = Float32Array.from(fine, ([x, y]) => reaches(x, y) + (of === 'road' ? 0 : of === 'note' || of === 'letters' ? 0 : .03));
    const key = `${wide} ${strong}`;
    if (!groups.has(key)) groups.set(key, { wide, strong, all: [] });
    groups.get(key).all.push({ p: Float32Array.from(fine.flat()), when, high: 26 * scale / .4 * (RISES[of] ?? 0) });
  }
  const shape = land.map(points => points.map(here));

  /** The part of a line that was drawn since a while, but not longer ago than that. pen: add(x, y, z) and stop(). */
  function drawn({ p, when, high }, t, longest, add, stop) {
    for (let i = 1; i < when.length; i++) {
      const a = t - when[i - 1], b = t - when[i];
      let from = 0, to = 1;
      if (a < 0 && b < 0 || a > longest && b > longest) { stop(); continue; }
      if (a < 0) from = a / (a - b); else if (a > longest) from = (a - longest) / (a - b);
      if (b < 0) to = a / (a - b); else if (b > longest) to = (longest - a) / (b - a);
      const one = s => {
        const k = i * 2, x = mix(p[k - 2], p[k], s), y = mix(p[k - 1], p[k + 1], s), since = mix(a, b, s);
        add(x, y, lift(x, y) + (high && since < WAVE ? high * sin(PI * since / WAVE) * (1 - since / WAVE) : 0));
      };
      if (i === 1 || from > 0 || !open) { stop(); one(from); open = true; }
      one(to);
      if (to < 1) stop();
    }
    stop();
  }
  let open = false;
  const thread = (one, t, longest) => drawn(one, t, longest, (x, y, z) => { const ok = put(x, y, z); if (!ok) { open = false; return; } if (open) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }, () => { open = false; });
  const ribbon = (one, t, longest, half) => free(add => drawn(one, t, longest, (x, y, z) => add(x, y, z, half), () => { open = false; add(0, 0, NaN, 0); }));

  return {
    draw(t, { large, low }) {
      if (t < LANDS) return;
      const color = haze();
      const filled = .24 * soft(part(t, LANDS + .5, ENDS - .15));
      if (filled > 0) fill(LAND, filled, () => { for (const points of shape) { points.forEach(([x, y], i) => { if (put(x, y, 0)) i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); } });
      for (const { wide, strong, all } of groups.values()) {
        ctx.strokeStyle = color; ctx.lineWidth = wide * pen * (wide > 1 ? max(1, mix(1, large, .8)) : 1); ctx.globalAlpha = strong;
        ctx.beginPath(); for (const one of all) thread(one, t, Infinity); ctx.stroke();
      }
      // what has just been drawn still glows
      const warm = 1 - part(t, ENDS - .25, ENDS);
      if (warm > 0) {
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = WARM;
        for (const [w, s] of [[5, .12], [1.5, .8]]) { ctx.lineWidth = w * max(1, mix(1, large, .5)); for (const [long, share] of [[.3, .35], [.14, 1]]) { ctx.globalAlpha = s * share * warm; ctx.beginPath(); for (const { wide, all } of groups.values()) for (const one of all) if (wide > 1 || w < 2) thread(one, t, long); ctx.stroke(); } }
        // the light on the road
        const w = clamp(part(t, ...RUNS)) * long, i = max(ways.findIndex(v => v >= w), 1), u = (w - ways[i - 1]) / (ways[i] - ways[i - 1] || 1), [x, y] = [0, 1].map(k => mix(road[i - 1][k], road[i][k], u)), dies = t > RUNS[1] ? exp(-(t - RUNS[1]) * 8) : 1;
        ctx.globalCompositeOperation = 'source-over';
        glow(x, y, 0, 70 / large ** .5, .8 * dies, mix(1, .5, low)); glow(x, y, 2, 20 / large ** .5, dies, 1, 1);
      }
    },
  };
}
