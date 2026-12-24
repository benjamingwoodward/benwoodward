// A drive as it was recorded becomes a line on the drawing.
import { pointsOf } from "../lib/way";
import { heightAt, nearest, toPaper, type Paper, type ViewName } from "./ground";

const JUMP = 12; // meters between two points from which on the car was put somewhere else, so the line breaks
const LAZY = 20; // seconds that a stop counts at most when a drive is played again
const ROLLING = 4; // m/s. What a point took longer than at this pace, the car stood

export type Drive = {
  count: number;
  /** Seconds since the first point, as it was, and as it is played again: without the long stops. */
  time: Float32Array;
  played: Float32Array;
  /** Seconds that the car stood at this point. */
  stood: Float32Array;
  /** Where on the road, in meters from its start, and how far from its middle. */
  s: Float32Array;
  away: Float32Array;
  /** 1 where a new line begins. */
  cut: Uint8Array;
  on(view: ViewName): Paper;
};

/** way: see lib/way.ts. */
export function readDrive(way: string): Drive | null {
  const points = pointsOf(way), count = points.length;
  if (count < 2) return null;
  const xs = points.map(({ x }) => x), zs = points.map(({ z }) => z), near = points.map(({ x, z }) => nearest(x, z)), ys = points.map(({ x, z }, i) => heightAt(x, z, near[i]));
  const time = new Float32Array(count), played = new Float32Array(count), stood = new Float32Array(count), cut = new Uint8Array(count);
  for (let i = 1; i < count; i++) {
    const { x, z, t } = points[i], meters = Math.hypot(x - xs[i - 1], z - zs[i - 1]);
    cut[i] = meters > JUMP ? 1 : 0;
    time[i] = time[i - 1] + t;
    played[i] = played[i - 1] + Math.min(t, LAZY) ** .5 + .35;
    stood[i - 1] = Math.max(t - (cut[i] ? 0 : meters / ROLLING), 0);
  }
  const papers: Partial<Record<ViewName, Paper>> = {};
  return { count, time, played, stood, s: Float32Array.from(near, ({ s }) => s), away: Float32Array.from(near, ({ away }) => away), cut, on: view => (papers[view] ??= toPaper(view, xs, ys, zs)) };
}

/** Where in a drive a clock stands: 2.5 is halfway between the points 2 and 3. clock: one of the lists `time` and `played`. from: a point that lies before it. */
export function headAt(clock: Float32Array, seconds: number, from = 0) {
  let i = Math.max(Math.floor(from), 0);
  const last = clock.length - 1;
  while (i < last && clock[i + 1] <= seconds) i++;
  return i >= last ? last : i + Math.min(Math.max((seconds - clock[i]) / (clock[i + 1] - clock[i] || 1), 0), 1);
}
export const between = (list: Float32Array, head: number) => { const i = Math.min(Math.floor(head), list.length - 1); return list[i] + ((list[i + 1] ?? list[i]) - list[i]) * (head - i); };
