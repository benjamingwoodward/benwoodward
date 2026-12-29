/**
 * The way that somebody drove, as a short text: six characters for every point, two each for x, for z and for the time since the point before.
 * The island writes it (world/trip.js) and the visitors page reads it.
 */
const SIGNS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const MOST = 4095;                                     // two characters
const TENTHS = 10;
export type IslandVersion = 1 | 2 | 3;
// Keep six characters per sample. Each island uses the available 12 bits
// for the smallest grid that covers its coast, including the boat trip.
const scales = {
  1: { middle: 128, fine: 16 },
  2: { middle: 170, fine: 12 },
  3: { middle: 340, fine: 6 },
};

export const POINT = 6;                                // characters
export type Point = { /** Meters on the island: x to the east, z to the south. */ x: number; z: number; /** Seconds since the point before. The first one has 0. */ t: number };

const two = (value: number) => { const n = Math.min(Math.max(Math.round(value), 0), MOST); return SIGNS[n >> 6] + SIGNS[n & 63]; };
export function toText(x: number, z: number, t: number, island: IslandVersion = 3) {
  const { middle, fine } = scales[island];
  return two((x + middle) * fine) + two((z + middle) * fine) + two(t * TENTHS);
}

export function pointsOf(way = "", island: IslandVersion = 3): Point[] {
  const { middle, fine } = scales[island], at = (i: number) => SIGNS.indexOf(way[i]) * 64 + SIGNS.indexOf(way[i + 1]), points: Point[] = [];
  for (let i = 0; i + POINT <= way.length; i += POINT) points.push({ x: at(i) / fine - middle, z: at(i + 2) / fine - middle, t: at(i + 4) / TENTHS });
  return points;
}
