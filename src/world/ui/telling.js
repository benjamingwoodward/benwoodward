// The ring around Start and the static plan's pencil share a loading clock.
export const LEAD = 3.6;                               // duration of the animated pullback in seconds, see components/world/Lead.astro
const HALF = 20;                                       // seconds after which half of the road is drawn
export const LONG = 1200;                              // seconds: here the clock ends. Nobody waits that long
const MOST = LONG / (LONG + HALF);

/** How much is told after so many seconds, from 0 to 1. */
export const toldAfter = seconds => seconds / (seconds + HALF) / MOST;
/** After how many seconds so much is told. */
export const secondsUntil = told => HALF * told * MOST / (1 - told * MOST);

/** One keyframe of that clock. `transform`: how something stands when so much is told. */
export const frame = (told, transform) => `${+(secondsUntil(told) / LONG * 100).toFixed(4)}%{transform:${transform}}`;
