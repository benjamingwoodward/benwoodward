// What the machine in the garage says on the phone (../places/texas.js), as a rhythm: no recording and nobody's voice, only something that hums in the rhythm of a sentence. The sound (texas.js) and
// the orange bars on the bed sheet both read it from here, so they move together.

/** A syllable: when it begins and how long it is, in seconds, which vowel, how high it is, in half tones above D, and what it begins with: 's' hisses, 't' clicks. */
const HELLO = [[0, .30, 'a', 7], [.44, .10, 'u', 4, 't'], [.55, .13, 'u', 4], [.70, .17, 'a', 4], [.89, .08, 'e', 2], [.99, .17, 'i', 4], [1.18, .22, 'i', 9, 't']];
export const LINES = {
  hello: HELLO,
  no: [[0, .46, 'o', 2]],
  goodbye: [[0, .20, 'o', 4], [.22, .30, 'a', 7, 't'], [.74, .17, 'u', 4, 't'], [.93, .44, 'a', 0]],
  tuesday: [[0, .20, 'u', 7, 't'], [.22, .20, 'e', 4, 's'], [.45, .10, 'a', 2], [.58, .36, 'o', 4, 's'], [1.18, .20, 'i', 7, 's'], [1.40, .14, 'u', 4], [1.56, .38, 'e', 0, 's']],
  ants: [...HELLO, [1.72, .13, 'i', 4], [1.87, .08, 'a', 2], [1.97, .20, 'a', 4, 't'], [2.20, .46, 'a', 0, 's']],
};
export const lasts = name => { const [at, long] = LINES[name].at(-1); return at + long; };

/** How loud it is at this moment of a line, 0 to 1. */
export function speaking(name, t) {
  let loud = 0;
  for (const [at, long] of LINES[name]) if (t > at - .02 && t < at + long + .06) loud = Math.max(loud, Math.min((t - at + .02) / .04, 1) * Math.min((at + long + .06 - t) / .1, 1));
  return loud;
}
