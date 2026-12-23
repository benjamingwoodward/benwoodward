// What an engineer writes on a drawing: a few measures, which way is north, and the names of the places. Every number is measured on the island
// itself. While the island loads, the page shows the same (scripts/draw-island.mjs). It also writes the names, because letters of the page stay
// sharp on every screen, so they are only drawn here on request.
import { story as chapters } from '../../../data/story.ts';
import { story } from '../../story.js';
import { letter } from './letters.js';
import { beside } from './plan.js';

const GAP = .5;                                        // the points of the road are half a meter apart
const ALWAYS = 1e3;                                    // the reach of lines that are never too small
const SMALLEST = 9;                                    // letters lower than this are not written, in thousandths of the picture's height
const NAME = 2.1, AGE = 1.55;                          // height of the capitals in meters
const LIFT = .06;                                      // meters above the ground or the water

/**
 * Where the names stand when the visit begins: all of them on open water behind the island, and only a thin line leads from each to its place.
 * On the sheet, in meters: how far to the right of the place and how far above it that line ends, and 1 if the name begins there or -1 if it stops there.
 */
const NAMES = {
  start: [-3.7, 41, 1], child: [-8, 20.2, 1], shed: [-.2, 7.9, 1], shop: [-.4, 16.4, 1], hack: [-4.5, 8.1, -1],
  finland: [1.2, 25.5, -1], run: [-14.4, 16.5, -1], pure: [-.4, 21.5, 1], redo: [.2, 12.5, -1], top: [0, 14.8, 1],
};

const meters = v => `${v.toFixed(v < 100 ? 1 : 0)} m`;
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
/** How wide a text is, in meters, with capitals of this height. */
const widthOf = (text, size) => letter(text).width * size;

/** Writes a text at a point. size: height of a capital in meters. x, y: where it stands on the sheet, in meters from the point. align: 0 begins there, .5 has its middle there. */
function write(table, text, point, { size = 1, x = 0, y = 0, align = .5, weight = .5, begin = .8 } = {}) {
  const { width, lines } = letter(text), left = x - width * size * align;
  for (const line of lines) for (let i = 2; i < line.length; i += 2) {
    const at = k => [left + line[k] * size, y + line[k + 1] * size];
    if (Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]) > 1e-4) table.stroke(point, at(i - 2), at(i), { weight, begin: begin + .2 * line[i] / width, reach: size / SMALLEST });
  }
}

/** A measure beside the straight line from a to b: two thin lines outward, the line between them with its ticks, and the true length. out: how far it is moved. */
function measure(table, a, b, out, { size = 1, weight = .3, begin = .7 } = {}) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), along = b.map((v, i) => (v - a[i]) / length), far = Math.hypot(...out), way = out.map(v => v / far), look = { weight, begin, reach: size / SMALLEST };
  const p = add(a, out), q = add(b, out), tick = add(along, way).map(v => v * size * .3);
  for (const [from, to] of [[a, p], [b, q]]) table.add([...add(from, way, .15), ...add(to, way, size * .35)], look);
  for (const end of [p, q]) table.add([...add(end, tick, -1), ...add(end, tick)], { ...look, weight: .5 });
  table.add([...p, ...q], look);
  write(table, meters(length), p.map((v, i) => (v + q[i]) / 2), { size, y: size * .4, begin: begin + .1 });
}

/** The ten places: a line from the road to the name, and next to the name how old Ben was there. */
function names(table, ground) {
  const { road, length } = ground.info, last = chapters.length - 1;
  chapters.forEach(({ id, place, stamp }, k) => {
    const s = k ? k < last ? story.find(ring => ring.id === id).s : length : 0, i = Math.min(Math.round(s / GAP), road.length - 1), [right, up, side] = NAMES[id];
    const foot = beside(road, i, road[i][3] + .7, ground), begin = .6 * k / last, name = place.toUpperCase(), age = stamp.toUpperCase();
    const space = NAME * .75, wide = widthOf(name, NAME), whole = wide + space + widthOf(age, AGE), left = right + (side > 0 ? .5 : -.5 - whole), look = { size: NAME, y: up + .7, align: 0, begin: begin + .1 };
    table.stroke(foot, [0, 0], [right, up], { weight: .1, begin, reach: NAME / SMALLEST });
    table.stroke(foot, [right, up], [right + (whole + 1) * side, up], { weight: .1, begin: begin + .1, reach: NAME / SMALLEST });
    write(table, name, foot, { ...look, x: left, weight: .9 });
    write(table, age, foot, { ...look, size: AGE, x: left + wide + space, weight: .55, begin: begin + .25 });
  });
}

/** Which way is north: a compass rose on the sea behind the island, where the page leaves a corner free when the visit begins. Lengths in its radius. */
function rose(table) {
  const X = -31.1, Z = -123.5, SIZE = 9, look = { begin: .3, reach: ALWAYS }, turn = Math.PI * 2;
  const at = (angle, r) => [X + Math.sin(angle) * r * SIZE, LIFT, Z - Math.cos(angle) * r * SIZE];
  for (const [r, weight] of [[1, .5], [.92, .2]]) table.add(Array.from({ length: 73 }, (_, i) => at(i / 72 * turn, r)).flat(), { ...look, weight });
  for (let i = 0; i < 36; i++) table.add([...at(i / 36 * turn, .92), ...at(i / 36 * turn, i % 3 ? .85 : .77)], { ...look, weight: .2 });
  for (let i = 0; i < 4; i++) {
    const a = i * turn / 4, tip = at(a, i ? .74 : 1.22), left = at(a - turn / 8, .17), right = at(a + turn / 8, .17), toTip = (p, t) => p.map((v, q) => v + (tip[q] - v) * t);
    table.add([...left, ...tip, ...right], { ...look, weight: i ? .3 : .7 });
    table.add([...at(0, 0), ...tip], { ...look, weight: .2 });
    for (let k = 1; k < 9; k++) table.add([...toTip(at(0, 0), k / 9), ...toTip(right, k / 9)], { ...look, weight: .1 });         // one half in the shade
  }
  write(table, 'N', at(0, 1.42), { size: 3, weight: .8 });
}

/** How long the bridge is: the part of the road that has no ground under it. */
function span(table, ground) {
  const { road } = ground.info, over = road.map(([x, z, y], i) => (y - ground.height(x, z) > .6 ? i : -1)).filter(i => i >= 0), [a, b] = [over[0], over.at(-1)];
  if (!over.length || b - a !== over.length - 1) return;
  const side = road[a][3] + .4, from = beside(road, a, side, ground), to = beside(road, b, side, ground), far = beside(road, a, side + 8, ground);
  measure(table, from, [to[0], from[1], to[2]], far.map((v, i) => (i === 1 ? 0 : v - from[i])), { size: 1.5 });
}

/** What can be read from the air. table: as for planOf in plan.js, and with stroke() as in table.js. ground: from the stage. named: with the names of the places. */
export function noteIsland(table, ground, named = false) {
  for (const note of named ? [names, rose, span] : [rose, span]) note(table, ground);
}
