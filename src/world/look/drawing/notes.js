// What an engineer writes on a drawing: the names of the places with their road meter, how long and how high the houses are, how large
// the island is, and which way is north. Every number is measured on the island itself.
import { story as chapters } from '../../../data/story.ts';
import { story } from '../../story.js';
import { letter } from './letters.js';
import { beside } from './plan.js';
import { KIND, ROW } from './table.js';

const GAP = .5;                                        // the points of the road are half a meter apart
const ALWAYS = 1e3;                                    // the reach of lines that are never too small
const SMALLEST = 9;                                    // letters lower than this are not written, in thousandths of the picture's height
const POLE = 7;                                        // meters from the road up to the name of a place
const SEA = .06;                                       // height of what is drawn on the water

const meters = v => `${v.toFixed(v < 100 ? 1 : 0)} m`;
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

/** Writes a text at a point. size: height of a capital in meters. x, y: where it stands on the sheet, in meters from the point. align: 0 begins there, .5 has its middle there. */
function write(table, text, point, { size = 1, x = 0, y = 0, align = .5, weight = .5 } = {}) {
  const { width, lines } = letter(text), left = x - width * size * align;
  for (const line of lines) for (let i = 2; i < line.length; i += 2) {
    const at = k => [left + line[k] * size, y + line[k + 1] * size];
    table.stroke(point, at(i - 2), at(i), { weight, begin: .84 + .16 * line[i] / width, reach: size / SMALLEST });
  }
  return width * size;
}

/** A measure beside the straight line from a to b: two thin lines outward, the line between them with its ticks, and the true length. out: how far it is moved. */
function measure(table, a, b, out, { size = 1, reach = size / SMALLEST, weight = .3, aside = false } = {}) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), along = b.map((v, i) => (v - a[i]) / length), far = Math.hypot(...out), way = out.map(v => v / far), look = { weight, begin: .8, reach };
  const p = add(a, out), q = add(b, out), tick = add(along, way).map(v => v * size * .3);
  for (const [from, to] of [[a, p], [b, q]]) table.add([...add(from, way, .15), ...add(to, way, size * .35)], look);
  for (const end of [p, q]) table.add([...add(end, tick, -1), ...add(end, tick)], { ...look, weight: .5 });
  table.add([...p, ...q], look);
  write(table, meters(length), p.map((v, i) => (v + q[i]) / 2), aside ? { size, x: size * .6, y: -size / 2, align: 0 } : { size, y: size * .5 });
}

/** The ten places: a pole beside the road that carries the name, and under it how far along the road this is. */
function names(table, ground) {
  const { road, length } = ground.info, last = chapters.length - 1;
  chapters.forEach(({ id, place }, k) => {
    const s = k ? k < last ? story.find(ring => ring.id === id).s : length : 0, i = Math.min(Math.round(s / GAP), road.length - 1), foot = beside(road, i, road[i][3] + .7, ground), top = add(foot, [0, POLE, 0]);
    table.add([...foot, ...top], { weight: .3, begin: .7, reach: 1 });
    const width = write(table, place, top, { size: 1.6, x: .5, y: .6, align: 0, weight: .8 });
    write(table, `${s} m`, top, { size: 1.1, x: .5, y: -1.7, align: 0 });
    table.stroke(top, [0, 0], [width + .9, 0], { weight: .3, begin: .8, reach: 1.6 / SMALLEST });
  });
}

