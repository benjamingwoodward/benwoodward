/**
 * Where a visit goes after it is described.
 *
 * Every sink is optional and activates purely by the presence of its env
 * vars, so the site works unconfigured (logs only) and gains durability
 * the moment a store is attached — no code change.
 */
import { today, type Trip } from "./trip.ts";

export type { Trip };

export type Visit = {
  ts: number;
  sentence: string;
  ip: string;
  place: string;
  client: string;
  path: string;
  referrer: string | null;
  // Added later, so rows stored before then simply lack them.
  id?: string;
  /** Foreground milliseconds, reported by the page as it goes; null until the first report. */
  duration?: number | null;
  lat?: number | null;
  lng?: number | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  /** The clock where they are, as "Europe/Helsinki". */
  tz?: string | null;
  device?: "phone" | "tablet" | "computer";
  /** The app that they opened the page in, as "LinkedIn". Such apps bring a browser of their own. */
  app?: string | null;
  /** A crawler or a preview service. It is in the list, but in no number. */
  bot?: boolean;
  /** What they did on the page; null where nobody told, as before there was an island to drive on. */
  trip?: Trip | null;
};

/** Everything since counting began, which is later than the first visits in the list. */
export type Totals = {
  visits: number;
  drives: number;
  meters: number;
  horns: number;
  hops: number;
  splashes: number;
  /** Surprises that somebody met. */
  finds: number;
  /** One for every chapter that somebody reached, and for every place off the road that they found. */
  stamps: number;
  endings: number;
  /** Visits of each day (UTC), as "2026-12-24". */
  days: Record<string, number>;
};

const LIST_KEY = "visits";
const KEEP = 1000;
// What the page reports later lives in its own keys so a list row never has to
// be rewritten; they expire on their own long after the list would have dropped
// the visit. A trip holds the duration too. Pages without one only tell the duration.
const TRIP_KEY = (id: string) => `visit:trip:${id}`;
const DURATION_KEY = (id: string) => `visit:dur:${id}`;
const REPORT_TTL = String(90 * 24 * 3600);
const TOTALS_KEY = "totals";
const DAY = "day:";

/** How a trip is stored: with the foreground time, which `Visit` has as its duration. */
type Report = Trip & { ms: number };

function env(...names: string[]) {
  for (const name of names) {
    // Vercel injects real env vars; a local .env only reaches import.meta.env.
    const value = process.env[name] ?? (import.meta.env as Record<string, string | undefined>)[name];
    if (value) return value;
  }
  return undefined;
}

