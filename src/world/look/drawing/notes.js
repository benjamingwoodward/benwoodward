// What an engineer writes on a drawing: which way is north. While the island loads, the page shows the same (scripts/draw-island.mjs).
import { letter } from './letters.js';

const ALWAYS = 1e3;                                    // the reach of lines that are never too small
const SMALLEST = 9;                                    // letters lower than this are not written, in thousandths of the picture's height
const LIFT = .06;                                      // meters above the ground or the water

/** Writes a text at a point. size: height of a capital in meters. x, y: where it stands on the sheet, in meters from the point. align: 0 begins there, .5 has its middle there. */
function write(table, text, point, { size = 1, x = 0, y = 0, align = .5, weight = .5, begin = .8 } = {}) {
  const { width, lines } = letter(text), left = x - width * size * align;
  for (const line of lines) for (let i = 2; i < line.length; i += 2) {
    const at = k => [left + line[k] * size, y + line[k + 1] * size];
    if (Math.hypot(line[i] - line[i - 2], line[i + 1] - line[i - 1]) > 1e-4) table.stroke(point, at(i - 2), at(i), { weight, begin: begin + .2 * line[i] / width, reach: size / SMALLEST });
  }
}

/** Which way is north: a compass rose on the sea behind the island, where the page leaves a corner free when the visit begins. Lengths in its radius. */
function rose(table) {
  const X = 234.5, Z = -110.5, SIZE = 17.5, look = { begin: .3, reach: ALWAYS }, turn = Math.PI * 2;
  const at = (angle, r) => [X + Math.sin(angle) * r * SIZE, LIFT, Z - Math.cos(angle) * r * SIZE];
  for (const [r, weight] of [[1, .5], [.92, .2]]) table.add(Array.from({ length: 73 }, (_, i) => at(i / 72 * turn, r)).flat(), { ...look, weight });
  for (let i = 0; i < 36; i++) table.add([...at(i / 36 * turn, .92), ...at(i / 36 * turn, i % 3 ? .85 : .77)], { ...look, weight: .2 });
  for (let i = 0; i < 4; i++) {
    const a = i * turn / 4, tip = at(a, i ? .74 : 1.22), left = at(a - turn / 8, .17), right = at(a + turn / 8, .17), toTip = (p, t) => p.map((v, q) => v + (tip[q] - v) * t);
    table.add([...left, ...tip, ...right], { ...look, weight: i ? .3 : .7 });
    table.add([...at(0, 0), ...tip], { ...look, weight: .2 });
    for (let k = 1; k < 9; k++) table.add([...toTip(at(0, 0), k / 9), ...toTip(right, k / 9)], { ...look, weight: .1 });         // one half in the shade
  }
  write(table, 'N', at(0, 1.42), { size: 5.8, weight: .8 });
}

/** What can be read from the air. table: as for planOf in plan.js, and with stroke() as in table.js. */
export function noteIsland(table) { rose(table); }
