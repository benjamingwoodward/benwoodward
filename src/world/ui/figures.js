// Numbers as a sign painter writes them: each is a few pulls of a broad brush. First come the thin center lines of the plan, then the paint.
import { pull } from './brush.js';

const BRUSH = 21;                                      // its width. All letters are 100 high
/** How wide a letter is, and its pulls in the order in which they are painted. */
const letters = {
  0: [56, 'M32 11C16 10 11 31 11 50c0 22 5 39 18 39s18-17 18-39S42 11 27 11'],
  1: [36, 'M5 29C14 25 20 19 24 9', 'M24 7V93'],
  2: [55, 'M10 33C11 17 19 11 28 11c10 0 17 7 17 17 0 15-14 30-32 57', 'M3 88H53'],
  3: [54, 'M11 22C15 14 21 11 27 11c10 0 16 6 16 16s-7 18-19 19c13 0 21 8 21 21S37 89 26 89c-8 0-14-4-18-13'],
  4: [60, 'M36 9C28 32 18 50 8 65H57', 'M41 38V93'],
  5: [54, 'M16 9L13 46c5-5 9-6 14-6 11 0 18 9 18 24S37 89 26 89c-9 0-14-4-19-13', 'M3 12H49'],
  6: [56, 'M41 11C22 18 11 38 11 62c0 17 7 27 18 27s17-9 17-23-7-22-17-22-16 7-18 16'],
  7: [50, 'M3 12H46', 'M44 11C32 36 23 62 20 93'],
  8: [57, 'M28 46C39 41 45 35 45 26 45 16 38 11 28 11S11 16 11 26c0 11 8 16 17 20 11 5 18 11 18 23S39 89 28 89 10 81 10 69c0-11 8-18 20-24'],
  9: [56, 'M45 31C45 18 38 11 28 11S11 20 11 33s7 22 17 22 17-9 17-22', 'M46 20C47 50 41 74 26 93'],
  '–': [44, 'M4 53H40'],
  ' ': [26],
  N: [66, 'M13 93V7', 'M13 10L52 90', 'M53 93V7'],
  o: [54, 'M31 37C16 36 11 48 11 63s5 26 17 26 17-11 17-26-5-26-18-26'],
  w: [74, 'M7 35L23 90', 'M23 90L37 41', 'M37 41L51 90', 'M51 90L68 33'],
};
const ROUND = '068o';                                  // these close, so the brush must not run dry too early

/** A number or word: its width when it is 100 high, its center lines for an SVG, and its strokes at any height. */
export function figure(text) {
  let width = 0;
  const pulls = [...text].flatMap((letter, i) => {
    const [wide, ...lines] = letters[letter], at = width;
    width += wide;
    return lines.map((line, k) => ({ line, at, seed: i * 7 + k + text.length * 31, dry: k < lines.length - 1 ? 0 : ROUND.includes(letter) ? .4 : .8 }));
  });
  return {
    width,
    lines: pulls.map(({ line, at }) => `<path d="${line}" transform="translate(${at})"/>`).join(''),
    strokes: (height, colors) => pulls.map(({ line, at, seed, dry }) => pull(line, BRUSH, colors, { seed, dry, scale: height / 100, shift: [at * height / 100, 0] })),
  };
}
