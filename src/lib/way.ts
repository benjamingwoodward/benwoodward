/**
 * The way that somebody drove, as a short text: six characters for every point, two each for x, for z and for the time since the point before.
 * The island writes it (world/trip.js) and the visitors page reads it.
 */
const SIGNS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const MOST = 4095;                                     // two characters
const MIDDLE = 170, FINE = 12, TENTHS = 10;            // x and z in twelfths of a meter, counted from 170 meters before the middle of the island. Time in tenths of a second
const FIRST = { middle: 128, fine: 16 };               // the same on the first island, which was smaller

export const POINT = 6;                                // characters
export type Point = { /** Meters on the island: x to the east, z to the south. */ x: number; z: number; /** Seconds since the point before. The first one has 0. */ t: number };

const two = (value: number) => { const n = Math.min(Math.max(Math.round(value), 0), MOST); return SIGNS[n >> 6] + SIGNS[n & 63]; };
export const toText = (x: number, z: number, t: number) => two((x + MIDDLE) * FINE) + two((z + MIDDLE) * FINE) + two(t * TENTHS);

/** first: it was driven on the first island. */
export function pointsOf(way = "", first = false): Point[] {
  const { middle, fine } = first ? FIRST : { middle: MIDDLE, fine: FINE }, at = (i: number) => SIGNS.indexOf(way[i]) * 64 + SIGNS.indexOf(way[i + 1]), points: Point[] = [];
  for (let i = 0; i + POINT <= way.length; i += POINT) points.push({ x: at(i) / fine - middle, z: at(i + 2) / fine - middle, t: at(i + 4) / TENTHS });
  return points;
}