/** Which way is north: a compass rose on the free water in front of the island, as the opening shows it. */
function rose(table, { info: { coast } }) {
  const SIZE = 6.5, x = -.56, z = .83;
  let d = 30;
  while (coast.some(([a, b]) => Math.hypot(a - x * d, b - z * d) < SIZE + 3.5)) d++;
  const at = (angle, r) => [x * d + Math.sin(angle) * r, SEA, z * d - Math.cos(angle) * r], look = { begin: .3, reach: ALWAYS }, turn = Math.PI * 2;
  for (const [r, weight] of [[SIZE, .5], [SIZE - .5, .2]]) table.add(Array.from({ length: 73 }, (_, i) => at(i / 72 * turn, r)).flat(), { ...look, weight });
  for (let i = 0; i < 36; i++) table.add([...at(i / 36 * turn, SIZE - .5), ...at(i / 36 * turn, SIZE - (i % 3 ? 1 : 1.5))], { ...look, weight: .2, reach: 1.5 });
  for (let i = 0; i < 4; i++) {
    const a = i * turn / 4, tip = at(a, i ? SIZE - 1.7 : SIZE + 1.4), left = at(a - turn / 8, 1.1), right = at(a + turn / 8, 1.1);
    table.add([...left, ...tip, ...right], { ...look, weight: i ? .25 : .6 });
    table.add([...at(0, 0), ...tip], { ...look, weight: .2 });
    for (let k = 1; k < 9; k++) table.add([...at(0, 0).map((v, q) => v + (tip[q] - v) * k / 9), ...right.map((v, q) => v + (tip[q] - v) * k / 9)], { ...look, weight: .1, reach: 1.2 });
  }
  write(table, 'N', at(0, SIZE + 2.6), { size: 2.2, weight: .7 });
}

/** How long and how wide the whole island is, measured on the water around it. */
function extent(table, { info: { coast } }) {
  const AWAY = 7, end = (axis, sign) => coast.reduce((best, p) => p[axis] * sign > best[axis] * sign ? p : best), [west, east, north, south] = [end(0, -1), end(0, 1), end(1, -1), end(1, 1)], look = { size: 3.4, reach: ALWAYS, weight: .2 };
  const flat = ([x, z]) => [x, SEA, z], z = south[1] + AWAY, x = west[0] - AWAY;
  measure(table, flat([west[0], z - AWAY]), flat([east[0], z - AWAY]), [0, 0, AWAY], look);
  measure(table, flat([x + AWAY, north[1]]), flat([x + AWAY, south[1]]), [-AWAY, 0, 0], look);
}

/** How long the bridge is: the part of the road that has no ground under it. */
function span(table, ground) {
  const { road } = ground.info, over = road.map(([x, z, y], i) => (y - ground.height(x, z) > .6 ? i : -1)).filter(i => i >= 0), [a, b] = [over[0], over.at(-1)];
  if (!over.length || b - a !== over.length - 1) return;
  const side = road[a][3] + .4, from = beside(road, a, side, ground), to = beside(road, b, side, ground), far = beside(road, a, side + 3.5, ground);
  measure(table, from, [to[0], from[1], to[2]], far.map((v, i) => (i === 1 ? 0 : v - from[i])), { size: 1.3 });
}

/** Everything that belongs to the island as a whole. ground: from the stage. */
export function noteIsland(table, ground) {
  names(table, ground);
  rose(table, ground);
  extent(table, ground);
  span(table, ground);
}

/** The measures of one place, found in its lines: how long its longest roof is, and how high its highest point. */
export function notePlace(table, ground, name) {
  const { floats, rows } = table, { road, places } = ground.info, level = (x, z) => places[name]?.h ?? Math.max(ground.height(x, z), 0);
  if (name === 'bridge') return;
  let roof = null, top = null, a = null;
  for (let i = 0; i < rows; i++) {
    const r = floats.subarray(i * ROW, i * ROW + ROW), length = r[8];
    if (r[10] % 8 !== KIND.edge) continue;
    if (!r[3]) a = [r[0], r[1], r[2]];                 // a line can have several rows, one after the other
    const b = [r[4], r[5], r[6]], up = a[1] - level(a[0], a[2]), best = length + up * .4;
    if (up > (top?.up ?? 4)) top = { up, at: a };
    if (r[7] > length * .999 && length < 15 && up > 2.6 && best > (roof?.best ?? 5) && Math.abs(b[1] - a[1]) < length * .01 && Math.hypot(b[0] - a[0], b[2] - a[2]) > length * .99) roof = { best, a, b };
  }
  if (roof) measure(table, roof.a, roof.b, [0, 1.1, 0]);
  if (!top) return;
  const [x, y, z] = top.at, near = road.reduce((best, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(best[0] - x, best[1] - z) ? p : best)), far = Math.hypot(near[0] - x, near[1] - z) || 1;
  measure(table, [x, y - top.up, z], top.at, [(near[1] - z) / far * 4, 0, (x - near[0]) / far * 4], { aside: true });
}
