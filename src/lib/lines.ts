// The lines of the island as the page draws them: groups of lines as one path, and the moment when each of them is drawn. See scripts/draw-island.mjs. All numbers in paths are decimeters.
import { VIEWS } from "../world/ui/air.js";

export type View = keyof typeof VIEWS;
export type Line = [part: string, width: number, strength: number, path: string];
export const numbers = (path: string) => path.match(/-?\d+/g)!.map(Number);

/** When each part is drawn, from 0 to 1, and in how many groups. */
const turns: Record<string, [from: number, to: number, groups: number]> = {
  coast: [0, 0.3, 1], sea: [0.08, 0.5, 3], road: [0.12, 0.6, 6], middle: [0.36, 0.72, 4], tick: [0.55, 0.75, 1], lane: [0.6, 0.85, 1], grid: [0.3, 0.9, 12], heights: [0.4, 0.92, 4], note: [0.7, 0.9, 1], letters: [0.8, 1, 5],
  // only on the map, where all of them are there at once
  cliffs: [0, 1, 1], outlines: [0, 1, 1], folds: [0, 1, 1], crowns: [0, 1, 1], windows: [0, 1, 1],
};

/** How long a line is: relative steps after its first point. */
const lengthOf = (line: string) => numbers(line.split("l")[1]).reduce((sum, _, i, moves) => i % 2 ? sum + Math.hypot(moves[i - 1], moves[i]) : sum, 0);
/** A group of lines as one path. After the first, each line begins as far away as it is from the end of the one before, because small numbers are shorter. */
const pathOf = (group: string[]) => {
  let [x, y] = [0, 0];
  return group.map((line, i) => {
    const [a, b, ...moves] = numbers(line), start = i ? `m${a - x} ${b - y}` : `M${a} ${b}`;
    [x, y] = moves.reduce(([x, y], v, k) => k % 2 ? [x, y + v] : [x + v, y], [a, b]);
    return start.replace(" -", "-") + line.slice(line.indexOf("l"));
  }).join("");
};
/** Groups of lines that are drawn at the same time. The lines on the water follow each other, away from the coast. */
export const strokes = (lines: Line[]) => lines.flatMap(([part, width, strength, path], k) => {
  const [first, last, groups] = turns[part], later = part === "sea" ? lines.slice(0, k).filter(([other]) => other === part).length * 0.09 : 0, from = first + later, to = last + later;
  const all = path.split(/(?=M)/), size = Math.ceil(all.length / groups), count = Math.ceil(all.length / size), span = count > 1 ? (to - from) / (count + 1) * 2 : to - from;
  return Array.from({ length: count }, (_, i) => {
    const group = all.slice(i * size, (i + 1) * size), begin = count > 1 ? from + (to - from - span) * i / (count - 1) : from;
    return { part, d: pathOf(group), weight: width, strong: strength, from: +begin.toFixed(3), span: +span.toFixed(3), long: Math.ceil(Math.max(...group.map(lengthOf))) };
  });
});
/** What a view shows, in decimeters: left, top, width and height. */
export const boxOf = (view: View) => { const { wide, high } = VIEWS[view]; return [-wide, -high, wide * 2, high * 2].map(meters => meters * 5).join(" "); };
