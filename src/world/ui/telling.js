// The clock of the first screen. First the paper slides from the sheet of the child to the plan of the island. Then, for as long as the island loads, the pencil goes along
// the road and the ticks of the dial light up. It is quick at first and then gets slower and slower: so it never stands still, and only the island itself brings it to its end.

export const LEAD = 3.6;                               // seconds until the pencil arrives at the road, see components/world/Lead.astro
const HALF = 20;                                       // seconds after which half of the road is drawn
export const LONG = 1200;                              // seconds: here the clock ends. Nobody waits that long
const MOST = LONG / (LONG + HALF);

/** How much is told after so many seconds, from 0 to 1. */
export const toldAfter = seconds => seconds / (seconds + HALF) / MOST;
/** After how many seconds so much is told. */
export const secondsUntil = told => HALF * told * MOST / (1 - told * MOST);

/** One keyframe of that clock. `transform`: how something stands when so much is told. */
export const frame = (told, transform) => `${+(secondsUntil(told) / LONG * 100).toFixed(4)}%{transform:${transform}}`;
