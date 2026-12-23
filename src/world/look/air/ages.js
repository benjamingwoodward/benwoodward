// Ben's age on the road: which numbers there are, where they lie, and what shape they have. They are as large as road markings and much longer than wide,
// because they are read from far away and from low above the road. Nothing in here needs a browser, so that the drawing can use it as well.
import { makeLine } from '../../road.js';
import { ageAt, story } from '../../story.js';
import { contour } from '../drawing/contour.js';
import { letter } from '../drawing/letters.js';

const NAMED = [0, 8, 15, 19, 20, 22];                 // the ages that the story names
/**
 * long, wide: how far a letter of height 1 is stretched along the road and across it. most: the widest a number may get. left: how far its middle lies left of
 * the middle of the road, all in meters. The numbers are this long because they are read from 15 to 25 meters away and from low above the road. Closer
 * than that the own car hides them, until it passes them on the right.
 */
const USUAL = { long: 8.5, wide: 1.9, most: 2.2, left: 1.35 };
/** The 0 lies next to the parked car, in the line of the first ring, like the height in a contour line. back: how far its middle lies before that of the ring. */
const FIRST = { long: 3.2, wide: 1.9, most: 1.9, left: 1.6, back: 2.8 };
const RING = 3.3;                                      // from the middle of a ring to where a number may end, in meters
/** How broad the lines are: those along the road as a share of its letters' width, those across it in meters. If they were stretched like the letters, they would be blocks. */
const PEN = { along: .145, across: .62 };

/** The road meter where ageAt turns to this age. */
function meterOf(age) {
  let before = story[0].s, after = story.at(-1).s;
  if (ageAt(before) >= age) return before;
  while (after - before > .01) { const s = (before + after) / 2; if (ageAt(s) < age) before = s; else after = s; }
  return after;
}

/** All birthdays along the road: [{ year, s }, ...]. */
export const birthdays = () => Array.from({ length: story.at(-1).age + 1 }, (_, year) => ({ year, s: meterOf(year) }));

/**
 * The numbers on the road: [{ kind, width, lines, scale, pen, place }, ...]. kind: the surface. width and lines: see letter().
 * scale: how far a letter of height 1 is stretched, and pen: how broad the brush is, both across the road and along it, in meters. place(x, y): where a point of the text lies, [x, y, z].
 * The number plate of the car turns to a new age at meterOf(age). There the car rolls over the number, or it has just done so if there is a ring.
 */
export const numbersOn = line => NAMED.map(age => {
  const s = meterOf(age), { long, wide, most, left, back } = age ? USUAL : FIRST, { width, lines } = letter(String(age)), across = Math.min(wide, most / width);
  let from = back ? s - back - long / 2 : story.some(ring => Math.abs(ring.s - s) < 1) ? s - RING - long : s - long / 2;
  while (line.kind(from) !== line.kind(s)) from += .25;                      // no number lies half in the snow
  const scale = [across, long], pen = [PEN.along * across, Math.min(PEN.along * long, PEN.across)];
  return { kind: line.kind(s), width, lines, scale, pen, place: (x, y) => { const p = line.at(from + y * long, (x - width / 2) * across - left); return [p.x, p.y, p.z]; } };
});

/** Tells how far a point of the text is from the lines of a number: 0 in their middle, 1 at the edge of the pen. */
export function awayFrom({ lines, scale, pen }) {
  const [wide, high] = scale.map((stretch, k) => stretch / pen[k] * 2);      // in these units the pen is a circle of radius 1
  return (x, y) => Math.min(...lines.flatMap(points => points.slice(0, -2).map((_, k) => {
    if (k % 2) return Infinity;
    const [ax, ay, bx, by] = points.slice(k, k + 4).map((v, i) => (i % 2 ? (v - y) * high : (v - x) * wide)), dx = bx - ax, dy = by - ay, t = Math.min(Math.max(-(ax * dx + ay * dy) / (dx * dx + dy * dy || 1), 0), 1);
    return Math.hypot(ax + dx * t, ay + dy * t);
  })));
}

/** The outline of a number, at the edge of the pen: closed lines of points [x, y] of the text. */
export function outlineOf(number) {
  const CELL = .02, RIM = .2, from = awayFrom(number), spot = (i, j) => [i * CELL - RIM, j * CELL - RIM];
  return contour((i, j) => -from(...spot(i, j)), Math.ceil((number.width + 2 * RIM) / CELL), Math.ceil((1 + 2 * RIM) / CELL), -1).map(points => points.map(([i, j]) => spot(i, j)));
}

/** The outlines of all numbers as lines in space, for the drawing that is there before the paint: [[x, y, z, x, y, z, ...], ...], `lift` meters above the road. info: island.json. */
export const ageLines = (info, lift = .05) => numbersOn(makeLine(info.road, info.surface)).flatMap(number => outlineOf(number).map(points => points.flatMap(([x, y]) => { const p = number.place(x, y); return [p[0], p[1] + lift, p[2]]; })));
