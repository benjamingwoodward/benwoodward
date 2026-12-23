// Ben's age on the road: which numbers there are, where they lie, and what shape they have. They are as large as road markings and much longer than wide,
// because they are read from far away and from low above the road. Nothing in here needs a browser, because the drawing has to know the birthdays as well.
import { ageAt, story } from '../../story.js';
import { letter } from '../drawing/letters.js';

const NAMED = [0, 8, 15, 19, 20, 22];                 // the ages that the story names
/**
 * long, wide: how far a letter of height 1 is stretched along the road and across it. most: the widest a number may get. side: how far its middle lies to the
 * right of the middle of the road. lean: how far it goes to the right with every meter ahead, so that it stands upright in the eyes of somebody who comes
 * around the bend. All in meters. They are this long because they are read from 15 to 30 meters away. Closer than that the own car hides them.
 */
const USUAL = { long: 8.5, wide: 1.9, most: 2.2, side: -1.15, lean: .06 };
const OTHERS = {
  /* It lies next to the parked car, in the line of the first ring, like the height in a contour line. back: how far its middle lies before that of the ring. */
  0: { long: 3.2, wide: 1.9, most: 1.9, side: -1.6, lean: 0, back: 2.8 },
  /* The road falls there, and the car hides more of what is ahead. So it is longer, and on the right, where it can be seen beside the car. */
  20: { ...USUAL, long: 12, side: 1.2, lean: .04 },
};
const EDGE = .1;                                       // no number comes closer to the edge of the road
const BEFORE = .5;                                     // a number ends this many meters before the card of its chapter opens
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
 * The numbers on the road: [{ width, lines, scale, pen, place }, ...]. width and lines: see letter(). scale: how far a letter of height 1 is stretched, and
 * pen: how broad the brush is, both across the road and along it, in meters. place(x, y): where a point of the text lies, [x, y, z].
 * The number plate of the car turns to a new age at meterOf(age). If a card opens there, the car has just rolled over the number, otherwise it is in the middle of it.
 */
export const numbersOn = line => NAMED.map(age => {
  const s = meterOf(age), { long, wide, most, side, lean, back } = OTHERS[age] ?? USUAL, { width, lines } = letter(String(age)), across = Math.min(wide, most / width), card = story.some(chapter => chapter.age === age);
  let to = back ? s - back + long / 2 : card ? s - BEFORE : s + long / 2;
  while (line.kind(to) !== line.kind(to - long)) to -= .25;                 // no number lies half on earth and half on asphalt
  const room = line.width(to - long / 2) / 2 - EDGE - (across * width + lean * long) / 2, middle = Math.min(Math.max(side, -room), room);
  const scale = [across, long], pen = [PEN.along * across, Math.min(PEN.along * long, PEN.across)];
  return { width, lines, scale, pen, place: (x, y) => { const p = line.at(to + (y - 1) * long, (x - width / 2) * across + middle + (y - .5) * long * lean); return [p.x, p.y, p.z]; } };
});
