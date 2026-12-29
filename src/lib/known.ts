/**
 * What /visitors knows: once for the page itself (pages/visitors.astro), and then again and again for the newest visits (pages/api/visitors.ts).
 * All of it is about people, so only Ben gets it, and nothing on the way may keep or index it.
 */
import type { AstroCookies } from "astro";
import { SESSION_COOKIE, sameSecret, sessionToken, visitsSecret } from "./auth";
import { clientIp } from "./visitor";
import { readTotals, readVisits, type Totals, type Visit } from "./visits";
import { POINT, pointsOf, toText, type IslandVersion } from "./way";

export const PRIVATE = { "x-robots-tag": "noindex, nofollow", "cache-control": "no-store" };

/** Has this browser given the password before? */
export async function isBen(cookies: AstroCookies) {
  const secret = visitsSecret(), cookie = cookies.get(SESSION_COOKIE)?.value;
  return !!secret && cookie != null && sameSecret(cookie, await sessionToken(secret));
}

// An answer cannot be larger than 4.5 MB on Vercel, and the page should open quickly on a phone. A long drive has 7 KB.
const PLENTY = 900_000;                                // characters for the newest drives
const FEW = 120;                                       // points for each of the older ones, when there are more than that
function lighter(way: string, v: IslandVersion) {
  const points = pointsOf(way, v), every = Math.ceil(points.length / FEW);
  let text = "", seconds = 0;
  points.forEach(({ x, z, t }, i) => {
    seconds += t;
    if (i % every && i < points.length - 1) return;
    text += toText(x, z, seconds, v);
    seconds = 0;
  });
  return text;
}

export type Row = Omit<Visit, "sentence">;
export type Known = {
  /** The clock of the server. It also wrote down when somebody was here last. */
  now: number;
  /** The address that this page is looked at from. */
  own: string;
  rows: Row[];
  totals: Totals;
};

/** The newest visits, and the sums since counting began. Three commands for the store. */
export async function lookUp(limit: number, headers: Headers): Promise<Known> {
  const [visits, totals] = await Promise.all([readVisits(limit), readTotals()]);
  let room = PLENTY;
  const rows = visits.map(({ sentence, ...row }): Row => {
    const way = row.trip?.way;
    if (!way) return row;
    room -= way.length;
    return room > 0 || way.length <= FEW * POINT ? row : { ...row, trip: { ...row.trip!, way: lighter(way, row.trip!.v) } };
  });
  return { now: Date.now(), own: clientIp(headers), rows, totals };
}
