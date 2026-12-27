// The stamps in the passport, in blue ink: the ten large ones of the places on the road (data/stamps.json, drawn by scripts/draw-stamps.mjs), and the small ones of the places off the road
// (data/finds.ts). Each has the day of the first visit in it, in the draftsman's letters. What wears the ink is one mask, see .stamp in passport.css.
import { onLine, widthOf, written } from './lettering.js';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** '2026-12-25' → '25 DEC 2026', as on a stamp. */
export const stamped = day => { const [year, month, date] = day.split('-'); return `${+date} ${MONTHS[month - 1]} ${year}`; };
/** '2026-12-25' → 'December 25, 2026', as in a sentence. */
export const inWords = day => { const [year, month, date] = day.split('-').map(Number); return new Date(year, month - 1, date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); };

const line = (d, width) => d ? `<path d="${d}" stroke-width="${width}"/>` : '';

/** A place on the road. stamp: one of data/stamps.json, place: its name. Widths are in pixels, for the size that it has on a laptop. */
export const large = ({ w, h, frame, inner, rim, lines, name, day: where }, place, day) => ({
  box: [0, 0, w, h],
  svg: line(frame, 2.6) + line(inner, 1.1) + `<g transform="scale(.5)">${line(rim, 3.8)}${line(lines, 2.1)}</g>` + line(written(place.toUpperCase(), name), 1.6) + line(written(stamped(day), where), 1.3),
});

const NAME = 8.2, DAY = 6.8, BELOW = 110, LAST = 122;                          // in 96ths of the frame: how high the letters are, and where they stand
/** A place off the road: its sign, and below it name and day. Those without a frame belong to nobody, so they have neither. */
export function small({ name, frame, sign }, day) {
  if (!frame) return { box: [0, 0, 96, 96], svg: line(sign, 1.9) };
  const words = name.toUpperCase(), wide = Math.max(widthOf(words, NAME, .42), 96) + 8;
  return { box: [48 - wide / 2, 0, wide, 124], svg: line(frame, 2.2) + line(sign, 1.7) + line(onLine(words, { x: 48, y: BELOW, size: NAME, apart: .42 }), 1.25) + line(onLine(stamped(day), { x: 48, y: LAST, size: DAY, apart: .4 }), 1.05) };
}

const loop = (rx, ry) => `M${200 - rx} 200a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0${-2 * rx} 0`;
/** The one for 52 laps: the loop from above, and how long somebody needed for it. seconds, day: see world/holder.js. */
export const medal = ({ seconds, day }) => ({
  box: [0, 0, 400, 400],
  svg: line(loop(197, 197), 3.6) + line(loop(187, 187), 1.3) + line(loop(148, 148), 1.3) + line(loop(140, 140), 1.3)
    + line(written('QUESTIONABLE JUDGMENT', { arc: [200, 200, 160], size: 16, apart: .46 }), 1.9) + line(written('EXCELLENT PERSISTENCE', { arc: [200, 200, 176], size: 16, apart: .46, below: true }), 1.9)
    + line(loop(104, 74), 1.5) + line(loop(86, 56), 1.5) + line(written('52', { line: [200, 219], size: 40, apart: .34 }), 4.2)
    + line(written(`${Math.floor(seconds / 60)} MIN ${Math.round(seconds % 60)} SEC`, { line: [200, 300], size: 15, apart: .4 }), 1.7) + line(written(stamped(day), { line: [200, 112], size: 11, apart: .38 }), 1.3),
});
/** The same for a moment in the drive, in white: see ui/mark.js. */
export const medalMark = { id: 'laps', frame: 'M3 48a45 45 0 1 0 90 0a45 45 0 1 0-90 0', sign: `M17 48a31 22 0 1 0 62 0a31 22 0 1 0-62 0${written('52', { line: [48, 54.5], size: 13, apart: .34 })}`, turn: -5 };
