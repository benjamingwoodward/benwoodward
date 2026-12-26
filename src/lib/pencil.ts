// Lines as a hand draws them, as short paths for the page. See data/childhood-drawing.ts.
import { letters, type Stroke, type Written } from "../data/childhood-drawing";

type Point = [x: number, y: number];
const pairs = (line: string): Point[] => line.trim().split(/\s+/).map(Number).reduce<Point[]>((all, v, i) => (i % 2 ? all[all.length - 1].push(v) : all.push([v] as unknown as Point), all), []);

/** An oval as nobody can draw it better by hand: a little uneven, and its end runs past its beginning. */
function oval(x: number, y: number, a: number, b: number, turned: number): Point[] {
  const own = (x * 7 + y * 3) % 6.28, [c, s] = [Math.cos(turned * Math.PI / 180), Math.sin(turned * Math.PI / 180)], count = Math.min(a, b) < 9 ? 7 : 9;
  return Array.from({ length: count + 1 }, (_, i) => {
    const w = own + i / count * 6.55, r = 1 + 0.035 * Math.sin(2 * w + own) - 0.03 * i / count, [p, q] = [a * r * Math.cos(w), b * r * Math.sin(w)];
    return [x + p * c - q * s, y + p * s + q * c];
  });
}

/** Whole numbers, each point counted from the one before, because small numbers are shorter. Between two points a curve goes that leaves each of them in the direction in which it came. */
function path(points: Point[], straight: boolean) {
  const whole = points.map(p => p.map(Math.round) as Point), last = whole.length - 1, one = (i: number) => whole[Math.min(Math.max(i, 0), last)];
  const from = ([x, y]: Point, [a, b]: Point) => `${Math.round(x - a)} ${Math.round(y - b)}`, start = `M${whole[0].join(" ")}`;
  const steps = straight || last < 2
    ? "l" + whole.slice(1).map((p, i) => from(p, whole[i])).join(" ")
    : whole.slice(1).map((p, i) => {
      const [a, b, c] = [one(i - 1), whole[i], one(i + 2)], before: Point = [b[0] + (p[0] - a[0]) / 6, b[1] + (p[1] - a[1]) / 6], after: Point = [p[0] - (c[0] - b[0]) / 6, p[1] - (c[1] - b[1]) / 6];
      return `${i ? "s" : "c" + from(before, b) + " "}${from(after, b)} ${from(p, b)}`;          // "s": the first handle mirrors the last one of the curve before
    }).join("");
  return (start + steps).replace(/ -/g, "-");
}

export const drawn = ([, , line]: Stroke) => (line[0] === "o" ? path(oval(...(line.slice(1).trim().split(/\s+/).map(Number) as [number, number, number, number, number])), false) : path(pairs(line.replace("/", "")), line[0] === "/"));

/** A word, letter by letter, never twice quite the same. */
export function written([, , text, from, to, base, rise]: Written) {
  const wide = [...text].reduce((sum, letter) => sum + letters[letter][0], 0), k = (to - from) / wide, tall = 0.95;
  let x = from;
  return [...text].map((letter, i) => {
    const [own, ...lines] = letters[letter], off = Math.sin(i * 5.3 + from) * 1.2, size = 1 + 0.08 * Math.sin(i * 3.1 + base), at = x, low = base - rise * (x - from) / (to - from) + off;
    x += own * k;
    return lines.map(line => path(pairs(line.replace("/", "")).map(([a, b]) => [at + a * k * size, low - b * tall * size]), line[0] === "/")).join("");
  }).join("");
}
