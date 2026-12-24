/**
 * The way that somebody drove, as a short text: six characters for every point, two each for x, for z and for the time since the point before.
 * The island writes it (world/trip.js) and the visitors page reads it.
 */
const SIGNS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const MOST = 4095;                                     // two characters
const MIDDLE = 128, FINE = 16, TENTHS = 10;            // x and z in sixteenths of a meter, counted from 128 meters before the middle of the island. Time in tenths of a second

export const POINT = 6;                                // characters
export type Point = { /** Meters on the island: x to the east, z to the south. */ x: number; z: number; /** Seconds since the point before. The first one has 0. */ t: number };

const two = (value: number) => { const n = Math.min(Math.max(Math.round(value), 0), MOST); return SIGNS[n >> 6] + SIGNS[n & 63]; };
export const toText = (x: number, z: number, t: number) => two((x + MIDDLE) * FINE) + two((z + MIDDLE) * FINE) + two(t * TENTHS);

export function pointsOf(way = ""): Point[] {
  const at = (i: number) => SIGNS.indexOf(way[i]) * 64 + SIGNS.indexOf(way[i + 1]), points: Point[] = [];
  for (let i = 0; i + POINT <= way.length; i += POINT) points.push({ x: at(i) / FINE - MIDDLE, z: at(i + 2) / FINE - MIDDLE, t: at(i + 4) / TENTHS });
  return points;
}
