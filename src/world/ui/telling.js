// While the island loads, the story is told in one breath: the sentence runs under its mark, the road grows on the drawing, the ticks of the dial light up. All of it goes
// by one clock. It begins at the pace of reading and then gets slower and slower: so it never stands still, and only the island itself brings it to its end.

const HALF = 20;                                       // seconds after which half of it is told
export const LONG = 1200;                              // seconds: here the clock ends. Nobody waits that long
const MOST = LONG / (LONG + HALF);

/** How much is told after so many seconds, from 0 to 1. */
export const toldAfter = seconds => seconds / (seconds + HALF) / MOST;
/** After how many seconds so much is told. */
export const secondsUntil = told => HALF * told * MOST / (1 - told * MOST);

/** One keyframe of that clock. `transform`: how something stands when so much is told. */
export const frame = (told, transform) => `${+(secondsUntil(told) / LONG * 100).toFixed(4)}%{transform:${transform}}`;