/** Vercel's Upstash integration injects KV_*; a direct Upstash project injects UPSTASH_*. */
function redis() {
  const url = env("KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
  const token = env("KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
  return url && token ? { url, token } : null;
}

/** Sends commands in one go and returns the answer to each. Without a store there are none. */
async function command<Answers extends unknown[]>(...commands: string[][]): Promise<Partial<Answers>> {
  const conn = redis();
  if (!conn) return ([] as unknown[]) as Partial<Answers>;

  const res = await fetch(`${conn.url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${conn.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(commands),
  });

  if (!res.ok) throw new Error(`Upstash ${res.status}: ${await res.text()}`);
  const answers: { result?: unknown; error?: string }[] = await res.json();
  const failed = answers.find(({ error }) => error);
  if (failed) throw new Error(`Upstash: ${failed.error}`);
  return answers.map(({ result }) => result) as Partial<Answers>;
}

function parse<T>(json: string | null | undefined): T | null {
  try {
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

export function hasStore() {
  return redis() !== null;
}

export async function recordVisit(visit: Visit) {
  // Always: readable in Vercel → Logs, but only for an hour on Hobby.
  console.log(visit.sentence);

  // Sinks are independent — a dead webhook must not lose the stored row.
  const day = DAY + new Date(visit.ts).toISOString().slice(0, 10);
  const results = await Promise.allSettled([
    command(
      ["LPUSH", LIST_KEY, JSON.stringify(visit)],
      ["LTRIM", LIST_KEY, "0", String(KEEP - 1)],
      ...(visit.bot ? [] : [["HINCRBY", TOTALS_KEY, day, "1"]]),
    ),
    notify(visit.sentence),
  ]);

  for (const result of results) {
    // A failed sink is worth knowing about but never worth failing the request.
    if (result.status === "rejected") console.error("visit sink failed:", result.reason);
  }
}

/** The page reports cumulative foreground time, so the latest value wins. */
export async function recordDuration(id: string, ms: number) {
  await command(["SET", DURATION_KEY(id), String(Math.round(ms)), "EX", REPORT_TTL]);
}

/** What a trip adds to the totals. */
const worth = ({ driven = 0, self = 0, horns = 0, hops = 0, splashes = 0, finds = [], reached = [], found = [], end }: Partial<Trip>) => ({
  drives: driven + self > 0 ? 1 : 0,
  meters: driven + self,
  horns,
  hops,
  splashes,
  finds: finds.length,
  stamps: reached.length + found.length,
  endings: end == null ? 0 : 1,
});

/**
 * A trip is cumulative as well: the latest report takes the place of the one before,
 * and the totals change by the difference. So however many reports come, come twice
 * or get lost, every visit counts exactly what its last report said.
 */
export async function recordTrip(id: string, ms: number, trip: Trip) {
  const report: Report = { ...trip, at: Date.now(), ms: Math.round(ms) };
  const [before] = await command<[string | null]>([
    "SET", TRIP_KEY(id), JSON.stringify(report), "GET", "EX", REPORT_TTL,
  ]);

  const then = worth(parse<Report>(before) ?? {});
  const changes = Object.entries(worth(trip))
    .map(([key, value]) => [key, value - then[key as keyof typeof then]] as const)
    .filter(([, change]) => change);
  if (changes.length) await command(...changes.map(([key, change]) => ["HINCRBY", TOTALS_KEY, key, String(change)]));
}

/** Slack and Discord both accept a bare {text}/{content} JSON post. */
async function notify(sentence: string) {
  const hook = env("VISITS_WEBHOOK_URL");
  if (!hook) return null;

  const payload = hook.includes("discord.com")
    ? { content: sentence }
    : { text: sentence };

  const res = await fetch(hook, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(`webhook ${res.status}`);
  return null;
}

/** The newest visits first. Two commands, however many they are. */
export async function readVisits(limit = 200): Promise<Visit[]> {
  const [rows = []] = await command<[string[]]>(["LRANGE", LIST_KEY, "0", String(limit - 1)]);
  const visits = rows.flatMap((row) => parse<Visit>(row) ?? []);

  const ids = [...new Set(visits.flatMap(({ id }) => id ?? []))];
  if (ids.length === 0) return visits;

  const [told = []] = await command<[(string | null)[]]>([
    "MGET", ...ids.map(TRIP_KEY), ...ids.map(DURATION_KEY),
  ]);
  const reports = new Map(ids.map((id, i) => [id, { trip: parse<Report>(told[i]), duration: told[ids.length + i] }]));

  return visits.map((visit) => {
    const { trip: report, duration } = reports.get(visit.id!) ?? {};
    const { ms, ...trip } = report ?? {};
    const time = Number(ms ?? duration ?? NaN);
    return {
      ...visit,
      ...(isTablet(visit, report) && { device: "tablet", client: visit.client.replace("macOS", "iPad") }),
      duration: Number.isFinite(time) ? time : null,
      trip: report ? today(trip as Trip) : null,
    };
  });
}

/** An iPad says that it is a Mac. But nobody uses a Mac with a finger. */
const isTablet = ({ client }: Visit, report?: Trip | null) => client.endsWith("macOS") && !!report?.touch;

/** Days in which nobody came are missing. One command. */
export async function readTotals(): Promise<Totals> {
  const totals: Totals = { visits: 0, drives: 0, meters: 0, horns: 0, hops: 0, splashes: 0, finds: 0, stamps: 0, endings: 0, days: {} };
  // Keys and values take turns.
  const [counted = []] = await command<[string[]]>(["HGETALL", TOTALS_KEY]);
  for (let i = 0; i < counted.length; i += 2) {
    const key = counted[i]!, value = Number(counted[i + 1]);
    if (key.startsWith(DAY)) {
      totals.days[key.slice(DAY.length)] = value;
      totals.visits += value;
    } else if (key in totals) totals[key as "meters"] = value;
  }
  return totals;
}
